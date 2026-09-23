import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Loader2, UserRound, PenLine } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Capitaliza cada palavra: "ruan ribeiro" -> "Ruan Ribeiro"
export const capitalizarNome = (valor) =>
    String(valor || '')
        .trim()
        .replace(/\s+/g, ' ')
        .split(' ')
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');

export default function ModalPreencherNome({ onNomeAtualizado, modoPreview = false, aberto = false, onFechar }) {
    const [pedidoAtivo, setPedidoAtivo] = useState(false);
    const [preenchido, setPreenchido] = useState(true);
    const [nome, setNome] = useState('');
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState('');
    const [prazo, setPrazo] = useState(null);

    // No modo normal, monitora o pedido do admin a cada 10s até o usuário preencher
    useEffect(() => {
        if (modoPreview) return;
        const verificar = async () => {
            try {
                const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
                if (!usuarioLogado?.id) return;
                const configs = await base44.entities.ConfigSistema.list();
                const ativo = configs.length > 0 && configs[0].pedir_nomes === true;
                setPedidoAtivo(ativo);
                setPrazo(ativo ? (configs[0].pedir_nomes_inicio || null) : null);
                if (!ativo) {
                    setPreenchido(true);
                    return;
                }
                const res = await base44.functions.invoke('salvarMeuNome', {
                    loginUsuarioId: usuarioLogado.id,
                });
                setPreenchido(res.data?.nome_preenchido === true);
                if (res.data?.nome_preenchido !== true && res.data?.nome_completo) {
                    setNome(res.data.nome_completo);
                }
            } catch (e) {
                // silencioso
            }
        };
        verificar();
        const t = setInterval(verificar, 10000);
        return () => clearInterval(t);
    }, [modoPreview]);

    const abrir = modoPreview ? aberto : (pedidoAtivo && !preenchido);

    const nomeFinal = capitalizarNome(nome);

    // Prazo final para preencher: 2 dias apos o envio do pedido
    const prazoFinal = prazo
        ? format(new Date(new Date(prazo).getTime() + 2 * 24 * 60 * 60 * 1000), 'dd/MM', { locale: ptBR })
        : null;

    const handleSalvar = async () => {
        setErro('');
        if (nomeFinal.length < 2) {
            setErro('Digite seu nome (mínimo 2 letras).');
            return;
        }
        if (modoPreview) {
            onFechar?.();
            return;
        }
        setSalvando(true);
        try {
            const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
            const res = await base44.functions.invoke('salvarMeuNome', {
                loginUsuarioId: usuarioLogado.id,
                nome: nomeFinal,
            });
            usuarioLogado.nome_completo = res.data?.nome_completo || nomeFinal;
            localStorage.setItem('usuarioLogado', JSON.stringify(usuarioLogado));
            setPreenchido(true);
            onNomeAtualizado?.();
        } catch (e) {
            setErro('Erro ao salvar. Tente novamente.');
        }
        setSalvando(false);
    };

    return (
        <Dialog
            open={abrir}
            onOpenChange={(o) => {
                if (modoPreview && !o) onFechar?.();
            }}
        >
            <DialogContent
                className={`max-w-sm ${!modoPreview ? '[&>button]:hidden' : ''}`}
                onInteractOutside={(e) => !modoPreview && e.preventDefault()}
                onEscapeKeyDown={(e) => !modoPreview && e.preventDefault()}
            >
                <DialogHeader>
                    <div className="mx-auto mb-2 w-14 h-14 rounded-full bg-indigo-100 border-2 border-indigo-200 flex items-center justify-center">
                        <UserRound className="w-7 h-7 text-indigo-600" />
                    </div>
                    <DialogTitle className="text-center">
                        {modoPreview ? 'Pré-visualização do pedido' : 'Confirme seu nome'}
                    </DialogTitle>
                    <DialogDescription className="text-center">
                        O administrador pediu que cada usuário registre o seu nome próprio.
                        Ele ficará visível no seu perfil, no canto inferior esquerdo, e na lista de online.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3 py-2">
                    <div className="relative">
                        <PenLine className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <Input
                            value={nome}
                            onChange={(e) => setNome(e.target.value)}
                            placeholder="Ex: Ruan Ribeiro"
                            className="pl-9 h-11 text-base"
                            autoFocus
                        />
                    </div>

                    {nome.trim() !== '' && (
                        <div className="text-center text-sm bg-slate-100 rounded-lg px-3 py-2">
                            <span className="text-slate-500">Vai aparecer como: </span>
                            <span className="font-bold text-slate-900">{nomeFinal}</span>
                        </div>
                    )}

                    {erro && <p className="text-sm text-red-600 text-center">{erro}</p>}

                    <Button
                        onClick={handleSalvar}
                        disabled={salvando}
                        className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                    >
                        {salvando ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Salvando...
                            </>
                        ) : (
                            modoPreview ? 'Salvar (pré-visualização)' : 'Salvar meu nome'
                        )}
                    </Button>

                    <p className="text-xs text-center text-red-600 font-medium">
                        ⚠️ Quem não preencher o nome em até 2 dias terá o usuário excluído do sistema
                        {prazoFinal ? ` (até ${prazoFinal})` : ''}.
                    </p>
                </div>
            </DialogContent>
        </Dialog>
    );
}