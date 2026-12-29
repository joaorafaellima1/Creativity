import type { Metadata } from "next";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { adminConfigured, isAdmin } from "@/lib/store/admin";
import { listContacts, listConversations } from "@/lib/store/storage";
import { isTest } from "@/lib/whatsapp/team";
import { logout } from "./actions";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Painel da loja", robots: { index: false, follow: false } };

const links = [
  { href: "/loja/admin", label: "Início" },
  { href: "/loja/admin/orcamentos", label: "Orçamentos" },
  { href: "/loja/admin/contatos", label: "Contatos" },
  { href: "/loja/admin/whatsapp", label: "WhatsApp" },
  { href: "/loja/admin/fotos", label: "Fotos" },
  { href: "/loja/admin/cotacoes", label: "Cotações Ingram" },
  { href: "/loja/admin/eventos", label: "Avisos da Ingram" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!adminConfigured()) {
    return (
      <section className="site-band"><div className="site-container">
        <p className="mx-auto max-w-lg rounded-md bg-amber-50 px-4 py-3 text-amber-900">Painel desativado. Cadastre a variável STORE_ADMIN_PASSWORD (mínimo de 10 caracteres) na Hostinger para usar.</p>
      </div></section>
    );
  }
  if (!(await isAdmin())) return <section className="site-band"><div className="site-container"><LoginForm /></div></section>;
  const newContacts = (await listContacts()).filter((contact) => contact.status === "novo").length;
  const chatsWaiting = (await listConversations()).filter((chat) => chat.attention && !isTest(chat)).length;
  return (
    <section className="bg-[#f7fafc] py-8">
      <div className="site-container">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <nav aria-label="Painel" className="relative -mx-1 flex max-w-full gap-2 overflow-x-auto px-1 py-1 sm:flex-wrap">
            {links.map((link) => <Link className="shrink-0 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-blue-700 hover:text-blue-700" href={link.href} key={link.href}>{link.label}{link.href === "/loja/admin/contatos" && newContacts > 0 && <span className="ml-2 rounded-full bg-blue-700 px-2 py-0.5 text-xs text-white">{newContacts}<span className="sr-only"> {newContacts === 1 ? "novo" : "novos"}</span></span>}{link.href === "/loja/admin/whatsapp" && chatsWaiting > 0 && <span className="ml-2 rounded-full bg-amber-700 px-2 py-0.5 text-xs text-white">{chatsWaiting}<span className="sr-only"> precisam de você</span></span>}</Link>)}
          </nav>
          <form action={logout}><button className="flex cursor-pointer items-center gap-1 text-sm font-semibold text-neutral-700 hover:text-ink" type="submit"><LogOut aria-hidden size={16} /> Sair</button></form>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}
