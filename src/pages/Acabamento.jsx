import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Printer, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import VerificarAcesso from "@/components/VerificarAcesso";
import PullToRefresh from "@/components/PullToRefresh";

export default function Acabamento() {
    const queryClient = useQueryClient();
    
    const [form, setForm] = useState({
        material: '',
        comprimento: '',
        largura: '',
        bitola_mm: '',
        turno: 'dia',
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
        certificados: false,
        altura_1_cm: '',
        altura_2_cm: '',
        altura_3_cm: '',
        altura_4_cm: '',
        altura_media: '',
        bitola_media: '',
        operador_classificacao: '',
        acabamento: 'C+/C',
        codigo: '',
        codigo_barras: ''
    });

    const { data: materiais = [], isLoading } = useQuery({
        queryKey: ['materiais-estoque'],
        queryFn: () => base44.entities.MaterialEstoque.list('-created_date')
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
            turno: 'dia',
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
            certificados: false,
            altura_1_cm: '',
            altura_2_cm: '',
            altura_3_cm: '',
            altura_4_cm: '',
            altura_media: '',
            bitola_media: '',
            operador_classificacao: '',
            acabamento: 'C+/C',
            codigo: '',
            codigo_barras: ''
        });
    };

    const handleSubmit = () => {
        if (!form.material || !form.chapas) {
            toast.error('Preencha os campos obrigatórios');
            return;
        }
        adicionarMutation.mutate(form);
    };

    const handleImprimirEtiqueta = (material) => {
        // Aqui você implementaria a impressão real na ELGIN L42 PRO FULL
        toast.success('Enviando para impressora...');
        console.log('Imprimir etiqueta 100x75:', material);
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin" />
            </div>
        );
    }

    return (
        <VerificarAcesso setor="acabamento">
            <PullToRefresh onRefresh={() => queryClient.invalidateQueries(['materiais-estoque'])}>
                <div className="min-h-screen bg-white p-4">
                    <div className="w-full">
                        {/* Tabs superiores */}
                        <div className="flex gap-2 mb-4">
                            <button className="px-4 py-2 bg-gray-200 rounded">⭕ Fechado</button>
                            <button className="px-4 py-2 bg-gray-200 rounded">🏷️ Etiqueta</button>
                        </div>

                        {/* Header */}
                        <div className="mb-6">
                            <h1 className="text-xl font-bold text-center mb-4">ADICIONAR ETIQUETAS</h1>
                            
                            <div className="mb-2">
                                <h2 className="text-sm mb-2">🔧 Lançamento Manual Seção</h2>
                                <h3 className="text-sm font-semibold mb-3">Material</h3>
                                
                                {/* Linha 1 - Labels */}
                                <div className="grid grid-cols-12 gap-2 mb-1 text-xs text-gray-700">
                                    <div className="col-span-2">Comprimento Largura</div>
                                    <div>Bitola</div>
                                    <div>Turno</div>
                                    <div>P.O.</div>
                                    <div>Lote</div>
                                    <div>Mercado</div>
                                    <div className="col-span-2">Observação</div>
                                </div>
                                
                                {/* Linha 1 - Inputs */}
                                <div className="grid grid-cols-12 gap-2 mb-3">
                                    <Input
                                        value={form.material}
                                        onChange={(e) => setForm({...form, material: e.target.value})}
                                        className="col-span-2 h-8 text-sm"
                                    />
                                    <div className="flex gap-1">
                                        <Input
                                            type="number"
                                            value={form.bitola_mm}
                                            onChange={(e) => setForm({...form, bitola_mm: e.target.value})}
                                            className="h-8 text-sm"
                                        />
                                        <span className="text-xs flex items-center">mm</span>
                                    </div>
                                    <Select value={form.turno} onValueChange={(val) => setForm({...form, turno: val})}>
                                        <SelectTrigger className="h-8 text-sm">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="dia">Dia</SelectItem>
                                            <SelectItem value="noite">Noite</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Input
                                        value={form.po}
                                        onChange={(e) => setForm({...form, po: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        value={form.lote}
                                        onChange={(e) => setForm({...form, lote: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        value={form.mercado}
                                        onChange={(e) => setForm({...form, mercado: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <Input
                                        value={form.observacao}
                                        onChange={(e) => setForm({...form, observacao: e.target.value})}
                                        className="col-span-2 h-8 text-sm"
                                    />
                                </div>

                                {/* Linha 2 - Labels */}
                                <div className="grid grid-cols-12 gap-2 mb-1 text-xs text-gray-700">
                                    <div>Chapas</div>
                                    <div>Peso (Kg)</div>
                                    <div>M3 Pacote</div>
                                    <div>Kg/M3</div>
                                    <div>Qualidade</div>
                                    <div>Variação</div>
                                    <div className="col-span-2"></div>
                                </div>
                                
                                {/* Linha 2 - Inputs */}
                                <div className="grid grid-cols-12 gap-2 mb-3">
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
                                            <SelectItem value="2 qualidade">2 qualidade</SelectItem>
                                            <SelectItem value="3 qualidade">3 qualidade</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Input
                                        value={form.variacao}
                                        onChange={(e) => setForm({...form, variacao: e.target.value})}
                                        className="h-8 text-sm"
                                    />
                                    <div className="flex items-center gap-2 col-span-2">
                                        <Checkbox
                                            id="cert"
                                            checked={form.certificados}
                                            onCheckedChange={(checked) => setForm({...form, certificados: checked})}
                                        />
                                        <label htmlFor="cert" className="text-xs">CERTIFICADOS</label>
                                    </div>
                                </div>

                                {/* Linha 3 - Labels */}
                                <div className="grid grid-cols-12 gap-2 mb-1 text-xs text-gray-700">
                                    <div>Altura 1 (cm)</div>
                                    <div>Altura 2 (cm)</div>
                                    <div>Altura 3 (cm)</div>
                                    <div>Altura 4 (cm)</div>
                                    <div>Altura Média</div>
                                    <div>Bitola Média</div>
                                    <div className="col-span-2">Operador da classificação</div>
                                    <div>Selecionar operador</div>
                                </div>
                                
                                {/* Linha 3 - Inputs */}
                                <div className="grid grid-cols-12 gap-2 mb-3">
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
                                        className="col-span-2 h-8 text-sm"
                                    />
                                    <button className="h-8 text-xs bg-gray-200 rounded flex items-center justify-center">
                                        Selecionar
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
                </div>
            </PullToRefresh>
        </VerificarAcesso>
    );
}