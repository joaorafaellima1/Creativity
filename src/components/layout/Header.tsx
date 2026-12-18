"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { useRef, useState } from "react";
import { Logo } from "@/components/layout/Logo";
import { Icon } from "@/components/ui/Icon";
import { hasPublishedArticles } from "@/data/articles";
import { portfolioPillars } from "@/data/portfolio";

const storeEnabled = process.env.NEXT_PUBLIC_STORE_ENABLED === "true";

const links = [
  ...(storeEnabled ? [["Loja", "/loja"]] : []),
  ["Segmentos", "/segmentos"], ["Metodologia", "/metodologia"],
  ...(hasPublishedArticles ? [["Conteúdos", "/conteudos"]] : []), ["Sobre", "/sobre"],
];

export function Header() {
  const pathname = usePathname();
  return <Navigation key={pathname} pathname={pathname} />;
}

function Navigation({ pathname }: { pathname: string }) {
  const [solutionsOpen, setSolutionsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const solutionsButton = useRef<HTMLButtonElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const current = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white" onKeyDown={(event) => {
      if (event.key !== "Escape") return;
      if (mobileOpen) {
        setMobileOpen(false);
        mobileButton.current?.focus();
      } else if (solutionsOpen) {
        setSolutionsOpen(false);
        solutionsButton.current?.focus();
      }
    }}>
      <div className="site-container flex h-[72px] items-center justify-between gap-5">
        <Logo priority />
        <nav aria-label="Menu principal" className="hidden items-center gap-2 lg:flex">
          <div onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setSolutionsOpen(false);
          }}>
            <button aria-controls="desktop-solutions" aria-expanded={solutionsOpen} className={`header-link flex cursor-pointer items-center gap-1.5 ${current("/solucoes") ? "bg-mist text-blue-700" : ""}`} onClick={() => setSolutionsOpen(!solutionsOpen)} ref={solutionsButton} type="button">
              Soluções <ChevronDown aria-hidden size={15} className={solutionsOpen ? "rotate-180" : ""} />
            </button>
            <div className="absolute inset-x-0 top-full border-y border-line bg-white shadow-xl" id="desktop-solutions" hidden={!solutionsOpen}>
              <div className="site-container grid grid-cols-3 gap-x-7 gap-y-2 py-6">
                {portfolioPillars.map((pillar) => (
                  <Link className="flex items-center gap-3 rounded-md px-3 py-4 text-sm font-semibold hover:bg-mist" href={`/solucoes#${pillar.id}`} key={pillar.id} onClick={() => setSolutionsOpen(false)}>
                    <Icon className="size-5 shrink-0 text-blue-700" name={pillar.icon} /> {pillar.name}
                  </Link>
                ))}
                <Link className="site-text-link col-span-3 mt-3 ml-3" href="/solucoes" onClick={() => setSolutionsOpen(false)}>
                  Ver todas as soluções <ArrowRight aria-hidden size={16} />
                </Link>
              </div>
            </div>
          </div>
          {links.map(([label, href]) => (
            <Link aria-current={current(href) ? "page" : undefined} className={`header-link ${current(href) ? "bg-mist text-blue-700" : ""}`} href={href} key={href}>{label}</Link>
          ))}
        </nav>

        <Link className="site-button hidden lg:inline-flex" data-analytics-event="header_contact_click" href="/contato">
          Falar com um especialista <ArrowRight aria-hidden size={16} />
        </Link>
        <button aria-controls="mobile-navigation" aria-expanded={mobileOpen} aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-md border border-line lg:hidden" onClick={() => setMobileOpen(!mobileOpen)} ref={mobileButton} type="button">
          {mobileOpen ? <X aria-hidden size={20} /> : <Menu aria-hidden size={20} />}
        </button>
      </div>

      <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto border-b border-line bg-white shadow-xl lg:hidden" id="mobile-navigation" hidden={!mobileOpen}>
        <nav aria-label="Menu móvel" className="site-container grid gap-2 py-4">
          <Link className="mobile-link" href="/solucoes" onClick={() => setMobileOpen(false)}>Soluções</Link>
          <ul aria-label="Áreas de solução" className="mb-2 grid gap-1 border-l border-line pl-3">
            {portfolioPillars.map((pillar) => (
              <li key={pillar.id}>
                <Link className="flex min-h-11 items-center gap-3 rounded-md px-3 text-[0.9375rem] text-neutral-700 hover:bg-mist hover:text-blue-700" href={`/solucoes#${pillar.id}`} onClick={() => setMobileOpen(false)}>
                  <Icon className="size-4 shrink-0 text-blue-700" name={pillar.icon} /> {pillar.name}
                </Link>
              </li>
            ))}
          </ul>
          {links.map(([label, href]) => (
            <Link aria-current={current(href) ? "page" : undefined} className="mobile-link" href={href} key={href} onClick={() => setMobileOpen(false)}>{label}</Link>
          ))}
          <Link className="site-button mt-3" href="/contato" onClick={() => setMobileOpen(false)}>Falar com um especialista <ArrowRight aria-hidden size={16} /></Link>
        </nav>
      </div>
    </header>
  );
}
