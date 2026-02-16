import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        // Buscar todas as folhas finalizadas
        const todasFolhas = await base44.asServiceRole.entities.FolhaProdutividade.filter({ status: 'finalizada' });

        const EQUIPES_DIA = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0')).filter(eq => eq !== '13');
        const EQUIPES_NOITE = Array.from({ length: 14 }, (_, i) => String(i + 15).padStart(2, '0')).filter(eq => !['23', '24'].includes(eq));

        let folhasAtualizadas = 0;

        for (const folha of todasFolhas) {
            // Forçar recálculo para todas as folhas
            const equipesArray = folha.turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;
            const m3PorEquipe = {};
            const capaPorEquipe = {};
            const rtPorEquipe = {};

            equipesArray.forEach(eqNum => {
                const config = folha.equipes?.find(e => e.numero === eqNum);
                
                // Calcular M³
                let totalM3Equipe = 0;
                let materialAtual = config;
                let pecasSegmento = 0;
                
                if (folha.producao) {
                    folha.producao.forEach((row) => {
                        const qtd = row[`equipe${eqNum}`] || 0;
                        
                        if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
                            if (pecasSegmento > 0 && materialAtual?.espessura_mm && materialAtual?.largura_mm && materialAtual?.comprimento_mm) {
                                const m3Segmento = pecasSegmento * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
                                totalM3Equipe += m3Segmento;
                            }
                            
                            const mudanca = row.mudancasEquipes[eqNum];
                            materialAtual = {
                                espessura_mm: mudanca.espessura,
                                largura_mm: parseInt(mudanca.dimensao.split('x')[1]) || 0,
                                comprimento_mm: parseInt(mudanca.dimensao.split('x')[2]) || 0,
                                periodos_retalho: config?.periodos_retalho || []
                            };
                            pecasSegmento = qtd;
                        } else {
                            pecasSegmento += qtd;
                        }
                    });
                    
                    if (pecasSegmento > 0 && materialAtual?.espessura_mm && materialAtual?.largura_mm && materialAtual?.comprimento_mm) {
                        const m3Segmento = pecasSegmento * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
                        totalM3Equipe += m3Segmento;
                    }
                }
                
                m3PorEquipe[eqNum] = totalM3Equipe;
                
                // Calcular Capa e RT
                const horasRT = (config?.periodos_retalho || []).reduce((total, periodo) => {
                    if (!periodo.inicio || !periodo.fim) return total;
                    const [hInicio, mInicio] = periodo.inicio.split(':').map(Number);
                    const [hFim, mFim] = periodo.fim.split(':').map(Number);
                    let minutosInicio = hInicio * 60 + mInicio;
                    let minutosFim = hFim * 60 + mFim;
                    if (minutosFim < minutosInicio) minutosFim += 24 * 60;
                    return total + ((minutosFim - minutosInicio) / 60);
                }, 0);
                
                const horasCapa = 9 - horasRT;
                
                const TABELA_VALORES = {
                    '800': { rt: 15.1, capa: 22.1 },
                    '650': { rt: 14.1, capa: 21.1 },
                    '500': { rt: 13.1, capa: 19.1 },
                    '400': { rt: 12.1, capa: 18.1 },
                    '300': { rt: 11.1, capa: 17.1 },
                    '200': { rt: 10.1, capa: 15.1 },
                    '80': { rt: 9.1, capa: 10.1 }
                };
                
                const resultados = {};
                Object.keys(TABELA_VALORES).forEach(col => {
                    const valores = TABELA_VALORES[col];
                    const totalCalc = (horasRT * valores.rt) + (horasCapa * valores.capa);
                    resultados[col] = { resultado: totalCalc / 9, valores };
                });
                
                let colunaMaisProxima = '800';
                let menorDiferenca = Infinity;
                Object.keys(resultados).forEach(col => {
                    const diff = Math.abs(totalM3Equipe - resultados[col].resultado);
                    if (diff < menorDiferenca) {
                        menorDiferenca = diff;
                        colunaMaisProxima = col;
                    }
                });
                
                // Só calcular se a equipe produziu algo
                if (totalM3Equipe > 0) {
                    const res = resultados[colunaMaisProxima];
                    const capaFinal = totalM3Equipe - res.resultado + res.valores.capa;
                    const rtFinal = capaFinal - 7;
                    
                    // Salvar individualmente se cada valor for positivo
                    if (capaFinal > 0) {
                        capaPorEquipe[eqNum] = capaFinal;
                    }
                    if (rtFinal > 0) {
                        rtPorEquipe[eqNum] = rtFinal;
                    }
                }
            });

            // Atualizar folha
            await base44.asServiceRole.entities.FolhaProdutividade.update(folha.id, {
                totalM3Mesclado: {
                    total: Object.values(m3PorEquipe).reduce((a, b) => a + b, 0),
                    porEquipe: m3PorEquipe,
                    capaPorEquipe,
                    rtPorEquipe
                }
            });

            folhasAtualizadas++;
        }

        return Response.json({ 
            success: true, 
            folhasAtualizadas,
            totalFolhas: todasFolhas.length,
            message: `${folhasAtualizadas} folhas atualizadas com sucesso!`
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});