/**
 * Renders holiday promo images for social / Google Business posts:
 *   public/promo/holiday-2026-social.jpg  (1080x1080, Instagram/Facebook, link previews)
 *   public/promo/holiday-2026-gbp.jpg     (1200x900, Google Business Profile post)
 * Run after `npx tsx scripts/render-promo-seal.tsx` (uses the seal PNG).
 *   CHROME_PATH=... node scripts/render-holiday-social.mjs
 */
import puppeteer from "puppeteer";
import fs from "fs";
import path from "path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..");
const seal = "data:image/png;base64," + fs.readFileSync(path.join(root, "public/promo/holiday-2026-seal.png")).toString("base64");

const css = `
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:Georgia,'Times New Roman',serif;background:#4A0D17;color:#F5EBD6}
  .wrap{position:relative;width:100%;height:100%;overflow:hidden;
    background:radial-gradient(ellipse at 25% 25%,rgba(212,175,106,.20),transparent 55%),radial-gradient(ellipse at 85% 90%,rgba(0,0,0,.35),transparent 55%),#4A0D17}
  .frame{position:absolute;inset:22px;border:2px solid rgba(212,175,106,.55)}
  .frame2{position:absolute;inset:32px;border:1px solid rgba(212,175,106,.25)}
  .k{font-family:Arial,Helvetica,sans-serif;letter-spacing:.35em;text-transform:uppercase;color:#D4AF6A;font-weight:700}
  h1{font-weight:700;line-height:1.05}
  .g{color:#D4AF6A;font-style:italic}
  .s{font-family:Arial,Helvetica,sans-serif;color:rgba(245,235,214,.9)}
  .btn{display:inline-block;background:#D4AF6A;color:#4A0D17;font-family:Arial,Helvetica,sans-serif;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
`;

const square = `<div class="wrap" style="width:1080px;height:1080px">
  <div class="frame"></div><div class="frame2"></div>
  <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:90px">
    <div class="k" style="font-size:22px;margin-bottom:28px">West Roxbury Framing · Since 1981</div>
    <img src="${seal}" style="width:400px;height:400px;filter:drop-shadow(0 20px 40px rgba(0,0,0,.45));margin-bottom:34px">
    <h1 style="font-size:76px;margin-bottom:22px">15% Off All <span class="g">Custom Framing</span></h1>
    <div class="s" style="font-size:30px;margin-bottom:34px">Framed gifts that last for generations · Thru Jan 6</div>
    <div class="s" style="font-size:24px;color:#D4AF6A;letter-spacing:.05em">1741 Centre St, West Roxbury · 617-327-3890</div>
  </div></div>`;

const gbp = `<div class="wrap" style="width:1200px;height:900px">
  <div class="frame"></div><div class="frame2"></div>
  <div style="position:absolute;inset:0;display:grid;grid-template-columns:470px 1fr;align-items:center;gap:40px;padding:80px 90px">
    <img src="${seal}" style="width:470px;height:470px;filter:drop-shadow(0 20px 40px rgba(0,0,0,.45))">
    <div>
      <div class="k" style="font-size:18px;margin-bottom:22px">Holiday Season · Limited Time</div>
      <h1 style="font-size:74px;margin-bottom:24px">15% Off All<br><span class="g">Custom Framing</span></h1>
      <div class="s" style="font-size:27px;line-height:1.45;margin-bottom:30px">Photos, jerseys, diplomas &amp; heirlooms, hand-built in West Roxbury. Now through January 6.</div>
      <div class="btn" style="font-size:20px;padding:18px 30px">Walk-ins welcome</div>
    </div>
  </div></div>`;

const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || undefined });
const p = await b.newPage();
for (const [html, w, h, out] of [[square, 1080, 1080, "holiday-2026-social.jpg"], [gbp, 1200, 900, "holiday-2026-gbp.jpg"]]) {
  await p.setViewport({ width: w, height: h });
  await p.setContent(`<html><head><style>${css}</style></head><body>${html}</body></html>`, { waitUntil: "load" });
  await p.screenshot({ path: path.join(root, "public/promo", out), type: "jpeg", quality: 90 });
  console.log("Wrote", out);
}
await b.close();
