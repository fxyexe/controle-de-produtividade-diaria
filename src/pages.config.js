import Apresentacao from './pages/Apresentacao';
import ArquivoMorto from './pages/ArquivoMorto';
import Colagem from './pages/Colagem';
import ProducaoColagem from './pages/ProducaoColagem';
import Produtividade from './pages/Produtividade';
import AAAHome from './pages/AAAHome';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Apresentacao": Apresentacao,
    "ArquivoMorto": ArquivoMorto,
    "Colagem": Colagem,
    "ProducaoColagem": ProducaoColagem,
    "Produtividade": Produtividade,
    "AAAHome": AAAHome,
}

export const pagesConfig = {
    mainPage: "Produtividade",
    Pages: PAGES,
    Layout: __Layout,
};