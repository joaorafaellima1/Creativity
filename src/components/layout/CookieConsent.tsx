"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { analyticsConfigured, getAnalyticsPreference, setAnalyticsPreference, subscribeToPreference } from "@/lib/analytics";

const settingsEvent = "creativity-cookie-settings";

export function CookieSettingsButton() {
  return <button className="cursor-pointer py-1 hover:text-white hover:underline" onClick={() => window.dispatchEvent(new Event(settingsEvent))} type="button">Preferências de cookies</button>;
}

export function CookieConsent() {
  const preference = useSyncExternalStore(subscribeToPreference, getAnalyticsPreference, () => undefined);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    function openSettings() {
      setSettingsOpen(true);
      requestAnimationFrame(() => panel.current?.focus());
    }
    window.addEventListener(settingsEvent, openSettings);
    return () => window.removeEventListener(settingsEvent, openSettings);
  }, []);

  function choose(value: "accepted" | "rejected") {
    const reload = preference === "accepted" && value === "rejected" && analyticsConfigured;
    setAnalyticsPreference(value);
    setSettingsOpen(false);
    if (reload) window.location.reload();
  }

  if (!settingsOpen && (!analyticsConfigured || preference !== null)) return null;

  return (
    <aside aria-labelledby="cookie-title" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-3xl rounded-lg border border-line bg-white p-4 shadow-xl sm:bottom-5 sm:p-5" ref={panel} tabIndex={-1}>
      <h2 className="font-semibold" id="cookie-title">Preferências de cookies</h2>
      <p className="mt-1 text-sm leading-6 text-neutral-700">
        {analyticsConfigured ? "Você pode autorizar a medição de visitas ou manter apenas o armazenamento essencial." : "A medição de visitas está desativada neste site."}{" "}
        <Link className="font-semibold text-blue-700 underline" href="/politica-de-cookies">Ver Política de Cookies</Link>.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {analyticsConfigured ? <>
          <button className="min-h-11 cursor-pointer rounded-md border border-neutral-400 px-3 py-2 text-sm font-semibold hover:bg-mist" onClick={() => choose("rejected")} type="button">Somente essenciais</button>
          <button className="min-h-11 cursor-pointer rounded-md border border-neutral-400 px-3 py-2 text-sm font-semibold hover:bg-mist" onClick={() => choose("accepted")} type="button">Permitir medição</button>
        </> : <button className="site-button cursor-pointer" onClick={() => setSettingsOpen(false)} type="button">Fechar</button>}
      </div>
    </aside>
  );
}
