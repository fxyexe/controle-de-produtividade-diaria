import React, { useRef, useMemo, useCallback } from 'react';
import ReactQuill from 'react-quill';
import { Image as ImageIcon } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import 'react-quill/dist/quill.snow.css';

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
                    max-width: 100% !important;
                    max-height: 600px !important;
                    height: auto;
                    width: auto;
                    object-fit: contain;
                    display: inline-block;
                    resize: both;
                    overflow: hidden;
                    cursor: move;
                    border: 1px dashed transparent;
                }
                .editor-doc-wrapper .ql-editor img:hover {
                    border: 1px dashed #3b82f6;
                }
                .editor-doc-wrapper .ql-editor img:focus {
                    border: 2px solid #3b82f6;
                    outline: none;
                }
                .editor-doc-wrapper .ql-editor img[draggable],
                .editor-doc-wrapper .ql-editor img:active {
                    cursor: grabbing;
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