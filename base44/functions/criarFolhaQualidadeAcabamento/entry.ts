import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json();

        // Criar a folha usando service role (bypass auth)
        const folha = await base44.asServiceRole.entities.FolhaQualidadeAcabamento.create(body);

        return Response.json(folha);
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});