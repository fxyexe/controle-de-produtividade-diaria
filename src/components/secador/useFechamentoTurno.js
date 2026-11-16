import { useEffect, useRef, useState } from 'react';
import { segundosAteFimTurno } from '@/components/secador/horariosTurno';

const AVISO_SEGUNDOS = 30;

// Conta 30 segundos e dispara o fechamento 30 segundos antes do fim do turno.
export default function useFechamentoTurno({ equipe, ativo, onFechar }) {
  const [restantes, setRestantes] = useState(null);
  const fechouRef = useRef(false);
  const callbackRef = useRef(onFechar);

  useEffect(() => {
    callbackRef.current = onFechar;
  });

  useEffect(() => {
    if (!ativo) {
      setRestantes(null);
      return undefined;
    }
    fechouRef.current = false;
    const tique = () => {
      const segundos = segundosAteFimTurno(equipe);
      if (segundos === null) {
        setRestantes(null);
        return;
      }
      setRestantes(segundos > 0 && segundos <= AVISO_SEGUNDOS ? segundos : null);
      if (segundos === 0 && !fechouRef.current) {
        fechouRef.current = true;
        setRestantes(0);
        callbackRef.current?.();
      }
    };
    tique();
    const timer = setInterval(tique, 1000);
    return () => clearInterval(timer);
  }, [equipe, ativo]);

  return { restantes };
}