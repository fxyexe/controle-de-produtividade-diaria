// Auditoria de atividade: registra quem fez o quê, em qual folha e o que foi
// preenchido naquele momento. O cliente do SDK é injetado por base44Client.js
// (evita import circular).

let cliente = null;

export function configurarAuditoria(client) {
  cliente = client;
}

// Entidades auditadas e o setor de cada uma.
const SETOR_POR_ENTIDADE = {
  FolhaProdutividade: 'colagem',
  FolhaColagem: 'colagem',
  FolhaGramatura: 'colagem',
  FolhaSecador: 'secador',
  FolhaQualidadeSecador: 'secador',
  FolhaQualidadeLaminacao: 'laminadora',
  FolhaQualidadeAcabamento: 'acabamento',
  'SemanaProdução': 'pcp',
};

export const ENTIDADES_AUDITADAS = Object.keys(SETOR_POR_ENTIDADE);

const ROTULOS = {
  data: 'Data',
  turno: 'Turno',
  secador: 'Secador',
  equipe: 'Equipe',
  operador: 'Operador',
  status: 'Situação',
  obs: 'Observação',
  obs_geral: 'Observação geral',
  responsavel: 'Responsável',
  nome_inspector: 'Inspetor',
  tipo: 'Tipo de folha',
  total_m3: 'Total m³',
  itens: 'Itens',
  registros: 'Registros',
  conferencia_laminas: 'Conferência de lâminas',
  materiais_clientes: 'Materiais e clientes',
  registros_esquadrejadeira: 'Registros (esquadrejadeira)',
  registros_produto_acabado: 'Registros (produto acabado)',
  registros_lixadeira_v2: 'Registros (lixadeira)',
  registros_formao_v2: 'Registros (formão)',
  registros_prensa_v2: 'Registros (prensa)',
  producao: 'Produção por hora',
  pedidos: 'Pedidos',
  numero_folha: 'Número da folha',
  descricao: 'Descrição',
  qualidade: 'Qualidade',
  contrato: 'Contrato',
  capa: 'Capa',
  retalho: 'Retalho',
  observacoes: 'Observações',
  blocos: 'Blocos de horário',
  composicoes: 'Composições',
  reaberta: 'Reaberta',
  folhas_originais: 'Folhas originais',
  totalM3Mesclado: 'Total m³ (mesclado)',
  numero_semana: 'Semana',
  ativa: 'Ativa',
  meta_pecas: 'Meta de peças',
  editado_por: 'Editado por',
  celulas_editadas: 'Células editadas',
  folha_produtividade_id: 'Folha de produtividade',
};

const CAMPOS_IGNORADOS = new Set([
  'senha',
  'assinatura_url',
  'folhas_backup',
  'id',
  'created_by_id',
  'created_date',
  'updated_date',
]);

const TIPO_FOLHA = {
  esquadrejadeira: 'Esquadrejadeira',
  lixadeira: 'Lixadeira',
  produto_acabado: 'Produto acabado',
  formao: 'Formão',
  prensa: 'Prensa',
};

export function usuarioAtual() {
  try {
    return JSON.parse(localStorage.getItem('usuarioLogado') || 'null');
  } catch (e) {
    return null;
  }
}

function agoraBrasilia() {
  const formatado = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());
  const [data, hora] = formatado.split(' ');
  return { data, hora };
}

