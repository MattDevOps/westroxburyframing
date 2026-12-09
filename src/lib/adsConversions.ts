/**
 * Google Ads (account 755-383-5417) conversion tracking.
 *
 * The Google tag loads on every public page from <GoogleTags />. Each
 * conversion action has a label from Google Ads (Goals → Conversions →
 * action → Tag setup → "Install the tag yourself": send_to 'AW-…/LABEL').
 * An empty label means that conversion isn't set up yet and is skipped.
 */
export const GOOGLE_ADS_ID = "AW-877561029";

/**
 * "Calls from Website": for visitors who came from an ad, Google swaps the
 * shop number on the page for a forwarding number and counts real calls.
 */
export const ADS_CALLS_FROM_WEBSITE = {
  label: "azafCPGfuW0QxYm6ogM",
  phoneNumber: "617-327-3890",
} as const;

export const ADS_CONVERSION_LABELS = {
  // Left empty on purpose: real calls are already counted by "Calls from
  // Website", so a click action would double-count. Clicks are still logged
  // on the site (SiteEvent phone_click) for the Results dashboard.
  phoneClick: "",
  bookConsultation: "vTwmCJOtrscdEMWJuqID",
  // Secondary action "Popup email signup" (observation only, not used for bidding).
  popupSignup: "V7ZCCMmB2MgdEMWJuqID",
  // Existing primary "Contact" action: contact form + free-quote photo form.
  contactForm: "KqKHCIyeoo4ZEMWJuqID",
} as const;

export type AdsConversion = keyof typeof ADS_CONVERSION_LABELS;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackAdsConversion(name: AdsConversion) {
  const label = ADS_CONVERSION_LABELS[name];
  if (!label || typeof window === "undefined" || !window.gtag) return;
  window.gtag("event", "conversion", { send_to: `${GOOGLE_ADS_ID}/${label}` });
}
