import { createClientFromRequest } from 'npm:@base44/sdk@0.8.50';
import { getLoginUsuarioDoChamador } from '../../shared/loginUsuarioAuth.ts';

const PRAZO_DIAS = 2;

// Exclusao automatica (chamada diariamente por workflow agendado):
// se o pedido de nomes estiver ativo e ja tiverem passado 2 dias do envio,
// exclui o usuario de quem nao preencheu o nome. Admins nunca sao excluidos.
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
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const configs = await base44.asServiceRole.entities.ConfigSistema.list();
    const config = (configs || [])[0];
    if (!config || config.pedir_nomes !== true) {
      return Response.json({ ok: true, acao: 'pedido de nomes inativo - nada a fazer' });
    }

    // Garante que existe data de envio; sem ela, o prazo comeca a contar hoje
    let inicio = config.pedir_nomes_inicio;
    if (!inicio) {
      inicio = new Date().toISOString();
      await base44.asServiceRole.entities.ConfigSistema.update(config.id, { pedir_nomes_inicio: inicio });
    }

    const prazoFinalMs = new Date(inicio).getTime() + PRAZO_DIAS * 24 * 60 * 60 * 1000;
    const agoraMs = Date.now();
    if (agoraMs < prazoFinalMs) {
      const diasRestantes = Math.ceil((prazoFinalMs - agoraMs) / (24 * 60 * 60 * 1000));
      return Response.json({ ok: true, acao: 'dentro do prazo de 2 dias', dias_restantes: diasRestantes });
    }

    // Prazo esgotado: exclui os usuarios que nao preencheram o nome (admins nunca)
    const usuarios = await base44.asServiceRole.entities.LoginUsuario.list();
    const semNome = (usuarios || []).filter(u => u.tipo !== 'admin' && u.nome_preenchido !== true);
    const excluidos = [];
    for (const u of semNome) {
      await base44.asServiceRole.entities.LoginUsuario.delete(u.id);
      excluidos.push(u.usuario);
    }

    // Reinicia a contagem para dar 2 dias a quem entrar depois da limpeza
    if (excluidos.length > 0) {
      await base44.asServiceRole.entities.ConfigSistema.update(config.id, {
        pedir_nomes_inicio: new Date().toISOString()
      });
    }

    return Response.json({ ok: true, excluidos: excluidos.length, usuarios_excluidos: excluidos });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}