function formatarData(valor) {
  if (!valor || typeof valor !== 'string') return '';
  const partes = valor.slice(0, 10).split('-');
  if (partes.length !== 3) return valor;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function resumirValor(valor) {
  if (valor === null || valor === undefined || valor === '') return '';
  if (typeof valor === 'boolean') return valor ? 'sim' : 'não';
  if (typeof valor === 'number') return String(valor);
  if (Array.isArray(valor)) {
    if (!valor.length) return '';
    const horas = valor
      .filter((item) => item && typeof item === 'object' && item.hora)
      .map((item) => item.hora);
    if (horas.length) {
      const lista = horas.slice(0, 8).join(', ');
      return `${valor.length} linha(s) — ${lista}${horas.length > 8 ? '…' : ''}`;
    }
    return `${valor.length} linha(s)`;
  }
  if (typeof valor === 'object') {
    const chaves = Object.keys(valor).length;
    return chaves ? `${chaves} item(ns)` : '';
  }
  const texto = String(valor).trim();
  return texto.length > 120 ? `${texto.slice(0, 120)}…` : texto;
}

function camposDe(dados) {
  if (!dados || typeof dados !== 'object') return [];
  const campos = [];
  for (const [chave, valor] of Object.entries(dados)) {
    if (CAMPOS_IGNORADOS.has(chave)) continue;
    const resumo = resumirValor(valor);
    if (!resumo) continue;
    campos.push({ campo: ROTULOS[chave] || chave, valor: resumo });
    if (campos.length >= 15) break;
  }
  return campos;
}

function referenciaDe(entidade, dados) {
  const d = dados || {};
  const data = formatarData(d.data);
  if (entidade === 'FolhaSecador') {
    return [d.secador, data, d.turno ? `turno ${d.turno}` : ''].filter(Boolean).join(' • ');
  }
  if (entidade === 'FolhaQualidadeSecador') {
    return [d.secador, data, d.turno ? `turno ${d.turno}` : ''].filter(Boolean).join(' • ');
  }
  if (entidade === 'FolhaQualidadeLaminacao') {
    return [d.torno, data, d.turno ? `turno ${d.turno}` : ''].filter(Boolean).join(' • ');
  }
  if (entidade === 'FolhaQualidadeAcabamento') {
    return [TIPO_FOLHA[d.tipo] || d.tipo, data, d.turno ? `turno ${d.turno}` : ''].filter(Boolean).join(' • ');
  }
  if (entidade === 'FolhaProdutividade') {
    return [
      d.numero_folha ? `Folha ${d.numero_folha}` : '',
      data,
      d.turno ? `turno ${d.turno}` : '',
    ].filter(Boolean).join(' • ');
  }
  if (entidade === 'FolhaColagem' || entidade === 'FolhaGramatura') {
    return [data, d.turno ? `turno ${d.turno}` : ''].filter(Boolean).join(' • ');
  }
  return data;
}

function resumoPadrao(acao, campos) {
  if (acao === 'finalizacao') return 'Finalizou a folha';
  if (acao === 'exclusao') return 'Excluiu o registro';
  if (acao === 'login') return 'Entrou no sistema';
  if (acao === 'criacao') return 'Abriu um novo registro';
  if (!campos.length) return 'Salvou o registro';
  if (campos.length === 1) return `Preencheu ${campos[0].campo.toLowerCase()}`;
  return `Preencheu ${campos.length} campos`;
}

// Agrupa edições seguidas do mesmo registro (autosave) em um único log.
const ultimaEdicao = new Map();
const JANELA_EDICAO_MS = 30000;

export async function registrarLog({ acao, entidade, registroId, dados, resumo }) {
  try {
    const usuario = usuarioAtual();
    if (!cliente || !usuario?.id) return;

    if (acao === 'edicao' && registroId) {
      const chave = `${usuario.id}:${entidade}:${registroId}`;
      const agora = Date.now();
      const anterior = ultimaEdicao.get(chave);
      if (anterior && agora - anterior < JANELA_EDICAO_MS) return;
      ultimaEdicao.set(chave, agora);
    }

    const campos = camposDe(dados);
    let base = dados || {};
    if (registroId && !base.data && !base.secador && !base.torno && !base.numero_folha) {
      try {
        const registro = await cliente.entities[entidade].get(registroId);
        if (registro) base = { ...registro, ...base };
      } catch (e) {
        // registro pode não estar mais disponível — segue com os dados enviados
      }
    }

    const { data, hora } = agoraBrasilia();
    await cliente.entities.LogAtividade.create({
      usuario: usuario.usuario || '',
      nome_completo: usuario.nome_completo || '',
      tipo: usuario.tipo || '',
      setor: SETOR_POR_ENTIDADE[entidade] || 'sistema',
      acao,
      entidade,
      registro_id: registroId || '',
      referencia: referenciaDe(entidade, base),
      resumo: resumo || resumoPadrao(acao, campos),
      campos,
      data,
      hora,
      pagina: typeof window !== 'undefined' ? window.location.pathname : '',
    });
  } catch (e) {
    console.error('Falha ao registrar log de atividade:', e?.message);
  }
}