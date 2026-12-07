import crypto from "crypto";
import { prisma } from "@/lib/db";

/** Welcome-popup offer: one personal code per customer, redeemable once. */
export const WELCOME_CAMPAIGN = {
  id: "welcome10",
  percentOff: 10,
  prefix: "WELCOME",
} as const;

/** The old shared code, still honored for people who were given it. */
export const LEGACY_WELCOME_CODE = "WELCOME10";

// No 0/O/1/I/L so codes read cleanly over the counter.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function randomCode(prefix: string, length = 6): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return `${prefix}-${out}`;
}

/** Returns the customer's existing welcome code, or creates one. */
export async function getOrCreateWelcomeCode(customerId: string) {
  const existing = await prisma.promoCode.findUnique({
    where: { customerId_campaign: { customerId, campaign: WELCOME_CAMPAIGN.id } },
  });
  if (existing) return existing;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.promoCode.create({
        data: {
          code: randomCode(WELCOME_CAMPAIGN.prefix),
          campaign: WELCOME_CAMPAIGN.id,
          percentOff: WELCOME_CAMPAIGN.percentOff,
          customerId,
        },
      });
    } catch (err: any) {
      // P2002 = unique clash: either the random code collided (retry) or a
      // parallel request created this customer's code first (return it).
      if (err?.code !== "P2002") throw err;
      const raced = await prisma.promoCode.findUnique({
        where: { customerId_campaign: { customerId, campaign: WELCOME_CAMPAIGN.id } },
      });
      if (raced) return raced;
    }
  }
  throw new Error("Could not generate a unique promo code");
}

export function normalizeCode(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}
