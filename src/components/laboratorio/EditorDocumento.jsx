import React, { useRef, useMemo, useCallback, useEffect } from 'react';
import ReactQuill, { Quill } from 'react-quill';
import { Image as ImageIcon } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import 'react-quill/dist/quill.snow.css';

// --- Custom image blot that preserves style (position, left, top, width) ---
const BlockEmbed = Quill.import('blots/block/embed');

class FloatingImage extends BlockEmbed {
    static create(value) {
        const node = super.create();
        if (typeof value === 'string') {
            node.setAttribute('src', value);
            node.setAttribute('style', 'position: absolute; left: 20px; top: 20px; max-width: 300px; height: auto;');
        } else {
            node.setAttribute('src', value.src);
            if (value.style) node.setAttribute('style', value.style);
        }
        return node;
    }
    static value(node) {
        return { src: node.getAttribute('src'), style: node.getAttribute('style') || '' };
    }
    static formats(node) {
        const style = node.getAttribute('style');
        return style ? { style } : undefined;
    }
    format(name, value) {
        if (name === 'style') {
            if (value) this.domNode.setAttribute('style', value);
            else this.domNode.removeAttribute('style');
        } else {
            super.format(name, value);
        }
    }
}
FloatingImage.blotName = 'image';
FloatingImage.tagName = 'img';
Quill.register(FloatingImage, true);
// --- End custom blot ---


export default function EditorDocumento({ conteudo, setConteudo, bloqueado }) {
    const quillRef = useRef(null);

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
                const quill = quillRef.current?.getEditor();
                if (quill) {
                    const range = quill.getSelection();
                    const index = range?.index ?? quill.getLength();
                    quill.insertEmbed(index, 'image', file_url);
                    quill.setSelection(index + 1, 0);
                }
            } catch (e) {
                console.error('Erro ao enviar imagem:', e);
            }
        };
    }, []);

    // --- Free drag + resize for images ---
    useEffect(() => {
        if (bloqueado) return;
        const editor = quillRef.current?.getEditor();
        if (!editor) return;
        const root = editor.root;

        let draggingImg = null;
        let startX = 0, startY = 0, startLeft = 0, startTop = 0;

        const onMouseMove = (e) => {
            if (!draggingImg) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            draggingImg.style.left = `${startLeft + dx}px`;
            draggingImg.style.top = `${startTop + dy}px`;
        };

        const onMouseUp = () => {
            if (!draggingImg) return;
            const img = draggingImg;
            draggingImg = null;
            img.style.zIndex = '';
            img.style.cursor = 'move';
            // Persist position into Quill via the blot format
            const blot = Quill.find(img);
            if (blot) blot.format('style', img.getAttribute('style'));
            setConteudo(editor.root.innerHTML);
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);

        const attachHandlers = () => {
            const imgs = root.querySelectorAll('img');
            imgs.forEach((img) => {
                if (img.dataset.dragReady) return;
                img.dataset.dragReady = 'true';
                if (!img.style.left) img.style.left = '20px';
                if (!img.style.top) img.style.top = '20px';
                img.style.cursor = 'move';

                img.addEventListener('mousedown', (e) => {
                    const rect = img.getBoundingClientRect();
                    const offsetX = e.clientX - rect.left;
                    const offsetY = e.clientY - rect.top;
                    // Allow native resize handle (bottom-right ~18px)
                    if (offsetX > rect.width - 18 && offsetY > rect.height - 18) return;
                    e.preventDefault();
                    e.stopPropagation();
                    draggingImg = img;
                    startX = e.clientX;
                    startY = e.clientY;
                    startLeft = parseInt(img.style.left) || 0;
                    startTop = parseInt(img.style.top) || 0;
                    img.style.zIndex = '100';
                    img.style.cursor = 'grabbing';
                });
            });
        };

        const t = setTimeout(attachHandlers, 200);
        const observer = new MutationObserver(attachHandlers);
        observer.observe(root, { childList: true, subtree: true });

        return () => {
            clearTimeout(t);
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            observer.disconnect();
        };
    }, [bloqueado, setConteudo]);
    // --- End drag ---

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
                ['link', 'image', 'video'],
                ['clean'],
                [{ table: [] }],
            ],
            handlers: {
                image: handleUploadImage,
            },
        },
        clipboard: {
            matchVisual: false,
        },
    }), [handleUploadImage]);

    return (
        <div className="bg-white" style={{ maxWidth: '100%', overflow: 'hidden' }}>
            <style>{`
                .editor-doc-wrapper .ql-editor {
                    min-height: 600px;
                    font-size: 14px;
                    font-family: 'Times New Roman', serif;
                    overflow-x: hidden;
                    overflow-y: auto;
                    word-wrap: break-word;
                    position: relative;
                }
                .editor-doc-wrapper .ql-toolbar {
                    border: 1px solid #000;
                    border-bottom: none;
                }
                .editor-doc-wrapper .ql-container {
                    border: 1px solid #000;
                    border-top: none;
                    max-width: 100%;
                    overflow: hidden;
                }
                .editor-doc-wrapper .ql-editor img {
                    position: absolute;
                    max-width: 500px;
                    max-height: 600px;
                    height: auto;
                    width: auto;
                    object-fit: contain;
                    display: block;
                    resize: both;
                    overflow: hidden;
                    cursor: move;
                    border: 2px dashed transparent;
                    z-index: 10;
                }
                .editor-doc-wrapper .ql-editor img:hover {
                    border: 2px dashed #3b82f6;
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
            `}</style>
            <div className="editor-doc-wrapper">
                {!bloqueado && (
                    <div className="flex items-center gap-2 p-2 bg-gray-50 border border-black border-b-0">
                        <button
                            onClick={handleUploadImage}
                            className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium"
                        >
                            <ImageIcon className="w-3.5 h-3.5" />
                            Inserir Imagem
                        </button>
                    </div>
                )}
                <ReactQuill
                    ref={quillRef}
                    theme="snow"
                    value={conteudo || ''}
                    onChange={setConteudo}
                    modules={modules}
                    readOnly={bloqueado}
                    placeholder="Digite o conteúdo do documento aqui..."
                />
            </div>
        </div>
    );
}