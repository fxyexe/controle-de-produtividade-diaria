import { composicaoPorProduto } from '@/components/colagem/composicaoProduto';
import { composicoesVazias } from '@/components/colagem/horariosGramatura';

const CAMPOS = ['capa', 'enchimento', 'miolo', 'camadas'];
const texto = (valor) => String(valor ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
const mesmaComposicao = (a, b) => CAMPOS.every((campo) => a[campo] === b[campo]);

function agruparItens(blocos) {
    const grupos = new Map();
    blocos.forEach((bloco, bi) => bloco.itens.forEach((item, ii) => {
        const composicao = composicaoPorProduto(item.produto);
        if (!composicao) return;
        // A identidade vem sempre dos valores completos atuais, nunca de prefixos digitados.
        const chave = JSON.stringify([texto(item.cliente), texto(item.pedido), ...CAMPOS.map((c) => composicao[c])]);
        if (!grupos.has(chave)) {
            const cliente_pedido = [item.cliente, item.pedido]
                .map((valor) => String(valor ?? '').trim()).filter(Boolean).join(' ');
            grupos.set(chave, { chave, padrao: { ...composicao, cliente_pedido }, origens: [] });
        }
        grupos.get(chave).origens.push(`${bi}:${ii}`);
    }));
    return [...grupos.values()];
}

// Recalcula TODAS as linhas na ordem da tabela superior. Uma linha compartilhada
// nunca pode ser sobrescrita pela digitação de um dos seus itens.
export function sincronizarComposicoes(blocos, anteriores = []) {
    const grupos = agruparItens(blocos);
    const usados = new Set();
    const associar = (corresponde) => grupos.forEach((grupo) => {
        if (grupo.anterior) return;
        const indice = anteriores.findIndex((linha, i) => !usados.has(i) && corresponde(linha, grupo));
        if (indice !== -1) {
            grupo.anterior = anteriores[indice];
            usados.add(indice);
        }
    });

    // Reserva primeiro os contratos que continuam iguais, antes de tratar edições.
    associar((linha, grupo) => linha._gramatura?.chave === grupo.chave);
    associar((linha, grupo) => !linha._gramatura
        && texto(linha.cliente_pedido) === texto(grupo.padrao.cliente_pedido)
        && mesmaComposicao(linha, grupo.padrao));
    associar((linha, grupo) => linha._gramatura?.origens?.some((origem) => grupo.origens.includes(origem)));
    associar((linha, grupo) => !linha._gramatura
        && texto(linha.cliente_pedido) === texto(grupo.padrao.cliente_pedido)
        && Boolean(texto(linha.cliente_pedido)));

    const automaticas = grupos.map(({ anterior, ...grupo }) => {
        const linha = { ...anterior, ...grupo.padrao };
        const padraoAnterior = anterior?._gramatura?.padrao;
        // Mantém ajustes manuais, mas uma mudança de produto aplica a nova composição.
        if (anterior && (!padraoAnterior || mesmaComposicao(padraoAnterior, grupo.padrao))) {
            CAMPOS.forEach((campo) => { linha[campo] = anterior[campo] ?? linha[campo]; });
        }
        if (anterior && (!anterior._gramatura || anterior._gramatura.chave === grupo.chave)) {
            linha.cliente_pedido = anterior.cliente_pedido ?? linha.cliente_pedido;
        }
        return { ...linha, _gramatura: grupo };
    });
    // Não descarta linhas preenchidas manualmente que não vieram da tabela superior.
    const manuais = anteriores.filter((linha, i) => !usados.has(i) && !linha._gramatura
        && ['cliente_pedido', ...CAMPOS].some((campo) => texto(linha[campo])));
    const linhas = [...automaticas, ...manuais];
    return [...linhas, ...composicoesVazias().slice(0, Math.max(0, 5 - linhas.length))];
}