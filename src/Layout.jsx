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
    Trash2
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
        <div className="min-h-screen bg-background pb-safe select-none" style={{ overscrollBehavior: 'none' }}>
            {isNavigating && <LoadingScreen />}
            {/* Header profissional */}
            <header className="bg-card/80 backdrop-blur-md border-b border-border sticky z-50 shadow-sm" style={{ top: 'env(safe-area-inset-top, 0)', paddingTop: 'env(safe-area-inset-top, 0)' }}>
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        {/* Brand */}
                        <div className="flex items-center gap-4">
                            {currentPageName !== 'AAAHome' && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                        setIsNavigating(true);
                                        navigate(-1);
                                    }}
                                    className="text-zinc-400 hover:text-white hover:bg-zinc-800"
                                >
                                    <ArrowLeft className="w-4 h-4 mr-1" />
                                    Voltar
                                </Button>
                            )}
                            <div className="flex items-center gap-3">
                                <p className="text-lg font-semibold text-foreground">Brasnile Industrial LTDA</p>
                            </div>
                        </div>
                        
                        {/* Desktop Navigation */}
                        <nav className="hidden md:flex items-center gap-1">
                            {navigation.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.name}
                                        to={item.href}
                                        onClick={handleNavClick}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                                            item.active
                                                ? 'bg-primary text-primary-foreground shadow-lg'
                                                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                                        }`}
                                    >
                                        <Icon className="w-4 h-4" />
                                        {item.name}
                                    </Link>
                                );
                            })}
                        </nav>
                        
                        {/* User menu */}
                        <div className="flex items-center gap-3">
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="flex items-center gap-2 hover:bg-zinc-800 text-white">
                                        <div className="w-8 h-8 bg-gradient-to-br from-primary/20 to-primary/40 rounded-full flex items-center justify-center">
                                            <User className="w-4 h-4 text-primary" />
                                        </div>
                                        <div className="hidden sm:block text-left">
                                            <p className="text-sm font-medium text-foreground leading-none">
                                                {user?.full_name || 'Carregando...'}
                                            </p>
                                            <p className="text-xs text-muted-foreground capitalize">{user?.role || ''}</p>
                                        </div>
                                        <ChevronDown className="w-4 h-4 text-zinc-400 hidden sm:block" />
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
                </div>
                

            </header>
            
            {/* Content */}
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