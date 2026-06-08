import React, { useState, useRef, useEffect } from 'react';
import { Plus, ChevronDown } from 'lucide-react';

const STORAGE_KEY_OBS = 'laminacao_obs_extras';
const STORAGE_KEY_RESP = 'laminacao_resp_extras';
const STORAGE_KEY_MATERIAL = 'laminacao_material_extras';

const OBS_OPCOES_PADRAO = [
  // SUA LISTA GIGANTE DE OBS AQUI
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
    tipo === 'material' ? STORAGE_KEY_MATERIAL : STORAGE_KEY_OBS;

  const opcoesPadrao =
    tipo === 'material' ? MATERIAL_OPCOES_PADRAO : OBS_OPCOES_PADRAO;

  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [extras, setExtrasState] = useState(() =>
    tipo !== 'resp' ? getExtras(storageKey) : []
  );
  const [novaOpcao, setNovaOpcao] = useState('');
  const [adicionando, setAdicionando] = useState(false);

  const ref = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (tipo === 'resp' || !aberto) return;

    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setAberto(false);
      }
    };

    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [aberto, tipo]);

  // Não foca automaticamente ao abrir — evita teclado no tablet
  // O foco só ocorre quando o usuário clica no campo de busca manualmente

  // =========================
  // RESPONSAVEL = INPUT NORMAL
  // =========================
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

      {/* DROPDOWN */}
      {aberto && (
        <div
          className="absolute z-[9999] bg-slate-800 border border-slate-600 rounded-lg shadow-2xl"
          style={{
            top: '100%',
            left: 0,
            minWidth: '220px',
            maxWidth: '320px',
            maxHeight: '280px',
            display: 'flex',
            flexDirection: 'column'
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

        </div>
      )}

    </div>
  );
}