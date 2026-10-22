import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function AssinaturaFolha({ arquivo }) {
  const publico = /^https:\/\//.test(arquivo || '');
  const { data, isPending, isError } = useQuery({
    queryKey: ['assinatura-acabamento', arquivo],
    enabled: !!arquivo && !publico,
    queryFn: async () => {
      const result = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: arquivo, expires_in: 3600 });
      return result.signed_url;
    },
    staleTime: 45 * 60 * 1000,
  });
  if (!publico && isPending) return <p className="text-sm text-muted-foreground">Carregando assinatura...</p>;
  if (isError) return <p role="alert" className="text-sm text-destructive">Não foi possível carregar a assinatura.</p>;
  return <img src={publico ? arquivo : data} alt="Assinatura" className="h-24 object-contain mx-auto" />;
}