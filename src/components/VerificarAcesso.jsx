import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, Lock, Mail, Phone } from 'lucide-react';
import { secadorPorUsuario } from '@/components/secador/secadorUsuario';

export default function VerificarAcesso({ setor, children }) {
    const [user, setUser] = useState(null);
    const [permissao, setPermissao] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const verificar = async () => {
            try {
                // Verificar login via localStorage (sistema próprio)
                const usuarioLogado = localStorage.getItem('usuarioLogado');
                if (usuarioLogado) {
                    const userData = JSON.parse(usuarioLogado);
                    setUser({ ...userData, role: userData.tipo === 'admin' ? 'admin' : 'user' });
                    if (userData.tipo === 'admin') {
                        setLoading(false);
                        return;
                    }
                    // Todos os tipos (apontador, encarregados) usam setores_permitidos
                    const setoresPermitidos = userData.setores_permitidos || [];
                    // Conta de secador (INDUMEC, OMECO 01/02, FEZER) sempre entra no secador
                    const secadorDoUsuario = secadorPorUsuario(userData.secador_vinculado) || secadorPorUsuario(userData.usuario);
                    const liberadoPeloSecador = setor === 'secador' && !!secadorDoUsuario;
                    if (!setor || setoresPermitidos.includes(setor) || liberadoPeloSecador) {
                        setPermissao({ setores_liberados: setoresPermitidos });
                    } else {
                        setPermissao(null);
                    }
                    setLoading(false);
                    return;
                }

                // Fallback: verificar autenticação base44
                const userData = await base44.auth.me();
                setUser(userData);

                if (userData.role === 'admin') {
                    setLoading(false);
                    return;
                }

                const permissoes = await base44.entities.PermissaoUsuario.filter({ email: userData.email });
                if (permissoes.length > 0) {
                    setPermissao(permissoes[0]);
                } else {
                    setPermissao(null);
                }
            } catch (error) {
                setUser(null);
            }
            setLoading(false);
        };

        verificar();
    }, [setor]);

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!user || (!permissao && user.role !== 'admin')) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <div className="max-w-lg w-full bg-card border border-border rounded-2xl p-8 text-center shadow-lg">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Lock className="w-8 h-8 text-red-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-foreground mb-3">Acesso Restrito</h2>
                    <p className="text-muted-foreground mb-6">
                        Este sistema é exclusivo para funcionários da <strong>BRASNILE INDUSTRIAL LTDA</strong>.
                    </p>
                    <div className="bg-muted/30 rounded-lg p-4 space-y-3">
                        <p className="text-sm text-muted-foreground">
                            Para solicitar acesso, entre em contato:
                        </p>
                        <div className="flex items-center justify-center gap-2 text-sm">
                            <Phone className="w-4 h-4 text-primary" />
                            <a href="tel:+5547997706959" className="text-primary hover:underline font-medium">
                                (47) 99770-6959
                            </a>
                        </div>
                        <div className="flex items-center justify-center gap-2 text-sm">
                            <Mail className="w-4 h-4 text-primary" />
                            <a href="mailto:ruan@brasnile.com.br" className="text-primary hover:underline font-medium">
                                ruan@brasnile.com.br
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (user.role !== 'admin' && setor && !permissao?.setores_liberados?.includes(setor)) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center shadow-lg">
                    <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Lock className="w-8 h-8 text-orange-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">Sem Permissão</h2>
                    <p className="text-muted-foreground">
                        Apenas pessoas autorizadas podem acessar esta página.
                    </p>
                </div>
            </div>
        );
    }

    return <React.Fragment>{children}</React.Fragment>;
}