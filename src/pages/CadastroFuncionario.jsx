import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Save, Trash2, UserPlus, Search, Loader2, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { format } from 'date-fns';

const STATUS_OPCOES = [
  { value: 'ativo', label: 'Ativo', color: 'bg-emerald-500' },
  { value: 'ferias', label: 'Férias', color: 'bg-amber-500' },
  { value: 'atestado', label: 'Atestado', color: 'bg-orange-500' },
  { value: 'afastado', label: 'Afastado', color: 'bg-red-500' },
  { value: 'treinamento', label: 'Treinamento', color: 'bg-blue-500' },
  { value: 'desligado', label: 'Desligado', color: 'bg-gray-500' },
];

const FORM_VAZIO = {
  matricula: '', nome: '', funcao: '', setor_principal: '', turno: '', data_admissao: '', status: 'ativo'
};

export default function CadastroFuncionario() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('id');

  const [funcionarios, setFuncionarios] = useState([]);
  const [setores, setSetores] = useState([]);
  const [form, setForm] = useState({ ...FORM_VAZIO });
  const [editando, setEditando] = useState(null);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [busca, setBusca] = useState('');

  const set = (f, v) => setForm(prev => ({ ...prev, [f]: v }));

  const carregar = async () => {
    setLoading(true);
    try {
      const [f, s] = await Promise.all([
        base44.entities.Funcionario.list('nome', 500),
        base44.entities.Setor.list('ordem', 50),
      ]);
      setFuncionarios(f);
      setSetores(s.filter(x => x.ativo));
      if (editId) {
        const encontrado = f.find(x => x.id === editId);
        if (encontrado) {
          setForm({
            matricula: encontrado.matricula || '',
            nome: encontrado.nome || '',
            funcao: encontrado.funcao || '',
            setor_principal: encontrado.setor_principal || '',
            turno: encontrado.turno || '',
            data_admissao: encontrado.data_admissao || '',
            status: encontrado.status || 'ativo',
          });
          setEditando(encontrado);
        }
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { carregar(); }, [editId]);

  const handleSalvar = async () => {
    if (!form.nome.trim()) { toast.error('Informe o nome do funcionário'); return; }
    setSalvando(true);
    try {
      if (editando) {
        // A matrícula é restrita (só criador/admin leem). Não envia vazio para
        // não apagar o valor de quem não tem permissão de leitura.
        const payload = { ...form };
        if (!payload.matricula) delete payload.matricula;
        await base44.entities.Funcionario.update(editando.id, payload);
        toast.success('Funcionário atualizado!');
      } else {
        await base44.entities.Funcionario.create(form);
        toast.success('Funcionário cadastrado!');
      }
      setForm({ ...FORM_VAZIO });
      setEditando(null);
      carregar();
    } catch (e) {
      toast.error('Erro ao salvar: ' + e.message);
    }
    setSalvando(false);
  };

  const handleExcluir = async (id) => {
    if (!confirm('Excluir este funcionário?')) return;
    await base44.entities.Funcionario.delete(id);
    toast.success('Excluído!');
    carregar();
  };

  const handleEditar = (f) => {
    setForm({
      matricula: f.matricula || '',
      nome: f.nome || '',
      funcao: f.funcao || '',
      setor_principal: f.setor_principal || '',
      turno: f.turno || '',
      data_admissao: f.data_admissao || '',
      status: f.status || 'ativo',
    });
    setEditando(f);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filtrar = busca.trim()
    ? funcionarios.filter(f =>
        f.nome?.toLowerCase().includes(busca.toLowerCase()) ||
        f.matricula?.toLowerCase().includes(busca.toLowerCase()) ||
        f.funcao?.toLowerCase().includes(busca.toLowerCase())
      )
    : funcionarios;

  const statusInfo = (st) => STATUS_OPCOES.find(s => s.value === st) || STATUS_OPCOES[0];

  if (loading) return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-slate-300 border-t-slate-900 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(createPageUrl('RH'))}
              className="p-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-600 transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 leading-none">Recursos Humanos</p>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">Cadastro de Funcionários</h1>
            </div>
          </div>
          <button onClick={() => { setForm({ ...FORM_VAZIO }); setEditando(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition-colors border border-slate-900">
            <UserPlus className="w-4 h-4" /> Novo
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Formulário */}
        <div className="bg-white rounded-lg border border-slate-200 mb-6">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                {editando ? 'Editar Funcionário' : 'Novo Funcionário'}
              </h2>
              <div className="w-16 border-t border-slate-200" />
            </div>
            {editando && (
              <button onClick={() => { setForm({ ...FORM_VAZIO }); setEditando(null); }}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors">
                <X className="w-3.5 h-3.5" /> Cancelar edição
              </button>
            )}
          </div>
          <div className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Matrícula</label>
                <Input value={form.matricula} onChange={e => set('matricula', e.target.value)} placeholder="Nº matrícula" className="h-9 text-sm" />
              </div>
              <div className="lg:col-span-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Nome *</label>
                <Input value={form.nome} onChange={e => set('nome', e.target.value)} placeholder="Nome completo" className="h-9 text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Função</label>
                <Input value={form.funcao} onChange={e => set('funcao', e.target.value)} placeholder="Ex: Montador" className="h-9 text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Setor Principal</label>
                <select value={form.setor_principal} onChange={e => set('setor_principal', e.target.value)}
                  className="w-full h-9 text-sm border border-slate-300 rounded-lg px-3 bg-white focus:outline-none focus:ring-2 focus:ring-slate-300">
                  <option value="">Selecione...</option>
                  {setores.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Turno</label>
                <select value={form.turno} onChange={e => set('turno', e.target.value)}
                  className="w-full h-9 text-sm border border-slate-300 rounded-lg px-3 bg-white focus:outline-none focus:ring-2 focus:ring-slate-300">
                  <option value="">—</option>
                  <option value="dia">Dia</option>
                  <option value="noite">Noite</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Data Admissão</label>
                <Input type="date" value={form.data_admissao} onChange={e => set('data_admissao', e.target.value)} className="h-9 text-sm" />
              </div>
              <div className="md:col-span-2 lg:col-span-3">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Status</label>
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_OPCOES.map(st => (
                    <button key={st.value} onClick={() => set('status', st.value)}
                      className={`flex items-center px-3 py-2 rounded-md text-xs font-semibold transition-colors border ${
                        form.status === st.value
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                      }`}>
                      <span className={`inline-block w-2 h-2 rounded-full mr-1.5 ${st.color}`} />
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-2.5 mt-5 pt-4 border-t border-slate-100">
              <Button onClick={handleSalvar} disabled={salvando}
                className="bg-slate-900 hover:bg-slate-800 border border-slate-900 rounded-lg">
                {salvando ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                {editando ? 'Atualizar' : 'Salvar'}
              </Button>
              {editando && (
                <Button variant="outline" onClick={() => { setForm({ ...FORM_VAZIO }); setEditando(null); }}
                  className="border-slate-300 rounded-lg">
                  Cancelar
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Lista de Funcionários */}
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">
              Funcionários <span className="text-slate-400 tabular-nums">({funcionarios.length})</span>
            </h2>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar..." className="pl-9 h-9 text-sm" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-100">
                <tr>
                  {['Matrícula', 'Nome', 'Função', 'Setor', 'Turno', 'Admissão'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">{h}</th>
                  ))}
                  <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-4 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtrar.map(f => {
                  const st = statusInfo(f.status);
                  const setorNome = setores.find(s => s.id === f.setor_principal)?.nome || '—';
                  return (
                    <tr key={f.id} className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors"
                      onClick={() => handleEditar(f)}>
                      <td className="px-4 py-3 text-slate-500 text-xs font-mono">{f.matricula || '—'}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{f.nome}</td>
                      <td className="px-4 py-3 text-slate-600">{f.funcao || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{setorNome}</td>
                      <td className="px-4 py-3 text-slate-500 capitalize">{f.turno || '—'}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs tabular-nums">
                        {f.data_admissao ? format(new Date(f.data_admissao + 'T12:00:00'), 'dd/MM/yyyy') : '—'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-semibold border border-slate-200 bg-slate-50 ${
                          st.value === 'ativo' ? 'text-emerald-700' :
                          st.value === 'ferias' ? 'text-amber-700' :
                          st.value === 'atestado' ? 'text-orange-700' :
                          st.value === 'afastado' ? 'text-red-700' :
                          st.value === 'treinamento' ? 'text-blue-700' :
                          'text-gray-500'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.color}`} />
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={e => { e.stopPropagation(); handleExcluir(f.id); }}
                          className="p-1.5 rounded-md hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors border border-transparent hover:border-red-200">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filtrar.length === 0 && (
                  <tr><td colSpan={8} className="text-center text-slate-400 py-12 text-sm">
                    {busca ? 'Nenhum funcionário encontrado' : 'Nenhum funcionário cadastrado'}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}