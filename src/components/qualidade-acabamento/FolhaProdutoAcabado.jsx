import React from 'react';
import { Input } from "@/components/ui/input";

// Blocos de horário (cada bloco tem sub-linhas)
const BLOCOS_DIA = [
  '07:30','09:30','11:30','13:30','14:30','15:30','16:30',
];
const BLOCOS_NOITE = [
  '17:30','19:30','20:30','21:30','23:30','00:30','01:30',
];

const SUB_LINHAS = ['Lix.1', 'Lix.2 ( )', 'CAL.( )'];

function initBlocos(turno) {
  const horas = turno === 'noite' ? BLOCOS_NOITE : BLOCOS_DIA;
  return horas.map(hora => ({
    hora,
    produto: '',
    pedido: '',
    sublinhas: SUB_LINHAS.map(maquina => ({
      maquina,
      altura_fardos: '',
      altura_fardos2: '',
      cliente: '',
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
      ? null // formato antigo — arquivo morto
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

  const inp = (val, onChangeFn, editada = false) => (
    <Input
      value={val ?? ''}
      onChange={e => !readOnly && onChangeFn(e.target.value)}
      readOnly={readOnly}
      className={`w-full h-6 text-[11px] border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400 ${editada ? 'bg-yellow-200' : 'bg-transparent'}`}
    />
  );

  const inpGrow = (val, onChangeFn, editada = false) => (
    <input
      value={val ?? ''}
      onChange={e => !readOnly && onChangeFn(e.target.value)}
      readOnly={readOnly}
      size={Math.max(8, (val ?? '').length + 1)}
      className={`h-6 text-[11px] border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 w-full ${editada ? 'bg-yellow-200' : 'bg-transparent'}`}
    />
  );

  // Tabelas de referência (sempre visíveis)
  const tabelasRef = (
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
        {tabelasRef}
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
              <th className="border border-slate-400 px-1 py-1 bg-green-50">CE4</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50">CE2+</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50">FSC</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50">UKCA</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50">PS1-22</th>
              <th className="border border-slate-400 px-1 py-1 bg-blue-50">Pintura Boa</th>
              <th className="border border-slate-400 px-1 py-1 bg-blue-50">Pintura Ruim</th>
            </tr>
          </thead>
          <tbody>
            {registros.map((row, idx) => (
              <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                <td className="border border-slate-400 text-center font-medium py-0.5 text-xs">{row.hora}</td>
                <td className="border border-slate-400 text-center py-0.5 text-xs font-medium">{row.maquina}</td>
                <td className="border border-slate-400 p-1 text-center text-xs">{row.produto}</td>
                <td className="border border-slate-400 p-1 text-center text-xs">{row.pedido}</td>
                <td className="border border-slate-400 p-1 text-center text-xs">{row.altura_fardos}</td>
                <td className="border border-slate-400 p-1 text-center text-xs">{row.altura_fardos2}</td>
                <td className="border border-slate-400 p-1 text-center text-xs">{row.cliente}</td>
                <td className="border border-slate-400 p-1 text-center text-xs">{row.carimbo_boa}</td>
                <td className="border border-slate-400 p-1 text-center text-xs">{row.carimbo_ruim}</td>
                {['cert_ce4','cert_ce2','cert_fsc','cert_ukca','cert_ps122'].map(f => (
                  <td key={f} className="border border-slate-400 text-center text-xs">
                    {row[f] ? '(X)' : '( )'}
                  </td>
                ))}
                <td className="border border-slate-400 p-1 text-center text-xs">{row.pintura_boa}</td>
                <td className="border border-slate-400 p-1 text-center text-xs">{row.pintura_ruim}</td>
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
      {tabelasRef}
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 w-14 text-center" rowSpan={2}>Horas</th>
            <th className="border border-slate-400 px-1 py-1 w-20 text-center" rowSpan={2}>Máquina</th>
            <th className="border border-slate-400 px-1 py-1 min-w-[90px] text-center" rowSpan={2}>Produto</th>
            <th className="border border-slate-400 px-1 py-1 min-w-[70px] text-center" rowSpan={2}>Pedido</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-yellow-50" colSpan={2}>Altura dos Fardos</th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Cliente</th>
          </tr>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 w-20 bg-yellow-50">Fardo 1</th>
            <th className="border border-slate-400 px-1 py-1 w-20 bg-yellow-50">Fardo 2</th>
          </tr>
        </thead>
        <tbody>
          {blocos.map((bloco, bIdx) => (
            bloco.sublinhas.map((sub, sIdx) => {
              const isFirst = sIdx === 0;
              const rowSpan = bloco.sublinhas.length;
              const bgRow = bIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40';
              const editadaProd = celulasEditadas.includes(`${bIdx}:produto`);
              const editadaPed = celulasEditadas.includes(`${bIdx}:pedido`);
              return (
                <tr key={`${bIdx}-${sIdx}`} className={bgRow}>
                  {isFirst && (
                    <td className="border border-slate-400 text-center font-bold py-0.5 bg-slate-100 align-middle" rowSpan={rowSpan}>
                      {bloco.hora}
                    </td>
                  )}
                  <td className="border border-slate-400 text-center font-semibold py-0.5 px-1 text-slate-700">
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
                  <td className="border border-slate-400 p-0 bg-yellow-50/30">
                    {inp(sub.altura_fardos, v => updateSublinha(bIdx, sIdx, 'altura_fardos', v), celulasEditadas.includes(`${bIdx}:${sIdx}:altura_fardos`))}
                  </td>
                  <td className="border border-slate-400 p-0 bg-yellow-50/30">
                    {inp(sub.altura_fardos2, v => updateSublinha(bIdx, sIdx, 'altura_fardos2', v), celulasEditadas.includes(`${bIdx}:${sIdx}:altura_fardos2`))}
                  </td>
                  <td className="border border-slate-400 p-0">
                    {inp(sub.cliente, v => updateSublinha(bIdx, sIdx, 'cliente', v), celulasEditadas.includes(`${bIdx}:${sIdx}:cliente`))}
                  </td>
                </tr>
              );
            })
          ))}
        </tbody>
      </table>
    </div>
  );
}