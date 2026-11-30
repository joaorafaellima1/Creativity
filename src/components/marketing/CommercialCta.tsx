import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/config/company";

export function CommercialCta({ title, description }: { title: string; description: string }) {
  return (
    <section className="site-band bg-navy text-white">
      <div className="site-container flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="site-title max-w-3xl">{title}</h2>
          <p className="mt-4 max-w-xl leading-7 text-white/80">{description}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-3 lg:flex-col">
          <Link className="site-button site-button-signal" data-analytics-event="commercial_cta" href="/contato">
            Falar com um especialista <ArrowRight aria-hidden size={17} />
          </Link>
          <a className="site-button site-button-outline" data-analytics-event="whatsapp_click" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden size={17} /> Conversar no WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
