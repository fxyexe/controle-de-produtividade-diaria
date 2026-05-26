import React, { useState, useRef, useEffect } from 'react';
import { Plus, ChevronDown } from 'lucide-react';

const STORAGE_KEY_OBS = 'laminacao_obs_extras';
const STORAGE_KEY_RESP = 'laminacao_resp_extras';
const STORAGE_KEY_MATERIAL = 'laminacao_material_extras';

const OBS_OPCOES_PADRAO = [
  "Acabou as toras cozidas",
  "Toras fofas",
  "Toras fofas, esfarelentas",
  "Toras muito duras torno com dificuldade de laminar",
  "Qualidade de toras esverdeadas e duras espess até 4.0",
  "07:00 torno parado, problemas para ajustar o torno",
  "14:15 troca de madeira",
  "10:10 quebrou picador",
  "14:00 acabou eucalipto",
  "14:40 as 16:30 torno parado",
  "15:00 torno em manutenção",
  "15:40 troca de madeira",
  "15:00 parou produção",
  "Acompanhando no torno problemas na espessura",
  "Acompanhando madeira no secador",
  "Aguardando tempo de cozimento das toras",
  "Algum pontos de azulamento",
  "Algumas lâminas c/ erro corte serra",
  "Algumas lâminas com largura baixa devido regulagem errada no torno",
  "Algumas lâminas com pontos baixos(3.3) infor João Gravi",
  "Alinhamento dos pacotes NC",
  "Alinhando torno (troca de faca)",
  "Alinhando torno BENECK1",
  "Altura N/ lado etiqueta infor João Gravi",
  "As 3 primeiras láminas com espess acima 4,0 infor João Gravi",
  "As 3 últimas lâminas com ondulação feito eternite infor João Gravi",
  "Aumentado largura a pedido do João",
  "Azulamento",
  "Bolsas de resina",
  "Bolsas de resina acima do permitido",
  "Casca na cabeceira acima do permitido",
  "Casca NC",
  "classificação do retalho NC",
  "Claudinei ifn. ter quebrado rolo",
  "Claudinei inf. ser problemas na serra",
  "Como também pontos baixos 3,1 infor João Gravi",
  "Comprimento acima",
  "Comprimento baixo",
  "Comprimento baixo , info Claudinei segundo ele disse que 1 a baixo vai",
  "Das 17;00horas até as 17:35 diálogos com os técnicos de segurança",
  "Das lâminas tanto lado etiqueta e as vezes dos 2 lados.",
  "DDS DAS 23;00as 23;15.",
  "Demora em arrumar o esquadro",
  "Desbitolando cabeceira na primeira lâmina",
  "Desbitolando cabeceira ultima lâmina",
  "Desbitolando cabeceira ambos os lados",
  "Desbitolando cabeceiras",
  "Desbitolando lateral",
  "Desbitolando uma das cabeceiras",
  "Desde o inicio da espessura 3,1 toras cruas (tanque 02))",
  "Diferença altura de um lado p/ outro",
  "dificuldade para abaixar a espessura",
  "Durante o turno diversas vezes infor João Gravi sobre as ondulação e desbitolando.",
  "Durante o turno varias vezes foi preciso passar a lima ou a pedra",
  "Encntrado espessura no reveso ate 3,5 infor João Gravi",
  "Encontrado pontos elevados na espessura até 4,0 infor João",
  "Erro de guilhotina (corte 1⁰ lâmina)",
  "Erro de guilhotina (parada no meio do corte)",
  "espessura acima segundo jean ele tinha passado a lima na faca.",
  "ESPESSURA baixa na primeira lâmina",
  "Espessura 4.0 toras fofas segundo torneiro,",
  "Espessura acima",
  "Espessura acima conferido no torno ok",
  "Espessura acima lado ajudante infor João Gravi",
  "Espessura acima nas 3 primeiras láminas( 4,0)",
  "Espessura acima nas laterais infor JOÃO GRAVI",
  "Espessura acima primeira lâmina",
  "Espessura acima um lado cabeceira",
  "espessura acima, dificuldade para abaixar a espessura, info Claudinei (Não resolvido)",
  "espessura alta ate 5.0 , info Claudinei e segundo ele são toras fofas",
  "Espessura baixa",
  "Espessura baixa nas toras novas",
  "Espessura baixa um lado cabeceira",
  "Espessura em variação e laminas se quebrando lado operador",
  "Esquadro não esta mantendo",
  "Etiqueta incorreta",
  "Excesso de rachadura",
  "Falha do canivete",
  "Falha no corte da serra",
  "Feito apenas acompanhando no torno",
  "Feito somente o alinhamento",
  "Final de tora desbitolado",
  "Fora de esquadro confe no torno ok",
  "Fora de esquadro na ultima lâmina",
  "Fora de esquadro, lâminas c/ erro corte da serra",
  "Fora do esquadro",
  "Guilhotina não esta cortando",
  "Inicio da produçãoas 17; 15( problemas eletricos)",
  "João acompanhando junto",
  "Lâminas atravessando no torno",
  "Lâminas c/ erro corte da serra",
  "Lâminas desbitoladas o meio do pct",
  "Laminas quebradiças",
  "Lâminas resinentas",
  "Lâminas resinentas e quebradiças",
  "Laminas soltando pedaços de tão velhas",
  "Largur acima ,conferido no torno ok",
  "Largura abaixo na última lâmina",
  "Largura baixa na primeira e última lâmina",
  "Largura abaixo",
  "Largura abaixo no retalho",
  "Largura acima",
  "Largura acima lado corte",
  "Largura acima na primeira lâmina",
  "Largura acima parado no meio do corte",
  "Largura acima última lâmina",
  "Largura acima, lado do corte",
  "Largura baixa um lado da cabeceira",
  "Madeira o torno c/ variação de espessura",
  "Marca de dente",
  "Marcando pacote de exportação",
  "Ondulação cabeceira lado ajudante",
  "Ondulação nas cabeceiras",
  "Ondulação no meio do pacote",
  "Ondulação um lado da cabeceira",
  "Ondulaçãodo lado etiqueta(operador)",
  "Pct N/C menina aprendendo",
  "Penúltima lâmina fora de esquadro.",
  "Pontos de espessura acima toras rígidas",
  "Primeira lâmina c/ espessura baixa",
  "Primeira lâmina c/ espessura acima",
  "Primeira lâmina desbitolada",
  "Primeiro fueiro,toras cruas,inf Silvio",
  "Problemas na faca",
  "Problemas na faca da guilhotina",
  "Problemas no picador",
  "Quantidade de laminas no pct N/C",
  "Queda geral de energia",
  "Rachaduras",
  "resolvendo problema de espessura",
  "Reunião da cipaa das 16:00 horas até as 16:30 tornos aos cuidados de João Gravi",
  "Revezo",
  "Revezo forte",
  "Rt gilhotinado no meio do pct",
  "Segundo fueiro toras cozidas",
  "Sem pct para inspeção",
  "Sem pct prara inpenção torno parado( corrente do lixo enrroscada)",
  "Sobra de toras turno da noite",
  "tirando espessura mais alta por conta de toras cruas (João solicitou)",
  "Tora curta",
  "Toras duras",
  "Toras finas e mais novas espessura 2,8 as demais ok",
  "Toras amarelas com espessura baixa",
  "Toras amarelas duras espessura acima",
  "Toras amarelas espessura acima",
  "toras amarelas, duras com espessura até 4,0",
  "Toras c/ casca",
  "Toras cruas primeiro fueiro",
  "Toras cruas(aberto tanque antes do tempo)",
  "Toras duras arrebentado a cabeceira",
  "Toras duras com espessura acima",
  "Toras duras e seca variando espessura",
  "Toras duras espessura baixa",
  "Toras duras patinando no torno",
  "Toras duras variando a espessura",
  "Toras esfarelenta espessura acima",
  "Toras esfarelentas espessura 3,0 nas demais ok",
  "TORAS FINAS",
  "Toras finas ,frias e novas espessuras 3,0 (infor João Gravi)",
  "Toras fofas",
  "Toras fofas com espessura acima",
  "Toras fofas,esfarelentas",
  "Toras fora da faca ,arrebentando cabeceira",
  "Toras fria fora do taque desde o início do turno",
  "Toras frias",
  "Toras frias sobra do turno da noite",
  "Toras frias espessura baixa",
  "Toras frias fora do tanque",
  "Toras frias sobra dia anterior",
  "Toras muito duras e esfarelentas torno com dificuldade de laminar",
  "Toras novas e velhas variando a espessura",
  "Toras novas c/ espessura baixa",
  "Toras novas e velhas",
  "Toras novas p/ miolo",
  "Toras quente e fria",
  "Toras quente e fria ( variando a espessura)",
  "Toras resinentas",
  "Toras secas",
  "Toras secas c/ ondulação",
  "Toras secas espessura baixa",
  "Toras secas variando a espessura",
  "Toras velhas com espessura acima",
  "Toras velhas e secas",
  "Toras vermelhas",
  "Torneiro passou a pedra",
  "Torno em manutenção",
  "Torno parado várias vezes",
  "Torno parado ,reunião dos torneiros",
  "Torno não esta mantendo a espessura",
  "Torno parado",
  "Torno parado das 19.00 até as 19;30,( mecanica)",
  "Torno parado problemas com o pistão(00:30 ate (01; 30)",
  "Troca de faca as 20:20",
  "Troca de madeira as 01;50",
  "Troca de madeira as 18 ;40(128×126×3.1",
  "Troca de madeira as 19: 15",
  "Troca de madeira as 20;00",
  "Troca de madeira as( 19 40)",
  "Ultima lâmina fora de esquadro inf João Gravi",
  "Variação de largura de um lado p/ outro",
  "Variação de espessura",
  "Variação de espessura lateral",
  "Variação de espessura na cabeceira",
  "Variação de espessura na lateral e cabeceira",
  "Variação de largura",
  "Variação de largura na primeira lâmina",
  "variação de largura e espessura de um lado para outro",
  "Variação de largura na última lâmina",
  "Variação de largura penúltima e última lâmina",
  "Variação de toras (qualidade)",
  "Variação espessura um lado cabeceira",
  "Variação no comprimento",
  "Variação no diâmetro das toras",
];

