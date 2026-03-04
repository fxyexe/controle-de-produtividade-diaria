import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
    ChevronDown, ChevronRight, ArrowLeft, BookOpen, Plus, Save, Archive, 
    Printer, FileText, Merge, Trash2, Info, CheckCircle, AlertTriangle, 
    Layers, ClipboardList, FolderOpen, Award
} from 'lucide-react';
import VerificarAcesso from '@/components/VerificarAcesso';

const Section = ({ icon: Icon, title, color = 'blue', children, defaultOpen = false, forceOpen = false }) => {
    const [open, setOpen] = useState(defaultOpen);
    const isOpen = forceOpen || open;
    const colors = {
        blue: 'bg-blue-50 border-blue-200 text-blue-800',
        green: 'bg-green-50 border-green-200 text-green-800',
        orange: 'bg-orange-50 border-orange-200 text-orange-800',
        purple: 'bg-purple-50 border-purple-200 text-purple-800',
        red: 'bg-red-50 border-red-200 text-red-800',
        slate: 'bg-slate-50 border-slate-200 text-slate-800',
    };
    const iconColors = {
        blue: 'text-blue-600', green: 'text-green-600', orange: 'text-orange-600',
        purple: 'text-purple-600', red: 'text-red-600', slate: 'text-slate-600',
    };
    return (
        <div className="border border-gray-200 rounded-xl overflow-hidden mb-4 shadow-sm">
            <button
                onClick={() => setOpen(!open)}
                className={`w-full flex items-center justify-between px-5 py-4 text-left font-semibold text-base transition-colors ${colors[color]} hover:opacity-90`}
            >
                <span className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${iconColors[color]}`} />
                    {title}
                </span>
                {isOpen ? <ChevronDown className="w-4 h-4 opacity-60" /> : <ChevronRight className="w-4 h-4 opacity-60" />}
            </button>
            {isOpen && <div className="px-5 py-4 bg-white text-sm text-slate-700 space-y-3">{children}</div>}
        </div>
    );
};

const Step = ({ number, text, sub }) => (
    <div className="flex gap-3">
        <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{number}</div>
        <div>
            <p className="font-medium text-slate-800">{text}</p>
            {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
        </div>
    </div>
);

const Tip = ({ type = 'info', children }) => {
    const styles = {
        info: { bg: 'bg-blue-50 border-blue-200', icon: <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" /> },
        warn: { bg: 'bg-yellow-50 border-yellow-200', icon: <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" /> },
        ok: { bg: 'bg-green-50 border-green-200', icon: <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" /> },
    };
    return (
        <div className={`flex gap-2 border rounded-lg px-3 py-2 text-xs ${styles[type].bg}`}>
            {styles[type].icon}
            <span>{children}</span>
        </div>
    );
};

const Badge = ({ label, color = 'blue' }) => {
    const c = {
        blue: 'bg-blue-100 text-blue-700',
        green: 'bg-green-100 text-green-700',
        orange: 'bg-orange-100 text-orange-700',
        red: 'bg-red-100 text-red-700',
        gray: 'bg-gray-100 text-gray-700',
    };
    return <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${c[color]}`}>{label}</span>;
};

