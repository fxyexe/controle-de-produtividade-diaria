import React from 'react';
import { Input } from "@/components/ui/input";

// Grupos de hora: cada hora tem Lix.1, Lix.2( ), CAL( )
const HORA_GROUPS = [
  '07:30','07:40',
  '09:30','09:40',
  '11:30','11:40',
  '13:30','13:40',
  '14:30','14:40',
  '15:30','15:40',
  '16:30','16:40',
];

// Pares: [hora_lix1, hora_lix2_cal]
const PARES = [
  ['07:30','07:40'],
  ['09:30','09:40'],
  ['11:30','11:40'],
  ['13:30','13:40'],
  ['14:30','14:40'],
  ['15:30','15:40'],
  ['16:30','16:40'],
];

function initRegistros() {
  // One record per hora_group (14 total), each with all fields
  return HORA_GROUPS.map(hora => ({
    hora,
    maquina_lix2: false,
    maquina_cal: false,
    produto: '',
    pedido: '',
    altura_fardos: '',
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
  }));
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
  const rows = registros.length === HORA_GROUPS.length ? registros : initRegistros();

  const update = (horaIdx, field, val) =>
    onChange(rows.map((r, i) => i === horaIdx ? { ...r, [field]: val } : r));

  const toggle = (horaIdx, field) => {
    if (readOnly) return;
    update(horaIdx, field, !rows[horaIdx]?.[field]);
  };

  const inp = (horaIdx, field) => (
    <Input value={rows[horaIdx]?.[field] ?? ''}
      onChange={e => update(horaIdx, field, e.target.value)}
      readOnly={readOnly}
      className="w-full h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400" />
  );

  const chk = (horaIdx, field) => {
    const checked = rows[horaIdx]?.[field];
    return (
      <span onClick={() => toggle(horaIdx, field)}
        className={`cursor-pointer select-none font-mono text-[10px] leading-none ${checked ? 'text-blue-800 font-bold' : 'text-slate-400'}`}>
        {checked ? '(X)' : '( )'}
      </span>
    );
  };

  // horaIdx by hora string
  const idx = (hora) => HORA_GROUPS.indexOf(hora);

  return (
    <div className="overflow-x-auto">
      {/* Reference tables */}
      <div className="flex gap-6 mb-4 flex-wrap items-start text-xs">
        <table className="border-collapse">
          <thead>
            <tr>
              <th colSpan={3} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">ESPESSURAS</th>
            </tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-500 px-2 py-0.5"></th>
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
                <td className="border border-slate-500 px-2 py-0.5 font-medium">{esp}</td>
                <td className="border border-slate-500 px-4 py-0.5 text-center">{min}</td>
                <td className="border border-slate-500 px-4 py-0.5 text-center">{max}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex flex-col gap-3">
          <div className="flex gap-4 items-start">
            <table className="border-collapse">
              <thead>
                <tr><th colSpan={4} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">ESPESSURAS Ps1-22</th></tr>
                <tr className="bg-slate-50">
                  {['mm','Pol.','Mín.','Máx.'].map(h => <th key={h} className="border border-slate-500 px-2 py-0.5 text-center">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {PS122.map(r => (
                  <tr key={r[0]}>{r.map((v,i) => <td key={i} className="border border-slate-500 px-2 py-0.5 text-center">{v}</td>)}</tr>
                ))}
              </tbody>
            </table>

            <div className="border border-slate-400 rounded p-3 bg-slate-50 text-[10px] text-slate-600 min-w-[260px]">
              <div className="font-semibold text-slate-700 mb-2 text-xs">Exemplos carimbos CE2+ / FSC / UKCA / PS1-22</div>
              <div className="flex gap-2 flex-wrap">
                {[
                  { title: 'CE', lines: ['1034','BRASNILE INDUSTRIAL LTDA.','ROD. SC-303 - KM-05','TRÊS BARRAS - SC - BRAZIL','EN 13986:2004 +A1:2015','DOP-BR-2019-01-CE2+','19','EN 636-2 S','18mm · Bond Class 3 · E1'] },
                  { title: 'UK CE', lines: ['1034','BRASNILE INDUSTRIAL LTDA.','ROD. SC-303 - KM-05','TRÊS BARRAS - SC - BRAZIL','EN 13986:2004 +A1:2015','DOP-BR-2019-01-CE2+','19','EN 636-2 S','12mm · Bond Class 3 · E1','UK0836-CPR-22/F6485'] },
                  { title: 'IBCI', lines: ['AUDITED BY','RATED SHEATHING · C-D','32/16 · PS1-22','SIZED FOR SPACING','EXPOSURE 1','THICKNESS 0.453 IN.','15/32 CATEGORY','BRASNILE · MILL IBCI-008'] },
                  { title: 'FSC', lines: ['Wood from well-','managed forests','100%','FSC® C148654'] },
                ].map(({ title, lines }) => (
                  <div key={title} className="border border-slate-300 rounded px-2 py-1.5 bg-white text-center leading-snug flex-1 min-w-[70px]">
                    <div className="font-bold text-slate-800 mb-0.5">{title}</div>
                    {lines.map((l, i) => <div key={i}>{l}</div>)}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-end gap-6">
            <table className="border-collapse text-xs">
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
                    <td className="border border-slate-500 px-2 py-0.5 font-medium">{mm}</td>
                    <td className="border border-slate-500 px-4 py-0.5 text-center">{min}</td>
                    <td className="border border-slate-500 px-4 py-0.5 text-center">{max}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-[10px] text-slate-600 italic">Especificações Altura dos fardos Ce4: 87cm a 90cm</div>
          </div>
        </div>
      </div>

      {/* ===================== MAIN TABLE — HOURS AS COLUMNS ===================== */}
      <div className="overflow-x-auto">
        <table className="border-collapse text-xs" style={{ minWidth: 'max-content' }}>
          <thead>
            {/* Row 1: Horas label + hour pair headers */}
            <tr className="bg-slate-100">
              <th className="border border-slate-400 px-2 py-1 text-left w-28" rowSpan={2}>Campo</th>
              {PARES.map(([h1, h2]) => (
                <th key={h1} colSpan={2} className="border border-slate-400 px-1 py-1 text-center font-semibold">
                  <div className="text-[11px]">{h1}</div>
                  <div className="text-[10px] text-slate-500">{h2}</div>
                </th>
              ))}
            </tr>
            {/* Row 2: Máquina sub-headers */}
            <tr className="bg-slate-50">
              {PARES.map(([h1, h2]) => {
                const i1 = idx(h1);
                const i2 = idx(h2);
                return [
                  <th key={h1} className="border border-slate-400 px-1 py-0.5 text-center text-[10px] w-20">
                    <div>Lix.1</div>
                  </th>,
                  <th key={h2} className="border border-slate-400 px-1 py-0.5 text-center text-[10px] w-20">
                    <div
                      className={`cursor-pointer ${rows[i2]?.maquina_lix2 ? 'text-blue-700 font-bold' : 'text-slate-600'}`}
                      onClick={() => toggle(i2, 'maquina_lix2')}>
                      Lix.2 {rows[i2]?.maquina_lix2 ? '(X)' : '( )'}
                    </div>
                    <div
                      className={`cursor-pointer mt-0.5 ${rows[i2]?.maquina_cal ? 'text-blue-700 font-bold' : 'text-slate-600'}`}
                      onClick={() => toggle(i2, 'maquina_cal')}>
                      CAL {rows[i2]?.maquina_cal ? '(X)' : '( )'}
                    </div>
                  </th>
                ];
              })}
            </tr>
          </thead>
          <tbody>
            {/* Produto */}
            <tr>
              <td className="border border-slate-400 px-2 py-1 font-medium bg-slate-50 whitespace-nowrap">Produto</td>
              {PARES.map(([h1, h2]) => {
                const i1 = idx(h1);
                const i2 = idx(h2);
                return [
                  <td key={h1} className="border border-slate-400 p-0" style={{ height: 40 }}>{inp(i1, 'produto')}</td>,
                  <td key={h2} className="border border-slate-400 p-0" style={{ height: 40 }}>{inp(i2, 'produto')}</td>,
                ];
              })}
            </tr>
            {/* Pedido */}
            <tr>
              <td className="border border-slate-400 px-2 py-1 font-medium bg-slate-50">Pedido</td>
              {PARES.map(([h1, h2]) => {
                const i1 = idx(h1);
                const i2 = idx(h2);
                return [
                  <td key={h1} className="border border-slate-400 p-0" style={{ height: 40 }}>{inp(i1, 'pedido')}</td>,
                  <td key={h2} className="border border-slate-400 p-0" style={{ height: 40 }}>{inp(i2, 'pedido')}</td>,
                ];
              })}
            </tr>
            {/* Altura dos fardos */}
            <tr>
              <td className="border border-slate-400 px-2 py-1 font-medium bg-slate-50 whitespace-nowrap">Altura dos fardos</td>
              {PARES.map(([h1, h2]) => {
                const i1 = idx(h1);
                const i2 = idx(h2);
                return [
                  <td key={h1} className="border border-slate-400 p-0">{inp(i1, 'altura_fardos')}</td>,
                  <td key={h2} className="border border-slate-400 p-0">{inp(i2, 'altura_fardos')}</td>,
                ];
              })}
            </tr>
            {/* Cliente */}
            <tr>
              <td className="border border-slate-400 px-2 py-1 font-medium bg-slate-50">Cliente</td>
              {PARES.map(([h1, h2]) => {
                const i1 = idx(h1);
                const i2 = idx(h2);
                return [
                  <td key={h1} className="border border-slate-400 p-0" style={{ height: 40 }}>{inp(i1, 'cliente')}</td>,
                  <td key={h2} className="border border-slate-400 p-0" style={{ height: 40 }}>{inp(i2, 'cliente')}</td>,
                ];
              })}
            </tr>
            {/* Legibilidade Carimbo - Boa */}
            <tr className="bg-amber-50/30">
              <td className="border border-slate-400 px-2 py-1 font-medium bg-amber-50 whitespace-nowrap">Legib. Carimbo Boa</td>
              {PARES.map(([h1, h2]) => {
                const i1 = idx(h1);
                const i2 = idx(h2);
                return [
                  <td key={h1} className="border border-slate-400 p-0 bg-amber-50/30">{inp(i1, 'carimbo_boa')}</td>,
                  <td key={h2} className="border border-slate-400 p-0 bg-amber-50/30">{inp(i2, 'carimbo_boa')}</td>,
                ];
              })}
            </tr>
            {/* Legibilidade Carimbo - Ruim */}
            <tr className="bg-amber-50/30">
              <td className="border border-slate-400 px-2 py-1 font-medium bg-amber-50 whitespace-nowrap">Legib. Carimbo Ruim</td>
              {PARES.map(([h1, h2]) => {
                const i1 = idx(h1);
                const i2 = idx(h2);
                return [
                  <td key={h1} className="border border-slate-400 p-0 bg-amber-50/30">{inp(i1, 'carimbo_ruim')}</td>,
                  <td key={h2} className="border border-slate-400 p-0 bg-amber-50/30">{inp(i2, 'carimbo_ruim')}</td>,
                ];
              })}
            </tr>
            {/* Certificações — one row per cert */}
            {[
              { field: 'cert_ce4',   label: 'CE4' },
              { field: 'cert_ce2',   label: 'CE2+' },
              { field: 'cert_fsc',   label: 'FSC' },
              { field: 'cert_ukca',  label: 'UKCA' },
              { field: 'cert_ps122', label: 'PS1-22' },
            ].map(({ field, label }) => (
              <tr key={field} className="bg-green-50/20">
                <td className="border border-slate-400 px-2 py-0.5 font-medium bg-green-50 whitespace-nowrap">Cert. {label}</td>
                {PARES.map(([h1, h2]) => {
                  const i1 = idx(h1);
                  const i2 = idx(h2);
                  return [
                    <td key={h1} className="border border-slate-400 text-center align-middle cursor-pointer bg-green-50/20"
                      onClick={() => toggle(i1, field)}>
                      <span className={`font-mono text-[11px] ${rows[i1]?.[field] ? 'text-green-800 font-bold' : 'text-slate-400'}`}>
                        {rows[i1]?.[field] ? '(X)' : '( )'}
                      </span>
                    </td>,
                    <td key={h2} className="border border-slate-400 text-center align-middle cursor-pointer bg-green-50/20"
                      onClick={() => toggle(i2, field)}>
                      <span className={`font-mono text-[11px] ${rows[i2]?.[field] ? 'text-green-800 font-bold' : 'text-slate-400'}`}>
                        {rows[i2]?.[field] ? '(X)' : '( )'}
                      </span>
                    </td>,
                  ];
                })}
              </tr>
            ))}
            {/* Pintura Boa */}
            <tr className="bg-blue-50/20">
              <td className="border border-slate-400 px-2 py-1 font-medium bg-blue-50 whitespace-nowrap">Pintura Caixas Boa</td>
              {PARES.map(([h1, h2]) => {
                const i1 = idx(h1);
                const i2 = idx(h2);
                return [
                  <td key={h1} className="border border-slate-400 p-0 bg-blue-50/20">{inp(i1, 'pintura_boa')}</td>,
                  <td key={h2} className="border border-slate-400 p-0 bg-blue-50/20">{inp(i2, 'pintura_boa')}</td>,
                ];
              })}
            </tr>
            {/* Pintura Ruim */}
            <tr className="bg-blue-50/20">
              <td className="border border-slate-400 px-2 py-1 font-medium bg-blue-50 whitespace-nowrap">Pintura Caixas Ruim</td>
              {PARES.map(([h1, h2]) => {
                const i1 = idx(h1);
                const i2 = idx(h2);
                return [
                  <td key={h1} className="border border-slate-400 p-0 bg-blue-50/20">{inp(i1, 'pintura_ruim')}</td>,
                  <td key={h2} className="border border-slate-400 p-0 bg-blue-50/20">{inp(i2, 'pintura_ruim')}</td>,
                ];
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}