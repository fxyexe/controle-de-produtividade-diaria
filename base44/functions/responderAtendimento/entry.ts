import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if (user.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const { conversaId, mensagem } = await req.json();

        if (!conversaId || !mensagem) {
            return Response.json({ error: 'conversaId e mensagem são obrigatórios' }, { status: 400 });
        }

        const conversa = await base44.asServiceRole.entities.Atendimento.get(conversaId);

        const novaMensagem = {
            tipo: 'admin',
            texto: mensagem,
            hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        };

        await base44.asServiceRole.entities.Atendimento.update(conversaId, {
            mensagens: [...(conversa.mensagens || []), novaMensagem],
            ultima_mensagem_hora: novaMensagem.hora,
            lido: true
        });

        return Response.json({ success: true });
    } catch (error) {
        console.error('Erro ao responder:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});