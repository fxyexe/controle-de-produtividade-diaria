import React from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function CabecalhoPdfSecador({ folha }) {
  const dataFmt = folha?.data ? format(new Date(folha.data + 'T12:00:00'), 'dd/MM/yyyy', { locale: ptBR }) : '';
  const turno = folha?.turno === 'noite' ? 'Noite' : 'Dia';
  return (
    <div className="bg-white border border-slate-300 rounded-xl p-4 mb-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d6b3cd22b_image.png"
            alt="Brasnile Industrial LTDA"
            className="h-14 object-contain"
          />
          <div>
            <p className="text-base font-bold text-slate-900">
              {(folha?.data || '') >= '2026-09-24' ? 'CONTROLE DE QUALIDADE SECADOR' : 'CONTROLE DE QUALIDADE — SECADOR'}
            </p>
            {(folha?.data || '') < '2026-09-24' && (
              <p className="text-sm text-slate-600 font-medium">Folha de Conferência</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-center">
            <p className="text-[10px] font-medium text-slate-500 uppercase">Secador</p>
            <p className="text-base font-bold text-blue-700">{folha?.secador || '—'}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] font-medium text-slate-500 uppercase">Turno</p>
            <p className="text-base font-bold text-amber-700">{turno}</p>
          </div>
          <div className="bg-slate-50 px-4 py-2 rounded-lg border border-slate-200">
            <p className="text-[10px] font-medium text-slate-500 uppercase mb-0.5">Data</p>
            <p className="text-lg font-bold text-slate-800">{dataFmt}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-900 font-semibold">
              {(folha?.data || '') >= '2026-09-24' ? 'RQ-05 · Revisão: 07 · Data: 24/09/2026 · Aprovado: Tayrine' : 'RQ-05 · Revisão: 06 · Data: 14/08/2024 · Aprovado: Tayrine'}
            </p>
            <p className="text-[10px] text-slate-900">Inspetor: {folha?.nome_inspector || '—'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}