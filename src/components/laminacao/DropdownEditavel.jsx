import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Plus, ChevronDown } from 'lucide-react';

const STORAGE_KEY_OBS = 'laminacao_obs_extras';
const STORAGE_KEY_RESP = 'laminacao_resp_extras';
const STORAGE_KEY_MATERIAL = 'laminacao_material_extras';

const OBS_OPCOES_PADRAO = [
  "Fora de esquadro  lãminas c/ erro de corte da serra",
  "07:00 as 09:00 torno parado , manutenção",
  "07:00 e 08:00 horarios perdido na outra planilha",
  "08:00 torno parado p/ manutenção (quebrou)",
  "11:00  parou produção ( Manutenção)",
  "12:00 reunião com os homens",
  "12:00 Troca de madeira",
  "13:00 Picador parado",
  "14:00  as  14:45 torno parado",
  "16:00 acabou as toras , parou produção",
  "16:00 reiniciou  produção",
  "16:00 torno quebrado",
  "8:30 iniciou produção",
  "Acompanhando  no torno  problemas na espessura",
  "Acompanhando madeira no secador",
  "Algumas lâminas c/ erro corte serra",
  "Algumas lâminas com pontos baixos(3 .3) infor João Gravi",
  "Alinhamento dos pacotes NC",
  "alinhando os tornos",
  "Alinhando torno BENECK1",
  "Altura N/  lado etiqueta  infor João Gravi",
  "As 3 últimas lâminas com ondulação   feito eternite infor João Gravi",
  "Aumentado largura  a pedido do João",
  "Azulamento",
  "Bolsas de resina",
  "Bolsas de resina acima do permitido",
  "Canivete arrebentando a cabeceira",
  "Casca NC",
  "classificação do retalho NC",
  "Comprimento acima",
  "Comprimento baixo",
  "Comprimento baixo , info Claudinei segundo ele disse que 1 a baixo vai",
  "Daniel fazendo manutenção no torno",
  "Das 17:30 até  as 18:00 regulando torno problemas com a espessura (não se mantia)",
  "Desbitolando  cabeceira ultima  lâmina",
  "Desbitolando cabeceira ambos  os lados",
  "Desbitolando cabeceira primeira lâmina",
  "Desbitolando cabeceiras",
  "Desbitolando uma das cabeceiras",
  "Diferença altura de um lado p/ outro",
  "Durante o turno encontrado espessura baixa  (toras fria(1.5a1.7)",
  "Encontrado também alguns erros de contra faca",
  "Erro de guilhotina (corte 1⁰ lâmina)",
  "Erro de guilhotina (parada no meio do corte)",
  "Espessura  baixa na primeira  lâmina",
  "Espessura acima",
  "Espessura acima na última lâmina",
  "Espessura acima primeira lâmina",
  "Espessura acima um lado cabeceira",
  "espessura alta ate 5.0 , info Claudinei e segundo ele são toras fofas",
  "Espessura baixa",
  "espessura baixa nas cabeceiras",
  "Espessura no Revezo até 4,0 infor João Gravi",
  "Esquadro não esta mantendo",
  "Etiqueta incorreta",
  "Excesso de rachadura",
  "Falha do canivete",
  "Falha na marcação da tinta vermelha",
  "Falha no corte da serra",
  "Feito apenas acompanhando no torno",
  "Feito somente o alinhamento",
  "Final de tora desbitolado",
  "Fora do esquadro",
  "horário das  14:00 e das 15:00 problema em salvar planilha, info Ruan (não resolvido)",
  "Lâminas  atravessadas no pct",
  "Lâminas batendo na proteção  do elevador,  quebrando  lateral",
  "Laminas c/ erro de corte da motosserra",
  "Lâminas desbitoladas o meio do pct",
  "Lâminas quebradiças",
  "Lâminas resinentas",
  "Lâminas resinentas e quebradiças",
  "Largura abaixo",
  "Largura abaixo na  última lamina",
  "Largura abaixo na última lâmina",
  "Largura acima",
  "Largura acima na primeira lâmina",
  "Largura acima na ultima lâmina",
  "Largura acima um lado da cabeceira",
  "Largura baixa um lado da cabeceira",
  "Lixo no meio do pct",
  "Madeira no torno  desbitolando a cabeceira",
  "Marca de dente",
  "Marcando pacote de exportação",
  "não salvou as anotações (problema no tablet)",
  "Ondulação cabeceira última lâmina",
  "Ondulação nas cabeceiras",
  "Ondulação no meio do pacote",
  "Ondulação um lado da cabeceira",
  "Picador parado",
  "Primeira  lâmina c/ espessura baixa",
  "Primeira lâmina desbitolada",
  "Problema elétrico",
  "Problemas na bomba tinta",
  "Problemas na faca da guilhotina",
  "Quantidade de laminas no pct N/C",
  "Rachaduras",
  "Resolvendo problema de esquadro torno 5",
  "Reunião com a  segurança",
  "Revezo",
  "Revezo forte",
  "Revezo forte nas toras secas",
  "Rt gilhotinado no meio do pct",
  "Sem pct para inspeção",
  "Sobra do dia anterior ( Silvio informou)",
  "Tirando capa A a partir das 9:00",
  "tirando espessura acima (secador pegando espessura baixa)",
  "tirando largura acima devido saindo baixa no secador",
  "Tora curta",
  "Toras amarelas  com espessura  baixa",
  "Toras amarelas espessura acima",
  "Toras cruas",
  "Toras duras",
  "Toras duras com espessura acima",
  "Toras duras espessura baixa",
  "Toras duras patinando no torno",
  "Toras duras torno com bastante dificuldade pra laminar",
  "Toras esfarelenta espessura  acima",
  "Toras esfarelentas espessura  3,0 nas demais ok",
  "toras finas",
  "Toras fofas",
  "Toras fofas com espessura  acima",
  "Toras fofas variando a espessura",
  "Toras fora do tanque",
  "Toras frias",
  "Toras novas e velhas",
  "Toras novas p/ miolo",
  "Toras quente e fria",
  "Toras resinentas",
  "Toras secas",
  "Toras secas  variando a espessura lateral",
  "Toras secas c/ ondulação",
  "Toras secas espessura  baixa",
  "Toras velhas e secas",
  "Toras vermelhas",
  "Torno  parado  várias vezes",
  "Torno parado",
  "Variação  de largra de um lado p/ outro",
  "Variação de espessura",
  "Variação de espessura na  cabeceira",
  "Variação de espessura na  lateral",
  "Variação de largura",
  "Variação de largura entre lâminas",
  "Variação de largura na primeira lâmina",
  "Variação de largura última lâmina",
  "Variação de toras (qualidade)",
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
  "JUVENAL",
  "JUVENAL/JOÃO",
  "MOISES",
  "MOISES/ CLAUDINEI",
  "MOISES/TORNEIRO",
  "TORNEIRO",
  "TORNEIRO/ JOÃO",
  "Torneiro/João Gravi",
];

