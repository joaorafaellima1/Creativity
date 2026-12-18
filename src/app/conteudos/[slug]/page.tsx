import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageIntro } from "@/components/ui/PageIntro";
import { getArticleBySlug, publishedArticles, readingMinutes } from "@/data/articles";
import { breadcrumbSchema, createMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return publishedArticles.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = getArticleBySlug((await params).slug);
  if (!article) return {};
  return createMetadata({ title: article.title, description: article.description, path: `/conteudos/${article.slug}` });
}

export default async function ArticlePage({ params }: Props) {
  const article = getArticleBySlug((await params).slug);
  if (!article) notFound();
  return (
    <article>
      <PageIntro items={[{ label: "Conteúdos", href: "/conteudos" }, { label: article.category }]} title={article.title} description={article.description}>
        <p className="text-sm text-blue-900">{readingMinutes(article)} min de leitura</p>
      </PageIntro>
      <div className="site-container site-band max-w-[820px]">
        <div className="grid gap-9">
          {article.sections.map(({ heading, paragraphs }) => (
            <section key={heading}>
              <h2 className="text-2xl font-semibold">{heading}</h2>
              {paragraphs.map((paragraph) => <p className="mt-4 leading-8 text-neutral-700" key={paragraph}>{paragraph}</p>)}
            </section>
          ))}
        </div>
        <div className="mt-10 border-t border-line pt-6">
          <Link className="site-text-link" href="/contato">Falar com um especialista <ArrowRight aria-hidden size={16} /></Link>
        </div>
      </div>
      <JsonLd data={breadcrumbSchema([{ name: "Início", path: "/" }, { name: "Conteúdos", path: "/conteudos" }, { name: article.title, path: `/conteudos/${article.slug}` }])} />
    </article>
  );
}

