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
import Secador from './pages/Secador.jsx';
import QualidadeSecador from './pages/QualidadeSecador.jsx';
import RH from './pages/RH';
import QuadroOperacional from './pages/QuadroOperacional';
import CadastroFuncionario from './pages/CadastroFuncionario';
import Laboratorio from './pages/Laboratorio';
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
    "Secador": Secador,
    "QualidadeSecador": QualidadeSecador,
    "RH": RH,
    "QuadroOperacional": QuadroOperacional,
    "CadastroFuncionario": CadastroFuncionario,
    "Laboratorio": Laboratorio,
}

export const pagesConfig = {
    mainPage: "Produtividade",
    Pages: PAGES,
    Layout: __Layout,
};