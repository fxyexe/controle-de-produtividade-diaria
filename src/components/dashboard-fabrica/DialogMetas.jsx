import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Target, Loader2 } from 'lucide-react';

export default function DialogMetas({ open, onOpenChange, equipes, metasAtuais, onSalvar }) {
    const [valores, setValores] = useState({});
    const [salvando, setSalvando] = useState(false);

    useEffect(() => {
        if (open) {
            const init = {};
            equipes.forEach(eq => { init[eq] = metasAtuais[eq] ? String(metasAtuais[eq]) : ''; });
            setValores(init);
        }
    }, [open, equipes, metasAtuais]);

    const handleSalvar = async () => {
        setSalvando(true);
        try {
            await onSalvar(valores);
            onOpenChange(false);
        } finally {
            setSalvando(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl bg-slate-900 border-slate-700 text-white">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-white">
                        <Target className="w-5 h-5 text-amber-400" />
                        Metas de Produção por Equipe
                    </DialogTitle>
                </DialogHeader>
                <p className="text-sm text-slate-400">
                    Defina a meta de peças do turno para cada equipe. As metas alimentam o ranking (coroas de ouro, prata e bronze) e as barras de progresso do painel.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[50vh] overflow-y-auto mt-2">
                    {equipes.map(eq => (
                        <div key={eq} className="rounded-lg border border-slate-700 p-3">
                            <label className="text-xs font-bold text-slate-300">Equipe {eq}</label>
                            <Input
                                type="number"
                                min="0"
                                value={valores[eq] ?? ''}
                                onChange={(e) => setValores(v => ({ ...v, [eq]: e.target.value }))}
                                placeholder="Meta (peças)"
                                className="mt-1 bg-slate-800 border-slate-600 text-white"
                            />
                        </div>
                    ))}
                </div>
                <DialogFooter className="mt-2">
                    <Button variant="outline" onClick={() => onOpenChange(false)} className="border-slate-700 bg-transparent text-slate-300 hover:bg-slate-800">
                        Cancelar
                    </Button>
                    <Button onClick={handleSalvar} disabled={salvando} className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700">
                        {salvando && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        Salvar Metas
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}