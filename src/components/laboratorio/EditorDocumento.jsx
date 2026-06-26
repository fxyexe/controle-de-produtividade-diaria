import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import PaginaEditor from './PaginaEditor';

function parseConteudo(conteudo) {
    if (!conteudo) return [''];
    try {
        const parsed = JSON.parse(conteudo);
        if (Array.isArray(parsed)) return parsed.length ? parsed : [''];
        return [conteudo];
    } catch {
        return [conteudo];
    }
}

function serializePages(pages) {
    return JSON.stringify(pages);
}

export default function EditorDocumento({ conteudo, setConteudo, bloqueado, cabecalho, setCabecalho }) {
    const [pages, setPages] = useState(() => parseConteudo(conteudo));

    const updatePage = (index, html) => {
        setPages(prev => {
            const next = [...prev];
            next[index] = html;
            setConteudo(serializePages(next));
            return next;
        });
    };

    const gerarFolha = () => {
        setPages(prev => {
            const next = [...prev, ''];
            setConteudo(serializePages(next));
            return next;
        });
    };

    return (
        <div className="editor-paginas">
            {pages.map((pageContent, index) => (
                <PaginaEditor
                    key={index}
                    conteudo={pageContent}
                    setConteudo={(html) => updatePage(index, html)}
                    bloqueado={bloqueado}
                    cabecalho={cabecalho}
                    setCabecalho={setCabecalho}
                    numeroPagina={index + 1}
                    totalPaginas={pages.length}
                />
            ))}
            {!bloqueado && (
                <div className="flex justify-center mt-2 mb-4 no-print">
                    <button
                        onClick={gerarFolha}
                        style={{ minHeight: 'unset', minWidth: 'unset' }}
                        className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-md transition-colors"
                    >
                        <Plus className="w-5 h-5" />
                        Gerar Folha
                    </button>
                </div>
            )}
        </div>
    );
}