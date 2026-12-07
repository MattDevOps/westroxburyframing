import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const TYPES = new Set(["phone_click", "directions_click"]);

/** Records a site event sent with navigator.sendBeacon from GoogleTags. */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const type = typeof body?.type === "string" ? body.type : "";
    if (!TYPES.has(type)) return NextResponse.json({ ok: false }, { status: 400 });
    await prisma.siteEvent.create({
      data: {
        type,
        path: typeof body.path === "string" ? body.path.slice(0, 200) : null,
        fromAds: body.fromAds === true,
        source: typeof body.source === "string" ? body.source.slice(0, 80) : null,
      },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
