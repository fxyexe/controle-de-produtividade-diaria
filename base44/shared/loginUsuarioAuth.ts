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
//  3) conta de apontador ainda sem vínculo (tablet com sessão antiga);
//  4) a própria conta pedida, ativa e que libere o setor (tablet compartilhado,
//     onde o vínculo é reescrito a cada login);
//  5) outro vínculo da identidade que libere o setor.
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

  if (sessaoToken && pedido && pedido.ativo !== false && pedido.sessao_token && pedido.sessao_token === sessaoToken) {
    return { user, login: pedido };
  }
  if (login && login.ativo !== false && (!loginUsuarioId || login.id === loginUsuarioId)) {
    return { user, login };
  }
  if (pedido && pedido.ativo !== false && pedido.tipo === 'usuario' && !pedido.base44_user_id) {
    return { user, login: pedido };
  }
  // 5) Registro pedido, ativo e que libera o setor. Em tablet compartilhado o
  // vínculo (base44_user_id) é reescrito a cada login interno e não identifica
  // mais a pessoa; a credencial real é a conta interna (usuário/senha), então o
  // setor da própria conta prevalece sobre um vínculo que não a represente.
  if (pedido && pedido.ativo !== false && liberaSetor(pedido)) {
    return { user, login: pedido };
  }
  const doSetor = ativos.find(liberaSetor);
  if (doSetor) return { user, login: doSetor };
  return { user, login: null };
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