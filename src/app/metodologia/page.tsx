import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageIntro } from "@/components/ui/PageIntro";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Metodologia Creativity 360",
  description: "Saiba como a Creativity conduz diagnóstico, estratégia, implantação, adoção, gestão e evolução dos projetos de TI.",
  path: "/metodologia",
});

const stages = [
  { title: "Diagnóstico", action: "Mapeamos sistemas, processos, custos e riscos com a equipe responsável.", outcome: "Lista dos problemas que exigem ação." },
  { title: "Estratégia", action: "Definimos escopo, responsáveis, arquitetura e critérios de sucesso.", outcome: "Plano priorizado com as dependências do projeto." },
  { title: "Implementação", action: "Configuramos e integramos o ambiente, com testes antes da entrada em operação.", outcome: "Solução validada e documentada." },
  { title: "Adoção", action: "Orientamos usuários e equipe técnica nas novas rotinas.", outcome: "Equipe preparada para usar e manter a solução." },
  { title: "Gestão", action: "Acompanhamos uso, estabilidade, segurança e custo conforme o escopo.", outcome: "Indicadores e responsabilidades definidos." },
  { title: "Evolução", action: "Revisamos o resultado e as necessidades com a gestão.", outcome: "Próximo ciclo de melhorias priorizado." },
];

export default function MethodologyPage() {
  return (
    <>
      <PageIntro items={[{ label: "Como trabalhamos" }]} title="Metodologia Creativity 360" description="O trabalho parte das prioridades da empresa e acompanha a solução até a adoção e os próximos ciclos de melhoria." />
      <section className="site-band">
        <div className="site-container">
          <h2 className="mb-6 text-2xl font-semibold">Etapas do projeto</h2>
          <ol className="divide-y divide-line border-y border-line">
            {stages.map(({ title, action, outcome }, index) => (
              <li className="grid gap-4 py-6 md:grid-cols-[0.55fr_1fr_0.85fr] md:gap-8" key={title}>
                <h3 className="flex items-baseline gap-3 text-lg font-semibold"><span className="text-sm text-blue-700">{index + 1}.</span>{title}</h3>
                <p className="leading-7 text-neutral-700">{action}</p>
                <p className="text-sm leading-7 text-blue-800">Entrega: {outcome}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="bg-navy py-12 text-white">
        <div className="site-container flex flex-wrap items-center justify-between gap-5">
          <h2 className="text-2xl font-semibold">Comece avaliando seu ambiente.</h2>
          <Link className="site-button site-button-signal" href="/diagnostico">Fazer diagnóstico gratuito <ArrowRight aria-hidden size={17} /></Link>
        </div>
      </section>
    </>
  );
}

