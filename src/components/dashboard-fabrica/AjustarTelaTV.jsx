import React, { useLayoutEffect, useRef, useState } from 'react';

// Encaixa todo o dashboard na tela (TVs 1366x768 etc.) sem rolagem:
// se o conteúdo for mais alto que a tela, reduz proporcionalmente; se sobrar
// espaço, estica proporcionalmente para preencher a tela inteira.
// Em telas pequenas (celulares) mantém o comportamento normal com rolagem.
export default function AjustarTelaTV({ children, dep }) {
    const outerRef = useRef(null);
    const innerRef = useRef(null);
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
            const inner = innerRef.current;
            if (!outer || !inner) return;
            // Mede a altura natural do conteúdo na largura cheia
            inner.style.width = '100%';
            inner.style.transform = 'none';
            const alturaConteudo = inner.scrollHeight;
            const alturaDisponivel = outer.clientHeight;
            const esc = Math.max(0.2, (alturaDisponivel - 8) / alturaConteudo);
            // Reaplica direto no DOM (caso o React não re-renderize com o mesmo valor)
            inner.style.width = `${100 / esc}%`;
            inner.style.transform = `scale(${esc})`;
            setEscala(esc);
        };
        if (telaGrande) ajustar();
        const t = setTimeout(ajustar, 300); // reconfere após fontes/imagens carregarem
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
                ref={innerRef}
                style={{
                    transform: `scale(${escala})`,
                    transformOrigin: 'top left',
                    width: `${100 / escala}%`
                }}
            >
                {children}
            </div>
        </div>
    );
}