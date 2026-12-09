/**
 * Twilio SMS integration
 */

const TWILIO_API = "https://api.twilio.com/2010-04-01";

export interface SendSMSResult {
  ok: boolean;
  error?: string;
  messageSid?: string;
}

/**
 * Send SMS via Twilio
 */
export async function sendSMS(params: {
  to: string; // E.164 format: +16175551234
  message: string;
}): Promise<SendSMSResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    const missingVars = [];
    if (!accountSid) missingVars.push("TWILIO_ACCOUNT_SID");
    if (!authToken) missingVars.push("TWILIO_AUTH_TOKEN");
    if (!fromNumber) missingVars.push("TWILIO_PHONE_NUMBER");
    console.warn(`SMS: Twilio not configured. Missing environment variables: ${missingVars.join(", ")}. Set these in Vercel environment variables.`);
    return { ok: false, error: `SMS not configured. Missing: ${missingVars.join(", ")}` };
  }

  // Normalize phone number to E.164 format
  let toNumber = params.to.trim();
  if (!toNumber.startsWith("+")) {
    // Assume US number, add +1
    toNumber = toNumber.replace(/\D/g, ""); // Remove non-digits
    if (toNumber.length === 10) {
      toNumber = `+1${toNumber}`;
    } else if (toNumber.length === 11 && toNumber.startsWith("1")) {
      toNumber = `+${toNumber}`;
    } else {
      return { ok: false, error: "Invalid phone number format" };
    }
  }

  const url = `${TWILIO_API}/Accounts/${accountSid}/Messages.json`;

  const body = new URLSearchParams({
    From: fromNumber,
    To: toNumber,
    Body: params.message,
  });

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
      },
      body: body.toString(),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("Twilio send failed:", res.status, errText);
      
      let errorMessage = errText || `HTTP ${res.status}`;
      try {
        const errJson = JSON.parse(errText);
        if (errJson.message) {
          errorMessage = errJson.message;
        }
      } catch {
        // Not JSON
      }
      
      return { ok: false, error: errorMessage };
    }

    const data = await res.json();
    return { ok: true, messageSid: data.sid };
  } catch (error: any) {
    console.error("Twilio API error:", error);
    return { ok: false, error: error.message || "Failed to send SMS" };
  }
}

/**
 * Send pickup reminder SMS
 */
export async function sendPickupReminderSMS(params: {
  to: string;
  orderNumber: string;
  customerName: string;
}): Promise<SendSMSResult> {
  const message = `Hello, this is West Roxbury Framing. Your work is all set and ready for pickup. If you can't make it during business hours, please let us know and we can make you an appointment.

Hours: M-F: 9:30-6, Sunday: 10:30am-4:30pm, Saturday closed
617-327-3890

Love how it came out? We'd be grateful for a review: www.westroxburyframing.com/review

Thank you.`;

  return sendSMS({
    to: params.to,
    message,
  });
}

/**
 * Send order status update SMS
 */
export async function sendOrderStatusUpdateSMS(params: {
  to: string;
  orderNumber: string;
  customerName: string;
  status: string;
  statusLabel: string;
}): Promise<SendSMSResult> {
  let message = `Hi ${params.customerName}, your framing order ${params.orderNumber} status has been updated to: ${params.statusLabel}.`;
  
  // Add context based on status
  if (params.status === "in_production") {
    message += " We're working on your order now!";
  } else if (params.status === "quality_check") {
    message += " Your order is being quality checked before final assembly.";
  } else if (params.status === "completed") {
    // No review ask here: the pickup-reminder SMS already carries it, and a
    // customer whose order goes ready_for_pickup -> completed must not get
    // asked twice.
    message += " Your order is complete and ready for pickup!";
  }

  return sendSMS({
    to: params.to,
    message,
  });
}

/**
 * Send appointment reminder SMS
 */
export async function sendAppointmentReminderSMS(params: {
  to: string;
  customerName: string;
  appointmentDate: Date;
  appointmentTime?: string;
}): Promise<SendSMSResult> {
  const dateStr = params.appointmentDate.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  
  const timeStr = params.appointmentTime || "your scheduled time";
  const message = `Hi ${params.customerName}, this is a reminder about your appointment at West Roxbury Framing on ${dateStr} at ${timeStr}. We're located at 1741 Centre Street, West Roxbury, MA. See you soon!`;

  return sendSMS({
    to: params.to,
    message,
  });
}

/**
 * Check if customer has opted in to SMS
 * This should be called before sending any SMS
 */
export function hasSMSOptIn(customer: { smsOptIn?: boolean | null }): boolean {
  return Boolean(customer.smsOptIn);
}
