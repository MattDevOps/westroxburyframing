import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getStaffUserIdFromRequest } from "@/lib/staffRequest";
import { buildHolidayPromoEmail, HOLIDAY_EMAIL_SUBJECT } from "@/lib/holidayPromoEmail";
import { unsubscribeApiUrl, unsubscribePageUrl } from "@/lib/unsubscribe";

// Large lists take a while even with batching; give the function room.
export const maxDuration = 300;

const POSTMARK_BATCH_API = "https://api.postmarkapp.com/email/batch";
const POSTMARK_BATCH_LIMIT = 500;

type OutboundMessage = {
  to: string;
  from: string;
  subject: string;
  text: string;
  html: string;
  unsubscribeApi?: string;
};

function explainPostmarkError(code: number | undefined, message: string): string {
  if (code === 412) {
    return "⚠️ Postmark Account Pending Approval: Your Postmark account is in pending approval status and can only send emails to addresses on the same domain (westroxburyframing.com). To send to external addresses, you need to:\n\n1. Log into your Postmark account at https://account.postmarkapp.com\n2. Complete account verification (verify your domain, add billing info if required)\n3. Wait for Postmark to approve your account (usually 24-48 hours)\n\nUntil approved, you can only send to @westroxburyframing.com addresses.";
  }
  return message;
}

/**
 * Sends through Postmark's batch endpoint (up to 500 per request), so a full
 * customer list goes out in a few requests instead of one per customer.
 * Uses the broadcast message stream when POSTMARK_BROADCAST_STREAM is set —
 * Postmark expects marketing mail to go through a broadcast stream.
 */
async function sendBatch(
  messages: OutboundMessage[]
): Promise<{ sent: number; failed: number; errors: string[] }> {
  const out = { sent: 0, failed: 0, errors: [] as string[] };
  const apiKey =
    process.env.EMAIL_PROVIDER_API_KEY || process.env.POSTMARK_SERVER_API_TOKEN;
  if (!apiKey) {
    console.warn("EMAIL: No API key configured. Set EMAIL_PROVIDER_API_KEY or POSTMARK_SERVER_API_TOKEN.");
    return { sent: 0, failed: messages.length, errors: ["Email not configured"] };
  }
  const stream = process.env.POSTMARK_BROADCAST_STREAM;

  for (let i = 0; i < messages.length; i += POSTMARK_BATCH_LIMIT) {
    const chunk = messages.slice(i, i + POSTMARK_BATCH_LIMIT);
    const payload = chunk.map((m) => ({
      From: m.from,
      To: m.to,
      Subject: m.subject,
      TextBody: m.text,
      HtmlBody: m.html,
      ReplyTo: m.from,
      // Rewritten tracking links look like phishing to spam filters.
      TrackLinks: "None",
      ...(stream ? { MessageStream: stream } : {}),
      ...(m.unsubscribeApi
        ? {
            Headers: [
              { Name: "List-Unsubscribe", Value: `<${m.unsubscribeApi}>` },
              { Name: "List-Unsubscribe-Post", Value: "List-Unsubscribe=One-Click" },
            ],
          }
        : {}),
    }));

    try {
      const res = await fetch(POSTMARK_BATCH_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Postmark-Server-Token": apiKey,
        },
        body: JSON.stringify(payload),
      });
      const raw = await res.text();
      if (!res.ok) {
        let msg = raw || `HTTP ${res.status}`;
        try {
          const j = JSON.parse(raw);
          msg = explainPostmarkError(j.ErrorCode, j.Message || msg);
        } catch {}
        console.error("Postmark batch failed:", res.status, msg);
        out.failed += chunk.length;
        out.errors.push(msg);
        continue;
      }
      const results: Array<{ ErrorCode: number; Message: string; To?: string }> = JSON.parse(raw);
      results.forEach((r, idx) => {
        if (r.ErrorCode === 0) {
          out.sent++;
        } else {
          out.failed++;
          out.errors.push(`${chunk[idx].to}: ${explainPostmarkError(r.ErrorCode, r.Message)}`);
        }
      });
    } catch (err: any) {
      console.error("Postmark batch transport error:", err);
      out.failed += chunk.length;
      out.errors.push(err?.message || "Network error sending batch");
    }
  }
  return out;
}

