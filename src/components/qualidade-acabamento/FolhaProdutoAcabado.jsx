import React from 'react';
import { Input } from "@/components/ui/input";

const SLOTS = [
  '07:30','07:40','09:00','09:40','11:30','11:40',
  '13:30','13:40','14:30','14:40','15:30','15:40','16:30','16:40'
];
const MAQUINAS = ['Lix.1', 'Lix.2', 'CAL'];

function initRegistros() {
  const rows = [];
  SLOTS.forEach(hora => {
    MAQUINAS.forEach(maq => {
      rows.push({ hora, maquina: maq, produto: '', pedido: '', altura_fardos: '', cliente: '',
        carimbo_boa: '', carimbo_ruim: '', certificacoes: '', pintura_boa: '', pintura_ruim: '' });
    });
  });
  return rows;
}

// Tolerâncias CE2+ em cm
const CE2_TOLERANCIAS = [
  ['9mm',  '83,3', '94,7'],
  ['12mm', '84,3', '94,2'],
  ['15mm', '84,9', '93,9'],
  ['18mm', '85,3', '93,7'],
  ['20mm', '85,5', '93,6'],
  ['21mm', '85,5', '93,9'],
  ['22mm', '85,8', '91,4'],
  ['24mm', '86,9', '94,7'],
  ['27mm', '90,9', '91,8'],
  ['30mm', '84,3', '92,7'],
];

const PS122 = [
  ['12mm', '15/32', '11,2', '12,7'],
  ['15mm', '19/32', '14,3', '15,9'],
  ['18mm', '23/32', '17,5', '19,0'],
];

const ALTURA_FARDOS = [
  ['12mm', '86,0', '95,0'],
  ['15mm', '86,0', '95,0'],
  ['18mm', '87,5', '95,0'],
];

