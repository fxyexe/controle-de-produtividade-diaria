import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Nome do arquivo no Google Drive
const SPREADSHEET_NAME = 'Backup PCP - Brasnile Industrial';

// Mapeamento de entidade -> nome da aba
const ABA_MAP = {
  FolhaQualidadeLaminacao: 'Laminação',
  FolhaQualidadeAcabamento: 'Acabamento',
  FolhaSecador: 'Secador',
  FolhaColagem: 'Colagem',
  FolhaProdutividade: 'Produtividade',
};

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlesheets');

    const body = await req.json();

    // Suporta dois formatos:
    // 1. Automação de entidade: { event: { entity_name, type, entity_id }, data: {...}, old_data: {...} }
    // 2. Chamada direta: { entity_name: '...', data: {...} }
    const entityName = body.entity_name || body.event?.entity_name;
    const eventType = body.event?.type;
    const folha = body.data;

    // Eventos de delete não têm dados para salvar
    if (eventType === 'delete') {
      return Response.json({ ok: true, skipped: 'delete event - sem dados para salvar' });
    }

    if (!entityName || !folha) {
      return Response.json({ error: 'entity_name e data são obrigatórios' }, { status: 400 });
    }

    const nomAba = ABA_MAP[entityName];
    if (!nomAba) return Response.json({ error: 'Entidade nao suportada para backup' }, { status: 400 });

    // 1. Buscar ou criar a planilha
    const spreadsheetId = await getOrCreateSpreadsheet(accessToken, SPREADSHEET_NAME);

    // 2. Garantir que a aba existe
    await ensureSheet(accessToken, spreadsheetId, nomAba);

    // 3. Achatar os dados da folha em linha plana
    const linha = flattenFolha(entityName, folha);

    // 4. Verificar se já existe (pelo id) e atualizar ou inserir
    await upsertLinha(accessToken, spreadsheetId, nomAba, folha.id, linha);

    return Response.json({ ok: true, spreadsheetId, aba: nomAba });
  } catch (error) {
    console.error('Erro backup sheets:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});

// ─────────────────────────────────────────────
// Busca a planilha pelo nome ou cria uma nova
// ─────────────────────────────────────────────
async function getOrCreateSpreadsheet(token, name) {
  // Procura no Drive
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=name='${name}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false&fields=files(id,name)`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const searchData = await searchRes.json();

  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  // Cria nova planilha
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ properties: { title: name } }),
  });
  const created = await createRes.json();
  return created.spreadsheetId;
}

// ─────────────────────────────────────────────
// Garante que a aba existe, se não cria
// ─────────────────────────────────────────────
async function ensureSheet(token, spreadsheetId, sheetName) {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const data = await res.json();
  const exists = data.sheets?.some(s => s.properties.title === sheetName);

  if (!exists) {
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [{ addSheet: { properties: { title: sheetName } } }],
      }),
    });
  }
}

// ─────────────────────────────────────────────
// Transforma folha em linha plana [col, valor, ...]
// ─────────────────────────────────────────────
function flattenFolha(entityName, folha) {
  const base = {
    id: folha.id || '',
    data: folha.data || '',
    status: folha.status || '',
    created_date: folha.created_date || '',
    updated_date: folha.updated_date || '',
  };

  switch (entityName) {
    case 'FolhaQualidadeLaminacao':
      return {
        ...base,
        torno: folha.torno || '',
        turno: folha.turno || '',
        nome_inspector: folha.nome_inspector || '',
        total_registros: (folha.registros || []).length,
        total_conferencias: (folha.conferencia_laminas || []).length,
        registros_json: JSON.stringify(folha.registros || []),
        conferencia_json: JSON.stringify(folha.conferencia_laminas || []),
      };

    case 'FolhaQualidadeAcabamento':
      return {
        ...base,
        tipo: folha.tipo || '',
        turno: folha.turno || '',
        responsavel: folha.responsavel || '',
        obs: folha.obs || '',
      };

    case 'FolhaSecador':
      return {
        ...base,
        secador: folha.secador || '',
        equipe: folha.equipe || '',
        operador: folha.operador || '',
        total_itens: (folha.itens || []).length,
        itens_json: JSON.stringify(folha.itens || []),
      };

    case 'FolhaColagem':
      return {
        ...base,
        turno: folha.turno || '',
        total_m3: folha.total_m3 || 0,
        total_itens: (folha.itens || []).length,
        itens_json: JSON.stringify(folha.itens || []),
      };

    case 'FolhaProdutividade':
      return {
        ...base,
        turno: folha.turno || '',
        descricao: folha.descricao || '',
        qualidade: folha.qualidade || '',
        contrato: folha.contrato || '',
        total_producao: (folha.producao || []).length,
        producao_json: JSON.stringify(folha.producao || []),
      };

    default:
      // Genérico: serializa tudo
      return { ...base, dados_json: JSON.stringify(folha) };
  }
}

// ─────────────────────────────────────────────
// Insere ou atualiza a linha com base no ID
// ─────────────────────────────────────────────
async function upsertLinha(token, spreadsheetId, sheetName, folhaId, dados) {
  const headers = Object.keys(dados);
  const valores = Object.values(dados).map(v => String(v ?? ''));

  // Ler aba atual
  const readRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(sheetName)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const readData = await readRes.json();
  const rows = readData.values || [];

  let targetRow = null;
  let headerRow = null;

  if (rows.length === 0) {
    // Aba vazia: inserir cabeçalho + linha
    headerRow = 1;
    targetRow = 2;
  } else {
    // Verificar se cabeçalho existe (linha 1)
    const existingHeaders = rows[0];
    const idColIdx = existingHeaders.indexOf('id');

    if (idColIdx >= 0) {
      // Procurar linha com mesmo id
      for (let i = 1; i < rows.length; i++) {
        if (rows[i][idColIdx] === String(folhaId)) {
          targetRow = i + 1; // 1-indexed
          break;
        }
      }
    }

    if (!targetRow) {
      targetRow = rows.length + 1; // nova linha no final
    }
  }

  const requests = [];

  // Se a aba estava vazia, escreve o cabeçalho
  if (headerRow) {
    requests.push({
      range: `${sheetName}!A1`,
      values: [headers],
    });
  }

  // Escreve a linha de dados
  const col = 'A';
  requests.push({
    range: `${sheetName}!${col}${targetRow}`,
    values: [valores],
  });

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: requests,
      }),
    }
  );
}