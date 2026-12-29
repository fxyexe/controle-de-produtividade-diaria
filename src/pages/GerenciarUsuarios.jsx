import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Edit2, Loader2, Eye, EyeOff, Save, X, KeyRound } from "lucide-react";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { secadorPorUsuario } from "@/components/secador/secadorUsuario";
import AssinaturaPadraoBotao from "@/components/qualidade-acabamento/AssinaturaPadraoBotao";

export default function GerenciarUsuarios() {
    const queryClient = useQueryClient();
    const [showDialog, setShowDialog] = useState(false);
    const [editando, setEditando] = useState(null);
    // Valores originais do registro em edição: usados para manter o nome completo
    // sincronizado quando ele era igual ao login (evita nome antigo na presença).
    const [origem, setOrigem] = useState({ usuario: '', nome_completo: '' });
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [resetando, setResetando] = useState(null);
    const [novaSenha, setNovaSenha] = useState('');
    const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
    
    const [form, setForm] = useState({
        usuario: '',
        senha: '',
        nome_completo: '',
        tipo: 'usuario',
        setores_permitidos: [],
        secador_vinculado: '',
        ativo: true
    });

    // Verificar se é admin
    const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
    const isAdmin = usuarioLogado.tipo === 'admin';

    const tipoLabel = (tipo) => {
        if (tipo === 'admin') return 'IT Developer';
        if (tipo === 'encarregado_producao') return 'Enc. Produção';
        if (tipo === 'encarregado_qualidade') return 'Enc. Qualidade';
        return 'Apontador';
    };

    const tipoBadgeClass = (tipo) => {
        if (tipo === 'admin') return 'bg-purple-100 text-purple-800';
        if (tipo === 'encarregado_producao') return 'bg-orange-100 text-orange-800';
        if (tipo === 'encarregado_qualidade') return 'bg-yellow-100 text-yellow-800';
        return 'bg-blue-100 text-blue-800';
    };

    React.useEffect(() => {
        if (!isAdmin) {
            toast.error('Acesso negado! Apenas administradores podem acessar esta página.');
        }
    }, [isAdmin]);

    const { data: usuarios = [], isLoading } = useQuery({
        queryKey: ['login-usuarios'],
        queryFn: () => base44.entities.LoginUsuario.list('-created_date')
    });

    const criarMutation = useMutation({
        mutationFn: (dados) => base44.functions.invoke('salvarUsuarioLogin', dados).then(r => r.data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['login-usuarios'] });
            limparForm();
            setShowDialog(false);
            toast.success('Usuário criado com sucesso!');
        },
        onError: (err) => toast.error(err?.response?.data?.error || err?.message || 'Erro ao criar usuário')
    });

    const atualizarMutation = useMutation({
        mutationFn: ({ id, dados }) => base44.functions.invoke('salvarUsuarioLogin', { id, ...dados }).then(r => r.data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['login-usuarios'] });
            limparForm();
            setEditando(null);
            setShowDialog(false);
            toast.success('Usuário atualizado!');
        },
        onError: (err) => toast.error(err?.response?.data?.error || err?.message || 'Erro ao atualizar usuário')
    });

    const removerMutation = useMutation({
        mutationFn: (id) => base44.entities.LoginUsuario.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['login-usuarios'] });
            toast.success('Usuário removido!');
        }
    });

    const resetSenhaMutation = useMutation({
        mutationFn: ({ id, dados }) => base44.functions.invoke('salvarUsuarioLogin', { id, ...dados }).then(r => r.data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['login-usuarios'] });
            setResetando(null);
            setNovaSenha('');
            setMostrarNovaSenha(false);
            toast.success('Senha redefinida! O usuário usa a nova senha no próximo login (sessões ativas continuam valendo).');
        },
        onError: (err) => toast.error(err?.response?.data?.error || err?.message || 'Erro ao redefinir senha')
    });

    const abrirResetSenha = (usuario) => {
        setResetando(usuario);
        setNovaSenha('');
        setMostrarNovaSenha(false);
    };

    const confirmarResetSenha = () => {
        if (!resetando) return;
        if (!novaSenha || novaSenha.trim() === '') {
            toast.error('Digite a nova senha');
            return;
        }
        resetSenhaMutation.mutate({
            id: resetando.id,
            dados: {
                usuario: resetando.usuario,
                nome_completo: resetando.nome_completo,
                tipo: resetando.tipo,
                setores_permitidos: resetando.setores_permitidos || [],
                secador_vinculado: resetando.secador_vinculado || '',
                ativo: resetando.ativo,
                senha: novaSenha
            }
        });
    };

    const limparForm = () => {
        setForm({
            usuario: '',
            senha: '',
            nome_completo: '',
            tipo: 'usuario',
            setores_permitidos: [],
            secador_vinculado: '',
            ativo: true
        });
        setEditando(null);
        setOrigem({ usuario: '', nome_completo: '' });
        setMostrarSenha(false);
    };

    const handleSubmit = () => {
        if (!form.usuario || !form.nome_completo) {
            toast.error('Preencha usuário e nome completo');
            return;
        }
        if (!editando && !form.senha) {
            toast.error('Digite a senha para o novo usuário');
            return;
        }

        if (editando) {
            atualizarMutation.mutate({ id: editando, dados: form });
        } else {
            criarMutation.mutate(form);
        }
    };

    const handleEditar = (usuario) => {
        setForm({
            usuario: usuario.usuario,
            senha: '',
            nome_completo: usuario.nome_completo,
            tipo: usuario.tipo,
            setores_permitidos: usuario.setores_permitidos || [],
            secador_vinculado: usuario.secador_vinculado || '',
            ativo: usuario.ativo
        });
        setEditando(usuario.id);
        setOrigem({ usuario: usuario.usuario || '', nome_completo: usuario.nome_completo || '' });
        setShowDialog(true);
    };

    const toggleSetor = (setor) => {
        if (form.setores_permitidos.includes(setor)) {
            setForm({
                ...form,
                setores_permitidos: form.setores_permitidos.filter(s => s !== setor),
                // Sem o setor Secador o vínculo deixa de existir (não fica secador marcado sem acesso)
                secador_vinculado: setor === 'secador' ? '' : form.secador_vinculado
            });
        } else {
            setForm({
                ...form,
                setores_permitidos: [...form.setores_permitidos, setor]
            });
        }
    };

    if (!isAdmin) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-red-600 mb-4">Acesso Negado</h1>
                    <p className="text-gray-600">Apenas administradores podem acessar esta página</p>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-gray-900">Gerenciar Usuários</h1>
                    <div className="flex items-center gap-3">
                        <AssinaturaPadraoBotao
                            loginUsuarioId={usuarioLogado.id}
                            className="px-3 py-2 text-sm"
                        />
                        <Button 
                            onClick={() => {
                                limparForm();
                                setShowDialog(true);
                            }}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            <Plus className="w-5 h-5 mr-2" />
                            Novo Usuário
                        </Button>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow overflow-hidden">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuário</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nome Completo</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Setores Permitidos</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Secador</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {usuarios.map((usuario) => (
                                <tr key={usuario.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{usuario.usuario}</td>
                                    <td className="px-6 py-4 text-sm text-gray-700">{usuario.nome_completo}</td>
                                    <td className="px-6 py-4 text-sm">
                                        <span className={`px-2 py-1 rounded-full text-xs ${tipoBadgeClass(usuario.tipo)}`}>
                                            {tipoLabel(usuario.tipo)}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-700">
                                        {usuario.tipo === 'admin' ? (
                                            <span className="text-gray-500 italic">Acesso Total</span>
                                        ) : (
                                            usuario.setores_permitidos?.length > 0 
                                                ? usuario.setores_permitidos.join(', ') 
                                                : <span className="text-red-500">Nenhum</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm">
                                        {usuario.secador_vinculado ? (
                                            <span className="px-2 py-1 rounded-full text-xs bg-cyan-100 text-cyan-800 font-medium">
                                                {usuario.secador_vinculado}
                                            </span>
                                        ) : (
                                            <span className="text-gray-400 italic text-xs">—</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-sm">
                                        <span className={`px-2 py-1 rounded-full text-xs ${
                                            usuario.ativo
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-red-100 text-red-800'
                                        }`}>
                                            {usuario.ativo ? 'Ativo' : 'Inativo'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm">
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleEditar(usuario)}
                                                className="text-blue-600 hover:text-blue-800"
                                                title="Editar"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => abrirResetSenha(usuario)}
                                                className="text-amber-600 hover:text-amber-800"
                                                title="Redefinir senha"
                                            >
                                                <KeyRound className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => removerMutation.mutate(usuario.id)}
                                                disabled={removerMutation.isPending}
                                                className="text-red-600 hover:text-red-800"
                                                title="Remover"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Dialog Criar/Editar Usuário */}
            <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{editando ? 'Editar Usuário' : 'Novo Usuário'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-2">Usuário *</label>
                                <Input
                                    value={form.usuario}
                                    onChange={(e) => {
                                        const valor = e.target.value;
                                        const secador = secadorPorUsuario(valor);
                                        setForm(prev => ({
                                            ...prev,
                                            usuario: valor,
                                            // Nome completo igual ao login (ou vazio) acompanha a troca:
                                            // assim o nome antigo não fica preso na presença online e nas folhas.
                                            nome_completo: (!prev.nome_completo || prev.nome_completo === origem.nome_completo || prev.nome_completo === origem.usuario)
                                                ? valor
                                                : prev.nome_completo,
                                            // Só mantém o vínculo quando o próprio login define o secador:
                                            // trocar o usuário para um nome comum limpa o secador antigo.
                                            secador_vinculado: secador,
                                            setores_permitidos: secador && !prev.setores_permitidos.includes('secador')
                                                ? [...prev.setores_permitidos, 'secador']
                                                : prev.setores_permitidos
                                        }));
                                    }}
                                    placeholder="Digite o nome de usuário"
                                />
                                <p className="text-xs text-gray-500 mt-1">OMECO01, OMECO02, INDUMEC ou FEZER vinculam o secador automaticamente.</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">{editando ? 'Senha (deixe em branco para manter a atual)' : 'Senha *'}</label>
                                <div className="relative">
                                    <Input
                                        type={mostrarSenha ? "text" : "password"}
                                        value={form.senha}
                                        onChange={(e) => setForm({...form, senha: e.target.value})}
                                        placeholder={editando ? "Manter senha atual" : "Mínimo 8 caracteres"}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setMostrarSenha(!mostrarSenha)}
                                        className="absolute right-2 top-2"
                                    >
                                        {mostrarSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Nome Completo *</label>
                            <Input
                                value={form.nome_completo}
                                onChange={(e) => setForm({...form, nome_completo: e.target.value})}
                                placeholder="Digite o nome completo"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                       <label className="block text-sm font-medium mb-2">Tipo de Acesso</label>
                                       <Select value={form.tipo} onValueChange={(val) => setForm({...form, tipo: val})}>
                                           <SelectTrigger>
                                               <SelectValue />
                                           </SelectTrigger>
                                           <SelectContent>
                                               <SelectItem value="usuario">Apontador</SelectItem>
                                                   <SelectItem value="encarregado_qualidade">Encarregado Qualidade</SelectItem>
                                                   <SelectItem value="encarregado_producao">Encarregado Produção</SelectItem>
                                                   <SelectItem value="admin">IT Developer</SelectItem>
                                           </SelectContent>
                                       </Select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-2">Status</label>
                                <Select 
                                    value={form.ativo ? "ativo" : "inativo"} 
                                    onValueChange={(val) => setForm({...form, ativo: val === "ativo"})}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="ativo">Ativo</SelectItem>
                                        <SelectItem value="inativo">Inativo</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {(form.tipo === 'usuario' || form.tipo === 'encarregado_producao' || form.tipo === 'encarregado_qualidade') && (
                            <div>
                                <label className="block text-sm font-medium mb-2">Setores Permitidos</label>
                                <div className="grid grid-cols-2 gap-3">
                                    {['colagem', 'acabamento', 'secador', 'laminadora', 'estoque', 'laboratorio'].map(setor => (
                                        <div key={setor} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={setor}
                                                checked={form.setores_permitidos.includes(setor)}
                                                onCheckedChange={() => toggleSetor(setor)}
                                            />
                                            <label htmlFor={setor} className="text-sm capitalize cursor-pointer">
                                                {setor}
                                            </label>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {form.setores_permitidos?.includes('secador') && (
                            <div>
                                <label className="block text-sm font-medium mb-2">Secador Vinculado</label>
                                <Select
                                    value={form.secador_vinculado || "nenhum"}
                                    onValueChange={(val) => setForm({...form, secador_vinculado: val === "nenhum" ? "" : val})}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Nenhum (seleção manual)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="nenhum">Nenhum (seleção manual)</SelectItem>
                                        <SelectItem value="INDUMEC">INDUMEC</SelectItem>
                                        <SelectItem value="OMECO 01">OMECO 01</SelectItem>
                                        <SelectItem value="OMECO 02">OMECO 02</SelectItem>
                                        <SelectItem value="FEZER">FEZER</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-gray-500 mt-1">Usuário vinculado faz lançamentos automáticos só nesse secador.</p>
                            </div>
                        )}

                        <div className="flex gap-3 pt-4">
                            <Button 
                                onClick={handleSubmit}
                                disabled={criarMutation.isPending || atualizarMutation.isPending}
                                className="bg-green-600 hover:bg-green-700"
                            >
                                {criarMutation.isPending || atualizarMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <Save className="w-4 h-4 mr-2" />
                                )}
                                {editando ? 'Atualizar' : 'Criar'}
                            </Button>
                            <Button 
                                variant="outline"
                                onClick={() => {
                                    limparForm();
                                    setShowDialog(false);
                                }}
                            >
                                <X className="w-4 h-4 mr-2" />
                                Cancelar
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialog Redefinir Senha */}
            <Dialog open={!!resetando} onOpenChange={(o) => { if (!o) { setResetando(null); setNovaSenha(''); } }}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Redefinir Senha</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <p className="text-sm text-gray-600">
                            Defina uma nova senha temporária para <span className="font-semibold">{resetando?.nome_completo}</span> (<span className="font-mono">@{resetando?.usuario}</span>).
                        </p>
                        <div>
                            <label className="block text-sm font-medium mb-2">Nova senha</label>
                            <div className="relative">
                                <Input
                                    type={mostrarNovaSenha ? "text" : "password"}
                                    value={novaSenha}
                                    onChange={(e) => setNovaSenha(e.target.value)}
                                    placeholder="Digite a nova senha"
                                    autoFocus
                                />
                                <button
                                    type="button"
                                    onClick={() => setMostrarNovaSenha(!mostrarNovaSenha)}
                                    className="absolute right-2 top-2"
                                >
                                    {mostrarNovaSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                                ℹ️ Os usuários já logados <strong>não serão desconectados</strong> — a nova senha vale apenas no próximo login.
                            </p>
                        </div>
                        <div className="flex gap-3 pt-2">
                            <Button
                                onClick={confirmarResetSenha}
                                disabled={resetSenhaMutation.isPending}
                                className="bg-amber-600 hover:bg-amber-700"
                            >
                                {resetSenhaMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <KeyRound className="w-4 h-4 mr-2" />
                                )}
                                Redefinir
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => { setResetando(null); setNovaSenha(''); }}
                            >
                                <X className="w-4 h-4 mr-2" />
                                Cancelar
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}