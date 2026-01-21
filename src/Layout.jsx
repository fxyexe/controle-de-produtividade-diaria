import React from 'react';
import { Link, useLocation } from 'react-router-dom';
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
    X
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import LoadingScreen from '@/components/LoadingScreen';

export default function Layout({ children, currentPageName }) {
    const location = useLocation();
    const [user, setUser] = React.useState(null);
    const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
    const [isNavigating, setIsNavigating] = React.useState(false);
    
    React.useEffect(() => {
        base44.auth.me().then(setUser).catch(() => setUser(null));
    }, []);

    React.useEffect(() => {
        setIsNavigating(true);
        const timer = setTimeout(() => setIsNavigating(false), 300);
        return () => clearTimeout(timer);
    }, [location.pathname]);
    
    const navigation = [
        { 
            name: 'Início', 
            href: createPageUrl('AAAHome'), 
            icon: LayoutDashboard,
            active: currentPageName === 'AAAHome'
        },
        { 
            name: 'Produtividade', 
            href: createPageUrl('Produtividade'), 
            icon: LayoutDashboard,
            active: currentPageName === 'Produtividade'
        },
        { 
            name: 'Arquivo Morto', 
            href: createPageUrl('ArquivoMorto'), 
            icon: Archive,
            active: currentPageName === 'ArquivoMorto'
        },
        { 
            name: 'Produção Colagem', 
            href: createPageUrl('ProducaoColagem'), 
            icon: FileText,
            active: currentPageName === 'ProducaoColagem'
        },
    ];
    
    const handleLogout = () => {
        base44.auth.logout();
    };
    
    const handleNavClick = () => {
        setMobileMenuOpen(false);
        setIsNavigating(true);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
            {isNavigating && <LoadingScreen />}
            {/* Header profissional */}
            <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50 shadow-sm">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        {/* Logo e Brand */}
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-3">
                                <img 
                                    src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/a3e113659_image.png" 
                                    alt="Brasnile Industrial LTDA" 
                                    className="h-5 object-contain"
                                />
                                <div className="hidden sm:block">
                                    <p className="text-lg font-semibold text-slate-700">Brasnile Industrial LTDA</p>
                                </div>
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
                                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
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
                                    <Button variant="ghost" className="flex items-center gap-2 hover:bg-slate-100">
                                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                                            <User className="w-4 h-4 text-white" />
                                        </div>
                                        <div className="hidden sm:block text-left">
                                            <p className="text-sm font-medium text-slate-800 leading-none">
                                                {user?.full_name || 'Carregando...'}
                                            </p>
                                            <p className="text-xs text-slate-500 capitalize">{user?.role || ''}</p>
                                        </div>
                                        <ChevronDown className="w-4 h-4 text-slate-500 hidden sm:block" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56">
                                    <div className="px-2 py-2">
                                        <p className="text-sm font-medium text-slate-800">{user?.full_name}</p>
                                        <p className="text-xs text-slate-500">{user?.email}</p>
                                    </div>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600 cursor-pointer">
                                        <LogOut className="w-4 h-4 mr-2" />
                                        Sair
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            
                            {/* Mobile menu button */}
                            <Button
                                variant="ghost"
                                size="icon"
                                className="md:hidden"
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            >
                                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                            </Button>
                        </div>
                    </div>
                </div>
                
                {/* Mobile menu */}
                {mobileMenuOpen && (
                    <div className="md:hidden border-t border-slate-200 bg-white">
                        <nav className="px-4 py-3 space-y-1">
                            {navigation.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                            key={item.name}
                                            to={item.href}
                                            onClick={handleNavClick}
                                            className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                                                item.active
                                                    ? 'bg-blue-600 text-white'
                                                    : 'text-slate-600 hover:bg-slate-100'
                                            }`}
                                        >
                                            <Icon className="w-5 h-5" />
                                            {item.name}
                                        </Link>
                                );
                            })}
                        </nav>
                    </div>
                )}
            </header>
            
            {/* Content */}
            <main className="min-h-[calc(100vh-4rem)]">
                {children}
            </main>
            
            {/* Footer profissional */}
            <footer className="bg-white border-t border-slate-200 mt-auto">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <img 
                                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/a3e113659_image.png" 
                                alt="Brasnile Industrial LTDA" 
                                className="h-8 object-contain"
                            />
                            <p className="text-sm text-slate-600">
                                © 2026 Brasnile Industrial LTDA - Todos os direitos reservados
                            </p>
                        </div>
                        <p className="text-xs text-slate-500">
                            JavaScript (JS)
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
}