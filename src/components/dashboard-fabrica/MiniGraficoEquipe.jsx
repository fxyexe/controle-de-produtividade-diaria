import React from 'react';

// Mini gráfico de linha (sparkline) com gradiente amarelo → laranja,
// mostrando a constância da produção hora a hora da equipe
export default function MiniGraficoEquipe({ id, serie, width = 120, height = 48 }) {
    const valores = (serie || []).map(s => s.valor || 0);
    if (valores.length === 0) return null;

    const max = Math.max(...valores, 1);
    const n = valores.length;
    const stepX = n > 1 ? (width - 10) / (n - 1) : 0;
    const points = valores.map((v, i) => {
        const x = 5 + i * stepX;
        const y = height - 6 - ((v / max) * (height - 12));
        return `${x},${y}`;
    });
    const [lastX, lastY] = points[points.length - 1].split(',');

    return (
        <svg width={width} height={height} className="shrink-0 overflow-visible" aria-label="Constância por hora">
            <defs>
                <linearGradient id={`spark-grad-${id}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#FACC15" />
                    <stop offset="100%" stopColor="#FB923C" />
                </linearGradient>
            </defs>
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