import type { ComponentProps, ReactNode } from "react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

type Props = {
  items: ComponentProps<typeof Breadcrumbs>["items"];
  title: string;
  description: string;
  children?: ReactNode;
};

export function PageIntro({ items, title, description, children }: Props) {
  return (
    <section className="border-b border-line bg-mist py-11 md:py-16">
      <div className="site-container">
        <Breadcrumbs items={items} />
        <h1 className="site-title max-w-4xl text-ink">{title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-neutral-700 sm:text-lg sm:leading-8">{description}</p>
        {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}
