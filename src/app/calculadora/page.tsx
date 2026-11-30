import type { Metadata } from "next";
import { OpportunityCalculator } from "@/components/forms/OpportunityCalculator";
import { PageIntro } from "@/components/ui/PageIntro";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Calculadora de oportunidade em TI",
  description: "Estime o custo mensal de relatórios manuais e licenças sem uso para identificar oportunidades de eficiência.",
  path: "/calculadora",
});

export default function CalculatorPage() {
  return (
    <>
      <PageIntro items={[{ label: "Calculadora" }]} title="Quanto custam os relatórios manuais e as licenças ociosas?" description="Simule o custo mensal dessas rotinas e contratos para avaliar o que vale revisar primeiro." />
      <section className="site-band">
        <div className="site-container"><OpportunityCalculator /></div>
      </section>
    </>
  );
}

