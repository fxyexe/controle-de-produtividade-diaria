import Apresentacao from './pages/Apresentacao';
import ArquivoMorto from './pages/ArquivoMorto';
import Home from './pages/Home';
import ProducaoColagem from './pages/ProducaoColagem';
import Produtividade from './pages/Produtividade';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Apresentacao": Apresentacao,
    "ArquivoMorto": ArquivoMorto,
    "Home": Home,
    "ProducaoColagem": ProducaoColagem,
    "Produtividade": Produtividade,
}

export const pagesConfig = {
    mainPage: "Produtividade",
    Pages: PAGES,
    Layout: __Layout,
};