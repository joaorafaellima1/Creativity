declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const key = "creativity-cookie-consent-v2";
const preferenceEvent = "creativity-consent-change";
type Preference = "accepted" | "rejected";
let sessionPreference: Preference | null = null;

import { company } from "@/config/company";

const configuredGa = process.env.NEXT_PUBLIC_GA_ID?.trim() || company.googleAnalyticsId;
const configuredGtm = process.env.NEXT_PUBLIC_GTM_ID?.trim();
export const gaId = configuredGa && /^G-[A-Z0-9]+$/.test(configuredGa) ? configuredGa : undefined;
export const gtmId = configuredGtm && /^GTM-[A-Z0-9]+$/.test(configuredGtm) ? configuredGtm : undefined;
export const analyticsConfigured = Boolean(gaId || gtmId);

export function getAnalyticsPreference(): Preference | null {
  try {
    const value = localStorage.getItem(key);
    if (value === "accepted" || value === "rejected") return value;
  } catch {
    // Private browsing can block storage.
  }
  return sessionPreference;
}

export function subscribeToPreference(onChange: () => void) {
  window.addEventListener(preferenceEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(preferenceEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function setAnalyticsPreference(value: Preference) {
  sessionPreference = value;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Keep the choice for this page when storage is unavailable.
  }
  if (value === "rejected") {
    if (gaId) Reflect.set(window, `ga-disable-${gaId}`, true);
    window.gtag?.("consent", "update", { analytics_storage: "denied" });
    for (const item of document.cookie.split(";")) {
      const cookie = item.trim().split("=")[0];
      if (!/^_ga(?:_[A-Z0-9]+)?$/i.test(cookie)) continue;
      document.cookie = `${cookie}=; Max-Age=0; path=/`;
      document.cookie = `${cookie}=; Max-Age=0; path=/; domain=${window.location.hostname}`;
    }
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

export function trackEvent(event: string, parameters: Record<string, unknown> = {}) {
  if (typeof window === "undefined" || !analyticsConfigured || getAnalyticsPreference() !== "accepted") return;

  if (gtmId) {
    window.dataLayer ??= [];
    window.dataLayer.push({ event, ...parameters });
  } else {
    window.gtag?.("event", event, parameters);
  }
}


/** Identifica o canal de um link clicado: WhatsApp, e-mail ou nenhum. */
export function contactChannel(href: string | null): "whatsapp" | "email" | undefined {
  if (!href) return undefined;
  if (/^https:\/\/(?:wa\.me|api\.whatsapp\.com)\//.test(href)) return "whatsapp";
  if (href.startsWith("mailto:")) return "email";
  return undefined;
}
