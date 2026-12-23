/** Espaço reservado enquanto a loja consulta o distribuidor. */
export function CardsSkeleton({ cards = 8 }: { cards?: number }) {
  return (
    <div role="status">
      <span className="sr-only">Carregando produtos…</span>
      <ul aria-hidden className="mt-5 grid animate-pulse gap-4 motion-reduce:animate-none sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: cards }, (_, index) => (
          <li className="overflow-hidden rounded-xl border border-line bg-white" key={index}>
            <div className="aspect-[4/3] bg-mist" />
            <div className="grid gap-3 p-4">
              <div className="h-3 w-1/3 rounded bg-neutral-200" />
              <div className="h-4 rounded bg-neutral-200" />
              <div className="h-4 w-2/3 rounded bg-neutral-200" />
              <div className="mt-6 h-7 w-1/2 rounded bg-neutral-200" />
              <div className="h-11 rounded-md bg-neutral-100" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StorePageSkeleton({ title }: { title: string }) {
  return (
    <>
      <section className="bg-navy text-white">
        <div className="site-container py-10 md:py-14">
          <p className="site-kicker text-[var(--brand-aqua)]">Loja Creativity</p>
          <p className="mt-3 max-w-2xl text-3xl font-semibold leading-tight sm:text-4xl">{title}</p>
        </div>
      </section>
      <section className="bg-[#f7fafc] py-8 md:py-10">
        <div className="site-container pb-16"><CardsSkeleton /></div>
      </section>
    </>
  );
}
