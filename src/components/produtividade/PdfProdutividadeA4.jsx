import React, { useRef, useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { FileDown, Loader2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import CabecalhoFolha from '@/components/produtividade/CabecalhoFolha';
import TabelaProdutividade from '@/components/produtividade/TabelaProdutividade';

// Gera um PDF A4 (paisagem) com APENAS o cabeçalho e a tabela de
// produtividade das equipes por hora, escalado para caber inteiro em
// UMA folha A4 — ideal para impressão. A captura usa uma cópia limpa
// em modo somente leitura (sem botões de edição), fora da tela.
export default function PdfProdutividadeA4({ folha }) {
    const ref = useRef(null);
    const [gerando, setGerando] = useState(false);

    const gerar = async () => {
        const elemento = ref.current;
        if (!elemento || gerando || !folha) return;
        setGerando(true);
        try {
            const canvas = await html2canvas(elemento, {
                scale: 2,
                backgroundColor: '#ffffff',
                useCORS: true,
                logging: false,
            });

            const pdf = new jsPDF('l', 'mm', 'a4');
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();
            const margem = 5;

            // Escala a imagem para caber inteira na folha (largura E altura)
            const escala = Math.min(
                (pageW - margem * 2) / canvas.width,
                (pageH - margem * 2) / canvas.height
            );
            const imgW = canvas.width * escala;
            const imgH = canvas.height * escala;
            pdf.addImage(
                canvas.toDataURL('image/png'),
                'PNG',
                (pageW - imgW) / 2,
                (pageH - imgH) / 2,
                imgW,
                imgH
            );

            const nomeArquivo = `produtividade_${format(parseISO(folha.data), 'dd-MM-yyyy')}.pdf`;
            pdf.save(nomeArquivo);
        } catch (error) {
            console.error('Erro ao gerar PDF A4 da produtividade:', error);
        } finally {
            setGerando(false);
        }
    };

    return (
        <>
            <button
                onClick={gerar}
                disabled={gerando}
                style={{ minHeight: 'unset', minWidth: 'unset' }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 rounded-lg text-xs text-white font-semibold transition-colors h-8 disabled:opacity-60"
                title="Exportar somente a tabela de produtividade em uma folha A4"
            >
                {gerando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                {gerando ? 'Gerando...' : 'PDF A4'}
            </button>

            {/* Cópia limpa (somente leitura) usada apenas para a captura do PDF */}
            <div
                ref={ref}
                style={{ position: 'fixed', left: '-20000px', top: 0, width: '1500px', background: '#ffffff', zIndex: -1 }}
            >
                <CabecalhoFolha data={folha.data} descricao={folha.descricao} />
                <div className="bg-white border border-slate-200 rounded-lg p-4">
                    <TabelaProdutividade
                        producao={folha.producao || []}
                        equipes={folha.equipes || []}
                        onUpdateProducao={() => {}}
                        onUpdateEquipe={() => {}}
                        readOnly={true}
                        totalM3Fixo={folha.totalM3Mesclado}
                    />
                </div>
            </div>
        </>
    );
}