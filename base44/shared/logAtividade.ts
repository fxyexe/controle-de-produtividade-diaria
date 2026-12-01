// Registro de auditoria usado pelas funções de backend (finalização e edição de
// folhas finalizadas, que gravam em service role e por isso não passam pela
// auditoria do cliente).

type LoginLog = {
  usuario?: string;
  nome_completo?: string;
  tipo?: string;
} | null;

export type EntradaLog = {
  login?: LoginLog;
  acao: 'login' | 'criacao' | 'edicao' | 'finalizacao' | 'exclusao';
  entidade: string;
  registroId?: string;
  setor?: string;
  referencia?: string;
  resumo?: string;
  campos?: { campo: string; valor: string }[];
};

const TIPO_FOLHA: Record<string, string> = {
  esquadrejadeira: 'Esquadrejadeira',
  lixadeira: 'Lixadeira',
  produto_acabado: 'Produto acabado',
  formao: 'Formão',
  prensa: 'Prensa',
};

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

function formatarData(valor?: string) {
  if (!valor || typeof valor !== 'string') return '';
  const partes = valor.slice(0, 10).split('-');
  if (partes.length !== 3) return valor;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function referenciaDaFolha(entidade: string, folha: any) {
  if (!folha) return '';
  const data = formatarData(folha.data);
  if (entidade === 'FolhaQualidadeSecador') {
    return [folha.secador, data, folha.turno ? `turno ${folha.turno}` : ''].filter(Boolean).join(' • ');
  }
  if (entidade === 'FolhaQualidadeLaminacao') {
    return [folha.torno, data, folha.turno ? `turno ${folha.turno}` : ''].filter(Boolean).join(' • ');
  }
  if (entidade === 'FolhaQualidadeAcabamento') {
    return [TIPO_FOLHA[folha.tipo] || folha.tipo, data, folha.turno ? `turno ${folha.turno}` : ''].filter(Boolean).join(' • ');
  }
  return data;
}

export async function registrarLogServidor(base44: any, entrada: EntradaLog) {
  try {
    let referencia = entrada.referencia || '';
    if (!referencia && entrada.registroId) {
      try {
        const registro = await base44.asServiceRole.entities[entrada.entidade].get(entrada.registroId);
        referencia = referenciaDaFolha(entrada.entidade, registro);
      } catch (e) {
        referencia = '';
      }
    }
    const { data, hora } = agoraBrasilia();
    await base44.asServiceRole.entities.LogAtividade.create({
      usuario: entrada.login?.usuario || 'sistema',
      nome_completo: entrada.login?.nome_completo || '',
      tipo: entrada.login?.tipo || '',
      setor: entrada.setor || 'sistema',
      acao: entrada.acao,
      entidade: entrada.entidade,
      registro_id: entrada.registroId || '',
      referencia,
      resumo: entrada.resumo || '',
      campos: entrada.campos || [],
      data,
      hora,
    });
  } catch (error: any) {
    console.error('Falha ao registrar log de atividade:', error?.message);
  }
}