import React from 'react';
import VerificarAcesso from "@/components/VerificarAcesso";
import RelatorioGramatura from "@/components/colagem/RelatorioGramatura";

export default function ProducaoColagem() {
    return (
        <VerificarAcesso setor="colagem">
            <RelatorioGramatura />
        </VerificarAcesso>
    );
}