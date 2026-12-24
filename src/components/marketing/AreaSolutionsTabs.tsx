"use client";

import { useRef, useState } from "react";
import { BiPanel } from "@/components/bi/BiPanel";
import { panelAreas } from "@/data/bi-panels";

export function AreaSolutionsTabs() {
  const [activeIndex, setActiveIndex] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const active = panelAreas[activeIndex];

  function selectAndFocus(index: number) {
    const next = (index + panelAreas.length) % panelAreas.length;
    setActiveIndex(next);
    refs.current[next]?.focus();
  }

  return (
    <div className="mt-8 min-w-0">
      <div className="flex flex-wrap gap-2 pb-4" role="tablist" aria-label="Painéis por área">
        {panelAreas.map((area, index) => (
          <button
            className={`min-h-11 cursor-pointer rounded-md border px-3 py-2 text-sm font-semibold transition ${activeIndex === index ? "border-navy bg-navy text-white" : "border-line bg-white text-ink hover:border-blue-600"}`}
            id={`area-tab-${index}`}
            key={area.key}
            role="tab"
            aria-selected={activeIndex === index}
            aria-controls="area-panel"
            tabIndex={activeIndex === index ? 0 : -1}
            type="button"
            ref={(element) => { refs.current[index] = element; }}
            onClick={() => setActiveIndex(index)}
            onKeyDown={(event) => {
              if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              if (event.key === "ArrowRight") selectAndFocus(activeIndex + 1);
              if (event.key === "ArrowLeft") selectAndFocus(activeIndex - 1);
              if (event.key === "Home") selectAndFocus(0);
              if (event.key === "End") selectAndFocus(panelAreas.length - 1);
            }}
          >{area.name}</button>
        ))}
      </div>
      <div id="area-panel" role="tabpanel" aria-labelledby={`area-tab-${activeIndex}`}>
        <BiPanel panelKey={active.key} title={active.name} question={active.question} />
      </div>
    </div>
  );
}
