import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

// A assinatura fica em arquivo privado e o campo não é exposto na leitura do
// registro. O link assinado (curto) é gerado no servidor pela função
// assinaturaArquivo, a partir da folha informada.
export default function AssinaturaFolha({ entidade, registroId, className = 'h-24' }) {
  const { data, isPending, isError } = useQuery({
    queryKey: ['assinatura-arquivo', entidade || '', registroId || ''],
    enabled: !!entidade && !!registroId,
    queryFn: async () => {
      const res = await base44.functions.invoke('assinaturaArquivo', { entidade, id: registroId });
      return res?.data?.url || '';
    },
    staleTime: 4 * 60 * 1000,
  });

  if (isPending) return <p className="text-sm text-muted-foreground">Carregando assinatura...</p>;
  if (isError) return <p role="alert" className="text-sm text-destructive">Não foi possível carregar a assinatura.</p>;
  if (!data) return null;
  return <img src={data} alt="Assinatura" className={`${className} object-contain mx-auto`} />;
}