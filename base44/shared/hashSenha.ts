// Hash/verificação de senhas (Argon2id), política de força e constantes de
// bloqueio — compartilhado entre autenticarLogin e salvarUsuarioLogin.
import { argon2id } from 'npm:hash-wasm@4.11.0';

// Anti força bruta: 5 tentativas -> bloqueio de 15 minutos (por usuário)
export const MAX_TENTATIVAS = 5;
export const BLOQUEIO_MS = 15 * 60 * 1000;

// Senhas triviais nunca aceitas (compara em minúsculas)
const SENHAS_PROIBIDAS = [
  '12345678', '123456789', '1234567890', 'password', 'senha123',
  'brasnile', 'admin123', 'qwerty123', '11111111', 'abc12345', 'senha1234'
];

// Gera hash Argon2id (perfil OWASP: 19 MiB, 2 iterações, 1 thread).
// Formato armazenado: argon2id$<saltHex>$<hashHex>
export async function hashSenha(senha) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await argon2id({
    password: String(senha),
    salt,
    parallelism: 1,
    iterations: 2,
    memorySize: 19456,
    hashLength: 32,
    outputType: 'hex'
  });
  return `argon2id$${bytesToHex(salt)}$${hash}`;
}

// Verifica a senha contra o hash armazenado. Aceita:
// - argon2id$... (formato atual)
// - pbkdf2$... e texto plano (legado, pré-migração)
// Retorna { ok, legado } — legado=true sinaliza rehash com Argon2id.
export async function verificarSenha(senha, stored) {
  if (!stored) return { ok: false, legado: false };
  if (stored.startsWith('argon2id$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return { ok: false, legado: false };
    const hash = await argon2id({
      password: String(senha),
      salt: hexToBytes(parts[1]),
      parallelism: 1,
      iterations: 2,
      memorySize: 19456,
      hashLength: 32,
      outputType: 'hex'
    });
    return { ok: hash === parts[2], legado: false };
  }
  if (stored.startsWith('pbkdf2$')) {
    return { ok: await verificarPbkdf2(senha, stored), legado: true };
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
// PBKDF2 legado (apenas verificação de hashes antigos)
// ─────────────────────────────────────────────
async function verificarPbkdf2(senha, stored) {
  try {
    const parts = stored.split('$');
    if (parts.length !== 4) return false;
    const iterations = parseInt(parts[1], 10);
    const salt = hexToBytes(parts[2]);
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      keyMaterial,
      256
    );
    return bytesToHex(new Uint8Array(bits)) === parts[3];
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