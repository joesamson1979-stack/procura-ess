/**
 * Procura ESS — Transactional Email Utility
 *
 * Fire-and-forget wrapper around an email provider REST API.
 * A missing or invalid RESEND_API_KEY causes emails to be skipped with a
 * warning log — database writes are NEVER rolled back due to an email failure.
 *
 * Provider: Resend (resend.com) — replace this file's fetch call with any
 * provider that accepts a similar JSON payload (SendGrid, Postmark, etc.).
 *
 * Required environment variable: RESEND_API_KEY
 * Optional environment variable: EMAIL_FROM  (default: noreply@procuraess.fi)
 */

import { logger } from "./logger";

const API_KEY = process.env["RESEND_API_KEY"] ?? "";
const FROM = process.env["EMAIL_FROM"] ?? "Procura ESS™ <noreply@procuraess.fi>";
const BASE_URL = "https://api.resend.com";

// ─── Startup config visibility ────────────────────────────────────────────────
// Emit a prominent warning at module load (i.e. server startup) so operators
// immediately see in boot logs when transactional email is non-functional.
// This fires once, early — before any request is served.
if (!process.env["RESEND_API_KEY"]) {
  logger.warn(
    { missing: "RESEND_API_KEY" },
    "[email] RESEND_API_KEY is not configured — all transactional emails " +
    "(RFQ confirmations, installer invitations, award/unsuccessful notifications) " +
    "will be SKIPPED until this secret is set. Set RESEND_API_KEY in the " +
    "workspace secrets panel to enable email."
  );
}

export interface EmailPayload {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
}

/**
 * Send a transactional email.
 * Returns true if the send was accepted by the provider, false otherwise.
 * NEVER throws — callers must not let email failures affect HTTP responses.
 */
