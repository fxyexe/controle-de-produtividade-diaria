import React from "react";
import { Button } from "@/components/ui/button";
import { LogIn } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import GoogleIcon from "@/components/GoogleIcon";
import { safeReturnTo } from "@/lib/authReturnTo";
import { iniciarLoginSSO } from "@/lib/loginSSO";

export default function Login() {
  // Destino pós-login (ex.: consentimento OAuth MCP retoma aqui com returnTo).
  // Apenas caminhos de mesma origem.
  const returnTo = safeReturnTo();

  const handleGoogle = () => {
    // App usa SSO do Google (configurado no painel), não o login social padrão.
    iniciarLoginSSO(returnTo);
  };

  return (
    <AuthLayout
      icon={LogIn}
      title="Bem-vindo de volta"
      subtitle="Entre na sua conta do PCP — Brasnile"
    >
      <Button
        variant="outline"
        className="w-full h-12 text-sm font-medium"
        onClick={handleGoogle}
      >
        <GoogleIcon className="w-5 h-5 mr-2" />
        Continuar com Google
      </Button>
    </AuthLayout>
  );
}