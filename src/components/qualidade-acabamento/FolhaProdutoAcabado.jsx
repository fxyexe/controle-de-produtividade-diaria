import React from 'react';
import { Input } from "@/components/ui/input";

const SLOTS = [
  '07:30','07:40','09:00','09:40','11:30','11:40',
  '13:30','13:40','14:30','14:40','15:30','15:40','16:30','16:40'
];
const MAQUINAS = ['Lix.1', 'Lix.2', 'CAL'];
const CERTS = ['CE4-1','CE4-2','CE4-3','CE4-4','CE4-5','CE2+-1','CE2+-2','CE2+-3','UKCA-1','UKCA-2','PS1-22-1','PS1-22-2','FSC-1','FSC-2'];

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

export default function FolhaProdutoAcabado({ registros = [], onChange, readOnly = false }) {
  const rows = registros.length ? registros : initRegistros();

  const update = (idx, field, val) => {
    const updated = rows.map((r, i) => i === idx ? { ...r, [field]: val } : r);
    onChange(updated);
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
      {/* Reference tables */}
      <div className="flex gap-4 mb-4 flex-wrap text-xs">
        <table className="border-collapse">
          <thead>
            <tr><th colSpan={4} className="border border-slate-400 px-2 py-0.5 bg-slate-100 text-center">ESPESSURAS PS1-22</th></tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-400 px-1 py-0.5">mm</th>
              <th className="border border-slate-400 px-1 py-0.5">Pol</th>
              <th className="border border-slate-400 px-1 py-0.5">Mín.</th>
              <th className="border border-slate-400 px-1 py-0.5">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {[['9','','8,3','9,47'],['12','15/32','11,2','12,7'],['15','19/32','14,3','15,9'],['18','23/32','17,5','19'],['20','','',''],['21','','',''],['22','','',''],['24','','',''],['27','','',''],['30','','','']].map((r,i)=>(
              <tr key={i}>{r.map((v,j)=><td key={j} className="border border-slate-400 px-1 py-0.5 text-center">{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
        <table className="border-collapse">
          <thead>
            <tr><th colSpan={3} className="border border-slate-400 px-2 py-0.5 bg-slate-100 text-center">Tolerâncias CE2+</th></tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-400 px-1 py-0.5">mm</th>
              <th className="border border-slate-400 px-1 py-0.5">Mín.</th>
              <th className="border border-slate-400 px-1 py-0.5">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {[['9','8,33','9,47'],['12','11,24','12,56'],['15','14,15','15,65'],['18','17,06','18,74'],['20','19','20,8'],['21','19,91','21,83'],['22','20,94','22,60'],['24','22,88','24,92'],['27','25,25','27,61'],['30','29,1','30,9']].map((r,i)=>(
              <tr key={i}>{r.map((v,j)=><td key={j} className="border border-slate-400 px-1 py-0.5 text-center">{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
        <table className="border-collapse">
          <thead>
            <tr><th colSpan={3} className="border border-slate-400 px-2 py-0.5 bg-slate-100 text-center">Altura dos Fardos</th></tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-400 px-1 py-0.5">mm</th>
              <th className="border border-slate-400 px-1 py-0.5">Mín.</th>
              <th className="border border-slate-400 px-1 py-0.5">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {[['12mm','86,0','87,5'],['15mm','86,0','95,0'],['18mm','17,5','19']].map((r,i)=>(
              <tr key={i}>{r.map((v,j)=><td key={j} className="border border-slate-400 px-1 py-0.5 text-center">{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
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