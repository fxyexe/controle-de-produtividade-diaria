import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getLoginUsuarioDoChamador } from '../../shared/loginUsuarioAuth.ts';

// Assinatura padrão do Acabamento (RQ-08 a RQ-12).
// Cadastro e uso são exclusivos do IT Developer (LoginUsuario.tipo === 'admin').
export default async function (req) {
  let etapa = 'validar acesso';
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado. Entre novamente.' }, { status: 401 });

    const body = await req.json();
    const { acao, folhaId, assinaturaDataUrl } = body;

    // Autorização: precisa de uma sessão interna de IT Developer. Vários
    // funcionários compartilham a mesma identidade da plataforma, então o
    // vínculo base44_user_id pode apontar para mais de um LoginUsuario —
    // por isso verificamos o registro informado e todos os vinculados.
    let login = null;
    if (body.loginUsuarioId) {
      try {
        login = await base44.asServiceRole.entities.LoginUsuario.get(body.loginUsuarioId);
      } catch (e) {
        login = null;
      }
    }
    let ehITDeveloper = !!login && login.ativo !== false && login.tipo === 'admin';
    if (!ehITDeveloper) {
      const vinculados = await base44.asServiceRole.entities.LoginUsuario.filter({ base44_user_id: user.id });
      ehITDeveloper = (vinculados || []).some(r => r.tipo === 'admin' && r.ativo !== false);
    }
    if (!ehITDeveloper) {
      return Response.json({ error: 'Apenas o IT Developer pode cadastrar ou usar a assinatura padrão.' }, { status: 403 });
    }

    if (acao === 'salvar') {
      if (typeof assinaturaDataUrl !== 'string'
        || assinaturaDataUrl.length > 2000000
        || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(assinaturaDataUrl)) {
        return Response.json({ error: 'Assinatura inválida. Assine novamente.' }, { status: 400 });
      }
      etapa = 'salvar a assinatura padrão';
      const bytes = Uint8Array.from(atob(assinaturaDataUrl.split(',')[1]), c => c.charCodeAt(0));
      const file = new File([bytes], 'assinatura_padrao_acabamento.png', { type: 'image/png' });
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      if (!file_uri) return Response.json({ error: 'O armazenamento não confirmou o recebimento da assinatura.' }, { status: 502 });

      const configs = await base44.asServiceRole.entities.ConfigSistema.list();
      const atual = configs?.[0];
      const salvo = atual?.id
        ? await base44.asServiceRole.entities.ConfigSistema.update(atual.id, { assinatura_padrao_url: file_uri })
        : await base44.asServiceRole.entities.ConfigSistema.create({ assinatura_padrao_url: file_uri });
      return Response.json({ success: true, assinatura_padrao_url: salvo?.assinatura_padrao_url || file_uri });
    }

    if (acao === 'aplicar') {
      if (typeof folhaId !== 'string' || !folhaId) {
        return Response.json({ error: 'Selecione uma folha.' }, { status: 400 });
      }
      const configs = await base44.asServiceRole.entities.ConfigSistema.list();
      const url = configs?.[0]?.assinatura_padrao_url;
      if (!url) return Response.json({ error: 'Nenhuma assinatura padrão cadastrada.' }, { status: 400 });
      etapa = 'aplicar a assinatura padrão';
      const folha = await base44.asServiceRole.entities.FolhaQualidadeAcabamento.update(folhaId, { assinatura_url: url });
      if (!folha?.assinatura_url) throw new Error('A assinatura não foi gravada na folha.');
      return Response.json({ success: true, folha });
    }

    return Response.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch (error) {
    console.error('Falha na assinatura padrão do Acabamento', { etapa, erro: error.message });
    if (error.message?.includes('limit of integrations')) {
      return Response.json({
        error: 'Os créditos de integração do aplicativo se esgotaram e bloquearam o salvamento da assinatura. O administrador precisa verificar Plano e faturamento.',
      }, { status: 429 });
    }
    return Response.json({ error: `Não foi possível ${etapa}: ${error.message}` }, { status: 500 });
  }
}