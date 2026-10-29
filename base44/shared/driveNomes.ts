// Nome do arquivo e pasta no Google Drive são definidos pelo servidor a partir
// da folha — o cliente nunca escolhe caminho nem nome (evita escrita arbitrária
// no Drive corporativo).
export const SETORES_DRIVE = {
  acabamento: 'FolhaQualidadeAcabamento',
  laminadora: 'FolhaQualidadeLaminacao',
  producao: 'FolhaProdutividade',
};

const LABELS_ACABAMENTO = {
  esquadrejadeira: 'Esquadrejadeira',
  lixadeira: 'Lixadeira',
  produto_acabado: 'Produto Acabado',
  formao: 'Formão',
  prensa: 'Prensa',
};

export function nomearParaDrive(setor, folha) {
  const data = folha.data ? String(folha.data).split('-').reverse().join('-') : '';
  const turno = folha.turno === 'noite' ? 'Noite' : 'Dia';

  if (setor === 'acabamento') {
    const label = LABELS_ACABAMENTO[folha.tipo] || 'Folha';
    return {
      nomeArquivo: `${label} ${data} - ${turno}.pdf`.replace(/\s+/g, ' '),
      caminho: ['Arquivo Morto PCP', 'Acabamento', label],
      pastaLegada: null,
    };
  }

  if (setor === 'laminadora') {
    return {
      nomeArquivo: `Qualidade Laminadora ${folha.torno || ''} ${data} - ${turno}.pdf`.replace(/\s+/g, ' '),
      // Uma pasta por torno dentro de Laminadora (BENECK 1, PET 1, TORNO 6...).
      caminho: ['Arquivo Morto PCP', 'Laminadora', folha.torno || 'Sem torno'],
      pastaLegada: ['Arquivo Morto PCP', 'Laminadora', 'Qualidade Laminadora'],
    };
  }

  const numero = folha.numero_folha ? ` ${folha.numero_folha}` : '';
  return {
    nomeArquivo: `Controle de Produção${numero} ${data} - ${turno}.pdf`.replace(/\s+/g, ' '),
    caminho: ['Arquivo Morto PCP', 'Colagem', 'Controle de Produção'],
    pastaLegada: null,
  };
}