export default function FolhaProdutoAcabado({ registros = [], onChange, readOnly = false }) {
  const rows = registros.length ? registros : initRegistros();

  const update = (idx, field, val) => {
    onChange(rows.map((r, i) => i === idx ? { ...r, [field]: val } : r));
  };

  const inp = (idx, field) => (
    <Input value={rows[idx]?.[field] ?? ''} onChange={e => update(idx, field, e.target.value)}
      readOnly={readOnly} className="w-full h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400" />
  );

  // Group by hora for rowspan
  const grouped = [];
  let i = 0;
  while (i < rows.length) {
    const hora = rows[i].hora;
    const block = [];
    while (i < rows.length && rows[i].hora === hora) {
      block.push({ idx: i, row: rows[i] });
      i++;
    }
    grouped.push({ hora, block });
  }

  return (
    <div className="overflow-x-auto">
      {/* Reference tables — layout conforme documento físico */}
      <div className="flex gap-6 mb-4 flex-wrap items-start text-xs">

        {/* Esquerda: Tolerâncias CE2+ em cm */}
        <table className="border-collapse">
          <thead>
            <tr>
              <th colSpan={3} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px] tracking-wide">
                ESPESSURAS
              </th>
            </tr>
            <tr className="bg-slate-100">
              <th className="border border-slate-500 px-2 py-0.5 text-center">ESPESSURAS</th>
              <th colSpan={2} className="border border-slate-500 px-2 py-0.5 text-center">Tolerâncias (cm) CE2+</th>
            </tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-500 px-2 py-0.5"></th>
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

        {/* Direita: PS1-22 + Altura dos Fardos + Exemplos carimbos */}
        <div className="flex flex-col gap-4">

          {/* PS1-22 e Exemplos Carimbos lado a lado */}
          <div className="flex gap-4 items-start">
            <table className="border-collapse">
              <thead>
                <tr>
                  <th colSpan={4} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px] tracking-wide">
                    ESPESSURAS Ps1-22
                  </th>
                </tr>
                <tr className="bg-slate-50">
                  <th className="border border-slate-500 px-2 py-0.5 text-center">mm</th>
                  <th className="border border-slate-500 px-2 py-0.5 text-center">Pol.</th>
                  <th className="border border-slate-500 px-2 py-0.5 text-center">Mín.</th>
                  <th className="border border-slate-500 px-2 py-0.5 text-center">Máx.</th>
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

            {/* Exemplos carimbos — ao lado de PS1-22 */}
            <div className="border border-slate-400 rounded p-3 bg-slate-50 text-[10px] text-slate-600 min-w-[260px]">
              <div className="font-semibold text-slate-700 mb-2 text-xs">Exemplos carimbos CE2+ / FSC / UKCA / PS1-22</div>
              <div className="flex gap-3 flex-wrap">
                <div className="border border-slate-300 rounded px-3 py-2 bg-white text-center leading-tight flex-1 min-w-[90px]">
                  <div className="font-bold text-slate-800 text-sm mb-0.5">CE</div>
                  <div className="font-semibold">1034</div>
                  <div>BRASNILE INDUSTRIAL LTDA.</div>
                  <div>ROD. SC-303 - KM-05</div>
                  <div>TRÊS BARRAS - SANTA CATARINA - BRAZIL</div>
                  <div>EN 13986:2004 +A1:2015</div>
                  <div>DOP-BR-2019-01-CE2+</div>
                  <div className="font-bold text-sm my-0.5">19</div>
                  <div>EN 636-2 S</div>
                  <div>18mm · Bond Class 3 · Structural · E1</div>
                </div>
                <div className="border border-slate-300 rounded px-3 py-2 bg-white text-center leading-tight flex-1 min-w-[90px]">
                  <div className="font-bold text-slate-800 text-sm mb-0.5">UK CE</div>
                  <div className="font-semibold">1034</div>
                  <div>BRASNILE INDUSTRIAL LTDA.</div>
                  <div>ROD. SC-303 - KM-05</div>
                  <div>TRÊS BARRAS - SANTA CATARINA - BRAZIL</div>
                  <div>EN 13986:2004 +A1:2015</div>
                  <div>DOP-BR-2019-01-CE2+</div>
                  <div className="font-bold text-sm my-0.5">19</div>
                  <div>EN 636-2 S</div>
                  <div>12mm · Bond Class 3 · Structural · E1</div>
                  <div className="text-[9px] mt-0.5">UK0836-CPR-22/F6485</div>
                </div>
                <div className="border border-slate-300 rounded px-3 py-2 bg-white text-center leading-tight flex-1 min-w-[80px]">
                  <div className="font-bold text-slate-800 text-sm mb-0.5">IBCI</div>
                  <div>AUDITED BY</div>
                  <div>RATED SHEATHING · C-D</div>
                  <div>32/16 · PS1-22</div>
                  <div>SIZED FOR SPACING</div>
                  <div>EXPOSURE 1</div>
                  <div>THICKNESS 0.453 IN.</div>
                  <div>15/32 CATEGORY</div>
                  <div>BRASNILE · MILL IBCI-008</div>
                </div>
                <div className="border border-slate-300 rounded px-3 py-2 bg-white text-center leading-tight flex-1 min-w-[70px]">
                  <div className="font-bold text-slate-800 text-sm mb-0.5">FSC</div>
                  <div>Wood from well-</div>
                  <div>managed forests</div>
                  <div>100%</div>
                  <div className="font-semibold mt-0.5">FSC® C148654</div>
                </div>
              </div>
            </div>
          </div>

          {/* Altura dos Fardos */}
          <table className="border-collapse">
            <thead>
              <tr>
                <th colSpan={3} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px] tracking-wide">
                  ALTURA DOS FARDOS
                </th>
              </tr>
              <tr className="bg-slate-50">
                <th className="border border-slate-500 px-2 py-0.5 text-center"></th>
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
          <div className="text-[10px] text-slate-600 mt-1 italic">Especificações Altura dos fardos Ce4: 87cm a 90cm</div>

        </div>
      </div>

      {/* Main table */}
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 w-14">Horas</th>
            <th className="border border-slate-400 px-1 py-1 w-14">Máq.</th>
            <th className="border border-slate-400 px-1 py-1">Produto</th>
            <th className="border border-slate-400 px-1 py-1 w-20">Pedido</th>
            <th className="border border-slate-400 px-1 py-1 w-20">Alt. Fardos</th>
            <th className="border border-slate-400 px-1 py-1 w-20">Cliente</th>
            <th className="border border-slate-400 px-1 py-1 w-10 bg-amber-50">Carimbo Boa</th>
            <th className="border border-slate-400 px-1 py-1 w-10 bg-amber-50">Carimbo Ruim</th>
            <th className="border border-slate-400 px-1 py-1 bg-green-50">Certificações</th>
            <th className="border border-slate-400 px-1 py-1 w-10 bg-blue-50">Pintura Boa</th>
            <th className="border border-slate-400 px-1 py-1 w-10 bg-blue-50">Pintura Ruim</th>
          </tr>
          <tr className="bg-slate-50 text-[10px]">
            <th className="border border-slate-400 px-1 py-0.5" colSpan={6}></th>
            <th className="border border-slate-400 px-1 py-0.5 bg-amber-50" colSpan={2}>Legibilidade Carimbo</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 text-[9px]">CE4 / CE2+ / UKCA / PS1-22 / FSC</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50" colSpan={2}>Pintura das Caixas</th>
          </tr>
        </thead>
        <tbody>
          {grouped.map(({ hora, block }) =>
            block.map(({ idx, row }, maqIdx) => (
              <tr key={idx} className="hover:bg-slate-50/50">
                {maqIdx === 0 && (
                  <td rowSpan={block.length} className="border border-slate-400 text-center font-semibold bg-slate-50 align-middle text-xs">
                    {hora}
                  </td>
                )}
                <td className="border border-slate-400 text-center text-[10px] bg-slate-50/50">{row.maquina}</td>
                <td className="border border-slate-400 p-0">{inp(idx, 'produto')}</td>
                <td className="border border-slate-400 p-0">{inp(idx, 'pedido')}</td>
                <td className="border border-slate-400 p-0">{inp(idx, 'altura_fardos')}</td>
                <td className="border border-slate-400 p-0">{inp(idx, 'cliente')}</td>
                <td className="border border-slate-400 p-0 bg-amber-50/30">{inp(idx, 'carimbo_boa')}</td>
                <td className="border border-slate-400 p-0 bg-amber-50/30">{inp(idx, 'carimbo_ruim')}</td>
                <td className="border border-slate-400 p-0 bg-green-50/30">{inp(idx, 'certificacoes')}</td>
                <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(idx, 'pintura_boa')}</td>
                <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(idx, 'pintura_ruim')}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}