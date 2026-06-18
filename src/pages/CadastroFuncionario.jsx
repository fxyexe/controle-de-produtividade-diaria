import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Save, Trash2, UserPlus, Search, Loader2 } from 'lucide-react';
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
        await base44.entities.Funcionario.update(editando.id, form);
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
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <div className="bg-white border-b shadow-sm sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(createPageUrl('RH'))} className="p-2 rounded-lg hover:bg-slate-100">
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </button>
            <h1 className="text-lg font-bold text-slate-800">Cadastro de Funcionários</h1>
          </div>
          <button onClick={() => { setForm({ ...FORM_VAZIO }); setEditando(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-semibold transition-all">
            <UserPlus className="w-4 h-4" /> Novo
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Formulário */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8 shadow-sm">
          <h2 className="text-base font-bold text-slate-800 mb-4">
            {editando ? 'Editar Funcionário' : 'Novo Funcionário'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Matrícula</label>
              <Input value={form.matricula} onChange={e => set('matricula', e.target.value)} placeholder="Nº matrícula" className="h-9 text-sm" />
            </div>
            <div className="lg:col-span-2">
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Nome *</label>
              <Input value={form.nome} onChange={e => set('nome', e.target.value)} placeholder="Nome completo" className="h-9 text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Função</label>
              <Input value={form.funcao} onChange={e => set('funcao', e.target.value)} placeholder="Ex: Montador" className="h-9 text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Setor Principal</label>
              <select value={form.setor_principal} onChange={e => set('setor_principal', e.target.value)}
                className="w-full h-9 text-sm border border-input rounded-lg px-3 bg-white">
                <option value="">Selecione...</option>
                {setores.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Turno</label>
              <select value={form.turno} onChange={e => set('turno', e.target.value)}
                className="w-full h-9 text-sm border border-input rounded-lg px-3 bg-white">
                <option value="">—</option>
                <option value="dia">Dia</option>
                <option value="noite">Noite</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Data Admissão</label>
              <Input type="date" value={form.data_admissao} onChange={e => set('data_admissao', e.target.value)} className="h-9 text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Status</label>
              <div className="flex flex-wrap gap-2">
                {STATUS_OPCOES.map(st => (
                  <button key={st.value} onClick={() => set('status', st.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border-2 ${
                      form.status === st.value
                        ? 'border-slate-800 text-slate-800 shadow-sm scale-105'
                        : 'border-transparent text-slate-500 hover:border-slate-300'
                    }`}>
                    <span className={`inline-block w-2 h-2 rounded-full mr-1.5 ${st.color}`} />
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-3 mt-5">
            <Button onClick={handleSalvar} disabled={salvando}
              className="bg-purple-600 hover:bg-purple-700">
              {salvando ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              {editando ? 'Atualizar' : 'Salvar'}
            </Button>
            {editando && (
              <Button variant="outline" onClick={() => { setForm({ ...FORM_VAZIO }); setEditando(null); }}>
                Cancelar
              </Button>
            )}
          </div>
        </div>

        {/* Lista de Funcionários */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-base font-bold text-slate-800">Funcionários ({funcionarios.length})</h2>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar..." className="pl-9 h-9 text-sm" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Matrícula</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Nome</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Função</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Setor</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Turno</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Admissão</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600">Status</th>
                  <th className="px-4 py-3 text-center font-semibold text-slate-600">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtrar.map((f, i) => {
                  const st = statusInfo(f.status);
                  const setorNome = setores.find(s => s.id === f.setor_principal)?.nome || '—';
                  return (
                    <tr key={f.id} className={`border-t border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}`}
                      onClick={() => handleEditar(f)}>
                      <td className="px-4 py-3 text-slate-500 text-xs font-mono">{f.matricula || '—'}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{f.nome}</td>
                      <td className="px-4 py-3 text-slate-600">{f.funcao || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{setorNome}</td>
                      <td className="px-4 py-3 text-slate-500 capitalize">{f.turno || '—'}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">
                        {f.data_admissao ? format(new Date(f.data_admissao + 'T12:00:00'), 'dd/MM/yyyy') : '—'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          st.value === 'ativo' ? 'bg-emerald-100 text-emerald-700' :
                          st.value === 'ferias' ? 'bg-amber-100 text-amber-700' :
                          st.value === 'atestado' ? 'bg-orange-100 text-orange-700' :
                          st.value === 'afastado' ? 'bg-red-100 text-red-700' :
                          st.value === 'treinamento' ? 'bg-blue-100 text-blue-700' :
                          'bg-gray-100 text-gray-500'
                        }`}>
                          <span className={`w-2 h-2 rounded-full ${st.color}`} />
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={e => { e.stopPropagation(); handleExcluir(f.id); }}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filtrar.length === 0 && (
                  <tr><td colSpan={8} className="text-center text-slate-400 py-12">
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