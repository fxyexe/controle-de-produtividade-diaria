/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import AAAHome from './pages/AAAHome';
import Acabamento from './pages/Acabamento';
import Administracao from './pages/Administracao';
import Apresentacao from './pages/Apresentacao';
import ArquivoMorto from './pages/ArquivoMorto';
import Colagem from './pages/Colagem';
import Comissao from './pages/Comissao';
import ContasReceber from './pages/ContasReceber';
import EstoqueCompensado from './pages/EstoqueCompensado';
import FluxoCaixa from './pages/FluxoCaixa';
import GerenciarUsuarios from './pages/GerenciarUsuarios';
import ManualColagem from './pages/ManualColagem';
import PoliticaDePrivacidade from './pages/PoliticaDePrivacidade';
import ProducaoColagem from './pages/ProducaoColagem';
import Produtividade from './pages/Produtividade';
import SaidaEstoque from './pages/SaidaEstoque';
import TelaInicial from './pages/TelaInicial';
import QualidadeLaminacao from './pages/QualidadeLaminacao';
import QualidadeAcabamento from './pages/QualidadeAcabamento';
import __Layout from './Layout.jsx';


export const PAGES = {
    "AAAHome": AAAHome,
    "Acabamento": Acabamento,
    "Administracao": Administracao,
    "Apresentacao": Apresentacao,
    "ArquivoMorto": ArquivoMorto,
    "Colagem": Colagem,
    "Comissao": Comissao,
    "ContasReceber": ContasReceber,
    "EstoqueCompensado": EstoqueCompensado,
    "FluxoCaixa": FluxoCaixa,
    "GerenciarUsuarios": GerenciarUsuarios,
    "ManualColagem": ManualColagem,
    "PoliticaDePrivacidade": PoliticaDePrivacidade,
    "ProducaoColagem": ProducaoColagem,
    "Produtividade": Produtividade,
    "SaidaEstoque": SaidaEstoque,
    "TelaInicial": TelaInicial,
    "QualidadeLaminacao": QualidadeLaminacao,
    "QualidadeAcabamento": QualidadeAcabamento,
}

export const pagesConfig = {
    mainPage: "Produtividade",
    Pages: PAGES,
    Layout: __Layout,
};