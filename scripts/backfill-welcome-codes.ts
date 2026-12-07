/**
 * One-off: give every existing "Welcome Popup" customer a personal code.
 * Safe to re-run (existing codes are kept).  npx tsx scripts/backfill-welcome-codes.ts
 */
import "dotenv/config";
import { prisma } from "../src/lib/db";
import { getOrCreateWelcomeCode } from "../src/lib/promoCodes";

async function main() {
  const tag = await prisma.customerTag.findUnique({ where: { name: "Welcome Popup" } });
  if (!tag) return console.log("No Welcome Popup tag; nothing to do.");
  const assignments = await prisma.customerTagAssignment.findMany({ where: { tagId: tag.id } });
  let created = 0;
  for (const a of assignments) {
    const before = await prisma.promoCode.count({ where: { customerId: a.customerId } });
    const code = await getOrCreateWelcomeCode(a.customerId);
    // Signup date = when they joined, not today.
    if (!before) {
      const c = await prisma.customer.findUnique({ where: { id: a.customerId }, select: { createdAt: true } });
      if (c) await prisma.promoCode.update({ where: { id: code.id }, data: { createdAt: c.createdAt } });
      created++;
    }
  }
  console.log(`Signups: ${assignments.length}, new codes: ${created}`);
}
main().finally(() => prisma.$disconnect());
