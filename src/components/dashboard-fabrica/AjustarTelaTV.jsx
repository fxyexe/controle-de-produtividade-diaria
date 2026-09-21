import React, { useLayoutEffect, useRef, useState } from 'react';

// Encaixa todo o dashboard no tamanho da TV sem rolagem: se o conteúdo for
// mais alto que a tela, reduz proporcionalmente; se sobrar espaço, estica.
// Em telas pequenas (celulares) mantém o comportamento normal com rolagem.
//
// Estabilidade: a medição usa largura FIXA em pixels, então a altura medida
// não depende da escala aplicada (transform não afeta layout) — sem loop de
// zoom. Uma banda morta (2%) evita que pequenas variações de conteúdo
// (relógio, animações, equipes com alturas parecidas) fiquem dando zoom.
export default function AjustarTelaTV({ children, dep }) {
    const outerRef = useRef(null);
    const contentRef = useRef(null);
    const [escala, setEscala] = useState(1);
    const [telaGrande, setTelaGrande] = useState(
        () => window.matchMedia('(min-width: 1024px)').matches
    );

    useLayoutEffect(() => {
        const mq = window.matchMedia('(min-width: 1024px)');
        const onMq = () => setTelaGrande(mq.matches);
        mq.addEventListener('change', onMq);
        return () => mq.removeEventListener('change', onMq);
    }, []);

    useLayoutEffect(() => {
        const ajustar = () => {
            const outer = outerRef.current;
            const content = contentRef.current;
            if (!outer || !content) return;
            const largura = outer.clientWidth;
            const alturaDisponivel = outer.clientHeight;
            if (!(largura > 0) || !(alturaDisponivel > 0)) return;
            // Ponto fixo: mede a altura numa largura, recalcula a escala e
            // aumenta a largura até que, depois do scale, a largura visual seja
            // exatamente a tela inteira e a altura caiba sem rolagem. Assim a
            // dashboard preenche a TV por completo, sem ficar "torta" para a
            // esquerda. Transform não afeta layout, e as iterações são finitas
            // (máx. 6, convergência de 1%) — sem loop de zoom.
            let esc = 1;
            let w = largura;
            for (let i = 0; i < 6; i++) {
                content.style.width = `${w}px`;
                const alturaConteudo = content.scrollHeight;
                if (!(alturaConteudo > 0)) return;
                esc = Math.max(0.2, (alturaDisponivel - 8) / alturaConteudo);
                const novaLargura = largura / esc;
                if (Math.abs(novaLargura - w) < largura * 0.01) break;
                w = novaLargura;
            }
            content.style.width = `${w}px`;
            // Banda morta: só muda a escala se a diferença for perceptível (>2%)
            setEscala(prev => (Math.abs(prev - esc) > 0.02 ? esc : prev));
        };
        if (telaGrande) ajustar();
        const t = setTimeout(ajustar, 400); // reconfere após fontes/imagens carregarem
        window.addEventListener('resize', ajustar);
        return () => {
            clearTimeout(t);
            window.removeEventListener('resize', ajustar);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dep, telaGrande]);

    if (!telaGrande) return <>{children}</>;

    return (
        <div ref={outerRef} className="h-[100dvh] w-full overflow-hidden bg-slate-950 relative">
            <div
                style={{
                    transform: `scale(${escala})`,
                    transformOrigin: 'top left',
                    width: `${100 / escala}%`
                }}
            >
                <div ref={contentRef}>
                    {children}
                </div>
            </div>
        </div>
    );
}