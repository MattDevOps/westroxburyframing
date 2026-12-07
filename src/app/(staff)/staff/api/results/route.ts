import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStaffUserIdFromRequest } from "@/lib/staffRequest";
import { addWeeks, weekFromKey, weekKey, weekStartET } from "@/lib/weeks";

export const dynamic = "force-dynamic";

/** Weekly results: automatic website counts + entered ad/shop numbers + change log. */
export async function GET(req: Request) {
  const userId = getStaffUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const n = Math.min(Math.max(Number(new URL(req.url).searchParams.get("weeks")) || 16, 4), 52);
  const current = weekStartET();
  const starts = Array.from({ length: n }, (_, i) => addWeeks(current, i - (n - 1)));
  const from = starts[0];

  const [messages, appts, giftCards, popups, events, metrics, changes] = await Promise.all([
    prisma.customerMessage.findMany({
      where: { createdAt: { gte: from }, NOT: { status: "spam" } },
      select: { createdAt: true, source: true },
    }),
    prisma.appointment.findMany({ where: { createdAt: { gte: from } }, select: { createdAt: true } }),
    prisma.giftCertificate.findMany({
      where: { issuedAt: { gte: from }, issuedByUserId: null },
      select: { issuedAt: true, amount: true },
    }),
    prisma.promoCode.findMany({ where: { createdAt: { gte: from } }, select: { createdAt: true } }),
    prisma.siteEvent.findMany({
      where: { createdAt: { gte: from } },
      select: { createdAt: true, type: true, fromAds: true },
    }),
    prisma.weeklyMetric.findMany({ where: { weekStart: { gte: addWeeks(from, -1) } } }),
    prisma.marketingChange.findMany({ where: { date: { gte: from } }, orderBy: { date: "asc" } }),
  ]);

  const idx = (d: Date) => {
    const k = weekKey(weekStartET(d));
    return rows.findIndex((r) => r.week === k);
  };

  const rows = starts.map((s) => ({
    week: weekKey(s),
    contactForms: 0,
    quoteRequests: 0,
    bookings: 0,
    giftCards: 0,
    giftCardSales: 0, // cents
    popupSignups: 0,
    phoneTaps: 0,
    phoneTapsFromAds: 0,
    directions: 0,
    directionsFromAds: 0,
    adSpend: null as number | null,
    adClicks: null as number | null,
    adImpressions: null as number | null,
    adCalls: null as number | null,
    shopSales: null as number | null,
    shopOrders: null as number | null,
    notes: null as string | null,
    changes: [] as { id: string; date: string; title: string; details: string | null }[],
  }));

  for (const m of messages) {
    const i = idx(m.createdAt);
    if (i < 0) continue;
    if (m.source === "quote_request") rows[i].quoteRequests++;
    else rows[i].contactForms++;
  }
  for (const a of appts) { const i = idx(a.createdAt); if (i >= 0) rows[i].bookings++; }
  for (const g of giftCards) {
    const i = idx(g.issuedAt);
    if (i >= 0) { rows[i].giftCards++; rows[i].giftCardSales += g.amount; }
  }
  for (const p of popups) { const i = idx(p.createdAt); if (i >= 0) rows[i].popupSignups++; }
  for (const e of events) {
    const i = idx(e.createdAt);
    if (i < 0) continue;
    if (e.type === "phone_click") { rows[i].phoneTaps++; if (e.fromAds) rows[i].phoneTapsFromAds++; }
    if (e.type === "directions_click") { rows[i].directions++; if (e.fromAds) rows[i].directionsFromAds++; }
  }
  for (const m of metrics) {
    const i = rows.findIndex((r) => r.week === weekKey(m.weekStart));
    if (i < 0) continue;
    Object.assign(rows[i], {
      adSpend: m.adSpend, adClicks: m.adClicks, adImpressions: m.adImpressions, adCalls: m.adCalls,
      shopSales: m.shopSales, shopOrders: m.shopOrders, notes: m.notes,
    });
  }
  for (const c of changes) {
    const i = idx(c.date);
    if (i >= 0) rows[i].changes.push({ id: c.id, date: c.date.toISOString(), title: c.title, details: c.details });
  }

  return NextResponse.json({ weeks: rows });
}

const NUM_FIELDS = ["adClicks", "adImpressions", "adCalls", "shopOrders"] as const;
const MONEY_FIELDS = ["adSpend", "shopSales"] as const;

/** Save the entered numbers for one week. Only the fields sent are changed. */
export async function PUT(req: Request) {
  const userId = getStaffUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.week !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.week)) {
    return NextResponse.json({ error: "week (YYYY-MM-DD) required" }, { status: 400 });
  }
  const data: Record<string, number | string | null> = {};
  for (const f of NUM_FIELDS) {
    if (f in body) data[f] = body[f] === "" || body[f] === null ? null : Math.round(Number(body[f]));
  }
  for (const f of MONEY_FIELDS) {
    if (f in body) data[f] = body[f] === "" || body[f] === null ? null : Math.round(Number(body[f]) * 100);
  }
  if ("notes" in body) data.notes = body.notes ? String(body.notes).slice(0, 1000) : null;
  for (const [k, v] of Object.entries(data)) {
    if (typeof v === "number" && (!Number.isFinite(v) || v < 0)) {
      return NextResponse.json({ error: `${k} must be a positive number` }, { status: 400 });
    }
  }
  const weekStart = weekFromKey(body.week);
  const saved = await prisma.weeklyMetric.upsert({
    where: { weekStart },
    create: { weekStart, ...data, updatedBy: userId },
    update: { ...data, updatedBy: userId },
  });
  return NextResponse.json({ ok: true, id: saved.id });
}
