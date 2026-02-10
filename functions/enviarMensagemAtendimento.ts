import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { nome, email, mensagem, dataHora } = await req.json();

        if (!nome || !email || !mensagem) {
            return Response.json(
                { error: 'Nome, email e mensagem são obrigatórios' },
                { status: 400 }
            );
        }

        const dataFormatada = new Date(dataHora).toLocaleString('pt-BR');

        // Envia email para você
        await base44.integrations.Core.SendEmail({
            to: 'rodrigosevero2002@gmail.com',
            subject: `Nova mensagem de atendimento - ${nome}`,
            body: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #2563eb;">Nova Mensagem de Atendimento</h2>
                    
                    <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <p><strong>Nome:</strong> ${nome}</p>
                        <p><strong>Email:</strong> ${email}</p>
                        <p><strong>Data/Hora:</strong> ${dataFormatada}</p>
                    </div>
                    
                    <div style="background-color: #ffffff; padding: 20px; border-left: 4px solid #2563eb; margin: 20px 0;">
                        <h3 style="margin-top: 0; color: #1e293b;">Mensagem:</h3>
                        <p style="white-space: pre-wrap; color: #475569;">${mensagem}</p>
                    </div>
                    
                    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
                    
                    <p style="color: #64748b; font-size: 12px;">
                        Para responder, envie um email para: ${email}
                    </p>
                </div>
            `
        });

        return Response.json({ success: true });
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        return Response.json(
            { error: error.message },
            { status: 500 }
        );
    }
});