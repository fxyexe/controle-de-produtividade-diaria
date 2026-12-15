import './App.css'
import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "@/components/ui/sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import VisualEditAgent from '@/lib/VisualEditAgent'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider } from '@/lib/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import Login from './pages/Login';
import LandingPage from './pages/LandingPage';
import TermosDeServico from './pages/TermosDeServico';
import PoliticaDePrivacidade from './pages/PoliticaDePrivacidade';
import QualidadeSecador from './pages/QualidadeSecador.jsx';
import DashboardFabrica from './pages/DashboardFabrica.jsx';
import Logs from './pages/Logs.jsx';

const { Pages, Layout } = pagesConfig;

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const AuthenticatedApp = () => {
  // Autenticação e firewall ficam a cargo do ProtectedRoute que envolve esta árvore
  return (
    <Routes>
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            <LayoutWrapper currentPageName={path}>
              <Page />
            </LayoutWrapper>
          }
        />
      ))}
      <Route
        path="/QualidadeSecador"
        element={
          <LayoutWrapper currentPageName="QualidadeSecador">
            <QualidadeSecador />
          </LayoutWrapper>
        }
      />
      <Route
        path="/DashboardFabrica"
        element={
          <LayoutWrapper currentPageName="DashboardFabrica">
            <DashboardFabrica />
          </LayoutWrapper>
        }
      />
      <Route
        path="/Logs"
        element={
          <LayoutWrapper currentPageName="Logs">
            <Logs />
          </LayoutWrapper>
        }
      />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <NavigationTracker />
          <Routes>
            {/* Rotas públicas — sem autenticação */}
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<LandingPage />} />
            <Route path="/LandingPage" element={<LandingPage />} />
            <Route path="/TermosDeServico" element={<TermosDeServico />} />
            <Route path="/PoliticaDePrivacidade" element={<PoliticaDePrivacidade />} />
            {/* Rotas autenticadas — ProtectedRoute redireciona para /login */}
            <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
              <Route path="/*" element={<AuthenticatedApp />} />
            </Route>
          </Routes>
        </Router>
        <Toaster />
        <SonnerToaster position="top-right" richColors closeButton />
        <VisualEditAgent />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App