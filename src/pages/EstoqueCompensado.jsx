import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, X, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toast } from 'sonner';

const FORM_VAZIO = { material: '', chapas: '', m3_pacote: '', peso_kg: '', po: '', lote: '', qualidade: '1 qualidade', turno: 'TURNO A', observacao: '' };
const FORM_CADASTRO_VAZIO = { codigo: '', produto: '', unidade: 'CH', secao: 'COMPENSADO', comprimento_m: '', largura_m: '', bitola_mm: '' };

export default function EstoqueCompensado() {
    const navigate = useNavigate();
    const [carregando, setCarregando] = useState(true);
    const [entradas, setEntradas] = useState([]);
    const [saidas, setSaidas] = useState([]);
    const [cadastros, setCadastros] = useState([]);
    const [busca, setBusca] = useState('');
    const [materialSelecionado, setMaterialSelecionado] = useState(null);
    const [entradaSelecionada, setEntradaSelecionada] = useState(null); // registro individual
    const [isAdmin, setIsAdmin] = useState(false);
    const [salvando, setSalvando] = useState(false);

    // Modals
    const [modalCadastrar, setModalCadastrar] = useState(false);
    const [modalAlterar, setModalAlterar] = useState(false);   // alterar produto cadastrado
    const [modalDuplicar, setModalDuplicar] = useState(false);
    const [modalExcluirProd, setModalExcluirProd] = useState(false);
    const [modalEntrada, setModalEntrada] = useState(false);
    const [modalSaida, setModalSaida] = useState(false);
    const [modalAlterarReg, setModalAlterarReg] = useState(false);
    const [modalExcluirReg, setModalExcluirReg] = useState(false);
    const [modalGrade, setModalGrade] = useState(false);

    const [formCadastro, setFormCadastro] = useState({ ...FORM_CADASTRO_VAZIO });
    const [formEstoque, setFormEstoque] = useState({ ...FORM_VAZIO });
    const [buscaGrade, setBuscaGrade] = useState('');

    useEffect(() => {
        const u = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
        setIsAdmin(u.tipo === 'admin');
        carregar();
    }, []);

    const carregar = async () => {
        setCarregando(true);
        const [ents, sais, cads] = await Promise.all([
            base44.entities.MaterialEstoque.list('-created_date'),
            base44.entities.SaidaEstoque.list('-created_date'),
            base44.entities.MaterialCadastro.list('codigo'),
        ]);
        setEntradas(ents);
        setSaidas(sais);
        setCadastros(cads);
        setCarregando(false);
    };

    // Agrupa entradas por material
    const estoqueMap = {};
    entradas.forEach(m => {
        const key = m.material;
        if (!estoqueMap[key]) estoqueMap[key] = { material: key, chapas: 0, m3: 0, kg: 0, pacotes: 0, qualidades: {}, po: m.po, lote: m.lote };
        estoqueMap[key].chapas += Number(m.chapas) || 0;
        estoqueMap[key].m3 += Number(m.m3_pacote) || 0;
        estoqueMap[key].kg += Number(m.peso_kg) || 0;
        estoqueMap[key].pacotes += 1;
        const q = m.qualidade || '1 qualidade';
        estoqueMap[key].qualidades[q] = (estoqueMap[key].qualidades[q] || 0) + (Number(m.chapas) || 0);
    });

    const saidasMap = {};
    saidas.forEach(s => {
        const key = s.material;
        if (!saidasMap[key]) saidasMap[key] = { chapas: 0, m3: 0 };
        saidasMap[key].chapas += Number(s.chapas) || 0;
        saidasMap[key].m3 += Number(s.m3_pacote) || 0;
    });

    const todosMateriais = [...new Set([...Object.keys(estoqueMap), ...Object.keys(saidasMap)])].sort();
    const filtrados = todosMateriais.filter(m => m.toLowerCase().includes(busca.toLowerCase()));

    const movimentacoes = materialSelecionado ? [
        ...entradas.filter(e => e.material === materialSelecionado).map(e => ({ ...e, _tipo: 'ENTRADA', obs: 'Entrada via Finalização' })),
        ...saidas.filter(s => s.material === materialSelecionado).map(s => ({ ...s, _tipo: 'SAÍDA', obs: 'Saída via scanner' })),
    ].sort((a, b) => new Date(b.created_date) - new Date(a.created_date)) : [];

    const estoqSel = materialSelecionado ? (estoqueMap[materialSelecionado] || { chapas: 0, m3: 0, kg: 0 }) : null;
    const saidaSel = materialSelecionado ? (saidasMap[materialSelecionado] || { chapas: 0, m3: 0 }) : null;

    const totalChapas = Object.values(estoqueMap).reduce((a, v) => a + v.chapas, 0);
    const totalM3 = Object.values(estoqueMap).reduce((a, v) => a + v.m3, 0);
    const totalKg = Object.values(estoqueMap).reduce((a, v) => a + v.kg, 0);

    const fmtData = (d) => d ? new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-';

    const adminOnly = (fn) => {
        if (!isAdmin) { toast.error('Acesso restrito a administradores.'); return; }
        fn();
    };

    // --- CADASTRAR PRODUTO ---
    const handleCadastrar = async () => {
        if (!formCadastro.produto.trim()) { toast.error('Informe o produto'); return; }
        setSalvando(true);
        await base44.entities.MaterialCadastro.create({ ...formCadastro, codigo: Number(formCadastro.codigo) || undefined });
        await carregar();
        setModalCadastrar(false);
        setFormCadastro({ ...FORM_CADASTRO_VAZIO });
        toast.success('Produto cadastrado!');
        setSalvando(false);
    };

    // --- ALTERAR PRODUTO (pelo materialSelecionado no estoque, ou pelo cadastro) ---
    const cadSelecionado = materialSelecionado ? cadastros.find(c => c.produto === materialSelecionado) : null;
    const handleAbrirAlterar = () => {
        if (!materialSelecionado) { toast.error('Selecione um material primeiro'); return; }
        if (cadSelecionado) {
            setFormCadastro({ codigo: cadSelecionado.codigo || '', produto: cadSelecionado.produto, unidade: cadSelecionado.unidade || 'CH', secao: cadSelecionado.secao || 'COMPENSADO', comprimento_m: cadSelecionado.comprimento_m || '', largura_m: cadSelecionado.largura_m || '', bitola_mm: cadSelecionado.bitola_mm || '' });
        } else {
            setFormCadastro({ ...FORM_CADASTRO_VAZIO, produto: materialSelecionado });
        }
        setModalAlterar(true);
    };
    const handleAlterar = async () => {
        if (!formCadastro.produto.trim()) { toast.error('Informe o produto'); return; }
        setSalvando(true);
        if (cadSelecionado) {
            await base44.entities.MaterialCadastro.update(cadSelecionado.id, { ...formCadastro, codigo: Number(formCadastro.codigo) || undefined });
        } else {
            await base44.entities.MaterialCadastro.create({ ...formCadastro, codigo: Number(formCadastro.codigo) || undefined });
        }
        await carregar();
        setModalAlterar(false);
        toast.success('Produto atualizado!');
        setSalvando(false);
    };

    // --- DUPLICAR PRODUTO ---
    const handleAbrirDuplicar = () => {
        if (!materialSelecionado) { toast.error('Selecione um material primeiro'); return; }
        const base = cadSelecionado;
        setFormCadastro(base ? { codigo: '', produto: base.produto + ' (Cópia)', unidade: base.unidade || 'CH', secao: base.secao || 'COMPENSADO', comprimento_m: base.comprimento_m || '', largura_m: base.largura_m || '', bitola_mm: base.bitola_mm || '' } : { ...FORM_CADASTRO_VAZIO, produto: materialSelecionado + ' (Cópia)' });
        setModalDuplicar(true);
    };
    const handleDuplicar = async () => {
        if (!formCadastro.produto.trim()) { toast.error('Informe o produto'); return; }
        setSalvando(true);
        await base44.entities.MaterialCadastro.create({ ...formCadastro, codigo: Number(formCadastro.codigo) || undefined });
        await carregar();
        setModalDuplicar(false);

        toast.success('Produto duplicado!');
        setSalvando(false);
    };

    // --- EXCLUIR PRODUTO ---
    const handleExcluirProd = async () => {
        if (!materialSelecionado) { toast.error('Selecione um material primeiro'); return; }
        setSalvando(true);
        // Remove do cadastro se existir
        if (cadSelecionado) await base44.entities.MaterialCadastro.delete(cadSelecionado.id);
        // Remove todos os registros de estoque desse material
        const regs = entradas.filter(e => e.material === materialSelecionado);
        await Promise.all(regs.map(r => base44.entities.MaterialEstoque.delete(r.id)));
        await carregar();
        setMaterialSelecionado(null);
        setModalExcluirProd(false);
        toast.success('Produto excluído!');
        setSalvando(false);
    };

    // --- ENTRADA NO ESTOQUE ---
    const handleEntrada = async () => {
        if (!formEstoque.material.trim()) { toast.error('Informe o material'); return; }
        if (!formEstoque.chapas) { toast.error('Informe a quantidade de chapas'); return; }
        setSalvando(true);
        await base44.entities.MaterialEstoque.create({ ...formEstoque, chapas: Number(formEstoque.chapas), m3_pacote: Number(formEstoque.m3_pacote) || undefined, peso_kg: Number(formEstoque.peso_kg) || undefined });
        await carregar();
        setModalEntrada(false);
        setFormEstoque({ ...FORM_VAZIO });
        toast.success('Entrada registrada!');
        setSalvando(false);
    };

    // --- SAÍDA DO ESTOQUE ---
    const handleSaida = async () => {
        if (!formEstoque.material.trim()) { toast.error('Informe o material'); return; }
        if (!formEstoque.chapas) { toast.error('Informe a quantidade'); return; }
        setSalvando(true);
        // Registra saída histórica
        await base44.entities.SaidaEstoque.create({ material: formEstoque.material, chapas: Number(formEstoque.chapas), m3_pacote: Number(formEstoque.m3_pacote) || undefined, peso_kg: Number(formEstoque.peso_kg) || undefined, po: formEstoque.po, lote: formEstoque.lote, qualidade: formEstoque.qualidade, turno: formEstoque.turno });
        // Remove registros do estoque (FIFO simples: remove o mais antigo até zerar)
        let restante = Number(formEstoque.chapas);
        const regsDoMaterial = entradas.filter(e => e.material === formEstoque.material).sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
        for (const reg of regsDoMaterial) {
            if (restante <= 0) break;
            if ((Number(reg.chapas) || 0) <= restante) {
                restante -= Number(reg.chapas) || 0;
                await base44.entities.MaterialEstoque.delete(reg.id);
            } else {
                await base44.entities.MaterialEstoque.update(reg.id, { chapas: reg.chapas - restante });
                restante = 0;
            }
        }
        await carregar();
        setModalSaida(false);
        setFormEstoque({ ...FORM_VAZIO });
        toast.success('Saída registrada!');
        setSalvando(false);
    };

    // --- ALTERAR REGISTRO individual ---
    const handleAbrirAlterarReg = () => {
        if (!entradaSelecionada) { toast.error('Selecione um registro na tabela inferior'); return; }
        if (entradaSelecionada._tipo === 'SAÍDA') { toast.error('Não é possível alterar registros de saída'); return; }
        setFormEstoque({ material: entradaSelecionada.material || '', chapas: entradaSelecionada.chapas || '', m3_pacote: entradaSelecionada.m3_pacote || '', peso_kg: entradaSelecionada.peso_kg || '', po: entradaSelecionada.po || '', lote: entradaSelecionada.lote || '', qualidade: entradaSelecionada.qualidade || '1 qualidade', turno: entradaSelecionada.turno || 'TURNO A', observacao: entradaSelecionada.observacao || '' });
        setModalAlterarReg(true);
    };
    const handleAlterarReg = async () => {
        setSalvando(true);
        await base44.entities.MaterialEstoque.update(entradaSelecionada.id, { ...formEstoque, chapas: Number(formEstoque.chapas), m3_pacote: Number(formEstoque.m3_pacote) || undefined, peso_kg: Number(formEstoque.peso_kg) || undefined });
        await carregar();
        setModalAlterarReg(false);
        setEntradaSelecionada(null);
        toast.success('Registro alterado!');
        setSalvando(false);
    };

    // --- EXCLUIR REGISTRO individual ---
    const handleExcluirReg = async () => {
        if (!entradaSelecionada) return;
        setSalvando(true);
        if (entradaSelecionada._tipo === 'ENTRADA') {
            await base44.entities.MaterialEstoque.delete(entradaSelecionada.id);
        } else {
            await base44.entities.SaidaEstoque.delete(entradaSelecionada.id);
        }
        await carregar();
        setModalExcluirReg(false);
        setEntradaSelecionada(null);
        toast.success('Registro excluído!');
        setSalvando(false);
    };

    const cadsFiltrados = cadastros.filter(c => c.produto?.toLowerCase().includes(buscaGrade.toLowerCase()));

    return (
        <div className="min-h-screen bg-[#d4e0ec] flex flex-col text-xs select-none" style={{ fontFamily: 'Tahoma, Arial, sans-serif' }}>

            {/* Barra de título */}
            <div className="bg-[#1a4a7a] text-white px-3 py-1 flex items-center justify-between text-xs font-bold">
                <span>Controle de estoque</span>
                <button onClick={() => navigate(createPageUrl('Acabamento'))} className="text-white hover:text-yellow-300 text-xs">← Voltar</button>
            </div>

            {/* Toolbar superior */}
            <div className="bg-[#e8f0f8] border-b border-[#a0b8d0] px-2 py-1 flex items-center gap-1">
                <ToolBtn icon="📋" label="Cadastrar" sub="Produto (F1)" onClick={() => adminOnly(() => { setFormCadastro({ ...FORM_CADASTRO_VAZIO }); setModalCadastrar(true); })} />
                <ToolBtn icon="✏️" label="Alterar" sub="Produto (F2)" onClick={() => adminOnly(handleAbrirAlterar)} />
                <ToolBtn icon="📄" label="Duplicar" sub="Produto (F3)" onClick={() => adminOnly(handleAbrirDuplicar)} />
                <ToolBtn icon="❌" label="Excluir" sub="Produto (F4)" red onClick={() => adminOnly(() => { if (!materialSelecionado) { toast.error('Selecione um material primeiro'); return; } setModalExcluirProd(true); })} />
            </div>

            {/* Filtro */}
            <div className="bg-[#e8f0f8] border-b border-[#a0b8d0] px-2 py-1 flex items-center gap-3">
                <span className="font-bold text-[#1a4a7a]">Descrição:</span>
                <input value={busca} onChange={e => setBusca(e.target.value)} className="border border-[#7a9abb] px-2 py-0.5 h-6 text-xs bg-white w-48 focus:outline-none" placeholder="Buscar material..." />
                <button onClick={carregar} className="h-6 px-3 bg-[#1a4a7a] text-white text-xs border border-[#1a4a7a] hover:bg-[#2a5a8a]">Pesquisar</button>
                <label className="flex items-center gap-1 ml-2">
                    <input type="checkbox" className="w-3 h-3" />
                    <span>Itens em falta</span>
                </label>
            </div>

            {/* Tabela superior */}
            <div className="flex-none overflow-auto bg-white border-b border-[#a0b8d0]" style={{ height: '220px' }}>
                {carregando ? (
                    <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
                ) : (
                    <table className="w-full text-xs border-collapse" style={{ minWidth: '800px' }}>
                        <thead className="bg-[#c8d8e8] sticky top-0">
                            <tr>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Código</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Descrição</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Classificação</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Unidade</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">Atual (ch)</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">M³</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">Saídas (ch)</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Qualidades</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtrados.map((mat, idx) => {
                                const e = estoqueMap[mat] || { chapas: 0, m3: 0, kg: 0, pacotes: 0, qualidades: {} };
                                const s = saidasMap[mat] || { chapas: 0, m3: 0 };
                                const semEstoque = e.chapas === 0;
                                const selecionado = materialSelecionado === mat;
                                const cad = cadastros.find(c => c.produto === mat);
                                return (
                                    <tr key={mat} onClick={() => setMaterialSelecionado(selecionado ? null : mat)}
                                        className={`cursor-pointer border-b border-[#d0dce8] ${selecionado ? 'bg-[#b8d0e8]' : idx % 2 === 0 ? 'bg-white' : 'bg-[#eef4fa]'} hover:bg-[#d8ecf8]`}>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-gray-500">{cad?.codigo || (idx + 1)}</td>
                                        <td className={`px-2 py-0.5 border-r border-[#d0dce8] font-medium ${semEstoque ? 'text-red-600' : 'text-[#1a4a7a] underline'}`}>{mat}</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-gray-500">{cad?.secao || e.po || '-'}</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8]">{cad?.unidade || 'CH'}</td>
                                        <td className={`px-2 py-0.5 border-r border-[#d0dce8] text-right font-bold ${semEstoque ? 'text-red-600' : 'text-[#0066cc]'}`}>{e.chapas.toLocaleString('pt-BR')},0000</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-right text-[#0066cc]">{e.m3.toFixed(3)}</td>
                                        <td className={`px-2 py-0.5 border-r border-[#d0dce8] text-right ${s.chapas > 0 ? 'text-red-600 font-bold' : 'text-gray-400'}`}>{s.chapas > 0 ? s.chapas.toLocaleString('pt-BR') : '-'}</td>
                                        <td className="px-2 py-0.5 text-gray-500">{Object.entries(e.qualidades).map(([q, ch]) => <span key={q} className="mr-1">{q.split(' ')[0]}({ch})</span>)}</td>
                                    </tr>
                                );
                            })}
                            {filtrados.length === 0 && <tr><td colSpan={8} className="py-8 text-center text-gray-400">Nenhum material encontrado.</td></tr>}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Toolbar inferior */}
            <div className="bg-[#e8f0f8] border-b border-[#a0b8d0] px-2 py-1 flex items-center gap-1">
                <ToolBtn icon="📥" label="Entrada no" sub="Estoque (F5)" onClick={() => adminOnly(() => { setFormEstoque({ ...FORM_VAZIO, material: materialSelecionado || '' }); setModalEntrada(true); })} />
                <ToolBtn icon="📤" label="Saída do" sub="Estoque (F6)" onClick={() => adminOnly(() => { setFormEstoque({ ...FORM_VAZIO, material: materialSelecionado || '' }); setModalSaida(true); })} />
                <ToolBtn icon="✏️" label="Alterar" sub="Registro (F7)" onClick={() => adminOnly(handleAbrirAlterarReg)} />
                <ToolBtn icon="❌" label="Excluir" sub="Registro (F8)" red onClick={() => adminOnly(() => { if (!entradaSelecionada) { toast.error('Selecione um registro na tabela inferior'); return; } setModalExcluirReg(true); })} />
                <ToolBtn icon="📊" label="Grade de" sub="Produtos (F10)" onClick={() => { setBuscaGrade(''); setModalGrade(true); }} />
            </div>

            {/* Tabela inferior - Movimentações */}
            <div className="flex-1 overflow-auto bg-white border-b border-[#a0b8d0]">
                <table className="w-full text-xs border-collapse" style={{ minWidth: '800px' }}>
                    <thead className="bg-[#c8d8e8] sticky top-0">
                        <tr>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Data</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Tipo</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">Qtde.</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">M³</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Observações</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">P.O.</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Qualidade</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Turno</th>
                        </tr>
                    </thead>
                    <tbody>
                        {!materialSelecionado && <tr><td colSpan={8} className="py-6 text-center text-gray-400 italic">Selecione um material acima para ver as movimentações.</td></tr>}
                        {movimentacoes.map((m, i) => {
                            const sel = entradaSelecionada?.id === m.id;
                            return (
                                <tr key={m.id || i} onClick={() => setEntradaSelecionada(sel ? null : m)}
                                    className={`border-b border-[#d0dce8] cursor-pointer ${sel ? 'bg-[#b8d0e8]' : i % 2 === 0 ? 'bg-white' : 'bg-[#eef4fa]'} hover:bg-[#d8ecf8]`}>
                                    <td className="px-2 py-0.5 border-r border-[#d0dce8] text-[#0066cc]">{fmtData(m.created_date)}</td>
                                    <td className={`px-2 py-0.5 border-r border-[#d0dce8] font-bold ${m._tipo === 'ENTRADA' ? 'text-green-700' : 'text-red-600'}`}>{m._tipo}</td>
                                    <td className={`px-2 py-0.5 border-r border-[#d0dce8] text-right font-bold ${m._tipo === 'ENTRADA' ? 'text-[#0066cc]' : 'text-red-600'}`}>{m._tipo === 'SAÍDA' ? '-' : ''}{m.chapas}</td>
                                    <td className="px-2 py-0.5 border-r border-[#d0dce8] text-right">{m.m3_pacote ? Number(m.m3_pacote).toFixed(3) : '-'}</td>
                                    <td className="px-2 py-0.5 border-r border-[#d0dce8]">{m.obs}</td>
                                    <td className="px-2 py-0.5 border-r border-[#d0dce8]">{m.po || '-'}</td>
                                    <td className="px-2 py-0.5 border-r border-[#d0dce8]">{m.qualidade || '-'}</td>
                                    <td className="px-2 py-0.5">{m.turno || '-'}</td>
                                </tr>
                            );
                        })}
                        {materialSelecionado && movimentacoes.length === 0 && <tr><td colSpan={8} className="py-6 text-center text-gray-400">Nenhuma movimentação encontrada.</td></tr>}
                    </tbody>
                </table>
            </div>

            {/* Rodapé */}
            <div className="bg-[#e8f0f8] border-t border-[#a0b8d0] px-3 py-1 text-xs flex flex-wrap gap-6 font-semibold text-[#1a4a7a]">
                {materialSelecionado && estoqSel ? (
                    <>
                        <span>Chapas em Estoque: <span className="text-[#0066cc] font-bold">{estoqSel.chapas.toLocaleString('pt-BR')}</span></span>
                        <span>M³: <span className="text-[#0066cc] font-bold">{estoqSel.m3.toFixed(3)}</span></span>
                        <span>Saídas: <span className="text-red-600 font-bold">{saidaSel?.chapas || 0}</span></span>
                        <span>Kg: <span className="text-purple-700 font-bold">{estoqSel.kg.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} kg</span></span>
                    </>
                ) : (
                    <>
                        <span>Quantidade Total: <span className="text-[#0066cc] font-bold">{totalChapas.toLocaleString('pt-BR')}</span></span>
                        <span>Total M³: <span className="text-[#0066cc] font-bold">{totalM3.toFixed(3)}</span></span>
                        <span>Total Kg: <span className="text-purple-700 font-bold">{totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} kg</span></span>
                        <span>Materiais: <span className="font-bold">{todosMateriais.length}</span></span>
                    </>
                )}
            </div>

            {/* ===== MODALS ===== */}

            {/* Modal Cadastrar / Alterar / Duplicar Produto */}
            {(modalCadastrar || modalAlterar || modalDuplicar) && (
                <Modal title={modalCadastrar ? 'Cadastrar Produto' : modalAlterar ? 'Alterar Produto' : 'Duplicar Produto'}
                    onClose={() => { setModalCadastrar(false); setModalAlterar(false); setModalDuplicar(false); }}>
                    <FormCadastro form={formCadastro} setForm={setFormCadastro} />
                    <BtnRow
                        onOk={modalCadastrar ? handleCadastrar : modalAlterar ? handleAlterar : handleDuplicar}
                        onCancel={() => { setModalCadastrar(false); setModalAlterar(false); setModalDuplicar(false); }}
                        salvando={salvando}
                        labelOk={modalCadastrar ? 'Cadastrar' : modalAlterar ? 'Salvar' : 'Duplicar'}
                    />
                </Modal>
            )}

            {/* Modal Excluir Produto */}
            {modalExcluirProd && (
                <Modal title="Excluir Produto" onClose={() => setModalExcluirProd(false)}>
                    <p className="py-3 text-sm text-gray-700">Deseja excluir o produto <b>{materialSelecionado}</b> e todos os seus registros de estoque?</p>
                    <BtnRow onOk={handleExcluirProd} onCancel={() => setModalExcluirProd(false)} salvando={salvando} labelOk="Excluir" red />
                </Modal>
            )}

            {/* Modal Entrada / Saída / Alterar Registro */}
            {(modalEntrada || modalSaida || modalAlterarReg) && (
                <Modal title={modalEntrada ? 'Entrada no Estoque' : modalSaida ? 'Saída do Estoque' : 'Alterar Registro'}
                    onClose={() => { setModalEntrada(false); setModalSaida(false); setModalAlterarReg(false); }}>
                    <FormEstoque form={formEstoque} setForm={setFormEstoque} todosMateriais={todosMateriais} />
                    <BtnRow
                        onOk={modalEntrada ? handleEntrada : modalSaida ? handleSaida : handleAlterarReg}
                        onCancel={() => { setModalEntrada(false); setModalSaida(false); setModalAlterarReg(false); }}
                        salvando={salvando}
                        labelOk={modalEntrada ? 'Registrar Entrada' : modalSaida ? 'Registrar Saída' : 'Salvar'}
                    />
                </Modal>
            )}

            {/* Modal Excluir Registro */}
            {modalExcluirReg && (
                <Modal title="Excluir Registro" onClose={() => setModalExcluirReg(false)}>
                    <p className="py-3 text-sm text-gray-700">Confirma a exclusão deste registro de <b>{entradaSelecionada?._tipo}</b>?</p>
                    <BtnRow onOk={handleExcluirReg} onCancel={() => setModalExcluirReg(false)} salvando={salvando} labelOk="Excluir" red />
                </Modal>
            )}

            {/* Modal Grade de Produtos */}
            {modalGrade && (
                <Modal title="Grade de Produtos" onClose={() => setModalGrade(false)} large>
                    <div className="mb-2">
                        <input value={buscaGrade} onChange={e => setBuscaGrade(e.target.value)} className="border border-[#7a9abb] px-2 py-1 text-xs bg-white w-full focus:outline-none" placeholder="Buscar produto..." />
                    </div>
                    <div className="overflow-auto" style={{ maxHeight: '400px' }}>
                        <table className="w-full text-xs border-collapse">
                            <thead className="bg-[#c8d8e8] sticky top-0">
                                <tr>
                                    <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Código</th>
                                    <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Produto</th>
                                    <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Seção</th>
                                    <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Unidade</th>
                                    <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">Comp (m)</th>
                                    <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">Larg (m)</th>
                                    <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">Bitola (mm)</th>
                                    <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">Estoque (ch)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cadsFiltrados.map((c, i) => (
                                    <tr key={c.id} className={i % 2 === 0 ? 'bg-white' : 'bg-[#eef4fa]'}>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-gray-500">{c.codigo || '-'}</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] font-medium text-[#1a4a7a]">{c.produto}</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-gray-500">{c.secao || '-'}</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8]">{c.unidade || '-'}</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-right">{c.comprimento_m || '-'}</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-right">{c.largura_m || '-'}</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-right">{c.bitola_mm || '-'}</td>
                                        <td className={`px-2 py-0.5 text-right font-bold ${(estoqueMap[c.produto]?.chapas || 0) > 0 ? 'text-[#0066cc]' : 'text-red-500'}`}>
                                            {estoqueMap[c.produto]?.chapas || 0}
                                        </td>
                                    </tr>
                                ))}
                                {cadsFiltrados.length === 0 && <tr><td colSpan={8} className="py-6 text-center text-gray-400">Nenhum produto cadastrado.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex justify-end mt-2">
                        <button onClick={() => setModalGrade(false)} className="h-7 px-4 bg-[#1a4a7a] text-white text-xs hover:bg-[#2a5a8a]">Fechar</button>
                    </div>
                </Modal>
            )}
        </div>
    );
}

