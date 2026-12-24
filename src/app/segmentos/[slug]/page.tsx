import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MessageCircle } from "lucide-react";
import { BiPanel } from "@/components/bi/BiPanel";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageIntro } from "@/components/ui/PageIntro";
import { createWhatsappUrl } from "@/config/company";
import { getSegmentBySlug, segments } from "@/data/segments";
import { breadcrumbSchema, createMetadata, serviceSchema } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return segments.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const segment = getSegmentBySlug((await params).slug);
  return segment ? createMetadata({
    title: `Tecnologia para ${segment.name}`,
    description: segment.description,
    path: `/segmentos/${segment.slug}`,
  }) : {};
}

export default async function SegmentPage({ params }: Props) {
  const segment = getSegmentBySlug((await params).slug);
  if (!segment) notFound();

  const path = `/segmentos/${segment.slug}`;
  const whatsapp = createWhatsappUrl(`Olá, gostaria de conversar sobre soluções de tecnologia para ${segment.name}.`);

  return (
    <>
      <PageIntro items={[{ label: "Segmentos", href: "/segmentos" }, { label: segment.name }]} title={segment.headline} description={segment.description}>
        <a className="site-button" data-analytics-event="segment_whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden size={17} /> Falar sobre este setor</a>
      </PageIntro>
      <section className="site-band">
        <div className="site-container grid gap-10 lg:grid-cols-2 lg:gap-20">
          <SegmentList title="O que vale acompanhar" items={segment.priorities} />
          <SegmentList title="Onde a tecnologia pode ajudar" items={segment.opportunities} />
        </div>
      </section>
      <section className="site-band border-y border-line bg-mist">
        <div className="site-container">
          <h2 className="text-2xl font-semibold sm:text-3xl">Exemplo de painel para a gestão</h2>
          <p className="mt-3 max-w-2xl leading-7 text-neutral-700">Troque a filial e o período para ver os indicadores mudarem juntos. Os dados são fictícios.</p>
          <div className="mt-6"><BiPanel panelKey={segment.dashboardKey} title={segment.name} /></div>
        </div>
      </section>
      <section className="bg-navy py-12 text-white">
        <div className="site-container flex flex-wrap items-center justify-between gap-5">
          <h2 className="text-2xl font-semibold">Por onde sua empresa pode começar?</h2>
          <Link className="site-button site-button-signal" href="/diagnostico">Avaliar a maturidade de TI <ArrowRight aria-hidden size={17} /></Link>
        </div>
      </section>
      <JsonLd data={[
        serviceSchema(`Tecnologia para ${segment.name}`, segment.description, path),
        breadcrumbSchema([{ name: "Início", path: "/" }, { name: "Segmentos", path: "/segmentos" }, { name: segment.name, path }]),
      ]} />
    </>
  );
}

function SegmentList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {items.map((item) => <li className="py-3 text-sm leading-7 text-neutral-700" key={item}>{item}</li>)}
      </ul>
    </div>
  );
}

