import type { Metadata } from "next";
import { MICROSOFT_SERVICE } from "@/lib/store/cloud-labels";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, MessageCircle, Plus } from "lucide-react";
import { AreaSolutionsTabs } from "@/components/marketing/AreaSolutionsTabs";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageIntro } from "@/components/ui/PageIntro";
import { createWhatsappUrl } from "@/config/company";
import { getPortfolioSolution, portfolioSolutions } from "@/data/portfolio";
import { breadcrumbSchema, createMetadata, faqSchema, serviceSchema } from "@/lib/seo";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return portfolioSolutions.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const solution = getPortfolioSolution((await params).slug);
  return solution ? createMetadata({
    title: solution.seoTitle,
    description: solution.seoDescription,
    path: `/solucoes/${solution.slug}`,
  }) : {};
}

export default async function SolutionPage({ params }: PageProps) {
  const solution = getPortfolioSolution((await params).slug);
  if (!solution) notFound();

  const path = `/solucoes/${solution.slug}`;
  const whatsapp = createWhatsappUrl(`Olá, gostaria de conversar sobre ${solution.name} para minha empresa.`);
  const licensing = solution.slug === "microsoft-365" || solution.slug === "microsoft-azure";
  const related = solution.related.flatMap((slug) => {
    const item = getPortfolioSolution(slug);
    return item ? [item] : [];
  });

  return (
    <>
      <PageIntro items={[{ label: "Soluções", href: "/solucoes" }, { label: solution.shortName }]} title={solution.headline} description={solution.summary}>
        <a className="site-button" data-analytics-event="solution_whatsapp_click" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden size={17} /> Conversar sobre esta solução</a>
      </PageIntro>

      <section className="site-band">
        <div className="site-container grid gap-10 lg:grid-cols-[0.84fr_1.16fr] lg:gap-20">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Quando procurar esta solução</h2>
            <p className="mt-4 max-w-xl leading-7 text-neutral-700">{solution.problem}</p>
            <ul className="mt-5 space-y-3 text-sm leading-6 text-neutral-700">
              {solution.impacts.map((item) => <li className="border-l-2 border-line pl-3" key={item}>{item}</li>)}
            </ul>
          </div>
          <ListBlock title="Benefícios esperados" items={solution.outcomes} />
        </div>
      </section>

      {solution.slug === "business-intelligence" && (
        <section className="site-band border-t border-line bg-mist">
          <div className="site-container">
            <h2 className="text-2xl font-semibold sm:text-3xl">Veja como um painel responde</h2>
            <p className="mt-4 max-w-2xl leading-7 text-neutral-700">Escolha uma área, troque a filial e o período. Todos os números vêm da mesma base fictícia de uma distribuidora com três filiais.</p>
            <AreaSolutionsTabs />
          </div>
        </section>
      )}

      <section className="site-band border-y border-line bg-mist">
        <div className="site-container grid gap-10 lg:grid-cols-2 lg:gap-20">
          <ListBlock title="O que podemos entregar" items={solution.deliverables} />
          <ListBlock title="Aplicações na empresa" items={solution.applications} />
        </div>
      </section>

      <section className="site-band">
        <div className="site-container grid items-start gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Tecnologias e governança</h2>
            <p className="mt-4 max-w-xl leading-7 text-neutral-700">{solution.governance}</p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {solution.technologies.map((technology) => <li className="rounded-md bg-mist px-3 py-2 text-sm text-blue-900" key={technology}>{technology}</li>)}
            </ul>
            {licensing && <Link className="site-text-link mt-6" href={`/loja/nuvem?servico=${encodeURIComponent(MICROSOFT_SERVICE)}`}>Ver licenças e preços na loja <ArrowRight aria-hidden size={16} /></Link>}
            <Link className="site-text-link mt-6 block" href="/metodologia">Conhecer o processo de implantação <ArrowRight aria-hidden size={16} className="inline" /></Link>
          </div>
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Perguntas frequentes</h2>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {solution.faqs.map(({ question, answer }) => (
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

      <section className="border-y border-line bg-mist py-12">
        <div className="site-container">
          <h2 className="text-xl font-semibold">Soluções relacionadas</h2>
          <ul className="mt-5 grid gap-x-8 gap-y-3 md:grid-cols-3">
            {related.map((item) => (
              <li key={item.slug}><Link className="site-text-link py-2" href={`/solucoes/${item.slug}`}>{item.name}<ArrowRight aria-hidden size={16} /></Link></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-navy py-12 text-white">
        <div className="site-container flex flex-wrap items-center justify-between gap-5">
          <h2 className="text-2xl font-semibold">Quer avaliar a solução para o seu ambiente?</h2>
          <a className="site-button site-button-signal" href={whatsapp} target="_blank" rel="noopener noreferrer" data-analytics-event="solution_whatsapp_click"><MessageCircle aria-hidden size={17} /> Conversar no WhatsApp</a>
        </div>
      </section>

      <JsonLd data={[
        serviceSchema(solution.name, solution.seoDescription, path),
        faqSchema(solution.faqs),
        breadcrumbSchema([{ name: "Início", path: "/" }, { name: "Soluções", path: "/solucoes" }, { name: solution.name, path }]),
      ]} />
    </>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {items.map((item) => <li className="flex gap-3 py-3 leading-6 text-neutral-700" key={item}><Check aria-hidden className="mt-0.5 shrink-0 text-blue-700" size={18} />{item}</li>)}
      </ul>
    </div>
  );
}
