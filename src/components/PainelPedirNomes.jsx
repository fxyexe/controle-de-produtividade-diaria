import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, UserRoundCog, FlaskConical, Send, CheckCircle2 } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import ModalPreencherNome from './ModalPreencherNome';

export default function PainelPedirNomes({ collapsed }) {
    const [modalAberto, setModalAberto] = useState(false);
    const [previewAberto, setPreviewAberto] = useState(false);
    const [configId, setConfigId] = useState(null);
    const [pedidoAtivo, setPedidoAtivo] = useState(false);
    const [carregando, setCarregando] = useState(false);

    useEffect(() => {
        const carregar = async () => {
            try {
                const configs = await base44.entities.ConfigSistema.list();
                if (configs.length > 0) {
                    setConfigId(configs[0].id);
                    setPedidoAtivo(configs[0].pedir_nomes === true);
                }
            } catch (e) {
                // silencioso
            }
        };
        carregar();
        const t = setInterval(carregar, 10000);
        return () => clearInterval(t);
    }, []);

    const enviarPedido = async () => {
        setCarregando(true);
        try {
            await base44.functions.invoke('enviarPedidoNomes', {});
            setPedidoAtivo(true);
            setModalAberto(false);
        } catch (e) {
            // silencioso
        }
        setCarregando(false);
    };

    const salvarFlag = async (valor) => {
        setCarregando(true);
        try {
            if (configId) {
                await base44.entities.ConfigSistema.update(configId, { pedir_nomes: valor });
            } else {
                const novo = await base44.entities.ConfigSistema.create({ pedir_nomes: valor });
                setConfigId(novo.id);
            }
            setPedidoAtivo(valor);
            setModalAberto(false);
        } catch (e) {
            // silencioso
        }
        setCarregando(false);
    };

    return (
        <>
            <button
                onClick={() => setModalAberto(true)}
                disabled={carregando}
                title={collapsed ? 'Pedir preenchimento de nomes' : ''}
                className={`w-full flex items-center rounded-lg font-medium transition-colors text-sm
                    ${collapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'}
                    ${pedidoAtivo
                        ? 'bg-indigo-400 text-white'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'}
                `}
            >
                {carregando ? (
                    <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                ) : (
                    <UserRoundCog className="w-4 h-4 shrink-0" />
                )}
                {!collapsed && (
                    <span>{carregando ? 'Enviando...' : pedidoAtivo ? 'Pedido de nomes ATIVO' : 'Pedir nomes'}</span>
                )}
            </button>

            <Dialog open={modalAberto} onOpenChange={setModalAberto}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Pedir preenchimento de nomes</DialogTitle>
                        <DialogDescription>
                            Dispara um aviso na tela de todos os usuários pedindo para cada um preencher
                            o seu nome próprio (ex: "ruan ribeiro" vira "Ruan Ribeiro"). O aviso fica na
                            tela até a pessoa preencher. Quem não preencher em até 2 dias terá o
                            usuário excluído do sistema.
                        </DialogDescription>
                    </DialogHeader>

                    {pedidoAtivo && (
                        <div className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-800">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            Pedido ativo — quem não preencher em até 2 dias terá o usuário excluído do sistema.
                        </div>
                    )}

                    <div className="grid gap-3 py-2">
                        {/* Teste: só pra mim */}
                        <button
                            onClick={() => {
                                setModalAberto(false);
                                setPreviewAberto(true);
                            }}
                            className="flex items-start gap-3 p-4 rounded-lg border-2 border-orange-300 bg-orange-50 hover:bg-orange-100 hover:border-orange-400 transition-colors text-left"
                        >
                            <div className="w-10 h-10 rounded-lg bg-orange-500 flex items-center justify-center shrink-0">
                                <FlaskConical className="w-5 h-5 text-white" />
                            </div>
                            <div className="flex-1">
                                <p className="font-semibold text-slate-800">Teste (só pra mim)</p>
                                <p className="text-sm text-slate-500 mt-0.5">
                                    Veja como o pedido vai aparecer antes de enviar para todos.
                                </p>
                            </div>
                        </button>

                        {/* Enviar para todos */}
                        <button
                            onClick={enviarPedido}
                            disabled={carregando}
                            className="flex items-start gap-3 p-4 rounded-lg border-2 border-blue-300 bg-blue-50 hover:bg-blue-100 hover:border-blue-400 transition-colors text-left"
                        >
                            <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
                                <Send className="w-5 h-5 text-white" />
                            </div>
                            <div className="flex-1">
                                <p className="font-semibold text-slate-800">
                                    {pedidoAtivo ? 'Enviar novamente para todos' : 'Enviar para todos'}
                                </p>
                                <p className="text-sm text-slate-500 mt-0.5">
                                    O aviso aparece na tela de todos, que terão 2 dias para preencher o nome.
                                </p>
                            </div>
                        </button>
                    </div>

                    <DialogFooter className="flex-row gap-2">
                        {pedidoAtivo && (
                            <Button
                                variant="outline"
                                onClick={() => salvarFlag(false)}
                                disabled={carregando}
                                className="text-red-600 border-red-300 hover:bg-red-50"
                            >
                                Desativar pedido
                            </Button>
                        )}
                        <Button variant="outline" onClick={() => setModalAberto(false)}>
                            Fechar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Pré-visualização do pedido (só para o admin) */}
            <ModalPreencherNome modoPreview aberto={previewAberto} onFechar={() => setPreviewAberto(false)} />
        </>
    );
}