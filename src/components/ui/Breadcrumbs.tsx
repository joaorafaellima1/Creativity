import Link from "next/link";
import { ChevronRight } from "lucide-react";

type BreadcrumbItem = {
  label: string;
  href?: string;
};

export function Breadcrumbs({ items, tone = "dark" }: { items: BreadcrumbItem[]; /** "light" para fundo azul-escuro. */ tone?: "dark" | "light" }) {
  const light = tone === "light";
  const link = light ? "hover:text-white hover:underline" : "hover:text-cyan-700";
  return (
    <nav aria-label="Você está em" className={`mb-8 text-sm ${light ? "text-white/80" : "text-slate-600"}`}>
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link className={link} href="/">
            Início
          </Link>
        </li>
        {items.map((item) => (
          <li className="flex items-center gap-2" key={item.label}>
            <ChevronRight aria-hidden className="h-4 w-4 text-slate-400" />
            {item.href ? (
              <Link className={link} href={item.href}>
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className={`font-medium ${light ? "text-white" : "text-slate-700"}`}>
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
