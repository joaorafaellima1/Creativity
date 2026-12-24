"use client";

import { Package } from "lucide-react";
import { useState } from "react";

/** Galeria do produto: a miniatura tocada vira a foto principal. */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const list = images.slice(0, 8);
  const [selected, setSelected] = useState(0);
  const current = list[selected] ?? list[0];

  return (
    <>
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-line bg-white sm:aspect-square">
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagem externa do Icecat ou enviada pelo painel
          <img alt={name} className="absolute inset-0 size-full object-contain p-4 sm:p-6" fetchPriority="high" key={current} src={current} />
        ) : (
          <div className="grid size-full place-items-center bg-mist">
            <Package aria-hidden className="text-blue-700/50" size={96} strokeWidth={1.2} />
          </div>
        )}
      </div>
      {list.length > 1 && (
        <ul className="mt-3 grid grid-cols-4 gap-3" aria-label="Outras fotos do produto">
          {list.map((src, index) => (
            <li key={src}>
              <button
                aria-current={index === selected ? "true" : undefined}
                aria-label={`Ver foto ${index + 1} de ${list.length}`}
                className={`relative block aspect-square w-full overflow-hidden rounded-md border bg-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${index === selected ? "border-blue-600 ring-2 ring-blue-600/30" : "border-line hover:border-blue-300"}`}
                onClick={() => setSelected(index)}
                type="button"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- imagem externa */}
                <img alt="" className="absolute inset-0 size-full object-contain p-1" loading="lazy" src={src} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
