import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import ReactQuill from 'react-quill';
import { Image as ImageIcon } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import CabecalhoDocumento from './CabecalhoDocumento';
import DraggableImage from './DraggableImage';
import 'react-quill/dist/quill.snow.css';

// Sanitiza HTML do documento: remove elementos perigosos e atributos de evento
// (on*) e URIs javascript:, evitando XSS armazenado via innerHTML.
function sanitizeHtml(html) {
    if (!html) return '';
    // <template>.innerHTML é inerte: não executa scripts nem carrega imagens.
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    const root = tpl.content;
    root.querySelectorAll('script, iframe, object, embed, base, meta, link').forEach(el => el.remove());
    root.querySelectorAll('*').forEach(el => {
        Array.from(el.attributes).forEach(attr => {
            const name = (attr.name || '').toLowerCase();
            const val = attr.value || '';
            if (name.startsWith('on')) {
                el.removeAttribute(attr.name);
            } else if ((name === 'href' || name === 'src' || name === 'xlink:href') && /^\s*javascript:/i.test(val)) {
                el.removeAttribute(attr.name);
            }
        });
    });
    return root.innerHTML;
}

function parseContent(html) {
    if (!html) return { textHtml: '', images: [] };
    const div = document.createElement('div');
    div.innerHTML = sanitizeHtml(html);
    const images = [];
    div.querySelectorAll('img').forEach((img, i) => {
        const style = img.getAttribute('style') || '';
        if (style.includes('position') && style.includes('absolute')) {
            images.push({
                id: `img_${Date.now()}_${i}`,
                src: img.getAttribute('src'),
                left: parseInt(style.match(/left:\s*(-?\d+)/)?.[1] ?? '30'),
                top: parseInt(style.match(/top:\s*(-?\d+)/)?.[1] ?? '30'),
                width: parseInt(style.match(/width:\s*(\d+)/)?.[1] ?? '250'),
            });
            img.remove();
        }
    });
    return { textHtml: div.innerHTML, images };
}

function mergeContent(textHtml, images) {
    const imgHtml = images.map(img =>
        `<img src="${img.src}" style="position:absolute;left:${img.left}px;top:${img.top}px;width:${img.width}px;height:auto;" />`
    ).join('');
    return textHtml + imgHtml;
}

