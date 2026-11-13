import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, RotateCcw, ChevronRight, Check, Printer, ArrowLeft } from 'lucide-react';
import ModalImprimirEtiquetas from '@/components/secador/ModalImprimirEtiquetas';
import EtiquetaProducao from '@/components/secador/EtiquetaProducao';
import {
  montarDadosEtiqueta,
  calcularM3,
  calcularM3MioloSeco,
  calcularM3RetalhoCola,
  larguraDaMedida,
} from '@/components/secador/etiquetaDados';

// ── Configuração base (ajustar conforme a necessidade) ──
const MEDIDAS_CAPA = ['2,57X1,30', '2,52X1,28', '2,32X1,62', '2,91X1,30', '2,57X0,95'];
// MIOLO SECO: a altura é digitada no resumo, então aqui só entra a largura.
const MEDIDAS_MIOLO_SECO = ['2,57', '2,52', '2,32', '2,91'];
const QUALIDADES_CAPA = ['AZULADA', 'C', 'CDX', 'A'];
const ESPESSURAS = ['1,8', '2,2', '3,1', '3,3', '3,8', '4,0'];
const MEDIDAS_MIOLO_COLA = ['1,30X1,29', '1,28X1,26', '2,91X1,30'];

const PRODUTOS = [
  {
    key: 'capa',
    nome: 'CAPA',
    qualidades: QUALIDADES_CAPA,
    medidas: MEDIDAS_CAPA,
    espessuras: ESPESSURAS,
    cor: {
      solid: 'bg-blue-600 hover:bg-blue-700 text-white border-blue-700',
      outline: 'border-blue-200 bg-white hover:border-blue-400 text-blue-700',
      chip: 'bg-blue-600 text-white',
    },
  },
  {
    key: 'miolo_cola',
    nome: 'MIOLO COLA',
    qualidades: [],
    medidas: MEDIDAS_MIOLO_COLA,
    espessuras: ESPESSURAS,
    cor: {
      solid: 'bg-green-600 hover:bg-green-700 text-white border-green-700',
      outline: 'border-green-200 bg-white hover:border-green-400 text-green-700',
      chip: 'bg-green-600 text-white',
    },
  },
  {
    key: 'miolo_cola_rw',
    nome: 'MIOLO COLA RW',
    qualidades: [],
    medidas: MEDIDAS_MIOLO_COLA,
    espessuras: ESPESSURAS,
    retalho: true,
    cor: {
      solid: 'bg-teal-600 hover:bg-teal-700 text-white border-teal-700',
      outline: 'border-teal-200 bg-white hover:border-teal-400 text-teal-700',
      chip: 'bg-teal-600 text-white',
    },
  },
  {
    key: 'miolo_seco',
    nome: 'MIOLO SECO',
    qualidades: [],
    medidas: MEDIDAS_MIOLO_SECO,
    espessuras: ESPESSURAS,
    cor: {
      solid: 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600',
      outline: 'border-amber-200 bg-white hover:border-amber-400 text-amber-700',
      chip: 'bg-amber-500 text-white',
    },
  },
];

const ETAPA_TITULO = {
  produto: 'Selecione o Produto',
  qualidade: 'Selecione a Qualidade',
  medida: 'Selecione a Medida',
  espessura: 'Selecione a Espessura',
  resumo: 'Seleção Concluída',
};

const ETAPA_INDICE = { produto: 1, qualidade: 2, medida: 3, espessura: 4, resumo: 4 };

function Botao({ label, sub, onClick, cor, selecionado }) {
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`rounded-xl border-2 px-4 py-5 font-bold text-center transition-all shadow-sm ${
        selecionado ? cor.solid : cor.outline
      }`}
    >
      <div className="text-lg tracking-wide">{label}</div>
      {sub && <div className={`text-[11px] font-medium mt-1 ${selecionado ? 'text-white/80' : 'text-slate-400'}`}>{sub}</div>}
      {selecionado && <Check className="w-4 h-4 mx-auto mt-1.5" />}
    </motion.button>
  );
}

