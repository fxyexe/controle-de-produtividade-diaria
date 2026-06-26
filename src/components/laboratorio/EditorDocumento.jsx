import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import ReactQuill from 'react-quill';
import { Image as ImageIcon } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import DraggableImage from './DraggableImage';
import 'react-quill/dist/quill.snow.css';

function parseContent(html) {
    if (!html) return { textHtml: '', images: [] };
    const div = document.createElement('div');
    div.innerHTML = html;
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

export default function EditorDocumento({ conteudo, setConteudo, bloqueado }) {
    const quillRef = useRef(null);
    const wrapperRef = useRef(null);
    const [containerEl, setContainerEl] = useState(null);
    const imagesRef = useRef([]);
    const saveTimerRef = useRef(null);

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

    const handleTextChange = useCallback(() => {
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
        <div className="bg-white" ref={wrapperRef} style={{ maxWidth: '100%' }}>
            <style>{`
                .editor-doc-wrapper .ql-editor {
                    min-height: 29.7cm;
                    font-size: 14px;
                    font-family: 'Times New Roman', serif;
                    overflow: visible;
                    word-wrap: break-word;
                    padding: 1.2cm 1.5cm;
                    background-color: #ffffff;
                    background-image: repeating-linear-gradient(
                        to bottom,
                        #ffffff 0,
                        #ffffff 29.7cm,
                        #e5e7eb 29.7cm,
                        #e5e7eb calc(29.7cm + 12px)
                    );
                    background-size: 100% calc(29.7cm + 12px);
                    background-repeat: repeat-y;
                    background-position: 0 0;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                }
                .editor-doc-wrapper .ql-editor::after {
                    content: '';
                    display: block;
                    border-top: 2px solid #000;
                    margin-top: 4px;
                    height: 0;
                }
                .editor-doc-wrapper .ql-toolbar {
                    border: 1px solid #000;
                    border-bottom: none;
                }
                .editor-doc-wrapper .ql-container {
                    border: 1px solid #000;
                    border-top: none;
                    max-width: 100%;
                    position: relative;
                    overflow: visible;
                }
                .editor-doc-wrapper .ql-editor img {
                    max-width: 100%;
                    height: auto;
                }
                .editor-doc-wrapper .ql-editor table {
                    border-collapse: collapse;
                    width: 100%;
                }
                .editor-doc-wrapper .ql-editor td,
                .editor-doc-wrapper .ql-editor th {
                    border: 1px solid #000;
                    padding: 4px 8px;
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
                    .editor-doc-wrapper .ql-toolbar { display: none !important; }
                    .editor-doc-wrapper .ql-container {
                        border: none !important;
                        overflow: visible !important;
                        background: white !important;
                    }
                    .editor-doc-wrapper .ql-editor {
                        overflow: visible !important;
                        background: white !important;
                        min-height: auto !important;
                        padding: 0 !important;
                    }
                    .image-overlay { pointer-events: none !important; }
                }
            `}</style>
            <div className="editor-doc-wrapper">
                {!bloqueado && (
                    <div className="no-print flex items-center gap-2 p-2 bg-gray-50 border border-black border-b-0 flex-wrap">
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
        </div>
    );
}