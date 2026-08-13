import React from 'react';

// Tabela 1 — Especificações espessura PS1-22
const DADOS_PS1 = [
  { mm: 12, pol: '15/32', min: '11,2', max: '12,7' },
  { mm: 15, pol: '19/32', min: '14,3', max: '15,9' },
  { mm: 18, pol: '23/32', min: '17,5', max: '19' },
];

// Tabela 3 — Espessura do painel (EN 315) CE2+
const DADOS_EN315 = [
  { esp: 9, min: '8,33', max: '9,47' },
  { esp: 12, min: '11,24', max: '12,56' },
  { esp: 15, min: '14,15', max: '15,65' },
  { esp: 18, min: '17,06', max: '18,74' },
  { esp: 20, min: '19', max: '20,8' },
  { esp: 21, min: '19,97', max: '21,83' },
  { esp: 22, min: '20,94', max: '22,86' },
  { esp: 24, min: '22,88', max: '24,92' },
  { esp: 27, min: '25,25', max: '27,81' },
  { esp: 30, min: '28,1', max: '30,9' },
];

const th = "border border-slate-500 px-1.5 py-0.5 text-center text-[10px] font-bold bg-slate-200 text-slate-800";
const td = "border border-slate-500 px-1.5 py-0.5 text-center text-[10px] text-slate-800";

export default function TabelasEspecificacoesLixadeira() {
  return (
    <div className="mb-4 border border-slate-300 rounded-lg p-3 bg-white">
      {/* Logos */}
      <div className="flex items-center justify-center gap-6 mb-3 pb-3 border-b border-slate-200">
        <img
          src="https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/da93a2432_image.png"
          alt="Madeireira Casagrande"
          className="h-12 w-auto object-contain"
        />
        <img
          src="https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/aec212cac_image.png"
          alt="Fibranova e Eucatex"
          className="h-12 w-auto object-contain"
        />
      </div>

      {/* Três tabelas lado a lado */}
      <div className="flex flex-col lg:flex-row gap-3 items-start">
        {/* Tabela 1 — PS1-22 */}
        <table className="border-collapse flex-shrink-0">
          <thead>
            <tr>
              <th colSpan={4} className={th}>Especificações espessura PS1-22</th>
            </tr>
            <tr>
              <th colSpan={2} className={`${th} bg-slate-100`}>Espessura Nominal</th>
              <th colSpan={2} className={`${th} bg-slate-100`}>Tolerância</th>
            </tr>
            <tr>
              <th className={th}>mm</th>
              <th className={th}>Pol</th>
              <th className={th}>Min</th>
              <th className={th}>Máx</th>
            </tr>
          </thead>
          <tbody>
            {DADOS_PS1.map((r, i) => (
              <tr key={i}>
                <td className={td}>{r.mm}</td>
                <td className={td}>{r.pol}</td>
                <td className={td}>{r.min}</td>
                <td className={td}>{r.max}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Tabela 2 — CE4 */}
        <table className="border-collapse flex-shrink-0">
          <thead>
            <tr>
              <th className={th}>Especificações espessura CE4</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={`${td} font-semibold py-3`}>± 0,7mm</td>
            </tr>
          </tbody>
        </table>

        {/* Tabela 3 — EN 315 CE2+ */}
        <table className="border-collapse flex-1">
          <thead>
            <tr>
              <th className={th}>Espessura do painel (EN 315) CE2+</th>
              <th colSpan={2} className={th}>Tolerância (mm)</th>
            </tr>
            <tr>
              <th className={th}>&nbsp;</th>
              <th className={th}>Min</th>
              <th className={th}>Máx</th>
            </tr>
          </thead>
          <tbody>
            {DADOS_EN315.map((r, i) => (
              <tr key={i}>
                <td className={td}>{r.esp}</td>
                <td className={td}>{r.min}</td>
                <td className={td}>{r.max}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}