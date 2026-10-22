import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { enviarPdfParaDrive } from '../../shared/driveArquivo.ts';
import { gerarPdfAcabamento } from '../../shared/gerarPdfAcabamento.ts';
import { gerarPdfLaminacao } from '../../shared/gerarPdfLaminacao.ts';
import { gerarPdfProdutividade } from '../../shared/gerarPdfProdutividade.ts';

// Exporta o Arquivo Morto (folhas finalizadas) para o Google Drive, uma pasta por
// setor. Roda em lotes: cada chamada envia o que couber no tempo disponível e
// devolve o cursor e os ids que faltaram, para a próxima chamada continuar.
const LABELS_ACABAMENTO = {
  esquadrejadeira: 'Esquadrejadeira',
  lixadeira: 'Lixadeira',
  produto_acabado: 'Produto Acabado',
  formao: 'Formão',
  prensa: 'Prensa',
};

const SETORES = {
  acabamento: { entidade: 'FolhaQualidadeAcabamento' },
  laminadora: { entidade: 'FolhaQualidadeLaminacao' },
  producao: { entidade: 'FolhaProdutividade' },
};

const LIMITE_TEMPO_MS = 50000;
const CONCORRENCIA = 10;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado.' }, { status: 401 });

    const body = await req.json();
    const { setor, limite, cursor, ids, tipo } = body || {};
    const conf = SETORES[setor];
    if (!conf) return Response.json({ error: 'Setor inválido.' }, { status: 400 });

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlesheets');
    if (!accessToken) return Response.json({ error: 'Conta do Google não conectada.' }, { status: 400 });

    let folhas = [];
    let proximoCursor = null;
    let temMais = false;
    let total = null;

    if (Array.isArray(ids) && ids.length) {
      const buscadas = await Promise.all(ids.map(id => base44.entities[conf.entidade].get(id).catch(() => null)));
      folhas = buscadas.filter(Boolean);
    } else {
      // filtro opcional por tipo de folha (ex.: lixadeira = RQ-11 no Acabamento)
      const filtro = { status: 'finalizada', ...(setor === 'acabamento' && tipo ? { tipo } : {}) };
      const pagina = await base44.entities[conf.entidade].filter(
        filtro,
        { sort: 'data', limit: Number(limite) || 20, cursor: cursor || undefined }
      );
      folhas = pagina.items || [];
      proximoCursor = pagina.next_cursor || null;
      temMais = !!pagina.has_more;
      if (!cursor) total = await base44.entities[conf.entidade].count(filtro);
    }

    const inicio = Date.now();
    let enviados = 0;
    const falhas = [];
    const pendentes = [...folhas];

    const enviar = async () => {
      while (pendentes.length) {
        if (Date.now() - inicio > LIMITE_TEMPO_MS) return;
        const folha = pendentes.shift();
        try {
          const pdf = await gerarPdf(setor, folha, base44);
          const { nomeArquivo, caminho, pastaLegada } = nomear(setor, folha);
          await enviarPdfParaDrive({
            accessToken,
            pdfBase64: pdf.pdfBase64,
            nomeArquivo,
            folhaId: folha.id,
            caminho,
            pastaLegada,
          });
          enviados++;
        } catch (e) {
          falhas.push({ id: folha.id, erro: e?.message || String(e) });
        }
      }
    };

    await Promise.all(Array.from({ length: CONCORRENCIA }, enviar));
    const restantes = pendentes.map(f => f.id);

    console.info('Exportação do arquivo morto', { setor, enviados, falhas: falhas.length, restantes: restantes.length });

    return Response.json({ enviados, falhas, restantes, proximoCursor, temMais, total });
  } catch (error) {
    console.error('Falha na exportação do arquivo morto', error.message);
    return Response.json({ error: error.message || 'Não foi possível exportar.' }, { status: 500 });
  }
}

function gerarPdf(setor, folha, base44) {
  if (setor === 'acabamento') return gerarPdfAcabamento(folha, base44);
  if (setor === 'laminadora') return gerarPdfLaminacao(folha);
  return gerarPdfProdutividade(folha);
}

function nomear(setor, folha) {
  const data = folha.data ? String(folha.data).split('-').reverse().join('-') : '';
  const turno = folha.turno === 'noite' ? 'Noite' : 'Dia';

  if (setor === 'acabamento') {
    const label = LABELS_ACABAMENTO[folha.tipo] || 'Folha';
    return {
      nomeArquivo: `${label} ${data} - ${turno}.pdf`.replace(/\s+/g, ' '),
      caminho: ['Arquivo Morto PCP', 'Acabamento', label],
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
  };
}