import React from 'react';

// Mini gráfico de linha (sparkline) com gradiente amarelo → laranja,
// mostrando a constância da produção hora a hora da equipe.
// Horas com mudança de material recebem um marcador azul tracejado
// com o rótulo da hora em que a troca aconteceu.
export default function MiniGraficoEquipe({ id, serie, width = 120, height = 48 }) {
    const items = (serie || []).map(s => ({ valor: s.valor || 0, mudanca: s.mudanca || null, hora: s.hora }));
    if (items.length === 0) return null;

    const temMudanca = items.some(i => i.mudanca);
    const alt = temMudanca ? height + 16 : height; // espaço extra para o rótulo da hora
    const max = Math.max(...items.map(i => i.valor), 1);
    const n = items.length;
    const stepX = n > 1 ? (width - 10) / (n - 1) : 0;
    const coords = items.map((it, i) => ({
        x: 5 + i * stepX,
        y: height - 6 - ((it.valor / max) * (height - 12))
    }));
    const points = coords.map(c => `${c.x},${c.y}`);
    const [lastX, lastY] = points[points.length - 1].split(',');

    return (
        <svg width={width} height={alt} className="shrink-0 overflow-visible" aria-label="Constância por hora">
            <defs>
                <linearGradient id={`spark-grad-${id}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#FACC15" />
                    <stop offset="100%" stopColor="#FB923C" />
                </linearGradient>
            </defs>
            {/* Marcadores de mudança de material */}
            {items.map((it, i) => it.mudanca ? (
                <g key={`mud-${i}`}>
                    <line
                        x1={coords[i].x} y1={4} x2={coords[i].x} y2={height - 4}
                        stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.9"
                    />
                    <circle cx={coords[i].x} cy={4} r="3" fill="#38BDF8" />
                    <text x={coords[i].x} y={alt - 2} textAnchor="middle" fontSize="9" fill="#7DD3FC" fontWeight="700">
                        {it.hora}
                    </text>
                </g>
            ) : null)}
            {n > 1 && (
                <polyline
                    points={points.join(' ')}
                    fill="none"
                    stroke={`url(#spark-grad-${id})`}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            )}
            <circle cx={lastX} cy={lastY} r="3" fill="#FB923C" className="animate-pulse" />
        </svg>
    );
}