function Modal({ title, onClose, children, large }) {
    return (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className={`bg-white border border-[#a0b8d0] shadow-xl ${large ? 'w-full max-w-3xl' : 'w-full max-w-md'}`} style={{ fontFamily: 'Tahoma, Arial, sans-serif' }}>
                <div className="bg-[#1a4a7a] text-white px-3 py-1 flex items-center justify-between text-xs font-bold">
                    <span>{title}</span>
                    <button onClick={onClose}><X className="w-3 h-3" /></button>
                </div>
                <div className="p-3 text-xs">{children}</div>
            </div>
        </div>
    );
}

function FormCadastro({ form, setForm }) {
    const set = (f, v) => setForm(p => ({ ...p, [f]: v }));
    return (
        <div className="grid grid-cols-2 gap-2">
            <Field label="Código" value={form.codigo} onChange={v => set('codigo', v)} type="number" />
            <Field label="Produto *" value={form.produto} onChange={v => set('produto', v)} />
            <Field label="Unidade" value={form.unidade} onChange={v => set('unidade', v)} />
            <Field label="Seção" value={form.secao} onChange={v => set('secao', v)} />
            <Field label="Comprimento (m)" value={form.comprimento_m} onChange={v => set('comprimento_m', v)} type="number" />
            <Field label="Largura (m)" value={form.largura_m} onChange={v => set('largura_m', v)} type="number" />
            <Field label="Bitola (mm)" value={form.bitola_mm} onChange={v => set('bitola_mm', v)} type="number" />
        </div>
    );
}

