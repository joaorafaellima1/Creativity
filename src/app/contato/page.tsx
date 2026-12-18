import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { ContactForm } from "@/components/forms/ContactForm";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { company, whatsappUrl } from "@/config/company";
import { createMetadata, localBusinessSchema } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Contato comercial",
  description: "Fale com a Creativity Tecnologia em Londrina sobre infraestrutura, segurança, Microsoft, dados, BI e automação.",
  path: "/contato",
});

export default function ContactPage() {
  return (
    <section className="site-band bg-mist">
      <div className="site-container">
        <Breadcrumbs items={[{ label: "Contato" }]} />
        <div className="grid items-start gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <p className="site-kicker text-blue-700">Atendimento comercial</p>
            <h1 className="site-title mt-4">Vamos conversar sobre a sua TI?</h1>
            <p className="mt-5 max-w-md leading-7 text-neutral-700">Compartilhe o cenário da sua empresa. A Creativity ajuda a identificar as prioridades e avaliar que tipo de apoio faz sentido.</p>
            <ul className="mt-8 grid gap-4 border-t border-line pt-6 text-sm">
              <li><a className="site-text-link" data-analytics-event="contact_whatsapp_click" href={whatsappUrl} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden size={19} /> WhatsApp {company.phoneDisplay}</a></li>
              <li><a className="site-text-link break-all" href={`mailto:${company.email}`} data-analytics-event="contact_page_email"><Mail aria-hidden size={19} /> {company.email}</a></li>
              <li className="flex items-center gap-2 text-neutral-700"><MapPin aria-hidden size={19} /> {company.city}, {company.state}</li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </div>
      <JsonLd data={localBusinessSchema()} />
    </section>
  );
}

