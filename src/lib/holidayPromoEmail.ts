/**
 * Designed holiday-promotion email. Pure string building with no server
 * imports, so the staff email-blast page can render the exact same HTML as a
 * live preview.
 *
 * Email-client rules followed here: table layout, inline styles only, no SVG
 * (Gmail strips it — the seal is a hosted PNG), web-safe fonts.
 */
import { HOLIDAY_PROMO } from "./promotions";

const SITE = "https://www.westroxburyframing.com";
const UTM = "utm_source=customer-email&utm_medium=email&utm_campaign=holiday-2026";

const C = {
  green: "#0F2A20",
  greenSoft: "#173A2D",
  gold: "#C9A35B",
  goldLight: "#E8D3A2",
  cream: "#FBF7EF",
  ink: "#1F1F1F",
  body: "#4A4A4A",
  muted: "#8A8A8A",
  berry: "#A01F33",
};

const SERIF = "Georgia,'Times New Roman',Times,serif";
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const HOLIDAY_EMAIL_SUBJECT = `${HOLIDAY_PROMO.percentOff}% off all custom framing — our holiday thank-you to you`;

export const HOLIDAY_EMAIL_PREHEADER = `A gift that lasts for generations. ${HOLIDAY_PROMO.percentOff}% off all custom framing through ${HOLIDAY_PROMO.endsLabel}.`;

const ITEMS: Array<[string, string]> = [
  ["Family photos", "Diplomas &amp; certificates"],
  ["Children&rsquo;s artwork", "Jerseys &amp; memorabilia"],
  ["Art &amp; prints", "Heirlooms &amp; keepsakes"],
];

