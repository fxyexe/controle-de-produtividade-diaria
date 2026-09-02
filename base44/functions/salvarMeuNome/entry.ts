import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Salva (ou consulta) o nome proprio do usuario LoginUsuario.
// - Sem "nome" na chamada: modo consulta -> retorna nome_preenchido e nome_completo.
// - Com "nome": salva com a primeira letra de cada palavra em maiuscula
//   ("ruan ribeiro" -> "Ruan Ribeiro") e marca nome_preenchido = true.
// Exige usuario autenticado na plataforma (mesmo padrao das demais funcoes do app).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { loginUsuarioId, nome } = body;
    if (!loginUsuarioId) return Response.json({ error: 'loginUsuarioId obrigatorio' }, { status: 400 });

    const loginUsuario = await base44.asServiceRole.entities.LoginUsuario.get(loginUsuarioId);
    if (!loginUsuario) return Response.json({ error: 'LoginUsuario nao encontrado' }, { status: 404 });

    const nomeEnviado = nome === undefined || nome === null ? '' : String(nome).trim();
    if (nomeEnviado === '') {
      return Response.json({
        nome_preenchido: loginUsuario.nome_preenchido === true,
        nome_completo: loginUsuario.nome_completo
      });
    }

    const nomeFinal = titleCase(nomeEnviado.replace(/\s+/g, ' '));
    if (nomeFinal.length < 2 || nomeFinal.length > 80) {
      return Response.json({ error: 'Nome invalido (2 a 80 caracteres)' }, { status: 400 });
    }

    await base44.asServiceRole.entities.LoginUsuario.update(loginUsuarioId, {
      nome_completo: nomeFinal,
      nome_preenchido: true
    });

    return Response.json({ ok: true, nome_completo: nomeFinal, nome_preenchido: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

function titleCase(s) {
  return s.split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}