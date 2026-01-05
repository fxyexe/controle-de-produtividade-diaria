import React from 'react';

const EQUIPES_NUMS = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0'));

export default function ResumoProducaoPorEquipe({ producao, equipes }) {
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
            <h3 className="text-lg font-bold text-slate-800 mb-4">📊 Resumo de Produção por Equipe e Material</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {equipesComProducao.map(eqNum => (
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
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}