import React, { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { inscreverUsuariosOnline, setContextoVisualizacao } from '@/lib/presenca';

const tagPorTipo = (tipo) => {
  if (tipo === 'admin') return '[IT Developer]';
  if (tipo === 'encarregado_qualidade') return '[Enc. Qualidade]';
  if (tipo === 'encarregado_producao') return '[Enc. Produção]';
  return '[Apontador]';
};

export default function AvisoVisualizacao({ folhaId }) {
  const [usuarios, setUsuarios] = useState([]);
  const [meuId, setMeuId] = useState(null);

  // Anuncia o que este usuário está visualizando (limpa ao sair da folha)
  useEffect(() => {
    setContextoVisualizacao(folhaId ? `acabamento:${folhaId}` : '');
    return () => setContextoVisualizacao('');
  }, [folhaId]);

  // Recebe a lista atualizada a cada heartbeat da sidebar
  useEffect(() => {
    const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
    setMeuId(usuarioLogado?.id || null);
    return inscreverUsuariosOnline(setUsuarios);
  }, []);

  if (!folhaId) return null;

  const contexto = `acabamento:${folhaId}`;
  const outros = usuarios.filter(u => u.visualizando === contexto && u.id !== meuId);

  if (outros.length === 0) return null;

  return (
    <div className="print:hidden flex items-center gap-2 flex-wrap mt-2 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200">
      <Eye className="w-3.5 h-3.5 text-blue-600 shrink-0" />
      <span className="text-[11px] font-semibold text-blue-800">Vendo esta folha agora:</span>
      {outros.map(u => (
        <span key={u.id}
          className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-blue-200 text-slate-700 whitespace-nowrap">
          <span className="text-blue-600 font-mono">{tagPorTipo(u.tipo)}</span> {u.nome}
        </span>
      ))}
    </div>
  );
}