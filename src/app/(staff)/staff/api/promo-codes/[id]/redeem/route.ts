import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStaffUserIdFromRequest } from "@/lib/staffRequest";

type Ctx = { params: Promise<{ id: string }> };

/** Mark a code used. Fails if it was already redeemed. */
export async function POST(req: Request, ctx: Ctx) {
  const userId = getStaffUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 200) || null : null;

  // Conditional update so two staff clicking at once can't both redeem it.
  const res = await prisma.promoCode.updateMany({
    where: { id, redeemedAt: null },
    data: { redeemedAt: new Date(), redeemedByUserId: userId, redeemedNote: note },
  });
  if (res.count === 0) {
    const existing = await prisma.promoCode.findUnique({ where: { id } });
    return NextResponse.json(
      { error: existing ? "This code has already been redeemed." : "Code not found." },
      { status: existing ? 409 : 404 }
    );
  }

  await prisma.activityLog
    .create({
      data: { entityType: "promo_code", entityId: id, action: "promo_code_redeemed", actorUserId: userId, metadata: { note } },
    })
    .catch(() => {});

  return NextResponse.json({ ok: true });
}

/** Undo a redemption entered by mistake. */
export async function DELETE(req: Request, ctx: Ctx) {
  const userId = getStaffUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;

  const res = await prisma.promoCode.updateMany({
    where: { id, redeemedAt: { not: null } },
    data: { redeemedAt: null, redeemedByUserId: null, redeemedNote: null },
  });
  if (res.count === 0) return NextResponse.json({ error: "Code is not redeemed." }, { status: 409 });

  await prisma.activityLog
    .create({
      data: { entityType: "promo_code", entityId: id, action: "promo_code_unredeemed", actorUserId: userId },
    })
    .catch(() => {});

  return NextResponse.json({ ok: true });
}
