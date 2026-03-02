import React, { useState, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import EtiquetaImpressao from "@/components/acabamento/EtiquetaImpressao";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const FORM_INICIAL = {
    material: '',
    comprimento: '',
    largura: '',
    bitola_mm: '',
    turno: 'TURNO A',
    po: '',
    lote: '',
    mercado: '',
    observacao: '',
    chapas: '',
    peso_kg: '',
    m3_pacote: '',
    kg_m3: '',
    qualidade: '1 qualidade',
    variacao: '',
    certificados: [],
    altura_1_cm: '',
    altura_2_cm: '',
    altura_3_cm: '',
    altura_4_cm: '',
    bitola_media: '',
    operador_classificacao: '',
    acabamento: 'C+/C',
    secao: 'RESINADO'
};

export default function Acabamento() {
    const queryClient = useQueryClient();
    const [form, setForm] = useState({ ...FORM_INICIAL });
    const [showCertificadosDialog, setShowCertificadosDialog] = useState(false);
    const [showOperadorDialog, setShowOperadorDialog] = useState(false);
    const [showMateriaisDialog, setShowMateriaisDialog] = useState(false);
    const [certificadosTemp, setCertificadosTemp] = useState([]);
    const [operadorTemp, setOperadorTemp] = useState('');
    const [buscaMaterial, setBuscaMaterial] = useState('');
    const [qtdEtiquetas, setQtdEtiquetas] = useState(1);
    const [materialParaImprimir, setMaterialParaImprimir] = useState(null);

    const setField = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

    const { data: materiais = [], isLoading } = useQuery({
        queryKey: ['materiais-estoque'],
        queryFn: () => base44.entities.MaterialEstoque.list('-created_date'),
        staleTime: 0,
    });

    const { data: materiaisCadastrados = [] } = useQuery({
        queryKey: ['materiais-cadastrados'],
        queryFn: () => base44.entities.MaterialCadastro.list('codigo'),
    });

    const adicionarMutation = useMutation({
        mutationFn: async (dados) => {
            const alturas = [
                parseFloat(dados.altura_1_cm) || 0,
                parseFloat(dados.altura_2_cm) || 0,
                parseFloat(dados.altura_3_cm) || 0,
                parseFloat(dados.altura_4_cm) || 0,
            ].filter(a => a > 0);

            const alturaMedia = alturas.length > 0
                ? alturas.reduce((a, b) => a + b, 0) / alturas.length
                : undefined;

            const codigoBarras = `20009${Math.floor(Math.random() * 10000000).toString().padStart(7, '0')}`;

            const registro = {
                material: String(dados.material).trim(),
                chapas: parseFloat(dados.chapas),
                turno: dados.turno || 'TURNO A',
                qualidade: dados.qualidade || '1 qualidade',
                acabamento: dados.acabamento || 'C+/C',
                secao: dados.secao || 'RESINADO',
                codigo_barras: codigoBarras,
                codigo: Math.floor(90000 + Math.random() * 10000).toString(),
            };

            if (dados.comprimento) registro.comprimento = parseFloat(dados.comprimento);
            if (dados.largura) registro.largura = parseFloat(dados.largura);
            if (dados.bitola_mm) registro.bitola_mm = parseFloat(dados.bitola_mm);
            if (dados.po) registro.po = dados.po;
            if (dados.lote) registro.lote = dados.lote;
            if (dados.mercado) registro.mercado = dados.mercado;
            if (dados.observacao) registro.observacao = dados.observacao;
            if (dados.peso_kg) registro.peso_kg = parseFloat(dados.peso_kg);
            if (dados.m3_pacote) registro.m3_pacote = parseFloat(dados.m3_pacote);
            if (dados.kg_m3) registro.kg_m3 = parseFloat(dados.kg_m3);
            if (dados.variacao) registro.variacao = dados.variacao;
            if (dados.certificados?.length) registro.certificados = dados.certificados;
            if (dados.altura_1_cm) registro.altura_1_cm = parseFloat(dados.altura_1_cm);
            if (dados.altura_2_cm) registro.altura_2_cm = parseFloat(dados.altura_2_cm);
            if (dados.altura_3_cm) registro.altura_3_cm = parseFloat(dados.altura_3_cm);
            if (dados.altura_4_cm) registro.altura_4_cm = parseFloat(dados.altura_4_cm);
            if (alturaMedia) registro.altura_media = alturaMedia;
            if (dados.bitola_media) registro.bitola_media = parseFloat(dados.bitola_media);
            if (dados.operador_classificacao) registro.operador_classificacao = dados.operador_classificacao;

            const resultado = await base44.entities.MaterialEstoque.create(registro);
            return resultado;
        },
        onSuccess: (resultado) => {
            queryClient.invalidateQueries({ queryKey: ['materiais-estoque'] });
            setForm({ ...FORM_INICIAL });
            toast.success('Material adicionado com sucesso!');
        },
        onError: (error) => {
            console.error('Erro detalhado:', error);
            toast.error('Erro ao adicionar: ' + (error?.message || String(error)));
        },
    });

    const removerMutation = useMutation({
        mutationFn: (id) => base44.entities.MaterialEstoque.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['materiais-estoque'] });
            toast.success('Material removido!');
        },
        onError: (error) => {
            toast.error('Erro ao remover: ' + error?.message);
        },
    });

    const handleSubmit = () => {
        if (!form.material?.trim()) {
            toast.error('Preencha a descrição do material');
            return;
        }
        if (!form.chapas || parseFloat(form.chapas) <= 0) {
            toast.error('Preencha a quantidade de chapas');
            return;
        }
        adicionarMutation.mutate(form);
    };

    const selecionarMaterial = (mat) => {
        setForm(prev => ({
            ...prev,
            material: mat.produto,
            comprimento: mat.comprimento_m ? String(mat.comprimento_m * 1000) : '',
            largura: mat.largura_m ? String(mat.largura_m * 1000) : '',
            bitola_mm: mat.bitola_mm ? String(mat.bitola_mm) : '',
            secao: mat.secao || 'RESINADO',
        }));
        setShowMateriaisDialog(false);
        setBuscaMaterial('');
    };

    const materiaisFiltrados = materiaisCadastrados.filter(m =>
        String(m.codigo).includes(buscaMaterial) ||
        m.produto.toLowerCase().includes(buscaMaterial.toLowerCase())
    );

    const handleImprimirEtiqueta = async (material, quantidade = 1) => {
        setMaterialParaImprimir(material);
        await new Promise(r => setTimeout(r, 150));
        for (let i = 0; i < quantidade; i++) {
            window.print();
            if (i < quantidade - 1) await new Promise(r => setTimeout(r, 500));
        }
        toast.success(`${quantidade} etiqueta(s) enviada(s) para impressão!`);
    };

    const totalChapas = materiais.reduce((acc, m) => acc + (parseFloat(m.chapas) || 0), 0);
    const totalM3 = materiais.reduce((acc, m) => acc + (parseFloat(m.m3_pacote) || 0), 0);

    return (
        <div className="min-h-screen bg-gray-200 flex flex-col text-sm select-none">

            {/* Barra de título */}
            <div className="bg-gray-800 text-white flex items-center justify-between px-3 py-1 text-xs">
                <span className="font-bold">LINTRAX</span>
                <span className="text-red-400 font-bold text-base">FINALIZAÇÃO - ETIQUETAS</span>
                <span></span>
            </div>

            {/* Barra de produto selecionado */}
            <div className="bg-white border-b-2 border-gray-400 px-3 py-1 text-lg font-bold text-gray-800 flex gap-6 items-center">
                <span>{form.material || '...'}</span>
                {form.chapas && <span>{form.chapas} UN</span>}
            </div>

            {/* Área de entrada */}
            <div className="flex bg-white border-b border-gray-400">

                {/* Coluna esquerda */}
                <div className="w-80 border-r border-gray-300 p-2 flex-shrink-0">
                    <div className="bg-blue-600 text-white text-center text-xs py-1 mb-1 font-semibold">
                        Código de Barras - F4 Localizar
                    </div>
                    <div className="flex gap-1">
                        <Input
                            value={form.material}
                            onChange={(e) => setField('material', e.target.value)}
                            className="h-8 text-sm flex-1 border-blue-400 border-2"
                            placeholder="Descrição do material..."
                        />
                        <button
                            type="button"
                            onClick={() => setShowMateriaisDialog(true)}
                            className="h-8 px-2 text-xs bg-gray-200 rounded hover:bg-gray-300 flex-shrink-0"
                        >🔍</button>
                    </div>
                    <div className="mt-2 flex gap-1 items-center">
                        <Select value={form.secao} onValueChange={(v) => setField('secao', v)}>
                            <SelectTrigger className="h-7 text-xs flex-1">
                                <SelectValue placeholder="Seção" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="RESINADO">RESINADO</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={form.turno} onValueChange={(v) => setField('turno', v)}>
                            <SelectTrigger className="h-7 text-xs w-28">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="TURNO A">TURNO A</SelectItem>
                                <SelectItem value="TURNO B">TURNO B</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Coluna direita */}
                <div className="flex-1 p-2 overflow-x-auto">
                    {/* Linha 1 */}
                    <div className="flex gap-2 mb-2">
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Comp / Larg</div>
                            <div className="flex gap-1">
                                <Input type="number" value={form.comprimento} onChange={(e) => setField('comprimento', e.target.value)} className="h-7 text-xs w-20" placeholder="C" />
                                <Input type="number" value={form.largura} onChange={(e) => setField('largura', e.target.value)} className="h-7 text-xs w-20" placeholder="L" />
                            </div>
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Bitola mm</div>
                            <Input type="number" value={form.bitola_mm} onChange={(e) => setField('bitola_mm', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">P.O.</div>
                            <Input value={form.po} onChange={(e) => setField('po', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Lote</div>
                            <Input value={form.lote} onChange={(e) => setField('lote', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Mercado</div>
                            <Select value={form.mercado} onValueChange={(v) => setField('mercado', v)}>
                                <SelectTrigger className="h-7 text-xs w-32"><SelectValue placeholder="" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Interno">Interno</SelectItem>
                                    <SelectItem value="Exportação">Exportação</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex-1">
                            <div className="text-xs text-gray-600 font-semibold mb-1">Observação</div>
                            <Input value={form.observacao} onChange={(e) => setField('observacao', e.target.value)} className="h-7 text-xs" />
                        </div>
                    </div>

                    {/* Linha 2 */}
                    <div className="flex gap-2 mb-2">
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Chapas *</div>
                            <Input type="number" value={form.chapas} onChange={(e) => setField('chapas', e.target.value)} className="h-7 text-xs w-20 border-red-300" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Peso (Kg)</div>
                            <Input type="number" value={form.peso_kg} onChange={(e) => setField('peso_kg', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">M3 Pacote</div>
                            <Input type="number" value={form.m3_pacote} onChange={(e) => setField('m3_pacote', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Kg/M3</div>
                            <Input type="number" value={form.kg_m3} onChange={(e) => setField('kg_m3', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Qualidade</div>
                            <Select value={form.qualidade} onValueChange={(v) => setField('qualidade', v)}>
                                <SelectTrigger className="h-7 text-xs w-48"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1 qualidade">1 qualidade</SelectItem>
                                    <SelectItem value="2 Qual - FALLDOWN">2 Qual - FALLDOWN</SelectItem>
                                    <SelectItem value="3 Qual - SHOP GRADE">3 Qual - SHOP GRADE</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Variação</div>
                            <Input value={form.variacao} onChange={(e) => setField('variacao', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div className="flex items-end">
                            <button
                                type="button"
                                onClick={() => { setCertificadosTemp([...form.certificados]); setShowCertificadosDialog(true); }}
                                className="h-7 px-2 text-xs bg-gray-200 rounded hover:bg-gray-300 whitespace-nowrap"
                            >
                                📜 CERT ({form.certificados.length})
                            </button>
                        </div>
                    </div>

                    {/* Linha 3 */}
                    <div className="flex gap-2">
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Altura 1 (cm)</div>
                            <Input type="number" value={form.altura_1_cm} onChange={(e) => setField('altura_1_cm', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Altura 2 (cm)</div>
                            <Input type="number" value={form.altura_2_cm} onChange={(e) => setField('altura_2_cm', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Altura 3 (cm)</div>
                            <Input type="number" value={form.altura_3_cm} onChange={(e) => setField('altura_3_cm', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Altura 4 (cm)</div>
                            <Input type="number" value={form.altura_4_cm} onChange={(e) => setField('altura_4_cm', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-600 font-semibold mb-1">Bitola Média</div>
                            <Input type="number" value={form.bitola_media} onChange={(e) => setField('bitola_media', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div className="flex-1">
                            <div className="text-xs text-gray-600 font-semibold mb-1">Operador</div>
                            <div className="flex gap-1">
                                <Input value={form.operador_classificacao} onChange={(e) => setField('operador_classificacao', e.target.value)} className="h-7 text-xs flex-1" />
                                <button
                                    type="button"
                                    onClick={() => { setOperadorTemp(form.operador_classificacao); setShowOperadorDialog(true); }}
                                    className="h-7 px-2 text-xs bg-gray-200 rounded hover:bg-gray-300 whitespace-nowrap"
                                >
                                    Selecionar...
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Botões de ação */}
            <div className="bg-gray-100 border-b border-gray-400 px-3 py-1 flex gap-2 items-center">
                <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={adicionarMutation.isPending}
                    className="px-4 py-1.5 bg-green-600 text-white text-xs rounded hover:bg-green-700 flex items-center gap-1 disabled:opacity-60"
                >
                    {adicionarMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                    ✅ Adicionar
                </button>
                <button
                    type="button"
                    onClick={() => setForm({ ...FORM_INICIAL })}
                    className="px-4 py-1.5 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                >
                    ❌ Limpar
                </button>
                <div className="ml-4 flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            if (!form.material?.trim() || !form.chapas) { toast.error('Preencha material e chapas primeiro'); return; }
                            handleImprimirEtiqueta({ ...form, codigo_barras: `20009${Math.floor(Math.random() * 10000000).toString().padStart(7, '0')}` }, qtdEtiquetas);
                        }}
                        className="px-3 py-1 bg-gray-700 text-white text-xs rounded hover:bg-gray-800"
                    >
                        🏷️ Etiqueta
                    </button>
                    <span className="text-xs font-semibold">QTD:</span>
                    <Input type="number" min="1" value={qtdEtiquetas} onChange={(e) => setQtdEtiquetas(parseInt(e.target.value) || 1)} className="w-16 h-6 text-xs" />
                </div>
            </div>

            {/* Tabela de materiais */}
            <div className="flex-1 overflow-auto bg-white">
                {isLoading ? (
                    <div className="flex justify-center py-10">
                        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                    </div>
                ) : (
                    <table className="w-full text-xs" style={{ minWidth: '1400px' }}>
                        <thead className="bg-blue-600 text-white sticky top-0">
                            <tr>
                                {['Nº','Material','Qualidade','Acabamento','Chapas','M³','Peso (Kg)','Comp x Larg','Bitola mm','Turno','P.O.','Lote','Mercado','Observação','Registro','Código','Ações'].map(h => (
                                    <th key={h} className="px-2 py-1 text-left border-r border-blue-500 whitespace-nowrap">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {materiais.map((m, idx) => (
                                <tr key={m.id} className={`${idx % 2 === 0 ? 'bg-blue-50' : 'bg-white'} hover:bg-yellow-50`}>
                                    <td className="px-2 py-1 border-r border-gray-300 text-gray-500">{materiais.length - idx}</td>
                                    <td className="px-2 py-1 border-r border-gray-300 font-medium">{m.material}</td>
                                    <td className="px-2 py-1 border-r border-gray-300">{m.qualidade}</td>
                                    <td className="px-2 py-1 border-r border-gray-300">{m.acabamento || 'C+/C'}</td>
                                    <td className="px-2 py-1 text-right border-r border-gray-300 font-semibold">{m.chapas}</td>
                                    <td className="px-2 py-1 text-right border-r border-gray-300">{m.m3_pacote?.toFixed(3) || '-'}</td>
                                    <td className="px-2 py-1 text-right border-r border-gray-300">{m.peso_kg ? Number(m.peso_kg).toLocaleString('pt-BR', { minimumFractionDigits: 3 }) : '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-300">{m.comprimento && m.largura ? `${m.comprimento} x ${m.largura}` : m.comprimento || m.largura || '-'}</td>
                                    <td className="px-2 py-1 text-right border-r border-gray-300">{m.bitola_mm || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-300">{m.turno || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-300">{m.po || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-300">{m.lote || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-300">{m.mercado || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-300">{m.observacao || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-300 whitespace-nowrap">
                                        {new Date(m.created_date).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                    </td>
                                    <td className="px-2 py-1 border-r border-gray-300">{m.codigo}</td>
                                    <td className="px-2 py-1 text-center">
                                        <div className="flex gap-1 justify-center">
                                            <button type="button" onClick={() => handleImprimirEtiqueta(m)} className="text-blue-600 hover:text-blue-800" title="Imprimir">🖨️</button>
                                            <button type="button" onClick={() => removerMutation.mutate(m.id)} disabled={removerMutation.isPending} className="text-red-600 hover:text-red-800" title="Remover">🗑️</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {materiais.length === 0 && (
                                <tr>
                                    <td colSpan={17} className="px-4 py-8 text-center text-gray-400">
                                        Nenhum item adicionado. Preencha o formulário acima e clique em ✅ Adicionar.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Rodapé SUB TOTAL */}
            <div className="bg-gray-800 text-white flex items-center justify-between px-4 py-2 text-sm font-bold">
                <span className="text-base">SUB TOTAL</span>
                <div className="flex gap-8">
                    <span>Chapas: {totalChapas.toLocaleString('pt-BR')}</span>
                    <span>M³: {totalM3.toFixed(3)}</span>
                </div>
            </div>

            {/* Barra de atalhos */}
            <div className="bg-gray-700 text-white flex flex-wrap gap-x-4 gap-y-1 px-3 py-1 text-xs">
                <span><span className="bg-gray-500 px-1 rounded">F2</span> Nova Entrada</span>
                <span><span className="bg-gray-500 px-1 rounded">F3</span> Finalizar</span>
                <span><span className="bg-orange-600 px-1 rounded">F4</span> Localizar Produto</span>
                <span><span className="bg-red-600 px-1 rounded">F8</span> Cancelar</span>
                <span><span className="bg-gray-500 px-1 rounded">ESC</span> Sair</span>
            </div>

            {/* Dialog Certificados */}
            <Dialog open={showCertificadosDialog} onOpenChange={setShowCertificadosDialog}>
                <DialogContent className="max-w-md">
                    <DialogHeader><DialogTitle className="text-center">Certificação</DialogTitle></DialogHeader>
                    <div className="py-4">
                        <div className="flex gap-4 mb-4">
                            <Button onClick={() => { setField('certificados', certificadosTemp); setShowCertificadosDialog(false); }} className="bg-green-600 hover:bg-green-700">✅ Confirmar</Button>
                            <Button onClick={() => setShowCertificadosDialog(false)} variant="destructive">❌ Cancelar</Button>
                        </div>
                        <div className="space-y-2">
                            {['FSC', 'UKCA', 'IRAM', 'CE4', 'CE2+', 'PS1', 'CARB'].map(cert => (
                                <button key={cert} type="button"
                                    onClick={() => setCertificadosTemp(prev => prev.includes(cert) ? prev.filter(c => c !== cert) : [...prev, cert])}
                                    className={`w-full text-left px-4 py-3 border text-lg ${certificadosTemp.includes(cert) ? 'bg-blue-600 text-white border-blue-700' : 'bg-gray-100 text-black border-gray-300 hover:bg-gray-200'}`}
                                >{cert}</button>
                            ))}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialog Operador */}
            <Dialog open={showOperadorDialog} onOpenChange={setShowOperadorDialog}>
                <DialogContent className="max-w-md">
                    <DialogHeader><DialogTitle>Selecione o operador</DialogTitle></DialogHeader>
                    <div className="py-4">
                        <div className="flex gap-4 mb-4">
                            <Button onClick={() => { setField('operador_classificacao', operadorTemp); setShowOperadorDialog(false); }} className="bg-green-600 hover:bg-green-700">✅ Confirmar</Button>
                            <Button onClick={() => setShowOperadorDialog(false)} variant="destructive">❌ Cancelar</Button>
                        </div>
                        <div className="space-y-1">
                            {['Linha 1', 'Linha 2', 'Linha 3', 'Linha 4'].map(linha => (
                                <button key={linha} type="button" onClick={() => setOperadorTemp(linha)}
                                    className={`w-full text-left px-4 py-3 border text-lg ${operadorTemp === linha ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-black border-gray-300 hover:bg-gray-100'}`}
                                >{linha}</button>
                            ))}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialog Consulta Produtos */}
            <Dialog open={showMateriaisDialog} onOpenChange={setShowMateriaisDialog}>
                <DialogContent className="max-w-5xl max-h-[80vh]">
                    <DialogHeader><DialogTitle>Consulta Produtos</DialogTitle></DialogHeader>
                    <div className="py-4">
                        <Input value={buscaMaterial} onChange={(e) => setBuscaMaterial(e.target.value)} placeholder="Buscar por código ou descrição..." className="mb-4" autoFocus />
                        <div className="border border-gray-300 rounded overflow-hidden">
                            <div className="overflow-y-auto max-h-[450px]">
                                <table className="w-full text-sm">
                                    <thead className="bg-blue-600 text-white sticky top-0">
                                        <tr>
                                            <th className="px-3 py-2 text-left border-r border-blue-500 w-20">Código</th>
                                            <th className="px-3 py-2 text-left border-r border-blue-500">Produto</th>
                                            <th className="px-3 py-2 text-left border-r border-blue-500 w-16">UN</th>
                                            <th className="px-3 py-2 text-left w-32">Seção</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {materiaisFiltrados.map((mat, idx) => (
                                            <tr key={mat.id} onClick={() => selecionarMaterial(mat)}
                                                className={`cursor-pointer hover:bg-blue-200 ${idx % 2 === 0 ? 'bg-blue-50' : 'bg-white'}`}>
                                                <td className="px-3 py-2 border-r border-gray-300">{mat.codigo}</td>
                                                <td className="px-3 py-2 border-r border-gray-300">{mat.produto}</td>
                                                <td className="px-3 py-2 border-r border-gray-300">{mat.unidade || 'M3'}</td>
                                                <td className="px-3 py-2">{mat.secao || 'RESINADO'}</td>
                                            </tr>
                                        ))}
                                        {materiaisFiltrados.length === 0 && (
                                            <tr><td colSpan={4} className="px-3 py-4 text-center text-gray-400">Nenhum material encontrado</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Etiqueta para impressão */}
            {materialParaImprimir && (
                <EtiquetaImpressao material={materialParaImprimir} onPrintComplete={() => setMaterialParaImprimir(null)} />
            )}
        </div>
    );
}