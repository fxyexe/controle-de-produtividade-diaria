import { composicaoPorProduto } from '@/components/colagem/composicaoProduto';
import { ajustarLinhasComposicao } from '@/components/colagem/horariosGramatura';

const CAMPOS = ['capa', 'enchimento', 'miolo', 'camadas'];
const texto = (valor) => String(valor ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
const mesmaComposicao = (a, b) => CAMPOS.every((campo) => a[campo] === b[campo]);

// Identidade de uma linha: cliente + contrato + bitola/camada (a composição é
// consequência da bitola e da camada). Mesmo conjunto = uma única linha.
const chaveDaLinha = (cliente_pedido, composicao) =>
    JSON.stringify([texto(cliente_pedido), ...CAMPOS.map((campo) => composicao[campo])]);

function agruparItens(blocos) {
    const grupos = new Map();
    blocos.forEach((bloco, bi) => bloco.itens.forEach((item, ii) => {
        const composicao = composicaoPorProduto(item.produto);
        if (!composicao) return;
        const cliente_pedido = [item.cliente, item.pedido]
            .map((valor) => String(valor ?? '').trim()).filter(Boolean).join(' ');
        const chave = chaveDaLinha(cliente_pedido, composicao);
        if (!grupos.has(chave)) {
            grupos.set(chave, { chave, padrao: { ...composicao, cliente_pedido } });
        }
    }));
    return [...grupos.values()];
}

// Recalcula TODAS as linhas na ordem da tabela superior. A chave fica gravada na
// própria linha (campo "chave"), então o mesmo contrato digitado em outro horário
// continua na mesma linha mesmo depois de recarregar a folha.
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

    associar((linha, grupo) => linha.chave === grupo.chave);
    // Folhas antigas (sem chave gravada): identifica pela própria linha
    associar((linha, grupo) => !linha.chave && chaveDaLinha(linha.cliente_pedido, linha) === grupo.chave);
    associar((linha, grupo) => !linha.chave
        && texto(linha.cliente_pedido) === texto(grupo.padrao.cliente_pedido)
        && Boolean(texto(linha.cliente_pedido)));

    const automaticas = grupos.map(({ anterior, ...grupo }) => {
        const linha = { ...anterior, ...grupo.padrao, chave: grupo.chave };
        // Mantém ajustes manuais enquanto a composição daquela linha não mudar.
        if (anterior && anterior.chave === grupo.chave) {
            CAMPOS.forEach((campo) => { linha[campo] = anterior[campo] ?? linha[campo]; });
            linha.cliente_pedido = anterior.cliente_pedido ?? linha.cliente_pedido;
        }
        return linha;
    });

    // Linhas digitadas à mão (sem chave) continuam, mas nunca duplicando uma automática.
    const chavesAutomaticas = new Set(automaticas.map((linha) => chaveDaLinha(linha.cliente_pedido, linha)));
    const manuais = anteriores.filter((linha, i) => !usados.has(i)
        && !linha.chave
        && Boolean(texto(linha.cliente_pedido))
        && !chavesAutomaticas.has(chaveDaLinha(linha.cliente_pedido, linha)));

    return ajustarLinhasComposicao([...automaticas, ...manuais]);
}