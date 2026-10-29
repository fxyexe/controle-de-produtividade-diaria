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
  return { user, login: escolhido || lista[0] || null };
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