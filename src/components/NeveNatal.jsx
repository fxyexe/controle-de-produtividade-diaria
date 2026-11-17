import React, { useMemo } from 'react';

const QUANTIDADE = 45;

function criarFlocos() {
    return Array.from({ length: QUANTIDADE }, (_, i) => {
        const tamanho = 2 + Math.random() * 4;
        return {
            id: i,
            left: Math.random() * 100,
            tamanho,
            duracao: 9 + Math.random() * 9,
            atraso: -Math.random() * 18,
            deriva: (Math.random() - 0.5) * 60,
            opacidade: 0.35 + Math.random() * 0.45,
        };
    });
}

export default function NeveNatal() {
    const flocos = useMemo(criarFlocos, []);

    return (
        <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden print:hidden" aria-hidden="true">
            {flocos.map((floco) => (
                <span
                    key={floco.id}
                    className="neve-floco absolute top-0 rounded-full bg-white"
                    style={{
                        left: `${floco.left}%`,
                        width: `${floco.tamanho}px`,
                        height: `${floco.tamanho}px`,
                        opacity: floco.opacidade,
                        boxShadow: '0 0 3px rgba(255,255,255,0.9)',
                        animationDuration: `${floco.duracao}s`,
                        animationDelay: `${floco.atraso}s`,
                        '--deriva': `${floco.deriva}px`,
                    }}
                />
            ))}
        </div>
    );
}