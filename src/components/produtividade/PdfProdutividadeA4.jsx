import React, { useRef, useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { FileDown, Loader2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import CabecalhoFolha from '@/components/produtividade/CabecalhoFolha';
import TabelaProdutividade from '@/components/produtividade/TabelaProdutividade';
import { calcularHorasRetalho } from '@/lib/calculosProducao';

// Gera um PDF A4 (paisagem) com APENAS o cabeçalho e a tabela de
// produtividade das equipes por hora. A largura da captura é ajustada
// automaticamente até a proporção do conteúdo ficar igual à da folha A4
// (297x210mm), então a tabela preenche a folha inteira, sem margens
// exageradas e sem cortar nenhuma equipe. A captura usa uma cópia limpa
// em modo somente leitura (sem botões de edição), fora da tela.
export default function PdfProdutividadeA4({ folha }) {
    const ref = useRef(null);
    const [gerando, setGerando] = useState(false);

    const gerar = async () => {
        const elemento = ref.current;
        if (!elemento || gerando || !folha) return;
        setGerando(true);
        try {
            const pdf = new jsPDF('l', 'mm', 'a4');
            const pageW = pdf.internal.pageSize.getWidth();
            const pageH = pdf.internal.pageSize.getHeight();
            const margem = 4;
            // Proporção alvo: área útil da folha A4 na paisagem
            const aspectoAlvo = (pageW - margem * 2) / (pageH - margem * 2);

            // Ajusta a largura do conteúdo até a proporção bater com a da folha:
            // mais largo que a folha → estreita (o texto quebra e a tabela cresce
            // para baixo); mais alto → alarga. Medir é barato (layout, sem captura).
            let largura = 1200;
            for (let i = 0; i < 6; i++) {
                elemento.style.width = `${largura}px`;
                const w = Math.max(elemento.offsetWidth, elemento.scrollWidth);
                const h = elemento.scrollHeight;
                const aspecto = w / h;
                if (Math.abs(aspecto - aspectoAlvo) / aspectoAlvo < 0.03) break;
                largura = Math.max(900, Math.round(largura * (aspectoAlvo / aspecto)));
            }
            elemento.style.width = `${Math.max(largura, elemento.scrollWidth)}px`;
            await new Promise(r => setTimeout(r, 80));

            const canvas = await html2canvas(elemento, {
                scale: 2,
                backgroundColor: '#ffffff',
                useCORS: true,
                logging: false,
            });

            // Preenche a folha inteira (proporções já casam — sobra só a margem)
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
            <style>{`
                /* Na cópia de captura a tabela é forçada a caber exatamente na
                   largura definida: colunas sem largura mínima, layout fixo e
                   quebra de texto — nenhuma equipe é cortada */
                .pdf-produtividade-a4 table {
                    table-layout: fixed !important;
                    width: 100% !important;
                }
                .pdf-produtividade-a4 th,
                .pdf-produtividade-a4 td {
                    min-width: 0 !important;
                    width: auto !important;
                    max-width: none !important;
                    white-space: normal !important;
                    overflow-wrap: anywhere;
                    word-break: break-word;
                }
                .pdf-produtividade-a4 th,
                .pdf-produtividade-a4 td {
                    padding-left: 2px !important;
                    padding-right: 2px !important;
                }
                /* Esconde a linha "USO DO RETALHO" do topo — ela vai para o
                   rodapé da folha no PDF */
                .pdf-produtividade-a4 thead tr:nth-child(2) {
                    display: none !important;
                }
            `}</style>

            <button
                onClick={gerar}
                disabled={gerando}
                style={{ minHeight: 'unset', minWidth: 'unset' }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 rounded-lg text-xs text-white font-semibold transition-colors h-8 disabled:opacity-60"
                title="Exportar somente a tabela de produtividade, preenchendo a folha A4"
            >
                {gerando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                {gerando ? 'Gerando...' : 'PDF A4'}
            </button>

            {/* Cópia limpa (somente leitura) usada apenas para a captura do PDF */}
            <div
                ref={ref}
                className="pdf-produtividade-a4"
                style={{ position: 'fixed', left: '-20000px', top: 0, width: '1200px', background: '#ffffff', zIndex: -1 }}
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

                {/* Rodapé: USO DO RETALHO por equipe (antes no topo, como "Definir") */}
                {(folha.equipes || []).some(eq => eq.periodos_retalho?.length > 0) && (
                    <div className="bg-white border border-slate-200 rounded-lg p-3">
                        <div className="text-xs font-bold text-purple-800 text-center border-b border-slate-200 pb-1 mb-2">
                            USO DO RETALHO
                        </div>
                        <div className="flex flex-wrap justify-center gap-2">
                            {(folha.equipes || []).map(eq => {
                                const horasRT = calcularHorasRetalho(eq);
                                return (
                                    <div key={eq.numero} className="border border-slate-300 rounded px-2 py-1 text-center">
                                        <div className="text-[10px] font-semibold text-slate-600">Equipe {eq.numero}</div>
                                        <div className="text-[10px] text-purple-700">
                                            RT: {(horasRT || 0).toFixed(2).replace('.', ',')}h
                                            <span className="text-slate-500"> | Capa: {(9 - (horasRT || 0)).toFixed(2).replace('.', ',')}h</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}