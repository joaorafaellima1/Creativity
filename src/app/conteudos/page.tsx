import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/ui/PageIntro";
import { articles } from "@/data/articles";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Conteúdos sobre tecnologia, dados e IA",
  description: "Artigos da Creativity sobre BI, IA, Microsoft 365, Azure, segurança, automação e agronegócio.",
  path: "/conteudos",
});

export default function ContentsPage() {
  return (
    <>
      <PageIntro items={[{ label: "Conteúdos" }]} title="Tecnologia na prática" description="Leituras para quem precisa avaliar custo, risco e adoção antes de contratar ou ampliar uma solução de TI." />
      <section className="site-band">
        <div className="site-container">
          <h2 className="mb-6 text-2xl font-semibold">Artigos</h2>
          <ul className="divide-y divide-line border-y border-line">
            {articles.map((article) => (
              <li key={article.slug}>
                <Link className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-6 md:grid-cols-[0.35fr_1fr_auto]" href={`/conteudos/${article.slug}`}>
                  <span className="text-sm font-semibold text-blue-700 max-md:col-span-2">{article.category}<span className="mt-1 block text-xs font-normal text-neutral-600">{article.status}</span></span>
                  <div>
                    <h3 className="text-xl font-semibold group-hover:text-blue-700">{article.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-neutral-700">{article.description}</p>
                  </div>
                  <ArrowRight aria-hidden className="text-blue-700 transition-transform group-hover:translate-x-1" size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

