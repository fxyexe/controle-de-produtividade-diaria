import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X } from 'lucide-react';

const ACOES = [
  { valor: '', rotulo: 'Todas as ações' },
  { valor: 'login', rotulo: 'Entrou no sistema' },
  { valor: 'criacao', rotulo: 'Criou registro' },
  { valor: 'edicao', rotulo: 'Preencheu / editou' },
  { valor: 'finalizacao', rotulo: 'Finalizou folha' },
  { valor: 'exclusao', rotulo: 'Excluiu registro' },
];

const SETORES = [
  { valor: '', rotulo: 'Todos os setores' },
  { valor: 'colagem', rotulo: 'Colagem' },
  { valor: 'acabamento', rotulo: 'Acabamento' },
  { valor: 'secador', rotulo: 'Secador' },
  { valor: 'laminadora', rotulo: 'Laminadora' },
  { valor: 'pcp', rotulo: 'PCP' },
  { valor: 'rh', rotulo: 'RH' },
  { valor: 'estoque', rotulo: 'Estoque' },
  { valor: 'laboratorio', rotulo: 'Laboratório' },
  { valor: 'sistema', rotulo: 'Sistema' },
];

const estiloCampo = 'h-10 w-full rounded-md border border-input bg-background px-2 text-sm';

export default function FiltrosLogs({ filtros, setFiltros, usuarios, total }) {
  const alterar = (campo, valor) => setFiltros({ ...filtros, [campo]: valor });
  const limpar = () => setFiltros({ usuario: '', acao: '', setor: '', de: '', ate: '', busca: '' });

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-muted-foreground absolute left-2.5 top-3" />
          <Input
            value={filtros.busca}
            onChange={(e) => alterar('busca', e.target.value)}
            placeholder="Buscar por nome, folha ou texto"
            className="pl-8 h-10"
          />
        </div>

        <select value={filtros.usuario} onChange={(e) => alterar('usuario', e.target.value)} className={estiloCampo}>
          <option value="">Todos os usuários</option>
          {usuarios.map((nome) => (
            <option key={nome} value={nome}>{nome}</option>
          ))}
        </select>

        <select value={filtros.acao} onChange={(e) => alterar('acao', e.target.value)} className={estiloCampo}>
          {ACOES.map((a) => (
            <option key={a.valor} value={a.valor}>{a.rotulo}</option>
          ))}
        </select>

        <select value={filtros.setor} onChange={(e) => alterar('setor', e.target.value)} className={estiloCampo}>
          {SETORES.map((s) => (
            <option key={s.valor} value={s.valor}>{s.rotulo}</option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={filtros.de}
            onChange={(e) => alterar('de', e.target.value)}
            className={estiloCampo}
            title="Data inicial"
          />
          <span className="text-xs text-muted-foreground">até</span>
          <input
            type="date"
            value={filtros.ate}
            onChange={(e) => alterar('ate', e.target.value)}
            className={estiloCampo}
            title="Data final"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {total === null ? 'Carregando...' : `${total} registro(s) de atividade encontrados`}
        </p>
        <Button variant="ghost" size="sm" onClick={limpar} className="text-muted-foreground">
          <X className="w-4 h-4 mr-1" />
          Limpar filtros
        </Button>
      </div>
    </div>
  );
}