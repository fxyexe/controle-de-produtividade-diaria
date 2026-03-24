import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Buscar relatórios do dia anterior
        const ontem = new Date();
        ontem.setDate(ontem.getDate() - 1);
        const dataOntem = ontem.toISOString().split('T')[0];
        
        const folhas = await base44.asServiceRole.entities.FolhaProdutividade.filter({
            data: dataOntem,
            status: 'finalizada'
        });
        
        if (folhas.length === 0) {
            return Response.json({ 
                message: 'Nenhuma folha finalizada encontrada para enviar',
                data: dataOntem 
            });
        }
        
        // Calcular totais
        let totalPecas = 0;
        let totalM3 = 0;
        
        folhas.forEach(folha => {
            if (folha.producao) {
                folha.producao.forEach(row => {
                    totalPecas += row.total || 0;
                });
            }
            if (folha.totalM3Mesclado?.total) {
                totalM3 += folha.totalM3Mesclado.total;
            }
        });
        
        // Obter token do Gmail
        const accessToken = await base44.asServiceRole.connectors.getAccessToken('gmail');
        
        // Construir email em HTML
        const htmlBody = `
            <html>
                <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #1f2937;">Relatório de Produção Diário</h2>
                    <p><strong>Data:</strong> ${new Date(dataOntem).toLocaleDateString('pt-BR')}</p>
                    
                    <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="margin-top: 0; color: #374151;">Resumo Geral</h3>
                        <p><strong>Total de Folhas:</strong> ${folhas.length}</p>
                        <p><strong>Total de Peças:</strong> ${totalPecas.toLocaleString('pt-BR')}</p>
                        <p><strong>Total M³:</strong> ${totalM3.toFixed(3)} m³</p>
                    </div>
                    
                    <h3 style="color: #374151;">Detalhamento por Folha</h3>
                    ${folhas.map((folha, idx) => `
                        <div style="border-left: 3px solid #3b82f6; padding-left: 15px; margin: 15px 0;">
                            <h4 style="margin: 5px 0; color: #1f2937;">Folha ${idx + 1} - ${folha.descricao || 'Sem descrição'}</h4>
                            <p style="margin: 5px 0;"><strong>Turno:</strong> ${folha.turno === 'dia' ? 'Dia' : 'Noite'}</p>
                            <p style="margin: 5px 0;"><strong>Qualidade:</strong> ${folha.qualidade || '-'}</p>
                            <p style="margin: 5px 0;"><strong>Contrato:</strong> ${folha.contrato || '-'}</p>
                            ${folha.totalM3Mesclado?.total ? `<p style="margin: 5px 0;"><strong>Volume:</strong> ${folha.totalM3Mesclado.total.toFixed(3)} m³</p>` : ''}
                        </div>
                    `).join('')}
                    
                    <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
                    <p style="color: #6b7280; font-size: 12px;">
                        Este é um relatório automático gerado pelo sistema PCP - Brasnile Industrial LTDA
                    </p>
                </body>
            </html>
        `;
        
        // Criar mensagem em formato MIME
        const subject = `Relatório de Produção - ${new Date(dataOntem).toLocaleDateString('pt-BR')}`;
        const to = 'producao@brasnile.com.br'; // Altere para o email desejado
        
        const message = [
            `To: ${to}`,
            'Content-Type: text/html; charset=utf-8',
            'MIME-Version: 1.0',
            `Subject: ${subject}`,
            '',
            htmlBody
        ].join('\n');
        
        const encodedMessage = btoa(unescape(encodeURIComponent(message)))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
        
        // Enviar email via Gmail API
        const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                raw: encodedMessage
            })
        });
        
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Erro ao enviar email: ${error}`);
        }
        
        return Response.json({ 
            success: true, 
            message: 'Relatório enviado com sucesso',
            data: dataOntem,
            totalFolhas: folhas.length,
            totalPecas,
            totalM3: totalM3.toFixed(3)
        });
        
    } catch (error) {
        console.error('Erro:', error);
        return Response.json({ 
            error: error.message 
        }, { status: 500 });
    }
});