import React from 'react';
import { Input } from "@/components/ui/input";

const LINHAS_DIA = [
  { hora: '07:30', maquina: 'Lix.1' }, { hora: '07:40', maquina: 'Lix.2' }, { hora: '07:40', maquina: 'CAL' },
  { hora: '09:30', maquina: 'Lix.1' }, { hora: '09:40', maquina: 'Lix.2' }, { hora: '09:40', maquina: 'CAL' },
  { hora: '11:30', maquina: 'Lix.1' }, { hora: '11:40', maquina: 'Lix.2' }, { hora: '11:40', maquina: 'CAL' },
  { hora: '13:30', maquina: 'Lix.1' }, { hora: '13:40', maquina: 'Lix.2' }, { hora: '13:40', maquina: 'CAL' },
  { hora: '14:30', maquina: 'Lix.1' }, { hora: '14:40', maquina: 'Lix.2' }, { hora: '14:40', maquina: 'CAL' },
  { hora: '15:30', maquina: 'Lix.1' }, { hora: '15:40', maquina: 'Lix.2' }, { hora: '15:40', maquina: 'CAL' },
  { hora: '16:30', maquina: 'Lix.1' }, { hora: '16:40', maquina: 'Lix.2' }, { hora: '16:40', maquina: 'CAL' },
];

const LINHAS_NOITE = [
  { hora: '17:30', maquina: 'Lix.1' }, { hora: '17:40', maquina: 'Lix.2' }, { hora: '17:40', maquina: 'CAL' },
  { hora: '19:30', maquina: 'Lix.1' }, { hora: '19:35', maquina: 'Lix.2' }, { hora: '19:35', maquina: 'CAL' },
  { hora: '20:30', maquina: 'Lix.1' }, { hora: '20:35', maquina: 'Lix.2' }, { hora: '20:35', maquina: 'CAL' },
  { hora: '21:30', maquina: 'Lix.1' }, { hora: '21:35', maquina: 'Lix.2' }, { hora: '21:35', maquina: 'CAL' },
  { hora: '23:30', maquina: 'Lix.1' }, { hora: '23:35', maquina: 'Lix.2' }, { hora: '23:35', maquina: 'CAL' },
  { hora: '00:30', maquina: 'Lix.1' }, { hora: '00:35', maquina: 'Lix.2' }, { hora: '00:35', maquina: 'CAL' },
  { hora: '01:30', maquina: 'Lix.1' }, { hora: '01:35', maquina: 'Lix.2' }, { hora: '01:35', maquina: 'CAL' },
];

function initRegistros(turno) {
  const linhas = turno === 'noite' ? LINHAS_NOITE : LINHAS_DIA;
  return linhas.map(l => ({
    ...l,
    produto: '', pedido: '',
    altura_fardos: '', altura_fardos2: '', cliente: '',
    carimbo_boa: '', carimbo_ruim: '',
    cert_ce4: false, cert_ce2: false, cert_fsc: false, cert_ukca: false, cert_ps122: false,
    pintura_boa: '', pintura_ruim: '',
  }));
}

const CE2_TOLERANCIAS = [
  ['9mm','83,3','94,7'],['12mm','84,3','94,2'],['15mm','84,9','93,9'],['18mm','85,3','93,7'],
  ['20mm','85,5','93,6'],['21mm','85,5','93,9'],['22mm','85,8','91,4'],['24mm','86,9','94,7'],
  ['27mm','90,9','91,8'],['30mm','84,3','92,7'],
];
const PS122 = [['12mm','15/32','11,2','12,7'],['15mm','19/32','14,3','15,9'],['18mm','23/32','17,5','19,0']];
const ALTURA_FARDOS = [['12mm','86,0','95,0'],['15mm','86,0','95,0'],['18mm','87,5','95,0']];

export default function FolhaProdutoAcabado({ registros = [], onChange, readOnly = false, turno = 'dia', celulasEditadas = [], onCelulaEditada }) {
  const rows = registros.length ? registros : initRegistros(turno);

  const update = (idx, field, val) => {
    onChange(rows.map((r, i) => i === idx ? { ...r, [field]: val } : r));
    if (onCelulaEditada) onCelulaEditada(`${idx}:${field}`);
  };

  const toggle = (idx, field) => {
    if (readOnly) return;
    update(idx, field, !rows[idx]?.[field]);
  };

  const inp = (idx, field, grow = false) => {
    const val = rows[idx]?.[field] ?? '';
    const editada = celulasEditadas.includes(`${idx}:${field}`);
    const bgClass = editada ? 'bg-yellow-200' : 'bg-transparent';
    if (grow) return (
      <input
        value={val}
        onChange={e => update(idx, field, e.target.value)}
        readOnly={readOnly}
        size={Math.max(8, val.length + 1)}
        className={`h-6 text-xs border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 w-full ${bgClass}`}
      />
    );
    return (
      <Input value={val} onChange={e => update(idx, field, e.target.value)}
        readOnly={readOnly}
        className={`w-full h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400 ${bgClass}`} />
    );
  };

  return (
    <div className="overflow-x-auto">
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
          {rows.map((row, idx) => (
            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
              <td className="border border-slate-400 text-center font-medium py-0.5 text-xs">{row.hora}</td>
              <td className="border border-slate-400 text-center py-0.5 text-xs font-medium">{row.maquina}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'produto', true)}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'pedido', true)}</td>
              <td className="border border-slate-400 p-0 bg-yellow-50/30">{inp(idx, 'altura_fardos')}</td>
              <td className="border border-slate-400 p-0 bg-yellow-50/30">{inp(idx, 'altura_fardos2')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'cliente')}</td>
              <td className="border border-slate-400 p-0 bg-amber-50/30">{inp(idx, 'carimbo_boa')}</td>
              <td className="border border-slate-400 p-0 bg-amber-50/30">{inp(idx, 'carimbo_ruim')}</td>
              {['cert_ce4','cert_ce2','cert_fsc','cert_ukca','cert_ps122'].map(field => (
                <td key={field}
                  className={`border border-slate-400 text-center align-middle cursor-pointer select-none ${rows[idx]?.[field] ? 'bg-green-200' : 'bg-green-50/30'}`}
                  onClick={() => toggle(idx, field)}>
                  <span className={`font-mono text-[11px] ${rows[idx]?.[field] ? 'text-green-800 font-bold' : 'text-slate-400'}`}>
                    {rows[idx]?.[field] ? '(X)' : '( )'}
                  </span>
                </td>
              ))}
              <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(idx, 'pintura_boa')}</td>
              <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(idx, 'pintura_ruim')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}