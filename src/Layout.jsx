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
    Warehouse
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
import LoadingScreen from '@/components/LoadingScreen';
import { AnimatePresence, motion } from 'framer-motion';

export default function Layout({ children, currentPageName }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [user, setUser] = React.useState(null);
    const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
    const [isNavigating, setIsNavigating] = React.useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = React.useState(false);
    const [isDeleting, setIsDeleting] = React.useState(false);
    const [colagemExpanded, setColagemExpanded] = React.useState(false);
    
    React.useEffect(() => {
        base44.auth.me().then(setUser).catch(() => setUser(null));
    }, []);

    React.useEffect(() => {
        setIsNavigating(true);
        const timer = setTimeout(() => setIsNavigating(false), 500);
        return () => clearTimeout(timer);
    }, [location.pathname]);
    
    const navigation = [
        { 
            name: 'Início', 
            href: createPageUrl('AAAHome'), 
            icon: LayoutDashboard,
            active: currentPageName === 'AAAHome'
        },
    ];

    const menuSections = [
        {
            name: 'Colagem',
            icon: Layers,
            submenu: [
                { name: 'Produtividade', href: createPageUrl('Produtividade'), icon: FileText, active: currentPageName === 'Produtividade' },
                { name: 'Colagem', href: createPageUrl('ProducaoColagem'), icon: Layers, active: currentPageName === 'ProducaoColagem' },
            ]
        },
        { name: 'Acabamento', icon: CheckSquare, href: '#' },
        { name: 'Secador', icon: Wind, href: '#' },
        { name: 'Laminadora', icon: Package, href: '#' },
        { name: 'Estoque', icon: Warehouse, href: '#' },
    ];
    
    const handleLogout = () => {
        base44.auth.logout();
    };

    const handleDeleteAccount = async () => {
        setIsDeleting(true);
        try {
            await base44.users.deleteMe();
            base44.auth.logout();
        } catch (error) {
            console.error('Erro ao deletar conta:', error);
            setIsDeleting(false);
        }
    };
    
    const handleNavClick = () => {
        setMobileMenuOpen(false);
        setIsNavigating(true);
    };

    const handleTabClick = (pageName) => {
        if (currentPageName === pageName) {
            navigate(createPageUrl(pageName), { replace: true });
            window.scrollTo(0, 0);
        }
        handleNavClick();
    };

    return (
        <div className="min-h-screen bg-background select-none flex" style={{ overscrollBehavior: 'none' }}>
            {isNavigating && <LoadingScreen />}

            {/* Sidebar Esquerda - Desktop */}
            <aside className="hidden md:flex w-64 bg-card border-r border-border flex-col fixed h-full z-40">
                {/* Logo/Brand */}
                <div className="p-4 border-b border-border">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                            <span className="text-white text-xl font-bold">B</span>
                        </div>
                        <div>
                            <p className="text-sm font-bold text-foreground">Brasnile</p>
                            <p className="text-xs text-muted-foreground">Industrial LTDA</p>
                        </div>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.name}
                                to={item.href}
                                onClick={handleNavClick}
                                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                                    item.active
                                        ? 'bg-primary text-primary-foreground shadow-md'
                                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                }`}
                            >
                                <Icon className="w-5 h-5" />
                                {item.name}
                            </Link>
                        );
                    })}

                    <div className="pt-2 mt-2 border-t border-border">
                        {menuSections.map((section) => {
                            const Icon = section.icon;
                            
                            if (section.submenu) {
                                const hasActiveSubmenu = section.submenu.some(sub => sub.active);
                                const isExpanded = colagemExpanded || hasActiveSubmenu;
                                
                                return (
                                    <div key={section.name}>
                                        <button
                                            onClick={() => setColagemExpanded(!colagemExpanded)}
                                            className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                                                hasActiveSubmenu
                                                    ? 'bg-accent text-accent-foreground'
                                                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <Icon className="w-5 h-5" />
                                                {section.name}
                                            </div>
                                            <ChevronRight className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                                        </button>
                                        
                                        {isExpanded && (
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
                                                                    ? 'bg-primary text-primary-foreground shadow-md'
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
                                <Link
                                    key={section.name}
                                    to={section.href}
                                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                >
                                    <Icon className="w-5 h-5" />
                                    {section.name}
                                </Link>
                            );
                        })}
                    </div>

                    <div className="pt-2 mt-2 border-t border-border">
                        <Link
                            to={createPageUrl('ArquivoMorto')}
                            onClick={handleNavClick}
                            className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                                currentPageName === 'ArquivoMorto'
                                    ? 'bg-primary text-primary-foreground shadow-md'
                                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                            }`}
                        >
                            <Archive className="w-5 h-5" />
                            Arquivo Morto
                        </Link>
                    </div>
                </nav>

                {/* User menu na sidebar */}
                <div className="p-4 border-t border-border">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-accent transition-colors">
                                <div className="w-10 h-10 bg-gradient-to-br from-primary/20 to-primary/40 rounded-full flex items-center justify-center">
                                    <User className="w-5 h-5 text-primary" />
                                </div>
                                <div className="flex-1 text-left">
                                    <p className="text-sm font-medium text-foreground leading-none">
                                        {user?.full_name || 'Carregando...'}
                                    </p>
                                    <p className="text-xs text-muted-foreground capitalize mt-1">{user?.role || ''}</p>
                                </div>
                                <ChevronDown className="w-4 h-4 text-muted-foreground" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <div className="px-2 py-2">
                                <p className="text-sm font-medium text-slate-800">{user?.full_name}</p>
                                <p className="text-xs text-zinc-500">{user?.email}</p>
                            </div>
                            <DropdownMenuSeparator />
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
            </aside>

            {/* Content Area */}
            <div className="flex-1 md:ml-64">
                {/* Mobile Header */}
                <header className="md:hidden bg-card/80 backdrop-blur-md border-b border-border sticky top-0 z-30 shadow-sm">
                    <div className="px-4 py-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                                    <span className="text-white text-sm font-bold">B</span>
                                </div>
                                <p className="text-base font-semibold text-foreground">Brasnile</p>
                            </div>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                        <User className="w-5 h-5" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56">
                                    <div className="px-2 py-2">
                                        <p className="text-sm font-medium text-slate-800">{user?.full_name}</p>
                                        <p className="text-xs text-zinc-500">{user?.email}</p>
                                    </div>
                                    <DropdownMenuSeparator />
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
                <main className="min-h-[calc(100vh-4rem)] pb-20 md:pb-0 select-text">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={location.pathname}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.2 }}
                        >
                            {children}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>

            {/* Mobile Bottom Tab Bar */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-md border-t border-border z-50" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0)' }}>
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

            </div>
            );
            }