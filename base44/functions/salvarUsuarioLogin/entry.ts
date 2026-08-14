import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// Cria ou atualiza um usuario de LoginUsuario com senha hasheada (PBKDF2).
// Apenas admins da plataforma (base44.auth.me().role === 'admin').
// Em edicao, se "senha" vier vazia, mantem a senha atual.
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

    const dados = {
      usuario,
      nome_completo,
      tipo: tipo || 'usuario',
      setores_permitidos: setores_permitidos || [],
      secador_vinculado: secador_vinculado || '',
      ativo: ativo !== undefined ? ativo : true
    };

    if (id) {
      const updateData = { ...dados };
      if (senha && String(senha).trim() !== '') {
        updateData.senha = await hashPassword(senha);
      }
      const atualizado = await base44.asServiceRole.entities.LoginUsuario.update(id, updateData);
      return Response.json({ ok: true, usuario: sanitize(atualizado) });
    } else {
      if (!senha || String(senha).trim() === '') {
        return Response.json({ error: 'Senha obrigatoria para novo usuario' }, { status: 400 });
      }
      const criado = await base44.asServiceRole.entities.LoginUsuario.create({ ...dados, senha: await hashPassword(senha) });
      return Response.json({ ok: true, usuario: sanitize(criado) });
    }
  } catch (error) {
    console.error('Erro salvar usuario login:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

function sanitize(u) {
  if (!u) return u;
  const { senha, ...rest } = u;
  return rest;
}

async function hashPassword(senha) {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iterations = 100000;
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2$${iterations}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}

function bytesToHex(bytes) {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}