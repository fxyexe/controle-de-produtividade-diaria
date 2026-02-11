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
                <div className="min-h-screen bg-gray-50 p-6">
                    <div className="max-w-7xl mx-auto">
                        {/* Header */}
                        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                            <h1 className="text-2xl font-bold text-center mb-6">ADICIONAR ETIQUETAS</h1>
                            
                            <div className="mb-4">
                                <h2 className="text-sm font-semibold mb-3">🏷️ Lançamento Manual Seção</h2>
                                <h3 className="text-sm font-semibold mb-4 text-blue-600">Material</h3>
                                
                                {/* Linha 1 */}
                                <div className="grid grid-cols-6 gap-3 mb-3">
                                    <Input
                                        placeholder="Comprimento Largura"
                                        value={form.material}
                                        onChange={(e) => setForm({...form, material: e.target.value})}
                                        className="col-span-2"
                                    />
                                    <div className="flex gap-2">
                                        <Input
                                            placeholder="Bitola"
                                            type="number"
                                            value={form.bitola_mm}
                                            onChange={(e) => setForm({...form, bitola_mm: e.target.value})}
                                        />
                                        <span className="flex items-center text-sm text-gray-600">mm</span>
                                    </div>
                                    <Select value={form.turno} onValueChange={(val) => setForm({...form, turno: val})}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="dia">Dia</SelectItem>
                                            <SelectItem value="noite">Noite</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Input
                                        placeholder="P.O."
                                        value={form.po}
                                        onChange={(e) => setForm({...form, po: e.target.value})}
                                    />
                                    <Input
                                        placeholder="Lote"
                                        value={form.lote}
                                        onChange={(e) => setForm({...form, lote: e.target.value})}
                                    />
                                </div>

                                {/* Linha 2 */}
                                <div className="grid grid-cols-6 gap-3 mb-3">
                                    <Input
                                        placeholder="Mercado"
                                        value={form.mercado}
                                        onChange={(e) => setForm({...form, mercado: e.target.value})}
                                    />
                                    <Input
                                        placeholder="Observação"
                                        value={form.observacao}
                                        onChange={(e) => setForm({...form, observacao: e.target.value})}
                                        className="col-span-2"
                                    />
                                </div>

                                {/* Linha 3 */}
                                <div className="grid grid-cols-7 gap-3 mb-3">
                                    <Input
                                        placeholder="Chapas"
                                        type="number"
                                        value={form.chapas}
                                        onChange={(e) => setForm({...form, chapas: e.target.value})}
                                    />
                                    <Input
                                        placeholder="Peso (Kg)"
                                        type="number"
                                        value={form.peso_kg}
                                        onChange={(e) => setForm({...form, peso_kg: e.target.value})}
                                    />
                                    <Input
                                        placeholder="M3 Pacote"
                                        type="number"
                                        value={form.m3_pacote}
                                        onChange={(e) => setForm({...form, m3_pacote: e.target.value})}
                                    />
                                    <Input
                                        placeholder="Kg/M3"
                                        type="number"
                                        value={form.kg_m3}
                                        onChange={(e) => setForm({...form, kg_m3: e.target.value})}
                                    />
                                    <Select value={form.qualidade} onValueChange={(val) => setForm({...form, qualidade: val})}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="1 qualidade">1 qualidade</SelectItem>
                                            <SelectItem value="2 qualidade">2 qualidade</SelectItem>
                                            <SelectItem value="3 qualidade">3 qualidade</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Input
                                        placeholder="Variação"
                                        value={form.variacao}
                                        onChange={(e) => setForm({...form, variacao: e.target.value})}
                                    />
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            checked={form.certificados}
                                            onCheckedChange={(checked) => setForm({...form, certificados: checked})}
                                        />
                                        <label className="text-sm">CERTIFICADOS</label>
                                    </div>
                                </div>

                                {/* Linha 4 - Alturas */}
                                <div className="grid grid-cols-9 gap-3 mb-3">
                                    <Input
                                        placeholder="Altura 1 (cm)"
                                        type="number"
                                        value={form.altura_1_cm}
                                        onChange={(e) => setForm({...form, altura_1_cm: e.target.value})}
                                    />
                                    <Input
                                        placeholder="Altura 2 (cm)"
                                        type="number"
                                        value={form.altura_2_cm}
                                        onChange={(e) => setForm({...form, altura_2_cm: e.target.value})}
                                    />
                                    <Input
                                        placeholder="Altura 3 (cm)"
                                        type="number"
                                        value={form.altura_3_cm}
                                        onChange={(e) => setForm({...form, altura_3_cm: e.target.value})}
                                    />
                                    <Input
                                        placeholder="Altura 4 (cm)"
                                        type="number"
                                        value={form.altura_4_cm}
                                        onChange={(e) => setForm({...form, altura_4_cm: e.target.value})}
                                    />
                                    <Input
                                        placeholder="Altura Média"
                                        type="number"
                                        value={form.altura_media}
                                        onChange={(e) => setForm({...form, altura_media: e.target.value})}
                                        disabled
                                        className="bg-gray-100"
                                    />
                                    <Input
                                        placeholder="Bitola Média"
                                        type="number"
                                        value={form.bitola_media}
                                        onChange={(e) => setForm({...form, bitola_media: e.target.value})}
                                    />
                                    <Input
                                        placeholder="Operador da classificação"
                                        value={form.operador_classificacao}
                                        onChange={(e) => setForm({...form, operador_classificacao: e.target.value})}
                                        className="col-span-2"
                                    />
                                    <Input
                                        placeholder="Selecionar operador"
                                        disabled
                                        className="bg-gray-100"
                                    />
                                </div>

                                {/* Botões */}
                                <div className="flex gap-2">
                                    <Button 
                                        onClick={handleSubmit}
                                        disabled={adicionarMutation.isPending}
                                        className="bg-green-600 hover:bg-green-700"
                                    >
                                        {adicionarMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                                        Adicionar
                                    </Button>
                                    <Button 
                                        variant="destructive"
                                        onClick={limparForm}
                                    >
                                        <Trash2 className="w-4 h-4 mr-2" />
                                        Remover
                                    </Button>
                                    <Button variant="outline">
                                        <Printer className="w-4 h-4 mr-2" />
                                        Etiqueta
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Tabela de Materiais */}
                        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                            <h3 className="text-sm font-semibold p-4 bg-gray-50 border-b">Material</h3>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-blue-600 text-white">
                                        <tr>
                                            <th className="px-4 py-2 text-left">Material</th>
                                            <th className="px-4 py-2 text-left">Qualidade</th>
                                            <th className="px-4 py-2 text-left">Acabamento</th>
                                            <th className="px-4 py-2 text-right">Chapas</th>
                                            <th className="px-4 py-2 text-right">M3</th>
                                            <th className="px-4 py-2 text-right">Peso</th>
                                            <th className="px-4 py-2 text-left">Registro</th>
                                            <th className="px-4 py-2 text-left">Código</th>
                                            <th className="px-4 py-2 text-left">Barras</th>
                                            <th className="px-4 py-2 text-center">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {materiais.map((material, idx) => (
                                            <tr key={material.id} className={idx % 2 === 0 ? 'bg-blue-50' : 'bg-white'}>
                                                <td className="px-4 py-2">{material.material}</td>
                                                <td className="px-4 py-2">{material.qualidade}</td>
                                                <td className="px-4 py-2">{material.acabamento || 'C+/C'}</td>
                                                <td className="px-4 py-2 text-right">{material.chapas}</td>
                                                <td className="px-4 py-2 text-right">{material.m3_pacote?.toFixed(3) || '-'}</td>
                                                <td className="px-4 py-2 text-right">{material.peso_kg?.toLocaleString('pt-BR', {minimumFractionDigits: 3}) || '-'}</td>
                                                <td className="px-4 py-2">
                                                    {new Date(material.created_date).toLocaleString('pt-BR')}
                                                </td>
                                                <td className="px-4 py-2">{material.codigo}</td>
                                                <td className="px-4 py-2">{material.codigo_barras}</td>
                                                <td className="px-4 py-2 text-center">
                                                    <div className="flex gap-2 justify-center">
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            onClick={() => handleImprimirEtiqueta(material)}
                                                        >
                                                            <Printer className="w-4 h-4" />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            onClick={() => removerMutation.mutate(material.id)}
                                                            disabled={removerMutation.isPending}
                                                        >
                                                            <Trash2 className="w-4 h-4 text-red-600" />
                                                        </Button>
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