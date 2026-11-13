import React, { useState } from 'react';

const LINHAS_INICIAIS = 6;
const COLUNAS = [
  { label: 'Espécie', campo: 'especie', largura: 'min-w-[240px]', alinhamento: 'text-left' },
  { label: '% Umidade', campo: 'umidade', largura: 'min-w-[110px]', alinhamento: 'text-center' },
  { label: 'Espessura', campo: 'espessura', largura: 'min-w-[110px]', alinhamento: 'text-center' },
  { label: 'Comprimento', campo: 'comprimento', largura: 'min-w-[130px]', alinhamento: 'text-center' },
  { label: 'Largura', campo: 'largura', largura: 'min-w-[110px]', alinhamento: 'text-center' },
  { label: 'Nº Folhas Altura', campo: 'folhas_altura', largura: 'min-w-[140px]', alinhamento: 'text-center' },
  { label: 'Desconto 50%', campo: 'desconto', largura: 'min-w-[130px]', alinhamento: 'text-center' },
  { label: 'M³', campo: 'm3', largura: 'min-w-[130px]', alinhamento: 'text-right' },
];

const criarLinha = () => ({ especie: '', umidade: '', espessura: '', comprimento: '', largura: '', folhas_altura: '', desconto: '', m3: '' });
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
  const [linhas, setLinhas] = useState(() => Array.from({ length: LINHAS_INICIAIS }, criarLinha));

  const atualizar = (idx, campo, valor) => {
    setLinhas((prev) => {
      const copia = prev.map((l, i) => (i === idx ? { ...l, [campo]: valor } : l));
      const ultima = copia[copia.length - 1];
      if (Object.values(ultima).some((v) => String(v).trim() !== '')) copia.push(criarLinha());
      return copia;
    });
  };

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
            {COLUNAS.map((c) => (
              <th key={c.campo} className={`border border-black px-2 py-2 font-semibold text-center ${c.largura}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha, idx) => (
            <tr key={idx}>
              {COLUNAS.map((c) => (
                <td key={c.campo} className="border border-black h-9 px-1">
                  <input
                    value={linha[c.campo]}
                    onChange={(e) => atualizar(idx, c.campo, e.target.value)}
                    className={`w-full h-full bg-transparent border-0 outline-none text-[13px] px-1 ${c.alinhamento}`}
                  />
                </td>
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