import React, { useMemo } from 'react';

// Extrai a espessura-alvo (mm) de um texto de material.
// Aceita "3,1mm COMPENSADO" e o formato "LARG x COMP x ESP" (ex.: 1,28x1,26x3,1).
function extrairEspessuraAlvoTexto(txt) {
    if (!txt) return null;
    let m = String(txt).match(/(\d+(?:[.,]\d+)?)\s*mm/i);
    if (m) {
        const v = parseFloat(m[1].replace(',', '.'));
        if (!isNaN(v) && v > 0) return v;
    }
    const partes = String(txt).split(/\s*x\s*/i);
    if (partes.length >= 3) {
        const v = parseFloat(partes[2].replace(',', '.').trim());
        if (!isNaN(v) && v > 0) return v;
    }
    return null;
}

// Extrai a espessura-alvo (mm) da descrição do material. Ex.: "3,1mm COMPENSADO" -> 3.1
function extrairEspessuraAlvo(materiais_clientes) {
    if (!Array.isArray(materiais_clientes)) return null;
    for (const mc of materiais_clientes) {
        const v = extrairEspessuraAlvoTexto(mc?.material);
        if (v) return v;
    }
    return null;
}

// Retorna o valor que mais apareceu em um campo (esp_minima / esp_freq / esp_maxima)
function valorMaisFrequente(registros, campo) {
    const counts = {};
    for (const r of registros || []) {
        const v = r?.[campo];
        if (v != null && v > 0) {
            const key = Number(v).toFixed(2);
            counts[key] = (counts[key] || 0) + 1;
        }
    }
    let best = null, bestCount = 0;
    for (const [k, c] of Object.entries(counts)) {
        if (c > bestCount) { bestCount = c; best = parseFloat(k); }
    }
    return { valor: best, count: bestCount };
}

// Mesma lógica da tabela: verde (no alvo), amarelo (desvio 0,1mm), vermelho (desvio 0,2mm+)
function corStatus(valor, alvo) {
    if (!alvo || !valor || valor <= 0) return { hex: '#64748b', nome: 'sem dados' };
    const diff = Math.abs(valor - alvo);
    if (diff < 0.05) return { hex: '#22c55e', nome: 'no alvo' };
    if (diff < 0.15) return { hex: '#eab308', nome: 'próximo' };
    return { hex: '#ef4444', nome: 'fora' };
}

// Calcula máximo/frequente/mínimo a partir das 20 lâminas da entrada da conferência
// (mesma fonte usada pelos gráficos de espessura e umidade do dashboard).
function statsLaminas(entry) {
    if (!entry) return null;
    const vals = Array.from({ length: 20 }, (_, i) => {
        const v = parseFloat(entry[`lamina_${String(i + 1).padStart(2, '0')}`]);
        return isNaN(v) ? 0 : v;
    }).filter(v => v > 0);
    if (vals.length === 0) return null;

    const contagem = {};
    vals.forEach(v => { const k = v.toFixed(2); contagem[k] = (contagem[k] || 0) + 1; });
    const freqEntry = Object.entries(contagem).sort((a, b) => b[1] - a[1])[0];
    const freqVal = parseFloat(freqEntry[0]);

    const maxVal = Math.max(...vals);
    const minVal = Math.min(...vals);
    return {
        max: { valor: maxVal, count: vals.filter(v => Number(v.toFixed(2)) === Number(maxVal.toFixed(2))).length },
        freq: { valor: freqVal, count: freqEntry[1] },
        min: { valor: minVal, count: vals.filter(v => Number(v.toFixed(2)) === Number(minVal.toFixed(2))).length },
    };
}

export default function IndicadorEspessura({ folha, entry }) {
    // Alvo: prioriza o material da linha da conferência (entry), senão do cabeçalho da folha
    const alvo = extrairEspessuraAlvoTexto(entry?.material) || extrairEspessuraAlvo(folha?.materiais_clientes);

    // Estatísticas: usam as 20 lâminas da mesma entrada da conferência plotada nos gráficos.
    // Se não houver entry/lâminas, cai no comportamento legado (tabela principal).
    const stats = useMemo(() => statsLaminas(entry), [entry]);

    let max, freq, min;
    if (stats) {
        max = stats.max;
        freq = stats.freq;
        min = stats.min;
    } else {
        max = valorMaisFrequente(folha?.registros, 'esp_maxima');
        freq = valorMaisFrequente(folha?.registros, 'esp_freq');
        min = valorMaisFrequente(folha?.registros, 'esp_minima');
    }

    const linhas = [
        { label: 'MÁXIMA', valor: max.valor, count: max.count, ...corStatus(max.valor, alvo) },
        { label: 'FREQ.',  valor: freq.valor, count: freq.count, ...corStatus(freq.valor, alvo) },
        { label: 'MÍNIMA', valor: min.valor, count: min.count, ...corStatus(min.valor, alvo) },
    ];

    return (
        <div className="rounded-2xl p-3 h-full flex flex-col" style={{ background: '#1a1d4a', border: '1px solid #2a2d6a' }}>
            <div className="flex items-center gap-2 mb-2">
                {/* Ícone gradiente com linha de pulso (EKG) */}
                <div className="rounded-xl flex items-center justify-center shrink-0" style={{ width: 38, height: 38, background: 'linear-gradient(135deg,#7B61FF,#E040FB)' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                        <path d="M2 12 H6 L8 6 L10 18 L12 5 L14 16 L16 11 L18 12 H22" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </div>
                <div className="leading-none">
                    <h3 className="text-sm font-bold text-white">Espessura</h3>
                    <p className="text-[9px] text-slate-400 mt-1">Alvo: {alvo ? alvo.toFixed(1) + 'mm' : '—'} · valor mais repetido</p>
                </div>
            </div>

            <div className="flex-1 flex flex-col justify-center gap-1.5">
                {linhas.map(l => (
                    <div key={l.label} className="flex items-center justify-between rounded-lg px-2.5 py-1.5"
                        style={{ background: l.hex + '15', border: `1px solid ${l.hex}40` }}>
                        <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ background: l.hex, boxShadow: `0 0 6px ${l.hex}` }} />
                            <span className="text-[10px] text-slate-300 font-semibold uppercase tracking-wider">{l.label}</span>
                        </div>
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-lg font-black leading-none" style={{ color: l.hex }}>
                                {l.valor != null ? Number(l.valor).toFixed(2) : '—'}
                            </span>
                            <span className="text-[9px] text-slate-400">{l.count > 0 ? `×${l.count}` : ''}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}