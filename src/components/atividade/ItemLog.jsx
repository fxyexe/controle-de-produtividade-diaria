import React, { useState } from 'react';
import { ChevronDown, ChevronRight, FileText, LogIn, Pencil, CheckCircle2, Trash2 } from 'lucide-react';

const ESTILO_ACAO = {
  login: { rotulo: 'Entrou', classes: 'bg-slate-100 text-slate-700 border-slate-300', Icone: LogIn },
  criacao: { rotulo: 'Criou', classes: 'bg-blue-100 text-blue-700 border-blue-300', Icone: FileText },
  edicao: { rotulo: 'Preencheu', classes: 'bg-amber-100 text-amber-800 border-amber-300', Icone: Pencil },
  finalizacao: { rotulo: 'Finalizou', classes: 'bg-emerald-100 text-emerald-700 border-emerald-300', Icone: CheckCircle2 },
  exclusao: { rotulo: 'Excluiu', classes: 'bg-red-100 text-red-700 border-red-300', Icone: Trash2 },
};

function formatarData(valor) {
  if (!valor || typeof valor !== 'string') return '';
  const partes = valor.slice(0, 10).split('-');
  if (partes.length !== 3) return valor;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

export default function ItemLog({ log }) {
  const [aberto, setAberto] = useState(false);
  const estilo = ESTILO_ACAO[log.acao] || ESTILO_ACAO.edicao;
  const Icone = estilo.Icone;
  const campos = Array.isArray(log.campos) ? log.campos : [];

  return (
    <div className="border border-border rounded-lg bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-semibold ${estilo.classes}`}>
          <Icone className="w-3 h-3" />
          {estilo.rotulo}
        </span>
        <span className="text-sm font-semibold text-foreground">{log.nome_completo || log.usuario || 'Sistema'}</span>
        {log.usuario && <span className="text-xs text-muted-foreground">@{log.usuario}</span>}
        <span className="text-xs text-muted-foreground ml-auto tabular-nums">
          {formatarData(log.data)}{log.hora ? ` às ${log.hora}` : ''}
        </span>
      </div>

      <p className="text-sm text-foreground mt-1.5">{log.resumo || '—'}</p>
      {log.referencia && (
        <p className="text-xs text-muted-foreground mt-0.5">{log.referencia}</p>
      )}

      {campos.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setAberto(!aberto)}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900"
          >
            {aberto ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            {aberto ? 'Ocultar o que foi preenchido' : `Ver o que foi preenchido (${campos.length})`}
          </button>

          {aberto && (
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1 border-t border-border pt-2">
              {campos.map((c, i) => (
                <div key={`${c.campo}-${i}`} className="text-xs flex gap-1">
                  <span className="text-muted-foreground shrink-0">{c.campo}:</span>
                  <span className="text-foreground font-medium break-words">{c.valor}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}