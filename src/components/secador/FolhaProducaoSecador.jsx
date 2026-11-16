import React, { useState, useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { ScanLine } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import {
  lerCodigoEtiqueta,
  montarDadosEtiqueta,
  dimensoesDaMedida,
  formatarM3,
} from '@/components/secador/etiquetaDados';
import { HORARIOS } from '@/components/secador/horariosTurno';
import { montarFolhaSecador } from '@/components/secador/folhaSecadorService';
import useFechamentoTurno from '@/components/secador/useFechamentoTurno';
import AvisoFechamentoTurno from '@/components/secador/AvisoFechamentoTurno';
import RodapeFecharProducao from '@/components/secador/RodapeFecharProducao';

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

const criarLinha = () => ({ codigo: '', especie: '', umidade: '', espessura: '', comprimento: '', largura: '', folhas_altura: '', desconto: '', m3: '' });
const TURNOS = ['1', '2', '3', '4'];
const TURMAS = ['A', 'B', 'C', 'D', 'E'];

// Converte "1,72447" em 1.72447
const numero = (valor) => Number(String(valor || '').replace(',', '.'));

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

const FolhaProducaoSecador = forwardRef(function FolhaProducaoSecador({ secador = '', equipe = '', operador = '', isAdmin = false }, ref) {
  const horario = HORARIOS[equipe] || { inicio: '', fim: '' };
  const [turno, setTurno] = useState(null);
  const [linhas, setLinhas] = useState(() => Array.from({ length: LINHAS_INICIAIS }, criarLinha));
  const [codigoLido, setCodigoLido] = useState('');
  const [aviso, setAviso] = useState(null);
  const [fechada, setFechada] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroFechamento, setErroFechamento] = useState('');
  const [motivoFechamento, setMotivoFechamento] = useState('');
  const [previewAviso, setPreviewAviso] = useState(null);
  const leitorRef = useRef(null);
  const folhaIdRef = useRef(null);
  const previewRef = useRef(null);

  // Prévia do aviso de fim de turno (só admin): conta 30s e não fecha nada.
  const previewarAviso = () => {
    clearInterval(previewRef.current);
    let segundos = 30;
    setPreviewAviso(segundos);
    previewRef.current = setInterval(() => {
      segundos -= 1;
      if (segundos <= 0) {
        clearInterval(previewRef.current);
        previewRef.current = null;
        setPreviewAviso(null);
        setAviso({ tipo: 'ok', texto: 'Prévia do aviso concluída — nada foi fechado.' });
        return;
      }
      setPreviewAviso(segundos);
    }, 1000);
  };

  // Mantém o leitor sempre selecionado: qualquer clique fora de um campo editável devolve o foco a ele.
  useEffect(() => {
    const focarLeitor = () => leitorRef.current?.focus({ preventScroll: true });
    focarLeitor();
    const aoClicar = (e) => {
      const alvo = e.target;
      const editavel = alvo instanceof HTMLElement
        && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName));
      const emDialogo = alvo instanceof HTMLElement && alvo.closest('[role="dialog"]');
      if (!editavel && !emDialogo) focarLeitor();
    };
    document.addEventListener('click', aoClicar);
    return () => {
      document.removeEventListener('click', aoClicar);
      clearInterval(previewRef.current);
    };
  }, []);

  const queryClient = useQueryClient();
  const temDados = linhas.some((l) => String(l.especie).trim() || String(l.m3).trim());

  // Rascunho salvo durante o turno: ao fechar, o mesmo registro vira folha finalizada no Arquivo Morto.
  useEffect(() => {
    if (fechada || !temDados) return undefined;
    const timer = setTimeout(async () => {
      const registro = montarFolhaSecador({ secador, equipe, operador, turno, linhas });
      if (!registro) return;
      try {
        if (folhaIdRef.current) {
          await base44.entities.FolhaSecador.update(folhaIdRef.current, registro);
        } else {
          const criada = await base44.entities.FolhaSecador.create({ ...registro, status: 'em_andamento' });
          folhaIdRef.current = criada.id;
        }
      } catch (erro) {
        console.error('Erro ao salvar rascunho da folha do secador:', erro);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [fechada, temDados, linhas, turno, secador, equipe, operador]);

  const fecharProducao = async (motivo = 'manual') => {
    if (fechada || salvando) return;
    const registro = montarFolhaSecador({ secador, equipe, operador, turno, linhas });
    if (!registro || registro.itens.length === 0) {
      setErroFechamento('Nenhuma produção lançada para fechar.');
      return;
    }
    setSalvando(true);
    setErroFechamento('');
    try {
      const dados = {
        ...registro,
        status: 'finalizada',
        obs: motivo === 'automatico'
          ? 'Fechada automaticamente no fim do turno'
          : motivo === 'troca_equipe'
            ? 'Fechada na troca de equipe'
            : 'Fechada manualmente',
      };
      if (folhaIdRef.current) {
        await base44.entities.FolhaSecador.update(folhaIdRef.current, dados);
      } else {
        const criada = await base44.entities.FolhaSecador.create(dados);
        folhaIdRef.current = criada.id;
      }
      setMotivoFechamento(motivo);
      setFechada(true);
      setAviso({ tipo: 'ok', texto: `Folha fechada — ${formatarM3(registro.total_m3)} M³ no Arquivo Morto` });
      queryClient.invalidateQueries({ queryKey: ['secador-arquivo'] });
    } catch (erro) {
      console.error('Erro ao fechar a folha do secador:', erro);
      setErroFechamento('Não foi possível fechar a folha. Tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  const { restantes } = useFechamentoTurno({
    equipe,
    ativo: !fechada,
    onFechar: () => fecharProducao('automatico'),
  });

  const novaFolha = () => {
    setLinhas(Array.from({ length: LINHAS_INICIAIS }, criarLinha));
    setTurno(null);
    setFechada(false);
    setSalvando(false);
    setErroFechamento('');
    setMotivoFechamento('');
    setAviso(null);
    folhaIdRef.current = null;
  };

  const atualizar = (idx, campo, valor) => {
    setLinhas((prev) => {
      const copia = prev.map((l, i) => (i === idx ? { ...l, [campo]: valor } : l));
      const ultima = copia[copia.length - 1];
      if (Object.values(ultima).some((v) => String(v).trim() !== '')) copia.push(criarLinha());
      return copia;
    });
  };

  // Lança a etiqueta lida na folha: mesma etiqueta somada na mesma linha.
  const lancarEtiqueta = (bruto) => {
    if (fechada) {
      setAviso({ tipo: 'erro', texto: 'Produção fechada — não é possível lançar.' });
      return;
    }
    const leitura = lerCodigoEtiqueta(bruto);
    if (!leitura) {
      setAviso({ tipo: 'erro', texto: 'Etiqueta não reconhecida. Leia novamente.' });
      return;
    }
    const retalho = leitura.produto === 'MIOLO SECO' || /RW$/i.test(leitura.medida);
    // EUCALIPTO: medida única 2,57 x 1,27 — o MIOLO SECO tem desconto de 30%.
    // Espessuras 2,6 e 3,0 mm também só existem no EUCALIPTO.
    const eucalipto = /X1,27$/i.test(String(leitura.medida || '').replace(/\s+/g, ''))
      || ['2.6', '3.0'].includes(String(leitura.espessura));
    // A espécie é preenchida automaticamente ao lançar a etiqueta.
    const especie = eucalipto ? 'EUCALIPTO' : 'PINUS';
    const medidaExibir = leitura.medida.replace(/RW$/i, ' RW');
    const { largura, comprimento } = dimensoesDaMedida(leitura.medida);
    // Rótulo da linha: CAPA → "CAPA EUCALIPTO 2,57X1,27" / MIOLO SECO → "RW EUCALIPTO 2,57X1,27".
    const rotulo = leitura.produto === 'CAPA'
      ? `CAPA ${especie} ${medidaExibir}`
      : leitura.produto === 'MIOLO SECO'
        ? `RW ${especie} ${medidaExibir}`
        : [especie, leitura.produto, leitura.qualidade, medidaExibir].filter(Boolean).join(' ');

    setLinhas((prev) => {
      const existente = prev.findIndex((l) => l.codigo && l.codigo === leitura.codigo);
      if (existente >= 0) {
        return prev.map((l, i) => (i === existente
          ? { ...l, m3: formatarM3(numero(l.m3) + leitura.m3) }
          : l));
      }
      const nova = {
        ...criarLinha(),
        codigo: leitura.codigo,
        especie: rotulo,
        espessura: leitura.espessura.replace('.', ','),
        comprimento,
        largura,
        desconto: retalho ? (eucalipto ? '30%' : '50%') : '',
        m3: formatarM3(leitura.m3),
      };
      const copia = [...prev];
      const vazia = copia.findIndex((l) => Object.entries(l).every(([k, v]) => k === 'codigo' || String(v).trim() === ''));
      if (vazia >= 0) copia[vazia] = nova; else copia.push(nova);
      if (copia[copia.length - 1].codigo) copia.push(criarLinha());
      return copia;
    });

    setAviso({ tipo: 'ok', texto: `${medidaExibir} + ${formatarM3(leitura.m3)} M³` });
  };

  const lancarRef = useRef(lancarEtiqueta);
  useEffect(() => { lancarRef.current = lancarEtiqueta; });

  // Permite que a tela feche a produção atual e lance a etiqueta do painel sem leitura.
  useImperativeHandle(ref, () => ({
    fecharProducao,
    lancarEtiqueta: (dados) => {
      const { codigo } = montarDadosEtiqueta({
        produto: dados.produto,
        qualidade: dados.qualidade,
        medida: dados.medida,
        espessura: dados.espessura,
        m3: dados.m3,
      });
      lancarRef.current(codigo);
    },
  }), [fecharProducao]);

  // Leitor global: a etiqueta é lançada mesmo com o foco em qualquer campo da tela.
  useEffect(() => {
    let buffer = '';
    let ultimo = 0;
    let campo = null;
    let valorAntes = null;

    const zerar = () => { buffer = ''; campo = null; valorAntes = null; };

    const aoTeclar = (e) => {
      const agora = Date.now();
      // Leitura do leitor vem em rajada; pausa longa indica digitação manual.
      if (agora - ultimo > 120) zerar();
      ultimo = agora;

      if (e.key === 'Enter' || e.key === 'Tab') {
        if (buffer.length >= 10 && (/^BR;/i.test(buffer) || /^91\d{10}$/.test(buffer))) {
          e.preventDefault();
          e.stopPropagation();
          // Desfaz o que a leitura digitou no campo que estava em foco.
          if (campo && valorAntes !== null) {
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            setter.call(campo, valorAntes);
            campo.dispatchEvent(new Event('input', { bubbles: true }));
          }
          lancarRef.current(buffer);
        }
        zerar();
        return;
      }

      if (e.key.length !== 1) return;

      if (!buffer) {
        const el = document.activeElement;
        if (el && el.tagName === 'INPUT' && el.type !== 'checkbox') {
          campo = el;
          valorAntes = el.value;
        }
      }
      buffer += e.key;
    };

    document.addEventListener('keydown', aoTeclar, true);
    return () => document.removeEventListener('keydown', aoTeclar, true);
  }, []);

  const enviarLeitura = () => {
    if (!codigoLido.trim()) return;
    lancarEtiqueta(codigoLido);
    setCodigoLido('');
    leitorRef.current?.focus({ preventScroll: true });
  };

  const totalM3 = linhas.reduce((acc, l) => {
    const n = numero(l.m3);
    return Number.isFinite(n) ? acc + n : acc;
  }, 0);

  return (
    <div className="bg-white border-2 border-black text-black font-sans">
      <AvisoFechamentoTurno segundos={previewAviso ?? restantes} />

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

      {/* Leitor de etiquetas */}
      <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b-2 border-black bg-yellow-50">
        <ScanLine className="w-5 h-5 shrink-0" />
        <span className="text-[11px] font-bold uppercase tracking-wide shrink-0">Leitor</span>
        <input
          ref={leitorRef}
          value={codigoLido}
          onChange={(e) => setCodigoLido(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              enviarLeitura();
            }
          }}
          disabled={fechada}
          placeholder={fechada ? 'Produção fechada' : 'Leitor ativo — pode ler a etiqueta de qualquer lugar da tela'}
          className="flex-1 min-w-[220px] h-9 px-2 rounded border-2 border-black bg-white text-sm outline-none focus:ring-4 focus:ring-yellow-400 disabled:bg-slate-100"
        />
        <button
          onClick={enviarLeitura}
          disabled={fechada}
          className="h-9 px-4 rounded border-2 border-black bg-slate-900 text-white text-xs font-bold uppercase disabled:opacity-50"
        >
          Lançar
        </button>
        {isAdmin && (
          <button
            onClick={previewarAviso}
            disabled={!!previewAviso}
            className="h-9 px-3 rounded border-2 border-amber-600 bg-amber-100 text-amber-800 text-xs font-bold uppercase disabled:opacity-50"
            title="Prévia do aviso de fim de turno"
          >
            Prévia aviso
          </button>
        )}
        {aviso && (
          <span className={`text-xs font-semibold ${aviso.tipo === 'erro' ? 'text-red-600' : 'text-green-700'}`}>
            {aviso.texto}
          </span>
        )}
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
              <Caixa marcado={turno === t} onClick={fechada ? undefined : () => setTurno(t)} />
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
          <span className="inline-block min-w-32 px-2 text-center border-b border-black text-black font-semibold text-base">
            {formatarM3(totalM3)}
          </span>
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
                    readOnly={fechada}
                    onChange={(e) => atualizar(idx, c.campo, e.target.value)}
                    className={`w-full h-full border-0 outline-none text-[13px] px-1 ${fechada ? 'bg-slate-50 text-slate-600' : 'bg-transparent'} ${c.alinhamento}`}
                  />
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <td colSpan={7} className="border border-black px-3 py-2 font-bold text-right text-sm">
              Total da Produção M³:
            </td>
            <td className="border border-black h-10 px-2 text-right font-bold">{formatarM3(totalM3)}</td>
          </tr>
        </tbody>
      </table>

      <RodapeFecharProducao
        total={totalM3}
        fechada={fechada}
        salvando={salvando}
        erro={erroFechamento}
        motivo={motivoFechamento}
        onFechar={() => fecharProducao('manual')}
        onNovaFolha={novaFolha}
      />
    </div>
  );
});

export default FolhaProducaoSecador;