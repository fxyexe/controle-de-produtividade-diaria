import React, { useState, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Loader2, Camera, Upload, X, CheckCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ImportarFolhaFoto({ semanaId, semanaAtual, onSemanaAtualizada, onClose }) {
    const [etapa, setEtapa] = useState('upload'); // upload | analisando | confirmar
    const [imagemUrl, setImagemUrl] = useState(null);
    const [pedidosExtraidos, setPedidosExtraidos] = useState([]);
    const [salvando, setSalvando] = useState(false);
    const inputRef = useRef();
    const [dataInicio, setDataInicio] = useState('');
    const [dataFim, setDataFim] = useState('');
    const [numeroSemanaDetectado, setNumeroSemanaDetectado] = useState(null);
    const [modoAtualizacaoDatas, setModoAtualizacaoDatas] = useState(false);
    const [user, setUser] = useState(null);

    React.useEffect(() => {
        const usuarioLogado = localStorage.getItem('usuarioLogado');
        if (usuarioLogado) {
            setUser(JSON.parse(usuarioLogado));
        }
    }, []);

    const handleArquivo = async (file) => {
        if (!file) return;
        setEtapa('analisando');
        try {
            // Upload da imagem
            const { file_url } = await base44.integrations.Core.UploadFile({ file });
            setImagemUrl(file_url);

            // IA extrai os dados da folha
            const resultado = await base44.integrations.Core.InvokeLLM({
                prompt: `Analise esta imagem de uma folha de produção de madeira compensada/plywood e extraia:

1. NÚMERO DA SEMANA: Procure no topo da folha o número da semana (ex: "Semana 8", "Semana 09"). Extraia apenas o número.

2. PERÍODO DA SEMANA: Procure no topo da folha o texto da semana (ex: "Semana 08 (16/02 – 20/02)"). Extraia a data de início e fim no formato DD/MM.

3. DATAS INDIVIDUAIS na coluna "Data" (ÚLTIMA COLUNA À DIREITA):
   CRÍTICO: Para cada linha de pedido, SEMPRE extraia a data da última coluna à direita.
   
   REGRA DE RECONHECIMENTO DE TEXTO:
   - Primeiro, identifique a data no formato DD/MM, DD.MM, ou DD-MM
   - Depois, OLHE ATENTAMENTE ao lado direito ou embaixo da data
   - Procure por QUALQUER palavra manuscrita que comece com "P" (maiúsculo ou minúsculo)
   - Exemplos: "Paranaguá", "Paranagua", "PNG", "Parana", "P", "p", ou qualquer variação
   - Se encontrar QUALQUER texto começando com P: adicione " PNG" após a data
   - Se NÃO encontrar texto com P: deixe apenas a data
   
   FORMATO FINAL:
   - COM anotação P: "04/03 PNG", "25/02 PNG", "18/03 PNG"
   - SEM anotação: "04/03", "25/02", "18/03"
   
   NUNCA deixe o campo data vazio - SEMPRE extraia ao menos a data numérica

4. DADOS DOS PEDIDOS: Para cada linha de pedido, extraia os seguintes campos (quando disponíveis):
   - Cliente
   - Pedido/OP
   - Qualidade
   - Espessura
   - Camadas
   - Ch/Cx (chapas por caixa)
   - N.Cx (número de caixas)
   - T.Chapa (total de chapas)
   - Cx/Container
   - N.Container
   - Dimensão (ex: 2440x1220mm)
   - Observações
   
   IMPORTANTE: Se algum campo estiver vazio ou ilegível em uma linha, deixe-o como null ou string vazia, mas SEMPRE extraia os outros campos disponíveis. NÃO ignore o pedido inteiro por causa de um campo faltando.

Extraia TODOS os pedidos visíveis na folha.`,
                file_urls: [file_url],
                response_json_schema: {
                    type: "object",
                    properties: {
                        numero_semana: { type: "number", description: "Número da semana extraído do topo" },
                        data_inicio: { type: "string", description: "Data de início da semana no formato DD/MM" },
                        data_fim: { type: "string", description: "Data de fim da semana no formato DD/MM" },
                        pedidos: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    data: { type: "string", description: "Data no formato DD/MM PNG (se houver anotação com P) ou DD/MM (sem anotação)" },
                                    cliente: { type: "string" },
                                    pedido: { type: "string" },
                                    qualidade: { type: "string" },
                                    dimensao: { type: "string" },
                                    espessura: { type: "number" },
                                    camadas: { type: "number" },
                                    ch_cx: { type: "number" },
                                    n_cx: { type: "number" },
                                    t_chapa: { type: "number" },
                                    cx_por_container: { type: "number" },
                                    n_container: { type: "string" },
                                    observacoes: { type: "string" }
                                }
                            }
                        }
                    }
                }
            });

            // Processa as datas extraídas
            const anoAtual = new Date().getFullYear();
            let inicio = '';
            let fim = '';

            if (resultado.data_inicio) {
                const [dia, mes] = resultado.data_inicio.split('/');
                inicio = `${anoAtual}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
            }
            if (resultado.data_fim) {
                const [dia, mes] = resultado.data_fim.split('/');
                fim = `${anoAtual}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
            }

            setDataInicio(inicio);
            setDataFim(fim);
            setNumeroSemanaDetectado(resultado.numero_semana);

            // Verifica se é atualização: mesma semana E já tem pedidos
            const temPedidosExistentes = (semanaAtual?.pedidos || []).length > 0;
            const mesmoNumero = semanaAtual?.numero_semana === resultado.numero_semana;
            const semanaExistente = mesmoNumero && temPedidosExistentes;
            setModoAtualizacaoDatas(semanaExistente);

            const pedidos = (resultado.pedidos || []).map(p => ({
                ...p,
                id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
                espessura: p.espessura ? Number(p.espessura) : null,
                camadas: p.camadas ? Number(p.camadas) : null,
                ch_cx: p.ch_cx ? Number(p.ch_cx) : null,
                n_cx: p.n_cx ? Number(p.n_cx) : null,
                t_chapa: p.t_chapa ? Number(p.t_chapa) : null,
                cx_por_container: p.cx_por_container ? Number(p.cx_por_container) : null,
                pacotes_feitos: 0,
                concluido: false,
                _selecionado: true
            }));

            if (pedidos.length === 0) {
                toast.error('Não foi possível identificar pedidos na imagem. Tente uma foto mais nítida.');
                setEtapa('upload');
                return;
            }

            setPedidosExtraidos(pedidos);
            setEtapa('confirmar');
        } catch (e) {
            toast.error('Erro ao analisar imagem: ' + e.message);
            setEtapa('upload');
        }
    };

    const togglePedido = (id) => {
        setPedidosExtraidos(prev => prev.map(p => p.id === id ? { ...p, _selecionado: !p._selecionado } : p));
    };

    const editarCampo = (id, campo, valor) => {
        setPedidosExtraidos(prev => prev.map(p => p.id === id ? { ...p, [campo]: valor } : p));
    };

    const confirmar = async () => {
        console.log('🔵 Botão clicado - iniciando salvamento');
        console.log('Modo atualização:', modoAtualizacaoDatas);
        console.log('Pedidos extraídos:', pedidosExtraidos);
        console.log('Semana ID:', semanaId);
        
        setSalvando(true);
        try {
            if (modoAtualizacaoDatas) {
                // Modo atualização: só atualiza as datas dos pedidos existentes
                const pedidosAtuais = semanaAtual.pedidos || [];
                const pedidosComDatasAtualizadas = pedidosAtuais.map((pedidoAtual) => {
                    // Busca pedido correspondente por pedido/OP
                    const pedidoNovo = pedidosExtraidos.find(p => 
                        p.pedido?.toLowerCase().trim() === pedidoAtual.pedido?.toLowerCase().trim()
                    );
                    
                    if (pedidoNovo?.data) {
                        return { ...pedidoAtual, data: pedidoNovo.data };
                    }
                    return pedidoAtual;
                });

                const atualizacao = { pedidos: pedidosComDatasAtualizadas };
                if (dataInicio) atualizacao.data_inicio = dataInicio;
                if (dataFim) atualizacao.data_fim = dataFim;
                
                const atualizada = await base44.entities['SemanaProdução'].update(semanaId, atualizacao);
                onSemanaAtualizada(atualizada);
                toast.success('Datas atualizadas com sucesso!');
            } else {
                // Modo padrão: adiciona novos pedidos
                const selecionados = pedidosExtraidos.filter(p => p._selecionado).map(({ _selecionado, ...p }) => ({
                    ...p,
                    espessura: p.espessura ? Number(p.espessura) : null,
                    camadas: p.camadas ? Number(p.camadas) : null,
                    ch_cx: p.ch_cx ? Number(p.ch_cx) : null,
                    n_cx: p.n_cx ? Number(p.n_cx) : null,
                    t_chapa: p.t_chapa ? Number(p.t_chapa) : null,
                    cx_por_container: p.cx_por_container ? Number(p.cx_por_container) : null
                }));
                if (selecionados.length === 0) { toast.error('Selecione ao menos um pedido'); setSalvando(false); return; }
                
                const pedidosAtuais = semanaAtual.pedidos || [];
                const pedidosAtualizados = [...pedidosAtuais, ...selecionados];
                
                const atualizacao = { pedidos: pedidosAtualizados };
                if (dataInicio) atualizacao.data_inicio = dataInicio;
                if (dataFim) atualizacao.data_fim = dataFim;
                
                const atualizada = await base44.entities['SemanaProdução'].update(semanaId, atualizacao);
                onSemanaAtualizada(atualizada);
                toast.success(`${selecionados.length} pedido(s) importado(s) com sucesso!`);
            }
            onClose();
        } catch (e) {
            toast.error('Erro ao salvar: ' + e.message);
            setSalvando(false);
        }
    };

    const isDarkMode = user?.tipo === 'admin';

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className={`max-w-2xl max-h-[90vh] flex flex-col ${isDarkMode ? 'bg-gray-900 text-white border-gray-700' : ''}`}>
                <DialogHeader>
                    <DialogTitle className={`flex items-center gap-2 ${isDarkMode ? 'text-white' : ''}`}>
                        <Camera className={`w-5 h-5 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`} />
                        Importar Folha por Foto
                    </DialogTitle>
                </DialogHeader>

                {etapa === 'upload' && (
                    <div className="flex flex-col items-center justify-center gap-4 py-8">
                        <div className={`w-24 h-24 rounded-full flex items-center justify-center border-4 border-dashed ${isDarkMode ? 'bg-gray-800 border-blue-500' : 'bg-blue-50 border-blue-300'}`}>
                            <Camera className={`w-10 h-10 ${isDarkMode ? 'text-blue-400' : 'text-blue-400'}`} />
                        </div>
                        <p className={`text-center text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                            Tire uma foto da folha de produção e envie aqui.<br />
                            A IA irá reconhecer e montar os pedidos automaticamente.
                        </p>
                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            onChange={e => handleArquivo(e.target.files[0])}
                        />
                        <div className="flex gap-3">
                            <Button onClick={() => inputRef.current.click()} className="bg-blue-600 hover:bg-blue-700 gap-2">
                                <Camera className="w-4 h-4" /> Tirar Foto / Escolher Imagem
                            </Button>
                        </div>
                    </div>
                )}

                {etapa === 'analisando' && (
                    <div className="flex flex-col items-center justify-center gap-4 py-12">
                        <Loader2 className={`w-12 h-12 animate-spin ${isDarkMode ? 'text-blue-400' : 'text-blue-500'}`} />
                        <p className={`font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-600'}`}>Analisando a folha...</p>
                        <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-400'}`}>A IA está lendo os pedidos da imagem</p>
                    </div>
                )}

                {etapa === 'confirmar' && (
                    <div className="flex flex-col flex-1 overflow-hidden gap-3">
                        {modoAtualizacaoDatas ? (
                            <div className={`flex items-center gap-2 text-sm rounded px-3 py-2 ${isDarkMode ? 'text-blue-300 bg-blue-900/50' : 'text-blue-700 bg-blue-50'}`}>
                                <CheckCircle className="w-4 h-4" />
                                <span>📅 Modo atualização de datas: Semana {numeroSemanaDetectado} já existe. Apenas as datas serão atualizadas.</span>
                            </div>
                        ) : (
                            <div className={`flex items-center gap-2 text-sm rounded px-3 py-2 ${isDarkMode ? 'text-green-300 bg-green-900/50' : 'text-green-700 bg-green-50'}`}>
                                <CheckCircle className="w-4 h-4" />
                                <span>{pedidosExtraidos.length} pedido(s) identificado(s). Confirme os dados antes de salvar.</span>
                            </div>
                        )}

                        {(dataInicio || dataFim) && (
                            <div className={`border rounded px-3 py-2 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-blue-50 border-blue-200'}`}>
                                <div className={`text-xs font-semibold mb-1 ${isDarkMode ? 'text-blue-300' : 'text-blue-800'}`}>Período da Semana Detectado:</div>
                                <div className="flex gap-3 text-xs">
                                    <div>
                                        <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Início:</span>
                                        <Input 
                                            type="date" 
                                            value={dataInicio} 
                                            onChange={e => setDataInicio(e.target.value)}
                                            className={`h-6 text-xs px-1 mt-1 w-32 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                        />
                                    </div>
                                    <div>
                                        <span className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>Fim:</span>
                                        <Input 
                                            type="date" 
                                            value={dataFim} 
                                            onChange={e => setDataFim(e.target.value)}
                                            className={`h-6 text-xs px-1 mt-1 w-32 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto space-y-2">
                            {pedidosExtraidos.map(p => (
                                <div
                                    key={p.id}
                                    className={`border-2 rounded-lg p-3 transition-all ${
                                        p._selecionado 
                                            ? isDarkMode ? 'border-blue-500 bg-gray-800' : 'border-blue-400 bg-blue-50'
                                            : isDarkMode ? 'border-gray-700 bg-gray-800/50 opacity-60' : 'border-gray-200 bg-gray-50 opacity-60'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        <input
                                            type="checkbox"
                                            checked={p._selecionado}
                                            onChange={() => togglePedido(p.id)}
                                            className="w-4 h-4"
                                        />
                                        <span className={`font-bold text-sm ${isDarkMode ? 'text-gray-100' : 'text-gray-800'}`}>{p.cliente} — OP {p.pedido}</span>
                                        {p.espessura && <span className={`text-xs px-1.5 rounded ${isDarkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-200'}`}>{p.espessura}mm</span>}
                                        {p.dimensao && <span className={`text-xs px-1.5 rounded ${isDarkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-200'}`}>{p.dimensao}</span>}
                                    </div>
                                    <div className="grid grid-cols-4 gap-2 text-xs">
                                        {[
                                            ['Data', 'data', 'text'],
                                            ['Cliente', 'cliente', 'text'],
                                            ['Pedido/OP', 'pedido', 'text'],
                                            ['Qualidade', 'qualidade', 'text'],
                                            ['Dimensão', 'dimensao', 'text'],
                                            ['Espessura', 'espessura', 'number'],
                                            ['Ch/Cx', 'ch_cx', 'number'],
                                            ['Nº Caixas', 'n_cx', 'number'],
                                            ['Cx/Container', 'cx_por_container', 'number'],
                                        ].map(([label, campo, tipo]) => (
                                            <div key={campo}>
                                                <div className={`font-semibold mb-0.5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{label}</div>
                                                <Input
                                                    type={tipo}
                                                    value={p[campo] || ''}
                                                    onChange={e => editarCampo(p.id, campo, tipo === 'number' ? Number(e.target.value) : e.target.value)}
                                                    className={`h-6 text-xs px-1 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                                    disabled={!p._selecionado}
                                                />
                                            </div>
                                        ))}
                                        <div className="col-span-4">
                                            <div className={`font-semibold mb-0.5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Observações</div>
                                            <Input
                                                value={p.observacoes || ''}
                                                onChange={e => editarCampo(p.id, 'observacoes', e.target.value)}
                                                className={`h-6 text-xs px-1 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : ''}`}
                                                disabled={!p._selecionado}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <DialogFooter className={`pt-2 border-t ${isDarkMode ? 'border-gray-700' : ''}`}>
                            <Button variant="outline" onClick={() => setEtapa('upload')} className={isDarkMode ? 'bg-gray-800 text-white border-gray-600 hover:bg-gray-700' : ''}>← Nova foto</Button>
                            <Button onClick={confirmar} disabled={salvando} className="bg-green-600 hover:bg-green-700">
                                {salvando && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                                {modoAtualizacaoDatas 
                                    ? '📅 Atualizar Datas' 
                                    : `✅ Salvar ${pedidosExtraidos.filter(p => p._selecionado).length} pedido(s)`}
                            </Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}