import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';
import { configurarAuditoria, ENTIDADES_AUDITADAS, registrarLog } from '@/lib/logAtividade';

const { appId, token, functionsVersion } = appParams;

//Create a client with authentication required
// serverUrl fixo em '' (origem da plataforma) — nunca derivado de parâmetros de URL.
export const base44 = createClient({
  appId,
  serverUrl: '',
  token,
  functionsVersion,
  requiresAuth: false
});

// ===== Auditoria =====
// Toda gravação nas folhas passa por aqui: registra quem fez, o que preencheu,
// em qual folha e a hora. Fica no cliente do SDK para cobrir todas as telas.
configurarAuditoria(base44);

const METODOS_AUDITADOS = [
  'create',
  'update',
  'delete',
  'bulkCreate',
  'bulkUpdate',
  'updateMany',
  'deleteMany',
];

function auditar(entidade, metodo, args, resultado) {
  if (metodo === 'create') {
    registrarLog({ acao: 'criacao', entidade, registroId: resultado?.id, dados: args[0] });
    return;
  }
  if (metodo === 'update') {
    const dados = args[1] || {};
    registrarLog({
      acao: dados.status === 'finalizada' ? 'finalizacao' : 'edicao',
      entidade,
      registroId: args[0],
      dados,
    });
    return;
  }
  if (metodo === 'delete') {
    registrarLog({ acao: 'exclusao', entidade, registroId: args[0] });
    return;
  }
  if (metodo === 'bulkCreate') {
    const lista = Array.isArray(args[0]) ? args[0] : [];
    registrarLog({
      acao: 'criacao',
      entidade,
      dados: {},
      resumo: `Criou ${lista.length} registro(s)`,
    });
    return;
  }
  if (metodo === 'bulkUpdate') {
    const lista = Array.isArray(args[0]) ? args[0] : [];
    registrarLog({
      acao: 'edicao',
      entidade,
      dados: {},
      resumo: `Atualizou ${lista.length} registro(s)`,
    });
    return;
  }
  if (metodo === 'updateMany') {
    const alteracoes = args[1]?.$set || {};
    registrarLog({ acao: 'edicao', entidade, dados: alteracoes });
    return;
  }
  if (metodo === 'deleteMany') {
    registrarLog({ acao: 'exclusao', entidade, dados: {}, resumo: 'Excluiu registros em lote' });
  }
}

try {
  const entidadesOriginais = base44.entities;
  base44.entities = new Proxy(entidadesOriginais, {
    get(alvo, nome) {
      const manipulador = alvo[nome];
      if (typeof nome !== 'string' || !manipulador || !ENTIDADES_AUDITADAS.includes(nome)) {
        return manipulador;
      }
      return new Proxy(manipulador, {
        get(handler, metodo) {
          const original = handler[metodo];
          if (typeof original !== 'function') return original;
          if (!METODOS_AUDITADOS.includes(metodo)) return original.bind(handler);
          return async (...args) => {
            const resultado = await original.apply(handler, args);
            auditar(nome, metodo, args, resultado);
            return resultado;
          };
        },
      });
    },
  });
} catch (error) {
  console.error('Auditoria indisponível:', error?.message);
}