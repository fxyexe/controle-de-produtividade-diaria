import { base44 } from "@/api/base44Client";
import { appParams } from "@/lib/app-params";

// Inicia o login SSO (Google) de forma que funcione tanto no app publicado
// quanto dentro do preview do construtor (que roda em um iframe).
//
// No app publicado: redirecionamento de página inteira (fluxo padrão do SDK).
// No preview/iframe: o SDK abre um popup, mas o retorno do SSO não notifica a
// janela pai — o sistema carrega dentro do popup e a tela principal continua
// na página de login (loop). Aqui abrimos o login nós mesmos e observamos o
// token chegar no localStorage (compartilhado entre popup e iframe, mesma
// origem); quando chega, fechamos o popup e recarregamos a tela principal.
export function iniciarLoginSSO(returnTo) {
  const redirectUrl = new URL(returnTo, window.location.origin).toString();
  const dentroDeIframe = window !== window.parent;

  if (!dentroDeIframe) {
    base44.auth.loginWithProvider("sso", redirectUrl);
    return;
  }

  const loginUrl =
    `/api/apps/${appParams.appId}/auth/sso/login` +
    `?app_id=${appParams.appId}&from_url=${encodeURIComponent(redirectUrl)}`;

  const popup = window.open(loginUrl, "base44_sso_login", "width=520,height=640");
  if (!popup) return;

  const tokenAnterior = localStorage.getItem("base44_access_token");
  let finalizado = false;

  const concluir = () => {
    if (finalizado) return;
    finalizado = true;
    clearInterval(intervalo);
    window.removeEventListener("storage", aoMudarStorage);
    window.removeEventListener("message", aoReceberMensagem);
    try { popup.close(); } catch { /* popup já fechada */ }
    window.location.href = redirectUrl;
  };

  const tokenChegou = () => {
    const token = localStorage.getItem("base44_access_token");
    return token && token !== tokenAnterior;
  };

  const aoMudarStorage = (evento) => {
    if (evento.key === "base44_access_token" && evento.newValue && evento.newValue !== tokenAnterior) {
      concluir();
    }
  };

  // Canal principal: a própria janela de login avisa quando o token chega
  // (funciona mesmo com armazenamento isolado entre os contextos).
  const aoReceberMensagem = (evento) => {
    if (evento.origin !== window.location.origin) return;
    if (evento.data && evento.data.type === "base44_sso_token" && evento.data.access_token) {
      localStorage.setItem("base44_access_token", evento.data.access_token);
      concluir();
    }
  };

  window.addEventListener("storage", aoMudarStorage);
  window.addEventListener("message", aoReceberMensagem);

  const intervalo = setInterval(() => {
    if (tokenChegou()) {
      concluir();
      return;
    }
    // Usuário fechou o popup sem concluir o login: para de observar.
    if (popup.closed) {
      finalizado = true;
      clearInterval(intervalo);
      window.removeEventListener("storage", aoMudarStorage);
      window.removeEventListener("message", aoReceberMensagem);
    }
  }, 500);
}