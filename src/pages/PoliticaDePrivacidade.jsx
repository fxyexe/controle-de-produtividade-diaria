import React from 'react';
import { Link } from 'react-router-dom';

export default function PoliticaDePrivacidade() {
    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-8">
                <div className="mb-6">
                    <Link to="/LandingPage" className="text-blue-600 hover:underline text-sm">
                        ← Voltar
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
                        <p>
                            O sistema coleta apenas os dados necessários para sua finalidade operacional,
                            organizados nas seguintes categorias:
                        </p>

                        <h3 className="text-lg font-semibold text-gray-800 mt-5 mb-2">2.1. Dados de conta e identificação</h3>
                        <ul className="list-disc ml-6 space-y-1">
                            <li><strong>Nome completo</strong> e <strong>endereço de e-mail</strong> (fornecidos no cadastro ou via login com Google)</li>
                            <li><strong>Nome de usuário</strong> e <strong>senha</strong> — a senha é armazenada exclusivamente como hash irreversível (PBKDF2), nunca em texto puro</li>
                            <li><strong>Cargo/função no sistema</strong> (administrador, encarregado de produção, encarregado de qualidade ou apontador)</li>
                            <li><strong>Setores com permissão de acesso</strong> e secador vinculado, quando aplicável</li>
                        </ul>

                        <h3 className="text-lg font-semibold text-gray-800 mt-5 mb-2">2.2. Dados operacionais de produção e qualidade</h3>
                        <ul className="list-disc ml-6 space-y-1">
                            <li><strong>Folhas de produtividade:</strong> data, turno (dia/noite), equipe, peças produzidas por hora, materiais, dimensões, espessuras, contratos e metas</li>
                            <li><strong>Folhas de qualidade:</strong> medições de espessura, largura, comprimento, esquadro, umidade, temperatura, contagens de pacotes e observações das inspeções de colagem, secagem, laminação e acabamento</li>
                            <li><strong>Estoque e expedição:</strong> saídas de material compensado, pedidos em produção e contratos relacionados</li>
                            <li><strong>Assinaturas digitais</strong> desenhadas pelos responsáveis ao finalizar folhas de qualidade</li>
                        </ul>

                        <h3 className="text-lg font-semibold text-gray-800 mt-5 mb-2">2.3. Dados de gestão de pessoas</h3>
                        <ul className="list-disc ml-6 space-y-1">
                            <li>Matrícula, nome, função, setor, turno, data de admissão e status do funcionário</li>
                            <li>Alocações em postos de trabalho e histórico de movimentações entre setores</li>
                        </ul>

                        <h3 className="text-lg font-semibold text-gray-800 mt-5 mb-2">2.4. Dados de presença e uso do sistema</h3>
                        <ul className="list-disc ml-6 space-y-1">
                            <li><strong>Indicação de usuário online</strong> (heartbeat enviado a cada 10 segundos) e a tela/folha que o usuário está visualizando no momento</li>
                            <li><strong>Registros de data e hora</strong> de criação e edição de cada registro, usados para identificar o autor das informações operacionais</li>
                            <li>Mensagens enviadas pelo chat de atendimento interno com a equipe de TI</li>
                        </ul>

                        <h3 className="text-lg font-semibold text-gray-800 mt-5 mb-2">2.5. Dados técnicos</h3>
                        <ul className="list-disc ml-6 space-y-1">
                            <li>Utilizamos <strong>armazenamento local do navegador</strong> (localStorage) apenas para manter a sessão ativa e preferências de exibição do próprio usuário</li>
                            <li><strong>Não utilizamos</strong> cookies de publicidade, rastreadores de terceiros ou ferramentas de análise de comportamento</li>
                        </ul>

                        <p className="mt-4 font-medium text-gray-800">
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
                            <li><strong>Autenticar e gerenciar o acesso</strong> ao sistema interno, conforme o cargo e os setores permitidos de cada usuário</li>
                            <li><strong>Identificar o autor</strong> de cada registro de produção, qualidade, estoque e movimentação de pessoal, garantindo rastreabilidade operacional</li>
                            <li><strong>Processar e armazenar dados operacionais</strong> da empresa (produtividade, inspeções de qualidade, estoque e alocação de funcionários)</li>
                            <li><strong>Exibir indicadores coletivos</strong> nos painéis da fábrica, como a produtividade por equipe</li>
                            <li><strong>Indicar presença online</strong> de cada usuário aos demais funcionários logados, para coordenação do trabalho em tempo real</li>
                            <li><strong>Prestar suporte interno</strong> por meio do chat de atendimento do próprio sistema</li>
                        </ul>
                        <p className="mt-3">
                            Não utilizamos seus dados para publicidade, perfis de comportamento, venda de dados
                            ou qualquer finalidade que não seja a operação do sistema.
                        </p>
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
                        <p className="mt-3">
                            Nos termos da <strong>Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018)</strong>,
                            você também pode solicitar a portabilidade dos seus dados, informações sobre com quem
                            eles foram compartilhados e a revogação do consentimento, quando aplicável.
                            As solicitações podem ser feitas pelo e-mail de contato indicado na seção 10.
                        </p>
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
                            Última atualização: 17 de setembro de 2026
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