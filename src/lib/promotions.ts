/**
 * Active site promotions. One source of truth for the homepage banner and the
 * staff email-blast template, so the dates and terms can't drift apart.
 */

export const HOLIDAY_PROMO = {
  id: "holiday-2026",
  percentOff: 15,
  headline: "Holiday Savings",
  appliesTo: "all custom framing",
  // Shown to customers. The banner hides itself after `endsAt`.
  endsLabel: "January 6, 2027",
  endsShort: "Jan 6",
  // End of day Jan 6 in Boston (EST = UTC-5).
  endsAt: new Date("2027-01-07T05:00:00Z"),
  terms:
    "Offer valid on new custom framing orders placed through January 6, 2027. Cannot be combined with other offers or applied to previous orders or gift card purchases.",
  sealImagePath: "/promo/holiday-2026-seal.png",
} as const;

export function isPromoActive(promo: { endsAt: Date }, now: Date = new Date()): boolean {
  return now.getTime() < promo.endsAt.getTime();
}
