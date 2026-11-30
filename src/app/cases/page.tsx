import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CommercialCta } from "@/components/marketing/CommercialCta";
import { PageIntro } from "@/components/ui/PageIntro";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Aplicações de tecnologia por setor",
  description: "Explore cenários demonstrativos de tecnologia, integração de dados e BI na indústria, na distribuição e no agronegócio.",
  path: "/cases",
});

const applications = [
  { segment: "Indústria", slug: "industrias", problem: "A diretoria recebe relatórios de produção e de vendas com regras e datas diferentes.", solution: "Definir um conjunto comum de indicadores, integrar as fontes e validar os números com os gestores.", outcome: "Acompanhar produção, perdas e margem com origem e atualização conhecidas." },
  { segment: "Distribuição", slug: "distribuidores", problem: "Estoque, crédito e margem são analisados em arquivos separados.", solution: "Conectar ERP e fontes autorizadas, com alertas para falta de produto e pedidos de maior risco.", outcome: "Priorizar reposição, negociar compras e revisar a carteira com mais contexto." },
  { segment: "Agronegócio", slug: "agronegocio", problem: "Comparações mensais escondem diferenças de safra, cultura e unidade.", solution: "Estruturar os dados por safra e relacionar informações comerciais, financeiras e de estoque.", outcome: "Acompanhar a margem e os recebíveis ao longo do ciclo agrícola." },
];

export default function ApplicationsPage() {
  return (
    <>
      <PageIntro items={[{ label: "Aplicações" }]} title="Como a tecnologia entra na rotina da empresa" description="Cada cenário descreve um desafio, uma abordagem e o benefício que pode orientar o projeto." />
      <section className="site-band">
        <div className="site-container">
          <p className="mb-6 text-sm text-neutral-700">Exemplos ilustrativos com situações e dados fictícios.</p>
          {applications.map(({ segment, slug, problem, solution, outcome }) => (
            <article className="grid gap-5 border-t border-line py-8 md:grid-cols-[0.65fr_1.35fr] md:gap-10" key={slug}>
              <div>
                <p className="site-kicker text-blue-700">Cenário demonstrativo</p>
                <h2 className="mt-2 text-2xl font-semibold">{segment}</h2>
                <Link className="site-text-link mt-3" href={`/segmentos/${slug}`}>Ver aplicações no setor <ArrowRight aria-hidden size={16} /></Link>
              </div>
              <dl className="grid gap-4 text-sm leading-6 text-neutral-700">
                <div><dt className="font-semibold text-ink">Desafio</dt><dd>{problem}</dd></div>
                <div><dt className="font-semibold text-ink">Abordagem</dt><dd>{solution}</dd></div>
                <div><dt className="font-semibold text-ink">Benefício esperado</dt><dd>{outcome}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      </section>
      <CommercialCta title="Qual desafio faz parte da sua rotina?" description="A Creativity pode avaliar as prioridades e os sistemas que já sustentam a sua empresa." />
    </>
  );
}

