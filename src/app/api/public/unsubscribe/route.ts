import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";

/**
 * Marketing-email unsubscribe. POST only, so link scanners that prefetch URLs
 * can't unsubscribe anyone by accident. Serves both the /unsubscribe page's
 * confirm button and mail clients' one-click List-Unsubscribe (RFC 8058),
 * which POST to this URL with the token in the query string.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  let c = url.searchParams.get("c") || "";
  let t = url.searchParams.get("t") || "";

  if (!c || !t) {
    const body = await req.json().catch(() => null);
    c = body?.c || "";
    t = body?.t || "";
  }

  if (!c || !t || !verifyUnsubscribeToken(c, t)) {
    return NextResponse.json({ error: "This unsubscribe link is invalid." }, { status: 400 });
  }

  const updated = await prisma.customer.updateMany({
    where: { id: c },
    data: { marketingOptIn: false },
  });

  if (updated.count > 0) {
    await prisma.activityLog
      .create({
        data: {
          entityType: "customer",
          entityId: c,
          action: "marketing_unsubscribed",
          metadata: { via: "email_link" },
        },
      })
      .catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
