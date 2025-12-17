import Produtividade from './pages/Produtividade';
import ArquivoMorto from './pages/ArquivoMorto';
import ProducaoColagem from './pages/ProducaoColagem';
import Apresentacao from './pages/Apresentacao';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Produtividade": Produtividade,
    "ArquivoMorto": ArquivoMorto,
    "ProducaoColagem": ProducaoColagem,
    "Apresentacao": Apresentacao,
}

export const pagesConfig = {
    mainPage: "Produtividade",
    Pages: PAGES,
    Layout: __Layout,
};