import Link from "next/link";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { CookieSettingsButton } from "@/components/layout/CookieConsent";
import { company, whatsappUrl } from "@/config/company";
import { hasPublishedArticles } from "@/data/articles";
import { legalNavigation } from "@/data/navigation";
import { collectionPath, storeCollections } from "@/lib/store/collections.mjs";

const storeEnabled = process.env.NEXT_PUBLIC_STORE_ENABLED === "true";

const navigation = [
  { title: "Conheça a Creativity", links: [
    ["Soluções", "/solucoes"], ["Segmentos", "/segmentos"], ["Metodologia", "/metodologia"],
    ["Aplicações", "/cases"], ...(hasPublishedArticles ? [["Conteúdos", "/conteudos"]] : []), ["Sobre", "/sobre"],
  ] },
  { title: "Planeje sua TI", links: [
    ["Suporte de TI em Londrina", "/suporte-ti-londrina"], ["Diagnóstico gratuito", "/diagnostico"], ["Calculadora de oportunidade", "/calculadora"], ["Falar com um especialista", "/contato"],
  ] },
  ...(storeEnabled ? [{ title: "Compre para a empresa", links: storeCollections.map((collection) => [collection.label, collectionPath(collection)]) }] : []),
];

export function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="site-container py-12 sm:py-16">
        <div className={`grid gap-x-8 gap-y-10 sm:grid-cols-2 ${storeEnabled ? "lg:grid-cols-[1fr_1fr_1fr_1fr_1.15fr]" : "lg:grid-cols-[1.05fr_1fr_1fr_1.15fr]"}`}>
          <div>
            <Logo tone="light" />
            <p className="mt-4 max-w-60 text-sm leading-6 text-white/70">Consultoria em tecnologia para empresas.</p>
          </div>
          {navigation.map(({ title, links }) => (
            <div key={title}>
              <p className="text-sm font-semibold">{title}</p>
              <ul className="mt-3 grid gap-2 text-sm text-white/75">
                {links.map(([label, href]) => <li key={href}><Link className="inline-block py-1 hover:text-white hover:underline" href={href}>{label}</Link></li>)}
              </ul>
            </div>
          ))}
          <div>
            <p className="text-sm font-semibold">Canais de atendimento</p>
            <ul className="mt-4 grid gap-4 text-sm text-white/75">
              <li><a className="inline-flex items-center gap-2 hover:underline" href={whatsappUrl} target="_blank" rel="noopener noreferrer" data-analytics-event="footer_whatsapp"><MessageCircle aria-hidden size={16} className="shrink-0" />{company.phoneDisplay}</a></li>
              <li><a className="inline-flex items-center gap-2 break-all hover:underline" href={`mailto:${company.email}`} data-analytics-event="footer_email"><Mail aria-hidden size={16} className="shrink-0" />{company.email}</a></li>
              <li className="flex items-center gap-2"><MapPin aria-hidden size={16} className="shrink-0" />{company.city}, {company.state}</li>
              <li className="flex gap-4">
                <a className="hover:text-white hover:underline" href={company.instagram} target="_blank" rel="noopener noreferrer" data-analytics-event="footer_instagram">Instagram</a>
                <a className="hover:text-white hover:underline" href={company.linkedin} target="_blank" rel="noopener noreferrer" data-analytics-event="footer_linkedin">LinkedIn</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 grid gap-4 border-t border-white/20 pt-5 text-xs leading-5 text-white/70 lg:flex lg:justify-between">
          <p>© {new Date().getFullYear()} {company.legalName}{company.cnpj ? ` · CNPJ ${company.cnpj}` : ""}</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {legalNavigation.map(({ label, href }) => <li key={href}><Link className="inline-block py-1 hover:text-white hover:underline" href={href}>{label}</Link></li>)}
            <li><CookieSettingsButton /></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
