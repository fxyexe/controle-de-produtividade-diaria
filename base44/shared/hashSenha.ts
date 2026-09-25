// Hash/verificação de senhas — PBKDF2-HMAC-SHA256 via WebCrypto nativo.
// IMPORTANTE: o runtime das funções DESABILITA WebAssembly ("Wasm code
// generation disallowed by embedder"), portanto bibliotecas Argon2 (hash-wasm
// e similares, todas baseadas em WASM) falham em tempo de execução. Usamos
// PBKDF2 do WebCrypto, que é nativo e permitido, com iterações no padrão OWASP.
// Formato armazenado: pbkdf2$<iteracoes>$<saltHex>$<hashHex>
export const MAX_TENTATIVAS = 5;
export const BLOQUEIO_MS = 15 * 60 * 1000;

// OWASP recomenda 600.000, mas o runtime das funções limita PBKDF2 a 100.000
// iterações ("iteration counts above 100000 are not supported") — usamos o
// teto máximo permitido, reforçado pelo bloqueio anti-força-bruta.
export const ITERACOES_ATUAL = 100000;

// Senhas triviais nunca aceitas (compara em minúsculas)
const SENHAS_PROIBIDAS = [
  '12345678', '123456789', '1234567890', 'password', 'senha123',
  'brasnile', 'admin123', 'qwerty123', '11111111', 'abc12345', 'senha1234'
];

// Gera hash PBKDF2 (SHA-256) com iterações atuais e salt aleatório de 16 bytes.
export async function hashSenha(senha) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivarPbkdf2(String(senha), salt, ITERACOES_ATUAL);
  return `pbkdf2$${ITERACOES_ATUAL}$${bytesToHex(salt)}$${bytesToHex(hash)}`;
}

// Verifica a senha contra o hash armazenado. Aceita:
// - pbkdf2$... (formato atual; hashes com iterações antigas são rehashados)
// - texto plano (legado, pré-migração — rehashado no primeiro login)
// Retorna { ok, legado } — legado=true sinaliza rehash com iterações atuais.
export async function verificarSenha(senha, stored) {
  if (!stored) return { ok: false, legado: false };
  if (stored.startsWith('pbkdf2$')) {
    const parts = stored.split('$');
    if (parts.length !== 4) return { ok: false, legado: false };
    const ok = await verificarPbkdf2(String(senha), stored);
    const iteracoes = parseInt(parts[1], 10) || 0;
    return { ok, legado: ok && iteracoes < ITERACOES_ATUAL };
  }
  // Legado em texto plano: compara e sinaliza para rehash imediato
  return { ok: stored === senha, legado: true };
}

// Política mínima: rejeita senhas extremamente fracas.
// Retorna null (ok) ou mensagem de erro.
export function validarForcaSenha(senha, usuario) {
  const s = String(senha || '');
  if (s.trim().length < 8) return 'A senha deve ter no mínimo 8 caracteres';
  if (usuario && s.toLowerCase() === String(usuario).toLowerCase()) {
    return 'A senha não pode ser igual ao nome de usuário';
  }
  if (SENHAS_PROIBIDAS.includes(s.toLowerCase())) {
    return 'Esta senha é fraca demais — escolha uma senha mais forte';
  }
  return null;
}

// ─────────────────────────────────────────────
// PBKDF2 (WebCrypto nativo)
// ─────────────────────────────────────────────
async function derivarPbkdf2(senha, salt, iteracoes) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: iteracoes, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

async function verificarPbkdf2(senha, stored) {
  try {
    const parts = stored.split('$');
    if (parts.length !== 4) return false;
    const iteracoes = parseInt(parts[1], 10);
    const salt = hexToBytes(parts[2]);
    const hash = await derivarPbkdf2(senha, salt, iteracoes);
    return bytesToHex(hash) === parts[3];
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