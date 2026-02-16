import React from 'react';

export default function PoliticaDePrivacidade() {
    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-6">Política de Privacidade</h1>
                
                <div className="space-y-6 text-gray-700">
                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Informações que Coletamos</h2>
                        <p>
                            O PCP - Brasnile Industrial LTDA coleta as seguintes informações quando você utiliza nosso sistema:
                        </p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>Nome completo e endereço de email (através do login com Google)</li>
                            <li>Dados de produção e controle de qualidade inseridos no sistema</li>
                            <li>Informações de uso e interação com a plataforma</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Como Usamos suas Informações</h2>
                        <p>
                            Utilizamos suas informações para:
                        </p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>Autenticar e gerenciar o acesso ao sistema</li>
                            <li>Processar e armazenar dados de produção</li>
                            <li>Melhorar a experiência do usuário e funcionalidades do sistema</li>
                            <li>Comunicar atualizações importantes sobre o sistema</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Compartilhamento de Dados</h2>
                        <p>
                            Não compartilhamos, vendemos ou alugamos suas informações pessoais com terceiros, 
                            exceto quando necessário para o funcionamento do sistema (como serviços de autenticação do Google) 
                            ou quando exigido por lei.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Segurança</h2>
                        <p>
                            Implementamos medidas de segurança para proteger suas informações contra acesso não autorizado, 
                            alteração, divulgação ou destruição. Utilizamos criptografia e práticas de segurança padrão da indústria.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Uso do Google OAuth</h2>
                        <p>
                            Utilizamos o Google OAuth para autenticação. Ao fazer login com o Google, você concorda com a 
                            Política de Privacidade do Google e autoriza o compartilhamento de seu nome e email com nosso sistema.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Seus Direitos</h2>
                        <p>
                            Você tem o direito de:
                        </p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>Acessar suas informações pessoais</li>
                            <li>Solicitar correção de dados incorretos</li>
                            <li>Solicitar exclusão de sua conta e dados</li>
                            <li>Revogar o acesso do sistema à sua conta Google</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">7. Retenção de Dados</h2>
                        <p>
                            Mantemos suas informações pelo tempo necessário para fornecer nossos serviços e cumprir 
                            obrigações legais. Dados de produção são mantidos conforme as necessidades operacionais da empresa.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Alterações nesta Política</h2>
                        <p>
                            Podemos atualizar esta política periodicamente. Notificaremos você sobre mudanças significativas 
                            através do sistema ou por email.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Contato</h2>
                        <p>
                            Para questões sobre esta política de privacidade, entre em contato através do sistema de atendimento 
                            ou diretamente com a Brasnile Industrial LTDA.
                        </p>
                    </section>

                    <div className="mt-8 pt-6 border-t border-gray-200">
                        <p className="text-sm text-gray-600">
                            Última atualização: 16 de fevereiro de 2026
                        </p>
                        <p className="text-sm text-gray-600 mt-2">
                            © 2026 Brasnile Industrial LTDA - Todos os direitos reservados
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}