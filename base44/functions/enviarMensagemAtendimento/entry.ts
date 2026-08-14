import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

        const { nome, setor, mensagem, dataHora } = await req.json();

        if (!nome || !setor || !mensagem) {
            return Response.json(
                { error: 'Nome, setor e mensagem são obrigatórios' },
                { status: 400 }
            );
        }

        const hora = new Date(dataHora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

        // Procura conversa existente
        const conversas = await base44.asServiceRole.entities.Atendimento.filter({
            nome_usuario: nome,
            setor: setor
        });

        const novaMensagem = {
            tipo: 'usuario',
            texto: mensagem,
            hora: hora
        };

        let conversaId;
        if (conversas.length > 0) {
            // Atualiza conversa existente
            const conversa = conversas[0];
            conversaId = conversa.id;
            await base44.asServiceRole.entities.Atendimento.update(conversa.id, {
                mensagens: [...(conversa.mensagens || []), novaMensagem],
                lido: false,
                ultima_mensagem_hora: hora
            });
        } else {
            // Cria nova conversa
            const novaConversa = await base44.asServiceRole.entities.Atendimento.create({
                nome_usuario: nome,
                setor: setor,
                mensagens: [novaMensagem],
                lido: false,
                ultima_mensagem_hora: hora
            });
            conversaId = novaConversa.id;
        }

        return Response.json({ success: true, conversaId });
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        return Response.json(
            { error: error.message },
            { status: 500 }
        );
    }
});