export default function PaginaEditor({ conteudo, setConteudo, bloqueado, cabecalho, setCabecalho, numeroPagina, totalPaginas }) {
    const quillRef = useRef(null);
    const wrapperRef = useRef(null);
    const [containerEl, setContainerEl] = useState(null);
    const imagesRef = useRef([]);
    const saveTimerRef = useRef(null);
    const [mensagemLimite, setMensagemLimite] = useState(false);

    const initial = useMemo(() => parseContent(conteudo), [conteudo]);
    const [images, setImages] = useState(initial.images);

    useEffect(() => { imagesRef.current = images; }, [images]);

    useEffect(() => {
        const find = () => {
            const el = wrapperRef.current?.querySelector('.ql-container');
            if (el) { setContainerEl(el); return true; }
            return false;
        };
        if (!find()) {
            const t = setInterval(() => { if (find()) clearInterval(t); }, 50);
            return () => clearInterval(t);
        }
    }, []);

    const doSave = useCallback(() => {
        const editor = quillRef.current?.getEditor();
        const textHtml = editor ? editor.root.innerHTML : '';
        const merged = mergeContent(textHtml, imagesRef.current);
        setConteudo(merged);
    }, [setConteudo]);

    const scheduleSave = useCallback(() => {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(doSave, 300);
    }, [doSave]);

    const handleTextChange = useCallback((content, delta, source) => {
        if (source === 'api') return;
        const editor = quillRef.current?.getEditor();
        if (editor && editor.root.scrollHeight > editor.root.clientHeight) {
            editor.history.undo();
            setMensagemLimite(true);
            setTimeout(() => setMensagemLimite(false), 3000);
            scheduleSave();
            return;
        }
        scheduleSave();
    }, [scheduleSave]);

    const handleImageChange = useCallback((updated) => {
        setImages(prev => prev.map(im => im.id === updated.id ? updated : im));
        scheduleSave();
    }, [scheduleSave]);

    const handleImageDelete = useCallback((id) => {
        setImages(prev => prev.filter(im => im.id !== id));
        scheduleSave();
    }, [scheduleSave]);

    const handleUploadImage = useCallback(() => {
        const input = document.createElement('input');
        input.setAttribute('type', 'file');
        input.setAttribute('accept', 'image/*');
        input.click();
        input.onchange = async () => {
            const file = input.files[0];
            if (!file) return;
            try {
                const { file_url } = await base44.integrations.Core.UploadFile({ file });
                setImages(prev => [...prev, {
                    id: `img_${Date.now()}`,
                    src: file_url,
                    left: 30,
                    top: 30,
                    width: 250,
                }]);
                scheduleSave();
            } catch (e) {
                console.error('Erro ao enviar imagem:', e);
            }
        };
    }, [scheduleSave]);

    const modules = useMemo(() => ({
        toolbar: {
            container: [
                [{ header: [1, 2, 3, 4, 5, 6, false] }],
                [{ font: [] }],
                [{ size: ['small', false, 'large', 'huge'] }],
                ['bold', 'italic', 'underline', 'strike'],
                [{ color: [] }, { background: [] }],
                [{ script: 'sub' }, { script: 'super' }],
                [{ list: 'ordered' }, { list: 'bullet' }],
                [{ indent: '-1' }, { indent: '+1' }],
                [{ align: [] }],
                ['blockquote', 'code-block'],
                ['link', 'video'],
                ['clean'],
            ],
        },
        clipboard: { matchVisual: false },
    }), []);

    return (
        <div className="pagina-doc" ref={wrapperRef}>
            <style>{`
                .pagina-doc {
                    height: 29.7cm;
                    display: flex;
                    flex-direction: column;
                    background: white;
                    border: 1px solid #000;
                    margin-bottom: 12px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                    position: relative;
                }
                .pagina-doc .pagina-header {
                    flex-shrink: 0;
                    padding: 0.8cm 1.5cm 0.3cm;
                }
                .pagina-doc .pagina-upload-bar {
                    flex-shrink: 0;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 6px 1.5cm;
                    background: #f9fafb;
                    border-bottom: 1px solid #000;
                    flex-wrap: wrap;
                }
                .pagina-doc .pagina-editor-wrapper {
                    flex: 1;
                    min-height: 0;
                    display: flex;
                    flex-direction: column;
                    position: relative;
                    overflow: hidden;
                }
                .pagina-doc .pagina-editor-wrapper .ql-toolbar {
                    flex-shrink: 0;
                    border: 1px solid #000 !important;
                    border-bottom: none !important;
                }
                .pagina-doc .pagina-editor-wrapper .ql-container {
                    flex: 1;
                    min-height: 0;
                    border: 1px solid #000 !important;
                    border-top: none !important;
                    overflow: hidden;
                }
                .pagina-doc .pagina-editor-wrapper .ql-editor {
                    overflow: hidden;
                    padding: 0.2cm 1.5cm;
                    min-height: 0 !important;
                    background: white !important;
                    background-image: none !important;
                    font-size: 14px;
                    font-family: 'Times New Roman', serif;
                    word-wrap: break-word;
                }
                .pagina-doc .pagina-editor-wrapper .ql-editor img {
                    max-width: 100%;
                    height: auto;
                }
                .pagina-doc .pagina-editor-wrapper .ql-editor table {
                    border-collapse: collapse;
                    width: 100%;
                }
                .pagina-doc .pagina-editor-wrapper .ql-editor td,
                .pagina-doc .pagina-editor-wrapper .ql-editor th {
                    border: 1px solid #000;
                    padding: 4px 8px;
                }
                .pagina-doc .pagina-linha {
                    border-top: 2px solid #000;
                    flex-shrink: 0;
                }
                .pagina-doc .pagina-footer {
                    flex-shrink: 0;
                    padding: 0.2cm 1.5cm 0.5cm;
                    display: flex;
                    justify-content: flex-end;
                    font-size: 12px;
                    color: #666;
                }
                .pagina-mensagem {
                    position: absolute;
                    bottom: 16px;
                    left: 50%;
                    transform: translateX(-50%);
                    background: #ef4444;
                    color: white;
                    padding: 8px 16px;
                    border-radius: 8px;
                    font-size: 14px;
                    font-weight: 500;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.2);
                    z-index: 50;
                    white-space: nowrap;
                }
                .image-overlay {
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    pointer-events: none;
                    overflow: visible;
                    z-index: 5;
                }
                .image-overlay > * {
                    pointer-events: auto;
                }
                @media print {
                    .pagina-doc {
                        max-height: none;
                        border: none;
                        margin-bottom: 0;
                        box-shadow: none;
                        overflow: visible;
                        page-break-after: always;
                        break-after: page;
                    }
                    .pagina-doc:last-child {
                        page-break-after: auto;
                        break-after: auto;
                    }
                    .pagina-doc .pagina-upload-bar { display: none !important; }
                    .pagina-doc .pagina-editor-wrapper .ql-toolbar { display: none !important; }
                    .pagina-doc .pagina-editor-wrapper .ql-container {
                        border: none !important;
                        overflow: visible !important;
                    }
                    .pagina-doc .pagina-editor-wrapper .ql-editor {
                        overflow: visible !important;
                        padding: 0.2cm 1.5cm !important;
                        min-height: 0 !important;
                    }
                    .pagina-doc .draggable-handle { display: none !important; }
                    .image-overlay { pointer-events: none !important; }
                }
            `}</style>

            {/* Cabeçalho */}
            <div className="pagina-header">
                <CabecalhoDocumento
                    cabecalho={cabecalho}
                    setCabecalho={setCabecalho}
                    bloqueado={bloqueado}
                />
            </div>

            {/* Barra de upload */}
            {!bloqueado && (
                <div className="pagina-upload-bar no-print">
                    <button
                        onClick={handleUploadImage}
                        style={{ minHeight: 'unset', minWidth: 'unset' }}
                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium"
                    >
                        <ImageIcon className="w-3.5 h-3.5" />
                        Inserir Imagem
                    </button>
                    <span className="text-xs text-gray-500">
                        Clique e arraste as imagens livremente • alça no canto para redimensionar
                    </span>
                </div>
            )}

            {/* Editor */}
            <div className="pagina-editor-wrapper">
                <ReactQuill
                    ref={quillRef}
                    theme="snow"
                    defaultValue={initial.textHtml}
                    onChange={handleTextChange}
                    modules={modules}
                    readOnly={bloqueado}
                    placeholder="Digite o conteúdo do documento aqui..."
                />
                {containerEl && createPortal(
                    <div className="image-overlay">
                        {images.map(img => (
                            <DraggableImage
                                key={img.id}
                                img={img}
                                onChange={handleImageChange}
                                onDelete={handleImageDelete}
                                bloqueado={bloqueado}
                            />
                        ))}
                    </div>,
                    containerEl
                )}
            </div>

            {/* Rodapé */}
            <div className="pagina-footer">
                <span>Página {numeroPagina} de {totalPaginas}</span>
            </div>

            {/* Linha preta - base da página */}
            <div className="pagina-linha"></div>

            {/* Mensagem de limite */}
            {mensagemLimite && (
                <div className="pagina-mensagem">
                    Página cheia! Clique em "Gerar Folha" para continuar.
                </div>
            )}
        </div>
    );
}