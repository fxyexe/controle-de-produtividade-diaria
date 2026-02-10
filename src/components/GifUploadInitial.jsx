import React, { useState, useEffect } from 'react';
import { Upload, Loader2, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

export default function GifUploadInitial({ onGifUrlChange, currentGifUrl }) {
    const [isUploading, setIsUploading] = useState(false);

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
            
            onGifUrlChange(response.file_url);
            toast.success('GIF salvo como padrão!');
        } catch (error) {
            toast.error('Erro ao fazer upload do GIF');
            console.error(error);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="fixed bottom-6 left-6 z-40 bg-white rounded-lg shadow-lg p-4 border border-slate-200 print:hidden">
            <label className="flex items-center gap-2 cursor-pointer">
                {isUploading ? (
                    <>
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        <span className="text-sm text-slate-600">Enviando...</span>
                    </>
                ) : (
                    <>
                        <Upload className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-600">Atualizar GIF</span>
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
    );
}