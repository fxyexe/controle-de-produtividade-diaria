import React, { useState, useEffect } from 'react';
import { Upload, Loader2, GripVertical } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

export default function GifUploadInitial({ onGifUrlChange, currentGifUrl }) {
    const [isUploading, setIsUploading] = useState(false);
    const [user, setUser] = useState(null);

    useEffect(() => {
        const carregarUsuario = async () => {
            try {
                const userData = await base44.auth.me();
                setUser(userData);
            } catch (error) {
                setUser(null);
            }
        };
        carregarUsuario();
    }, []);

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Por favor, selecione uma imagem');
            return;
        }

        setIsUploading(true);
        try {
            const response = await base44.integrations.Core.UploadFile({ file });
            
            // Salvar no banco de dados
            const configs = await base44.entities.ConfigSistema.list();
            if (configs.length > 0) {
                await base44.entities.ConfigSistema.update(configs[0].id, { gifUrl: response.file_url });
            } else {
                await base44.entities.ConfigSistema.create({ gifUrl: response.file_url });
            }
            
            // Atualizar imediatamente
            if (onGifUrlChange) {
                onGifUrlChange(response.file_url);
            }
            
            // Forçar reload para garantir que todas as páginas vejam o novo GIF
            setTimeout(() => {
                window.location.reload();
            }, 500);
            
            toast.success('GIF atualizado!');
        } catch (error) {
            toast.error('Erro ao fazer upload do GIF');
            console.error(error);
        } finally {
            setIsUploading(false);
        }
    };

    if (!user || user.email !== 'pecaftw99@gmail.com') {
        return null;
    }

    return (
        <motion.div
            drag
            dragMomentum={false}
            dragElastic={0}
            className="fixed bottom-6 left-6 z-50 bg-white rounded-2xl shadow-2xl border-2 border-blue-200 print:hidden cursor-move"
            style={{ touchAction: 'none' }}
        >
            <div className="flex items-center gap-2 p-3">
                <GripVertical className="w-4 h-4 text-slate-400" />
                <label className="flex items-center gap-2 cursor-pointer">
                    {isUploading ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                            <span className="text-sm text-slate-600 font-medium">Enviando...</span>
                        </>
                    ) : (
                        <>
                            <Upload className="w-4 h-4 text-blue-600" />
                            <span className="text-sm text-slate-700 font-medium">Atualizar GIF</span>
                        </>
                    )}
                    <input
                        type="file"
                        accept="image/*,.gif"
                        onChange={handleFileUpload}
                        disabled={isUploading}
                        className="hidden"
                    />
                </label>
            </div>
        </motion.div>
    );
}