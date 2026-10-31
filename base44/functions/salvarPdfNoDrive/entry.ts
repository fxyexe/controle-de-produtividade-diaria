import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { enviarPdfParaDrive } from '../../shared/driveArquivo.ts';
import { SETORES_DRIVE, nomearParaDrive } from '../../shared/driveNomes.ts';
import { getLoginUsuarioComUsuario } from '../../shared/loginUsuarioAuth.ts';

// Grava no Google Drive o PDF de uma folha do app (setor + folhaId).
// Nome do arquivo, pasta e sobrescrita são decididos AQUI, a partir da folha
// gravada no banco — o cliente envia apenas o conteúdo do PDF, nunca caminho ou
// nome arbitrários (antes qualquer usuário criava pastas/arquivos no Drive
// corporativo). O conteúdo precisa ser um PDF real.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado.' }, { status: 401 });

    const body = await req.json();
    const { setor, folhaId, pdfBase64, loginUsuarioId } = body || {};

    const { login } = await getLoginUsuarioComUsuario(base44, loginUsuarioId);
    let loginAutorizado = login && login.ativo !== false ? login : null;

    // Mesma exceção da finalização: conta de APONTADOR ainda sem vínculo
    // (base44_user_id) continua podendo gravar o PDF da folha que finalizou.
    if (!loginAutorizado && typeof loginUsuarioId === 'string' && loginUsuarioId) {
      try {
        const registro = await base44.asServiceRole.entities.LoginUsuario.get(loginUsuarioId);
        if (registro && registro.ativo !== false && registro.tipo === 'usuario' && !registro.base44_user_id) {
          loginAutorizado = registro;
        }
      } catch (e) {
        loginAutorizado = null;
      }
    }

    if (!loginAutorizado) {
      return Response.json({ error: 'Sua sessão interna não está ativa. Entre novamente.' }, { status: 403 });
    }

    const entidade = SETORES_DRIVE[setor];
    if (!entidade) return Response.json({ error: 'Setor inválido.' }, { status: 400 });
    if (typeof folhaId !== 'string' || !folhaId) {
      return Response.json({ error: 'folhaId obrigatório' }, { status: 400 });
    }
    if (typeof pdfBase64 !== 'string' || pdfBase64.length < 100 || pdfBase64.length > 40000000) {
      return Response.json({ error: 'PDF inválido.' }, { status: 400 });
    }
    const bytes = base64ParaBytes(pdfBase64);
    if (String.fromCharCode(...bytes.slice(0, 5)) !== '%PDF-') {
      return Response.json({ error: 'O conteúdo enviado não é um PDF.' }, { status: 400 });
    }

    const folha = await base44.asServiceRole.entities[entidade].get(folhaId);
    if (!folha) return Response.json({ error: 'Folha não encontrada.' }, { status: 404 });

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlesheets');
    if (!accessToken) {
      return Response.json({ error: 'Conta do Google não conectada' }, { status: 400 });
    }

    const { nomeArquivo, caminho, pastaLegada } = nomearParaDrive(setor, folha);
    const arquivo = await enviarPdfParaDrive({ accessToken, pdfBase64, nomeArquivo, folhaId, caminho, pastaLegada });
    return Response.json({ ok: true, arquivo });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

function base64ParaBytes(base64) {
  const limpo = base64.includes(',') ? base64.split(',').pop() : base64;
  const bin = atob(limpo);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}