import React from 'react';
import { Link } from 'react-router-dom';

export default function TermosDeServico() {
    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-8">
                <div className="mb-6 flex gap-4">
                    <Link to="/LandingPage" className="text-blue-600 hover:underline text-sm">← Voltar</Link>
                </div>

                <h1 className="text-3xl font-bold text-gray-900 mb-2">Termos de Serviço</h1>
                <p className="text-sm text-gray-500 mb-8">Brasnile Industrial LTDA — Sistema PCP</p>

                <div className="space-y-6 text-gray-700">

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Aceitação dos Termos</h2>
                        <p>
                            Ao acessar o sistema PCP da Brasnile Industrial LTDA, você concorda com estes Termos de Serviço.
                            Este sistema é de uso exclusivo dos funcionários autorizados pela empresa.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Uso Permitido</h2>
                        <p>O sistema deve ser utilizado exclusivamente para:</p>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>Registro e controle de dados de produção</li>
                            <li>Gerenciamento de qualidade e estoque</li>
                            <li>Atividades operacionais autorizadas pela Brasnile Industrial LTDA</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Responsabilidades do Usuário</h2>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>Manter a confidencialidade de suas credenciais de acesso</li>
                            <li>Inserir dados corretos e verdadeiros</li>
                            <li>Não compartilhar acesso com pessoas não autorizadas</li>
                            <li>Reportar qualquer uso indevido ao responsável pelo sistema</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Autenticação via Google</h2>
                        <p>
                            O acesso pode ser realizado via Google OAuth. Ao utilizar este método, você autoriza o sistema
                            a obter seu nome e e-mail da conta Google exclusivamente para fins de autenticação.
                            Nenhum outro dado da sua conta Google é acessado.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Propriedade dos Dados</h2>
                        <p>
                            Todos os dados inseridos no sistema são propriedade da Brasnile Industrial LTDA.
                            O usuário não tem direito de exportar, copiar ou reproduzir os dados operacionais
                            sem autorização expressa da empresa.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Rescisão de Acesso</h2>
                        <p>
                            O acesso ao sistema pode ser revogado a qualquer momento pela empresa,
                            especialmente em caso de encerramento do vínculo empregatício ou uso indevido do sistema.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">7. Limitação de Responsabilidade</h2>
                        <p>
                            A Brasnile Industrial LTDA não se responsabiliza por danos decorrentes do uso indevido
                            do sistema por parte dos usuários, nem por interrupções temporárias de serviço.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">8. Alterações nos Termos</h2>
                        <p>
                            Estes termos podem ser atualizados periodicamente. Continuando a usar o sistema
                            após alterações, o usuário concorda com os novos termos.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-gray-900 mb-3">9. Contato</h2>
                        <ul className="list-disc ml-6 mt-2 space-y-1">
                            <li>E-mail: <a href="mailto:ruanribeiro994@gmail.com" className="text-blue-600 hover:underline">ruanribeiro994@gmail.com</a></li>
                            <li>Telefone: <a href="tel:+5547997706959" className="text-blue-600 hover:underline">(47) 99770-6959</a></li>
                            <li>Empresa: Brasnile Industrial LTDA</li>
                        </ul>
                    </section>

                    <div className="mt-8 pt-6 border-t border-gray-200">
                        <p className="text-sm text-gray-600">Última atualização: 12 de maio de 2026</p>
                        <p className="text-sm text-gray-600 mt-2">© 2026 Brasnile Industrial LTDA — Todos os direitos reservados</p>
                    </div>
                </div>
            </div>
        </div>
    );
}