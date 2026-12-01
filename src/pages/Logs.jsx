import React, { useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { usuarioAtual } from '@/lib/logAtividade';
import FiltrosLogs from '@/components/atividade/FiltrosLogs';
import ItemLog from '@/components/atividade/ItemLog';
import { Button } from '@/components/ui/button';
import { ScrollText, Loader2, RefreshCw, ShieldAlert } from 'lucide-react';

const LIMITE = 60;

function montarQuery(filtros) {
  const query = {};
  if (filtros.usuario) query.nome_completo = filtros.usuario;
  if (filtros.acao) query.acao = filtros.acao;
  if (filtros.setor) query.setor = filtros.setor;
  if (filtros.de || filtros.ate) {
    query.data = {};
    if (filtros.de) query.data.$gte = filtros.de;
    if (filtros.ate) query.data.$lte = filtros.ate;
  }
  if (filtros.busca) {
    const termo = filtros.busca.trim();
    query.$or = [
      { resumo: { $regex: termo, $options: 'i' } },
      { referencia: { $regex: termo, $options: 'i' } },
      { nome_completo: { $regex: termo, $options: 'i' } },
      { usuario: { $regex: termo, $options: 'i' } },
      { entidade: { $regex: termo, $options: 'i' } },
    ];
  }
  return query;
}

export default function Logs() {
  const usuario = usuarioAtual();
  const isAdmin = usuario?.tipo === 'admin';

  const [filtros, setFiltros] = useState({ usuario: '', acao: '', setor: '', de: '', ate: '', busca: '' });
  const [logs, setLogs] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [temMais, setTemMais] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [total, setTotal] = useState(null);
  const recarregarRef = useRef(() => {});

  const carregar = async () => {
    setCarregando(true);
    try {
      const query = montarQuery(filtros);
      const pagina = await base44.entities.LogAtividade.filter(query, { sort: '-created_date', limit: LIMITE });
      setLogs(pagina.items || []);
      setCursor(pagina.next_cursor || null);
      setTemMais(!!pagina.has_more);
      const quantidade = await base44.entities.LogAtividade.count(query);
      setTotal(quantidade);
    } catch (error) {
      console.error('Erro ao carregar logs:', error);
      setLogs([]);
      setTotal(0);
    } finally {
      setCarregando(false);
    }
  };

  recarregarRef.current = carregar;

  useEffect(() => {
    if (!isAdmin) {
      setCarregando(false);
      return undefined;
    }
    const timer = setTimeout(carregar, 350);
    return () => clearTimeout(timer);
  }, [filtros, isAdmin]);

  useEffect(() => {
    if (!isAdmin) return undefined;
    let ativo = true;
    base44.entities.LogAtividade.list({ distinct: 'nome_completo' })
      .then((resposta) => {
        if (!ativo) return;
        const nomes = (resposta.items || []).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
        setUsuarios(nomes);
      })
      .catch(() => setUsuarios([]));
    const unsubscribe = base44.entities.LogAtividade.subscribe(() => {
      recarregarRef.current();
    });
    return () => {
      ativo = false;
      unsubscribe();
    };
  }, [isAdmin]);

  const carregarMais = async () => {
    if (!cursor || carregandoMais) return;
    setCarregandoMais(true);
    try {
      const pagina = await base44.entities.LogAtividade.filter(montarQuery(filtros), {
        sort: '-created_date',
        limit: LIMITE,
        cursor,
      });
      setLogs((anteriores) => [...anteriores, ...(pagina.items || [])]);
      setCursor(pagina.next_cursor || null);
      setTemMais(!!pagina.has_more);
    } catch (error) {
      console.error('Erro ao carregar mais logs:', error);
    } finally {
      setCarregandoMais(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="bg-card border border-border rounded-xl p-8 text-center">
          <ShieldAlert className="w-10 h-10 text-red-600 mx-auto mb-3" />
          <h1 className="text-lg font-bold text-foreground">Acesso restrito</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Os logs de atividade são visíveis apenas para o IT Developer (administrador).
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center">
            <ScrollText className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Logs de atividade</h1>
            <p className="text-xs text-muted-foreground">
              Quem fez o quê, em qual folha e o que foi preenchido, com data e hora.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={carregar} disabled={carregando}>
          <RefreshCw className={`w-4 h-4 mr-1 ${carregando ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      <FiltrosLogs filtros={filtros} setFiltros={setFiltros} usuarios={usuarios} total={total} />

      {carregando ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          Carregando logs...
        </div>
      ) : logs.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-10 text-center">
          <ScrollText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">
            Nenhuma atividade encontrada com esses filtros.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {logs.map((log) => (
            <ItemLog key={log.id} log={log} />
          ))}

          {temMais && (
            <div className="pt-2 text-center">
              <Button variant="outline" onClick={carregarMais} disabled={carregandoMais}>
                {carregandoMais ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Carregando...
                  </>
                ) : (
                  'Carregar mais'
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}