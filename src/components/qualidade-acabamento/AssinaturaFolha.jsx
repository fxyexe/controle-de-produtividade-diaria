import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

// A assinatura pode estar em endereço público (https) ou em arquivo privado
// (file_uri). Arquivo privado só abre por link assinado — sem isso o navegador
// mostra a imagem quebrada no arquivo morto.
export default function AssinaturaFolha({ arquivo, className = 'h-24' }) {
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
  return <img src={publico ? arquivo : data} alt="Assinatura" className={`${className} object-contain mx-auto`} />;
}