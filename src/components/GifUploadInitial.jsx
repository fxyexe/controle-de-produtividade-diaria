import React, { useState } from 'react';
import { Upload, Loader2, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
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
            onGifUrlChange(response.file_url);
            toast.success('GIF salvo com sucesso!');
        } catch (error) {
            toast.error('Erro ao fazer upload do GIF');
            console.error(error);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="fixed top-4 right-4 z-40 bg-white rounded-lg shadow-lg p-4 border border-slate-200">
            <label className="flex items-center gap-2 cursor-pointer">
                {isUploading ? (
                    <>
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        <span className="text-sm text-slate-600">Enviando...</span>
                    </>
                ) : currentGifUrl?.includes('qtrypzzcjebvfcihiynt') ? (
                    <>
                        <Upload className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-600">Atualizar GIF</span>
                    </>
                ) : (
                    <>
                        <Check className="w-4 h-4 text-green-600" />
                        <span className="text-sm text-green-600">GIF salvo!</span>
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