import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
    Code2, 
    Database, 
    Shield, 
    Zap, 
    TrendingUp, 
    CheckCircle, 
    Users,
    DollarSign,
    Clock,
    Sparkles,
    ArrowRight,
    ChevronRight
} from "lucide-react";

export default function Apresentacao() {
    const [activeTab, setActiveTab] = useState('visao-geral');

    const tecnologias = [
        { nome: 'React', desc: 'Framework JavaScript moderno', usado: 'Facebook, Instagram, Netflix' },
        { nome: 'Tailwind CSS', desc: 'Estilização profissional', usado: 'NASA, Shopify, GitHub' },
        { nome: 'PostgreSQL', desc: 'Banco de dados enterprise', usado: 'Instagram, Spotify, Apple' },
        { nome: 'TypeScript', desc: 'JavaScript tipado e seguro', usado: 'Microsoft, Google, Airbnb' },
        { nome: 'REST APIs', desc: 'Integração com sistemas externos', usado: 'Padrão mundial' },
    ];

    const comparativo = [
        { item: 'Desenvolvimento', tradicional: '6-12 meses', base44: '2-4 semanas', economia: '90%' },
        { item: 'Equipe necessária', tradicional: '3-5 pessoas', base44: '1 pessoa', economia: '80%' },
        { item: 'Custo mensal', tradicional: 'R$ 30.000+', base44: 'Plano Builder*', economia: '95%+' },
        { item: 'Infraestrutura', tradicional: 'R$ 2.000+/mês', base44: 'Incluído', economia: '100%' },
        { item: 'Manutenção', tradicional: 'R$ 5.000+/mês', base44: 'Incluído', economia: '100%' },
    ];

    const capacidades = [
        'Autenticação e controle de acesso (admin/usuário)',
        'Banco de dados PostgreSQL com backups automáticos',
        'APIs REST para integrações externas',
        'Interface responsiva (desktop, tablet, mobile)',
        'Geração de PDFs e relatórios',
        'Sistema de permissões por usuário/role',
        'Escalável para milhares de usuários',
        'Upload e gestão de arquivos',
        'Integração com serviços externos (email, etc)',
        'Atualizações em tempo real',
    ];

    const seguranca = [
        'Criptografia de dados em trânsito (HTTPS/TLS)',
        'Criptografia de senhas (bcrypt)',
        'Proteção contra SQL Injection',
        'Proteção contra XSS (Cross-Site Scripting)',
        'Backups automáticos diários',
        'Infraestrutura em nuvem confiável',
        'Logs de auditoria',
        'Recuperação de desastres',
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
            {/* Hero */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                <div className="max-w-7xl mx-auto px-4 py-16 text-center">
                    <div className="inline-flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full mb-6">
                        <Sparkles className="w-4 h-4" />
                        <span className="text-sm font-medium">Plataforma Base44 + IA</span>
                    </div>
                    <h1 className="text-5xl font-bold mb-4">Desenvolvimento Ágil com IA</h1>
                    <p className="text-xl text-blue-100 max-w-3xl mx-auto mb-8">
                        Criação de sistemas web profissionais em semanas, não meses.
                        Tecnologia enterprise a custos reduzidos.
                    </p>
                    <div className="flex justify-center gap-4">
                        <Button 
                            size="lg" 
                            className="bg-white text-blue-600 hover:bg-blue-50"
                            onClick={() => document.getElementById('comparativo')?.scrollIntoView({ behavior: 'smooth' })}
                        >
                            Ver Economia <ChevronRight className="w-5 h-5 ml-2" />
                        </Button>
                        <Button 
                            size="lg" 
                            variant="outline" 
                            className="border-white text-white hover:bg-white/10"
                            onClick={() => document.getElementById('tecnologias')?.scrollIntoView({ behavior: 'smooth' })}
                        >
                            Tecnologias <Code2 className="w-5 h-5 ml-2" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="max-w-7xl mx-auto px-4 -mt-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card className="bg-white shadow-lg">
                        <CardContent className="p-6 text-center">
                            <Clock className="w-8 h-8 mx-auto mb-3 text-blue-600" />
                            <div className="text-3xl font-bold text-slate-800">90%</div>
                            <p className="text-sm text-slate-600">Redução de Tempo</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-white shadow-lg">
                        <CardContent className="p-6 text-center">
                            <DollarSign className="w-8 h-8 mx-auto mb-3 text-green-600" />
                            <div className="text-3xl font-bold text-slate-800">95%+</div>
                            <p className="text-sm text-slate-600">Economia de Custos</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-white shadow-lg">
                        <CardContent className="p-6 text-center">
                            <Users className="w-8 h-8 mx-auto mb-3 text-purple-600" />
                            <div className="text-3xl font-bold text-slate-800">1</div>
                            <p className="text-sm text-slate-600">Pessoa na Equipe</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-white shadow-lg">
                        <CardContent className="p-6 text-center">
                            <TrendingUp className="w-8 h-8 mx-auto mb-3 text-orange-600" />
                            <div className="text-3xl font-bold text-slate-800">∞</div>
                            <p className="text-sm text-slate-600">Escalabilidade</p>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Tecnologias */}
            <div id="tecnologias" className="max-w-7xl mx-auto px-4 py-16">
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-2 bg-blue-100 px-4 py-2 rounded-full mb-4">
                        <Code2 className="w-4 h-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-600">Stack Tecnológico</span>
                    </div>
                    <h2 className="text-4xl font-bold text-slate-800 mb-4">Tecnologias Enterprise</h2>
                    <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                        Usamos as mesmas tecnologias das maiores empresas do mundo
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {tecnologias.map((tech, idx) => (
                        <Card key={idx} className="hover:shadow-lg transition-shadow">
                            <CardContent className="p-6">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
                                        <Code2 className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-800 mb-1">{tech.nome}</h3>
                                        <p className="text-sm text-slate-600 mb-2">{tech.desc}</p>
                                        <p className="text-xs text-blue-600">Usado por: {tech.usado}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <Card className="mt-8 bg-gradient-to-r from-slate-800 to-slate-900 text-white">
                    <CardContent className="p-8">
                        <div className="flex items-start gap-4">
                            <Database className="w-12 h-12 text-blue-400 flex-shrink-0" />
                            <div>
                                <h3 className="text-2xl font-bold mb-2">PostgreSQL - Banco de Dados Enterprise</h3>
                                <p className="text-slate-300 mb-4">
                                    O PostgreSQL é um dos bancos de dados mais confiáveis e poderosos do mundo, 
                                    usado por empresas como Instagram, Spotify, Apple, Netflix e Reddit.
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="bg-white/10 rounded-lg p-4">
                                        <Shield className="w-6 h-6 text-green-400 mb-2" />
                                        <h4 className="font-semibold mb-1">Seguro</h4>
                                        <p className="text-sm text-slate-300">ACID compliant, backups automáticos</p>
                                    </div>
                                    <div className="bg-white/10 rounded-lg p-4">
                                        <TrendingUp className="w-6 h-6 text-blue-400 mb-2" />
                                        <h4 className="font-semibold mb-1">Escalável</h4>
                                        <p className="text-sm text-slate-300">Suporta milhões de registros</p>
                                    </div>
                                    <div className="bg-white/10 rounded-lg p-4">
                                        <Zap className="w-6 h-6 text-yellow-400 mb-2" />
                                        <h4 className="font-semibold mb-1">Rápido</h4>
                                        <p className="text-sm text-slate-300">Otimizado para performance</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Comparativo */}
            <div id="comparativo" className="bg-white py-16">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="text-center mb-12">
                        <div className="inline-flex items-center gap-2 bg-green-100 px-4 py-2 rounded-full mb-4">
                            <DollarSign className="w-4 h-4 text-green-600" />
                            <span className="text-sm font-medium text-green-600">ROI - Retorno do Investimento</span>
                        </div>
                        <h2 className="text-4xl font-bold text-slate-800 mb-4">Economia Real</h2>
                        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                            Comparativo entre desenvolvimento tradicional e Base44
                        </p>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr className="bg-slate-100">
                                    <th className="border border-slate-300 px-6 py-4 text-left font-bold text-slate-700">Item</th>
                                    <th className="border border-slate-300 px-6 py-4 text-left font-bold text-red-700">Tradicional</th>
                                    <th className="border border-slate-300 px-6 py-4 text-left font-bold text-green-700">Base44</th>
                                    <th className="border border-slate-300 px-6 py-4 text-center font-bold text-blue-700">Economia</th>
                                </tr>
                            </thead>
                            <tbody>
                                {comparativo.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50">
                                        <td className="border border-slate-300 px-6 py-4 font-semibold text-slate-800">{item.item}</td>
                                        <td className="border border-slate-300 px-6 py-4 text-red-600">{item.tradicional}</td>
                                        <td className="border border-slate-300 px-6 py-4 text-green-600 font-semibold">{item.base44}</td>
                                        <td className="border border-slate-300 px-6 py-4 text-center">
                                            <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-bold">
                                                <TrendingUp className="w-4 h-4" />
                                                {item.economia}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <Card className="mt-8 bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-200">
                        <CardContent className="p-8">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                                    <DollarSign className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-bold text-slate-800 mb-2">Investimento Mensal</h3>
                                    <p className="text-lg text-slate-600 mb-4">
                                        <span className="font-bold text-green-600">Plano Builder: Consultar valores atualizados em base44.com</span>
                                    </p>
                                    <p className="text-slate-700">
                                        * Valor exato disponível no site oficial. Inclui toda infraestrutura, banco de dados, 
                                        backups, segurança e atualizações. Sem custos escondidos.
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Capacidades */}
            <div className="max-w-7xl mx-auto px-4 py-16">
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-2 bg-purple-100 px-4 py-2 rounded-full mb-4">
                        <Zap className="w-4 h-4 text-purple-600" />
                        <span className="text-sm font-medium text-purple-600">O que podemos fazer</span>
                    </div>
                    <h2 className="text-4xl font-bold text-slate-800 mb-4">Capacidades do Sistema</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {capacidades.map((cap, idx) => (
                        <div key={idx} className="flex items-start gap-3 bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                            <span className="text-slate-700">{cap}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Segurança */}
            <div className="bg-slate-900 text-white py-16">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="text-center mb-12">
                        <div className="inline-flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full mb-4">
                            <Shield className="w-4 h-4" />
                            <span className="text-sm font-medium">Segurança Enterprise</span>
                        </div>
                        <h2 className="text-4xl font-bold mb-4">Proteção de Dados</h2>
                        <p className="text-lg text-slate-300 max-w-2xl mx-auto">
                            Segurança de nível empresarial para proteger seus dados
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {seguranca.map((item, idx) => (
                            <div key={idx} className="bg-white/10 rounded-lg p-4 backdrop-blur-sm">
                                <CheckCircle className="w-5 h-5 text-green-400 mb-2" />
                                <p className="text-sm text-white">{item}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* CTA Final */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-16">
                <div className="max-w-4xl mx-auto px-4 text-center">
                    <h2 className="text-4xl font-bold mb-4">Pronto para Modernizar?</h2>
                    <p className="text-xl text-blue-100 mb-8">
                        Sistema de produtividade já funcionando. 
                        Desenvolvimento rápido, custos reduzidos, tecnologia de ponta.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <a href="https://base44.com" target="_blank" rel="noopener noreferrer">
                            <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50">
                                Consultar Preços <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}