function getFrom(): string {
  return process.env.EMAIL_FROM || "West Roxbury Framing <jake@westroxburyframing.com>";
}

function emailLayout(opts: {
  heading: string;
  body: string;
  cta?: { label: string; url: string };
  unsubscribeUrl?: string;
}): string {
  const baseUrl = process.env.PUBLIC_BASE_URL || "https://www.westroxburyframing.com";
  const ctaHtml = opts.cta
    ? `<tr><td style="padding:24px 0 0">
        <a href="${opts.cta.url}" style="display:inline-block;background:#b8860b;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 28px;border-radius:6px">${opts.cta.label}</a>
       </td></tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${opts.heading}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:32px 16px">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08)">

  <!-- Header -->
  <tr><td style="background:#1a1a1a;padding:24px 32px;text-align:center">
    <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#ffffff;letter-spacing:0.5px">
      West Roxbury <span style="color:#b8860b">Framing</span>
    </h1>
  </td></tr>

  <!-- Body -->
  <tr><td style="padding:32px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td>
        <h2 style="margin:0 0 16px;font-size:22px;font-weight:700;color:#1a1a1a">${opts.heading}</h2>
      </td></tr>
      <tr><td style="font-size:15px;line-height:1.6;color:#404040">
        ${opts.body}
      </td></tr>
      ${ctaHtml}
    </table>
  </td></tr>

  <!-- Footer -->
  <tr><td style="background:#fafaf9;padding:24px 32px;border-top:1px solid #e5e5e5">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td style="font-size:12px;color:#a3a3a3;line-height:1.5">
        <strong style="color:#737373">West Roxbury Framing</strong><br>
        1741 Centre Street, West Roxbury, MA 02132<br>
        (617) 327-3890 &bull; <a href="${baseUrl}" style="color:#b8860b;text-decoration:none">westroxburyframing.com</a>
        ${opts.unsubscribeUrl ? `<br><br><a href="${opts.unsubscribeUrl}" style="color:#a3a3a3;text-decoration:underline">Unsubscribe from promotional emails</a>` : ""}
      </td></tr>
    </table>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

export async function POST(req: Request) {
  const userId = getStaffUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch (error) {
    return NextResponse.json({ error: "Invalid JSON in request body" }, { status: 400 });
  }
  const { message, tagId, customerIds, includeUnsubscribed, discountPercent, template, testEmail } = body;
  // Designed templates build their own body; subject can still be overridden.
  const isHoliday = template === "holiday-2026";
  const subject: string = (body.subject || (isHoliday ? HOLIDAY_EMAIL_SUBJECT : "")).trim();

  if (!subject || (!message && !isHoliday)) {
    return NextResponse.json({ error: "Subject and message are required" }, { status: 400 });
  }

  const baseUrl = process.env.PUBLIC_BASE_URL || "https://www.westroxburyframing.com";

  function render(customer: { id: string; firstName: string | null; lastName: string | null }) {
    const unsubPage = unsubscribePageUrl(baseUrl, customer.id);
    if (isHoliday) {
      const built = buildHolidayPromoEmail({
        firstName: customer.firstName,
        unsubscribeUrl: unsubPage,
        baseUrl,
      });
      return { html: built.html, text: built.text };
    }
    const customerName = `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || "Customer";
    let personalizedMessage = String(message).replace(/\{\{name\}\}/g, customerName);
    const discount = discountPercent ? discountPercent.toString() : "20";
    personalizedMessage = personalizedMessage.replace(/\{\{discount\}\}/g, discount);
    const html = emailLayout({
      heading: subject,
      body: `<p>${personalizedMessage.replace(/\n/g, "</p><p>")}</p>`,
      cta: { label: "Visit Our Website", url: baseUrl },
      unsubscribeUrl: unsubPage,
    });
    return { html, text: `${personalizedMessage}\n\nUnsubscribe: ${unsubPage}` };
  }

  // Test send: one copy to a staff address, nothing logged against customers.
  if (typeof testEmail === "string" && testEmail.trim()) {
    const { html, text } = render({ id: "test-preview", firstName: "Jake", lastName: null });
    const r = await sendBatch([
      { to: testEmail.trim(), from: getFrom(), subject: `[TEST] ${subject}`, text, html },
    ]);
    return NextResponse.json({ ok: r.failed === 0, total: 1, ...r });
  }

  // Build customer query
  const where: any = {};
  
  if (tagId && tagId.trim() !== "") {
    // Filter by specific tag
    where.tagAssignments = {
      some: {
        tagId: tagId,
      },
    };
  } else if (customerIds && Array.isArray(customerIds) && customerIds.length > 0) {
    // Filter by specific customer IDs
    where.id = { in: customerIds };
  }
  // If neither tagId nor customerIds specified, send to all customers (no additional filter)

  // Filter by email and opt-in status
  where.email = { not: null };
  if (!includeUnsubscribed) {
    where.marketingOptIn = true;
  }

  let customers;
  try {
    customers = await prisma.customer.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
      },
    });
  } catch (error: any) {
    console.error("Error fetching customers for email blast:", error);
    
    // Fallback if Prisma client doesn't recognize tagAssignments
    if (error.message && error.message.includes('tagAssignments')) {
      try {
        // Fetch customers with tag separately
        if (tagId && tagId.trim() !== "") {
          const assignments = await (prisma as any).customerTagAssignment?.findMany({
            where: { tagId },
            select: { customerId: true },
          }).catch(() => []);
          
          const customerIdsWithTag = assignments.map((a: any) => a.customerId);
          if (customerIdsWithTag.length === 0) {
            return NextResponse.json({ 
              error: "No customers found with the selected tag. Make sure customers have the tag assigned and have opted in for marketing emails." 
            }, { status: 400 });
          }
          
          const fallbackWhere: any = {
            id: { in: customerIdsWithTag },
            email: { not: null },
          };
          if (!includeUnsubscribed) {
            fallbackWhere.marketingOptIn = true;
          }
          
          customers = await prisma.customer.findMany({
            where: fallbackWhere,
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          });
        } else {
          // No tag filter, just use basic where
          const fallbackWhere: any = {
            email: { not: null },
          };
          if (!includeUnsubscribed) {
            fallbackWhere.marketingOptIn = true;
          }
          
          customers = await prisma.customer.findMany({
            where: fallbackWhere,
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          });
        }
      } catch (fallbackError: any) {
        console.error("Fallback query also failed:", fallbackError);
        return NextResponse.json(
          { error: fallbackError.message || "Failed to fetch customers" },
          { status: 500 }
        );
      }
    } else {
      return NextResponse.json(
        { error: error.message || "Failed to fetch customers" },
        { status: 500 }
      );
    }
  }

  if (customers.length === 0) {
    // Provide more helpful error message
    let errorMsg = "No customers found matching criteria.";
    if (!includeUnsubscribed) {
      errorMsg += " Make sure customers have opted in for marketing emails (marketingOptIn = true)";
    }
    if (tagId) {
      errorMsg += ` and have the selected tag assigned.`;
    } else if (customerIds && customerIds.length > 0) {
      errorMsg += ` Check that the selected customers have email addresses.`;
    } else {
      errorMsg += " Check that customers have email addresses and have opted in for marketing.";
    }
    return NextResponse.json({ error: errorMsg }, { status: 400 });
  }

  const messages: OutboundMessage[] = customers
    .filter((c) => !!c.email)
    .map((c) => {
      const { html, text } = render(c);
      return {
        to: c.email as string,
        from: getFrom(),
        subject,
        text,
        html,
        unsubscribeApi: unsubscribeApiUrl(baseUrl, c.id),
      };
    });

  const results = await sendBatch(messages);

  // Log activity
  await prisma.activityLog.create({
    data: {
      entityType: "system",
      action: "email_blast_sent",
      entityId: "email_blast", // System-level action, use a placeholder ID
      actorUserId: userId,
      metadata: {
        subject,
        template: template || null,
        totalRecipients: customers.length,
        sent: results.sent,
        failed: results.failed,
        tagId: tagId || null,
        customerIds: customerIds || null,
      },
    },
  });

  return NextResponse.json({
    ok: true,
    total: customers.length,
    sent: results.sent,
    failed: results.failed,
    errors: results.errors.slice(0, 10), // Limit errors returned
  });
}
