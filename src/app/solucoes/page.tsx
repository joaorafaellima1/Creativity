import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { CommercialCta } from "@/components/marketing/CommercialCta";
import { PageIntro } from "@/components/ui/PageIntro";
import { Icon } from "@/components/ui/Icon";
import { getSolutionsByPillar, portfolioPillars } from "@/data/portfolio";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Soluções corporativas de TI",
  description: "Conheça os serviços da Creativity em infraestrutura, segurança, Microsoft 365, Azure, Power BI, IA, automação e desenvolvimento de sistemas.",
  path: "/solucoes",
});

const orderedPillars = [5, 2, 1, 0, 3, 4].map((index) => portfolioPillars[index]);

export default function SolutionsPage() {
  return (
    <>
      <PageIntro items={[{ label: "Soluções" }]} title="Soluções de TI para a realidade da sua empresa" description="Encontre apoio para modernizar o ambiente, proteger a operação, integrar sistemas ou decidir com dados mais confiáveis." />
      <div className="site-container py-10">
        <nav aria-label="Categorias de soluções">
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {orderedPillars.map((pillar) => (
              <li key={pillar.id}><Link className="site-text-link py-2" href={`#${pillar.id}`}>{pillar.name} <ArrowDown aria-hidden size={15} /></Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="site-container pb-16">
        {orderedPillars.map((pillar) => (
          <section className="grid items-start gap-6 border-t border-line py-9 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16 lg:py-12" id={pillar.id} key={pillar.id}>
            <div>
              <Icon name={pillar.icon} className="size-6 text-blue-700" />
              <h2 className="mt-4 text-2xl font-semibold sm:text-3xl">{pillar.name}</h2>
              <p className="mt-3 max-w-md leading-7 text-neutral-600">{pillar.description}</p>
              <p className="mt-3 max-w-md text-sm font-semibold leading-6 text-blue-700">{pillar.result}</p>
            </div>
            <ul className="divide-y divide-line">
              {getSolutionsByPillar(pillar).map((solution) => (
                <li key={solution.slug}>
                  <Link className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4" href={`/solucoes/${solution.slug}`}>
                    <span>
                      <span className="font-semibold group-hover:text-blue-700">{solution.name}</span>
                      <span className="mt-1 block text-sm leading-6 text-neutral-600">{solution.summary}</span>
                    </span>
                    <ArrowRight aria-hidden className="text-blue-700 transition-transform group-hover:translate-x-1" size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <CommercialCta title="Qual solução deve vir primeiro?" description="Podemos ajudar a avaliar o impacto, os riscos e o que já existe no seu ambiente antes de definir um projeto." />
    </>
  );
}
