import React from 'react';

export default function ResumoProducaoPorEquipe({ producao, equipes, totalM3Mesclado }) {
    const EQUIPES_NUMS = equipes.map(eq => eq.numero);
    
    // Calcular Capa e RT por equipe
    const calcularCapaRT = (eqNum) => {
        // Se tiver valores pré-calculados (folha mesclada), usar eles
        if (totalM3Mesclado?.capaPorEquipe && totalM3Mesclado?.rtPorEquipe) {
            return {
                capa: totalM3Mesclado.capaPorEquipe[eqNum] || 0,
                rt: totalM3Mesclado.rtPorEquipe[eqNum] || 0,
                m3: totalM3Mesclado.porEquipe?.[eqNum] || 0
            };
        }
        
        // Senão, calcular normalmente
        const config = equipes.find(e => e.numero === eqNum);
        if (!config) return { capa: 0, rt: 0 };
        
        // Calcular horas de retalho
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
        
        // Calcular M³ total da equipe (considerando mudanças de material)
        let totalM3Equipe = 0;
        let materialAtual = config;
        let pecasSegmento = 0;
        
        producao.forEach((row) => {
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
                    comprimento_mm: parseInt(mudanca.dimensao.split('x')[2]) || 0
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
        
        // Tabela de valores de referência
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
        
        const res = resultados[colunaMaisProxima];
        const capaFinal = totalM3Equipe - res.resultado + res.valores.capa;
        const rtFinal = capaFinal - 7;
        
        return { capa: capaFinal, rt: rtFinal, m3: totalM3Equipe };
    };
    
    // Calcular resumo por equipe
    const calcularResumo = () => {
        const resumoPorEquipe = {};

        EQUIPES_NUMS.forEach(eqNum => {
            const config = equipes.find(e => e.numero === eqNum);
            resumoPorEquipe[eqNum] = [];

            // Mapear materiais usados ao longo do dia
            let materialAtual = null;
            let pecasAcumuladas = 0;

            producao.forEach((row, idx) => {
                const qtd = row[`equipe${eqNum}`] || 0;

                // Verificar se há mudança de material
                if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
                    // Salvar material anterior se tiver peças
                    if (pecasAcumuladas > 0 && materialAtual) {
                        const m3 = pecasAcumuladas * (materialAtual.espessura / 1000) * (materialAtual.largura / 1000) * (materialAtual.comprimento / 1000);
                        resumoPorEquipe[eqNum].push({
                            dimensao: `${materialAtual.espessura}x${materialAtual.largura}x${materialAtual.comprimento}`,
                            pecas: pecasAcumuladas,
                            m3: m3
                        });
                    }

                    // Novo material
                    const mudanca = row.mudancasEquipes[eqNum];
                    materialAtual = {
                        espessura: mudanca.espessura,
                        largura: parseInt(mudanca.dimensao.split('x')[1]) || 0,
                        comprimento: parseInt(mudanca.dimensao.split('x')[2]) || 0
                    };
                    pecasAcumuladas = qtd;
                } else {
                    // Continuar com material atual
                    if (!materialAtual && config?.espessura_mm && config?.largura_mm && config?.comprimento_mm) {
                        materialAtual = {
                            espessura: config.espessura_mm,
                            largura: config.largura_mm,
                            comprimento: config.comprimento_mm
                        };
                    }
                    pecasAcumuladas += qtd;
                }
            });

            // Salvar material final
            if (pecasAcumuladas > 0 && materialAtual) {
                const m3 = pecasAcumuladas * (materialAtual.espessura / 1000) * (materialAtual.largura / 1000) * (materialAtual.comprimento / 1000);
                resumoPorEquipe[eqNum].push({
                    dimensao: `${materialAtual.espessura}x${materialAtual.largura}x${materialAtual.comprimento}`,
                    pecas: pecasAcumuladas,
                    m3: m3
                });
            }
        });

        return resumoPorEquipe;
    };

    const resumo = calcularResumo();

    // Filtrar apenas equipes com produção
    const equipesComProducao = EQUIPES_NUMS.filter(eqNum => resumo[eqNum].length > 0);

    if (equipesComProducao.length === 0) {
        return null;
    }

    return (
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-4">📊 Produtividade das Equipes por Hora</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {equipesComProducao.map(eqNum => {
                    const capaRT = calcularCapaRT(eqNum);
                    return (
                        <div key={eqNum} className="border border-slate-200 rounded-lg p-4 bg-gradient-to-br from-slate-50 to-white">
                            <h4 className="font-semibold text-blue-600 mb-3">Equipe {eqNum}</h4>
                            <div className="space-y-2">
                                {resumo[eqNum].map((item, idx) => (
                                    <div key={idx} className="bg-white border border-slate-100 rounded-md p-3">
                                        <p className="text-sm font-medium text-slate-700">{item.dimensao}</p>
                                        <div className="flex justify-between items-center mt-1">
                                            <span className="text-xs text-slate-500">Peças:</span>
                                            <span className="text-sm font-semibold text-blue-600">{item.pecas}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs text-slate-500">M³:</span>
                                            <span className="text-sm font-semibold text-green-600">{item.m3.toFixed(3)}</span>
                                        </div>
                                    </div>
                                ))}
                                {/* Mostrar Capa e RT */}
                                <div className="mt-3 pt-3 border-t border-slate-200">
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs font-medium text-slate-600">Capa:</span>
                                        <span className="text-sm font-bold text-purple-600">{capaRT.capa.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between items-center mt-1">
                                        <span className="text-xs font-medium text-slate-600">RT:</span>
                                        <span className="text-sm font-bold text-orange-600">{capaRT.rt.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}