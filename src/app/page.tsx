import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Calculator, Check, ClipboardList } from "lucide-react";
import { AreaSolutionsTabs } from "@/components/marketing/AreaSolutionsTabs";
import { CommercialCta } from "@/components/marketing/CommercialCta";
import { JsonLd } from "@/components/seo/JsonLd";
import { Icon } from "@/components/ui/Icon";
import { createMetadata, organizationSchema, websiteSchema } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Consultoria de TI, Cloud, Dados e IA | Creativity",
  description: "A Creativity Tecnologia conecta infraestrutura, segurança, Microsoft 365, Azure, dados e automação. Consultoria B2B em Londrina, Paraná.",
});

const priorities = [
  { id: "infraestrutura-suporte", title: "Infraestrutura e gestão de TI", outcome: "Reduza paradas e planeje a evolução do ambiente.", icon: "server" },
  { id: "seguranca-continuidade", title: "Segurança e continuidade", outcome: "Proteja acessos, dados e rotinas críticas.", icon: "shield" },
  { id: "cloud-produtividade", title: "Cloud e Microsoft", outcome: "Dimensione recursos e licenças pelo uso real.", icon: "cloud" },
  { id: "dados-inteligencia", title: "Dados e Business Intelligence", outcome: "Consolide os indicadores que orientam a gestão.", icon: "barChart" },
  { id: "ia-automacao", title: "IA e automação", outcome: "Simplifique tarefas que tomam tempo da equipe.", icon: "sparkles" },
  { id: "software-integracoes", title: "Sistemas e integrações", outcome: "Conecte ferramentas e dê rastreabilidade ao trabalho.", icon: "network" },
] as const;

const phases = [
  { title: "Entender a operação", text: "Mapeamos riscos, ferramentas e processos para definir o primeiro problema a resolver." },
  { title: "Implantar com a equipe", text: "Desenhamos a solução, testamos os fluxos e preparamos quem vai usar e manter o ambiente." },
  { title: "Acompanhar e evoluir", text: "Revisamos adoção, custo e estabilidade para decidir o próximo passo." },
];

const tools = [
  { title: "Diagnóstico gratuito de TI", text: "Avalie a maturidade em segurança, processos e dados.", href: "/diagnostico", icon: ClipboardList },
  { title: "Calculadora de oportunidade", text: "Estime o custo de relatórios manuais e licenças ociosas.", href: "/calculadora", icon: Calculator },
];

