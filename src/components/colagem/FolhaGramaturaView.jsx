import React from 'react';
import CabecalhoGramatura from './CabecalhoGramatura';
import TabelaGramatura from './TabelaGramatura';
import TabelaComposicoes from './TabelaComposicoes';
import { normalizarBlocos, composicoesVazias } from './horariosGramatura';

// Visualização somente leitura de uma folha de gramatura já finalizada
export default function FolhaGramaturaView({ folha }) {
    const blocos = normalizarBlocos(folha.blocos, folha.turno || 'dia');
    const composicoes = folha.composicoes?.length
        ? folha.composicoes
        : composicoesVazias();

    return (
        <div className="shadow-sm">
            <CabecalhoGramatura
                data={folha.data}
                responsavel={folha.responsavel || ''}
                turno={folha.turno || 'dia'}
                onCampo={() => {}}
                bloqueada
            />
            <TabelaGramatura blocos={blocos} onItem={() => {}} bloqueada />
            <div className="border-2 border-t-0 border-slate-800 bg-white">
                <TabelaComposicoes composicoes={composicoes} onCelula={() => {}} bloqueada />
            </div>
        </div>
    );
}