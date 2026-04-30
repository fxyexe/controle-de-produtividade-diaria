import React from 'react';

const BLOCOS_DIA = [
  { hora: '07:30', horaSub: '07:40' },
  { hora: '09:30', horaSub: '09:40' },
  { hora: '11:30', horaSub: '11:40' },
  { hora: '13:30', horaSub: '13:40' },
  { hora: '14:30', horaSub: '14:40' },
  { hora: '15:30', horaSub: '15:40' },
  { hora: '16:30', horaSub: '16:40' },
];

const BLOCOS_NOITE = [
  { hora: '17:30', horaSub: '17:40' },
  { hora: '19:30', horaSub: '19:35' },
  { hora: '20:30', horaSub: '20:35' },
  { hora: '21:30', horaSub: '21:35' },
  { hora: '23:30', horaSub: '23:35' },
  { hora: '00:30', horaSub: '00:35' },
  { hora: '01:30', horaSub: '01:35' },
];

const MAQUINAS = ['Lix.1', 'Lix.2( )', 'CAL.( )'];

function initChapas() {
  return [{ ch: 'CH1' }, { ch: 'CH2' }, { ch: 'CH3' }];
}

function initBlocos(turno) {
  const lista = turno === 'noite' ? BLOCOS_NOITE : BLOCOS_DIA;
  return lista.map(({ hora, horaSub }) => ({
    hora,
    horaSub,
    sublinhas: MAQUINAS.map(maquina => ({
      maquina,
      produto: '',
      pedido: '',
      chapas: [
        { ch: 'CH1', esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', esp6: '', umidade: '', umidade2: '' },
        { ch: 'CH2', esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', esp6: '', umidade: '', umidade2: '' },
        { ch: 'CH3', esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', esp6: '', umidade: '', umidade2: '' },
      ],
    })),
  }));
}

function isFormatoNovo(registros) {
  return registros && registros.length > 0 && registros[0].sublinhas !== undefined
    && registros[0].sublinhas[0]?.chapas !== undefined;
}

export default function FolhaLixadeiraV2({ registros = [], onChange, readOnly = false, turno = 'dia', celulasEditadas = [], onCelulaEditada }) {
  const formatoNovo = isFormatoNovo(registros);
  const blocos = formatoNovo
    ? registros
    : (registros && registros.length > 0)
      ? null
      : initBlocos(turno);

  const inp = (val, onCh, editada = false) => (
    <input
      value={val ?? ''}
      onChange={e => !readOnly && onCh(e.target.value)}
      readOnly={readOnly}
      className={`w-full h-6 text-[11px] border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 ${editada ? 'bg-yellow-200' : 'bg-transparent'}`}
    />
  );

  const updateSub = (bIdx, sIdx, field, val) => {
    const updated = blocos.map((b, i) => {
      if (i !== bIdx) return b;
      const novasSubs = b.sublinhas.map((s, j) => j === sIdx ? { ...s, [field]: val } : s);
      return { ...b, sublinhas: novasSubs };
    });
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${bIdx}:${sIdx}:${field}`);
  };

  const updateChapa = (bIdx, sIdx, cIdx, field, val) => {
    const updated = blocos.map((b, i) => {
      if (i !== bIdx) return b;
      const novasSubs = b.sublinhas.map((s, j) => {
        if (j !== sIdx) return s;
        const novasChapas = (s.chapas || []).map((c, k) => k === cIdx ? { ...c, [field]: val } : c);
        return { ...s, chapas: novasChapas };
      });
      return { ...b, sublinhas: novasSubs };
    });
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${bIdx}:${sIdx}:${cIdx}:${field}`);
  };

  const inpGrow = (val, onCh, editada = false) => (
    <input
      value={val ?? ''}
      onChange={e => !readOnly && onCh(e.target.value)}
      readOnly={readOnly}
      className={`w-full h-full text-[11px] border-0 rounded-none text-center p-1 focus:outline-none focus:ring-1 focus:ring-blue-400 ${editada ? 'bg-yellow-200' : 'bg-transparent'}`}
      style={{ minWidth: 72, display: 'block' }}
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

  // ---- FORMATO NOVO: igual à print ----
  // Estrutura: Horas | (máq) | CH | Produto | Pedido
  // Lix.1: hora própria, rowspan=3 (CH1/CH2/CH3)
  // Lix.2 + CAL: horaSub, rowspan=6

  return (
    <div className="overflow-x-auto">
      <table className="border-collapse text-[11px]" style={{ width: 'max-content', minWidth: '100%' }}>
        <colgroup>
          <col style={{ width: 52 }} />
          <col style={{ width: 60 }} />
          <col style={{ width: 36 }} />
          <col />
          <col />
          <col style={{ width: 44 }} />
          <col style={{ width: 44 }} />
          <col style={{ width: 44 }} />
          <col style={{ width: 44 }} />
          <col style={{ width: 44 }} />
          <col style={{ width: 44 }} />
          <col style={{ width: 52 }} />
          <col style={{ width: 52 }} />
        </colgroup>
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Horas</th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}></th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>CH</th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Produto</th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Pedido</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-blue-50" colSpan={6}>Espessuras (mm)</th>
            <th className="border border-slate-400 px-1 py-1 text-center" colSpan={2}>Umidade %</th>
          </tr>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50 text-[10px]">Esp.1</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50 text-[10px]">Esp.2</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50 text-[10px]">Esp.3</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50 text-[10px]">Esp.4</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50 text-[10px]">Esp.5</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50 text-[10px]">Esp.6</th>
            <th className="border border-slate-400 px-1 py-0.5 text-[10px]">Umid.1</th>
            <th className="border border-slate-400 px-1 py-0.5 text-[10px]">Umid.2</th>
          </tr>
        </thead>
        <tbody>
          {blocos.map((bloco, bIdx) => {
            const bgRow = bIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40';

            return (
              <React.Fragment key={bIdx}>
                {bloco.sublinhas.map((sub, sIdx) => {
                  const chapas = sub.chapas && sub.chapas.length === 3
                    ? sub.chapas
                    : [{ ch: 'CH1' }, { ch: 'CH2' }, { ch: 'CH3' }];

                  const isLix1 = sIdx === 0;
                  const isLix2 = sIdx === 1;
                  const editadaProd = celulasEditadas.includes(`${bIdx}:${sIdx}:produto`);
                  const editadaPed = celulasEditadas.includes(`${bIdx}:${sIdx}:pedido`);

                  return (
                    <React.Fragment key={`${bIdx}-${sIdx}`}>
                      {chapas.map((chapa, cIdx) => {
                        const isFirstChapa = cIdx === 0;

                        return (
                          <tr key={`${bIdx}-${sIdx}-${cIdx}`} className={bgRow} style={{ height: 26 }}>

                            {/* Hora: Lix.1 = rowspan 3 com hora principal; Lix.2 primeira chapa = rowspan 6 com horaSub */}
                            {isFirstChapa && isLix1 && (
                              <td
                                className="border border-slate-400 text-center font-bold py-0.5 bg-slate-100 align-middle text-[11px]"
                                rowSpan={3}
                              >
                                {bloco.hora}
                              </td>
                            )}
                            {isFirstChapa && isLix2 && (
                              <td
                                className="border border-slate-400 text-center font-bold py-0.5 bg-slate-200 align-middle text-slate-600 text-[11px]"
                                rowSpan={6}
                              >
                                {bloco.horaSub}
                              </td>
                            )}

                            {/* Máquina: rowspan=3 por sublinha */}
                            {isFirstChapa && (
                              <td
                                className={`border border-slate-400 text-center font-semibold py-0.5 px-1 text-[10px] align-middle ${isLix1 ? 'text-blue-700' : 'text-slate-600'}`}
                                rowSpan={3}
                              >
                                {sub.maquina}
                              </td>
                            )}

                            {/* CH */}
                            <td className="border border-slate-400 text-center font-medium py-0.5 px-1 text-[10px] bg-slate-50">
                              {chapa.ch}
                            </td>

                            {/* Produto: rowspan=3 por sublinha */}
                            {isFirstChapa && (
                              <td className="border border-slate-400 p-0" rowSpan={3}>
                                <div className="flex items-center justify-center h-full w-full" style={{ minHeight: 78 }}>
                                  {inpGrow(sub.produto, v => updateSub(bIdx, sIdx, 'produto', v), editadaProd)}
                                </div>
                              </td>
                            )}

                            {/* Pedido: rowspan=3 por sublinha */}
                            {isFirstChapa && (
                              <td className="border border-slate-400 p-0" rowSpan={3}>
                                <div className="flex items-center justify-center h-full w-full" style={{ minHeight: 78 }}>
                                  {inpGrow(sub.pedido, v => updateSub(bIdx, sIdx, 'pedido', v), editadaPed)}
                                </div>
                              </td>
                            )}

                            {/* Espessuras e Umidade: individual por chapa */}
                            <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(chapa.esp1 ?? '', v => updateChapa(bIdx, sIdx, cIdx, 'esp1', v), celulasEditadas.includes(`${bIdx}:${sIdx}:${cIdx}:esp1`))}</td>
                            <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(chapa.esp2 ?? '', v => updateChapa(bIdx, sIdx, cIdx, 'esp2', v), celulasEditadas.includes(`${bIdx}:${sIdx}:${cIdx}:esp2`))}</td>
                            <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(chapa.esp3 ?? '', v => updateChapa(bIdx, sIdx, cIdx, 'esp3', v), celulasEditadas.includes(`${bIdx}:${sIdx}:${cIdx}:esp3`))}</td>
                            <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(chapa.esp4 ?? '', v => updateChapa(bIdx, sIdx, cIdx, 'esp4', v), celulasEditadas.includes(`${bIdx}:${sIdx}:${cIdx}:esp4`))}</td>
                            <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(chapa.esp5 ?? '', v => updateChapa(bIdx, sIdx, cIdx, 'esp5', v), celulasEditadas.includes(`${bIdx}:${sIdx}:${cIdx}:esp5`))}</td>
                            <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(chapa.esp6 ?? '', v => updateChapa(bIdx, sIdx, cIdx, 'esp6', v), celulasEditadas.includes(`${bIdx}:${sIdx}:${cIdx}:esp6`))}</td>
                            <td className="border border-slate-400 p-0">{inp(chapa.umidade ?? '', v => updateChapa(bIdx, sIdx, cIdx, 'umidade', v), celulasEditadas.includes(`${bIdx}:${sIdx}:${cIdx}:umidade`))}</td>
                            <td className="border border-slate-400 p-0">{inp(chapa.umidade2 ?? '', v => updateChapa(bIdx, sIdx, cIdx, 'umidade2', v), celulasEditadas.includes(`${bIdx}:${sIdx}:${cIdx}:umidade2`))}</td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}