import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function PoliticaDePrivacidade() {
    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-8">
                <div className="mb-6">
                    <Link to={createPageUrl('Produtividade')} className="text-blue-600 hover:underline text-sm">
                        ← Voltar ao sistema
                    </Link>
                </div>

                <h1 className="text-3xl font-bold text-gray-900 mb-2">Política de Privacidade</h1>
                <p className="text-sm text-gray-500 mb-8">Brasnile Industrial LTDA — Sistema PCP</p>

                <div className="space-y-6 text-gray-700">

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Sobre o Aplicativo</h2>
                        <p>
                            O <strong>PCP – Brasnile Industrial LTDA</strong> é um sistema interno de Planejamento e Controle de Produção,
                            desenvolvido exclusivamente para uso dos funcionários da Brasnile Industrial LTDA.
                            O sistema gerencia dados de produção, qualidade, estoque e controle operacional da empresa.
                        </p>
                        <p className="mt-2">
                            O acesso ao sistema é restrito a funcionários autorizados. Não é um serviço público.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Informações que Coletamos</h2>
                        <p>O sistema coleta as seguintes informações:</p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>Nome completo e endereço de e-mail (fornecidos via login com Google)</li>
                            <li>Dados de produção, qualidade e estoque inseridos pelos usuários</li>
                            <li>Registros de acesso e uso do sistema</li>
                        </ul>
                        <p className="mt-3 font-medium text-gray-800">
                            Dados obtidos via Google OAuth:
                        </p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li><strong>Nome</strong> e <strong>e-mail</strong> do usuário Google — usados apenas para autenticação e identificação no sistema</li>
                            <li>Não acessamos, lemos, modificamos ou armazenamos e-mails, arquivos do Drive, calendário ou qualquer outro dado da conta Google além do nome e e-mail</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Como Usamos suas Informações</h2>
                        <p>Utilizamos suas informações exclusivamente para:</p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>Autenticar e gerenciar o acesso ao sistema interno</li>
                            <li>Identificar o usuário nos registros de produção e qualidade</li>
                            <li>Processar e armazenar dados operacionais da empresa</li>
                            <li>Melhorar a experiência e as funcionalidades do sistema</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Uso do Google OAuth e Escopos</h2>
                        <p>
                            Utilizamos o <strong>Google OAuth 2.0</strong> apenas para autenticação. Os escopos solicitados são:
                        </p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li><code className="bg-gray-100 px-1 rounded">openid</code> — identificação do usuário</li>
                            <li><code className="bg-gray-100 px-1 rounded">profile</code> — nome do usuário</li>
                            <li><code className="bg-gray-100 px-1 rounded">email</code> — endereço de e-mail</li>
                        </ul>
                        <p className="mt-3">
                            Esses dados são utilizados <strong>somente</strong> para autenticar o acesso ao sistema.
                            Não compartilhamos, vendemos ou utilizamos esses dados para qualquer outra finalidade.
                        </p>
                        <p className="mt-2">
                            O uso das informações obtidas via Google APIs obedece à{' '}
                            <a
                                href="https://developers.google.com/terms/api-services-user-data-policy"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline"
                            >
                                Política de Dados de Usuário dos Serviços de API do Google
                            </a>
                            , incluindo os requisitos de Uso Limitado.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Compartilhamento de Dados</h2>
                        <p>
                            Não compartilhamos, vendemos ou alugamos suas informações pessoais com terceiros.
                            Os dados são armazenados de forma segura na plataforma Base44 (base44.com) e utilizados
                            exclusivamente para fins operacionais da Brasnile Industrial LTDA.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Segurança</h2>
                        <p>
                            Implementamos medidas de segurança para proteger suas informações contra acesso não autorizado,
                            alteração, divulgação ou destruição. Utilizamos criptografia e práticas de segurança padrão da indústria,
                            incluindo HTTPS em todas as comunicações.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">7. Seus Direitos</h2>
                        <p>Você tem o direito de:</p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>Acessar suas informações pessoais armazenadas no sistema</li>
                            <li>Solicitar correção de dados incorretos</li>
                            <li>Solicitar exclusão da sua conta e dados associados</li>
                            <li>
                                Revogar o acesso do sistema à sua conta Google a qualquer momento em:{' '}
                                <a
                                    href="https://myaccount.google.com/permissions"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline"
                                >
                                    myaccount.google.com/permissions
                                </a>
                            </li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Retenção de Dados</h2>
                        <p>
                            Mantemos suas informações pelo tempo necessário para fornecer nossos serviços e cumprir
                            obrigações legais. Dados de produção são mantidos conforme as necessidades operacionais da empresa.
                            Ao solicitar a exclusão da conta, seus dados pessoais serão removidos em até 30 dias.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Alterações nesta Política</h2>
                        <p>
                            Podemos atualizar esta política periodicamente. Notificaremos os usuários sobre mudanças significativas
                            através do sistema. A data da última atualização estará sempre indicada abaixo.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">10. Contato</h2>
                        <p>Para questões sobre esta política de privacidade, entre em contato:</p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>E-mail: <a href="mailto:ruanribeiro994@gmail.com" className="text-blue-600 hover:underline">ruanribeiro994@gmail.com</a></li>
                            <li>Telefone: <a href="tel:+5547997706959" className="text-blue-600 hover:underline">(47) 99770-6959</a></li>
                            <li>Empresa: Brasnile Industrial LTDA</li>
                        </ul>
                    </section>

                    <div className="mt-8 pt-6 border-t border-gray-200">
                        <p className="text-sm text-gray-600">
                            Última atualização: 6 de maio de 2026
                        </p>
                        <p className="text-sm text-gray-600 mt-2">
                            © 2026 Brasnile Industrial LTDA — Todos os direitos reservados
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}