function getExtras(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
}

function setExtras(key, arr) {
  localStorage.setItem(key, JSON.stringify(arr));
}

export {
  OBS_OPCOES_PADRAO,
  RESP_OPCOES_PADRAO,
  MATERIAL_OPCOES_PADRAO
};

export default function DropdownEditavel({
  value,
  onChange,
  disabled,
  tipo = 'obs'
}) {
  // Todos os hooks DEVEM vir antes de qualquer return condicional
  const storageKey =
    tipo === 'material' ? STORAGE_KEY_MATERIAL :
    tipo === 'resp' ? STORAGE_KEY_RESP : STORAGE_KEY_OBS;

  const opcoesPadrao =
    tipo === 'material' ? MATERIAL_OPCOES_PADRAO :
    tipo === 'resp' ? RESP_OPCOES_PADRAO : OBS_OPCOES_PADRAO;

  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [extras, setExtrasState] = useState(() => getExtras(storageKey));
  const [novaOpcao, setNovaOpcao] = useState('');
  const [adicionando, setAdicionando] = useState(false);
  const [dropPos, setDropPos] = useState({ top: 0, left: 0 });

  const ref = useRef(null);
  const inputRef = useRef(null);
  const portalRef = useRef(null);

  useEffect(() => {
    if (!aberto) return;
    const handler = (e) => {
      const dentroTrigger = ref.current && ref.current.contains(e.target);
      const dentroPortal = portalRef.current && portalRef.current.contains(e.target);
      if (!dentroTrigger && !dentroPortal) {
        setAberto(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [aberto]);

  // Calcula posição do dropdown usando getBoundingClientRect (portal)
  useEffect(() => {
    if (!aberto || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dropWidth = 260;
    const left = rect.left + dropWidth > window.innerWidth - 8
      ? rect.right - dropWidth
      : rect.left;
    setDropPos({ top: rect.bottom + window.scrollY, left: left + window.scrollX });
  }, [aberto]);

  const todasOpcoes = [...opcoesPadrao, ...extras];

  const filtradas = busca.trim()
    ? todasOpcoes.filter((o) =>
        o.toLowerCase().includes(busca.toLowerCase())
      )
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
      <div
        className="w-full text-white text-xs px-1 py-1 truncate"
        title={value || ''}
      >
        {value || ''}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative w-full">

      {/* BOTÃO */}
      <div
        onClick={() => {
          setAberto(!aberto);
          setBusca('');
          setAdicionando(false);
        }}
        className="w-full flex items-center justify-between cursor-pointer bg-transparent hover:bg-slate-700 px-1 py-1 group"
        style={{
          minHeight: 'unset',
          minWidth: 'unset'
        }}
      >

        <span
          className="text-white text-xs truncate flex-1"
          title={value || ''}
        >
          {value || (
            <span className="text-slate-500">
              —
            </span>
          )}
        </span>

        <ChevronDown
          className="w-3 h-3 text-slate-500 group-hover:text-slate-300 shrink-0 ml-0.5"
        />
      </div>

      {/* DROPDOWN via portal — sempre por cima de sticky/tabela */}
      {aberto && createPortal(
        <div
          ref={portalRef}
          className="bg-slate-800 border border-slate-600 rounded-lg shadow-2xl"
          style={{
            position: 'absolute',
            top: dropPos.top,
            left: dropPos.left,
            width: '260px',
            maxHeight: '280px',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 99999,
          }}
        >

          {/* BUSCA — readOnly impede teclado virtual no tablet ao abrir */}
          <div className="p-1.5 border-b border-slate-700">
            <input
              ref={inputRef}
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar..."
              readOnly={busca === '' && !adicionando}
              onTouchStart={(e) => {
                // Ao tocar no campo de busca, remove readOnly para permitir digitação
                e.currentTarget.removeAttribute('readonly');
                e.currentTarget.focus();
              }}
              className="w-full bg-slate-700 text-white text-xs px-2 py-1 rounded focus:outline-none focus:ring-1 focus:ring-green-500"
              style={{ minHeight: 'unset', minWidth: 'unset' }}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.removeAttribute('readonly');
              }}
            />
          </div>

          {/* LISTA */}
          <div
            className="overflow-y-auto flex-1"
            style={{
              maxHeight: '180px'
            }}
          >

            {filtradas.length === 0 && (
              <div className="text-slate-500 text-xs text-center py-3">
                Nenhuma opção encontrada
              </div>
            )}

            {filtradas.map((opcao, i) => (
              <div
                key={i}
                onClick={() => selecionar(opcao)}
                className={`
                  px-2 py-1.5 text-xs cursor-pointer hover:bg-green-700/60 truncate
                  ${
                    value === opcao
                      ? 'bg-green-900/50 text-green-300'
                      : 'text-white'
                  }
                `}
                title={opcao}
              >
                {opcao}
              </div>
            ))}
          </div>

          {/* ADICIONAR */}
          <div className="border-t border-slate-700 p-1.5">

            {adicionando ? (
              <div className="flex gap-1">

                <input
                  type="text"
                  value={novaOpcao}
                  onChange={(e) =>
                    setNovaOpcao(e.target.value)
                  }
                  onKeyDown={(e) => {

                    if (e.key === 'Enter') {
                      adicionarNova();
                    }

                    if (e.key === 'Escape') {
                      setAdicionando(false);
                    }
                  }}
                  placeholder="Nova opção..."
                  autoFocus
                  className="flex-1 bg-slate-700 text-white text-xs px-2 py-1 rounded focus:outline-none focus:ring-1 focus:ring-green-500"
                  style={{
                    minHeight: 'unset',
                    minWidth: 'unset'
                  }}
                  onClick={(e) =>
                    e.stopPropagation()
                  }
                />

                <button
                  onClick={adicionarNova}
                  className="bg-green-600 hover:bg-green-700 text-white text-xs px-2 rounded"
                  style={{
                    minHeight: 'unset',
                    minWidth: 'unset'
                  }}
                >
                  OK
                </button>

              </div>
            ) : (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setAdicionando(true);
                }}
                className="w-full flex items-center justify-center gap-1 text-xs text-green-400 hover:text-green-300 hover:bg-slate-700 rounded py-1"
                style={{
                  minHeight: 'unset',
                  minWidth: 'unset'
                }}
              >
                <Plus className="w-3 h-3" />
                ADICIONAR +
              </button>
            )}

          </div>

        </div>,
        document.body
      )}

    </div>
  );
}