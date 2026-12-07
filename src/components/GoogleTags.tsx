"use client";

import Script from "next/script";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ADS_CALLS_FROM_WEBSITE, GOOGLE_ADS_ID, trackAdsConversion } from "@/lib/adsConversions";

/** Google tag (Ads + optional GA4) plus site-wide conversion listeners. */
export default function GoogleTags({ gaId }: { gaId?: string }) {
  const pathname = usePathname();
  const onStaff = pathname?.startsWith("/staff");

  // Any click on a tel: link counts as a phone-call click.
  useEffect(() => {
    if (onStaff) return;
    rememberAdClick();
    function onClick(e: MouseEvent) {
      const el = e.target as HTMLElement | null;
      if (el?.closest?.("a[href^='tel:']")) {
        trackAdsConversion("phoneClick");
        logSiteEvent("phone_click");
        return;
      }
      const a = el?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (a && /google\.[a-z.]+\/maps|maps\.google\.|maps\.app\.goo\.gl|maps\.apple\.com/i.test(a.href)) {
        logSiteEvent("directions_click");
      }
    }
    // Calendly (inline embed on /book and the popup widget) posts this
    // message to the page when a visitor actually books a time.
    function onMessage(e: MessageEvent) {
      if (
        typeof e.origin === "string" &&
        e.origin.endsWith("calendly.com") &&
        e.data?.event === "calendly.event_scheduled"
      ) {
        trackAdsConversion("bookConsultation");
      }
    }
    document.addEventListener("click", onClick, true);
    window.addEventListener("message", onMessage);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("message", onMessage);
    };
  }, [onStaff]);

  if (onStaff) return null;

  const configs = [GOOGLE_ADS_ID, gaId].filter(Boolean) as string[];
  const configLines = configs.map((id) => `gtag('config', ${JSON.stringify(id)});`).join("\n");
  const callsConfig = `gtag('config', ${JSON.stringify(`${GOOGLE_ADS_ID}/${ADS_CALLS_FROM_WEBSITE.label}`)}, ${JSON.stringify({
    phone_conversion_number: ADS_CALLS_FROM_WEBSITE.phoneNumber,
  })});`;

  // The inline script checks the hostname so localhost and preview deploys
  // never report to Google; /staff renders nothing above.
  const init = `
if (/(^|\\.)westroxburyframing\\.com$/.test(location.hostname)) {
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}';
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function(){dataLayer.push(arguments);};
  gtag('js', new Date());
  ${configLines}
  ${callsConfig}
}`;

  return (
    <Script id="gtag-init" strategy="afterInteractive">
      {init}
    </Script>
  );
}

const AD_KEY = "wrf_ad_click";
const AD_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** If this visit came from a Google ad (gclid/gbraid/wbraid), remember it for 30 days. */
function rememberAdClick() {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get("gclid") || q.get("gbraid") || q.get("wbraid")) {
      localStorage.setItem(AD_KEY, String(Date.now()));
    }
    const src = q.get("utm_source");
    if (src) sessionStorage.setItem("wrf_src", src.slice(0, 80));
    else if (!sessionStorage.getItem("wrf_src") && document.referrer) {
      const host = new URL(document.referrer).hostname;
      if (host && host !== location.hostname) sessionStorage.setItem("wrf_src", host);
    }
  } catch {}
}

function cameFromAds(): boolean {
  try {
    const t = Number(localStorage.getItem(AD_KEY) || 0);
    return t > 0 && Date.now() - t < AD_TTL_MS;
  } catch {
    return false;
  }
}

/** Counts the event in our own database (Marketing → Results). Live site only. */
function logSiteEvent(type: "phone_click" | "directions_click") {
  try {
    if (!/(^|\.)westroxburyframing\.com$/.test(location.hostname)) return;
    const payload = JSON.stringify({
      type,
      path: location.pathname,
      fromAds: cameFromAds(),
      source: sessionStorage.getItem("wrf_src") || null,
    });
    const blob = new Blob([payload], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/public/event", blob)) {
      fetch("/api/public/event", { method: "POST", body: payload, headers: { "Content-Type": "application/json" }, keepalive: true });
    }
  } catch {}
}
