import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingScreen() {
    return (
        <div className="fixed inset-0 bg-black z-[9999] flex items-center justify-center transition-opacity duration-500">
            <div className="text-center">
                <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                </div>
                <p className="text-lg font-semibold text-white">Carregando...</p>
                <p className="text-sm text-zinc-400 mt-1">Aguarde um momento</p>
            </div>
        </div>
    );
}