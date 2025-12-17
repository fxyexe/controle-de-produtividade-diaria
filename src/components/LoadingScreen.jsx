import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingScreen() {
    return (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center">
            <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                </div>
                <p className="text-lg font-semibold text-slate-800">Carregando...</p>
                <p className="text-sm text-slate-500 mt-1">Aguarde um momento</p>
            </div>
        </div>
    );
}