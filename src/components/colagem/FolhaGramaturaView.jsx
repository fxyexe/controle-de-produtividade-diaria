import React from 'react';
import CabecalhoGramatura from './CabecalhoGramatura';
import TabelaGramatura from './TabelaGramatura';
import TabelaComposicoes from './TabelaComposicoes';
import ObservacoesGramatura from './ObservacoesGramatura';
import { normalizarBlocos, composicoesVazias } from './horariosGramatura';
import AssinaturaFolha from '@/components/qualidade-acabamento/AssinaturaFolha';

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
            <TabelaGramatura blocos={blocos} onItem={() => {}} bloqueada expandido />
            <div className="border-2 border-t-0 border-slate-800 bg-white">
                <TabelaComposicoes composicoes={composicoes} onCelula={() => {}} bloqueada />
                <ObservacoesGramatura valor={folha.obs || ''} onChange={() => {}} bloqueada />
            </div>
            <div className="mt-4 text-center">
                {folha.assinatura_registrada ? (
                    <div className="inline-block">
                        <AssinaturaFolha entidade="colagem" registroId={folha.id} />
                        <div className="border-t-2 border-slate-400 pt-1 mt-1">
                            <p className="text-xs text-slate-500">Assinatura responsável do setor</p>
                        </div>
                    </div>
                ) : (
                    <div className="inline-block border-t-2 border-slate-400 pt-1 px-16">
                        <p className="text-xs text-slate-500">Assinatura responsável do setor</p>
                    </div>
                )}
            </div>
        </div>
    );
}