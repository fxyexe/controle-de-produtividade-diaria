import Apresentacao from './pages/Apresentacao';
import ArquivoMorto from './pages/ArquivoMorto';
import ProducaoColagem from './pages/ProducaoColagem';
import Produtividade from './pages/Produtividade';
import Home from './pages/Home';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Apresentacao": Apresentacao,
    "ArquivoMorto": ArquivoMorto,
    "ProducaoColagem": ProducaoColagem,
    "Produtividade": Produtividade,
    "Home": Home,
}

export const pagesConfig = {
    mainPage: "Produtividade",
    Pages: PAGES,
    Layout: __Layout,
};