export default function Loading() {
  return (
    <section className="site-band">
      <div className="site-container" role="status">
        <span className="sr-only">Carregando produto…</span>
        <div aria-hidden className="grid animate-pulse gap-10 motion-reduce:animate-none lg:grid-cols-2">
          <div className="aspect-square rounded-lg border border-line bg-mist" />
          <div className="grid content-start gap-4">
            <div className="h-4 w-1/3 rounded bg-neutral-200" />
            <div className="h-8 rounded bg-neutral-200" />
            <div className="h-8 w-2/3 rounded bg-neutral-200" />
            <div className="mt-4 h-56 rounded-lg border border-line bg-white" />
          </div>
        </div>
      </div>
    </section>
  );
}
