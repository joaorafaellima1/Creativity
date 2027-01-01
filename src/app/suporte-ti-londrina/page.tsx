import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, MessageCircle, Plus } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageIntro } from "@/components/ui/PageIntro";
import { company, createWhatsappUrl } from "@/config/company";
import { breadcrumbSchema, createMetadata, faqSchema, serviceSchema } from "@/lib/seo";

const path = "/suporte-ti-londrina";
const title = "Suporte de TI para empresas em Londrina";
const description = "Suporte de TI para empresas em Londrina e região: computadores, Microsoft 365, rede, backup e segurança. Conte o problema no WhatsApp e receba uma proposta.";

export const metadata: Metadata = createMetadata({ title, description, path });

const whatsapp = createWhatsappUrl("Olá! Preciso de suporte de TI para a minha empresa em Londrina ou região.");

const services = [
  { title: "Computadores e notebooks", text: "Máquina lenta, troca de equipamento, preparação para quem está entrando na empresa." },
  { title: "E-mail e Microsoft 365", text: "Contas, licenças, acessos, Teams, arquivos no OneDrive e no SharePoint." },
  { title: "Rede e servidores", text: "Internet e Wi-Fi da empresa, servidor de arquivos e equipamentos de rede." },
  { title: "Backup", text: "Cópia fora da empresa e teste de recuperação, para saber se o arquivo volta mesmo." },
  { title: "Segurança e acessos", text: "Verificação em duas etapas, antivírus e bloqueio do acesso de quem saiu." },
  { title: "Compra de equipamentos", text: "Notebook, monitor, impressora e licença orçados junto com a instalação." },
];

const steps = [
  { title: "Você conta o que está acontecendo", text: "Pelo WhatsApp: o problema, quantos computadores a empresa tem e a cidade." },
  { title: "Nós avaliamos", text: "Fazemos as perguntas que faltam e dizemos o que precisa ser resolvido primeiro." },
  { title: "Você recebe a proposta", text: "Com o que será feito, prazo e preço por escrito. Nada começa sem a sua aprovação." },
];

const faqs = [
  { question: "Quanto custa o suporte de TI?", answer: "Depende da quantidade de computadores e do que a empresa precisa. O preço vai por escrito na proposta, antes de qualquer serviço." },
  { question: "Vocês atendem fora de Londrina?", answer: "Sim. Atendemos também Cambé, Ibiporã, Rolândia, Arapongas e empresas de outras cidades. A proposta define o que é feito a distância e o que é feito na empresa." },
  { question: "Já tenho alguém de TI. Ainda faz sentido?", answer: "Pode fazer. O suporte complementa a sua equipe, assume uma parte combinada, como backup ou Microsoft 365, ou ajuda em um projeto específico." },
  { question: "Atendem pessoa física?", answer: "Não. O atendimento é para empresas com CNPJ." },
];

export default function SuporteLondrinaPage() {
  return (
    <>
      <PageIntro items={[{ label: "Suporte de TI em Londrina" }]} title={title} description="Computador parado, e-mail com problema, rede lenta ou backup que ninguém confere? Conte o que está acontecendo e receba uma proposta com prazo e preço por escrito.">
        <a className="site-button" data-analytics-event="support_whatsapp_click" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden size={17} /> Pedir suporte no WhatsApp</a>
        <span className="self-center text-sm text-neutral-700">{company.phoneDisplay}</span>
      </PageIntro>

      <section className="site-band">
        <div className="site-container">
          <h2 className="text-2xl font-semibold sm:text-3xl">O que o nosso suporte de TI resolve</h2>
          <ul className="mt-6 grid gap-x-12 border-t border-line md:grid-cols-2">
            {services.map((item) => (
              <li className="flex gap-3 border-b border-line py-5" key={item.title}>
                <Check aria-hidden className="mt-1 shrink-0 text-blue-700" size={18} />
                <div><h3 className="font-semibold">{item.title}</h3><p className="mt-1 leading-7 text-neutral-700">{item.text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="site-band border-y border-line bg-mist">
        <div className="site-container">
          <h2 className="text-2xl font-semibold sm:text-3xl">Como funciona</h2>
          <ol className="mt-6 grid gap-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <li className="border-t-2 border-blue-700 pt-4" key={step.title}>
                <h3 className="font-semibold">{index + 1}. {step.title}</h3>
                <p className="mt-2 leading-7 text-neutral-700">{step.text}</p>
              </li>
            ))}
          </ol>
          <a className="site-button mt-8" data-analytics-event="support_whatsapp_click" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden size={17} /> Contar o meu problema</a>
        </div>
      </section>

      <section className="site-band">
        <div className="site-container grid gap-10 lg:grid-cols-[0.84fr_1.16fr] lg:gap-20">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Uma empresa de TI de Londrina</h2>
            <p className="mt-4 max-w-xl leading-7 text-neutral-700">A Creativity é de Londrina e cuida da TI de empresas: suporte, equipamentos, nuvem, segurança e painéis de gestão. CNPJ {company.cnpj}.</p>
            <Link className="site-text-link mt-5" href="/diagnostico">Não sabe por onde começar? Responda a 12 perguntas <ArrowRight aria-hidden size={16} /></Link>
          </div>
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Perguntas frequentes</h2>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {faqs.map(({ question, answer }) => (
                <details className="group" key={question}>
                  <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-3 font-semibold">
                    {question}<Plus aria-hidden className="shrink-0 text-blue-700 transition-transform group-open:rotate-45" size={18} />
                  </summary>
                  <p className="pb-4 text-sm leading-7 text-neutral-700">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <JsonLd data={[
        serviceSchema(title, description, path),
        faqSchema(faqs),
        breadcrumbSchema([{ name: "Início", path: "/" }, { name: "Suporte de TI em Londrina", path }]),
      ]} />
    </>
  );
}
