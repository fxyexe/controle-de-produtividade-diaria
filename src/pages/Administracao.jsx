import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Shield, Plus, Edit, Trash2, Loader2, Lock } from 'lucide-react';
import { toast } from 'sonner';

export default function Administracao() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showDialog, setShowDialog] = useState(false);
    const [editando, setEditando] = useState(null);
    const [novoUsuario, setNovoUsuario] = useState({ email: '', nome: '', setores_liberados: [] });
    const queryClient = useQueryClient();

    React.useEffect(() => {
        base44.auth.me().then(userData => {
            setUser(userData);
            setLoading(false);
        }).catch(() => {
            setLoading(false);
        });
    }, []);

    const { data: permissoes = [], isLoading } = useQuery({
        queryKey: ['permissoes'],
        queryFn: () => base44.entities.PermissaoUsuario.list('-created_date')
    });

    const criarMutation = useMutation({
        mutationFn: (data) => base44.entities.PermissaoUsuario.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries(['permissoes']);
            setShowDialog(false);
            setNovoUsuario({ email: '', nome: '', setores_liberados: [] });
            toast.success('Permissão criada com sucesso!');
        }
    });

    const atualizarMutation = useMutation({
        mutationFn: ({ id, data }) => base44.entities.PermissaoUsuario.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries(['permissoes']);
            setShowDialog(false);
            setEditando(null);
            setNovoUsuario({ email: '', nome: '', setores_liberados: [] });
            toast.success('Permissão atualizada!');
        }
    });

    const excluirMutation = useMutation({
        mutationFn: (id) => base44.entities.PermissaoUsuario.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries(['permissoes']);
            toast.success('Permissão removida!');
        }
    });

    const setores = [
        { id: 'colagem', nome: 'Colagem' },
        { id: 'acabamento', nome: 'Acabamento' },
        { id: 'secador', nome: 'Secador' },
        { id: 'laminadora', nome: 'Laminadora' },
        { id: 'estoque', nome: 'Estoque' }
    ];

    const handleSalvar = () => {
        if (!novoUsuario.email || !novoUsuario.nome) {
            toast.error('Preencha email e nome');
            return;
        }

        if (editando) {
            atualizarMutation.mutate({ id: editando.id, data: novoUsuario });
        } else {
            criarMutation.mutate(novoUsuario);
        }
    };

    const handleEditar = (permissao) => {
        setEditando(permissao);
        setNovoUsuario({
            email: permissao.email,
            nome: permissao.nome,
            setores_liberados: permissao.setores_liberados || []
        });
        setShowDialog(true);
    };

    const toggleSetor = (setorId) => {
        setNovoUsuario(prev => ({
            ...prev,
            setores_liberados: prev.setores_liberados.includes(setorId)
                ? prev.setores_liberados.filter(s => s !== setorId)
                : [...prev.setores_liberados, setorId]
        }));
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!user || user.role !== 'admin') {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center shadow-lg">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Lock className="w-8 h-8 text-red-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">Acesso Restrito</h2>
                    <p className="text-muted-foreground">
                        Apenas gerentes podem acessar esta página.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background p-6">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
                            <Shield className="w-8 h-8 text-primary" />
                            Gerenciar Acessos
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Controle quem pode acessar cada setor do sistema
                        </p>
                    </div>
                    <Button onClick={() => {
                        setEditando(null);
                        setNovoUsuario({ email: '', nome: '', setores_liberados: [] });
                        setShowDialog(true);
                    }} className="bg-primary">
                        <Plus className="w-4 h-4 mr-2" /> Adicionar Usuário
                    </Button>
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center p-12">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {permissoes.map(permissao => (
                            <div key={permissao.id} className="bg-card border border-border rounded-xl p-6">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <h3 className="text-lg font-semibold text-foreground">{permissao.nome}</h3>
                                        <p className="text-sm text-muted-foreground">{permissao.email}</p>
                                        <div className="flex flex-wrap gap-2 mt-3">
                                            {permissao.setores_liberados?.length > 0 ? (
                                                permissao.setores_liberados.map(setor => (
                                                    <span key={setor} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
                                                        {setores.find(s => s.id === setor)?.nome || setor}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-xs text-muted-foreground">Nenhum setor liberado</span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button onClick={() => handleEditar(permissao)} variant="outline" size="sm">
                                            <Edit className="w-4 h-4" />
                                        </Button>
                                        <Button 
                                            onClick={() => {
                                                if (confirm('Remover acesso deste usuário?')) {
                                                    excluirMutation.mutate(permissao.id);
                                                }
                                            }}
                                            variant="outline" 
                                            size="sm"
                                            className="text-red-600 hover:text-red-700"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {permissoes.length === 0 && (
                            <div className="text-center p-12 bg-card border border-border rounded-xl">
                                <Shield className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                                <p className="text-muted-foreground">Nenhum usuário com permissões cadastrado</p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <Dialog open={showDialog} onOpenChange={(open) => {
                setShowDialog(open);
                if (!open) {
                    setEditando(null);
                    setNovoUsuario({ email: '', nome: '', setores_liberados: [] });
                }
            }}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editando ? 'Editar Permissões' : 'Adicionar Usuário'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div>
                            <label className="text-sm font-medium">Nome</label>
                            <Input
                                value={novoUsuario.nome}
                                onChange={(e) => setNovoUsuario({ ...novoUsuario, nome: e.target.value })}
                                placeholder="Nome do funcionário"
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium">Email</label>
                            <Input
                                type="email"
                                value={novoUsuario.email}
                                onChange={(e) => setNovoUsuario({ ...novoUsuario, email: e.target.value })}
                                placeholder="email@brasnile.com.br"
                                disabled={!!editando}
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium mb-3 block">Setores Liberados</label>
                            <div className="space-y-2">
                                {setores.map(setor => (
                                    <div key={setor.id} className="flex items-center gap-2">
                                        <Checkbox
                                            checked={novoUsuario.setores_liberados.includes(setor.id)}
                                            onCheckedChange={() => toggleSetor(setor.id)}
                                        />
                                        <label className="text-sm">{setor.nome}</label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowDialog(false)}>
                            Cancelar
                        </Button>
                        <Button onClick={handleSalvar} disabled={criarMutation.isPending || atualizarMutation.isPending}>
                            {(criarMutation.isPending || atualizarMutation.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Salvar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}