export async function sendEmail(payload: EmailPayload): Promise<boolean> {
  if (!API_KEY) {
    logger.warn(
      { to: payload.to, subject: payload.subject },
      "[email] RESEND_API_KEY not set — email skipped"
    );
    return false;
  }

  try {
    const body = {
      from: FROM,
      to: Array.isArray(payload.to) ? payload.to : [payload.to],
      subject: payload.subject,
      html: payload.html,
      ...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
    };

    const res = await fetch(`${BASE_URL}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "(no body)");
      logger.warn(
        { to: payload.to, subject: payload.subject, status: res.status, body: text },
        "[email] provider returned non-2xx response — email may not have been sent"
      );
      return false;
    }

    logger.info({ to: payload.to, subject: payload.subject }, "[email] sent successfully");
    return true;
  } catch (err) {
    logger.warn({ err, to: payload.to, subject: payload.subject }, "[email] send failed — ignoring");
    return false;
  }
}

// ─── Email templates ──────────────────────────────────────────────────────────

function baseTemplate(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f5f5; color: #1a2035; }
    .wrapper { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; }
    .header { background: #002366; padding: 28px 32px; }
    .header-title { color: #ffffff; font-size: 20px; font-weight: 700; margin: 0; letter-spacing: -0.3px; }
    .body { padding: 32px; }
    h2 { font-size: 18px; font-weight: 600; margin: 0 0 16px; color: #1a2035; }
    p { font-size: 15px; line-height: 1.6; color: #4a5568; margin: 0 0 14px; }
    .detail-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0; }
    .detail-row { display: flex; justify-content: space-between; font-size: 14px; padding: 4px 0; }
    .detail-label { color: #6b7280; }
    .detail-value { font-weight: 500; color: #1a2035; }
    .cta { display: inline-block; background: #002366; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-size: 15px; font-weight: 600; margin: 20px 0; }
    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; font-size: 12px; color: #9ca3af; line-height: 1.5; }
    .divider { border: none; border-top: 1px solid #e2e8f0; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <p class="header-title">Procura ESS™</p>
    </div>
    <div class="body">
      ${bodyHtml}
    </div>
    <div class="footer">
      <p>Procura ESS™ · Business ID 3469684-3 · Finland's independent battery storage marketplace</p>
      <p>This email was sent automatically. Please do not reply directly to this message.</p>
    </div>
  </div>
</body>
</html>`;
}

/** RFQ submission confirmation — sent to the customer immediately after submission. */
export function rfqConfirmationEmail(opts: {
  customerName: string;
  rfqNumber: string;
  projectType?: string;
  municipality?: string;
  portalUrl: string;
}): EmailPayload {
  const subject = `Quote request received — ${opts.rfqNumber}`;
  const body = baseTemplate("Quote Request Received", `
    <h2>Your quote request has been received</h2>
    <p>Hi ${escHtml(opts.customerName)},</p>
    <p>Thank you for submitting your battery storage installation enquiry. We have received your request and our team will review it. For straightforward residential enquiries we aim to respond within 1–2 business days; commercial and industrial projects may take up to 5 business days depending on complexity. We will contact you directly if we need any further information before proceeding.</p>
    <div class="detail-box">
      <div class="detail-row">
        <span class="detail-label">Reference</span>
        <span class="detail-value">${escHtml(opts.rfqNumber)}</span>
      </div>
      ${opts.projectType ? `<div class="detail-row"><span class="detail-label">Project type</span><span class="detail-value">${escHtml(opts.projectType)}</span></div>` : ""}
      ${opts.municipality ? `<div class="detail-row"><span class="detail-label">Location</span><span class="detail-value">${escHtml(opts.municipality)}</span></div>` : ""}
    </div>
    <h2 style="margin-top:24px;">What happens next</h2>
    <p style="margin:0 0 6px;"><strong>Step 1 — Review</strong> (1–5 business days)</p>
    <p style="color:#6b7280; font-size:14px; margin:0 0 14px;">Our team reviews your submission and packages it for installers. Complex commercial projects may take longer.</p>
    <p style="margin:0 0 6px;"><strong>Step 2 — Installer invitations</strong> (2–3 days after review)</p>
    <p style="color:#6b7280; font-size:14px; margin:0 0 14px;">We invite 2–3 verified installers to submit sealed quotations.</p>
    <p style="margin:0 0 6px;"><strong>Step 3 — Receive quotes</strong> (7–14 days after invitations)</p>
    <p style="color:#6b7280; font-size:14px; margin:0 0 14px;">You compare standardised proposals and choose your preferred installer.</p>
    <hr class="divider" />
    <p>You can check the status of your enquiry at any time by signing in to your customer portal:</p>
    <a href="${opts.portalUrl}" class="cta">View My Quotes →</a>
    <p style="font-size:13px; color:#9ca3af; margin-top:16px;">Keep your reference number handy: <strong>${escHtml(opts.rfqNumber)}</strong></p>
  `);
  return { to: "", subject, html: body, replyTo: "support@procuraess.fi" }; // caller sets `to`
}

/** Tender invitation — sent to the installer when invited to a project. */
export function tenderInvitationEmail(opts: {
  installerCompanyName: string;
  installerEmail: string;
  projectNumber: string;
  projectType?: string;
  municipality?: string;
  deadline?: string;
  portalUrl: string;
}): EmailPayload {
  const subject = `Tender invitation — ${opts.projectNumber}`;
  const deadlineStr = opts.deadline
    ? new Date(opts.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "To be confirmed";
  const body = baseTemplate("Tender Invitation", `
    <h2>You have been invited to tender</h2>
    <p>Hi ${escHtml(opts.installerCompanyName)},</p>
    <p>You have been invited to submit a sealed quotation for the following project through the Procura ESS™ platform.</p>
    <div class="detail-box">
      <div class="detail-row">
        <span class="detail-label">Project</span>
        <span class="detail-value">${escHtml(opts.projectNumber)}</span>
      </div>
      ${opts.projectType ? `<div class="detail-row"><span class="detail-label">Type</span><span class="detail-value">${escHtml(opts.projectType)}</span></div>` : ""}
      ${opts.municipality ? `<div class="detail-row"><span class="detail-label">Location</span><span class="detail-value">${escHtml(opts.municipality)}</span></div>` : ""}
      <div class="detail-row">
        <span class="detail-label">Tender deadline</span>
        <span class="detail-value">${escHtml(deadlineStr)}</span>
      </div>
    </div>
    <p>Please log in to your installer portal to review the full project specification and submit your quotation before the deadline.</p>
    <p style="font-size:14px; color:#6b7280;">This is a <strong>sealed tender</strong>. Your quotation is confidential and will not be shared with other invited installers.</p>
    <a href="${opts.portalUrl}" class="cta">Open Installer Portal →</a>
    <hr class="divider" />
    <p style="font-size:13px; color:#9ca3af;">If you do not wish to tender for this project, you can decline through the portal. No action required if you intend to submit.</p>
  `);
  return { to: opts.installerEmail, subject, html: body, replyTo: "support@procuraess.fi" };
}

/**
 * Award notification — winning installer.
 *
 * Contains NO competitor identities, competing prices, admin notes, supplier
 * costs, margins, or any other sealed-tender information.
 */
export function awardWinnerEmail(opts: {
  installerCompanyName: string;
  installerEmail: string;
  projectNumber: string;
  projectType?: string;
  municipality?: string;
  portalUrl: string;
}): EmailPayload {
  const subject = `Project awarded — ${opts.projectNumber}`;
  const body = baseTemplate("Project Awarded", `
    <h2>Congratulations — you have been selected</h2>
    <p>Hi ${escHtml(opts.installerCompanyName)},</p>
    <p>We are pleased to inform you that your quotation for the following project has been successful. You have been awarded this project through the Procura ESS™ platform.</p>
    <div class="detail-box">
      <div class="detail-row">
        <span class="detail-label">Project</span>
        <span class="detail-value">${escHtml(opts.projectNumber)}</span>
      </div>
      ${opts.projectType ? `<div class="detail-row"><span class="detail-label">Type</span><span class="detail-value">${escHtml(opts.projectType)}</span></div>` : ""}
      ${opts.municipality ? `<div class="detail-row"><span class="detail-label">Location</span><span class="detail-value">${escHtml(opts.municipality)}</span></div>` : ""}
      <div class="detail-row">
        <span class="detail-label">Status</span>
        <span class="detail-value">Awarded</span>
      </div>
    </div>
    <h2 style="margin-top:24px;">Next steps</h2>
    <p style="margin:0 0 6px;"><strong>Step 1 — Review project details</strong></p>
    <p style="color:#6b7280; font-size:14px; margin:0 0 14px;">Log in to your installer portal to access the full project specification and customer contact information.</p>
    <p style="margin:0 0 6px;"><strong>Step 2 — Contact the customer</strong></p>
    <p style="color:#6b7280; font-size:14px; margin:0 0 14px;">Reach out to the customer directly to confirm the project timeline and arrange a site visit.</p>
    <p style="margin:0 0 6px;"><strong>Step 3 — Update project status</strong></p>
    <p style="color:#6b7280; font-size:14px; margin:0 0 14px;">Keep your portal updated as the project progresses so the customer stays informed.</p>
    <a href="${opts.portalUrl}" class="cta">Open Installer Portal →</a>
    <hr class="divider" />
    <p style="font-size:13px; color:#9ca3af;">If you have any questions about this award, please contact us at <a href="mailto:hello@procuraess.fi" style="color:#002366;">hello@procuraess.fi</a>.</p>
  `);
  return { to: opts.installerEmail, subject, html: body };
}

/**
 * Award notification — unsuccessful tendering installer.
 *
 * Sent only to installers who submitted a tender (isDraft=false).
 * Contains NO winner identity, competing prices, admin notes, comparison
 * notes, supplier costs, margins, or any other sealed-tender information.
 */
export function awardUnsuccessfulEmail(opts: {
  installerCompanyName: string;
  installerEmail: string;
  projectNumber: string;
  projectType?: string;
  municipality?: string;
  portalUrl: string;
}): EmailPayload {
  const subject = `Tender outcome — ${opts.projectNumber}`;
  const body = baseTemplate("Tender Outcome", `
    <h2>Thank you for your quotation</h2>
    <p>Hi ${escHtml(opts.installerCompanyName)},</p>
    <p>Thank you for submitting a quotation for the following project through the Procura ESS™ platform.</p>
    <div class="detail-box">
      <div class="detail-row">
        <span class="detail-label">Project</span>
        <span class="detail-value">${escHtml(opts.projectNumber)}</span>
      </div>
      ${opts.projectType ? `<div class="detail-row"><span class="detail-label">Type</span><span class="detail-value">${escHtml(opts.projectType)}</span></div>` : ""}
      ${opts.municipality ? `<div class="detail-row"><span class="detail-label">Location</span><span class="detail-value">${escHtml(opts.municipality)}</span></div>` : ""}
      <div class="detail-row">
        <span class="detail-label">Outcome</span>
        <span class="detail-value">Not selected</span>
      </div>
    </div>
    <p>On this occasion, the project has been awarded to another installer. We appreciate the time and effort you put into your submission.</p>
    <p style="font-size:14px; color:#6b7280;">In line with our sealed-tender process, all quotation details remain strictly confidential. No pricing information or submission details will be shared with other parties.</p>
    <hr class="divider" />
    <p>New project opportunities will appear in your portal as they become available. We hope to work with you again on a future project.</p>
    <a href="${opts.portalUrl}" class="cta">View Installer Portal →</a>
    <hr class="divider" />
    <p style="font-size:13px; color:#9ca3af;">If you have any questions, please contact us at <a href="mailto:hello@procuraess.fi" style="color:#002366;">hello@procuraess.fi</a>.</p>
  `);
  return { to: opts.installerEmail, subject, html: body };
}

/**
 * Award notification — customer project confirmation.
 *
 * Confirms that a verified installer has been selected. Contains NO installer
 * identity details, tender amounts, competing prices, admin notes, or any
 * sealed-tender information. The customer can view full details in their portal.
 */
export function awardCustomerEmail(opts: {
  customerName: string;
  customerEmail: string;
  projectNumber: string;
  projectType?: string;
  municipality?: string;
  portalUrl: string;
}): EmailPayload {
  const subject = `Your project has been awarded — ${opts.projectNumber}`;
  const body = baseTemplate("Project Awarded", `
    <h2>A verified installer has been selected</h2>
    <p>Hi ${escHtml(opts.customerName)},</p>
    <p>Great news — a verified installer has been selected for your battery storage project.</p>
    <div class="detail-box">
      <div class="detail-row">
        <span class="detail-label">Project</span>
        <span class="detail-value">${escHtml(opts.projectNumber)}</span>
      </div>
      ${opts.projectType ? `<div class="detail-row"><span class="detail-label">Type</span><span class="detail-value">${escHtml(opts.projectType)}</span></div>` : ""}
      ${opts.municipality ? `<div class="detail-row"><span class="detail-label">Location</span><span class="detail-value">${escHtml(opts.municipality)}</span></div>` : ""}
      <div class="detail-row">
        <span class="detail-label">Status</span>
        <span class="detail-value">Installer selected</span>
      </div>
    </div>
    <p>The selected installer will be in contact with you directly to confirm the project timeline and arrange next steps. You can also log in to your portal at any time to view the project details.</p>
    <a href="${opts.portalUrl}" class="cta">View My Project →</a>
    <hr class="divider" />
    <p style="font-size:13px; color:#9ca3af;">If you have any questions about your project, please contact us at <a href="mailto:support@procuraess.fi" style="color:#002366;">support@procuraess.fi</a>. Keep your project reference handy: <strong>${escHtml(opts.projectNumber)}</strong></p>
  `);
  return { to: opts.customerEmail, subject, html: body };
}

function escHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
