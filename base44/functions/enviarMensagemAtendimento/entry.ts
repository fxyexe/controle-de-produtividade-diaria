import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

        const { setor, mensagem, dataHora } = await req.json();

        const setoresValidos = ['colagem', 'acabamento', 'secador', 'laminadora', 'estoque'];
        if (!setor || !setoresValidos.includes(setor)) {
            return Response.json({ error: 'Setor inválido' }, { status: 400 });
        }
        if (!mensagem) {
            return Response.json({ error: 'Mensagem é obrigatória' }, { status: 400 });
        }

        // Identidade verificada: usa o nome do usuário autenticado, não o campo do cliente,
        // impedindo impessoção (enviar mensagens em nome de outro usuário).
        const nomeUsuario = user.full_name || user.email;
        if (!nomeUsuario) {
            return Response.json({ error: 'Não foi possível identificar o usuário' }, { status: 400 });
        }

        const hora = new Date(dataHora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

        // A conversa é identificada pela conta de plataforma (user.id), nunca pelo
        // nome de exibição: dois usuários homônimos passariam a dividir a mesma
        // thread. O nome fica apenas para exibição no painel do admin.
        const conversas = await base44.asServiceRole.entities.Atendimento.filter({
            usuario_id: user.id,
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
                nome_usuario: nomeUsuario,
                mensagens: [...(conversa.mensagens || []), novaMensagem],
                lido: false,
                ultima_mensagem_hora: hora
            });
        } else {
            // Cria nova conversa
            const novaConversa = await base44.asServiceRole.entities.Atendimento.create({
                nome_usuario: nomeUsuario,
                usuario_id: user.id,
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