const MATERIAL_OPCOES_PADRAO = [
  "Capa COLAGEM",
  "Capa PALM TRADE",
  "Capa PLAY WOOD",
  "Miolão COLAGEM",
  "Miolo COLAGEM",
  "CAPA JES PANELS",
  "Miolo MERCADO INTERNO",
  "Miolo PALM TRADE",
  "Capa Mercado Interno",
  "CAPA NATURAL TRADE",
  "Capa LAMAZON",
  "N/D",
  "Capa ASIA PLY WOOD",
];

const RESP_OPCOES_PADRAO = [
  "CLAUDINEI",
  "GUILHOTINEIRA",
  "JOÃO",
  "JOAO GRAVI",
  "JOÃO/ CLAUDINEI",
  "JUVENAL",
  "NAARA",
  "TORNEIRO",
  "JoãoGr/Torneiro",
  "GUILHOTINEIRA/TORNEIRO",
  "GUILHOTINEIRA/CLAUDINEI",
  "CLAUDINEI/MOISES",
];

function getExtras(key) {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
}
function setExtras(key, arr) {
  localStorage.setItem(key, JSON.stringify(arr));
}

export { OBS_OPCOES_PADRAO, RESP_OPCOES_PADRAO, MATERIAL_OPCOES_PADRAO };

