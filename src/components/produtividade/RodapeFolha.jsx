import React from 'react';
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function RodapeFolha({ capa, retalho, observacoes, qualidade, contrato, onUpdate, readOnly = false }) {
    return (
        <div className="bg-white border border-slate-200 rounded-lg p-4 mt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                    <label className="text-sm font-medium text-slate-700">Qualidade:</label>
                    <Input
                        value={qualidade || ''}
                        onChange={(e) => onUpdate('qualidade', e.target.value)}
                        className="mt-1"
                        readOnly={readOnly}
                        placeholder="Ex: Premium, Standard..."
                    />
                </div>
                <div>
                    <label className="text-sm font-medium text-slate-700">Contrato:</label>
                    <Input
                        value={contrato || ''}
                        onChange={(e) => onUpdate('contrato', e.target.value)}
                        className="mt-1"
                        readOnly={readOnly}
                        placeholder="Nº do contrato"
                    />
                </div>
                <div>
                    <label className="text-sm font-medium text-slate-700">Capa:</label>
                    <Input
                        value={capa || ''}
                        onChange={(e) => onUpdate('capa', e.target.value)}
                        className="mt-1"
                        readOnly={readOnly}
                    />
                </div>
                <div>
                    <label className="text-sm font-medium text-slate-700">Retalho:</label>
                    <Input
                        value={retalho || ''}
                        onChange={(e) => onUpdate('retalho', e.target.value)}
                        className="mt-1"
                        readOnly={readOnly}
                    />
                </div>
            </div>
            <div>
                <label className="text-sm font-medium text-slate-700">OBS:</label>
                <Textarea
                    value={observacoes || ''}
                    onChange={(e) => onUpdate('observacoes', e.target.value)}
                    className="mt-1"
                    rows={2}
                    readOnly={readOnly}
                />
            </div>
        </div>
    );
}