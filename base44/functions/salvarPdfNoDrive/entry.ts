import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { enviarPdfParaDrive } from '../../shared/driveArquivo.ts';
import { SETORES_DRIVE, nomearParaDrive } from '../../shared/driveNomes.ts';
import { resolverLoginAutorizado } from '../../shared/loginUsuarioAuth.ts';

// Setor de permissão (LoginUsuario.setores_permitidos) de cada destino do Drive.
const SETOR_PERMISSAO = { producao: 'colagem' };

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
    const { setor, folhaId, pdfBase64, loginUsuarioId, sessaoToken } = body || {};

    const entidade = SETORES_DRIVE[setor];
    if (!entidade) return Response.json({ error: 'Setor inválido.' }, { status: 400 });

    const setorPermissao = SETOR_PERMISSAO[setor] || setor;
    // Autoriza pela credencial da sessão interna (sessaoToken) ou pelo vínculo
    // com a identidade autenticada — o id enviado pelo cliente, sozinho, nunca
    // autoriza (permitia impersonar contas de apontador sem vínculo).
    const { login: loginAutorizado } = await resolverLoginAutorizado(base44, {
      loginUsuarioId,
      sessaoToken,
      setor: setorPermissao,
    });
    const permitido = !!loginAutorizado && (
      loginAutorizado.tipo === 'admin'
      || loginAutorizado.tipo === 'encarregado_qualidade'
      || loginAutorizado.tipo === 'encarregado_producao'
      || loginAutorizado.setores_permitidos?.includes(setorPermissao)
    );
    if (!permitido) {
      return Response.json({ error: 'Sua sessão interna não está ativa para este setor. Entre novamente.' }, { status: 403 });
    }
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