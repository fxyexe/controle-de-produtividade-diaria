import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { hashSenha, validarForcaSenha } from '../../shared/hashSenha.ts';
import { secadorPorUsuario } from '../../shared/secadorUsuario.ts';

// Cria ou atualiza um usuário de LoginUsuario com senha hasheada (PBKDF2).
// Apenas admins da plataforma (base44.auth.me().role === 'admin').
// Em edição, se "senha" vier vazia, mantém a senha atual.
// Rejeita senhas extremamente fracas (mínimo 8 caracteres, sem senhas triviais).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const { id, usuario, senha, nome_completo, tipo, setores_permitidos, secador_vinculado, ativo } = body;

    if (!usuario || !nome_completo) {
      return Response.json({ error: 'Usuario e nome_completo sao obrigatorios' }, { status: 400 });
    }

    // Política de senha: valida sempre que uma senha for definida (novo usuário ou troca)
    if (senha && String(senha).trim() !== '') {
      const erro = validarForcaSenha(senha, usuario);
      if (erro) return Response.json({ error: erro }, { status: 400 });
    }

    // Vínculo automático pelo nome de usuário (OMECO01/OMECO02/INDUMEC/FEZER):
    // o secador é derivado do login e o setor "secador" é liberado junto.
    const secadorDerivado = secadorPorUsuario(usuario);
    const setores = Array.isArray(setores_permitidos) ? [...setores_permitidos] : [];
    if (secadorDerivado && !setores.includes('secador')) setores.push('secador');

    const dados = {
      usuario,
      nome_completo,
      tipo: tipo || 'usuario',
      setores_permitidos: setores,
      // O vínculo de secador só existe junto do setor Secador
      secador_vinculado: setores.includes('secador')
        ? (secadorPorUsuario(secador_vinculado) || secadorDerivado || '')
        : '',
      ativo: ativo !== undefined ? ativo : true
    };

    if (id) {
      const updateData = { ...dados };
      if (senha && String(senha).trim() !== '') {
        updateData.senha = await hashSenha(senha);
      }
      const atualizado = await base44.asServiceRole.entities.LoginUsuario.update(id, updateData);
      return Response.json({ ok: true, usuario: sanitize(atualizado) });
    } else {
      if (!senha || String(senha).trim() === '') {
        return Response.json({ error: 'Senha obrigatoria para novo usuario' }, { status: 400 });
      }
      const criado = await base44.asServiceRole.entities.LoginUsuario.create({ ...dados, senha: await hashSenha(senha) });
      return Response.json({ ok: true, usuario: sanitize(criado) });
    }
  } catch (error) {
    console.error('Erro salvar usuario login:', error);
    return Response.json({ error: 'Erro ao salvar usuario' }, { status: 500 });
  }
}

function sanitize(u) {
  if (!u) return u;
  const { senha, ...rest } = u;
  return rest;
}