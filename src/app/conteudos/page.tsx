import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/ui/PageIntro";
import { publishedArticles, readingMinutes } from "@/data/articles";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...createMetadata({
    title: "Conteúdos sobre tecnologia, dados e IA",
    description: "Artigos da Creativity sobre BI, IA, Microsoft 365, Azure, segurança, automação e agronegócio.",
    path: "/conteudos",
  }),
  ...(publishedArticles.length === 0 ? { robots: { index: false, follow: true } } : {}),
};

export default function ContentsPage() {
  return (
    <>
      <PageIntro items={[{ label: "Conteúdos" }]} title="Tecnologia na prática" description="Leituras para quem precisa avaliar custo, risco e adoção antes de contratar ou ampliar uma solução de TI." />
      <section className="site-band">
        <div className="site-container">
          {publishedArticles.length > 0 ? (
            <>
              <h2 className="mb-6 text-2xl font-semibold">Artigos</h2>
              <ul className="divide-y divide-line border-y border-line">
                {publishedArticles.map((article) => (
                  <li key={article.slug}>
                    <Link className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-6 md:grid-cols-[0.35fr_1fr_auto]" href={`/conteudos/${article.slug}`}>
                      <span className="text-sm font-semibold text-blue-700 max-md:col-span-2">{article.category}<span className="mt-1 block text-xs font-normal text-neutral-600">{readingMinutes(article)} min de leitura</span></span>
                      <div>
                        <h3 className="text-xl font-semibold group-hover:text-blue-700">{article.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-neutral-700">{article.description}</p>
                      </div>
                      <ArrowRight aria-hidden className="text-blue-700 transition-transform group-hover:translate-x-1" size={18} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold">Os primeiros artigos estão em preparação</h2>
              <p className="mt-4 leading-7 text-neutral-700">Enquanto isso, você pode avaliar o cenário da sua empresa com as ferramentas gratuitas da Creativity.</p>
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                <Link className="site-text-link" href="/diagnostico">Fazer o diagnóstico gratuito <ArrowRight aria-hidden size={16} /></Link>
                <Link className="site-text-link" href="/calculadora">Usar a calculadora de oportunidade <ArrowRight aria-hidden size={16} /></Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
