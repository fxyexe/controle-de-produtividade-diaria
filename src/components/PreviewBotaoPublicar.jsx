import React, { useState } from 'react';
import { Upload, Loader2 } from 'lucide-react';

// Réplica visual do BotaoPublicar — NÃO chama o banco, NÃO dispara o overlay.
// Use apenas para preview/ajustes de layout.
export default function PreviewBotaoPublicar({ collapsed }) {
    const [simulando, setSimulando] = useState(false);
    const versaoAtual = '1.4';
    const proximaVersao = '1.5';

    const simular = () => {
        if (simulando) return;
        setSimulando(true);
        setTimeout(() => setSimulando(false), 2500);
    };

    return (
        <button
            onClick={simular}
            title={collapsed ? `Publicar v${versaoAtual}` : ''}
            className={`w-full flex items-center rounded-lg font-medium transition-colors text-sm
                ${collapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'}
                ${simulando
                    ? 'bg-green-400 cursor-not-allowed text-white'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
        >
            {simulando
                ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                : <Upload className="w-4 h-4 shrink-0" />
            }
            {!collapsed && (
                <span>{simulando ? 'Publicando...' : `Publicar v${proximaVersao}`}</span>
            )}
        </button>
    );
}