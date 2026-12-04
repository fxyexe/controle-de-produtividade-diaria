import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { 
          LayoutDashboard, 
          Archive, 
          FileText, 
          LogOut, 
          User,
          ChevronDown,
          Menu,
          X,
          ArrowLeft,
          Trash2,
          ChevronRight,
          Layers,
          CheckSquare,
          Wind,
          Package,
          Warehouse,
          Beaker,
          FlaskConical,
          Award,
          Lock,
          MessageCircle,
          Tablet,
          Users,
          ScrollText
      } from 'lucide-react';
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { AnimatePresence, motion } from 'framer-motion';
import ChatAtendimento from '@/components/ChatAtendimento';
import BotaoPublicar from '@/components/BotaoPublicar';
import AtualizacaoOverlay from '@/components/AtualizacaoOverlay';
import NotificacaoFlutuante from '@/components/NotificacaoFlutuante';
import PainelNotificacoes from '@/components/PainelNotificacoes';
import IndicadorOnline from '@/components/IndicadorOnline';
import ModalPreencherNome from '@/components/ModalPreencherNome';
import { secadorPorUsuario } from '@/components/secador/secadorUsuario';


export default function Layout({ children, currentPageName }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [user, setUser] = React.useState(null);
    const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = React.useState(false);
    const [isDeleting, setIsDeleting] = React.useState(false);
    const [colagemExpanded, setColagemExpanded] = React.useState(false);
    const [acabamentoExpanded, setAcabamentoExpanded] = React.useState(false);
    const [pcpExpanded, setPcpExpanded] = React.useState(false);
    const [laminadoraExpanded, setLaminadoraExpanded] = React.useState(false);
    const [secadorExpanded, setSecadorExpanded] = React.useState(false);
    const [rhExpanded, setRhExpanded] = React.useState(false);
    const [laboratorioExpanded, setLaboratorioExpanded] = React.useState(false);
    const [permissao, setPermissao] = React.useState(null);
    const [mostrarChat, setMostrarChat] = React.useState(false);
    const [modoTablet, setModoTablet] = React.useState(() => localStorage.getItem('modoTablet') === 'true');
    const [sidebarColapsada, setSidebarColapsada] = React.useState(() => localStorage.getItem('sidebarColapsada') === 'true');

    // Usuário de secador (INDUMEC, OMECO 01/02, FEZER): fica preso na tela de
    // produção do secador, sem acesso ao restante do sistema.
    const secadorDoUsuario = secadorPorUsuario(user?.secador_vinculado) || secadorPorUsuario(user?.usuario) || '';

    const toggleSidebar = () => {
        const nova = !sidebarColapsada;
        setSidebarColapsada(nova);
        localStorage.setItem('sidebarColapsada', String(nova));
    };

    const toggleModoTablet = () => {
        const novo = !modoTablet;
        setModoTablet(novo);
        localStorage.setItem('modoTablet', String(novo));
    };
    
    React.useEffect(() => {
        document.title = "PCP - Brasnile Industrial LTDA";
    }, []);

    // Em tela cheia (Dashboard de Fábrica): sidebar some completamente
    const [telaCheia, setTelaCheia] = React.useState(!!document.fullscreenElement);
    React.useEffect(() => {
        const h = () => setTelaCheia(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', h);
        return () => document.removeEventListener('fullscreenchange', h);
    }, []);

    React.useEffect(() => {
        // Verificar se está logado
        const usuarioLogado = localStorage.getItem('usuarioLogado');
        const paginasPublicas = ['TelaInicial', 'PoliticaDePrivacidade'];
        if (!usuarioLogado && !paginasPublicas.includes(currentPageName)) {
            navigate(createPageUrl('TelaInicial'));
        }
    }, [currentPageName, navigate]);
    
    React.useEffect(() => {
        const carregarUsuario = async () => {
            const usuarioLogado = localStorage.getItem('usuarioLogado');
            if (usuarioLogado) {
                const userData = JSON.parse(usuarioLogado);

                // Define o usuário imediatamente com os dados do localStorage
                setUser(userData);

                // Recarregar dados atualizados do banco em background.
                // Usa função backend (service role) pois LoginUsuario tem RLS
                // admin-only — base44.entities.LoginUsuario.list() falha para
                // não-admins, deixando setores_permitidos desatualizados no
                // localStorage (causa de bloqueio de acesso a setores).
                try {
                    const response = await base44.functions.invoke('buscarMeuLogin', { id: userData.id });
                    const usuarioAtualizado = response.data;

                    if (usuarioAtualizado && usuarioAtualizado.id) {
                        const dadosAtualizados = {
                            id: usuarioAtualizado.id,
                            usuario: usuarioAtualizado.usuario,
                            nome_completo: usuarioAtualizado.nome_completo,
                            tipo: usuarioAtualizado.tipo,
                            setores_permitidos: usuarioAtualizado.setores_permitidos || [],
                            secador_vinculado: usuarioAtualizado.secador_vinculado || '',
                            sessao_token: usuarioAtualizado.sessao_token || userData.sessao_token || '',
                            sessao_iniciada_em: userData.sessao_iniciada_em || ''
                        };
                        localStorage.setItem('usuarioLogado', JSON.stringify(dadosAtualizados));
                        setUser(dadosAtualizados);
                    }
                } catch (error) {
                    console.error('Erro ao recarregar dados do usuário:', error);
                }
            }
        };
        carregarUsuario();
    }, []);

    // Secador: sempre na tela de produção do secador
    React.useEffect(() => {
        if (secadorDoUsuario && currentPageName !== 'Secador') {
            navigate(createPageUrl('Secador'), { replace: true });
        }
    }, [secadorDoUsuario, currentPageName, navigate]);



    
    const navigation = [
                  { 
                      name: 'Início', 
                      href: createPageUrl('Produtividade'), 
                      icon: LayoutDashboard,
                      active: currentPageName === 'Produtividade'
                  },
              ];

    const isAdmin = user?.tipo === 'admin';
    const isEncarregadoProducao = user?.tipo === 'encarregado_producao';
    const isEncarregadoQualidade = user?.tipo === 'encarregado_qualidade';
    const isEncarregado = isEncarregadoProducao || isEncarregadoQualidade;

    const podeAcessarSetor = (setor) => {
        if (!user) return false;
        if (isAdmin) return true;
        // RH é acessível por admin e encarregados
        if (setor === 'rh') return isAdmin || isEncarregadoProducao || isEncarregadoQualidade;
        // Laboratório é acessível por admin e encarregados
        if (setor === 'pcp') return true; // PCP acessível a todos logados
        // Todos os outros tipos (encarregados e apontadores) usam setores_permitidos
        return user.setores_permitidos?.includes(setor) || false;
    };

    const menuSections = [
        {
            name: 'Colagem',
            icon: Layers,
            setor: 'colagem',
            submenu: [
                { name: 'Controle de Produção', href: createPageUrl('AAAHome'), icon: FileText, active: currentPageName === 'AAAHome' },
                { name: 'Controle de Cola', href: createPageUrl('ProducaoColagem'), icon: Beaker, active: currentPageName === 'ProducaoColagem' },
                { name: 'Arquivo Morto', href: createPageUrl('ArquivoMorto'), icon: Archive, active: currentPageName === 'ArquivoMorto' },
                ...(isEncarregadoProducao || isAdmin ? [{ name: 'Comissão', href: createPageUrl('Comissao'), icon: Award, active: currentPageName === 'Comissao' }] : []),
            ]
        },
        {
            name: 'Acabamento',
            icon: CheckSquare,
            setor: 'acabamento',
            submenu: [
                { name: 'Finalização', href: createPageUrl('Acabamento'), icon: FileText, active: currentPageName === 'Acabamento' },
                { name: 'Saída de Estoque', href: createPageUrl('SaidaEstoque'), icon: Package, active: currentPageName === 'SaidaEstoque' },
                { name: 'Estoque Atual', href: createPageUrl('EstoqueCompensado'), icon: Warehouse, active: currentPageName === 'EstoqueCompensado' },
                { name: 'Qualidade', href: createPageUrl('QualidadeAcabamento'), icon: Award, active: currentPageName === 'QualidadeAcabamento' },
            ]
        },
        {
            name: 'Secador',
            icon: Wind,
            setor: 'secador',
            submenu: [
                { name: 'Produção', href: createPageUrl('Secador'), icon: FileText, active: currentPageName === 'Secador' },
                { name: 'Qualidade', href: createPageUrl('QualidadeSecador'), icon: Award, active: currentPageName === 'QualidadeSecador' },
            ]
        },
        {
            name: 'PCP',
            icon: LayoutDashboard,
            setor: 'pcp',
            submenu: [
                { name: 'Central de Produção', href: createPageUrl('PCP'), icon: LayoutDashboard, active: currentPageName === 'PCP' },
            ]
        },
        {
            name: 'Laminadora',
            icon: Package,
            setor: 'laminadora',
            submenu: [
                { name: 'Qualidade', href: createPageUrl('QualidadeLaminacao'), icon: Award, active: currentPageName === 'QualidadeLaminacao' },
            ]
        },
        {
            name: 'Laboratório',
            icon: FlaskConical,
            setor: 'laboratorio',
            submenu: [
                { name: 'IT — Documentos', href: createPageUrl('Laboratorio'), icon: FileText, active: currentPageName === 'Laboratorio' },
            ]
        },
        {
            name: 'RH',
            icon: Users,
            setor: 'rh',
            submenu: [
                { name: 'Dashboard', href: createPageUrl('RH'), icon: LayoutDashboard, active: currentPageName === 'RH' },
                { name: 'Quadro Operacional', href: createPageUrl('QuadroOperacional'), icon: Layers, active: currentPageName === 'QuadroOperacional' },
                { name: 'Cadastro', href: createPageUrl('CadastroFuncionario'), icon: User, active: currentPageName === 'CadastroFuncionario' },
            ]
        },
        { name: 'Estoque', icon: Warehouse, setor: 'estoque', href: '#' },
    ];
    
    const atualizarUsuarioLocal = () => {
        const usuarioLogado = localStorage.getItem('usuarioLogado');
        if (usuarioLogado) {
            setUser(JSON.parse(usuarioLogado));
        }
    };

    const handleLogout = async () => {
        // Limpa o perfil interno e invalida a sessão real na plataforma —
        // sem o logout do SDK o token de sessão continuaria válido.
        localStorage.removeItem('usuarioLogado');
        try {
            await base44.auth.logout();
        } catch (error) {
            console.error('Erro ao encerrar sessão:', error);
            navigate(createPageUrl('TelaInicial'));
        }
    };

    const handleDeleteAccount = async () => {
        setIsDeleting(true);
        try {
            const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
            if (usuarioLogado.id) {
                await base44.entities.LoginUsuario.delete(usuarioLogado.id);
                localStorage.removeItem('usuarioLogado');
                navigate(createPageUrl('TelaInicial'));
            }
        } catch (error) {
            console.error('Erro ao deletar conta:', error);
            setIsDeleting(false);
        }
    };
    
    const handleNavClick = () => {
        setMobileMenuOpen(false);
    };

    const handleTabClick = (pageName) => {
        if (currentPageName === pageName) {
            navigate(createPageUrl(pageName), { replace: true });
            window.scrollTo(0, 0);
        }
        handleNavClick();
    };

    // Usuário de secador: tela de produção apenas, sem menu do sistema
    if (secadorDoUsuario) {
        return (
            <div className="min-h-screen bg-background flex flex-col">
                <div className="bg-card border-b border-border px-4 py-2 flex items-center justify-between gap-3">
                    <img
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png"
                        alt="Brasnile Industrial LTDA"
                        className="h-9 w-auto object-contain"
                    />
                    <div className="flex items-center gap-3">
                        <div className="text-right">
                            <p className="text-xs font-semibold text-foreground leading-none">{user?.nome_completo}</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Secador {secadorDoUsuario}</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={handleLogout}>
                            <LogOut className="w-4 h-4 mr-1" />
                            Sair
                        </Button>
                    </div>
                </div>
                <main className="flex-1 select-text">{children}</main>

                <ModalPreencherNome onNomeAtualizado={atualizarUsuarioLocal} />
                <AtualizacaoOverlay />
                <NotificacaoFlutuante />
            </div>
        );
    }

    // Tela cheia: renderiza só o conteúdo, sem sidebar e sem a borda esquerda
    if (telaCheia) {
        return <div className="min-h-screen bg-background">{children}</div>;
    }

    return (
        <div className="min-h-screen bg-background select-none flex" style={{ overscrollBehavior: 'none', touchAction: 'pan-x pan-y' }}>

            {/* Sidebar Esquerda - Desktop */}
            <aside className={`${modoTablet ? 'flex' : 'hidden md:flex'} ${sidebarColapsada ? 'w-14' : 'w-64'} bg-card border-r border-border flex-col fixed z-[60] transition-all duration-200`} style={{ top: 0, bottom: 0, height: '100dvh' }}>
                {/* Logo/Brand + Toggle */}
                <div className="border-b border-border flex items-center justify-between px-3 py-3">
                    {!sidebarColapsada && (
                        <img 
                            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png" 
                            alt="Brasnile Industrial LTDA" 
                            className="h-12 w-auto object-contain flex-1"
                        />
                    )}
                    <button
                        onClick={toggleSidebar}
                        style={{ minHeight: 'unset', minWidth: 'unset' }}
                        className={`p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors ${sidebarColapsada ? 'w-full flex justify-center' : ''}`}
                        title={sidebarColapsada ? 'Expandir menu' : 'Recolher menu'}
                    >
                        {sidebarColapsada ? <ChevronRight className="w-4 h-4" /> : <X className="w-4 h-4" />}
                    </button>
                </div>

                {/* Indicador de usuários online */}
                <div className="px-2 pt-2">
                    <IndicadorOnline collapsed={sidebarColapsada} />
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.name}
                                to={item.href}
                                onClick={handleNavClick}
                                title={sidebarColapsada ? item.name : ''}
                                className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${sidebarColapsada ? 'justify-center' : ''} ${
                                    item.active
                                        ? 'bg-slate-900 text-white shadow-md'
                                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                }`}
                            >
                                <Icon className="w-5 h-5 shrink-0" />
                                {!sidebarColapsada && item.name}
                            </Link>
                        );
                    })}

                    <div className="pt-2 mt-2 border-t border-border">
                        {menuSections.map((section) => {
                            const Icon = section.icon;
                            const temAcesso = podeAcessarSetor(section.setor);

                            if (sidebarColapsada) {
                                return (
                                    <div key={section.name} title={section.name}
                                        className="flex items-center justify-center px-2 py-3 rounded-lg text-muted-foreground opacity-60">
                                        <Icon className="w-5 h-5" />
                                    </div>
                                );
                            }

                            if (section.submenu) {
                                const hasActiveSubmenu = section.submenu.some(sub => sub.active);
                                const isColagem = section.name === 'Colagem';
                                const isLaminadora = section.name === 'Laminadora';
                                const isSecador = section.name === 'Secador';
                                const isRH = section.name === 'RH';
                                const isLaboratorio = section.name === 'Laboratório';
                                const isPCP = section.name === 'PCP';
                                const expandedState = isColagem ? colagemExpanded : isLaminadora ? laminadoraExpanded : isSecador ? secadorExpanded : isRH ? rhExpanded : isLaboratorio ? laboratorioExpanded : isPCP ? pcpExpanded : acabamentoExpanded;
                                const setExpanded = isColagem ? setColagemExpanded : isLaminadora ? setLaminadoraExpanded : isSecador ? setSecadorExpanded : isRH ? setRhExpanded : isLaboratorio ? setLaboratorioExpanded : isPCP ? setPcpExpanded : setAcabamentoExpanded;
                                const isExpanded = expandedState || hasActiveSubmenu;

                                return (
                                    <div key={section.name}>
                                        <button
                                            onClick={() => temAcesso && setExpanded(!expandedState)}
                                            disabled={!temAcesso}
                                            className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                                                !temAcesso ? 'opacity-50 cursor-not-allowed' :
                                                hasActiveSubmenu
                                                    ? 'bg-slate-900 text-white'
                                                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <Icon className="w-5 h-5" />
                                                {section.name}
                                                {!temAcesso && <Lock className="w-3 h-3" />}
                                            </div>
                                            {temAcesso && <ChevronRight className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />}
                                        </button>

                                        {isExpanded && temAcesso && (
                                            <div className="ml-4 mt-1 space-y-1">
                                                {section.submenu.map((sub) => {
                                                    const SubIcon = sub.icon;
                                                    return (
                                                        <Link
                                                            key={sub.name}
                                                            to={sub.href}
                                                            onClick={handleNavClick}
                                                            className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm transition-all duration-200 ${
                                                                sub.active
                                                                    ? 'bg-slate-900 text-white shadow-md'
                                                                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                                            }`}
                                                        >
                                                            <SubIcon className="w-4 h-4" />
                                                            {sub.name}
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                );
                            }

                            return (
                                <button
                                    key={section.name}
                                    disabled={!temAcesso}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                                        !temAcesso ? 'opacity-50 cursor-not-allowed text-muted-foreground' :
                                        'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                    }`}
                                >
                                    <Icon className="w-5 h-5" />
                                    {section.name}
                                    {!temAcesso && <Lock className="w-3 h-3 ml-auto" />}
                                </button>
                            );
                        })}
                    </div>

                {isAdmin && (
                  <div className="pt-2 mt-2 border-t border-border">
                    <Link
                      to={createPageUrl('GerenciarUsuarios')}
                      onClick={handleNavClick}
                      title={sidebarColapsada ? 'Gerenciar Usuários' : ''}
                      className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${sidebarColapsada ? 'justify-center' : ''} ${
                        currentPageName === 'GerenciarUsuarios'
                          ? 'bg-slate-900 text-white shadow-md'
                          : 'text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200'
                      }`}
                    >
                      <User className="w-5 h-5 shrink-0" />
                      {!sidebarColapsada && 'Gerenciar Usuários'}
                    </Link>

                    <Link
                      to="/Logs"
                      onClick={handleNavClick}
                      title={sidebarColapsada ? 'Logs' : ''}
                      className={`mt-1 flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${sidebarColapsada ? 'justify-center' : ''} ${
                        currentPageName === 'Logs'
                          ? 'bg-slate-900 text-white shadow-md'
                          : 'text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200'
                      }`}
                    >
                      <ScrollText className="w-5 h-5 shrink-0" />
                      {!sidebarColapsada && 'Logs'}
                    </Link>
                  </div>
                )}

                </nav>

                {/* Botão Atendimentos + Modo Tablet */}
                <div className={`${sidebarColapsada ? 'p-2' : 'p-4'} space-y-2`}>
                    {user?.tipo === 'admin' && (
                        <BotaoPublicar collapsed={sidebarColapsada} />
                    )}
                    {user?.tipo === 'admin' && (
                        <PainelNotificacoes collapsed={sidebarColapsada} />
                    )}
                    {!sidebarColapsada && (
                        <button
                            onClick={toggleModoTablet}
                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-medium text-sm transition-colors border-2 ${
                                modoTablet
                                    ? 'bg-orange-500 hover:bg-orange-600 text-white border-orange-500'
                                    : 'bg-transparent hover:bg-orange-50 text-orange-600 border-orange-400'
                            }`}
                        >
                            <Tablet className="w-4 h-4" />
                            {modoTablet ? '📱 Modo Tablet ATIVO' : 'Modo Tablet'}
                        </button>
                    )}
                </div>

                {/* User menu na sidebar */}
                <div className={`${sidebarColapsada ? 'p-2' : 'p-4'} border-t border-border`}>
                    {sidebarColapsada ? (
                        <div className="flex justify-center">
                            <div className="w-8 h-8 bg-gradient-to-br from-primary/20 to-primary/40 rounded-full flex items-center justify-center">
                                <User className="w-4 h-4 text-primary" />
                            </div>
                        </div>
                    ) : (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button style={{ minHeight: 'unset', minWidth: 'unset', display: 'flex' }} className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-accent transition-colors">
                                    <div className="w-10 h-10 bg-gradient-to-br from-primary/20 to-primary/40 rounded-full flex items-center justify-center">
                                        <User className="w-5 h-5 text-primary" />
                                    </div>
                                    <div className="flex-1 text-left">
                                        <p className="text-sm font-medium text-foreground leading-none">
                                            {user?.nome_completo || 'Carregando...'}
                                        </p>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {user?.tipo === 'admin' ? 'IT Developer' : user?.tipo === 'encarregado_producao' ? 'Enc. Produção' : user?.tipo === 'encarregado_qualidade' ? 'Enc. Qualidade' : 'Apontador'}
                                        </p>
                                    </div>
                                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-56 z-[9999]">
                                <div className="px-2 py-2">
                                    <p className="text-sm font-medium text-slate-800">{user?.nome_completo}</p>
                                    <p className="text-xs text-zinc-500">@{user?.usuario}</p>
                                </div>
                                <DropdownMenuSeparator />
                                {user?.tipo === 'admin' && (
                                    <>
                                        <DropdownMenuItem onClick={() => navigate(createPageUrl('GerenciarUsuarios'))} className="cursor-pointer">
                                            <User className="w-4 h-4 mr-2" />
                                            Gerenciar Usuários
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                    </>
                                )}
                                <DropdownMenuItem onClick={() => setShowDeleteDialog(true)} className="text-red-600 focus:text-red-600 cursor-pointer">
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Excluir Conta
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600 cursor-pointer">
                                    <LogOut className="w-4 h-4 mr-2" />
                                    Sair
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>


            </aside>

            {/* Content Area */}
            <div className={`flex-1 transition-all duration-200 overflow-x-hidden ${modoTablet ? (sidebarColapsada ? 'ml-14' : 'ml-64') : (sidebarColapsada ? 'md:ml-14' : 'md:ml-64')}`}>
                {/* Mobile Header */}
                <header className={`${modoTablet ? 'hidden' : 'md:hidden'} bg-card/80 backdrop-blur-md border-b border-border sticky top-0 z-30 shadow-sm`}>
                    <div className="px-4 py-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <img 
                                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png" 
                                    alt="Brasnile" 
                                    className="h-10 w-auto object-contain"
                                />
                                <button
                                    onClick={toggleModoTablet}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-orange-100 text-orange-700 border border-orange-300 hover:bg-orange-200 transition-colors"
                                >
                                    <Tablet className="w-3.5 h-3.5" />
                                    Modo Tablet
                                </button>
                            </div>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                        <User className="w-5 h-5" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56">
                                    <div className="px-2 py-2">
                                        <p className="text-sm font-medium text-slate-800">{user?.nome_completo}</p>
                                        <p className="text-xs text-zinc-500">@{user?.usuario}</p>
                                    </div>
                                    <DropdownMenuSeparator />
                                    {user?.tipo === 'admin' && (
                                        <>
                                            <DropdownMenuItem onClick={() => navigate(createPageUrl('GerenciarUsuarios'))} className="cursor-pointer">
                                                <User className="w-4 h-4 mr-2" />
                                                Gerenciar Usuários
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                        </>
                                    )}
                                    <DropdownMenuItem onClick={() => setShowDeleteDialog(true)} className="text-red-600 focus:text-red-600 cursor-pointer">
                                        <Trash2 className="w-4 h-4 mr-2" />
                                        Excluir Conta
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600 cursor-pointer">
                                        <LogOut className="w-4 h-4 mr-2" />
                                        Sair
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className={`min-h-[calc(100vh-4rem)] ${modoTablet ? 'pb-0' : 'pb-20 md:pb-0'} select-text`}>
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={location.pathname}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.2 }}
                            style={{ width: '100%' }}
                        >
                            {children}
                        </motion.div>
                            </AnimatePresence>
                        </main>
                        </div>


                        {/* Mobile Bottom Tab Bar */}
            <nav className={`${modoTablet ? 'hidden' : 'md:hidden'} fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-md border-t border-border z-50`} style={{ paddingBottom: 'env(safe-area-inset-bottom, 0)' }}>
                <div className="flex items-center justify-around h-16">
                    <button
                        onClick={() => handleTabClick('AAAHome')}
                        className={`flex flex-col items-center justify-center gap-1 px-4 py-2 min-h-[44px] min-w-[44px] ${
                            currentPageName === 'AAAHome' ? 'text-primary' : 'text-muted-foreground'
                        }`}
                    >
                        <LayoutDashboard className="w-6 h-6" />
                        <span className="text-xs">Início</span>
                    </button>
                    <button
                        onClick={() => handleTabClick('Colagem')}
                        className={`flex flex-col items-center justify-center gap-1 px-4 py-2 min-h-[44px] min-w-[44px] ${
                            currentPageName === 'Produtividade' || currentPageName === 'Colagem' || currentPageName === 'ProducaoColagem' ? 'text-primary' : 'text-muted-foreground'
                        }`}
                    >
                        <FileText className="w-6 h-6" />
                        <span className="text-xs">Produção</span>
                    </button>
                    <button
                        onClick={() => handleTabClick('ArquivoMorto')}
                        className={`flex flex-col items-center justify-center gap-1 px-4 py-2 min-h-[44px] min-w-[44px] ${
                            currentPageName === 'ArquivoMorto' ? 'text-primary' : 'text-muted-foreground'
                        }`}
                    >
                        <Archive className="w-6 h-6" />
                        <span className="text-xs">Arquivo</span>
                    </button>
                </div>
            </nav>

            {/* Delete Account Dialog */}
            <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Excluir Conta</DialogTitle>
                        <DialogDescription>
                            Tem certeza que deseja excluir sua conta? Esta ação é permanente e não pode ser desfeita.
                            Todos os seus dados serão removidos.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowDeleteDialog(false)} disabled={isDeleting}>
                            Cancelar
                        </Button>
                        <Button 
                            variant="destructive" 
                            onClick={handleDeleteAccount}
                            disabled={isDeleting}
                        >
                            {isDeleting ? 'Excluindo...' : 'Excluir Conta'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Chat de Atendimento */}
            <ChatAtendimento aberto={mostrarChat} setAberto={setMostrarChat} />

            {/* Pedido de preenchimento de nome (aparece para todos enquanto ativo) */}
            <ModalPreencherNome onNomeAtualizado={atualizarUsuarioLocal} />

            {/* Overlay de atualização para todos os usuários */}
            <AtualizacaoOverlay />

            {/* Notificações flutuantes em tempo real para todos */}
            <NotificacaoFlutuante />

            </div>
            );
            }