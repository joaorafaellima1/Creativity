import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Layers, ListChecks, Users } from "lucide-react";
import { CommercialCta } from "@/components/marketing/CommercialCta";
import { PageIntro } from "@/components/ui/PageIntro";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Sobre a Creativity Tecnologia",
  description: "Conheça a consultoria B2B da Creativity em Londrina, Paraná, e sua atuação em infraestrutura, segurança, Microsoft, dados e automação.",
  path: "/sobre",
});

const principles = [
  { title: "Prioridades combinadas com a gestão", text: "O trabalho começa com os riscos, custos e decisões que mais afetam a empresa. O escopo acompanha essas prioridades.", icon: ListChecks },
  { title: "Uma visão do ambiente inteiro", text: "Infraestrutura, licenças, segurança e dados são avaliados em conjunto para aproveitar o ambiente existente e planejar integrações.", icon: Layers },
  { title: "Adoção desde a implantação", text: "Usuários e responsáveis técnicos participam dos testes e recebem orientação para usar e manter o que foi entregue.", icon: Users },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro items={[{ label: "Sobre" }]} title="Creativity Tecnologia" description="Somos uma consultoria brasileira de TI, sediada em Londrina, Paraná. Ajudamos empresas a estruturar o que sustenta a operação e a usar a tecnologia para trabalhar e decidir melhor." />
      <section className="site-band">
        <div className="site-container grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <h2 className="site-title">O que orienta nosso trabalho</h2>
            <p className="mt-5 max-w-md leading-7 text-neutral-700">Da modernização de infraestrutura ao uso de dados e IA, definimos junto com o cliente o que precisa funcionar melhor e como acompanhar essa evolução.</p>
            <Link className="site-text-link mt-5" href="/metodologia">Conheça nosso método <ArrowRight aria-hidden size={16} /></Link>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {principles.map(({ title, text, icon: ItemIcon }) => (
              <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-5" key={title}>
                <ItemIcon aria-hidden className="mt-1 text-blue-700" size={22} />
                <div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-neutral-700">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <CommercialCta title="Conte o que sua empresa precisa resolver." description="A primeira conversa ajuda a definir o problema, quem deve participar e quais informações serão úteis para avaliar o projeto." />
    </>
  );
}
