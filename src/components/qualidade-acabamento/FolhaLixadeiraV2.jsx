import React from 'react';

// Turno dia: blocos simples com uma hora única
const BLOCOS_DIA = [
  '07:30', '09:30', '11:30', '13:30', '14:30', '15:30', '16:30',
];

// Turno noite: Lix.1 tem hora principal, Lix.2+CAL têm hora alternativa
const BLOCOS_NOITE = [
  { hora: '17:30', horaSub: '17:40' },
  { hora: '19:30', horaSub: '19:35' },
  { hora: '20:30', horaSub: '20:35' },
  { hora: '21:30', horaSub: '21:35' },
  { hora: '23:30', horaSub: '23:35' },
  { hora: '00:30', horaSub: '00:35' },
  { hora: '01:30', horaSub: '01:35' },
];

const SUB_LINHAS = ['Lix.1', 'Lix.2( )', 'CAL.( )'];

function initBlocos(turno) {
  if (turno === 'noite') {
    return BLOCOS_NOITE.map(({ hora, horaSub }) => ({
      hora,
      horaSub,
      produto: '',
      pedido: '',
      sublinhas: SUB_LINHAS.map(maquina => ({
        maquina,
        esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', esp6: '', umidade: '',
      })),
    }));
  }
  return BLOCOS_DIA.map(hora => ({
    hora,
    produto: '',
    pedido: '',
    sublinhas: SUB_LINHAS.map(maquina => ({
      maquina,
      esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', esp6: '', umidade: '',
    })),
  }));
}

function isFormatoNovo(registros) {
  return registros && registros.length > 0 && registros[0].sublinhas !== undefined;
}