export default function Home() {
  return (
    <>
      <section aria-labelledby="home-title" className="relative isolate flex min-h-[480px] items-center overflow-hidden bg-navy text-white lg:min-h-[610px]">
        <Image alt="" className="home-hero-image -z-20 object-cover" fill loading="eager" fetchPriority="high" sizes="100vw" src="/creativity-infraestrutura.webp" />
        <div className="home-hero-shade absolute inset-0 -z-10" />
        <div className="site-container py-10 md:py-20">
          <p className="site-kicker flex items-center gap-3 text-signal">
            <span className="h-px w-7 shrink-0 bg-signal" /> Creativity Tecnologia · Consultoria B2B
          </p>
          <h1 id="home-title" className="mt-5 max-w-[700px] text-4xl leading-[1.06] font-semibold min-[400px]:text-[2.625rem] sm:text-[3.5rem] lg:text-[4.5rem]">
            Da infraestrutura<br className="hidden sm:block" /> à inteligência.
          </h1>
          <p className="mt-6 max-w-[470px] text-base leading-7 text-white/90 sm:text-lg sm:leading-8">
            Conectamos infraestrutura, segurança, cloud e dados para sua empresa reduzir retrabalho, manter a operação funcionando e decidir com confiança.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className="site-button site-button-signal" data-analytics-event="hero_contact" href="/contato">
              Falar com um especialista <ArrowRight aria-hidden size={17} />
            </Link>
            <Link className="site-button site-button-outline" href="#solucoes">
              Explorar soluções <ArrowDown aria-hidden size={17} />
            </Link>
          </div>
        </div>
      </section>

      <div className="border-b border-line bg-white">
        <div className="site-container flex min-h-[76px] flex-wrap items-center gap-x-7 gap-y-3 py-4">
          <p className="text-xs font-semibold text-ink">Tecnologias do nosso portfólio</p>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-neutral-600 sm:gap-x-7">
            {["Microsoft 365", "Azure", "Power BI", "Microsoft Fabric", "Power Platform"].map((name) => <li key={name}>{name}</li>)}
          </ul>
        </div>
      </div>

      <section className="site-band bg-white" id="solucoes">
        <div className="site-container grid items-start gap-9 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
          <div>
            <p className="site-kicker text-blue-700">Soluções corporativas</p>
            <h2 className="site-title mt-4">Qual desafio sua empresa precisa resolver?</h2>
            <p className="mt-5 max-w-lg leading-7 text-neutral-600">Escolha por onde começar. A Creativity avalia o que você já usa e planeja a próxima melhoria com a sua equipe.</p>
            <Link className="site-text-link mt-6" href="/solucoes">
              Ver portfólio completo <ArrowRight aria-hidden size={16} />
            </Link>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {priorities.map(({ id, title, outcome, icon }) => (
              <li key={id}>
                <Link href={`/solucoes#${id}`} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-4 sm:gap-5 sm:py-5">
                  <span className="grid size-10 place-items-center rounded-md bg-mist text-blue-700"><Icon name={icon} /></span>
                  <span>
                    <span className="block font-semibold text-ink group-hover:text-blue-700">{title}</span>
                    <span className="mt-1 block text-sm leading-5 text-neutral-600">{outcome}</span>
                  </span>
                  <ArrowRight aria-hidden className="text-blue-700 transition-transform group-hover:translate-x-1" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="site-band bg-mist">
        <div className="site-container">
          <p className="site-kicker text-blue-700">Business Intelligence</p>
          <h2 className="site-title mt-4 max-w-3xl">O mesmo dado, decisões melhores em cada área.</h2>
          <p className="mt-5 max-w-2xl leading-7 text-neutral-700">Escolha uma área, troque a filial e o período e veja os indicadores mudarem juntos. O exemplo usa a base fictícia de uma distribuidora com três filiais.</p>
          <AreaSolutionsTabs />
          <div className="mt-7 flex flex-wrap gap-x-8 gap-y-4">
            <Link className="site-text-link" href="/solucoes/business-intelligence">Conhecer a solução de BI <ArrowRight aria-hidden size={16} /></Link>
            <Link className="site-text-link" href="/segmentos/agronegocio">Ver aplicação no agronegócio <ArrowRight aria-hidden size={16} /></Link>
            <Link className="site-text-link" href="/cases">Explorar outros cenários <ArrowRight aria-hidden size={16} /></Link>
          </div>
        </div>
      </section>

      <section className="site-band bg-white">
        <div className="site-container">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <div>
              <p className="site-kicker text-blue-700">Metodologia Creativity 360</p>
              <h2 className="site-title mt-4">Da primeira conversa à gestão da solução.</h2>
            </div>
            <p className="max-w-xl leading-7 text-neutral-600">Equipe técnica e gestores trabalham com prioridades em comum. Cada etapa deixa claro o que será entregue, quem participa e como a solução entra na rotina.</p>
          </div>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {phases.map(({ title, text }) => (
              <li className="border-t-2 border-line pt-5" key={title}>
                <Check aria-hidden className="text-blue-700" size={20} />
                <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-neutral-600">{text}</p>
              </li>
            ))}
          </ol>
          <Link className="site-text-link mt-8" href="/metodologia">Conhecer a metodologia <ArrowRight aria-hidden size={16} /></Link>
        </div>
      </section>

      <section className="site-band border-y border-line bg-mist">
        <div className="site-container grid gap-9 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <p className="site-kicker text-blue-700">Ferramentas de planejamento</p>
            <h2 className="site-title mt-4">Encontre a próxima prioridade.</h2>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {tools.map(({ title, text, href, icon: ItemIcon }) => (
              <li key={href}>
                <Link className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-5 sm:gap-5" href={href}>
                  <ItemIcon aria-hidden className="text-blue-700" size={23} />
                  <span><strong className="block">{title}</strong><span className="mt-1 block text-sm leading-5 text-neutral-600">{text}</span></span>
                  <ArrowRight aria-hidden className="text-blue-700 transition-transform group-hover:translate-x-1" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CommercialCta title="Vamos entender o seu ambiente de TI?" description="Conte o que está consumindo tempo, aumentando o custo ou colocando a operação em risco. A primeira conversa ajuda a definir por onde começar." />
      <JsonLd data={[organizationSchema(), websiteSchema()]} />
    </>
  );
}
