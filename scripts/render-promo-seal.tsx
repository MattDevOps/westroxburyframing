/**
 * Renders the holiday promo seal (src/components/HolidayPromoSeal.tsx) to
 * public/promo/holiday-2026-seal.png for use in email, where SVG is blocked.
 *
 *   npx tsx scripts/render-promo-seal.tsx
 *
 * Set CHROME_PATH to use a local browser if Puppeteer's bundled one is absent.
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import puppeteer from "puppeteer";
import path from "path";
import HolidayPromoSeal from "../src/components/HolidayPromoSeal";
import { HOLIDAY_PROMO } from "../src/lib/promotions";

async function main() {
  const svg = renderToStaticMarkup(
    <HolidayPromoSeal percent={HOLIDAY_PROMO.percentOff} endsShort={HOLIDAY_PROMO.endsShort} />
  );
  const size = 440; // rendered at 2x the 220px email display size
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  });
  const page = await browser.newPage();
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">
       <div style="width:${size}px;height:${size}px">${svg.replace("<svg", `<svg width="${size}" height="${size}"`)}</div>
     </body></html>`
  );
  const out = path.join(__dirname, "..", "public", HOLIDAY_PROMO.sealImagePath);
  await page.screenshot({ path: out as `${string}.png`, omitBackground: true });
  await browser.close();
  console.log("Wrote", out);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
