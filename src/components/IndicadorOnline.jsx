import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Users } from 'lucide-react';

export default function IndicadorOnline({ collapsed }) {
  const [online, setOnline] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [showList, setShowList] = useState(false);
  const timerRef = useRef(null);

  const atualizar = async () => {
    try {
      const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
      if (!usuarioLogado?.id) return;
      const res = await base44.functions.invoke('atualizarPresenca', { loginUsuarioId: usuarioLogado.id });
      setOnline(res.data?.online ?? 0);
      setUsuarios(res.data?.usuarios ?? []);
    } catch (e) {
      // silencioso — não atrapalha a UI
    }
  };

  useEffect(() => {
    atualizar();
    timerRef.current = setInterval(atualizar, 60000);
    return () => clearInterval(timerRef.current);
  }, []);

  if (online === null) {
    return collapsed ? (
      <div className="flex justify-center py-1">
        <div className="w-2 h-2 rounded-full bg-slate-300" />
      </div>
    ) : (
      <div className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-400">
        <div className="w-2 h-2 rounded-full bg-slate-300" />
        Verificando online...
      </div>
    );
  }

  return (
    <div
      className={`relative ${collapsed ? 'flex justify-center' : ''}`}
      onMouseEnter={() => setShowList(true)}
      onMouseLeave={() => setShowList(false)}
    >
      <div
        className={`flex items-center gap-2 ${collapsed ? 'justify-center p-2' : 'px-3 py-1.5'} rounded-lg bg-green-50 border border-green-200 cursor-default`}
        title={`${online} pessoa(s) online no sistema`}
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
        </span>
        {!collapsed && (
          <span className="text-xs font-semibold text-green-700">
            {online} online
          </span>
        )}
      </div>

      {showList && !collapsed && usuarios.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white border border-slate-200 rounded-lg shadow-lg p-2 max-h-60 overflow-y-auto">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1 px-1">
            Online agora
          </div>
          {usuarios.map((u, i) => (
            <div key={i} className="flex items-center gap-2 px-1 py-1 text-xs text-slate-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
              <span className="truncate">{u.nome}</span>
              {u.tipo === 'admin' && <span className="ml-auto text-[9px] text-purple-600 font-semibold">Admin</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}