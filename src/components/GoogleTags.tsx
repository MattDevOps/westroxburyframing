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
    function onClick(e: MouseEvent) {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href^='tel:']");
      if (a) trackAdsConversion("phoneClick");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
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
