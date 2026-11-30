import type { Metadata } from "next";
import { MaturityDiagnostic } from "@/components/forms/MaturityDiagnostic";
import { PageIntro } from "@/components/ui/PageIntro";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Diagnóstico gratuito de maturidade em TI",
  description: "Avalie a maturidade da sua empresa em dados, cloud, segurança, Microsoft, BI, IA e automação.",
  path: "/diagnostico",
});

export default function DiagnosticPage() {
  return (
    <>
      <PageIntro items={[{ label: "Diagnóstico" }]} title="Diagnóstico gratuito de maturidade em TI" description="Responda a 12 perguntas e receba uma avaliação da situação atual com três prioridades para sua empresa." />
      <section className="site-band">
        <div className="site-container max-w-[1080px]"><MaturityDiagnostic /></div>
      </section>
    </>
  );
}