export default function FolhaLixadeiraV2({ registros, onChange, readOnly = false, turno = 'dia', celulasEditadas = [], onCelulaEditada }) {
  const formatoNovo = isFormatoNovo(registros);

  const blocos = formatoNovo
    ? registros
    : (registros && registros.length > 0)
      ? null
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

  const inp = (val, onCh, editada = false) => (
    <input
      value={val ?? ''}
      onChange={e => !readOnly && onCh(e.target.value)}
      readOnly={readOnly}
      className={`w-full h-6 text-[11px] border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 ${editada ? 'bg-yellow-200' : 'bg-transparent'}`}
    />
  );

  const inpGrow = (val, onCh, editada = false) => (
    <input
      value={val ?? ''}
      onChange={e => !readOnly && onCh(e.target.value)}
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
  // Para noite, Lix.1 aparece com hora principal, Lix.2+CAL aparecem com horaSub
  const isNoite = turno === 'noite' || (blocos[0]?.horaSub !== undefined);

  const cell = "border border-slate-500 px-2 py-0.5 text-center text-[11px]";

  const ReferenciaTables = () => (
    <div className="flex gap-6 mb-4 flex-wrap items-start text-xs">
      {/* PS1-22 */}
      <table className="border-collapse">
        <thead>
          <tr><th colSpan={4} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">Especificações espessura PS1-22</th></tr>
          <tr className="bg-slate-50">
            <th className="border border-slate-500 px-2 py-0.5 text-[11px]">Espessura Nominal</th>
            <th className="border border-slate-500 px-2 py-0.5 text-[11px]">mm</th>
            <th className="border border-slate-500 px-2 py-0.5 text-[11px]">Pol.</th>
            <th className="border border-slate-500 px-2 py-0.5 text-center text-[11px]" colSpan={2}>Tolerância</th>
          </tr>
          <tr className="bg-slate-50">
            <th className="border border-slate-500 px-2 py-0.5 text-[11px]"></th>
            <th className="border border-slate-500 px-2 py-0.5 text-[11px]"></th>
            <th className="border border-slate-500 px-2 py-0.5 text-[11px]"></th>
            <th className="border border-slate-500 px-2 py-0.5 text-[11px]">Mín.</th>
            <th className="border border-slate-500 px-2 py-0.5 text-[11px]">Máx.</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['12', '15/32', '11,2', '12,7'],
            ['15', '19/32', '14,3', '15,9'],
            ['18', '23/32', '17,5', '19,0'],
          ].map(([mm, pol, min, max]) => (
            <tr key={mm}>
              <td className={cell}></td>
              <td className={cell}>{mm}</td>
              <td className={cell}>{pol}</td>
              <td className={cell}>{min}</td>
              <td className={cell}>{max}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* CE4 */}
      <table className="border-collapse">
        <thead>
          <tr><th className="border border-slate-500 px-6 py-1 bg-slate-200 text-center font-bold text-[11px]">Especificações espessura CE4</th></tr>
        </thead>
        <tbody>
          <tr><td className="border border-slate-500 px-8 py-3 text-center font-bold text-[13px]">± 0,7mm</td></tr>
        </tbody>
      </table>

      {/* CE2+ */}
      <table className="border-collapse">
        <thead>
          <tr><th colSpan={3} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">Espessura do painel (EN 315) CE2+</th></tr>
          <tr className="bg-slate-50">
            <th className="border border-slate-500 px-3 py-0.5 text-[11px]"></th>
            <th className="border border-slate-500 px-3 py-0.5 text-center text-[11px]" colSpan={2}>Tolerância (mm)</th>
          </tr>
          <tr className="bg-slate-50">
            <th className="border border-slate-500 px-3 py-0.5 text-[11px]"></th>
            <th className="border border-slate-500 px-3 py-0.5 text-[11px]">Mín.</th>
            <th className="border border-slate-500 px-3 py-0.5 text-[11px]">Máx.</th>
          </tr>
        </thead>
        <tbody>
          {[
            ['9',  '8,33',  '9,47'],
            ['12', '11,24', '12,56'],
            ['15', '14,15', '15,65'],
            ['18', '17,06', '18,74'],
            ['20', '19',    '20,8'],
            ['21', '19,97', '21,83'],
            ['22', '20,94', '22,86'],
            ['24', '22,88', '24,92'],
            ['27', '25,25', '27,81'],
            ['30', '28,1',  '30,9'],
          ].map(([mm, min, max]) => (
            <tr key={mm}>
              <td className={cell}>{mm}</td>
              <td className={cell}>{min}</td>
              <td className={cell}>{max}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="overflow-x-auto">
      <ReferenciaTables />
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
          {blocos.map((bloco, bIdx) => {
            const bgRow = bIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40';
            const editadaProd = celulasEditadas.includes(`${bIdx}:produto`);
            const editadaPed = celulasEditadas.includes(`${bIdx}:pedido`);

            if (isNoite) {
              // No turno noite: Lix.1 tem hora própria, Lix.2+CAL têm horaSub
              const lix1 = bloco.sublinhas[0];
              const subsSeparadas = bloco.sublinhas.slice(1); // Lix.2 e CAL

              return (
                <React.Fragment key={bIdx}>
                  {/* Linha Lix.1 com hora principal */}
                  <tr className={bgRow}>
                    <td className="border border-slate-400 text-center font-bold py-0.5 bg-slate-100 align-middle">
                      {bloco.hora}
                    </td>
                    <td className="border border-slate-400 text-center font-semibold py-0.5 px-1 text-blue-700">
                      {lix1.maquina}
                    </td>
                    <td className="border border-slate-400 p-0 align-middle" rowSpan={1 + subsSeparadas.length}>
                      {inpGrow(bloco.produto, v => updateBloco(bIdx, 'produto', v), editadaProd)}
                    </td>
                    <td className="border border-slate-400 p-0 align-middle" rowSpan={1 + subsSeparadas.length}>
                      {inpGrow(bloco.pedido, v => updateBloco(bIdx, 'pedido', v), editadaPed)}
                    </td>
                    <td className="border border-slate-400 p-0">{inp(lix1.esp1, v => updateSublinha(bIdx, 0, 'esp1', v), celulasEditadas.includes(`${bIdx}:0:esp1`))}</td>
                    <td className="border border-slate-400 p-0">{inp(lix1.esp2, v => updateSublinha(bIdx, 0, 'esp2', v), celulasEditadas.includes(`${bIdx}:0:esp2`))}</td>
                    <td className="border border-slate-400 p-0">{inp(lix1.esp3, v => updateSublinha(bIdx, 0, 'esp3', v), celulasEditadas.includes(`${bIdx}:0:esp3`))}</td>
                    <td className="border border-slate-400 p-0">{inp(lix1.esp4, v => updateSublinha(bIdx, 0, 'esp4', v), celulasEditadas.includes(`${bIdx}:0:esp4`))}</td>
                    <td className="border border-slate-400 p-0">{inp(lix1.esp5, v => updateSublinha(bIdx, 0, 'esp5', v), celulasEditadas.includes(`${bIdx}:0:esp5`))}</td>
                    <td className="border border-slate-400 p-0">{inp(lix1.esp6, v => updateSublinha(bIdx, 0, 'esp6', v), celulasEditadas.includes(`${bIdx}:0:esp6`))}</td>
                    <td className="border border-slate-400 p-0">{inp(lix1.umidade, v => updateSublinha(bIdx, 0, 'umidade', v), celulasEditadas.includes(`${bIdx}:0:umidade`))}</td>
                  </tr>
                  {/* Linhas Lix.2 e CAL com horaSub */}
                  {subsSeparadas.map((sub, relIdx) => {
                    const sIdx = relIdx + 1;
                    const isFirstSub = relIdx === 0;
                    return (
                      <tr key={`${bIdx}-sub-${sIdx}`} className={bgRow}>
                        {isFirstSub && (
                          <td className="border border-slate-400 text-center font-bold py-0.5 bg-slate-200 align-middle text-slate-600" rowSpan={subsSeparadas.length}>
                            {bloco.horaSub || ''}
                          </td>
                        )}
                        <td className="border border-slate-400 text-center font-semibold py-0.5 px-1 text-slate-600">
                          {sub.maquina}
                        </td>
                        <td className="border border-slate-400 p-0">{inp(sub.esp1, v => updateSublinha(bIdx, sIdx, 'esp1', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp1`))}</td>
                        <td className="border border-slate-400 p-0">{inp(sub.esp2, v => updateSublinha(bIdx, sIdx, 'esp2', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp2`))}</td>
                        <td className="border border-slate-400 p-0">{inp(sub.esp3, v => updateSublinha(bIdx, sIdx, 'esp3', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp3`))}</td>
                        <td className="border border-slate-400 p-0">{inp(sub.esp4, v => updateSublinha(bIdx, sIdx, 'esp4', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp4`))}</td>
                        <td className="border border-slate-400 p-0">{inp(sub.esp5, v => updateSublinha(bIdx, sIdx, 'esp5', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp5`))}</td>
                        <td className="border border-slate-400 p-0">{inp(sub.esp6, v => updateSublinha(bIdx, sIdx, 'esp6', v), celulasEditadas.includes(`${bIdx}:${sIdx}:esp6`))}</td>
                        <td className="border border-slate-400 p-0">{inp(sub.umidade, v => updateSublinha(bIdx, sIdx, 'umidade', v), celulasEditadas.includes(`${bIdx}:${sIdx}:umidade`))}</td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              );
            }

            // ---- TURNO DIA: layout original com rowspan ----
            return (
              <React.Fragment key={bIdx}>
                {bloco.sublinhas.map((sub, sIdx) => {
                  const isFirst = sIdx === 0;
                  const rowSpan = bloco.sublinhas.length;
                  const isLix1 = sub.maquina === 'Lix.1';
                  return (
                    <tr key={`${bIdx}-${sIdx}`} className={bgRow}>
                      {isFirst && (
                        <td className="border border-slate-400 text-center font-bold py-0.5 bg-slate-100 align-middle" rowSpan={rowSpan}>
                          {bloco.hora}
                        </td>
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
                })}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}