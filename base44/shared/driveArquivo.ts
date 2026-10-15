const DRIVE_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

// Grava um PDF no Google Drive do responsável pelo app, criando a estrutura de
// pastas informada em `caminho`. Quando a folha já foi enviada antes (mesmo
// folhaId), o arquivo existente é atualizado em vez de duplicado — o que torna
// a exportação em lote segura para continuar de onde parou.
export async function enviarPdfParaDrive({ accessToken, pdfBase64, nomeArquivo, folhaId, caminho, pastaLegada }) {
  let parentId = null;
  for (const nomePasta of (caminho || [])) {
    parentId = await getOrCreateFolder(accessToken, nomePasta, parentId);
  }

  const bytes = base64ParaBytes(pdfBase64);
  const nomeBase = nomeArquivo.replace(/\.pdf$/i, '');

  let resultado;
  if (!parentId) {
    resultado = await criarArquivo(accessToken, nomeArquivo, null, bytes, folhaId);
  } else {
    const existentes = await listarPorNome(accessToken, parentId, nomeBase);
    const daMesmaFolha = folhaId
      ? existentes.find(f => f.appProperties && f.appProperties.folhaId === String(folhaId))
      : null;
    if (daMesmaFolha) {
      resultado = await atualizarConteudo(accessToken, daMesmaFolha.id, bytes);
    } else {
      // Já existe no Drive um arquivo dessa mesma data/tipo/turno: substitui o
      // conteúdo pelo da folha sendo exportada agora, em vez de criar "(2)".
      const mesmoNome = existentes.find(f => f.name === nomeArquivo);
      if (mesmoNome) {
        resultado = await atualizarConteudo(accessToken, mesmoNome.id, bytes);
      } else {
        resultado = await criarArquivo(accessToken, nomeArquivo, parentId, bytes, folhaId);
      }
    }
  }

  // Estrutura antiga: remove a cópia que ficou na pasta anterior, para o
  // arquivo existir em um único lugar depois da reorganização.
  if (pastaLegada && pastaLegada.length && folhaId) {
    await removerDaPasta(accessToken, pastaLegada, folhaId);
  }
  return resultado;
}

// Apaga (vai para a lixeira) o arquivo da folha dentro de uma pasta antiga.
async function removerDaPasta(token, caminho, folhaId) {
  let parentId = null;
  for (const nomePasta of caminho) {
    parentId = await localizarPasta(token, nomePasta, parentId);
    if (!parentId) return;
  }
  const q = `'${parentId}' in parents and trashed=false and appProperties has { key='folhaId' and value='${escapar(folhaId)}' }`;
  const res = await fetch(`${DRIVE_API}?q=${encodeURIComponent(q)}&fields=files(id)&pageSize=10`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return;
  const data = await res.json();
  for (const arquivo of (data.files || [])) {
    await fetch(`${DRIVE_API}/${arquivo.id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: true }),
      signal: AbortSignal.timeout(15000),
    });
  }
}

// ─────────────────────────────────────────────
// Pastas
// ─────────────────────────────────────────────
async function getOrCreateFolder(token, nome, parentId) {
  const filtro = parentId ? `'${parentId}' in parents and ` : '';
  const q = `${filtro}mimeType='${FOLDER_MIME}' and trashed=false and name='${escapar(nome)}'`;

  const res = await fetch(`${DRIVE_API}?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=10`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Falha ao consultar as pastas do Drive');
  if (data.files && data.files.length > 0) return data.files[0].id;

  const criar = await fetch(`${DRIVE_API}?fields=id`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: nome,
      mimeType: FOLDER_MIME,
      ...(parentId ? { parents: [parentId] } : {}),
    }),
    signal: AbortSignal.timeout(15000),
  });
  const pasta = await criar.json();
  if (!criar.ok) throw new Error(pasta?.error?.message || 'Falha ao criar a pasta no Drive');
  return pasta.id;
}

// ─────────────────────────────────────────────
// Arquivos
// ─────────────────────────────────────────────
async function localizarPasta(token, nome, parentId) {
  const filtro = parentId ? `'${parentId}' in parents and ` : '';
  const q = `${filtro}mimeType='${FOLDER_MIME}' and trashed=false and name='${escapar(nome)}'`;
  const res = await fetch(`${DRIVE_API}?q=${encodeURIComponent(q)}&fields=files(id)&pageSize=1`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.files?.[0]?.id || null;
}

async function listarPorNome(token, parentId, nomeBase) {
  const q = `'${parentId}' in parents and trashed=false and name contains '${escapar(nomeBase)}'`;
  const res = await fetch(
    `${DRIVE_API}?q=${encodeURIComponent(q)}&fields=files(id,name,appProperties)&pageSize=100`,
    { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000) }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Falha ao consultar os arquivos do Drive');
  return data.files || [];
}

async function criarArquivo(token, nome, parentId, bytes, folhaId) {
  const boundary = 'base44boundary' + Date.now();
  const metadata = {
    name: nome,
    mimeType: 'application/pdf',
    appProperties: { folhaId: String(folhaId || '') },
  };
  if (parentId) metadata.parents = [parentId];

  const enc = new TextEncoder();
  const pre = enc.encode(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}` +
    `\r\n--${boundary}\r\nContent-Type: application/pdf\r\n\r\n`
  );
  const pos = enc.encode(`\r\n--${boundary}--`);

  const corpo = new Uint8Array(pre.length + bytes.length + pos.length);
  corpo.set(pre, 0);
  corpo.set(bytes, pre.length);
  corpo.set(pos, pre.length + bytes.length);

  const res = await fetch(`${DRIVE_UPLOAD}?uploadType=multipart&fields=id,name,webViewLink`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: corpo,
    signal: AbortSignal.timeout(90000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Falha ao enviar o PDF para o Drive');
  return data;
}

async function atualizarConteudo(token, fileId, bytes) {
  const res = await fetch(`${DRIVE_UPLOAD}/${fileId}?uploadType=media&fields=id,name,webViewLink`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/pdf' },
    body: bytes,
    signal: AbortSignal.timeout(90000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Falha ao atualizar o PDF no Drive');
  return data;
}

// ─────────────────────────────────────────────
// Utilitários
// ─────────────────────────────────────────────
function base64ParaBytes(base64) {
  const limpo = base64.includes(',') ? base64.split(',').pop() : base64;
  const bin = atob(limpo);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function escapar(texto) {
  return String(texto || '').replace(/'/g, '');
}