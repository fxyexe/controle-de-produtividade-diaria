import React from 'react';

// Horários por turno (cada hora = bloco com Lix.1 + CAL.1)
const BLOCOS_DIA = ['07:30','09:30','11:30','13:30','14:30','15:30','16:30'];
const BLOCOS_NOITE = ['17:30','19:30','20:30','21:30','23:30','00:30','01:30'];

const SUB_LINHAS = ['Lix.1', 'Lix.2( )', 'CAL.( )'];

function initBlocos(turno) {
  const horas = turno === 'noite' ? BLOCOS_NOITE : BLOCOS_DIA;
  return horas.map(hora => ({
    hora,
    produto: '',
    pedido: '',
    cliente: '',
    carimbo_boa: '',
    carimbo_ruim: '',
    cert_ce4: false,
    cert_ce2: false,
    cert_fsc: false,
    cert_ukca: false,
    cert_ps122: false,
    pintura_boa: '',
    pintura_ruim: '',
    sublinhas: SUB_LINHAS.map(maquina => ({
      maquina,
      altura_fardos: '',
      altura_fardos2: '',
      tip1: '', tip2: '', tip3: '', tip4: '', tip5: '', tip6: '', tip7: '', tip8: '',
    })),
  }));
}

function isFormatoNovo(registros) {
  return registros && registros.length > 0 && registros[0].sublinhas !== undefined;
}

const CE2_TOLERANCIAS = [
  ['9mm','83,3','94,7'],['12mm','84,3','94,2'],['15mm','84,9','93,9'],['18mm','85,3','93,7'],
  ['20mm','85,5','93,6'],['21mm','85,5','93,9'],['22mm','85,8','91,4'],['24mm','86,9','94,7'],
  ['27mm','90,9','91,8'],['30mm','84,3','92,7'],
];
const PS122 = [['12mm','15/32','11,2','12,7'],['15mm','19/32','14,3','15,9'],['18mm','23/32','17,5','19,0']];
const ALTURA_FARDOS = [['12mm','86,0','95,0'],['15mm','86,0','95,0'],['18mm','87,5','95,0']];

