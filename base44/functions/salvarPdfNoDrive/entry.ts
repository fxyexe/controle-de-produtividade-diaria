import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const DRIVE_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

// Recebe um PDF em base64 (gerado no layout de impressão da folha) e grava no Google Drive
// do responsável pelo app, criando a estrutura de pastas informada em `caminho`.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { pdfBase64, nomeArquivo, folhaId, caminho } = body || {};

    if (!pdfBase64 || !nomeArquivo) {
      return Response.json({ error: 'pdfBase64 e nomeArquivo são obrigatórios' }, { status: 400 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlesheets');
    if (!accessToken) {
      return Response.json({ error: 'Conta do Google não conectada' }, { status: 400 });
    }

    // Garante a estrutura de pastas (ex.: Arquivo Morto PCP / Acabamento / Esquadrejadeira)
    let parentId = null;
    for (const nomePasta of (caminho || [])) {
      parentId = await getOrCreateFolder(accessToken, nomePasta, parentId);
    }

    const bytes = base64ParaBytes(pdfBase64);
    const nomeBase = nomeArquivo.replace(/\.pdf$/i, '');

    let arquivo;
    if (parentId) {
      const existentes = await listarPorNome(accessToken, parentId, nomeBase);
      const daMesmaFolha = folhaId
        ? existentes.find(f => f.appProperties && f.appProperties.folhaId === String(folhaId))
        : null;

      if (daMesmaFolha) {
        arquivo = await atualizarConteudo(accessToken, daMesmaFolha.id, bytes);
      } else {
        // Evita sobrescrever o PDF de outra folha do mesmo dia/tipo
        let nome = nomeArquivo;
        let n = 2;
        while (existentes.some(f => f.name === nome)) {
          nome = `${nomeBase} (${n}).pdf`;
          n++;
        }
        arquivo = await criarArquivo(accessToken, nome, parentId, bytes, folhaId);
      }
    } else {
      arquivo = await criarArquivo(accessToken, nomeArquivo, null, bytes, folhaId);
    }

    return Response.json({ ok: true, arquivo });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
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