export default function ManualColagem() {
    const [allOpen, setAllOpen] = React.useState(false);

    const handlePrint = () => {
        setAllOpen(true);
        setTimeout(() => window.print(), 300);
    };

    return (
        <VerificarAcesso setor="colagem">
            <div className="min-h-screen bg-slate-50">
                {/* Header */}
                <div className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
                    <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Link to={createPageUrl('AAAHome')}>
                                <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                                    <ArrowLeft className="w-4 h-4 text-slate-600" />
                                </button>
                            </Link>
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                                    <BookOpen className="w-4 h-4 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-base font-bold text-slate-900">Manual do Usuário</h1>
                                    <p className="text-xs text-slate-500">Seção: Colagem</p>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={handlePrint}
                                className="h-8 px-3 bg-slate-700 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1"
                            >
                                <Printer className="w-3 h-3" /> Imprimir
                            </button>
                            <Link to={createPageUrl('AAAHome')}>
                                <button className="h-8 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors">
                                    Ir para Controle de Produção
                                </button>
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="max-w-3xl mx-auto px-4 py-6 space-y-2">

                    {/* Intro */}
                    <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-5 text-white mb-6">
                        <h2 className="text-lg font-bold mb-1">Bem-vindo ao Módulo de Colagem</h2>
                        <p className="text-sm text-blue-100">Este manual explica como utilizar todas as funcionalidades do setor de Colagem: Controle de Produção, Controle de Cola, Arquivo Morto e Comissão.</p>
                    </div>

                    {/* Visão Geral */}
                    <Section icon={Layers} title="Visão Geral do Módulo" color="slate" defaultOpen forceOpen={allOpen}>
                        <p>O módulo de Colagem é composto por 4 telas principais:</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                            {[
                                { icon: '📊', title: 'Controle de Produção', desc: 'Registra a produção por hora e equipe, controla pedidos e gera folha de colagem.' },
                                { icon: '🧪', title: 'Controle de Cola', desc: 'Registra o consumo de cola por turno.' },
                                { icon: '📁', title: 'Arquivo Morto', desc: 'Histórico de todas as folhas finalizadas.' },
                                { icon: '🏆', title: 'Comissão', desc: 'Cálculo de comissão por equipe baseado na produção.' },
                            ].map(item => (
                                <div key={item.title} className="flex gap-3 p-3 border border-gray-100 rounded-lg bg-gray-50">
                                    <span className="text-2xl">{item.icon}</span>
                                    <div>
                                        <p className="font-semibold text-slate-800 text-xs">{item.title}</p>
                                        <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Section>

                    {/* CONTROLE DE PRODUÇÃO */}
                    <Section icon={ClipboardList} title="Controle de Produção" color="blue" defaultOpen forceOpen={allOpen}>
                        <p className="font-semibold text-slate-900 mb-2">📋 O que é?</p>
                        <p>É a tela principal da colagem. Aqui você registra a quantidade de peças produzidas por cada equipe a cada hora do turno.</p>

                        <hr className="my-3" />

                        <p className="font-semibold text-slate-900 mb-2">1. Criando uma Nova Folha</p>
                        <div className="space-y-2">
                            <Step number="1" text='Clique no botão "Nova Folha" no canto superior direito.' sub='Um diálogo será aberto pedindo o turno.' />
                            <Step number="2" text="Selecione o turno:" sub="☀️ Dia = 08:00 às 17:00 | 🌙 Noite = 17:00 às 02:00" />
                            <Step number="3" text="(Opcional) Digite uma descrição para identificar a folha." sub='Exemplo: "Material 18mm Exportação"' />
                            <Step number="4" text='Clique em "Criar Folha".' sub='A folha é criada e carregada automaticamente.' />
                        </div>
                        <Tip type="info">Você pode ter várias folhas no mesmo dia (uma por material ou por turno).</Tip>

                        <hr className="my-3" />

                        <p className="font-semibold text-slate-900 mb-2">2. Preenchendo a Tabela de Produção</p>
                        <div className="space-y-2">
                            <Step number="1" text="Configure a dimensão de cada equipe." sub='Clique no campo de dimensão (ex: "18x1220x2440") na linha da equipe no cabeçalho da tabela.' />
                            <Step number="2" text="Preencha a quantidade de peças produzidas por hora." sub="Digite o número na célula correspondente à hora e equipe." />
                            <Step number="3" text="O total por hora e o M³ são calculados automaticamente." />
                        </div>
                        <Tip type="warn">A dimensão deve ser preenchida no formato: espessura x largura x comprimento (em mm). Ex: 18x1220x2440</Tip>

                        <hr className="my-3" />

                        <p className="font-semibold text-slate-900 mb-2">3. Mudança de Material durante o Turno</p>
                        <p>Se uma equipe mudou de material em determinada hora, é possível registrar essa mudança:</p>
                        <div className="space-y-2 mt-2">
                            <Step number="1" text="Na tabela, clique na célula da hora em que ocorreu a mudança." />
                            <Step number="2" text="Use a opção de mudança de material para informar a nova dimensão." />
                            <Step number="3" text="O sistema registra e calcula o M³ separado para cada material." />
                        </div>

                        <hr className="my-3" />

                        <p className="font-semibold text-slate-900 mb-2">4. Período de Retalho</p>
                        <p>Para cada equipe, é possível informar o período que trabalhou com retalho:</p>
                        <div className="space-y-2 mt-2">
                            <Step number="1" text="Nas configurações da equipe, adicione um período de retalho." sub="Informe a hora de início e fim do uso de retalho." />
                            <Step number="2" text="O sistema usa esses períodos para calcular Capa e RT automaticamente." />
                        </div>

                        <hr className="my-3" />

                        <p className="font-semibold text-slate-900 mb-2">5. Salvando a Folha</p>
                        <div className="space-y-2">
                            <Step number="1" text='Clique no botão "Salvar" (aparece em verde quando há alterações não salvas).' />
                            <Step number="2" text="O botão fica cinza com ✓ quando a folha está salva." />
                        </div>
                        <Tip type="warn">Sempre salve antes de sair da página ou fechar a folha!</Tip>

                        <hr className="my-3" />

                        <p className="font-semibold text-slate-900 mb-2">6. Fechando a Folha</p>
                        <div className="space-y-2">
                            <Step number="1" text='Clique em "Fechar" (botão laranja).' />
                            <Step number="2" text='Confirme no diálogo clicando em "Confirmar Fechamento".' />
                            <Step number="3" text="O sistema automaticamente:" sub="• Move a folha para o Arquivo Morto • Gera a Folha de Colagem • Calcula M³, Capa e RT por equipe" />
                        </div>
                        <Tip type="ok">Após fechar, a folha fica disponível no Arquivo Morto para consulta, impressão e PDF.</Tip>

                        <hr className="my-3" />

                        <p className="font-semibold text-slate-900 mb-2">7. Mesclar Folhas</p>
                        <p>Quando duas ou mais folhas do dia precisam ser unificadas (por exemplo, mesmo material em turnos diferentes):</p>
                        <div className="space-y-2 mt-2">
                            <Step number="1" text='Clique no botão "Mesclar" (aparece quando há 2+ folhas no dia).' />
                            <Step number="2" text="Selecione as folhas que deseja mesclar usando os checkboxes." />
                            <Step number="3" text='Clique em "Mesclar X folhas".' sub="Uma nova folha será criada com a produção combinada." />
                        </div>
                        <Tip type="info">A folha mesclada mantém o histórico de mudanças de material e calcula o M³ total corretamente.</Tip>

                        <hr className="my-3" />

                        <p className="font-semibold text-slate-900 mb-2">8. Controle de Pedidos</p>
                        <p>Na parte inferior da folha existe um painel de controle de pedidos:</p>
                        <ul className="list-disc ml-5 space-y-1 text-slate-600 text-xs mt-1">
                            <li>O sistema detecta os materiais automaticamente pela tabela de produção.</li>
                            <li>Informe o total do pedido para acompanhar o progresso.</li>
                            <li>O sistema mostra quanto foi produzido, quanto falta, e prevê quando o pedido será concluído.</li>
                        </ul>

                        <hr className="my-3" />

                        <p className="font-semibold text-slate-900 mb-2">9. Impressão e PDF</p>
                        <div className="flex flex-wrap gap-2">
                            <div className="flex items-center gap-1 border border-gray-200 rounded px-2 py-1 text-xs">
                                <Printer className="w-3 h-3" /> <span>Imprimir — Abre a impressão do navegador (A4 paisagem)</span>
                            </div>
                            <div className="flex items-center gap-1 border border-gray-200 rounded px-2 py-1 text-xs">
                                <FileText className="w-3 h-3" /> <span>PDF — Gera e baixa um arquivo PDF da folha</span>
                            </div>
                        </div>

                        <hr className="my-3" />

                        <p className="font-semibold text-slate-900 mb-2">10. Excluindo uma Folha</p>
                        <p className="text-xs">Clique no botão vermelho <Badge label="Excluir" color="red" /> no topo da folha para excluir permanentemente. Esta ação não pode ser desfeita.</p>
                        <Tip type="warn">Só exclua uma folha se tiver certeza. Folhas excluídas não vão para o arquivo morto.</Tip>
                    </Section>

                    {/* RODAPÉ DA FOLHA */}
                    <Section icon={Info} title="Rodapé da Folha (Qualidade, Contrato, Capa, Retalho)" color="purple" forceOpen={allOpen}>
                        <p>No rodapé da tabela de produção existem campos importantes:</p>
                        <div className="space-y-3 mt-2">
                            {[
                                { label: 'Qualidade', desc: 'Qualidade do material produzido nesta folha.' },
                                { label: 'Contrato', desc: 'Número do contrato/pedido ao qual esta produção está vinculada.' },
                                { label: 'Capa', desc: 'Valor de capa calculado automaticamente. Pode ser ajustado manualmente se necessário.' },
                                { label: 'Retalho (RT)', desc: 'Valor de retalho calculado automaticamente com base nos períodos de retalho das equipes.' },
                                { label: 'Observações', desc: 'Campo livre para anotações sobre o turno ou material.' },
                            ].map(item => (
                                <div key={item.label} className="flex gap-3 p-2 bg-gray-50 rounded">
                                    <Badge label={item.label} color="gray" />
                                    <p className="text-xs text-slate-600">{item.desc}</p>
                                </div>
                            ))}
                        </div>
                    </Section>

                    {/* ARQUIVO MORTO */}
                    <Section icon={FolderOpen} title="Arquivo Morto" color="orange" forceOpen={allOpen}>
                        <p>O Arquivo Morto guarda todas as folhas que foram fechadas. Aqui você pode:</p>
                        <ul className="list-disc ml-5 space-y-1 text-slate-600 text-xs mt-2">
                            <li><strong>Buscar</strong> folhas por data ou descrição.</li>
                            <li><strong>Visualizar</strong> os detalhes completos de uma folha finalizada.</li>
                            <li><strong>Imprimir</strong> ou gerar <strong>PDF</strong> de folhas antigas.</li>
                            <li><strong>Reabrir</strong> uma folha para edição (volta para o Controle de Produção).</li>
                            <li><strong>Excluir</strong> permanentemente uma folha do histórico.</li>
                            <li>Ver a <strong>Folha de Colagem</strong> gerada automaticamente.</li>
                        </ul>
                        <Tip type="info">Use a busca para encontrar folhas por data ou descrição rapidamente.</Tip>
                    </Section>

                    {/* CONTROLE DE COLA */}
                    <Section icon={Layers} title="Controle de Cola" color="green" forceOpen={allOpen}>
                        <p>Registra o consumo de cola utilizado na produção. Para usar:</p>
                        <div className="space-y-2 mt-2">
                            <Step number="1" text="Acesse Colagem → Controle de Cola." />
                            <Step number="2" text="Preencha o turno, a quantidade de cola consumida e demais informações." />
                            <Step number="3" text="Salve o registro." />
                        </div>
                        <Tip type="info">O controle de cola é independente das folhas de produção.</Tip>
                    </Section>

                    {/* COMISSÃO */}
                    <Section icon={Award} title="Comissão" color="purple" forceOpen={allOpen}>
                        <p>A tela de Comissão calcula o valor de comissão de cada equipe com base na produção registrada nas folhas.</p>
                        <ul className="list-disc ml-5 space-y-1 text-slate-600 text-xs mt-2">
                            <li>Selecione o período desejado (data início e fim).</li>
                            <li>O sistema busca todas as folhas finalizadas do período.</li>
                            <li>A comissão é calculada por equipe com base no M³ produzido.</li>
                            <li>Configure os nomes dos membros das equipes nas configurações de comissão.</li>
                        </ul>
                    </Section>

                    {/* DICAS E CUIDADOS */}
                    <Section icon={AlertTriangle} title="Dicas Importantes e Cuidados" color="red" forceOpen={allOpen}>
                        <div className="space-y-2">
                            <Tip type="warn">Sempre salve a folha antes de fechar o navegador ou trocar de página.</Tip>
                            <Tip type="warn">Preencha a dimensão das equipes corretamente — ela é usada para calcular o M³ automaticamente.</Tip>
                            <Tip type="warn">Ao fechar uma folha, a folha de colagem é gerada automaticamente. Se fechar uma folha com dados incorretos, você precisará reabri-la no Arquivo Morto.</Tip>
                            <Tip type="ok">O sistema salva automaticamente os dados quando você edita e clica em Salvar. Não há salvamento automático em segundo plano.</Tip>
                            <Tip type="info">Para puxar os dados mais recentes do servidor, role a tela para baixo (Pull to Refresh) no celular, ou recarregue a página.</Tip>
                            <Tip type="info">Apenas usuários com permissão no setor "colagem" conseguem acessar este módulo. O administrador gerencia as permissões.</Tip>
                        </div>
                    </Section>

                    {/* Resumo dos Botões */}
                    <Section icon={BookOpen} title="Resumo dos Botões Principais" color="slate" forceOpen={allOpen}>
                        <div className="space-y-2">
                            {[
                                { icon: <Plus className="w-3 h-3" />, label: 'Nova Folha', color: 'blue', desc: 'Cria uma nova folha de produção para o dia atual.' },
                                { icon: <Save className="w-3 h-3" />, label: 'Salvar', color: 'green', desc: 'Salva as alterações feitas na folha atual. Fica verde quando há mudanças pendentes.' },
                                { icon: <Archive className="w-3 h-3" />, label: 'Fechar', color: 'orange', desc: 'Finaliza a folha, move para o arquivo e gera a folha de colagem.' },
                                { icon: <Merge className="w-3 h-3" />, label: 'Mesclar', color: 'blue', desc: 'Une 2 ou mais folhas em uma só. Aparece quando há pelo menos 2 folhas no dia.' },
                                { icon: <Printer className="w-3 h-3" />, label: 'Imprimir', color: 'gray', desc: 'Abre a janela de impressão do navegador.' },
                                { icon: <FileText className="w-3 h-3" />, label: 'PDF', color: 'gray', desc: 'Gera e baixa um PDF da folha atual.' },
                                { icon: <Archive className="w-3 h-3" />, label: 'Arquivo', color: 'gray', desc: 'Navega para o Arquivo Morto (folhas finalizadas).' },
                                { icon: <Trash2 className="w-3 h-3" />, label: 'Excluir', color: 'red', desc: 'Remove permanentemente a folha atual. Não pode ser desfeito.' },
                            ].map(item => (
                                <div key={item.label} className="flex items-start gap-3 p-2 rounded border border-gray-100">
                                    <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium border whitespace-nowrap ${
                                        item.color === 'blue' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                                        item.color === 'green' ? 'bg-green-100 text-green-700 border-green-200' :
                                        item.color === 'orange' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                                        item.color === 'red' ? 'bg-red-100 text-red-700 border-red-200' :
                                        'bg-gray-100 text-gray-700 border-gray-200'
                                    }`}>
                                        {item.icon} {item.label}
                                    </div>
                                    <p className="text-xs text-slate-600 mt-0.5">{item.desc}</p>
                                </div>
                            ))}
                        </div>
                    </Section>

                    <div className="text-center text-xs text-slate-400 py-4">
                        Manual do Usuário — Brasnile Industrial LTDA • PCP Sistema
                    </div>
                </div>
            </div>

            <style>{`
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 15mm 12mm;
                    }
                    * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    body, html { background: white !important; }
                    /* Ocultar header sticky e botões */
                    .sticky { position: static !important; box-shadow: none !important; }
                    button { display: none !important; }
                    a button { display: none !important; }
                    /* Expandir todas as seções */
                    [class*="px-5 py-4 bg-white"] { display: block !important; }
                    /* Layout */
                    .min-h-screen { min-height: auto !important; }
                    .max-w-3xl { max-width: 100% !important; padding: 0 !important; }
                    .px-4 { padding-left: 0 !important; padding-right: 0 !important; }
                    .py-6 { padding-top: 8px !important; padding-bottom: 0 !important; }
                    .mb-6 { margin-bottom: 8px !important; }
                    .mb-4 { margin-bottom: 6px !important; }
                    .space-y-2 > * + * { margin-top: 4px !important; }
                    .space-y-3 > * + * { margin-top: 6px !important; }
                    /* Tipografia */
                    p, li, span { font-size: 9px !important; line-height: 1.4 !important; }
                    h1 { font-size: 14px !important; }
                    h2 { font-size: 12px !important; }
                    .text-lg { font-size: 11px !important; }
                    .text-base { font-size: 10px !important; }
                    .text-sm { font-size: 9px !important; }
                    .text-xs { font-size: 8px !important; }
                    .font-semibold { font-weight: 600 !important; }
                    /* Cores de fundo */
                    .bg-gradient-to-r { background: #1e40af !important; color: white !important; }
                    .bg-blue-50 { background: #eff6ff !important; }
                    .bg-green-50 { background: #f0fdf4 !important; }
                    .bg-orange-50 { background: #fff7ed !important; }
                    .bg-purple-50 { background: #faf5ff !important; }
                    .bg-red-50 { background: #fef2f2 !important; }
                    .bg-slate-50 { background: #f8fafc !important; }
                    .bg-gray-50 { background: #f9fafb !important; }
                    /* Bordas */
                    .border { border: 0.5px solid #ccc !important; }
                    .rounded-xl { border-radius: 4px !important; }
                    .rounded-lg { border-radius: 3px !important; }
                    .shadow-sm { box-shadow: none !important; }
                    /* Grids */
                    .grid-cols-2 { grid-template-columns: 1fr 1fr !important; gap: 4px !important; }
                    /* Overflow */
                    .overflow-hidden { overflow: visible !important; }
                    /* Evitar quebra de seção no meio */
                    .border.border-gray-200.rounded-xl { page-break-inside: avoid; }
                }
            `}</style>
        </VerificarAcesso>
    );
}