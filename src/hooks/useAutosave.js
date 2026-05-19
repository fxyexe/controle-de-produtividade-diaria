import { useEffect, useRef } from 'react';

/**
 * Hook de autosave: chama `saveFn` automaticamente após `delay` ms de inatividade
 * quando `hasChanges` for true. Mostra um indicador visual opcional.
 *
 * @param {Function} saveFn - Função que salva os dados (deve retornar Promise)
 * @param {boolean} hasChanges - Se há alterações pendentes
 * @param {number} delay - Delay em ms após a última mudança (padrão: 120000 = 2 min)
 */
export function useAutosave(saveFn, hasChanges, delay = 120000) {
    const timerRef = useRef(null);
    const saveFnRef = useRef(saveFn);

    // Manter referência atualizada da função de salvar
    useEffect(() => {
        saveFnRef.current = saveFn;
    }, [saveFn]);

    useEffect(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }

        if (hasChanges) {
            timerRef.current = setTimeout(async () => {
                await saveFnRef.current();
            }, delay);
        }

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [hasChanges, delay]);
}