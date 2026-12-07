import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStaffUserIdFromRequest } from "@/lib/staffRequest";
import { LEGACY_WELCOME_CODE, WELCOME_CAMPAIGN, normalizeCode } from "@/lib/promoCodes";

/** Welcome-popup signups and their personal codes, newest first. */
export async function GET(req: Request) {
  const userId = getStaffUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim();
  const status = url.searchParams.get("status") || "all"; // all | unused | redeemed

  const where: any = { campaign: WELCOME_CAMPAIGN.id };
  if (status === "unused") where.redeemedAt = null;
  if (status === "redeemed") where.redeemedAt = { not: null };
  if (q) {
    where.OR = [
      { code: { contains: normalizeCode(q) } },
      { customer: { email: { contains: q.toLowerCase() } } },
      { customer: { firstName: { contains: q, mode: "insensitive" } } },
      { customer: { lastName: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [codes, total, redeemed] = await Promise.all([
    prisma.promoCode.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            marketingOptIn: true,
            _count: { select: { orders: true } },
          },
        },
        redeemedBy: { select: { name: true } },
      },
    }),
    prisma.promoCode.count({ where: { campaign: WELCOME_CAMPAIGN.id } }),
    prisma.promoCode.count({ where: { campaign: WELCOME_CAMPAIGN.id, redeemedAt: { not: null } } }),
  ]);

  return NextResponse.json({
    codes,
    stats: { total, redeemed, unused: total - redeemed },
    legacyCodeSearched: normalizeCode(q) === LEGACY_WELCOME_CODE,
  });
}
