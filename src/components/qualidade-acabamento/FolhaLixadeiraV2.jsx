import React from 'react';

// Horários agrupados por bloco (cada bloco = 1 hora com 4 sub-linhas)
const BLOCOS_DIA = [
  '07:30', '09:30', '11:30', '13:30', '14:30', '15:30', '16:30',
];
const BLOCOS_NOITE = [
  '17:30', '19:30', '20:30', '21:30', '23:30', '00:30', '01:30', '02:05',
];

// Sub-linhas por bloco
const SUB_LINHAS = ['Lix.1', 'CH2', 'CH3', 'CAL.1'];

// Cada bloco tem: produto, pedido (compartilhados), e medidas por sub-linha
function initBlocos(turno) {
  const horas = turno === 'noite' ? BLOCOS_NOITE : BLOCOS_DIA;
  return horas.map(hora => ({
    hora,
    produto: '',
    pedido: '',
    sublinhas: SUB_LINHAS.map(maquina => ({
      maquina,
      esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', umidade: '',
    })),
  }));
}

// Detecta se registros já estão no formato novo (blocos) ou no formato antigo (flat)
function isFormatoNovo(registros) {
  return registros && registros.length > 0 && registros[0].sublinhas !== undefined;
}

export default function FolhaLixadeiraV2({ registros, onChange, readOnly = false, turno = 'dia', celulasEditadas = [], onCelulaEditada }) {
  // Se não tem registros ou está no formato antigo (arquivo morto), usa formato antigo para exibir
  const formatoNovo = isFormatoNovo(registros);

  // Para folhas novas (sem registros), inicia no formato novo
  const blocos = formatoNovo
    ? registros
    : (registros && registros.length > 0)
      ? null // formato antigo — renderiza tabela legada
      : initBlocos(turno);

  const updateBloco = (bIdx, field, val) => {
    const updated = blocos.map((b, i) => i === bIdx ? { ...b, [field]: val } : b);
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${bIdx}:${field}`);
  };

  const updateSublinha = (bIdx, sIdx, field, val) => {
    const updated = blocos.map((b, i) => {
      if (i !== bIdx) return b;
      const novasSubs = b.sublinhas.map((s, j) => j === sIdx ? { ...s, [field]: val } : s);
      return { ...b, sublinhas: novasSubs };
    });
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${bIdx}:${sIdx}:${field}`);
  };

  const inp = (val, onChange, editada = false) => (
    <input
      value={val ?? ''}
      onChange={e => !readOnly && onChange(e.target.value)}
      readOnly={readOnly}
      className={`w-full h-6 text-[11px] border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 ${editada ? 'bg-yellow-200' : 'bg-transparent'}`}
    />
  );

  const inpGrow = (val, onChange, editada = false) => (
    <input
      value={val ?? ''}
      onChange={e => !readOnly && onChange(e.target.value)}
      readOnly={readOnly}
      size={Math.max(8, (val ?? '').length + 1)}
      className={`h-6 text-[11px] border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 w-full ${editada ? 'bg-yellow-200' : 'bg-transparent'}`}
    />
  );

  // ---- FORMATO ANTIGO (arquivo morto com dados flat) ----
  if (!blocos) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-400 px-2 py-1 w-14">Horas</th>
              <th className="border border-slate-400 px-2 py-1 w-16">Máquina</th>
              <th className="border border-slate-400 px-2 py-1 min-w-[80px]">Produto</th>
              <th className="border border-slate-400 px-2 py-1 min-w-[80px]">Pedido</th>
              <th className="border border-slate-400 px-2 py-1 w-16">Esp. 1</th>
              <th className="border border-slate-400 px-2 py-1 w-16">Esp. 2</th>
              <th className="border border-slate-400 px-2 py-1 w-16">Esp. 3</th>
              <th className="border border-slate-400 px-2 py-1 w-16">Esp. 4</th>
              <th className="border border-slate-400 px-2 py-1 w-16">Esp. 5</th>
              <th className="border border-slate-400 px-2 py-1 w-20">Umidade %</th>
            </tr>
          </thead>
          <tbody>
            {registros.map((row, idx) => (
              <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                <td className="border border-slate-400 text-center font-medium py-0.5">{row.hora}</td>
                <td className="border border-slate-400 text-center py-0.5 font-medium">{row.maquina}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.produto}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.pedido}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.esp1}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.esp2}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.esp3}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.esp4}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.esp5}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.umidade}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // ---- FORMATO NOVO (blocos com sub-linhas) ----
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 w-14 text-center" rowSpan={2}>Horas</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center" rowSpan={2}>Máq.</th>
            <th className="border border-slate-400 px-1 py-1 min-w-[90px] text-center" rowSpan={2}>Produto</th>
            <th className="border border-slate-400 px-1 py-1 min-w-[70px] text-center" rowSpan={2}>Pedido</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-blue-50" colSpan={6}>Espessuras (mm)</th>
            <th className="border border-slate-400 px-1 py-1 w-16 text-center" rowSpan={2}>Umidade %</th>
          </tr>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 w-14 bg-blue-50">Esp. 1</th>
            <th className="border border-slate-400 px-1 py-1 w-14 bg-blue-50">Esp. 2</th>
            <th className="border border-slate-400 px-1 py-1 w-14 bg-blue-50">Esp. 3</th>
            <th className="border border-slate-400 px-1 py-1 w-14 bg-blue-50">Esp. 4</th>
            <th className="border border-slate-400 px-1 py-1 w-14 bg-blue-50">Esp. 5</th>
            <th className="border border-slate-400 px-1 py-1 w-14 bg-blue-50">Esp. 6</th>
          </tr>
        </thead>
        <tbody>
          {blocos.map((bloco, bIdx) => (
            bloco.sublinhas.map((sub, sIdx) => {
              const isFirst = sIdx === 0;
              const rowSpan = bloco.sublinhas.length;
              const isLix1 = sub.maquina === 'Lix.1';
              const bgRow = bIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40';
              const editadaProd = celulasEditadas.includes(`${bIdx}:produto`);
              const editadaPed = celulasEditadas.includes(`${bIdx}:pedido`);
              return (
                <tr key={`${bIdx}-${sIdx}`} className={bgRow}>
                  {isFirst && (
                    <>
                      <td className="border border-slate-400 text-center font-bold py-0.5 bg-slate-100 align-middle" rowSpan={rowSpan}>
                        {bloco.hora}
                      </td>
                    </>
                  )}
                  <td className={`border border-slate-400 text-center font-semibold py-0.5 px-1 ${isLix1 ? 'text-blue-700' : 'text-slate-600'}`}>
                    {sub.maquina}
                  </td>
                  {isFirst && (
                    <>
                      <td className="border border-slate-400 p-0 align-middle" rowSpan={rowSpan}>
                        {inpGrow(bloco.produto, v => updateBloco(bIdx, 'produto', v), editadaProd)}
                      </td>
                      <td className="border border-slate-400 p-0 align-middle" rowSpan={rowSpan}>
                        {inpGrow(bloco.pedido, v => updateBloco(bIdx, 'pedido', v), editadaPed)}
                      </td>
                    </>
                  )}
                  <td className="border border-slate-400 p-0">{inp(sub.esp1, v => updateSublinha(bIdx, sIdx, 'esp1', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp1`))}</td>
                  <td className="border border-slate-400 p-0">{inp(sub.esp2, v => updateSublinha(bIdx, sIdx, 'esp2', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp2`))}</td>
                  <td className="border border-slate-400 p-0">{inp(sub.esp3, v => updateSublinha(bIdx, sIdx, 'esp3', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp3`))}</td>
                  <td className="border border-slate-400 p-0">{inp(sub.esp4, v => updateSublinha(bIdx, sIdx, 'esp4', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp4`))}</td>
                  <td className="border border-slate-400 p-0">{inp(sub.esp5, v => updateSublinha(bIdx, sIdx, 'esp5', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp5`))}</td>
                  <td className="border border-slate-400 p-0">{inp(sub.esp6, v => updateSublinha(bIdx, sIdx, 'esp6', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp6`))}</td>
                  <td className="border border-slate-400 p-0">{inp(sub.umidade, v => updateSublinha(bIdx, sIdx, 'umidade', v), celulasEditadas.includes(`${bIdx}:${sIdx}:umidade`))}</td>
                </tr>
              );
            })
          ))}
        </tbody>
      </table>
    </div>
  );
}