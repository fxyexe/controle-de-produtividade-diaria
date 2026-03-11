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

    const handleArquivo = async (file) => {
        if (!file) return;
        setEtapa('analisando');
        try {
            // Upload da imagem
            const { file_url } = await base44.integrations.Core.UploadFile({ file });
            setImagemUrl(file_url);

            // IA extrai os dados da folha
            const resultado = await base44.integrations.Core.InvokeLLM({
                prompt: `Você é um especialista em OCR de documentos industriais. Analise esta FOLHA DE PRODUÇÃO DE COMPENSADO com MÁXIMA ATENÇÃO AOS DETALHES.

INSTRUÇÕES CRÍTICAS:
- Leia TODAS as linhas da tabela, incluindo texto manuscrito e impresso
- Extraia TODOS os números, mesmo que estejam borrados ou parcialmente visíveis
- Se um campo estiver vazio ou ilegível, deixe-o vazio no JSON (não invente dados)
- Seja extremamente cuidadoso com números pequenos e texto manuscrito

═══════════════════════════════════════════════════════════════

1️⃣ NÚMERO DA SEMANA:
   Localização: Topo da folha, geralmente em destaque
   Formato: "Semana 8", "Semana 09", "Sem. 10", etc.
   Extraia: Apenas o número inteiro

2️⃣ PERÍODO DA SEMANA:
   Localização: Ao lado do número da semana
   Formato: "16/02 – 20/02", "(16/02/2026 - 20/02/2026)", etc.
   Extraia: data_inicio (DD/MM) e data_fim (DD/MM)

3️⃣ COLUNA "DATA" (ÚLTIMA COLUNA À DIREITA):
   ⚠️ ESTA É A COLUNA MAIS IMPORTANTE
   
   Para CADA linha de pedido:
   a) Localize a ÚLTIMA COLUNA (mais à direita da tabela)
   b) Identifique a data numérica: DD/MM, DD.MM, DD-MM, ou D/M
   c) Olhe cuidadosamente se há texto manuscrito AO LADO ou EMBAIXO da data
   d) Se o texto manuscrito começar com "P" (Paranaguá, PNG, Parana, P, etc.):
      → Adicione " PNG" após a data
   e) Se NÃO houver texto ou o texto não começar com P:
      → Deixe apenas a data
   
   Exemplos corretos:
   ✅ "04/03 PNG" (data + texto com P)
   ✅ "25/02" (apenas data, sem texto)
   ✅ "18/03 PNG" (data + texto com P)
   ✅ "10/3 PNG" (aceitar formato sem zero à esquerda)

4️⃣ DADOS DA TABELA (linha por linha):
   
   Estrutura das colunas (da esquerda para direita):
   
   📌 Cliente: Nome da empresa (ex: PLAUT, IP, NATRON)
   📌 Pedido/OP: Número do pedido (ex: 7489, 7577, 12111)
   📌 Qual.: Qualidade (ex: C+C, C+/C)
   📌 Esp.: Espessura em mm (ex: 9, 12, 15, 18)
   📌 Cam.: Número de camadas (ex: 5, 7, 3)
   📌 Ch/Cx: Chapas por caixa (ex: 100, 42, 60, 150)
   📌 Nº Cx: Número total de caixas (ex: 180, 252, 19, 65)
   📌 T. Chapa: Total de chapas (ex: 18000, 10584, 1140, 9750)
   📌 Nº Cont.: Número de containers (ex: 10 HC, 6 HC, 1 HC, 5 HC)
   📌 Cx Faltas: Caixas faltantes (pode estar vazio)
   📌 HC Prontos: HCs prontos (pode estar vazio)
   📌 Observações: Texto livre (ex: "FSC PINUS ATENÇÃO JANELA")
   📌 Dimensão: Tamanho em mm (ex: 2440 x 1220MM, 2500 x 900MM)
   📌 Data: [ÚLTIMA COLUNA] - extrair conforme regra do item 3

   ⚠️ ATENÇÃO ESPECIAL:
   - Números manuscritos podem estar borrados - leia com cuidado
   - Zeros (0) podem parecer com a letra O - verifique o contexto
   - Dimensões geralmente seguem padrão: largura x comprimento em MM
   - Observações podem ter várias palavras - capture tudo

═══════════════════════════════════════════════════════════════

Extraia TODOS os pedidos visíveis. Não pule nenhuma linha da tabela.`,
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
            console.error('Erro detalhado:', e);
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
                const selecionados = pedidosExtraidos.filter(p => p._selecionado).map(({ _selecionado, ...p }) => p);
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
        }
        setSalvando(false);
    };

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Camera className="w-5 h-5 text-blue-600" />
                        Importar Folha por Foto
                    </DialogTitle>
                </DialogHeader>

                {etapa === 'upload' && (
                    <div className="flex flex-col items-center justify-center gap-4 py-8">
                        <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center border-4 border-dashed border-blue-300">
                            <Camera className="w-10 h-10 text-blue-400" />
                        </div>
                        <p className="text-gray-600 text-center text-sm">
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
                        <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
                        <p className="text-gray-600 font-medium">Analisando a folha...</p>
                        <p className="text-gray-400 text-sm">A IA está lendo os pedidos da imagem</p>
                    </div>
                )}

                {etapa === 'confirmar' && (
                    <div className="flex flex-col flex-1 overflow-hidden gap-3">
                        {modoAtualizacaoDatas ? (
                            <div className="flex items-center gap-2 text-sm text-blue-700 bg-blue-50 rounded px-3 py-2">
                                <CheckCircle className="w-4 h-4" />
                                <span>📅 Modo atualização de datas: Semana {numeroSemanaDetectado} já existe. Apenas as datas serão atualizadas.</span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded px-3 py-2">
                                <CheckCircle className="w-4 h-4" />
                                <span>{pedidosExtraidos.length} pedido(s) identificado(s). Confirme os dados antes de salvar.</span>
                            </div>
                        )}

                        {(dataInicio || dataFim) && (
                            <div className="bg-blue-50 border border-blue-200 rounded px-3 py-2">
                                <div className="text-xs font-semibold text-blue-800 mb-1">Período da Semana Detectado:</div>
                                <div className="flex gap-3 text-xs">
                                    <div>
                                        <span className="text-gray-600">Início:</span>
                                        <Input 
                                            type="date" 
                                            value={dataInicio} 
                                            onChange={e => setDataInicio(e.target.value)}
                                            className="h-6 text-xs px-1 mt-1 w-32"
                                        />
                                    </div>
                                    <div>
                                        <span className="text-gray-600">Fim:</span>
                                        <Input 
                                            type="date" 
                                            value={dataFim} 
                                            onChange={e => setDataFim(e.target.value)}
                                            className="h-6 text-xs px-1 mt-1 w-32"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto space-y-2">
                            {pedidosExtraidos.map(p => (
                                <div
                                    key={p.id}
                                    className={`border-2 rounded-lg p-3 transition-all ${p._selecionado ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-gray-50 opacity-60'}`}
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        <input
                                            type="checkbox"
                                            checked={p._selecionado}
                                            onChange={() => togglePedido(p.id)}
                                            className="w-4 h-4"
                                        />
                                        <span className="font-bold text-sm text-gray-800">{p.cliente} — OP {p.pedido}</span>
                                        {p.espessura && <span className="text-xs bg-gray-200 px-1.5 rounded">{p.espessura}mm</span>}
                                        {p.dimensao && <span className="text-xs bg-gray-200 px-1.5 rounded">{p.dimensao}</span>}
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
                                                <div className="text-gray-500 font-semibold mb-0.5">{label}</div>
                                                <Input
                                                    type={tipo}
                                                    value={p[campo] || ''}
                                                    onChange={e => editarCampo(p.id, campo, tipo === 'number' ? Number(e.target.value) : e.target.value)}
                                                    className="h-6 text-xs px-1"
                                                    disabled={!p._selecionado}
                                                />
                                            </div>
                                        ))}
                                        <div className="col-span-4">
                                            <div className="text-gray-500 font-semibold mb-0.5">Observações</div>
                                            <Input
                                                value={p.observacoes || ''}
                                                onChange={e => editarCampo(p.id, 'observacoes', e.target.value)}
                                                className="h-6 text-xs px-1"
                                                disabled={!p._selecionado}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <DialogFooter className="pt-2 border-t">
                            <Button variant="outline" onClick={() => setEtapa('upload')}>← Nova foto</Button>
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