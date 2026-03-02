import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Printer, Loader2, GripVertical } from "lucide-react";
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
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
import VerificarAcesso from "@/components/VerificarAcesso";
import PullToRefresh from "@/components/PullToRefresh";

export default function Acabamento() {
    const queryClient = useQueryClient();
    const [user, setUser] = useState(null);
    const [canReorder, setCanReorder] = useState(false);
    
    useEffect(() => {
        const loadUser = async () => {
            try {
                const userData = await base44.auth.me();
                setUser(userData);
                setCanReorder(userData?.email === 'pecaftw99@gmail.com');
            } catch (error) {
                console.error('Erro ao carregar usuário:', error);
            }
        };
        loadUser();
    }, []);
    
    const [colunas, setColunas] = useState([
        { id: 'secao', label: 'Seção', width: '130px' },
        { id: 'material', label: 'Material', width: '450px' },
        { id: 'comp_larg', label: 'Comprimento Largura', width: '180px' },
        { id: 'bitola', label: 'Bitola mm', width: '100px' },
        { id: 'turno', label: 'Turno', width: '120px' },
        { id: 'po', label: 'P.O.', width: '110px' },
        { id: 'lote', label: 'Lote', width: '110px' },
        { id: 'mercado', label: 'Mercado', width: '130px' },
        { id: 'observacao', label: 'Observação', width: '220px' }
    ]);
    
    const [form, setForm] = useState({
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
        altura_media: '',
        bitola_media: '',
        operador_classificacao: '',
        acabamento: 'C+/C',
        codigo: '',
        codigo_barras: '',
        secao: ''
    });

    const [showCertificadosDialog, setShowCertificadosDialog] = useState(false);
    const [showOperadorDialog, setShowOperadorDialog] = useState(false);
    const [showMateriaisDialog, setShowMateriaisDialog] = useState(false);
    const [certificadosTemp, setCertificadosTemp] = useState([]);
    const [operadorTemp, setOperadorTemp] = useState('');
    const [buscaMaterial, setBuscaMaterial] = useState('');
    const [qtdEtiquetas, setQtdEtiquetas] = useState(1);
    const [materialParaImprimir, setMaterialParaImprimir] = useState(null);
    const etiquetaRef = useRef(null);

    const { data: materiais = [], isLoading } = useQuery({
        queryKey: ['materiais-estoque'],
        queryFn: () => base44.entities.MaterialEstoque.list('-created_date')
    });

    const { data: materiaisCadastrados = [] } = useQuery({
        queryKey: ['materiais-cadastrados'],
        queryFn: () => base44.entities.MaterialCadastro.list('codigo')
    });

    const adicionarMutation = useMutation({
        mutationFn: async (dados) => {
            // Calcular altura média
            const alturas = [
                parseFloat(dados.altura_1_cm) || 0,
                parseFloat(dados.altura_2_cm) || 0,
                parseFloat(dados.altura_3_cm) || 0,
                parseFloat(dados.altura_4_cm) || 0
            ].filter(a => a > 0);
            
            const alturaMedia = alturas.length > 0 
                ? alturas.reduce((a, b) => a + b, 0) / alturas.length 
                : 0;

            // Gerar código de barras único
            const codigoBarras = `20009${Math.floor(Math.random() * 10000000).toString().padStart(7, '0')}`;
            
            return await base44.entities.MaterialEstoque.create({
                ...dados,
                altura_media: alturaMedia,
                codigo_barras: codigoBarras,
                codigo: Math.floor(90000 + Math.random() * 10000).toString()
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['materiais-estoque']);
            limparForm();
            toast.success('Material adicionado com sucesso!');
        }
    });

    const removerMutation = useMutation({
        mutationFn: (id) => base44.entities.MaterialEstoque.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries(['materiais-estoque']);
            toast.success('Material removido!');
        }
    });

    const limparForm = () => {
        setForm({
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
            altura_media: '',
            bitola_media: '',
            operador_classificacao: '',
            acabamento: 'C+/C',
            codigo: '',
            codigo_barras: '',
            secao: ''
        });
    };

    const handleConfirmarCertificados = () => {
        setForm({...form, certificados: certificadosTemp});
        setShowCertificadosDialog(false);
    };

    const handleConfirmarOperador = () => {
        setForm({...form, operador_classificacao: operadorTemp});
        setShowOperadorDialog(false);
    };

    const toggleCertificado = (cert) => {
        if (certificadosTemp.includes(cert)) {
            setCertificadosTemp(certificadosTemp.filter(c => c !== cert));
        } else {
            setCertificadosTemp([...certificadosTemp, cert]);
        }
    };

    const selecionarMaterial = (materialCadastrado) => {
        setForm({
            ...form,
            material: materialCadastrado.produto,
            comprimento: (materialCadastrado.comprimento_m * 1000).toString(),
            largura: (materialCadastrado.largura_m * 1000).toString(),
            bitola_mm: materialCadastrado.bitola_mm?.toString() || '',
            secao: materialCadastrado.secao || 'RESINADO'
        });
        setShowMateriaisDialog(false);
        setBuscaMaterial('');
    };

    const buscarMaterialPorCodigo = (codigo) => {
        const codigoNum = parseInt(codigo);
        if (!isNaN(codigoNum)) {
            const materialEncontrado = materiaisCadastrados.find(m => m.codigo === codigoNum);
            if (materialEncontrado) {
                selecionarMaterial(materialEncontrado);
            }
        }
    };

    const materiaisFiltrados = materiaisCadastrados.filter(m => 
        m.codigo.toString().includes(buscaMaterial) || 
        m.produto.toLowerCase().includes(buscaMaterial.toLowerCase())
    );

    const handleSubmit = () => {
        if (!form.material || !form.chapas) {
            toast.error('Preencha os campos obrigatórios');
            return;
        }
        adicionarMutation.mutate(form);
    };

    const handleImprimirEtiqueta = async (material, quantidade = 1) => {
        setMaterialParaImprimir(material);
        
        // Aguardar um momento para o componente renderizar
        await new Promise(resolve => setTimeout(resolve, 100));
        
        for (let i = 0; i < quantidade; i++) {
            window.print();
            if (i < quantidade - 1) {
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
        
        toast.success(`${quantidade} etiqueta(s) enviada(s) para impressão!`);
    };

    const handleImprimirComQuantidade = () => {
        if (!form.material || !form.chapas) {
            toast.error('Preencha os dados do material primeiro');
            return;
        }
        
        const materialTemp = {
            ...form,
            codigo_barras: `20009${Math.floor(Math.random() * 10000000).toString().padStart(7, '0')}`
        };
        
        handleImprimirEtiqueta(materialTemp, qtdEtiquetas);
    };

    const onDragEnd = (result) => {
        if (!result.destination || !canReorder) return;
        
        const items = Array.from(colunas);
        const [reorderedItem] = items.splice(result.source.index, 1);
        items.splice(result.destination.index, 0, reorderedItem);
        
        setColunas(items);
        toast.success('Colunas reorganizadas!');
    };

    const renderCampo = (coluna) => {
        switch(coluna.id) {
            case 'secao':
                return (
                    <Select value={form.secao} onValueChange={(val) => setForm({...form, secao: val})}>
                        <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="RESINADO">RESINADO</SelectItem>
                        </SelectContent>
                    </Select>
                );
            case 'material':
                return (
                    <div className="flex gap-1">
                        <Input
                            value={form.material}
                            onChange={(e) => {
                                const valor = e.target.value;
                                setForm({...form, material: valor});
                                if (!isNaN(valor) && valor.length > 0) {
                                    buscarMaterialPorCodigo(valor);
                                }
                            }}
                            className="h-8 text-sm flex-1"
                            placeholder="Descrição do material..."
                        />
                        <button 
                            onClick={() => setShowMateriaisDialog(true)}
                            className="h-8 px-2 text-xs bg-gray-200 rounded hover:bg-gray-300 flex items-center whitespace-nowrap"
                        >
                            🔍
                        </button>
                    </div>
                );
            case 'comp_larg':
                return (
                    <div className="flex gap-1">
                        <Input
                            type="number"
                            value={form.comprimento}
                            onChange={(e) => setForm({...form, comprimento: e.target.value})}
                            className="h-8 text-sm w-20"
                            placeholder="C"
                        />
                        <Input
                            type="number"
                            value={form.largura}
                            onChange={(e) => setForm({...form, largura: e.target.value})}
                            className="h-8 text-sm w-20"
                            placeholder="L"
                        />
                    </div>
                );
            case 'bitola':
                return (
                    <Input
                        type="number"
                        value={form.bitola_mm}
                        onChange={(e) => setForm({...form, bitola_mm: e.target.value})}
                        className="h-8 text-sm"
                    />
                );
            case 'turno':
                return (
                    <Select value={form.turno} onValueChange={(val) => setForm({...form, turno: val})}>
                        <SelectTrigger className="h-8 text-sm">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="TURNO A">TURNO A</SelectItem>
                            <SelectItem value="TURNO B">TURNO B</SelectItem>
                        </SelectContent>
                    </Select>
                );
            case 'po':
                return (
                    <Input
                        value={form.po}
                        onChange={(e) => setForm({...form, po: e.target.value})}
                        className="h-8 text-sm"
                    />
                );
            case 'lote':
                return (
                    <Input
                        value={form.lote}
                        onChange={(e) => setForm({...form, lote: e.target.value})}
                        className="h-8 text-sm"
                    />
                );
            case 'mercado':
                return (
                    <Select value={form.mercado} onValueChange={(val) => setForm({...form, mercado: val})}>
                        <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Interno">Interno</SelectItem>
                            <SelectItem value="Exportação">Exportação</SelectItem>
                        </SelectContent>
                    </Select>
                );
            case 'observacao':
                return (
                    <Input
                        value={form.observacao}
                        onChange={(e) => setForm({...form, observacao: e.target.value})}
                        className="h-8 text-sm"
                    />
                );
            default:
                return null;
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin" />
            </div>
        );
    }

    const totalChapas = materiais.reduce((acc, m) => acc + (parseFloat(m.chapas) || 0), 0);
    const totalM3 = materiais.reduce((acc, m) => acc + (parseFloat(m.m3_pacote) || 0), 0);

    return (
        <VerificarAcesso setor="acabamento">
            <PullToRefresh onRefresh={() => queryClient.invalidateQueries(['materiais-estoque'])}>
                <div className="min-h-screen bg-gray-200 flex flex-col text-sm">

                    {/* Barra de título - estilo PDV */}
                    <div className="bg-gray-800 text-white flex items-center justify-between px-3 py-1 text-xs">
                        <span className="font-bold">HOME PDV ®</span>
                        <span className="text-red-400 font-bold text-base">FINALIZAÇÃO - ETIQUETAS</span>
                        <span></span>
                    </div>

                    {/* Barra de produto selecionado */}
                    <div className="bg-white border-b-2 border-gray-400 px-3 py-1 text-lg font-bold text-gray-800 flex gap-6 items-center">
                        <span>{form.material || '...'}</span>
                        {form.chapas && <span>{form.chapas} UN</span>}
                    </div>

                    {/* Área de entrada - estilo PDV com duas colunas */}
                    <div className="flex gap-0 bg-white border-b border-gray-400">
                        {/* Coluna esquerda - campo de código */}
                        <div className="w-80 border-r border-gray-300 p-2">
                            <div className="bg-blue-600 text-white text-center text-xs py-1 mb-1 font-semibold">Código de Barras - F4 Localizar</div>
                            <div className="flex gap-1">
                                <Input
                                    value={form.material}
                                    onChange={(e) => {
                                        const valor = e.target.value;
                                        setForm({...form, material: valor});
                                        if (!isNaN(valor) && valor.length > 0) {
                                            buscarMaterialPorCodigo(valor);
                                        }
                                    }}
                                    className="h-8 text-sm flex-1 border-blue-400 border-2"
                                    placeholder="Descrição do material..."
                                />
                                <button
                                    onClick={() => setShowMateriaisDialog(true)}
                                    className="h-8 px-2 text-xs bg-gray-200 rounded hover:bg-gray-300"
                                >🔍</button>
                            </div>
                            {/* Seção abaixo do código */}
                            <div className="mt-2 flex gap-1 items-center">
                                <Select value={form.secao} onValueChange={(val) => setForm({...form, secao: val})}>
                                    <SelectTrigger className="h-7 text-xs flex-1">
                                        <SelectValue placeholder="Seção" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="RESINADO">RESINADO</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Select value={form.turno} onValueChange={(val) => setForm({...form, turno: val})}>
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

                        {/* Coluna direita - campos numéricos em grid estilo PDV */}
                        <div className="flex-1 p-2">
                            {canReorder && <span className="text-blue-600 text-xs">📌 Arraste para reorganizar colunas</span>}
                            
                            {/* Linha 1 de campos */}
                            <div className="grid grid-cols-[180px_100px_100px_100px_100px_180px_100px] gap-x-2 mb-1">
                                <div className="text-xs text-gray-600 font-semibold">Comprimento / Largura</div>
                                <div className="text-xs text-gray-600 font-semibold">Bitola mm</div>
                                <div className="text-xs text-gray-600 font-semibold">P.O.</div>
                                <div className="text-xs text-gray-600 font-semibold">Lote</div>
                                <div className="text-xs text-gray-600 font-semibold">Mercado</div>
                                <div className="text-xs text-gray-600 font-semibold">Observação</div>
                                <div></div>
                            </div>
                            <div className="grid grid-cols-[180px_100px_100px_100px_100px_180px_100px] gap-x-2 mb-2">
                                <div className="flex gap-1">
                                    <Input type="number" value={form.comprimento} onChange={(e) => setForm({...form, comprimento: e.target.value})} className="h-7 text-xs w-20" placeholder="C" />
                                    <Input type="number" value={form.largura} onChange={(e) => setForm({...form, largura: e.target.value})} className="h-7 text-xs w-20" placeholder="L" />
                                </div>
                                <Input type="number" value={form.bitola_mm} onChange={(e) => setForm({...form, bitola_mm: e.target.value})} className="h-7 text-xs" />
                                <Input value={form.po} onChange={(e) => setForm({...form, po: e.target.value})} className="h-7 text-xs" />
                                <Input value={form.lote} onChange={(e) => setForm({...form, lote: e.target.value})} className="h-7 text-xs" />
                                <Select value={form.mercado} onValueChange={(val) => setForm({...form, mercado: val})}>
                                    <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Interno">Interno</SelectItem>
                                        <SelectItem value="Exportação">Exportação</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Input value={form.observacao} onChange={(e) => setForm({...form, observacao: e.target.value})} className="h-7 text-xs" />
                                <div></div>
                            </div>

                            {/* Linha 2 de campos */}
                            <div className="grid grid-cols-[90px_110px_110px_110px_180px_100px_auto] gap-x-2 mb-1">
                                <div className="text-xs text-gray-600 font-semibold">Chapas</div>
                                <div className="text-xs text-gray-600 font-semibold">Peso (Kg)</div>
                                <div className="text-xs text-gray-600 font-semibold">M3 Pacote</div>
                                <div className="text-xs text-gray-600 font-semibold">Kg/M3</div>
                                <div className="text-xs text-gray-600 font-semibold">Qualidade</div>
                                <div className="text-xs text-gray-600 font-semibold">Variação</div>
                                <div></div>
                            </div>
                            <div className="grid grid-cols-[90px_110px_110px_110px_180px_100px_auto] gap-x-2 mb-2">
                                <Input type="number" value={form.chapas} onChange={(e) => setForm({...form, chapas: e.target.value})} className="h-7 text-xs" />
                                <Input type="number" value={form.peso_kg} onChange={(e) => setForm({...form, peso_kg: e.target.value})} className="h-7 text-xs" />
                                <Input type="number" value={form.m3_pacote} onChange={(e) => setForm({...form, m3_pacote: e.target.value})} className="h-7 text-xs" />
                                <Input type="number" value={form.kg_m3} onChange={(e) => setForm({...form, kg_m3: e.target.value})} className="h-7 text-xs" />
                                <Select value={form.qualidade} onValueChange={(val) => setForm({...form, qualidade: val})}>
                                    <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="1 qualidade">1 qualidade</SelectItem>
                                        <SelectItem value="2 Qual - FALLDOWN">2 Qual - FALLDOWN</SelectItem>
                                        <SelectItem value="3 Qual - SHOP GRADE">3 Qual - SHOP GRADE</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Input value={form.variacao} onChange={(e) => setForm({...form, variacao: e.target.value})} className="h-7 text-xs" />
                                <button onClick={() => { setCertificadosTemp(form.certificados); setShowCertificadosDialog(true); }} className="h-7 px-2 text-xs bg-gray-200 rounded hover:bg-gray-300 whitespace-nowrap">
                                    📜 CERT ({form.certificados.length})
                                </button>
                            </div>

                            {/* Linha 3 de campos */}
                            <div className="grid grid-cols-[110px_110px_110px_110px_110px_110px_200px_130px] gap-x-2 mb-1">
                                <div className="text-xs text-gray-600 font-semibold">Altura 1 (cm)</div>
                                <div className="text-xs text-gray-600 font-semibold">Altura 2 (cm)</div>
                                <div className="text-xs text-gray-600 font-semibold">Altura 3 (cm)</div>
                                <div className="text-xs text-gray-600 font-semibold">Altura 4 (cm)</div>
                                <div className="text-xs text-gray-600 font-semibold">Altura Média</div>
                                <div className="text-xs text-gray-600 font-semibold">Bitola Média</div>
                                <div className="text-xs text-gray-600 font-semibold">Operador</div>
                                <div></div>
                            </div>
                            <div className="grid grid-cols-[110px_110px_110px_110px_110px_110px_200px_130px] gap-x-2">
                                <Input type="number" value={form.altura_1_cm} onChange={(e) => setForm({...form, altura_1_cm: e.target.value})} className="h-7 text-xs" />
                                <Input type="number" value={form.altura_2_cm} onChange={(e) => setForm({...form, altura_2_cm: e.target.value})} className="h-7 text-xs" />
                                <Input type="number" value={form.altura_3_cm} onChange={(e) => setForm({...form, altura_3_cm: e.target.value})} className="h-7 text-xs" />
                                <Input type="number" value={form.altura_4_cm} onChange={(e) => setForm({...form, altura_4_cm: e.target.value})} className="h-7 text-xs" />
                                <Input type="number" value={form.altura_media} disabled className="h-7 text-xs bg-gray-100" />
                                <Input type="number" value={form.bitola_media} onChange={(e) => setForm({...form, bitola_media: e.target.value})} className="h-7 text-xs" />
                                <Input value={form.operador_classificacao} onChange={(e) => setForm({...form, operador_classificacao: e.target.value})} className="h-7 text-xs" />
                                <button onClick={() => { setOperadorTemp(form.operador_classificacao); setShowOperadorDialog(true); }} className="h-7 text-xs bg-gray-200 rounded hover:bg-gray-300 px-2">
                                    Selecionar ...
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Tabela de materiais - estilo PDV */}
                    <div className="flex-1 overflow-auto bg-white mx-0">
                        <div className="w-full">
                            <div className="mb-2">
                                <div className="mb-2">
                                <h3 className="text-sm font-semibold mb-0">Material</h3>
                                
                                <DragDropContext onDragEnd={onDragEnd}>
                                    <Droppable droppableId="colunas" direction="horizontal" isDropDisabled={!canReorder}>
                                        {(provided) => (
                                            <div ref={provided.innerRef} {...provided.droppableProps}>
                                                {/* Linha 1 - Labels */}
                                                <div className="flex gap-8 mb-1 text-xs text-gray-700">
                                                    {colunas.map((coluna, index) => (
                                                        <Draggable key={coluna.id} draggableId={coluna.id} index={index} isDragDisabled={!canReorder}>
                                                            {(provided, snapshot) => (
                                                                <div
                                                                    ref={provided.innerRef}
                                                                    {...provided.draggableProps}
                                                                    {...provided.dragHandleProps}
                                                                    style={{
                                                                        width: coluna.width,
                                                                        ...provided.draggableProps.style
                                                                    }}
                                                                    className={`flex items-center gap-1 ${snapshot.isDragging ? 'bg-blue-100 rounded px-2' : ''}`}
                                                                >
                                                                    {canReorder && <GripVertical className="w-3 h-3 text-gray-400" />}
                                                                    <div>{coluna.label}</div>
                                                                </div>
                                                            )}
                                                        </Draggable>
                                                    ))}
                                                </div>
                                                
                                                {/* Linha 1 - Inputs */}
                                                <div className="flex gap-8 mb-3">
                                                    {colunas.map((coluna) => (
                                                        <div key={`input-${coluna.id}`} style={{ width: coluna.width }}>
                                                            {renderCampo(coluna)}
                                                        </div>
                                                    ))}
                                                </div>
                                                {provided.placeholder}
                                            </div>
                                        )}
                                    </Droppable>
                                </DragDropContext>

                                {/* Linha 2 - Labels */}
                                <div className="grid grid-cols-[100px_120px_120px_120px_200px_120px_1fr] gap-8 mb-1 text-xs text-gray-700">
                                    <div>Chapas</div>
                                    <div>Peso (Kg)</div>
                                    <div>M3 Pacote</div>
                                    <div>Kg/M3</div>
                                    <div>Qualidade</div>
                                    <div>Variação</div>
                                    <div></div>
                                </div>
                                
                                {/* Linha 2 - Inputs */}
                                <div className="grid grid-cols-[100px_120px_120px_120px_200px_120px_1fr] gap-8 mb-3">
                                    <Input
                                        type="number"
                                        value={form.chapas}
                                        onChange={(e) => setForm({...form, chapas: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        type="number"
                                        value={form.peso_kg}
                                        onChange={(e) => setForm({...form, peso_kg: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        type="number"
                                        value={form.m3_pacote}
                                        onChange={(e) => setForm({...form, m3_pacote: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        type="number"
                                        value={form.kg_m3}
                                        onChange={(e) => setForm({...form, kg_m3: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Select value={form.qualidade} onValueChange={(val) => setForm({...form, qualidade: val})}>
                                        <SelectTrigger className="h-8 text-sm">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="1 qualidade">1 qualidade</SelectItem>
                                            <SelectItem value="2 Qual - FALLDOWN">2 Qual - FALLDOWN</SelectItem>
                                            <SelectItem value="3 Qual - SHOP GRADE">3 Qual - SHOP GRADE</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Input
                                        value={form.variacao}
                                        onChange={(e) => setForm({...form, variacao: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <button 
                                        onClick={() => {
                                            setCertificadosTemp(form.certificados);
                                            setShowCertificadosDialog(true);
                                        }}
                                        className="h-8 px-3 text-xs bg-gray-200 rounded hover:bg-gray-300 flex items-center gap-2 justify-self-start"
                                    >
                                        <span>📜</span>
                                        CERTIFICADOS ({form.certificados.length})
                                    </button>
                                </div>

                                {/* Linha 3 - Labels */}
                                <div className="grid grid-cols-[120px_120px_120px_120px_120px_120px_220px_140px] gap-8 mb-1 text-xs text-gray-700">
                                    <div>Altura 1 (cm)</div>
                                    <div>Altura 2 (cm)</div>
                                    <div>Altura 3 (cm)</div>
                                    <div>Altura 4 (cm)</div>
                                    <div>Altura Média</div>
                                    <div>Bitola Média</div>
                                    <div>Operador da classificação</div>
                                    <div></div>
                                </div>
                                
                                {/* Linha 3 - Inputs */}
                                <div className="grid grid-cols-[120px_120px_120px_120px_120px_120px_220px_140px] gap-8 mb-3">
                                    <Input
                                        type="number"
                                        value={form.altura_1_cm}
                                        onChange={(e) => setForm({...form, altura_1_cm: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        type="number"
                                        value={form.altura_2_cm}
                                        onChange={(e) => setForm({...form, altura_2_cm: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        type="number"
                                        value={form.altura_3_cm}
                                        onChange={(e) => setForm({...form, altura_3_cm: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        type="number"
                                        value={form.altura_4_cm}
                                        onChange={(e) => setForm({...form, altura_4_cm: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        type="number"
                                        value={form.altura_media}
                                        disabled
                                        className="h-8 text-sm bg-gray-100"
                                    />
                                    <Input
                                        type="number"
                                        value={form.bitola_media}
                                        onChange={(e) => setForm({...form, bitola_media: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        value={form.operador_classificacao}
                                        onChange={(e) => setForm({...form, operador_classificacao: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <button 
                                        onClick={() => {
                                            setOperadorTemp(form.operador_classificacao);
                                            setShowOperadorDialog(true);
                                        }}
                                        className="h-8 text-xs bg-gray-200 rounded flex items-center justify-center hover:bg-gray-300"
                                    >
                                        Selecionar ...
                                    </button>
                                </div>

                                {/* Botões */}
                                <div className="flex gap-2 mt-2">
                                    <Button 
                                        onClick={handleSubmit}
                                        disabled={adicionarMutation.isPending}
                                        className="bg-green-600 hover:bg-green-700 h-8 text-sm"
                                    >
                                        {adicionarMutation.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : null}
                                        ✅ Adicionar
                                    </Button>
                                    <Button 
                                        variant="destructive"
                                        onClick={limparForm}
                                        className="h-8 text-sm"
                                    >
                                        ❌ Remover
                                    </Button>
                                    <Button variant="outline" className="h-8 text-sm">
                                        🔒
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Tabela de Materiais */}
                        <div className="mt-6">
                            <h3 className="text-sm font-semibold mb-2">Material</h3>
                            <div className="overflow-x-auto border border-gray-300">
                                <table className="w-full text-xs">
                                    <thead className="bg-blue-600 text-white">
                                        <tr>
                                            <th className="px-2 py-1 text-left border-r border-blue-500">Material</th>
                                            <th className="px-2 py-1 text-left border-r border-blue-500">Qualidade</th>
                                            <th className="px-2 py-1 text-left border-r border-blue-500">Acabamento</th>
                                            <th className="px-2 py-1 text-right border-r border-blue-500">Chapas</th>
                                            <th className="px-2 py-1 text-right border-r border-blue-500">M3</th>
                                            <th className="px-2 py-1 text-right border-r border-blue-500">Peso</th>
                                            <th className="px-2 py-1 text-left border-r border-blue-500">Registro</th>
                                            <th className="px-2 py-1 text-left border-r border-blue-500">Código</th>
                                            <th className="px-2 py-1 text-left border-r border-blue-500">Barras</th>
                                            <th className="px-2 py-1 text-center">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {materiais.map((material, idx) => (
                                            <tr key={material.id} className={idx % 2 === 0 ? 'bg-blue-100' : 'bg-white'}>
                                                <td className="px-2 py-1 border-r border-gray-300">{material.material}</td>
                                                <td className="px-2 py-1 border-r border-gray-300">{material.qualidade}</td>
                                                <td className="px-2 py-1 border-r border-gray-300">{material.acabamento || 'C+/C'}</td>
                                                <td className="px-2 py-1 text-right border-r border-gray-300">{material.chapas}</td>
                                                <td className="px-2 py-1 text-right border-r border-gray-300">{material.m3_pacote?.toFixed(3) || '-'}</td>
                                                <td className="px-2 py-1 text-right border-r border-gray-300">{material.peso_kg?.toLocaleString('pt-BR', {minimumFractionDigits: 3}) || '-'}</td>
                                                <td className="px-2 py-1 border-r border-gray-300">
                                                    {new Date(material.created_date).toLocaleString('pt-BR', {
                                                        day: '2-digit',
                                                        month: '2-digit',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </td>
                                                <td className="px-2 py-1 border-r border-gray-300">{material.codigo}</td>
                                                <td className="px-2 py-1 border-r border-gray-300">{material.codigo_barras}</td>
                                                <td className="px-2 py-1 text-center">
                                                    <div className="flex gap-1 justify-center">
                                                        <button
                                                            onClick={() => handleImprimirEtiqueta(material)}
                                                            className="text-blue-600 hover:text-blue-800"
                                                        >
                                                            🖨️
                                                        </button>
                                                        <button
                                                            onClick={() => removerMutation.mutate(material.id)}
                                                            disabled={removerMutation.isPending}
                                                            className="text-red-600 hover:text-red-800"
                                                        >
                                                            🗑️
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* Dialog Certificados */}
                    <Dialog open={showCertificadosDialog} onOpenChange={setShowCertificadosDialog}>
                        <DialogContent className="max-w-md">
                            <DialogHeader>
                                <DialogTitle className="text-center">Certificação</DialogTitle>
                            </DialogHeader>
                            <div className="py-4">
                                <div className="flex gap-4 mb-4">
                                    <Button 
                                        onClick={handleConfirmarCertificados}
                                        className="bg-green-600 hover:bg-green-700 h-10"
                                    >
                                        ✅ Confirmar
                                    </Button>
                                    <Button 
                                        onClick={() => setShowCertificadosDialog(false)}
                                        variant="destructive"
                                        className="h-10"
                                    >
                                        ❌ Cancelar
                                    </Button>
                                </div>
                                <div className="space-y-2">
                                    {['FSC', 'UKCA', 'IRAM', 'CE4', 'CE2+', 'PS1', 'CARB'].map(cert => (
                                        <button
                                            key={cert}
                                            onClick={() => toggleCertificado(cert)}
                                            className={`w-full text-left px-4 py-3 border text-lg ${
                                                certificadosTemp.includes(cert) 
                                                    ? 'bg-blue-600 text-white border-blue-700' 
                                                    : 'bg-gray-100 text-black border-gray-300 hover:bg-gray-200'
                                            }`}
                                        >
                                            {cert}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>

                    {/* Dialog Selecionar Operador */}
                    <Dialog open={showOperadorDialog} onOpenChange={setShowOperadorDialog}>
                        <DialogContent className="max-w-md">
                            <DialogHeader>
                                <DialogTitle>Selecione o operador da classificação</DialogTitle>
                            </DialogHeader>
                            <div className="py-4">
                                <div className="flex gap-4 mb-4">
                                    <Button 
                                        onClick={handleConfirmarOperador}
                                        className="bg-green-600 hover:bg-green-700 h-10"
                                    >
                                        ✅ Confirmar
                                    </Button>
                                    <Button 
                                        onClick={() => setShowOperadorDialog(false)}
                                        variant="destructive"
                                        className="h-10"
                                    >
                                        ❌ Cancelar
                                    </Button>
                                </div>
                                <div>
                                    <p className="text-sm mb-2 text-gray-600">Linha de classificação</p>
                                    <div className="space-y-1">
                                        {['Linha 1', 'Linha 2', 'Linha 3', 'Linha 4'].map(linha => (
                                            <button
                                                key={linha}
                                                onClick={() => setOperadorTemp(linha)}
                                                className={`w-full text-left px-4 py-3 border text-lg ${
                                                    operadorTemp === linha 
                                                        ? 'bg-blue-600 text-white border-blue-700' 
                                                        : 'bg-white text-black border-gray-300 hover:bg-gray-100'
                                                }`}
                                            >
                                                {linha}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>

                    {/* Dialog Consulta Produtos */}
                    <Dialog open={showMateriaisDialog} onOpenChange={setShowMateriaisDialog}>
                        <DialogContent className="max-w-5xl max-h-[80vh]">
                            <DialogHeader>
                                <DialogTitle>Consulta Produtos (Comercial/Estoque)</DialogTitle>
                            </DialogHeader>
                            <div className="py-4">
                                <Input
                                    value={buscaMaterial}
                                    onChange={(e) => setBuscaMaterial(e.target.value)}
                                    placeholder="Buscar por código ou descrição..."
                                    className="mb-4"
                                />
                                <div className="border border-gray-300 rounded overflow-hidden">
                                    <div className="overflow-y-auto max-h-[500px]">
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
                                                    <tr 
                                                        key={mat.id} 
                                                        onClick={() => selecionarMaterial(mat)}
                                                        className={`cursor-pointer hover:bg-blue-200 ${idx % 2 === 0 ? 'bg-blue-100' : 'bg-white'}`}
                                                    >
                                                        <td className="px-3 py-2 border-r border-gray-300">{mat.codigo}</td>
                                                        <td className="px-3 py-2 border-r border-gray-300">{mat.produto}</td>
                                                        <td className="px-3 py-2 border-r border-gray-300">{mat.unidade || 'M3'}</td>
                                                        <td className="px-3 py-2">{mat.secao || 'RESINADO'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </PullToRefresh>
        {/* Componente de Etiqueta para Impressão */}
        {materialParaImprimir && (
            <EtiquetaImpressao 
                material={materialParaImprimir}
                onPrintComplete={() => setMaterialParaImprimir(null)}
            />
        )}
        </VerificarAcesso>
        );
        }