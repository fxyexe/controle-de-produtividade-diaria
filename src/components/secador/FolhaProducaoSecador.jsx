import React from 'react';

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

function Caixa({ marcado }) {
  return (
    <span className="inline-flex items-center justify-center w-[15px] h-[15px] border border-black text-[10px] font-bold leading-none">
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

  return (
    <div className="bg-white border-2 border-black text-black font-sans">
      {/* Cabeçalho: empresa/título + dados do documento */}
      <div className="grid grid-cols-[1fr_auto] border-b-2 border-black">
        <div className="px-3 py-2 border-r border-black">
          <div className="text-[11px] font-semibold leading-tight">Brasnile Industrial Ltda.</div>
          <div className="text-[15px] font-bold tracking-wide mt-0.5">PRODUÇÃO DO SECADOR</div>
        </div>
        <div className="grid grid-cols-2 text-[10px]">
          <div className="px-2 py-1 border-r border-b border-black font-semibold">RP-21</div>
          <div className="px-2 py-1 border-b border-black">Revisão: 01</div>
          <div className="px-2 py-1 border-r border-black">Data: 17/09/2024</div>
          <div className="px-2 py-1">Aprovado: Marcos</div>
        </div>
      </div>

      {/* Dados da folha */}
      <div className="grid grid-cols-2 text-[11px] border-b-2 border-black">
        <div className="flex items-center px-2 py-1 border-r border-b border-black">
          <span className="font-semibold mr-1.5">Data:</span>
          <span>{dataHoje()}</span>
        </div>
        <div className="flex items-center gap-2 px-2 py-1 border-b border-black">
          <span className="font-semibold">Turno:</span>
          {TURNOS.map((t) => (
            <span key={t} className="flex items-center gap-0.5">
              {t}
              <Caixa />
            </span>
          ))}
        </div>
        <div className="flex items-center px-2 py-1 border-r border-b border-black">
          <span className="font-semibold mr-1.5">Nome do Secador:</span>
          <span className="uppercase">{secador}</span>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-1 border-b border-black">
          <span className="font-semibold">Turma:</span>
          {TURMAS.map((l) => (
            <span key={l} className="flex items-center gap-0.5">
              {l}
              <Caixa marcado={equipe === l} />
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2 px-2 py-1 border-r border-b border-black">
          <span className="font-semibold">Horário de Trabalho</span>
          <span>Início:</span>
          <span className="inline-block w-14 text-center border-b border-black">{horario.inicio}</span>
          <span>Fim:</span>
          <span className="inline-block w-14 text-center border-b border-black">{horario.fim}</span>
        </div>
        <div className="flex items-center px-2 py-1 border-b border-black">
          <span className="font-semibold mr-1.5">Nome do Operador:</span>
          <span>{operador}</span>
        </div>
        <div className="col-span-2 px-2 py-1 text-[10px] text-slate-600">
          Total da Produção M³:{' '}
          <span className="inline-block w-24 text-center border-b border-black text-black font-semibold">&nbsp;</span>
        </div>
      </div>

      {/* Tabela de produção */}
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr>
            {COLUNAS.map((c, i) => (
              <th
                key={c}
                className={`border border-black px-1 py-1 font-semibold text-center ${i === 0 ? 'min-w-[90px]' : ''} ${i === 7 ? 'min-w-[70px]' : ''}`}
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
                <td key={c} className={`border border-black h-6 px-1 ${i === 7 ? 'text-right' : ''}`}>&nbsp;</td>
              ))}
            </tr>
          ))}
          <tr>
            <td colSpan={7} className="border border-black px-2 py-1 font-bold text-right">
              Total da Produção M³:
            </td>
            <td className="border border-black h-7 px-1 text-right font-bold">&nbsp;</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}