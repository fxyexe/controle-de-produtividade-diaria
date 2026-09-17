// Autorização server-side do app: resolve o registro LoginUsuario VINCULADO à
// identidade Base44 autenticada do chamador. O vínculo (campo base44_user_id)
// é gravado no login interno (autenticarLogin). Nunca confie em
// loginUsuarioId enviado pelo cliente — qualquer ID seria spoofing (CWE-290).
export async function getLoginUsuarioDoChamador(base44) {
  const user = await base44.auth.me();
  if (!user || !user.id) return null;
  const registros = await base44.asServiceRole.entities.LoginUsuario.filter({
    base44_user_id: user.id
  });
  return (registros || [])[0] || null;
}