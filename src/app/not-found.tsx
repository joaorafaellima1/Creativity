import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <section className="site-band bg-mist">
      <div className="site-container">
        <p className="site-kicker text-blue-700">Erro 404</p>
        <h1 className="site-title mt-4">Página não encontrada</h1>
        <p className="mt-4 max-w-xl leading-7 text-neutral-700">O endereço pode ter mudado. Use os atalhos para continuar.</p>
        <div className="mt-7 flex flex-wrap items-center gap-5">
          <Link className="site-button" href="/"><ArrowLeft aria-hidden size={17} /> Voltar ao início</Link>
          <Link className="site-text-link" href="/solucoes">Ver soluções <ArrowRight aria-hidden size={16} /></Link>
        </div>
      </div>
    </section>
  );
}

