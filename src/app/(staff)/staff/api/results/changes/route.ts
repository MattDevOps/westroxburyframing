import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStaffUserIdFromRequest } from "@/lib/staffRequest";

/** Add a dated entry to the marketing change log. */
export async function POST(req: Request) {
  const userId = getStaffUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 200) : "";
  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });
  const date = body?.date ? new Date(`${body.date}T12:00:00Z`) : new Date();
  if (isNaN(date.getTime())) return NextResponse.json({ error: "Bad date" }, { status: 400 });
  const c = await prisma.marketingChange.create({
    data: { title, details: body?.details ? String(body.details).slice(0, 2000) : null, date, createdBy: userId },
  });
  return NextResponse.json({ ok: true, id: c.id });
}

/** Remove one change-log entry (only the log entry; nothing else). */
export async function DELETE(req: Request) {
  const userId = getStaffUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await prisma.marketingChange.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
