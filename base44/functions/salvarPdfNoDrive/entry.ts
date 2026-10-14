import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { enviarPdfParaDrive } from '../../shared/driveArquivo.ts';

// Recebe um PDF em base64 (gerado a partir dos dados da folha) e grava no Google
// Drive do responsável pelo app, criando a estrutura de pastas informada em `caminho`.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { pdfBase64, nomeArquivo, folhaId, caminho } = body || {};

    if (!pdfBase64 || !nomeArquivo) {
      return Response.json({ error: 'pdfBase64 e nomeArquivo são obrigatórios' }, { status: 400 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlesheets');
    if (!accessToken) {
      return Response.json({ error: 'Conta do Google não conectada' }, { status: 400 });
    }

    const arquivo = await enviarPdfParaDrive({ accessToken, pdfBase64, nomeArquivo, folhaId, caminho });
    return Response.json({ ok: true, arquivo });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}