import Apresentacao from './pages/Apresentacao';
import ArquivoMorto from './pages/ArquivoMorto';
import ProducaoColagem from './pages/ProducaoColagem';
import Produtividade from './pages/Produtividade';
import _0Home from './pages/0Home';
import Colagem from './pages/Colagem';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Apresentacao": Apresentacao,
    "ArquivoMorto": ArquivoMorto,
    "ProducaoColagem": ProducaoColagem,
    "Produtividade": Produtividade,
    "0Home": _0Home,
    "Colagem": Colagem,
}

export const pagesConfig = {
    mainPage: "Produtividade",
    Pages: PAGES,
    Layout: __Layout,
};