export default function DropdownEditavel({ value, onChange, disabled, tipo = 'obs' }) {

  // RESPONSAVEL vira texto livre
  if (tipo === 'resp') {
    return (
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full bg-transparent text-white text-xs px-1 py-1 focus:outline-none focus:bg-slate-700"
        style={{ minHeight: 'unset', minWidth: 'unset' }}
      />
    );
  }

  const storageKey = tipo === 'resp'
    ? STORAGE_KEY_RESP
    : tipo === 'material'
    ? STORAGE_KEY_MATERIAL
    : STORAGE_KEY_OBS;

  const opcoesPadrao = tipo === 'resp'
    ? RESP_OPCOES_PADRAO
    : tipo === 'material'
    ? MATERIAL_OPCOES_PADRAO
    : OBS_OPCOES_PADRAO;

  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setAberto(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [aberto]);

  useEffect(() => {
    if (aberto && inputRef.current) inputRef.current.focus();
  }, [aberto]);

  const todasOpcoes = [...opcoesPadrao, ...extras];
  const filtradas = busca.trim()
    ? todasOpcoes.filter(o => o.toLowerCase().includes(busca.toLowerCase()))
    : todasOpcoes;

  const selecionar = (opcao) => {
    onChange(opcao);
    setAberto(false);
    setBusca('');
  };

  const adicionarNova = () => {
    const nova = novaOpcao.trim();
    if (!nova) return;
    const novasExtras = [...extras, nova];
    setExtrasState(novasExtras);
    setExtras(storageKey, novasExtras);
    onChange(nova);
    setNovaOpcao('');
    setAdicionando(false);
    setAberto(false);
  };

  if (disabled) {
    return (
      <div className="w-full text-white text-xs px-1 py-1 truncate" title={value || ''}>
        {value || ''}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative w-full">
      <div
        onClick={() => { setAberto(!aberto); setBusca(''); setAdicionando(false); }}
        className="w-full flex items-center justify-between cursor-pointer bg-transparent hover:bg-slate-700 px-1 py-1 group"
        style={{ minHeight: 'unset', minWidth: 'unset' }}
      >
        <span className="text-white text-xs truncate flex-1" title={value || ''}>
          {value || <span className="text-slate-500">—</span>}
        </span>
        <ChevronDown className="w-3 h-3 text-slate-500 group-hover:text-slate-300 shrink-0 ml-0.5" />
      </div>

      {aberto && (
        <div
          className="absolute z-[9999] bg-slate-800 border border-slate-600 rounded-lg shadow-2xl"
          style={{ top: '100%', left: 0, minWidth: '220px', maxWidth: '320px', maxHeight: '280px', display: 'flex', flexDirection: 'column' }}
        >
          {/* Busca */}
          <div className="p-1.5 border-b border-slate-700">
            <input
              ref={inputRef}
              type="text"
              value={busca}
              onChange={e => setBusca(e.target.value)}
              placeholder="Buscar..."
              className="w-full bg-slate-700 text-white text-xs px-2 py-1 rounded focus:outline-none focus:ring-1 focus:ring-green-500"
              style={{ minHeight: 'unset', minWidth: 'unset' }}
              onClick={e => e.stopPropagation()}
            />
          </div>

          {/* Lista */}
          <div className="overflow-y-auto flex-1" style={{ maxHeight: '180px' }}>
            {filtradas.length === 0 && (
              <div className="text-slate-500 text-xs text-center py-3">Nenhuma opção encontrada</div>
            )}
            {filtradas.map((opcao, i) => (
              <div
                key={i}
                onClick={() => selecionar(opcao)}
                className={`px-2 py-1.5 text-xs cursor-pointer hover:bg-green-700/60 truncate ${value === opcao ? 'bg-green-900/50 text-green-300' : 'text-white'}`}
                title={opcao}
              >
                {opcao}
              </div>
            ))}
          </div>

          {/* Adicionar nova */}
          <div className="border-t border-slate-700 p-1.5">
            {adicionando ? (
              <div className="flex gap-1">
                <input
                  type="text"
                  value={novaOpcao}
                  onChange={e => setNovaOpcao(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') adicionarNova(); if (e.key === 'Escape') setAdicionando(false); }}
                  placeholder="Nova opção..."
                  autoFocus
                  className="flex-1 bg-slate-700 text-white text-xs px-2 py-1 rounded focus:outline-none focus:ring-1 focus:ring-green-500"
                  style={{ minHeight: 'unset', minWidth: 'unset' }}
                  onClick={e => e.stopPropagation()}
                />
                <button
                  onClick={adicionarNova}
                  className="bg-green-600 hover:bg-green-700 text-white text-xs px-2 rounded"
                  style={{ minHeight: 'unset', minWidth: 'unset' }}
                >
                  OK
                </button>
              </div>
            ) : (
              <button
                onClick={(e) => { e.stopPropagation(); setAdicionando(true); }}
                className="w-full flex items-center justify-center gap-1 text-xs text-green-400 hover:text-green-300 hover:bg-slate-700 rounded py-1"
                style={{ minHeight: 'unset', minWidth: 'unset' }}
              >
                <Plus className="w-3 h-3" /> ADICIONAR +
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}