export default function FolhaProdutoAcabado({ registros = [], onChange, readOnly = false, turno = 'dia', celulasEditadas = [], onCelulaEditada }) {
  const formatoNovo = isFormatoNovo(registros);
  const blocos = formatoNovo
    ? registros
    : (registros && registros.length > 0)
      ? null // formato antigo — legado
      : initBlocos(turno);

  const updateBloco = (bIdx, field, val) => {
    const updated = blocos.map((b, i) => i === bIdx ? { ...b, [field]: val } : b);
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${bIdx}:${field}`);
  };

  const toggleBloco = (bIdx, field) => {
    if (readOnly) return;
    updateBloco(bIdx, field, !blocos[bIdx]?.[field]);
  };

  const updateSub = (bIdx, sIdx, field, val) => {
    const updated = blocos.map((b, i) => {
      if (i !== bIdx) return b;
      const novasSubs = b.sublinhas.map((s, j) => j === sIdx ? { ...s, [field]: val } : s);
      return { ...b, sublinhas: novasSubs };
    });
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${bIdx}:${sIdx}:${field}`);
  };

  const inp = (val, onCh, editada = false) => (
    <input value={val ?? ''} onChange={e => !readOnly && onCh(e.target.value)} readOnly={readOnly}
      className={`w-full h-6 text-[11px] border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 ${editada ? 'bg-yellow-200' : 'bg-transparent'}`} />
  );
  const inpGrow = (val, onCh, editada = false) => (
    <input value={val ?? ''} onChange={e => !readOnly && onCh(e.target.value)} readOnly={readOnly}
      size={Math.max(8, (val ?? '').length + 1)}
      className={`h-6 text-[11px] border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 w-full ${editada ? 'bg-yellow-200' : 'bg-transparent'}`} />
  );

  const ReferenciaTables = () => (
    <div className="flex gap-6 mb-4 flex-wrap items-start text-xs">
      <table className="border-collapse">
        <thead>
          <tr><th colSpan={3} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">ESPESSURAS CE2+</th></tr>
          <tr className="bg-slate-50">
            <th className="border border-slate-500 px-2 py-0.5">Espessura</th>
            <th className="border border-slate-500 px-4 py-0.5 text-center">Mín.</th>
            <th className="border border-slate-500 px-4 py-0.5 text-center">Máx.</th>
          </tr>
        </thead>
        <tbody>
          {CE2_TOLERANCIAS.map(([esp, min, max]) => (
            <tr key={esp}>
              <td className="border border-slate-500 px-2 py-0.5 text-center font-medium">{esp}</td>
              <td className="border border-slate-500 px-4 py-0.5 text-center">{min}</td>
              <td className="border border-slate-500 px-4 py-0.5 text-center">{max}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-col gap-4">
        <table className="border-collapse">
          <thead>
            <tr><th colSpan={4} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">ESPESSURAS Ps1-22</th></tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-500 px-2 py-0.5">mm</th>
              <th className="border border-slate-500 px-2 py-0.5">Pol.</th>
              <th className="border border-slate-500 px-2 py-0.5">Mín.</th>
              <th className="border border-slate-500 px-2 py-0.5">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {PS122.map(([mm, pol, min, max]) => (
              <tr key={mm}>
                <td className="border border-slate-500 px-2 py-0.5 text-center font-medium">{mm}</td>
                <td className="border border-slate-500 px-2 py-0.5 text-center">{pol}</td>
                <td className="border border-slate-500 px-2 py-0.5 text-center">{min}</td>
                <td className="border border-slate-500 px-2 py-0.5 text-center">{max}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className="border-collapse">
          <thead>
            <tr><th colSpan={3} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">ALTURA DOS FARDOS</th></tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-500 px-2 py-0.5"></th>
              <th className="border border-slate-500 px-4 py-0.5 text-center">Mín.</th>
              <th className="border border-slate-500 px-4 py-0.5 text-center">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {ALTURA_FARDOS.map(([mm, min, max]) => (
              <tr key={mm}>
                <td className="border border-slate-500 px-2 py-0.5 text-center font-medium">{mm}</td>
                <td className="border border-slate-500 px-4 py-0.5 text-center">{min}</td>
                <td className="border border-slate-500 px-4 py-0.5 text-center">{max}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="text-[10px] text-slate-600 italic">Especificações Altura dos fardos Ce4: 87cm a 90cm</div>
      </div>
    </div>
  );

  // ---- FORMATO ANTIGO (arquivo morto) ----
  if (!blocos) {
    return (
      <div className="overflow-x-auto">
        <ReferenciaTables />
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-400 px-1 py-1 w-14">Horas</th>
              <th className="border border-slate-400 px-1 py-1 w-20">Máquina</th>
              <th className="border border-slate-400 px-1 py-1 min-w-[80px]">Produto</th>
              <th className="border border-slate-400 px-1 py-1 min-w-[80px]">Pedido</th>
              <th className="border border-slate-400 px-1 py-1 w-20 bg-yellow-50">Fardo 1</th>
              <th className="border border-slate-400 px-1 py-1 w-20 bg-yellow-50">Fardo 2</th>
              <th className="border border-slate-400 px-1 py-1 w-24">Cliente</th>
              <th className="border border-slate-400 px-1 py-1 bg-amber-50">Carimbo Boa</th>
              <th className="border border-slate-400 px-1 py-1 bg-amber-50">Carimbo Ruim</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50 w-10">CE4</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50 w-10">CE2+</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50 w-10">FSC</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50 w-10">UKCA</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50 w-12">PS1-22</th>
              <th className="border border-slate-400 px-1 py-1 bg-blue-50">Pintura Boa</th>
              <th className="border border-slate-400 px-1 py-1 bg-blue-50">Pintura Ruim</th>
            </tr>
          </thead>
          <tbody>
            {registros.map((row, idx) => (
              <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                <td className="border border-slate-400 text-center font-medium py-0.5 text-xs">{row.hora}</td>
                <td className="border border-slate-400 text-center py-0.5 text-xs font-medium">{row.maquina}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.produto}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.pedido}</td>
                <td className="border border-slate-400 p-0 text-center text-xs bg-yellow-50/30">{row.altura_fardos}</td>
                <td className="border border-slate-400 p-0 text-center text-xs bg-yellow-50/30">{row.altura_fardos2}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.cliente}</td>
                <td className="border border-slate-400 p-0 text-center text-xs bg-amber-50/30">{row.carimbo_boa}</td>
                <td className="border border-slate-400 p-0 text-center text-xs bg-amber-50/30">{row.carimbo_ruim}</td>
                {['cert_ce4','cert_ce2','cert_fsc','cert_ukca','cert_ps122'].map(field => (
                  <td key={field} className="border border-slate-400 text-center bg-green-50/30">
                    <span className={`font-mono text-[11px] ${row[field] ? 'text-green-800 font-bold' : 'text-slate-400'}`}>{row[field] ? '(X)' : '( )'}</span>
                  </td>
                ))}
                <td className="border border-slate-400 p-0 text-center text-xs bg-blue-50/30">{row.pintura_boa}</td>
                <td className="border border-slate-400 p-0 text-center text-xs bg-blue-50/30">{row.pintura_ruim}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // ---- FORMATO NOVO ----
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
            <th className="border border-slate-400 px-1 py-1 text-center bg-yellow-50" colSpan={2}>Altura Fardos</th>
            <th className="border border-slate-400 px-1 py-1 w-20 text-center" rowSpan={2}>Cliente</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-amber-50" colSpan={2}>Carimbo</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-green-50" colSpan={5}>Certificações</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-orange-50" colSpan={8}>Tip. Laminação (mm)</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-blue-50" colSpan={2}>Pintura</th>
          </tr>
          <tr className="bg-slate-100 text-[10px]">
            <th className="border border-slate-400 px-1 py-0.5 bg-yellow-50 w-14">Fardo 1</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-yellow-50 w-14">Fardo 2</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-amber-50 w-14">Boa</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-amber-50 w-14">Ruim</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 w-10">CE4</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 w-10">CE2+</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 w-10">FSC</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 w-10">UKCA</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 w-12">PS1-22</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-orange-50 w-12">1</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-orange-50 w-12">2</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-orange-50 w-12">3</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-orange-50 w-12">4</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-orange-50 w-12">5</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-orange-50 w-12">6</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-orange-50 w-12">7</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-orange-50 w-12">8</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50 w-14">Boa</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50 w-14">Ruim</th>
          </tr>
        </thead>
        <tbody>
          {blocos.map((bloco, bIdx) =>
            bloco.sublinhas.map((sub, sIdx) => {
              const isFirst = sIdx === 0;
              const rowSpan = bloco.sublinhas.length;
              const bgRow = bIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40';
              return (
                <tr key={`${bIdx}-${sIdx}`} className={bgRow}>
                  {isFirst && (
                    <td className="border border-slate-400 text-center font-bold py-0.5 bg-slate-100 align-middle" rowSpan={rowSpan}>
                      {bloco.hora}
                    </td>
                  )}
                  <td className={`border border-slate-400 text-center font-semibold py-0.5 px-1 ${sub.maquina === 'Lix.1' ? 'text-blue-700' : 'text-slate-600'}`}>
                    {sub.maquina}
                  </td>
                  {isFirst && (
                    <>
                      <td className="border border-slate-400 p-0 align-middle" rowSpan={rowSpan}>
                        {inpGrow(bloco.produto, v => updateBloco(bIdx, 'produto', v), celulasEditadas.includes(`${bIdx}:produto`))}
                      </td>
                      <td className="border border-slate-400 p-0 align-middle" rowSpan={rowSpan}>
                        {inpGrow(bloco.pedido, v => updateBloco(bIdx, 'pedido', v), celulasEditadas.includes(`${bIdx}:pedido`))}
                      </td>
                    </>
                  )}
                  {/* Altura fardos — por sub-linha */}
                  <td className="border border-slate-400 p-0 bg-yellow-50/30">
                    {inp(sub.altura_fardos, v => updateSub(bIdx, sIdx, 'altura_fardos', v), celulasEditadas.includes(`${bIdx}:${sIdx}:altura_fardos`))}
                  </td>
                  <td className="border border-slate-400 p-0 bg-yellow-50/30">
                    {inp(sub.altura_fardos2, v => updateSub(bIdx, sIdx, 'altura_fardos2', v), celulasEditadas.includes(`${bIdx}:${sIdx}:altura_fardos2`))}
                  </td>
                  {isFirst && (
                    <>
                      <td className="border border-slate-400 p-0 align-middle" rowSpan={rowSpan}>
                        {inpGrow(bloco.cliente, v => updateBloco(bIdx, 'cliente', v), celulasEditadas.includes(`${bIdx}:cliente`))}
                      </td>
                      <td className="border border-slate-400 p-0 bg-amber-50/30 align-middle" rowSpan={rowSpan}>
                        {inp(bloco.carimbo_boa, v => updateBloco(bIdx, 'carimbo_boa', v), celulasEditadas.includes(`${bIdx}:carimbo_boa`))}
                      </td>
                      <td className="border border-slate-400 p-0 bg-amber-50/30 align-middle" rowSpan={rowSpan}>
                        {inp(bloco.carimbo_ruim, v => updateBloco(bIdx, 'carimbo_ruim', v), celulasEditadas.includes(`${bIdx}:carimbo_ruim`))}
                      </td>
                      {['cert_ce4','cert_ce2','cert_fsc','cert_ukca','cert_ps122'].map(field => (
                        <td key={field} rowSpan={rowSpan}
                          className={`border border-slate-400 text-center align-middle cursor-pointer select-none ${bloco[field] ? 'bg-green-200' : 'bg-green-50/30'}`}
                          onClick={() => toggleBloco(bIdx, field)}>
                          <span className={`font-mono text-[11px] ${bloco[field] ? 'text-green-800 font-bold' : 'text-slate-400'}`}>
                            {bloco[field] ? '(X)' : '( )'}
                          </span>
                        </td>
                      ))}
                    </>
                  )}
                  {/* Tip. Laminação — por sub-linha */}
                  {['tip1','tip2','tip3','tip4','tip5','tip6','tip7','tip8'].map(f => (
                    <td key={f} className="border border-slate-400 p-0 bg-orange-50/20">
                      {inp(sub[f], v => updateSub(bIdx, sIdx, f, v), celulasEditadas.includes(`${bIdx}:${sIdx}:${f}`))}
                    </td>
                  ))}
                  {isFirst && (
                    <>
                      <td className="border border-slate-400 p-0 bg-blue-50/30 align-middle" rowSpan={rowSpan}>
                        {inp(bloco.pintura_boa, v => updateBloco(bIdx, 'pintura_boa', v), celulasEditadas.includes(`${bIdx}:pintura_boa`))}
                      </td>
                      <td className="border border-slate-400 p-0 bg-blue-50/30 align-middle" rowSpan={rowSpan}>
                        {inp(bloco.pintura_ruim, v => updateBloco(bIdx, 'pintura_ruim', v), celulasEditadas.includes(`${bIdx}:pintura_ruim`))}
                      </td>
                    </>
                  )}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}