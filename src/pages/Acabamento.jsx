import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2 } from "lucide-react";
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toast } from "sonner";
import EtiquetaImpressao from "@/components/acabamento/EtiquetaImpressao";
import PainelSemanal from "@/components/acabamento/PainelSemanal";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const FORM_VAZIO = {
    material: '', comprimento: '', largura: '', bitola_mm: '',
    turno: 'TURNO A', po: '', lote: '', mercado: '', observacao: '',
    chapas: '', peso_kg: '', m3_pacote: '', kg_m3: '',
    qualidade: '1 qualidade', variacao: '', certificados: [],
    altura_1_cm: '', altura_2_cm: '', altura_3_cm: '', altura_4_cm: '',
    bitola_media: '', operador_classificacao: '', acabamento: 'C+/C', secao: 'RESINADO'
};

export default function Acabamento() {
    const [form, setForm] = useState({ ...FORM_VAZIO });
    const [lista, setLista] = useState([]);
    const [salvando, setSalvando] = useState(false);
    const [removendo, setRemovendo] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [showCerts, setShowCerts] = useState(false);
    const [showOperador, setShowOperador] = useState(false);
    const [showBusca, setShowBusca] = useState(false);
    const [certsTemp, setCertsTemp] = useState([]);
    const [operadorTemp, setOperadorTemp] = useState('');
    const [busca, setBusca] = useState('');
    const [materiaisCadastrados, setMateriaisCadastrados] = useState([]);
    const [qtdEtiquetas, setQtdEtiquetas] = useState(1);
    const [materialParaImprimir, setMaterialParaImprimir] = useState(null);
    const [pedidoSelecionado, setPedidoSelecionado] = useState(null);
    const [semanaSelecionada, setSemanaSelecionada] = useState(null);

    const navigate = useNavigate();

    const calcularM3 = (comprimento, largura, bitola_mm, chapas) => {
        const c = parseFloat(comprimento) / 1000; // mm → m
        const l = parseFloat(largura) / 1000;     // mm → m
        const b = parseFloat(bitola_mm) / 1000;   // mm → m
        const q = parseInt(chapas);
        if (c > 0 && l > 0 && b > 0 && q > 0) {
            return (c * l * b * q).toFixed(4);
        }
        return '';
    };

    const detectarMercado = (descricao) => {
        if (!descricao) return '';
        return descricao.toUpperCase().includes('EXPORTAÇÃO') || descricao.toUpperCase().includes('EXPORTACAO')
            ? 'Exportação'
            : 'Interno';
    };

    const set = (field, value) => {
        setForm(prev => {
            const next = { ...prev, [field]: value };
            // Recalcular M3 quando qualquer campo relevante muda
            if (['comprimento', 'largura', 'bitola_mm', 'chapas'].includes(field)) {
                const m3 = calcularM3(
                    field === 'comprimento' ? value : prev.comprimento,
                    field === 'largura' ? value : prev.largura,
                    field === 'bitola_mm' ? value : prev.bitola_mm,
                    field === 'chapas' ? value : prev.chapas
                );
                if (m3) next.m3_pacote = m3;
            }
            // Detectar mercado quando descrição do material muda
            if (field === 'material') {
                next.mercado = detectarMercado(value);
            }
            // Calcular Kg/M3 quando Peso ou M3 muda
            if (field === 'peso_kg' || field === 'm3_pacote') {
                const peso = parseFloat(field === 'peso_kg' ? value : prev.peso_kg);
                const m3 = parseFloat(field === 'm3_pacote' ? value : prev.m3_pacote);
                if (peso > 0 && m3 > 0) {
                    next.kg_m3 = (peso / m3).toFixed(2);
                }
            }
            return next;
        });
    };

    // Carregar lista ao montar
    React.useEffect(() => {
        carregarLista();
        base44.entities.MaterialCadastro.list('codigo').then(setMateriaisCadastrados).catch(() => {});
    }, []);

    // Atalhos de teclado
    React.useEffect(() => {
        const handleKeyDown = (e) => {
            // F4 - Localizar Produto
            if (e.key === 'F4') {
                e.preventDefault();
                setShowBusca(true);
            }
            // F8 - Cancelar/Limpar formulário
            if (e.key === 'F8') {
                e.preventDefault();
                setForm({ ...FORM_VAZIO });
            }
            // ESC - Fechar dialogs ou sair
            if (e.key === 'Escape') {
                if (showBusca) { setShowBusca(false); return; }
                if (showCerts) { setShowCerts(false); return; }
                if (showOperador) { setShowOperador(false); return; }
                navigate(createPageUrl('Produtividade'));
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [showBusca, showCerts, showOperador, navigate]);

    const carregarLista = async () => {
        setCarregando(true);
        try {
            const dados = await base44.entities.MaterialEstoque.list('-created_date');
            setLista(dados);
        } catch (e) {
            toast.error('Erro ao carregar lista: ' + e.message);
        }
        setCarregando(false);
    };

    const handleSelecionarPedido = async (pedido, semana) => {
        if (pedidoSelecionado?.id === pedido.id) {
            // Deselecionar
            setPedidoSelecionado(null);
            setSemanaSelecionada(null);
            return;
        }
        setPedidoSelecionado(pedido);
        setSemanaSelecionada(semana);
        // Preencher campos da OP/Pedido e observação
        setForm(prev => ({
            ...prev,
            po: pedido.pedido || prev.po,
            observacao: pedido.observacoes || prev.observacao,
        }));
        toast.success(`Pedido ${pedido.pedido} selecionado`);
    };

    const handleAdicionar = async () => {
        if (!form.material.trim()) { toast.error('Informe a descrição do material'); return; }
        if (!form.chapas || Number(form.chapas) <= 0) { toast.error('Informe a quantidade de chapas'); return; }

        setSalvando(true);
        try {
            const alturas = [form.altura_1_cm, form.altura_2_cm, form.altura_3_cm, form.altura_4_cm]
                .map(v => parseFloat(v)).filter(v => v > 0);
            const alturaMedia = alturas.length > 0 ? alturas.reduce((a, b) => a + b, 0) / alturas.length : undefined;

            const registro = {
                material: form.material.trim(),
                chapas: Number(form.chapas),
                turno: form.turno,
                qualidade: form.qualidade,
                acabamento: form.acabamento || 'C+/C',
                secao: form.secao || 'RESINADO',
                codigo_barras: `20009${Math.floor(Math.random() * 9999999).toString().padStart(7, '0')}`,
                codigo: String(Math.floor(90000 + Math.random() * 9999)),
            };

            if (form.comprimento) registro.comprimento = Number(form.comprimento);
            if (form.largura) registro.largura = Number(form.largura);
            if (form.bitola_mm) registro.bitola_mm = Number(form.bitola_mm);
            if (form.po) registro.po = form.po;
            if (form.lote) registro.lote = form.lote;
            if (form.mercado) registro.mercado = form.mercado;
            if (form.observacao) registro.observacao = form.observacao;
            if (form.peso_kg) registro.peso_kg = Number(form.peso_kg);
            if (form.m3_pacote) registro.m3_pacote = Number(form.m3_pacote);
            if (form.kg_m3) registro.kg_m3 = Number(form.kg_m3);
            if (form.variacao) registro.variacao = form.variacao;
            if (form.certificados.length) registro.certificados = form.certificados;
            if (form.altura_1_cm) registro.altura_1_cm = Number(form.altura_1_cm);
            if (form.altura_2_cm) registro.altura_2_cm = Number(form.altura_2_cm);
            if (form.altura_3_cm) registro.altura_3_cm = Number(form.altura_3_cm);
            if (form.altura_4_cm) registro.altura_4_cm = Number(form.altura_4_cm);
            if (alturaMedia) registro.altura_media = alturaMedia;
            if (form.bitola_media) registro.bitola_media = Number(form.bitola_media);
            if (form.operador_classificacao) registro.operador_classificacao = form.operador_classificacao;

            const criado = await base44.entities.MaterialEstoque.create(registro);
            setLista(prev => [criado, ...prev]);
            setForm({ ...FORM_VAZIO });
            toast.success('Material adicionado!');

            // Incrementar pacotes feitos no pedido selecionado
            if (pedidoSelecionado && semanaSelecionada) {
                try {
                    const pedidosAtualizados = (semanaSelecionada.pedidos || []).map(p => {
                        if (p.id !== pedidoSelecionado.id) return p;
                        const novosFeitos = (p.pacotes_feitos || 0) + 1;
                        const totalCx = p.n_cx || 0;
                        const concluido = totalCx > 0 && novosFeitos >= totalCx;
                        return { ...p, pacotes_feitos: novosFeitos, concluido };
                    });
                    const atualizada = await base44.entities['SemanaProdução'].update(semanaSelecionada.id, { pedidos: pedidosAtualizados });
                    setSemanaSelecionada(atualizada);
                    const pedidoAtualizado = atualizada.pedidos.find(p => p.id === pedidoSelecionado.id);
                    if (pedidoAtualizado) {
                        setPedidoSelecionado(pedidoAtualizado);
                        if (pedidoAtualizado.concluido) {
                            toast.success('✅ Pedido concluído! Pronto para exportação.');
                        } else if (pedidoAtualizado.cx_por_container > 0) {
                            const feitos = pedidoAtualizado.pacotes_feitos || 0;
                            const cxCont = pedidoAtualizado.cx_por_container;
                            const conts = Math.floor(feitos / cxCont);
                            if (feitos % cxCont === 0 && conts > 0) {
                                toast.success(`📦 Container ${conts} completo!`);
                            }
                        }
                    }
                } catch (e) {
                    console.error('Erro ao atualizar pedido:', e);
                }
            }
        } catch (e) {
            console.error(e);
            toast.error('Erro ao salvar: ' + e.message);
        }
        setSalvando(false);
    };

    const handleRemover = async (id) => {
        setRemovendo(id);
        try {
            await base44.entities.MaterialEstoque.delete(id);
            setLista(prev => prev.filter(m => m.id !== id));
            toast.success('Removido!');
        } catch (e) {
            toast.error('Erro ao remover: ' + e.message);
        }
        setRemovendo(null);
    };

    const selecionarMaterial = (mat) => {
        const comprimento = mat.comprimento_m ? String(mat.comprimento_m * 1000) : '';
        const largura = mat.largura_m ? String(mat.largura_m * 1000) : '';
        const bitola_mm = mat.bitola_mm ? String(mat.bitola_mm) : '';
        const chapas = mat.chapas ? String(mat.chapas) : '';
        // Calcular M3 automaticamente: comp(m) x larg(m) x bitola(m) x chapas
        const m3Auto = calcularM3(comprimento, largura, bitola_mm, chapas);
        // Detectar mercado pela descrição do produto
        const mercadoAuto = detectarMercado(mat.produto);

        setForm(prev => ({
            ...prev,
            material: mat.produto,
            comprimento,
            largura,
            bitola_mm,
            secao: mat.secao || 'RESINADO',
            chapas,
            m3_pacote: mat.m3_pacote ? String(mat.m3_pacote) : (m3Auto || ''),
            kg_m3: mat.kg_m3 ? String(mat.kg_m3) : '',
            peso_kg: mat.peso_kg ? String(mat.peso_kg) : '',
            qualidade: mat.qualidade || prev.qualidade,
            acabamento: mat.acabamento || prev.acabamento,
            mercado: mat.mercado || mercadoAuto,
            certificados: mat.certificados?.length ? mat.certificados : prev.certificados,
            variacao: mat.variacao || '',
            altura_1_cm: mat.altura_1_cm ? String(mat.altura_1_cm) : '',
            altura_2_cm: mat.altura_2_cm ? String(mat.altura_2_cm) : '',
            altura_3_cm: mat.altura_3_cm ? String(mat.altura_3_cm) : '',
            altura_4_cm: mat.altura_4_cm ? String(mat.altura_4_cm) : '',
            bitola_media: mat.bitola_media ? String(mat.bitola_media) : '',
            observacao: mat.observacao || '',
            po: mat.po || '',
            lote: mat.lote || '',
        }));
        setShowBusca(false);
        setBusca('');
    };

    const matsFiltrados = materiaisCadastrados.filter(m =>
        String(m.codigo).includes(busca) || m.produto.toLowerCase().includes(busca.toLowerCase())
    );

    const totalChapas = lista.reduce((acc, m) => acc + (Number(m.chapas) || 0), 0);
    const totalM3 = lista.reduce((acc, m) => acc + (Number(m.m3_pacote) || 0), 0);

    return (
        <div className="min-h-screen bg-gray-200 flex flex-col text-sm select-none">

            {/* Título */}
            <div className="bg-gray-800 text-white flex items-center justify-between px-3 py-1 text-xs">
                <span className="font-bold">LINTRAX</span>
                <div className="flex items-center gap-3">
                    <span className="text-red-400 font-bold text-base">FINALIZAÇÃO - ETIQUETAS</span>
                    {pedidoSelecionado && (
                        <span className="bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded font-bold text-xs animate-pulse">
                            📦 OP: {pedidoSelecionado.pedido} | {pedidoSelecionado.cliente}
                        </span>
                    )}
                </div>
                <span></span>
            </div>

            {/* Layout principal: painel semanal + conteúdo */}
            <div className="flex flex-1 overflow-hidden">
            <PainelSemanal
                onSelecionarPedido={handleSelecionarPedido}
                pedidoSelecionadoId={pedidoSelecionado?.id}
            />
            <div className="flex-1 flex flex-col overflow-hidden">

            {/* Material selecionado */}
            <div className="bg-white border-b-2 border-gray-400 px-3 py-1 text-lg font-bold text-gray-800 flex gap-6 items-center min-h-[36px]">
                <span>{form.material || '...'}</span>
                {form.chapas && <span className="text-gray-500">{form.chapas} UN</span>}
                {pedidoSelecionado && (
                    <span className="ml-auto text-sm font-normal text-yellow-700 bg-yellow-100 px-2 py-0.5 rounded border border-yellow-300">
                        Cliente: <b>{pedidoSelecionado.cliente}</b>
                    </span>
                )}
            </div>

            {/* Formulário */}
            <div className="bg-white border-b border-gray-400 flex">

                {/* Esquerda */}
                <div className="w-72 border-r border-gray-300 p-2 flex-shrink-0">
                    <div className="bg-blue-600 text-white text-center text-xs py-1 mb-2 font-semibold rounded">
                        Código / F4 Localizar
                    </div>
                    <div className="flex gap-1 mb-2">
                        <Input
                            value={form.material}
                            onChange={(e) => set('material', e.target.value)}
                            className="h-8 text-xs flex-1 border-blue-400 border-2"
                            placeholder="Descrição do material..."
                        />
                        <button type="button" onClick={() => setShowBusca(true)}
                            className="h-8 px-2 bg-gray-200 rounded hover:bg-gray-300 text-sm flex-shrink-0">🔍</button>
                    </div>
                    <div className="flex gap-1">
                        <Select value={form.secao} onValueChange={(v) => set('secao', v)}>
                            <SelectTrigger className="h-7 text-xs flex-1"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="RESINADO">RESINADO</SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={form.turno} onValueChange={(v) => set('turno', v)}>
                            <SelectTrigger className="h-7 text-xs w-28"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="TURNO A">TURNO A</SelectItem>
                                <SelectItem value="TURNO B">TURNO B</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Direita */}
                <div className="flex-1 p-2 overflow-x-auto">

                    {/* Linha 1 */}
                    <div className="flex flex-wrap gap-2 mb-2">
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">Comp / Larg (mm)</div>
                            <div className="flex gap-1">
                                <Input type="number" value={form.comprimento} onChange={e => set('comprimento', e.target.value)} className="h-7 text-xs w-20" placeholder="C" />
                                <Input type="number" value={form.largura} onChange={e => set('largura', e.target.value)} className="h-7 text-xs w-20" placeholder="L" />
                            </div>
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">Bitola mm</div>
                            <Input type="number" value={form.bitola_mm} onChange={e => set('bitola_mm', e.target.value)} className="h-7 text-xs w-20" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">P.O.</div>
                            <Input value={form.po} onChange={e => set('po', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">Lote</div>
                            <Input value={form.lote} onChange={e => set('lote', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">Mercado</div>
                            <Select value={form.mercado} onValueChange={v => set('mercado', v)}>
                                <SelectTrigger className="h-7 text-xs w-32"><SelectValue placeholder="--" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Interno">Interno</SelectItem>
                                    <SelectItem value="Exportação">Exportação</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex-1 min-w-[140px]">
                            <div className="text-xs text-gray-500 font-semibold mb-1">Observação</div>
                            <Input value={form.observacao} onChange={e => set('observacao', e.target.value)} className="h-7 text-xs" />
                        </div>
                    </div>

                    {/* Linha 2 */}
                    <div className="flex flex-wrap gap-2 mb-2">
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">Chapas *</div>
                            <Input type="number" value={form.chapas} onChange={e => set('chapas', e.target.value)} className="h-7 text-xs w-20 border-orange-400 border-2" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">Peso (Kg)</div>
                            <Input type="number" value={form.peso_kg} onChange={e => set('peso_kg', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">M3 Pacote</div>
                            <Input type="number" value={form.m3_pacote} onChange={e => set('m3_pacote', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">Kg/M3</div>
                            <Input type="number" value={form.kg_m3} onChange={e => set('kg_m3', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">Qualidade</div>
                            <Select value={form.qualidade} onValueChange={v => set('qualidade', v)}>
                                <SelectTrigger className="h-7 text-xs w-44"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1 qualidade">1 qualidade</SelectItem>
                                    <SelectItem value="2 Qual - FALLDOWN">2 Qual - FALLDOWN</SelectItem>
                                    <SelectItem value="3 Qual - SHOP GRADE">3 Qual - SHOP GRADE</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 font-semibold mb-1">Variação</div>
                            <Input value={form.variacao} onChange={e => set('variacao', e.target.value)} className="h-7 text-xs w-24" />
                        </div>
                        <div className="flex items-end">
                            <button type="button" onClick={() => { setCertsTemp([...form.certificados]); setShowCerts(true); }}
                                className="h-7 px-2 text-xs bg-gray-200 rounded hover:bg-gray-300 whitespace-nowrap">
                                📜 CERT ({form.certificados.length})
                            </button>
                        </div>
                    </div>

                    {/* Linha 3 */}
                    <div className="flex flex-wrap gap-2">
                        {[['Altura 1', 'altura_1_cm'], ['Altura 2', 'altura_2_cm'], ['Altura 3', 'altura_3_cm'], ['Altura 4', 'altura_4_cm'], ['Bitola Média', 'bitola_media']].map(([label, field]) => (
                            <div key={field}>
                                <div className="text-xs text-gray-500 font-semibold mb-1">{label}</div>
                                <Input type="number" value={form[field]} onChange={e => set(field, e.target.value)} className="h-7 text-xs w-20" />
                            </div>
                        ))}
                        <div className="flex-1 min-w-[160px]">
                            <div className="text-xs text-gray-500 font-semibold mb-1">Operador</div>
                            <div className="flex gap-1">
                                <Input value={form.operador_classificacao} onChange={e => set('operador_classificacao', e.target.value)} className="h-7 text-xs flex-1" />
                                <button type="button" onClick={() => { setOperadorTemp(form.operador_classificacao); setShowOperador(true); }}
                                    className="h-7 px-2 text-xs bg-gray-200 rounded hover:bg-gray-300 whitespace-nowrap">Sel...</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Ações */}
            <div className="bg-gray-100 border-b border-gray-400 px-3 py-1 flex gap-2 items-center">
                <button type="button" onClick={handleAdicionar} disabled={salvando}
                    className="px-4 py-1.5 bg-green-600 text-white text-xs font-bold rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-1">
                    {salvando ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                    ✅ Adicionar
                </button>
                <button type="button" onClick={() => setForm({ ...FORM_VAZIO })}
                    className="px-4 py-1.5 bg-red-600 text-white text-xs rounded hover:bg-red-700">
                    ❌ Limpar
                </button>
                <div className="ml-4 flex items-center gap-2">
                    <button type="button" onClick={() => {
                        if (!form.material.trim() || !form.chapas) { toast.error('Preencha material e chapas'); return; }
                        setMaterialParaImprimir({ ...form, codigo_barras: `20009${Math.floor(Math.random() * 9999999).toString().padStart(7, '0')}` });
                        setTimeout(() => { for (let i = 0; i < qtdEtiquetas; i++) window.print(); }, 200);
                    }} className="px-3 py-1 bg-gray-700 text-white text-xs rounded hover:bg-gray-800">
                        🏷️ Etiqueta
                    </button>
                    <span className="text-xs font-semibold">QTD:</span>
                    <Input type="number" min="1" value={qtdEtiquetas} onChange={e => setQtdEtiquetas(Math.max(1, parseInt(e.target.value) || 1))} className="w-14 h-6 text-xs" />
                </div>
                <button type="button" onClick={carregarLista} className="ml-auto px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700">
                    🔄 Atualizar
                </button>
                <button type="button" onClick={() => navigate(createPageUrl('FluxoCaixa'))}
                    className="px-4 py-1.5 bg-green-700 text-white text-xs font-bold rounded hover:bg-green-600">
                    💰 Fluxo de Caixa
                </button>
                <button type="button" onClick={() => navigate(createPageUrl('ContasReceber'))}
                    className="px-4 py-1.5 bg-blue-700 text-white text-xs font-bold rounded hover:bg-blue-600">
                    📋 Rel. p/ Cliente
                </button>
            </div>

            {/* Tabela */}
            <div className="flex-1 overflow-auto bg-white">
                {carregando ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                    </div>
                ) : (
                    <table className="w-full text-xs border-collapse" style={{ minWidth: '1300px' }}>
                        <thead className="bg-blue-600 text-white sticky top-0 z-10">
                            <tr>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">Nº</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">Material</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">Qualidade</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">Acabamento</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-right">Chapas</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-right">M³</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-right">Peso (Kg)</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">Comp x Larg</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-right">Bitola mm</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">Turno</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">P.O.</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">Lote</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">Mercado</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">Observação</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left whitespace-nowrap">Registro</th>
                                <th className="px-2 py-1 border-r border-blue-500 text-left">Código</th>
                                <th className="px-2 py-1 text-center">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {lista.map((m, idx) => (
                                <tr key={m.id} className={idx % 2 === 0 ? 'bg-blue-50 hover:bg-yellow-50' : 'bg-white hover:bg-yellow-50'}>
                                    <td className="px-2 py-1 border-r border-gray-200 text-gray-400">{lista.length - idx}</td>
                                    <td className="px-2 py-1 border-r border-gray-200 font-medium max-w-[250px] truncate">{m.material}</td>
                                    <td className="px-2 py-1 border-r border-gray-200 whitespace-nowrap">{m.qualidade}</td>
                                    <td className="px-2 py-1 border-r border-gray-200">{m.acabamento || 'C+/C'}</td>
                                    <td className="px-2 py-1 border-r border-gray-200 text-right font-semibold">{m.chapas}</td>
                                    <td className="px-2 py-1 border-r border-gray-200 text-right">{m.m3_pacote != null ? Number(m.m3_pacote).toFixed(3) : '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-200 text-right">{m.peso_kg != null ? Number(m.peso_kg).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-200 whitespace-nowrap">{m.comprimento && m.largura ? `${m.comprimento} x ${m.largura}` : (m.comprimento || m.largura || '-')}</td>
                                    <td className="px-2 py-1 border-r border-gray-200 text-right">{m.bitola_mm || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-200 whitespace-nowrap">{m.turno || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-200">{m.po || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-200">{m.lote || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-200">{m.mercado || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-200">{m.observacao || '-'}</td>
                                    <td className="px-2 py-1 border-r border-gray-200 whitespace-nowrap text-gray-500">
                                        {m.created_date ? new Date(m.created_date).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-'}
                                    </td>
                                    <td className="px-2 py-1 border-r border-gray-200">{m.codigo || '-'}</td>
                                    <td className="px-2 py-1 text-center">
                                        <div className="flex gap-1 justify-center">
                                            <button type="button" onClick={() => { setMaterialParaImprimir(m); setTimeout(() => window.print(), 200); }}
                                                className="text-blue-600 hover:text-blue-800 text-sm" title="Imprimir etiqueta">🖨️</button>
                                            <button type="button" onClick={() => handleRemover(m.id)} disabled={removendo === m.id}
                                                className="text-red-600 hover:text-red-800 text-sm disabled:opacity-40" title="Remover">
                                                {removendo === m.id ? <Loader2 className="w-3 h-3 animate-spin" /> : '🗑️'}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {lista.length === 0 && (
                                <tr>
                                    <td colSpan={17} className="px-4 py-10 text-center text-gray-400 text-sm">
                                        Nenhum item cadastrado. Preencha o formulário e clique em ✅ Adicionar.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {/* SUB TOTAL */}
            <div className="bg-gray-800 text-white flex items-center justify-between px-4 py-2 text-sm font-bold">
                <span>SUB TOTAL</span>
                <div className="flex gap-8">
                    <span>Chapas: {totalChapas.toLocaleString('pt-BR')}</span>
                    <span>M³: {totalM3.toFixed(3)}</span>
                </div>
            </div>

            {/* Atalhos */}
            <div className="bg-gray-700 text-white flex flex-wrap gap-x-4 px-3 py-1 text-xs items-center">
                <span><span className="bg-orange-600 px-1 rounded">F4</span> Localizar Produto</span>
                <span><span className="bg-red-600 px-1 rounded">F8</span> Cancelar</span>
                <span><span className="bg-gray-500 px-1 rounded">ESC</span> Sair</span>
            </div>

            {/* Dialog Certificados */}
            <Dialog open={showCerts} onOpenChange={setShowCerts}>
                <DialogContent className="max-w-sm">
                    <DialogHeader><DialogTitle>Certificações</DialogTitle></DialogHeader>
                    <div className="space-y-2 py-2">
                        {['FSC', 'UKCA', 'IRAM', 'CE4', 'CE2+', 'PS1', 'CARB'].map(c => (
                            <button key={c} type="button"
                                onClick={() => setCertsTemp(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])}
                                className={`w-full text-left px-4 py-3 border text-base font-medium rounded ${certsTemp.includes(c) ? 'bg-blue-600 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}>
                                {c}
                            </button>
                        ))}
                    </div>
                    <div className="flex gap-2 pt-2">
                        <Button onClick={() => { set('certificados', certsTemp); setShowCerts(false); }} className="bg-green-600 hover:bg-green-700 flex-1">✅ Confirmar</Button>
                        <Button onClick={() => setShowCerts(false)} variant="destructive" className="flex-1">❌ Cancelar</Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialog Operador */}
            <Dialog open={showOperador} onOpenChange={setShowOperador}>
                <DialogContent className="max-w-sm">
                    <DialogHeader><DialogTitle>Selecione o Operador</DialogTitle></DialogHeader>
                    <div className="space-y-2 py-2">
                        {['Linha 1', 'Linha 2', 'Linha 3', 'Linha 4'].map(l => (
                            <button key={l} type="button" onClick={() => setOperadorTemp(l)}
                                className={`w-full text-left px-4 py-3 border text-base font-medium rounded ${operadorTemp === l ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-100'}`}>
                                {l}
                            </button>
                        ))}
                    </div>
                    <div className="flex gap-2 pt-2">
                        <Button onClick={() => { set('operador_classificacao', operadorTemp); setShowOperador(false); }} className="bg-green-600 hover:bg-green-700 flex-1">✅ Confirmar</Button>
                        <Button onClick={() => setShowOperador(false)} variant="destructive" className="flex-1">❌ Cancelar</Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialog Busca Produto */}
            <Dialog open={showBusca} onOpenChange={setShowBusca}>
                <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
                    <DialogHeader><DialogTitle>Consulta Produtos</DialogTitle></DialogHeader>
                    <Input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar por código ou descrição..." className="mb-3" autoFocus />
                    <div className="flex-1 overflow-y-auto border rounded">
                        <table className="w-full text-sm">
                            <thead className="bg-blue-600 text-white sticky top-0">
                                <tr>
                                    <th className="px-3 py-2 text-left w-20">Código</th>
                                    <th className="px-3 py-2 text-left">Produto</th>
                                    <th className="px-3 py-2 text-left w-16">UN</th>
                                    <th className="px-3 py-2 text-left w-28">Seção</th>
                                </tr>
                            </thead>
                            <tbody>
                                {matsFiltrados.map((mat, i) => (
                                    <tr key={mat.id} onClick={() => selecionarMaterial(mat)}
                                        className={`cursor-pointer hover:bg-blue-100 ${i % 2 === 0 ? 'bg-blue-50' : 'bg-white'}`}>
                                        <td className="px-3 py-2">{mat.codigo}</td>
                                        <td className="px-3 py-2">{mat.produto}</td>
                                        <td className="px-3 py-2">{mat.unidade || 'M3'}</td>
                                        <td className="px-3 py-2">{mat.secao || 'RESINADO'}</td>
                                    </tr>
                                ))}
                                {matsFiltrados.length === 0 && (
                                    <tr><td colSpan={4} className="py-6 text-center text-gray-400">Nenhum produto encontrado</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Etiqueta */}
            {materialParaImprimir && (
                <EtiquetaImpressao material={materialParaImprimir} onPrintComplete={() => setMaterialParaImprimir(null)} />
            )}

            </div>{/* fim coluna direita */}
            </div>{/* fim flex layout principal (PainelSemanal + coluna direita) */}

            {/* Dialog Certificados */}
            <Dialog open={showCerts} onOpenChange={setShowCerts}>
                <DialogContent className="max-w-sm">
                    <DialogHeader><DialogTitle>Certificações</DialogTitle></DialogHeader>
                    <div className="space-y-2 py-2">
                        {['FSC', 'UKCA', 'IRAM', 'CE4', 'CE2+', 'PS1', 'CARB'].map(c => (
                            <button key={c} type="button"
                                onClick={() => setCertsTemp(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])}
                                className={`w-full text-left px-4 py-3 border text-base font-medium rounded ${certsTemp.includes(c) ? 'bg-blue-600 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}>
                                {c}
                            </button>
                        ))}
                    </div>
                    <div className="flex gap-2 pt-2">
                        <Button onClick={() => { set('certificados', certsTemp); setShowCerts(false); }} className="bg-green-600 hover:bg-green-700 flex-1">✅ Confirmar</Button>
                        <Button onClick={() => setShowCerts(false)} variant="destructive" className="flex-1">❌ Cancelar</Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialog Operador */}
            <Dialog open={showOperador} onOpenChange={setShowOperador}>
                <DialogContent className="max-w-sm">
                    <DialogHeader><DialogTitle>Selecione o Operador</DialogTitle></DialogHeader>
                    <div className="space-y-2 py-2">
                        {['Linha 1', 'Linha 2', 'Linha 3', 'Linha 4'].map(l => (
                            <button key={l} type="button" onClick={() => setOperadorTemp(l)}
                                className={`w-full text-left px-4 py-3 border text-base font-medium rounded ${operadorTemp === l ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-100'}`}>
                                {l}
                            </button>
                        ))}
                    </div>
                    <div className="flex gap-2 pt-2">
                        <Button onClick={() => { set('operador_classificacao', operadorTemp); setShowOperador(false); }} className="bg-green-600 hover:bg-green-700 flex-1">✅ Confirmar</Button>
                        <Button onClick={() => setShowOperador(false)} variant="destructive" className="flex-1">❌ Cancelar</Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialog Busca Produto */}
            <Dialog open={showBusca} onOpenChange={setShowBusca}>
                <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
                    <DialogHeader><DialogTitle>Consulta Produtos</DialogTitle></DialogHeader>
                    <Input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar por código ou descrição..." className="mb-3" autoFocus />
                    <div className="flex-1 overflow-y-auto border rounded">
                        <table className="w-full text-sm">
                            <thead className="bg-blue-600 text-white sticky top-0">
                                <tr>
                                    <th className="px-3 py-2 text-left w-20">Código</th>
                                    <th className="processo px-3 py-2 text-left">Produto</th>
                                    <th className="px-3 py-2 text-left w-16">UN</th>
                                    <th className="px-3 py-2 text-left w-28">Seção</th>
                                </tr>
                            </thead>
                            <tbody>
                                {matsFiltrados.map((mat, i) => (
                                    <tr key={mat.id} onClick={() => selecionarMaterial(mat)}
                                        className={`cursor-pointer hover:bg-blue-100 ${i % 2 === 0 ? 'bg-blue-50' : 'bg-white'}`}>
                                        <td className="px-3 py-2">{mat.codigo}</td>
                                        <td className="px-3 py-2">{mat.produto}</td>
                                        <td className="px-3 py-2">{mat.unidade || 'M3'}</td>
                                        <td className="px-3 py-2">{mat.secao || 'RESINADO'}</td>
                                    </tr>
                                ))}
                                {matsFiltrados.length === 0 && (
                                    <tr><td colSpan={4} className="py-6 text-center text-gray-400">Nenhum produto encontrado</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}