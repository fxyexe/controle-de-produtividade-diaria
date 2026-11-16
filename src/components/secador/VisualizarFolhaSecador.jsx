import React from 'react';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatarM3 } from '@/components/secador/etiquetaDados';
import { HORARIOS } from '@/components/secador/horariosTurno';

const COLUNAS = [
  { rotulo: 'Espécie', campo: 'especie' },
  { rotulo: '% Umidade', campo: 'umidade' },
  { rotulo: 'Espessura', campo: 'espessura' },
  { rotulo: 'Comprimento', campo: 'comprimento' },
  { rotulo: 'Largura', campo: 'largura' },
  { rotulo: 'Nº Folhas Altura', campo: 'num_folhas_altura' },
  { rotulo: 'Desconto 50%', campo: 'desconto' },
  { rotulo: 'M³', campo: 'm3' },
];

const valor = (v) => (v === null || v === undefined || v === '' ? '—' : String(v).replace('.', ','));

function Campo({ rotulo, conteudo }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{rotulo}</div>
      <div className="text-sm font-semibold text-slate-800">{conteudo}</div>
    </div>
  );
}

export default function VisualizarFolhaSecador({ folha, onFechar }) {
  if (!folha) return null;
  const itens = folha.itens || [];
  const total = folha.total_m3 ?? itens.reduce((acc, item) => acc + (Number(item.m3) || 0), 0);
  const horario = HORARIOS[folha.equipe] || { inicio: '', fim: '' };

  return (
    <Dialog open={!!folha} onOpenChange={(aberto) => { if (!aberto) onFechar(); }}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Folha de produção — {folha.secador} · Equipe {folha.equipe}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <Campo rotulo="Data" conteudo={folha.data ? format(new Date(`${folha.data}T12:00`), 'dd/MM/yyyy') : '—'} />
          <Campo rotulo="Turno" conteudo={folha.turno ? `Turno ${folha.turno}` : '—'} />
          <Campo rotulo="Horário" conteudo={horario.inicio ? `${horario.inicio} — ${horario.fim}` : '—'} />
          <Campo rotulo="Operador" conteudo={folha.operador || '—'} />
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-slate-100">
              <tr>
                {COLUNAS.map((c) => (
                  <th key={c.campo} className="border border-slate-200 px-2 py-2 font-semibold text-slate-700 text-center">
                    {c.rotulo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {itens.length === 0 ? (
                <tr>
                  <td colSpan={COLUNAS.length} className="px-2 py-6 text-center text-slate-400">
                    Nenhum item registrado.
                  </td>
                </tr>
              ) : (
                itens.map((item, idx) => (
                  <tr key={idx} className="odd:bg-white even:bg-slate-50">
                    {COLUNAS.map((c) => (
                      <td key={c.campo} className={`border border-slate-200 px-2 py-1.5 ${c.campo === 'especie' ? 'text-left' : 'text-center'}`}>
                        {valor(item[c.campo])}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="text-right text-base font-bold text-slate-800">
          Total da Produção: {formatarM3(total)} M³
        </div>
      </DialogContent>
    </Dialog>
  );
}