import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// Login publico: compara senha hasheada (PBKDF2). Migra senhas em texto plano
// legadas para hash no primeiro login bem-sucedido. Nunca retorna a senha.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const { usuario, senha } = await req.json().catch(() => ({}));

    if (!usuario || !senha) {
      return Response.json({ error: 'Usuario e senha sao obrigatorios' }, { status: 400 });
    }

    const usuarios = await base44.asServiceRole.entities.LoginUsuario.filter({ usuario });
    const u = (usuarios || []).find(x => x.ativo === true);
    if (!u) {
      return Response.json({ error: 'Credenciais invalidas' }, { status: 401 });
    }

    const stored = u.senha || '';
    const isHash = stored.startsWith('pbkdf2$');
    let ok = false;

    if (isHash) {
      ok = await verifyPassword(senha, stored);
    } else {
      // Legado: texto plano. Compara e, se bater, migra para hash.
      ok = stored === senha;
      if (ok) {
        try {
          const newHash = await hashPassword(senha);
          await base44.asServiceRole.entities.LoginUsuario.update(u.id, { senha: newHash });
        } catch (e) {
          console.error('Erro ao migrar senha para hash:', e);
        }
      }
    }

    if (!ok) {
      return Response.json({ error: 'Credenciais invalidas' }, { status: 401 });
    }

    // Vínculo seguro: liga a conta interna à identidade Base44 do chamador.
    // As funções de edição/nome autorizam por esse vínculo (nunca por ID do cliente).
    try {
      const caller = await base44.auth.me();
      if (caller && caller.id && u.base44_user_id !== caller.id) {
        await base44.asServiceRole.entities.LoginUsuario.update(u.id, { base44_user_id: caller.id });
      }
    } catch (e) {
      console.error('Erro ao vincular identidade Base44:', e);
    }

    return Response.json({
      id: u.id,
      usuario: u.usuario,
      nome_completo: u.nome_completo,
      tipo: u.tipo,
      setores_permitidos: u.setores_permitidos || [],
      secador_vinculado: u.secador_vinculado || ''
    });
  } catch (error) {
    console.error('Erro autenticar login:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

// ─────────────────────────────────────────────
// PBKDF2 (Web Crypto) — formato: pbkdf2$iteracoes$saltHex$hashHex
// ─────────────────────────────────────────────
async function hashPassword(senha, saltHex) {
  const enc = new TextEncoder();
  const salt = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const iterations = 100000;
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2$${iterations}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyPassword(senha, stored) {
  try {
    const parts = stored.split('$');
    if (parts.length !== 4) return false;
    const iterations = parseInt(parts[1], 10);
    const saltHex = parts[2];
    const expected = parts[3];
    const enc = new TextEncoder();
    const salt = hexToBytes(saltHex);
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      keyMaterial,
      256
    );
    return bytesToHex(new Uint8Array(bits)) === expected;
  } catch (e) {
    return false;
  }
}

function hexToBytes(hex) {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return arr;
}

function bytesToHex(bytes) {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}