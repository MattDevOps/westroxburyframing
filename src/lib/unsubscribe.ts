import crypto from "crypto";

/**
 * Signed unsubscribe links for marketing email. The token is an HMAC of the
 * customer id, so a link only works for the customer it was sent to.
 */

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return s;
}

export function unsubscribeToken(customerId: string): string {
  return crypto
    .createHmac("sha256", secret())
    .update(`unsubscribe:${customerId}`)
    .digest("base64url");
}

export function verifyUnsubscribeToken(customerId: string, token: string): boolean {
  try {
    const expected = Buffer.from(unsubscribeToken(customerId));
    const given = Buffer.from(token || "");
    return expected.length === given.length && crypto.timingSafeEqual(expected, given);
  } catch (err) {
    console.error("Unsubscribe token check failed:", err);
    return false;
  }
}

/** Page link shown in the email body (asks for confirmation). */
export function unsubscribePageUrl(baseUrl: string, customerId: string): string {
  const q = new URLSearchParams({ c: customerId, t: unsubscribeToken(customerId) });
  return `${baseUrl.replace(/\/$/, "")}/unsubscribe?${q}`;
}

/** One-click endpoint for the List-Unsubscribe header (RFC 8058). */
export function unsubscribeApiUrl(baseUrl: string, customerId: string): string {
  const q = new URLSearchParams({ c: customerId, t: unsubscribeToken(customerId) });
  return `${baseUrl.replace(/\/$/, "")}/api/public/unsubscribe?${q}`;
}
