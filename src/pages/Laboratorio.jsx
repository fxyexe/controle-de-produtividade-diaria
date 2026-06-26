import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, FileText, Search, Trash2, Edit3, Eye, Loader2, Printer, ArrowLeft, Save, CheckCircle2 } from 'lucide-react';
import CabecalhoDocumento from '@/components/laboratorio/CabecalhoDocumento';
import EditorDocumento from '@/components/laboratorio/EditorDocumento';

export default function Laboratorio() {
    const [documentos, setDocumentos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busca, setBusca] = useState('');
    const [docAtual, setDocAtual] = useState(null);
    const [salvando, setSalvando] = useState(false);
    const [salvoOk, setSalvoOk] = useState(false);

    const carregarDocumentos = useCallback(async () => {
        setLoading(true);
        try {
            const todos = await base44.entities.DocumentoLaboratorio.list('-updated_date', 200);
            const _seen = new Set();
            const unicos = todos.filter(d => { if (_seen.has(d.id)) return false; _seen.add(d.id); return true; });
            setDocumentos(unicos);
        } catch (e) {
            console.error('Erro ao carregar documentos:', e);
        }
        setLoading(false);
    }, []);

    useEffect(() => { carregarDocumentos(); }, [carregarDocumentos]);

    const criarNovo = () => {
        const hoje = new Date().toLocaleDateString('pt-BR');
        setDocAtual({
            _uid: Date.now(),
            descricao: '',
            titulo_cabecalho: 'RECEBIMENTO DE TORAS',
            it_numero: 'IT 01',
            revisao: '01',
            data_doc: hoje,
            aprovado: '',
            conteudo: '',
            status: 'rascunho',
        });
    };

    const salvarDoc = async () => {
        if (!docAtual?.descricao?.trim()) {
            alert('Defina uma descrição/nome para o documento antes de salvar.');
            return;
        }
        setSalvando(true);
        try {
            if (docAtual.id) {
                const atualizado = await base44.entities.DocumentoLaboratorio.update(docAtual.id, {
                    descricao: docAtual.descricao,
                    titulo_cabecalho: docAtual.titulo_cabecalho,
                    it_numero: docAtual.it_numero,
                    revisao: docAtual.revisao,
                    data_doc: docAtual.data_doc,
                    aprovado: docAtual.aprovado,
                    conteudo: docAtual.conteudo,
                    status: docAtual.status,
                });
                setDocAtual(atualizado);
            } else {
                const novo = await base44.entities.DocumentoLaboratorio.create({
                    descricao: docAtual.descricao,
                    titulo_cabecalho: docAtual.titulo_cabecalho,
                    it_numero: docAtual.it_numero,
                    revisao: docAtual.revisao,
                    data_doc: docAtual.data_doc,
                    aprovado: docAtual.aprovado,
                    conteudo: docAtual.conteudo,
                    status: 'rascunho',
                });
                setDocAtual(novo);
            }
            setSalvoOk(true);
            setTimeout(() => setSalvoOk(false), 2000);
            carregarDocumentos();
        } catch (e) {
            console.error('Erro ao salvar documento:', e);
            alert('Erro ao salvar: ' + e.message);
        }
        setSalvando(false);
    };

    const abrirDoc = (doc) => {
        setDocAtual({
            ...doc,
            titulo_cabecalho: doc.titulo_cabecalho || 'RECEBIMENTO DE TORAS',
            it_numero: doc.it_numero || 'IT 01',
            revisao: doc.revisao || '01',
            data_doc: doc.data_doc || '',
            aprovado: doc.aprovado || '',
            conteudo: doc.conteudo || '',
        });
    };

    const excluirDoc = async (id) => {
        if (!confirm('Excluir este documento definitivamente?')) return;
        await base44.entities.DocumentoLaboratorio.delete(id);
        setDocumentos(prev => prev.filter(d => d.id !== id));
        if (docAtual?.id === id) setDocAtual(null);
    };

    const finalizarDoc = async () => {
        if (!docAtual?.id) { salvarDoc(); return; }
        await base44.entities.DocumentoLaboratorio.update(docAtual.id, { status: 'finalizado' });
        setDocAtual(prev => ({ ...prev, status: 'finalizado' }));
        carregarDocumentos();
    };

    const imprimir = () => window.print();

    const filtrados = documentos.filter(d =>
        (d.descricao || '').toLowerCase().includes(busca.toLowerCase()) ||
        (d.titulo_cabecalho || '').toLowerCase().includes(busca.toLowerCase()) ||
        (d.it_numero || '').toLowerCase().includes(busca.toLowerCase())
    );

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="w-10 h-10 text-slate-400 animate-spin" />
        </div>
    );

    // MODO EDITOR
    if (docAtual) {
        const bloqueado = docAtual.status === 'finalizado';
        return (
            <div className="min-h-screen bg-gray-200">
                <style>{`
                    @media print {
                        body * { visibility: hidden; }
                        .print-area, .print-area * { visibility: visible; }
                        .print-area { position: absolute; left: 0; top: 0; width: 100%; }
                        .no-print { display: none !important; }
                        .watermark-print {
                            position: fixed;
                            top: 50%;
                            left: 50%;
                            transform: translate(-50%, -50%) rotate(-35deg);
                            font-size: 60px;
                            font-weight: bold;
                            color: rgba(169, 223, 191, 0.35);
                            z-index: 9999;
                            pointer-events: none;
                            letter-spacing: 4px;
                            white-space: nowrap;
                        }
                        .print-area .ql-toolbar, .print-area .image-upload-bar { display: none !important; }
                        .print-area .ql-container { border: none !important; }
                        .print-area .ql-editor { border: none !important; padding: 0 !important; min-height: auto !important; background: white !important; }
                        .print-area .draggable-handle { display: none !important; }
                        .print-area .print-table { border-collapse: collapse; }
                        .print-area .print-table thead { display: table-header-group; }
                        .print-area .print-header-cell { padding: 0 1.5cm 0.3cm !important; }
                        .print-area .print-content-cell { padding: 0 1.5cm 1cm !important; }
                        @page { size: A4; margin: 1.2cm 1.5cm; }
                    }
                    .watermark-screen {
                        position: absolute;
                        top: 50%;
                        left: 50%;
                        transform: translate(-50%, -50%) rotate(-35deg);
                        font-size: 60px;
                        font-weight: bold;
                        color: rgba(169, 223, 191, 0.15);
                        pointer-events: none;
                        letter-spacing: 4px;
                        white-space: nowrap;
                        z-index: 0;
                    }
                `}</style>

                {/* Barra de ações */}
                <div className="no-print sticky top-0 z-30 bg-white border-b shadow-sm px-4 py-2 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setDocAtual(null)}
                            className="flex items-center gap-1 px-3 py-1.5 bg-gray-200 hover:bg-gray-300 rounded text-sm font-medium"
                        >
                            <ArrowLeft className="w-4 h-4" /> Voltar
                        </button>
                        <input
                            type="text"
                            value={docAtual.descricao || ''}
                            onChange={(e) => setDocAtual(prev => ({ ...prev, descricao: e.target.value }))}
                            placeholder="Nome do documento..."
                            disabled={bloqueado}
                            className="px-3 py-1.5 border rounded text-sm font-semibold min-w-[200px]"
                        />
                        {docAtual.status === 'finalizado' && (
                            <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-bold border border-green-300">
                                FINALIZADO
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {salvando && <Loader2 className="w-4 h-4 text-yellow-500 animate-spin" />}
                        {salvoOk && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                        <button
                            onClick={imprimir}
                            className="flex items-center gap-1 px-3 py-1.5 bg-gray-700 hover:bg-gray-800 text-white rounded text-sm font-medium"
                        >
                            <Printer className="w-4 h-4" /> Imprimir
                        </button>
                        {!bloqueado && (
                            <button
                                onClick={salvarDoc}
                                className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-medium"
                            >
                                <Save className="w-4 h-4" /> Salvar
                            </button>
                        )}
                        {!bloqueado && (
                            <button
                                onClick={finalizarDoc}
                                className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded text-sm font-medium"
                            >
                                <CheckCircle2 className="w-4 h-4" /> Finalizar
                            </button>
                        )}
                    </div>
                </div>

                {/* Área de impressão */}
                <div className="print-area relative max-w-[820px] mx-auto my-4 bg-white shadow-lg">
                    {/* Marca d'água - visível na tela e na impressão */}
                    <div className="watermark-print">CÓPIA CONTROLADA</div>
                    <div className="watermark-screen">CÓPIA CONTROLADA</div>

                    <table className="print-table w-full border-collapse">
                        <thead>
                            <tr>
                                <td className="p-6 pb-2 print-header-cell">
                                    <CabecalhoDocumento
                                        cabecalho={docAtual}
                                        setCabecalho={(updater) => setDocAtual(prev => updater(prev))}
                                        bloqueado={bloqueado}
                                    />
                                </td>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td className="px-6 pb-6 relative z-10 print-content-cell">
                                    <EditorDocumento
                                        key={docAtual.id || docAtual._uid || 'novo'}
                                        conteudo={docAtual.conteudo}
                                        setConteudo={(val) => setDocAtual(prev => ({ ...prev, conteudo: val }))}
                                        bloqueado={bloqueado}
                                    />
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    {/* Rodapé */}
                    <div className="px-6 pb-4 flex justify-end">
                        <span className="text-xs text-gray-500">
                            Página 1 de 1
                        </span>
                    </div>
                </div>
            </div>
        );
    }

    // MODO LISTAGEM
    return (
        <div className="min-h-screen bg-gray-100 p-4">
            <div className="max-w-5xl mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Laboratório</h1>
                        <p className="text-sm text-gray-500">Documentos IT — Instruções de Trabalho</p>
                    </div>
                    <button
                        onClick={criarNovo}
                        className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-sm"
                    >
                        <Plus className="w-5 h-5" /> Novo Documento
                    </button>
                </div>

                {/* Busca */}
                <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        placeholder="Buscar por nome, título ou IT..."
                        className="w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm bg-white shadow-sm"
                    />
                </div>

                {/* Lista de documentos */}
                {filtrados.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-xl shadow-sm">
                        <FileText className="w-16 h-16 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-500 font-medium">
                            {busca ? 'Nenhum documento encontrado.' : 'Nenhum documento criado ainda.'}
                        </p>
                        {!busca && (
                            <p className="text-sm text-gray-400 mt-1">Clique em "Novo Documento" para começar.</p>
                        )}
                    </div>
                ) : (
                    <div className="grid gap-3">
                        {filtrados.map(doc => (
                            <div
                                key={doc.id}
                                className="bg-white rounded-xl shadow-sm border p-4 flex items-center justify-between hover:shadow-md transition-shadow"
                            >
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${doc.status === 'finalizado' ? 'bg-green-100' : 'bg-blue-100'}`}>
                                        <FileText className={`w-5 h-5 ${doc.status === 'finalizado' ? 'text-green-600' : 'text-blue-600'}`} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-semibold text-gray-800 truncate">{doc.descricao || 'Sem nome'}</p>
                                        <p className="text-xs text-gray-500">
                                            {doc.it_numero || 'IT'} • Rev: {doc.revisao || '-'} • {doc.titulo_cabecalho || ''}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    {doc.status === 'finalizado' && (
                                        <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-bold mr-2">
                                            Finalizado
                                        </span>
                                    )}
                                    <button
                                        onClick={() => abrirDoc(doc)}
                                        className="p-2 hover:bg-gray-100 rounded-lg text-blue-600"
                                        title="Editar / Visualizar"
                                    >
                                        <Edit3 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => excluirDoc(doc.id)}
                                        className="p-2 hover:bg-red-50 rounded-lg text-red-500"
                                        title="Excluir"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}