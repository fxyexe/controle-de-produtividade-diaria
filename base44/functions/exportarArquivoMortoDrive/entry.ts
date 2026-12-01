import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { enviarPdfParaDrive } from '../../shared/driveArquivo.ts';
import { gerarPdfAcabamento } from '../../shared/gerarPdfAcabamento.ts';
import { gerarPdfLaminacao } from '../../shared/gerarPdfLaminacao.ts';
import { gerarPdfProdutividade } from '../../shared/gerarPdfProdutividade.ts';
import { SETORES_DRIVE, nomearParaDrive } from '../../shared/driveNomes.ts';
import { getLoginUsuarioComUsuario } from '../../shared/loginUsuarioAuth.ts';

// Exporta o Arquivo Morto (folhas finalizadas) para o Google Drive, uma pasta por
// setor. Roda em lotes: cada chamada envia o que couber no tempo disponível e
// devolve o cursor e os ids que faltaram, para a próxima chamada continuar.
// Exportação em lote é exclusiva de admin/encarregados; o apontador só pode
// arquivar a folha que acabou de finalizar (um único id).
const TIPOS_LOTE = ['admin', 'encarregado_qualidade', 'encarregado_producao'];

const SETORES = {
  acabamento: { entidade: SETORES_DRIVE.acabamento },
  laminadora: { entidade: SETORES_DRIVE.laminadora },
  producao: { entidade: SETORES_DRIVE.producao },
};

const LIMITE_TEMPO_MS = 50000;
const CONCORRENCIA = 10;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado.' }, { status: 401 });

    // Perfil do chamador pelo vínculo server-side (nunca por id do cliente).
    const { login } = await getLoginUsuarioComUsuario(base44);
    if (!login || login.ativo === false) {
      return Response.json({ error: 'Sua sessão interna não está ativa. Entre novamente.' }, { status: 403 });
    }

    const body = await req.json();
    const { setor, limite, cursor, ids, tipo } = body || {};
    const conf = SETORES[setor];
    if (!conf) return Response.json({ error: 'Setor inválido.' }, { status: 400 });

    const idsUnicos = Array.isArray(ids) ? ids.filter(i => typeof i === 'string' && i) : [];
    const ehSupervisor = user.role === 'admin' || TIPOS_LOTE.includes(login.tipo);
    if (!ehSupervisor && idsUnicos.length !== 1) {
      return Response.json({ error: 'Apenas encarregados ou administradores podem exportar o arquivo morto em lote.' }, { status: 403 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlesheets');
    if (!accessToken) return Response.json({ error: 'Conta do Google não conectada.' }, { status: 400 });

    let folhas = [];
    let proximoCursor = null;
    let temMais = false;
    let total = null;

    if (idsUnicos.length) {
      const buscadas = await Promise.all(idsUnicos.map(id => base44.entities[conf.entidade].get(id).catch(() => null)));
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
          const { nomeArquivo, caminho, pastaLegada } = nomearParaDrive(setor, folha);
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
  if (setor === 'laminadora') return gerarPdfLaminacao(folha, base44);
  return gerarPdfProdutividade(folha);
}