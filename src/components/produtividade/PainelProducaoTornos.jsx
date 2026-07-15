import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2 } from 'lucide-react';
import { format } from 'date-fns';

const TORNOS = ['BENECK 1', 'BENECK 2', 'PET 1', 'PET 2', 'PET 5', 'TORNO 6'];

/**
 * Classifica o material com base nas dimensões (cm) e espessura (mm).
 * Regras:
 * - 130x129 ou 128x126 → MIOLO COLA
 * - 252x128 ou 257x130 → CAPA
 * - 291x130 → MIOLO NOVENTINHA
 * - 255x127 → EUCA EXPORTAÇÃO
 * Formato: "TIPO L,LLM x C,CCM x E,Emm"
 */
function classificarMaterial(comp, larg, esp, materialText) {
    if (!comp || !larg || comp === 0 || larg === 0) return null;

    const c = Math.round(comp);
    const l = Math.round(larg);
    const pairs = [[c, l], [l, c]];

    let tipo = null;
    for (const [a, b] of pairs) {
        // MIOLO COLA: 130x129, 128x126
        if ((Math.abs(a - 130) <= 2 && Math.abs(b - 129) <= 2) ||
            (Math.abs(a - 128) <= 2 && Math.abs(b - 126) <= 2)) {
            tipo = 'MIOLO COLA';
            break;
        }
        // CAPA: 252x128, 257x130
        if ((Math.abs(a - 252) <= 2 && Math.abs(b - 128) <= 2) ||
            (Math.abs(a - 257) <= 2 && Math.abs(b - 130) <= 2)) {
            tipo = 'CAPA';
            break;
        }
        // MIOLO NOVENTINHA: 291x130
        if (Math.abs(a - 291) <= 2 && Math.abs(b - 130) <= 2) {
            tipo = 'MIOLO NOVENTINHA';
            break;
        }
        // EUCA EXPORTAÇÃO: 255x127
        if (Math.abs(a - 255) <= 2 && Math.abs(b - 127) <= 2) {
            tipo = 'EUCA EXPORTAÇÃO';
            break;
        }
    }

    const maxDim = Math.max(comp, larg);
    const minDim = Math.min(comp, larg);
    const maxStr = (maxDim / 100).toFixed(2).replace('.', ',');
    const minStr = (minDim / 100).toFixed(2).replace('.', ',');
    const espVal = parseFloat(esp) || 0;
    const espStr = espVal > 0 ? espVal.toFixed(1).replace('.', ',') : '';

    const label = tipo || (materialText && materialText !== 'N/D' ? materialText.toUpperCase() : null);
    if (!label) return null;

    return `${label} ${maxStr}M x ${minStr}M${espStr ? ` x ${espStr}mm` : ''}`;
}

const TORNOS_COLORS = {
    'BENECK 1': 'from-blue-950/60 to-blue-900/40 border-blue-700/50',
    'BENECK 2': 'from-cyan-950/60 to-cyan-900/40 border-cyan-700/50',
    'PET 1': 'from-green-950/60 to-green-900/40 border-green-700/50',
    'PET 2': 'from-emerald-950/60 to-emerald-900/40 border-emerald-700/50',
    'PET 5': 'from-teal-950/60 to-teal-900/40 border-teal-700/50',
    'TORNO 6': 'from-amber-950/60 to-amber-900/40 border-amber-700/50',
};

export default function PainelProducaoTornos() {
    const hoje = format(new Date(), 'yyyy-MM-dd');
    const [tornosData, setTornosData] = useState({});
    const [loading, setLoading] = useState(true);

    const carregar = async () => {
        try {
            const folhas = await base44.entities.FolhaQualidadeLaminacao.filter({ data: hoje });
            const data = {};
            TORNOS.forEach(t => { data[t] = []; });

            (folhas || []).forEach(folha => {
                const torno = folha.torno;
                if (!torno || !data[torno]) return;

                const descricoes = new Set();
                (folha.registros || []).forEach(reg => {
                    const comp = parseFloat(reg.comp) || 0;
                    const larg = parseFloat(reg.larg_freq) || 0;
                    const esp = parseFloat(reg.esp_freq) || 0;
                    const matText = reg.material || '';
                    if (comp > 0 && larg > 0) {
                        const desc = classificarMaterial(comp, larg, esp, matText);
                        if (desc) descricoes.add(desc);
                    }
                });

                // Fallback: materiais_clientes do cabeçalho da folha
                if (descricoes.size === 0 && folha.materiais_clientes) {
                    (folha.materiais_clientes || []).forEach(mc => {
                        if (mc.material && mc.material !== 'N/D') {
                            descricoes.add(mc.material.toUpperCase());
                        }
                    });
                }

                if (descricoes.size > 0) {
                    data[torno] = Array.from(descricoes);
                }
            });

            setTornosData(data);
        } catch (e) {
            console.error('Erro ao carregar produção dos tornos:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        carregar();
        const interval = setInterval(carregar, 30000);
        return () => clearInterval(interval);
    }, [hoje]);

    const temDados = Object.values(tornosData).some(arr => arr && arr.length > 0);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-3 print:hidden">
                <Loader2 className="w-4 h-4 animate-spin text-white/60" />
                <span className="ml-2 text-xs text-white/60">Carregando produção dos tornos...</span>
            </div>
        );
    }

    if (!temDados) return null;

    return (
        <div className="w-full max-w-5xl bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 print:hidden shadow-lg">
            <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                <span className="w-6 h-6 bg-gradient-to-br from-amber-500 to-orange-600 rounded flex items-center justify-center text-white text-xs">🏭</span>
                Produção Tornos — Laminadora
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                {TORNOS.map(torno => (
                    <div key={torno} className={`border rounded-lg p-2.5 bg-gradient-to-br ${TORNOS_COLORS[torno] || 'from-slate-800/60 to-slate-900/40 border-slate-600/50'}`}>
                        <p className="text-[11px] font-bold text-white/90 mb-1">{torno}</p>
                        {tornosData[torno]?.length > 0 ? (
                            <div className="space-y-1">
                                {tornosData[torno].map((desc, i) => (
                                    <p key={i} className="text-[10px] text-white/70 leading-tight font-medium">{desc}</p>
                                ))}
                            </div>
                        ) : (
                            <p className="text-[10px] text-white/40 italic">Sem dados</p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}