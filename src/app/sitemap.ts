import type { MetadataRoute } from "next";
import { publishedArticles } from "@/data/articles";
import { portfolioSolutions } from "@/data/portfolio";
import { segments } from "@/data/segments";
import { absoluteUrl } from "@/lib/format";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["", "/solucoes", "/segmentos", "/metodologia", "/cases", "/diagnostico", "/calculadora", ...(publishedArticles.length ? ["/conteudos"] : []), "/sobre", "/contato", "/politica-de-privacidade", "/politica-de-cookies", "/termos-de-uso"];
  const dynamicRoutes = [
    ...portfolioSolutions.map((solution) => `/solucoes/${solution.slug}`),
    ...segments.map((segment) => `/segmentos/${segment.slug}`),
    ...publishedArticles.map((article) => `/conteudos/${article.slug}`),
  ];
  return [...staticRoutes, ...dynamicRoutes].map((path) => ({ url: absoluteUrl(path || "/") }));
}