export function buildHolidayPromoEmail(opts: {
  firstName?: string | null;
  unsubscribeUrl: string;
  baseUrl?: string;
}): { subject: string; html: string; text: string } {
  const base = (opts.baseUrl || SITE).replace(/\/$/, "");
  const p = HOLIDAY_PROMO;
  const first = (opts.firstName || "").trim();
  const greeting = first ? `Dear ${esc(first)},` : "Dear Friend,";
  const bookUrl = `${base}/book?${UTM}`;
  const siteUrl = `${base}/?${UTM}`;
  const sealUrl = `${base}${p.sealImagePath}`;
  const unsub = esc(opts.unsubscribeUrl);

  const itemRows = ITEMS.map(
    ([a, b]) => `
          <tr>
            <td width="50%" style="padding:6px 0;font-family:${SANS};font-size:15px;color:${C.ink}"><span style="color:${C.gold}">&#10022;</span>&nbsp;&nbsp;${a}</td>
            <td width="50%" style="padding:6px 0;font-family:${SANS};font-size:15px;color:${C.ink}"><span style="color:${C.gold}">&#10022;</span>&nbsp;&nbsp;${b}</td>
          </tr>`
  ).join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<title>${esc(HOLIDAY_EMAIL_SUBJECT)}</title>
</head>
<body style="margin:0;padding:0;background:#EFEBE3;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#EFEBE3">${esc(HOLIDAY_EMAIL_PREHEADER)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EFEBE3;">
<tr><td align="center" style="padding:28px 12px;">

<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#FFFFFF;">

  <!-- Masthead -->
  <tr><td align="center" style="background:${C.green};padding:26px 24px 22px;border-bottom:1px solid ${C.gold};">
    <div style="font-family:${SERIF};font-size:24px;font-weight:bold;letter-spacing:1px;color:#FFFFFF;">West Roxbury <span style="color:${C.gold};">Framing</span></div>
    <div style="font-family:${SANS};font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${C.goldLight};padding-top:6px;">Since 1981 &nbsp;&middot;&nbsp; Boston Legacy Business</div>
  </td></tr>

  <!-- Hero -->
  <tr><td align="center" style="background:${C.greenSoft};padding:40px 24px 44px;">
    <img src="${sealUrl}" width="220" height="220" alt="Holiday Savings — ${p.percentOff}% off custom framing" style="display:block;width:220px;height:220px;border:0;margin:0 auto 26px;">
    <div style="font-family:${SANS};font-size:11px;letter-spacing:4px;text-transform:uppercase;color:${C.gold};padding-bottom:12px;">Our Holiday Thank-You</div>
    <div style="font-family:${SERIF};font-size:38px;line-height:44px;font-weight:bold;color:#FFFFFF;">${p.percentOff}% Off All<br><span style="color:${C.gold};font-style:italic;">Custom Framing</span></div>
    <div style="font-family:${SANS};font-size:15px;color:${C.goldLight};padding-top:16px;">Now through <strong style="color:#FFFFFF;">${p.endsLabel}</strong></div>
  </td></tr>

  <!-- Gold rule -->
  <tr><td style="height:4px;line-height:4px;font-size:0;background:${C.gold};">&nbsp;</td></tr>

  <!-- Letter -->
  <tr><td style="padding:40px 44px 8px;font-family:${SANS};font-size:16px;line-height:26px;color:${C.body};">
    <p style="margin:0 0 18px;font-family:${SERIF};font-size:19px;color:${C.ink};">${greeting}</p>
    <p style="margin:0 0 18px;">Thank you for trusting us with the pieces that matter to you. As a holiday thank-you, we&rsquo;re taking <strong style="color:${C.ink};">${p.percentOff}% off all custom framing</strong> from now through ${p.endsLabel}.</p>
    <p style="margin:0 0 18px;">A framed photo or keepsake is a gift people keep for a lifetime. Bring your piece to the shop, sit down with our designers, and we&rsquo;ll choose the moulding, mat, and glass together. Then our framers build it by hand right here in West Roxbury.</p>
  </td></tr>

  <!-- What to frame -->
  <tr><td style="padding:8px 44px 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.cream};border:1px solid #EADFC8;">
      <tr><td style="padding:22px 26px 18px;">
        <div style="font-family:${SERIF};font-size:18px;font-weight:bold;color:${C.ink};padding-bottom:8px;">Thoughtful gifts to frame this season</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${itemRows}
        </table>
      </td></tr>
    </table>
  </td></tr>

  <!-- CTA -->
  <tr><td align="center" style="padding:34px 44px 10px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td align="center" bgcolor="${C.green}" style="background:${C.green};border:1px solid ${C.gold};">
        <a href="${bookUrl}" style="display:inline-block;padding:16px 38px;font-family:${SANS};font-size:14px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#FFFFFF;text-decoration:none;">Book a Design Consultation</a>
      </td>
    </tr></table>
    <div style="font-family:${SANS};font-size:14px;color:${C.body};padding-top:16px;">or call us at <a href="tel:16173273890" style="color:${C.green};font-weight:bold;text-decoration:none;">(617) 327-3890</a> &nbsp;&middot;&nbsp; walk-ins welcome</div>
  </td></tr>

  <tr><td style="padding:10px 44px 0;font-family:${SANS};font-size:14px;line-height:22px;color:${C.body};" align="center">
    <em>Planning a gift for the holidays? Come in soon so we can talk through timing with you.</em>
  </td></tr>

  <!-- Visit -->
  <tr><td style="padding:32px 44px 36px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #E6E1D6;">
      <tr>
        <td width="50%" valign="top" style="padding:22px 12px 0 0;font-family:${SANS};font-size:13px;line-height:21px;color:${C.body};">
          <div style="font-family:${SERIF};font-size:15px;font-weight:bold;color:${C.ink};padding-bottom:4px;">Visit the shop</div>
          1741 Centre Street<br>West Roxbury, MA 02132<br>
          <a href="https://maps.google.com/?q=1741+Centre+St+West+Roxbury+MA+02132" style="color:${C.green};text-decoration:underline;">Get directions</a>
        </td>
        <td width="50%" valign="top" style="padding:22px 0 0 12px;font-family:${SANS};font-size:13px;line-height:21px;color:${C.body};">
          <div style="font-family:${SERIF};font-size:15px;font-weight:bold;color:${C.ink};padding-bottom:4px;">Hours</div>
          Mon&ndash;Fri &nbsp;9:30am&ndash;6pm<br>Sunday &nbsp;10:30am&ndash;4:30pm<br>Saturday &nbsp;Closed
        </td>
      </tr>
    </table>
  </td></tr>

  <!-- Sign-off -->
  <tr><td style="padding:0 44px 36px;font-family:${SANS};font-size:16px;line-height:26px;color:${C.body};">
    Wishing you and your family a warm and happy holiday season,<br>
    <span style="font-family:${SERIF};font-size:18px;color:${C.ink};font-style:italic;">The West Roxbury Framing family</span>
  </td></tr>

  <!-- Footer -->
  <tr><td style="background:${C.green};padding:24px 36px;font-family:${SANS};font-size:11px;line-height:18px;color:#B9C4BE;" align="center">
    ${esc(p.terms)}<br><br>
    <strong style="color:#FFFFFF;">West Roxbury Framing</strong> &middot; 1741 Centre Street, West Roxbury, MA 02132 &middot; (617) 327-3890<br>
    <a href="${siteUrl}" style="color:${C.gold};text-decoration:none;">westroxburyframing.com</a><br><br>
    You&rsquo;re receiving this because you&rsquo;re a West Roxbury Framing customer who opted in to our emails.<br>
    <a href="${unsub}" style="color:#B9C4BE;text-decoration:underline;">Unsubscribe</a>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;

  const text = `${first ? `Dear ${first},` : "Dear Friend,"}

Thank you for trusting us with the pieces that matter to you. As a holiday thank-you, we're taking ${p.percentOff}% off all custom framing from now through ${p.endsLabel}.

A framed photo or keepsake is a gift people keep for a lifetime. Bring your piece to the shop, sit down with our designers, and we'll choose the moulding, mat, and glass together. Then our framers build it by hand right here in West Roxbury.

Thoughtful gifts to frame this season:
- Family photos
- Children's artwork
- Art & prints
- Diplomas & certificates
- Jerseys & memorabilia
- Heirlooms & keepsakes

Book a design consultation: ${bookUrl}
Or call (617) 327-3890. Walk-ins welcome.

Planning a gift for the holidays? Come in soon so we can talk through timing with you.

VISIT THE SHOP
1741 Centre Street, West Roxbury, MA 02132
Mon-Fri 9:30am-6pm | Sunday 10:30am-4:30pm | Saturday closed

Wishing you and your family a warm and happy holiday season,
The West Roxbury Framing family

${p.terms}

Unsubscribe: ${opts.unsubscribeUrl}`;

  return { subject: HOLIDAY_EMAIL_SUBJECT, html, text };
}
