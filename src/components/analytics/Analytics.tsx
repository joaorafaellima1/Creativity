"use client";

import Script from "next/script";
import { useEffect, useSyncExternalStore } from "react";
import { contactChannel, gaId, getAnalyticsPreference, gtmId, subscribeToPreference, trackEvent } from "@/lib/analytics";

export function Analytics() {
  const consented = useSyncExternalStore(subscribeToPreference, () => getAnalyticsPreference() === "accepted", () => false);

  useEffect(() => {
    if (!consented) return;

    function handleClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>("a, [data-analytics-event]");
      if (!target) return;
      const path = window.location.pathname;
      const location = target.dataset.analyticsEvent || "link";
      const channel = contactChannel(target.getAttribute("href"));
      if (channel === "whatsapp") {
        trackEvent("whatsapp_click", { location, path });
      } else if (channel === "email") {
        trackEvent("email_click", { location, path });
      } else if (target.dataset.analyticsEvent) {
        trackEvent(target.dataset.analyticsEvent, { path });
      }
    }

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [consented]);

  if (!consented) return null;

  if (gtmId) return (
    <Script id="gtm" strategy="afterInteractive">{`
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js'});
      var tag = document.createElement('script');
      tag.async = true;
      tag.src = 'https://www.googletagmanager.com/gtm.js?id=${gtmId}';
      document.head.appendChild(tag);
    `}</Script>
  );

  if (!gaId) return null;

  return (
    <>
      <Script id="ga-config" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('config', '${gaId}', {allow_google_signals: false, allow_ad_personalization_signals: false});
      `}</Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
    </>
  );
}