export default function PainelControleProducao({ secador, turno }) {
  const [sel, setSel] = useState({ produto: null, qualidade: null, medida: null, espessura: null });
  const [qtdPecas, setQtdPecas] = useState('');
  const [altura, setAltura] = useState('');
  const [modalImprimir, setModalImprimir] = useState(false);
  const [impressao, setImpressao] = useState(null);
  const [imprimindo, setImprimindo] = useState(false);
  const [erroImpressao, setErroImpressao] = useState('');
  const produto = PRODUTOS.find(p => p.key === sel.produto) || null;

  const etapa = !sel.produto
    ? 'produto'
    : produto?.qualidades?.length > 0 && !sel.qualidade
      ? 'qualidade'
      : !sel.medida
        ? 'medida'
        : !sel.espessura
          ? 'espessura'
          : 'resumo';

  const escolherProduto = (p) => setSel({ produto: p.key, qualidade: null, medida: null, espessura: null });
  const escolherQualidade = (q) => setSel(s => ({ ...s, qualidade: q, medida: null, espessura: null }));
  const escolherMedida = (m) => setSel(s => ({ ...s, medida: m, espessura: null }));
  const ehMioloSeco = sel.produto === 'miolo_seco';
  const ehRetalhoCola = sel.produto === 'miolo_cola_rw';
  // MIOLO SECO e RW do MIOLO COLA usam altura no lugar da quantidade.
  const usaAltura = ehMioloSeco || ehRetalhoCola;
  const medidaEtiqueta = ehMioloSeco && sel.medida
    ? `${sel.medida} X 1,22`
    : ehRetalhoCola && sel.medida
      ? `${sel.medida} RW`
      : sel.medida;
  const reset = () => { setSel({ produto: null, qualidade: null, medida: null, espessura: null }); setQtdPecas(''); setAltura(''); };
  const m3 = ehMioloSeco
    ? calcularM3MioloSeco(sel.medida, altura)
    : ehRetalhoCola
      ? calcularM3RetalhoCola(larguraDaMedida(sel.medida), altura)
      : calcularM3(sel.medida, sel.espessura, qtdPecas);

  return (
    <div className="px-3 py-4 max-w-5xl mx-auto space-y-4">
      {/* Barra de contexto: secador + turno */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="px-3 py-1.5 rounded-full bg-slate-800 text-white text-xs font-bold tracking-wide">
          SECADOR: {secador}
        </span>
        <span className="px-3 py-1.5 rounded-full bg-green-600 text-white text-xs font-bold tracking-wide">
          TURNO {turno}
        </span>
      </div>

      {/* Trilha de seleção (breadcrumb clicável) */}
      {(sel.produto || sel.medida || sel.espessura) && (
        <div className="flex items-center gap-1.5 flex-wrap text-xs font-semibold">
          {produto && (
            <>
              <button onClick={() => escolherProduto(produto)} className={`px-2.5 py-1 rounded-full ${produto.cor.chip}`}>
                {produto.nome}
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </>
          )}
          {sel.qualidade && (
            <>
              <button onClick={() => escolherQualidade(null)} className="px-2.5 py-1 rounded-full bg-slate-700 text-white">
                {sel.qualidade}
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </>
          )}
          {sel.medida && (
            <>
              <button onClick={() => escolherMedida(null)} className="px-2.5 py-1 rounded-full bg-slate-700 text-white">
                {sel.medida}
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </>
          )}
          {sel.espessura && (
            <span className="px-2.5 py-1 rounded-full bg-slate-900 text-white">
              {sel.espessura} mm
            </span>
          )}
          <button onClick={reset} className="ml-2 flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-300 bg-white text-slate-600 hover:bg-slate-100">
            <RotateCcw className="w-3 h-3" /> Reiniciar
          </button>
        </div>
      )}

      {/* Etapa atual */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-800 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="w-4 h-4 shrink-0" />
            <span className="font-semibold text-sm tracking-wide uppercase truncate">{ETAPA_TITULO[etapa]}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-white/60 font-semibold">Etapa {ETAPA_INDICE[etapa]} de 4</span>
            {etapa !== 'produto' && (
              <button
                onClick={() => setSel({ produto: null, qualidade: null, medida: null, espessura: null })}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-slate-800 text-xs font-bold hover:bg-slate-100 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Voltar
              </button>
            )}
          </div>
        </div>

        <div className="p-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={etapa + (sel.produto || '') + (sel.qualidade || '')}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18 }}
            >
              {/* ETAPA 1 — Produto */}
              {etapa === 'produto' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {PRODUTOS.map(p => (
                    <Botao
                      key={p.key}
                      label={p.nome}
                      sub={p.qualidades.length > 0 ? `${p.qualidades.length} qualidades` : `${p.medidas.length} medidas`}
                      cor={p.cor}
                      onClick={() => escolherProduto(p)}
                    />
                  ))}
                </div>
              )}

              {/* ETAPA 2 — Qualidade (apenas produtos com qualidades) */}
              {etapa === 'qualidade' && produto && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {produto.qualidades.map(q => (
                    <Botao key={q} label={q} cor={produto.cor} onClick={() => escolherQualidade(q)} />
                  ))}
                </div>
              )}

              {/* ETAPA 3 — Medida */}
              {etapa === 'medida' && produto && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {produto.medidas.map(m => (
                    <Botao key={m} label={m} sub={produto.retalho ? 'RW' : undefined} cor={produto.cor} onClick={() => escolherMedida(m)} />
                  ))}
                </div>
              )}

              {/* ETAPA 4 — Espessura */}
              {etapa === 'espessura' && produto && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {produto.espessuras.map(e => (
                    <Botao key={e} label={`${e} mm`} cor={produto.cor} onClick={() => setSel(s => ({ ...s, espessura: e }))} />
                  ))}
                </div>
              )}

              {/* RESUMO */}
              {etapa === 'resumo' && produto && (
                <div className="space-y-4">
                  <div className="rounded-xl border-2 p-4" style={{ borderColor: 'transparent' }}>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="rounded-xl px-3 py-2.5 border border-slate-200 bg-slate-50">
                        <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide">Produto</div>
                        <div className="font-bold text-slate-800">{produto.nome}</div>
                      </div>
                      {sel.qualidade && (
                        <div className="rounded-xl px-3 py-2.5 border border-slate-200 bg-slate-50">
                          <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide">Qualidade</div>
                          <div className="font-bold text-slate-800">{sel.qualidade}</div>
                        </div>
                      )}
                      <div className="rounded-xl px-3 py-2.5 border border-slate-200 bg-slate-50">
                        <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide">Medida</div>
                        <div className="font-bold text-slate-800">{medidaEtiqueta}</div>
                      </div>
                      <div className="rounded-xl px-3 py-2.5 border border-slate-200 bg-slate-50">
                        <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide">Espessura</div>
                        <div className="font-bold text-slate-800">{sel.espessura} mm</div>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <label className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide">
                      {usaAltura ? 'Altura (m)' : 'Quantidade de peças do pacote'}
                    </label>
                    <div className="flex items-center gap-3 mt-1.5">
                      <input
                        type={usaAltura ? 'text' : 'number'}
                        inputMode={usaAltura ? 'decimal' : 'numeric'}
                        min={usaAltura ? undefined : 1}
                        value={usaAltura ? altura : qtdPecas}
                        onChange={(e) => (usaAltura ? setAltura(e.target.value) : setQtdPecas(e.target.value))}
                        placeholder={usaAltura ? 'Ex: 1,10' : 'Ex: 200'}
                        className="w-32 h-12 text-center text-2xl font-bold rounded-xl border-2 border-slate-300 bg-white text-slate-800 focus:outline-none focus:border-slate-800"
                      />
                      <div className="text-sm text-slate-600">
                        Volume: <span className="text-lg font-bold text-slate-800">{m3 ? `${m3} M³` : '—'}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    disabled={imprimindo || !m3}
                    onClick={() => { setErroImpressao(''); setModalImprimir(true); }}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold text-sm transition-all disabled:opacity-50"
                  >
                    <Printer className="w-4 h-4" /> Imprimir Etiquetas
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-400 font-medium">
        Painel base do controle de produção por produto — será aprimorado conforme a necessidade.
      </p>

      <ModalImprimirEtiquetas
        aberto={modalImprimir}
        onFechar={() => !imprimindo && setModalImprimir(false)}
        imprimindo={imprimindo}
        erro={erroImpressao}
        onImprimir={(q) => {
          setErroImpressao('');
          setImprimindo(true);
          setImpressao({
            id: crypto.randomUUID(),
            quantidade: q,
            dados: {
              ...montarDadosEtiqueta({
                produto: produto?.nome,
                qualidade: sel.qualidade,
                medida: medidaEtiqueta,
                espessura: sel.espessura,
              }),
              produto: produto?.nome,
              medida: medidaEtiqueta,
              espessura: sel.espessura,
              m3,
              pecas: usaAltura ? altura : qtdPecas,
              secador,
              turno,
            },
          });
        }}
        resumo={{
          produto: produto?.nome,
          qualidade: sel.qualidade,
          medida: medidaEtiqueta,
          espessura: sel.espessura,
        }}
      />

      {impressao && (
        <EtiquetaProducao
          key={impressao.id}
          quantidade={impressao.quantidade}
          dados={impressao.dados}
          onFim={() => { setImprimindo(false); setModalImprimir(false); }}
          onErro={(erro) => {
            setImprimindo(false);
            setErroImpressao(erro.message || 'Não foi possível preparar a impressão. Tente novamente.');
          }}
        />
      )}
    </div>
  );
}