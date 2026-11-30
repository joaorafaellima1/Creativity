import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CommercialCta } from "@/components/marketing/CommercialCta";
import { Icon } from "@/components/ui/Icon";
import { PageIntro } from "@/components/ui/PageIntro";
import { segments } from "@/data/segments";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Tecnologia por setor",
  description: "Conheça aplicações de tecnologia, governança de TI, dados e BI no agronegócio, na distribuição, na indústria e em empresas de serviços.",
  path: "/segmentos",
});

export default function SegmentsPage() {
  return (
    <>
      <PageIntro items={[{ label: "Segmentos" }]} title="Tecnologia que acompanha a sua operação" description="Da safra ao chão de fábrica, cada setor tem processos, riscos e decisões diferentes. Veja onde infraestrutura, sistemas e dados podem ajudar." />
      <section className="site-band">
        <div className="site-container">
          <h2 className="mb-7 text-2xl font-semibold">Setores atendidos</h2>
          <ul className="divide-y divide-line border-y border-line">
            {segments.map((segment) => (
              <li className="grid gap-4 py-6 md:grid-cols-[0.7fr_1.3fr] md:items-center md:gap-10" key={segment.slug}>
                <h3 className="flex items-center gap-3 text-xl font-semibold"><Icon className="size-5 shrink-0 text-blue-700" name={segment.icon} />{segment.name}</h3>
                <div>
                  <p className="max-w-xl leading-7 text-neutral-700">{segment.description}</p>
                  <Link className="site-text-link mt-3" href={`/segmentos/${segment.slug}`}>Explorar {segment.name.toLowerCase()} <ArrowRight aria-hidden size={16} /></Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CommercialCta title="Qual é a prioridade da sua operação?" description="Conte como a sua equipe trabalha e onde precisa de mais controle ou visibilidade." />
    </>
  );
}

