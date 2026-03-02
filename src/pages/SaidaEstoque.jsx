import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { CheckCircle2, XCircle, Loader2, ArrowLeft } from 'lucide-react';

export default function SaidaEstoque() {
    const navigate = useNavigate();
    const [buffer, setBuffer] = useState('');
    const [status, setStatus] = useState(null); // null | 'ok' | 'erro' | 'carregando'
    const [ultimoMaterial, setUltimoMaterial] = useState(null);
    const [mensagem, setMensagem] = useState('');
    const timerRef = useRef(null);
    const inputRef = useRef(null);

    // Manter foco no input invisível sempre
    useEffect(() => {
        const focar = () => inputRef.current?.focus();
        focar();
        document.addEventListener('click', focar);
        return () => document.removeEventListener('click', focar);
    }, []);

    const processarCodigo = async (codigo) => {
        if (!codigo.trim()) return;
        setStatus('carregando');
        setMensagem('');
        setUltimoMaterial(null);

        try {
            const lista = await base44.entities.MaterialEstoque.list();
            const material = lista.find(m => m.codigo_barras === codigo.trim());

            if (!material) {
                setStatus('erro');
                setMensagem(`Código "${codigo}" não encontrado no estoque.`);
            } else {
                // Registrar saída antes de deletar
                await base44.entities.SaidaEstoque.create({
                    material: material.material,
                    chapas: material.chapas,
                    m3_pacote: material.m3_pacote,
                    peso_kg: material.peso_kg,
                    po: material.po,
                    lote: material.lote,
                    qualidade: material.qualidade,
                    turno: material.turno,
                    codigo_barras: material.codigo_barras,
                });
                await base44.entities.MaterialEstoque.delete(material.id);
                setUltimoMaterial(material);
                setStatus('ok');
                setMensagem('');
            }
        } catch (e) {
            setStatus('erro');
            setMensagem('Erro: ' + e.message);
        }

        // Limpar após 4 segundos
        timerRef.current = setTimeout(() => {
            setStatus(null);
            setUltimoMaterial(null);
            setMensagem('');
            inputRef.current?.focus();
        }, 4000);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            clearTimeout(timerRef.current);
            processarCodigo(buffer);
            setBuffer('');
        } else if (e.key.length === 1) {
            setBuffer(prev => prev + e.key);
        }
    };

    return (
        <div
            className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white select-none cursor-none"
            onClick={() => inputRef.current?.focus()}
        >
            {/* Input invisível que captura o scanner */}
            <input
                ref={inputRef}
                className="opacity-0 absolute w-0 h-0"
                onKeyDown={handleKeyDown}
                onChange={() => {}}
                value=""
                autoFocus
            />

            {/* Botão voltar */}
            <button
                onClick={() => navigate(createPageUrl('Acabamento'))}
                className="absolute top-4 left-4 flex items-center gap-2 text-gray-400 hover:text-white text-sm cursor-pointer"
            >
                <ArrowLeft className="w-4 h-4" /> Voltar
            </button>

            {/* Conteúdo principal */}
            {status === null && (
                <div className="flex flex-col items-center gap-8 text-center px-6">
                    <div className="text-8xl">📦</div>
                    <h1 className="text-4xl font-bold tracking-wide">SAÍDA DE ESTOQUE</h1>
                    <p className="text-2xl text-gray-400">Aponte o leitor e escaneie o código de barras</p>
                    <div className="mt-4 px-6 py-3 border-2 border-dashed border-gray-600 rounded-xl text-gray-500 text-lg animate-pulse">
                        Aguardando leitura...
                    </div>
                </div>
            )}

            {status === 'carregando' && (
                <div className="flex flex-col items-center gap-6 text-center">
                    <Loader2 className="w-24 h-24 animate-spin text-blue-400" />
                    <p className="text-2xl text-blue-300">Processando...</p>
                </div>
            )}

            {status === 'ok' && ultimoMaterial && (
                <div className="flex flex-col items-center gap-6 text-center px-6">
                    <CheckCircle2 className="w-32 h-32 text-green-400" />
                    <h2 className="text-4xl font-bold text-green-400">SAÍDA CONFIRMADA</h2>
                    <div className="bg-gray-800 rounded-2xl p-6 text-left space-y-2 w-full max-w-md">
                        <p className="text-xl font-bold text-white">{ultimoMaterial.material}</p>
                        <p className="text-gray-300">Chapas: <span className="text-white font-bold">{ultimoMaterial.chapas}</span></p>
                        {ultimoMaterial.po && <p className="text-gray-300">P.O.: <span className="text-white font-bold">{ultimoMaterial.po}</span></p>}
                        {ultimoMaterial.lote && <p className="text-gray-300">Lote: <span className="text-white font-bold">{ultimoMaterial.lote}</span></p>}
                        {ultimoMaterial.qualidade && <p className="text-gray-300">Qualidade: <span className="text-white font-bold">{ultimoMaterial.qualidade}</span></p>}
                    </div>
                    <p className="text-gray-500 text-sm">Limpando em 4 segundos...</p>
                </div>
            )}

            {status === 'erro' && (
                <div className="flex flex-col items-center gap-6 text-center px-6">
                    <XCircle className="w-32 h-32 text-red-400" />
                    <h2 className="text-4xl font-bold text-red-400">NÃO ENCONTRADO</h2>
                    <p className="text-xl text-gray-300">{mensagem}</p>
                    <p className="text-gray-500 text-sm">Limpando em 4 segundos...</p>
                </div>
            )}
        </div>
    );
}