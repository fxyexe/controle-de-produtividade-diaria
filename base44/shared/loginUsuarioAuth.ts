// Autorização server-side do app: resolve o registro LoginUsuario VINCULADO à
// identidade Base44 autenticada do chamador. O vínculo (campo base44_user_id) é
// gravado no login interno (autenticarLogin). Nunca confie em loginUsuarioId
// enviado pelo cliente — qualquer ID seria spoofing (CWE-290). O id pedido só é
// aceito quando está entre os registros vinculados ao chamador.

// Retorna o usuário autenticado e o registro LoginUsuario dele: o pedido (se
// vinculado) ou, na falta dele, o primeiro registro vinculado à identidade.
export async function getLoginUsuarioComUsuario(base44, loginUsuarioId = null) {
  let user = null;
  try {
    user = await base44.auth.me();
  } catch (e) {
    user = null;
  }
  if (!user || !user.id) return { user: null, login: null };
  const registros = await base44.asServiceRole.entities.LoginUsuario.filter({
    base44_user_id: user.id
  });
  const lista = registros || [];
  const escolhido = loginUsuarioId ? lista.find(r => r.id === loginUsuarioId) : null;
  return { user, login: escolhido || lista[0] || null, vinculados: lista };
}

// Resolve a conta interna que pode assinar/finalizar uma folha de um setor.
// Ordem de confiança:
//  1) token da sessão interna (gerado no login por usuário/senha e guardado no
//     próprio registro) — não depende da conta de plataforma do aparelho, que em
//     tablet compartilhado muda e não é a mesma que ficou vinculada;
//  2) registro vinculado à identidade autenticada;
//  3) outro vínculo da identidade que libere o setor.
// O id enviado pelo cliente NUNCA autoriza sozinho: sem a prova da credencial
// interna (sessaoToken) ou o vínculo server-side, aceitar o id permitia
// impersonar contas de apontador sem vínculo e de encarregados (CWE-639).
export async function resolverLoginAutorizado(base44, { loginUsuarioId = null, sessaoToken = null, setor = null } = {}) {
  const { user, login, vinculados } = await getLoginUsuarioComUsuario(base44, loginUsuarioId);
  if (!user) return { user: null, login: null };

  const ativos = (vinculados || []).filter(r => r.ativo !== false);
  const liberaSetor = (r) => !!r && (
    r.tipo === 'admin'
    || r.tipo === 'encarregado_qualidade'
    || r.tipo === 'encarregado_producao'
    || (setor ? (r.setores_permitidos || []).includes(setor) : false)
  );

  const pedido = typeof loginUsuarioId === 'string' && loginUsuarioId
    ? await buscarRegistro(base44, loginUsuarioId)
    : null;

  if (credencialValida(pedido, sessaoToken)) {
    return { user, login: pedido };
  }
  // Conta interna ainda SEM vínculo nenhum (tablet com sessão antiga, anterior à
  // credencial): o aparelho logado assume o vínculo agora e a autorização passa
  // a ser por vínculo nas próximas chamadas. Conta já vinculada a outra
  // identidade continua recusada — é o que impede impersonação.
  // (admin da plataforma não assume vínculo: ele já é liberado pelo papel e
  // assumiria a conta no lugar do aparelho real, travando o apontador depois)
  if (pedido && pedido.ativo !== false && !pedido.base44_user_id && user.role !== 'admin') {
    try {
      await base44.asServiceRole.entities.LoginUsuario.update(pedido.id, { base44_user_id: user.id });
    } catch (e) {
      console.error('Erro ao vincular identidade no finalizar:', e);
    }
    return { user, login: { ...pedido, base44_user_id: user.id } };
  }
  if (login && login.ativo !== false && (!loginUsuarioId || login.id === loginUsuarioId)) {
    return { user, login };
  }
  // Sem token da conta pedida e sem vínculo com a identidade, o pedido é
  // recusado (o id enviado pelo cliente não é prova de nada).
  const doSetor = ativos.find(liberaSetor);
  if (doSetor) return { user, login: doSetor };
  return { user, login: null };
}

// A credencial apresentada vale se estiver entre as sessões abertas da conta
// (uma por aparelho) ou se for a credencial atual (formato antigo). Sessões
// iniciadas antes de um encerramento feito pelo admin deixam de valer.
function credencialValida(registro, sessaoToken) {
  if (!registro || registro.ativo === false || !sessaoToken) return false;
  if (registro.sessao_token && registro.sessao_token === sessaoToken) return true;
  const sessoes = Array.isArray(registro.sessoes_ativas) ? registro.sessoes_ativas : [];
  const achada = sessoes.find(s => s && s.credencial === sessaoToken);
  if (!achada) return false;
  if (registro.sessao_encerrada_em && achada.criada_em) {
    if (new Date(achada.criada_em).getTime() <= new Date(registro.sessao_encerrada_em).getTime()) return false;
  }
  return true;
}

async function buscarRegistro(base44, id) {
  try {
    return await base44.asServiceRole.entities.LoginUsuario.get(id);
  } catch (e) {
    return null;
  }
}

// Compatibilidade: apenas o registro do chamador.
export async function getLoginUsuarioDoChamador(base44, loginUsuarioId = null) {
  const { login } = await getLoginUsuarioComUsuario(base44, loginUsuarioId);
  return login;
}

// IT Developer = registro admin vinculado ao chamador (ou admin da plataforma).
export async function ehITDeveloperDoChamador(base44, user) {
  if (!user || !user.id) return false;
  if (user.role === 'admin') return true;
  const registros = await base44.asServiceRole.entities.LoginUsuario.filter({
    base44_user_id: user.id
  });
  return (registros || []).some(r => r.tipo === 'admin' && r.ativo !== false);
}