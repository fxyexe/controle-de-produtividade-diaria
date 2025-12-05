import React from 'react';
import { Input } from "@/components/ui/input";

const HORAS = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const EQUIPES = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0'));

export default function TabelaProdutividade({ producao, onUpdateProducao, readOnly = false }) {
    const handleChange = (horaIdx, equipeKey, value) => {
        if (readOnly) return;
        const newProducao = [...producao];
        const numValue = value === '' ? null : Number(value);
        newProducao[horaIdx] = {
            ...newProducao[horaIdx],
            [equipeKey]: numValue
        };
        
        // Calcular total da linha
        let total = 0;
        EQUIPES.forEach(eq => {
            const key = `equipe${eq}`;
            const val = key === equipeKey ? numValue : newProducao[horaIdx][key];
            if (val && !isNaN(val)) total += val;
        });
        newProducao[horaIdx].total = total;
        
        onUpdateProducao(newProducao);
    };

    const calcularTotalEquipe = (equipeKey) => {
        return producao.reduce((acc, row) => {
            const val = row[equipeKey];
            return acc + (val && !isNaN(val) ? val : 0);
        }, 0);
    };

    const calcularTotalGeral = () => {
        return producao.reduce((acc, row) => acc + (row.total || 0), 0);
    };

    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
                <thead>
                    <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-2 py-2 text-left font-semibold text-slate-700 min-w-[60px]">
                            HORA
                        </th>
                        {EQUIPES.map(eq => (
                            <th key={eq} className="border border-slate-300 px-1 py-2 text-center font-semibold text-slate-700 min-w-[50px]">
                                <div className="text-xs text-slate-500">Equipe</div>
                                <div>{eq}</div>
                            </th>
                        ))}
                        <th className="border border-slate-300 px-2 py-2 text-center font-semibold text-slate-700 bg-slate-200 min-w-[60px]">
                            Total
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {HORAS.map((hora, horaIdx) => (
                        <tr key={hora} className="hover:bg-slate-50 transition-colors">
                            <td className="border border-slate-300 px-2 py-1 font-medium text-slate-700 bg-slate-50">
                                {hora}
                            </td>
                            {EQUIPES.map(eq => {
                                const equipeKey = `equipe${eq}`;
                                const value = producao[horaIdx]?.[equipeKey];
                                return (
                                    <td key={eq} className="border border-slate-300 p-0">
                                        <Input
                                            type="number"
                                            value={value ?? ''}
                                            onChange={(e) => handleChange(horaIdx, equipeKey, e.target.value)}
                                            className="w-full h-9 text-center border-0 rounded-none focus:ring-2 focus:ring-blue-500 focus:z-10"
                                            readOnly={readOnly}
                                            min="0"
                                        />
                                    </td>
                                );
                            })}
                            <td className="border border-slate-300 px-2 py-1 text-center font-semibold bg-slate-100 text-slate-800">
                                {producao[horaIdx]?.total || 0}
                            </td>
                        </tr>
                    ))}
                    <tr className="bg-slate-200 font-bold">
                        <td className="border border-slate-300 px-2 py-2 text-slate-800">
                            TOTAL:
                        </td>
                        {EQUIPES.map(eq => (
                            <td key={eq} className="border border-slate-300 px-1 py-2 text-center text-slate-800">
                                {calcularTotalEquipe(`equipe${eq}`)}
                            </td>
                        ))}
                        <td className="border border-slate-300 px-2 py-2 text-center bg-blue-600 text-white">
                            {calcularTotalGeral()}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}