function FormEstoque({ form, setForm, todosMateriais }) {
    const set = (f, v) => setForm(p => ({ ...p, [f]: v }));
    return (
        <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2">
                <label className="block text-[10px] text-gray-500 mb-0.5">Material *</label>
                <input value={form.material} onChange={e => set('material', e.target.value)} list="mat-list" className="border border-[#7a9abb] px-2 py-0.5 h-6 text-xs bg-white w-full focus:outline-none" />
                <datalist id="mat-list">{todosMateriais.map(m => <option key={m} value={m} />)}</datalist>
            </div>
            <Field label="Chapas *" value={form.chapas} onChange={v => set('chapas', v)} type="number" />
            <Field label="M³ Pacote" value={form.m3_pacote} onChange={v => set('m3_pacote', v)} type="number" />
            <Field label="Peso Kg" value={form.peso_kg} onChange={v => set('peso_kg', v)} type="number" />
            <Field label="P.O." value={form.po} onChange={v => set('po', v)} />
            <Field label="Lote" value={form.lote} onChange={v => set('lote', v)} />
            <div>
                <label className="block text-[10px] text-gray-500 mb-0.5">Qualidade</label>
                <select value={form.qualidade} onChange={e => set('qualidade', e.target.value)} className="border border-[#7a9abb] px-2 py-0.5 h-6 text-xs bg-white w-full focus:outline-none">
                    <option>1 qualidade</option>
                    <option>2 Qual - FALLDOWN</option>
                    <option>3 Qual - SHOP GRADE</option>
                </select>
            </div>
            <div>
                <label className="block text-[10px] text-gray-500 mb-0.5">Turno</label>
                <select value={form.turno} onChange={e => set('turno', e.target.value)} className="border border-[#7a9abb] px-2 py-0.5 h-6 text-xs bg-white w-full focus:outline-none">
                    <option>TURNO A</option>
                    <option>TURNO B</option>
                </select>
            </div>
        </div>
    );
}

