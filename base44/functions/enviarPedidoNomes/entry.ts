import { createClientFromRequest } from 'npm:@base44/sdk@0.8.50';
import { getLoginUsuarioDoChamador } from '../../shared/loginUsuarioAuth.ts';

// Envia (ou reenvia) o pedido de preenchimento de nomes para todos os usuarios:
// - zera nome_preenchido de todos os nao-admins (o aviso volta a aparecer para todos,
//   inclusive para quem ja havia preenchido - util quando mudaram os funcionarios)
// - ativa pedir_nomes e grava pedir_nomes_inicio (base do prazo de 2 dias:
//   quem nao preencher tem o usuario excluido automaticamente)
// Autorizacao: admin da plataforma ou LoginUsuario tipo 'admin' (IT Developer).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let isAdmin = user.role === 'admin';
    if (!isAdmin) {
      const loginUsuario = await getLoginUsuarioDoChamador(base44);
      isAdmin = loginUsuario?.tipo === 'admin';
    }
    if (!isAdmin) {
      return Response.json({ error: 'Forbidden: apenas o admin pode enviar o pedido de nomes' }, { status: 403 });
    }

    const agora = new Date().toISOString();

    // 1) Zera o preenchimento de todos os usuarios nao-admin (aviso volta para todos)
    const usuarios = await base44.asServiceRole.entities.LoginUsuario.list();
    const naoAdmins = (usuarios || []).filter(u => u.tipo !== 'admin');
    if (naoAdmins.length > 0) {
      await base44.asServiceRole.entities.LoginUsuario.bulkUpdate(
        naoAdmins.map(u => ({ id: u.id, nome_preenchido: false }))
      );
    }

    // 2) Ativa o pedido e grava a data de envio (prazo de 2 dias para exclusao)
    const configs = await base44.asServiceRole.entities.ConfigSistema.list();
    if (configs.length > 0) {
      await base44.asServiceRole.entities.ConfigSistema.update(configs[0].id, {
        pedir_nomes: true,
        pedir_nomes_inicio: agora
      });
    } else {
      await base44.asServiceRole.entities.ConfigSistema.create({
        pedir_nomes: true,
        pedir_nomes_inicio: agora
      });
    }

    return Response.json({
      ok: true,
      pedir_nomes: true,
      pedir_nomes_inicio: agora,
      aviso_reenviado_para: naoAdmins.length
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}