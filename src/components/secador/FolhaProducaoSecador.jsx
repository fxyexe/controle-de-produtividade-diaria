import React, { useState } from 'react';

const LINHAS = 14;
const COLUNAS = ['Espécie', '% Umidade', 'Espessura', 'Comprimento', 'Largura', 'Nº Folhas Altura', 'Desconto 30%', 'M³'];
const TURNOS = ['1', '2', '3', '4'];
const TURMAS = ['A', 'B', 'C', 'D', 'E'];

const HORARIOS = {
  A: { inicio: '00:00', fim: '06:00' },
  B: { inicio: '06:00', fim: '12:00' },
  C: { inicio: '12:00', fim: '18:00' },
  D: { inicio: '18:00', fim: '00:00' },
  E: { inicio: '', fim: '' },
};

function Caixa({ marcado, onClick }) {
  return (
    <span
      onClick={onClick}
      className={`inline-flex items-center justify-center w-7 h-7 border-2 border-black text-base font-bold leading-none select-none ${
        marcado ? 'bg-slate-900 text-white' : 'bg-white text-black'
      } ${onClick ? 'cursor-pointer' : ''}`}
    >
      {marcado ? 'X' : ''}
    </span>
  );
}

function dataHoje() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${String(d.getFullYear()).slice(-2)}`;
}

export default function FolhaProducaoSecador({ secador = '', equipe = '', operador = '' }) {
  const horario = HORARIOS[equipe] || { inicio: '', fim: '' };
  const [turno, setTurno] = useState(null);

  return (
    <div className="bg-white border-2 border-black text-black font-sans">
      {/* Cabeçalho: empresa/título + dados do documento */}
      <div className="grid grid-cols-[1fr_auto] border-b-2 border-black">
        <div className="px-4 py-3 border-r border-black">
          <div className="text-sm font-semibold leading-tight">Brasnile Industrial Ltda.</div>
          <div className="text-xl font-bold tracking-wide mt-1">PRODUÇÃO DO SECADOR</div>
        </div>
        <div className="grid grid-cols-2 text-xs">
          <div className="px-3 py-1.5 border-r border-b border-black font-semibold">RP-21</div>
          <div className="px-3 py-1.5 border-b border-black">Revisão: 01</div>
          <div className="px-3 py-1.5 border-r border-black">Data: 17/09/2024</div>
          <div className="px-3 py-1.5">Aprovado: Marcos</div>
        </div>
      </div>

      {/* Dados da folha */}
      <div className="grid grid-cols-2 text-[13px] border-b-2 border-black">
        <div className="flex items-center px-3 py-2 border-r border-b border-black gap-1.5">
          <span className="font-semibold">Data:</span>
          <span>{dataHoje()}</span>
        </div>
        <div className="flex items-center gap-3 px-3 py-2 border-b border-black">
          <span className="font-semibold">Turno:</span>
          {TURNOS.map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <span className="font-semibold">{t}</span>
              <Caixa marcado={turno === t} onClick={() => setTurno(t)} />
            </span>
          ))}
        </div>
        <div className="flex items-center px-3 py-2 border-r border-b border-black gap-1.5">
          <span className="font-semibold">Nome do Secador:</span>
          <span className="uppercase">{secador}</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 border-b border-black">
          <span className="font-semibold">Turma:</span>
          {TURMAS.map((l) => (
            <span key={l} className="flex items-center gap-1.5">
              {l}
              <Caixa marcado={equipe === l} />
            </span>
          ))}
        </div>
        <div className="flex items-center gap-3 px-3 py-2 border-r border-b border-black">
          <span className="font-semibold">Horário de Trabalho</span>
          <span>Início:</span>
          <span className="inline-block w-20 text-center border-b border-black text-base">{horario.inicio}</span>
          <span>Fim:</span>
          <span className="inline-block w-20 text-center border-b border-black text-base">{horario.fim}</span>
        </div>
        <div className="flex items-center px-3 py-2 border-b border-black gap-1.5">
          <span className="font-semibold">Nome do Operador:</span>
          <span>{operador}</span>
        </div>
        <div className="col-span-2 px-3 py-2 text-xs text-slate-600">
          Total da Produção M³:{' '}
          <span className="inline-block w-32 text-center border-b border-black text-black font-semibold text-base">&nbsp;</span>
        </div>
      </div>

      {/* Tabela de produção */}
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>
            {COLUNAS.map((c, i) => (
              <th
                key={c}
                className={`border border-black px-2 py-2 font-semibold text-center ${i === 0 ? 'min-w-[120px]' : ''} ${i === 7 ? 'min-w-[90px]' : ''}`}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: LINHAS }, (_, r) => (
            <tr key={r}>
              {COLUNAS.map((c, i) => (
                <td key={c} className={`border border-black h-9 px-2 ${i === 7 ? 'text-right' : ''}`}>&nbsp;</td>
              ))}
            </tr>
          ))}
          <tr>
            <td colSpan={7} className="border border-black px-3 py-2 font-bold text-right text-sm">
              Total da Produção M³:
            </td>
            <td className="border border-black h-10 px-2 text-right font-bold">&nbsp;</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}