function Field({ label, value, onChange, type = 'text' }) {
    return (
        <div>
            <label className="block text-[10px] text-gray-500 mb-0.5">{label}</label>
            <input type={type} value={value} onChange={e => onChange(e.target.value)} className="border border-[#7a9abb] px-2 py-0.5 h-6 text-xs bg-white w-full focus:outline-none" />
        </div>
    );
}

function BtnRow({ onOk, onCancel, salvando, labelOk, red }) {
    return (
        <div className="flex gap-2 mt-3 justify-end">
            <button onClick={onOk} disabled={salvando} className={`h-7 px-4 text-white text-xs disabled:opacity-50 ${red ? 'bg-red-600 hover:bg-red-700' : 'bg-[#1a4a7a] hover:bg-[#2a5a8a]'}`}>
                {salvando ? <Loader2 className="w-3 h-3 animate-spin inline mr-1" /> : null}{labelOk}
            </button>
            <button onClick={onCancel} disabled={salvando} className="h-7 px-4 border border-[#a0b8d0] bg-[#e8f0f8] hover:bg-[#d0e0f0] text-xs">Cancelar</button>
        </div>
    );
}

function ToolBtn({ icon, label, sub, red, onClick }) {
    return (
        <button onClick={onClick} className={`flex items-center gap-2 px-3 py-1 border ${red ? 'border-[#c0a0a0] bg-[#f0e0e0] hover:bg-[#f8d0d0]' : 'border-[#a0b8d0] bg-white hover:bg-[#d0e8f8]'} rounded text-xs min-w-[90px]`}>
            <span className="text-lg">{icon}</span>
            <span className="text-left leading-tight">
                <div className="font-bold text-[#1a4a7a]">{label}</div>
                <div className="text-gray-500 text-[10px]">{sub}</div>
            </span>
        </button>
    );
}