// Every email the backend sends goes through sendEmail({ to, template, data }):
//
//   import mail from "../../../config/mail.js";
//   await mail.sendEmail({ to: email, template: "otp", data: { code, purpose: "signup" } });
//   await mail.sendEmail({ to: email, template: "password_changed", data: { name } });
//
// The text of each email is in config/mailTemplates.js; this file draws all of them with one layout (HTML + a plain
// text copy) and sends them with nodemailer over SMTP (SMTP_* in .env).
//
// Emails are really sent in production, or anywhere with MAIL_ENABLED=true in .env (to test the emails locally).
// Otherwise nothing is sent and the log says which email would have gone out.
import nodemailer from "nodemailer";
import TEMPLATES from "./mailTemplates.js";

// ---------- Sending ----------

const port = Number(process.env.SMTP_PORT) || 587;
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465, // 465 = TLS from the start; 587 = STARTTLS
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
});

const isMailEnabled = () => process.env.NODE_ENV === "production" || process.env.MAIL_ENABLED === "true";

// From: "rôle." <MAIL_FROM>. A MAIL_FROM that already has a name ("Name <a@b.com>") is used as it is
const sender = () => {
    const address = process.env.MAIL_FROM || process.env.SMTP_USER;
    return address && address.includes("<") ? address : { name: process.env.APP_NAME || "rôle.", address };
};

// "rahul@gmail.com" → "ra…@gmail.com" for logs (an email address is personal data)
const maskForLog = (email) => String(email).replace(/^(.{2}).*@/, "$1…@");

// ---------- Layout ----------

// Brand colours (same as the website)
const C = { ink: "#1F2937", clay: "#B46D39", sand: "#F7F1E8", line: "#E8DFD3", text: "#1F2937", muted: "#8B8378", soft: "#5B5245" };
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

// Text typed by people goes into the HTML as text, never as markup
const escapeHtml = (text) => String(text ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// Escaped text where **this** becomes bold
const rich = (text) => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, `<strong style="color:${C.ink};">$1</strong>`);
const plain = (text) => String(text ?? "").replace(/\*\*(.+?)\*\*/g, "$1");

// Only web links in buttons
const safeUrl = (url) => (/^https?:\/\//i.test(String(url)) ? String(url) : null);

const renderHtml = (e) => {
    const appName = escapeHtml(process.env.APP_NAME || "rôle.");
    const p = (text, style = "") => `<p style="margin:0 0 14px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.soft};${style}">${rich(text)}</p>`;
    const buttonUrl = e.button && safeUrl(e.button.url);

    const blocks = [
        e.greeting ? p(e.greeting, `color:${C.text};`) : "",
        ...(e.paragraphs || []).map((text) => p(text)),
        e.code ? `
          <table role="presentation" cellspacing="0" cellpadding="0" align="center" style="margin:10px auto 6px;">
            <tr><td align="center" style="background:${C.sand};border:1.5px dashed ${C.clay};border-radius:14px;padding:16px 26px 16px 34px;font-family:'Courier New',Courier,monospace;font-size:34px;line-height:1.1;font-weight:700;letter-spacing:10px;color:${C.ink};">${escapeHtml(e.code)}</td></tr>
          </table>
          ${e.codeNote ? `<p style="margin:0 0 18px;text-align:center;font-family:${SANS};font-size:13px;color:${C.muted};">${rich(e.codeNote)}</p>` : ""}` : "",
        buttonUrl ? `
          <table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 18px;">
            <tr><td align="center" bgcolor="${C.clay}" style="border-radius:24px;">
              <a href="${escapeHtml(buttonUrl)}" target="_blank" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:24px;">${escapeHtml(e.button.label)}</a>
            </td></tr>
          </table>` : "",
        e.note ? `<div style="margin-top:8px;padding-top:16px;border-top:1px solid ${C.line};font-family:${SANS};font-size:13px;line-height:1.6;color:${C.muted};">${rich(e.note)}</div>` : "",
    ].join("");

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light only" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(e.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${C.sand};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(e.preheader || "")}&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.sand};">
    <tr>
      <td align="center" style="padding:32px 14px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;">
          <tr>
            <td style="padding:0 6px 16px;font-family:${SERIF};font-size:26px;font-weight:700;color:${C.ink};">${appName.replace(/\.$/, `<span style="color:${C.clay};">.</span>`)}</td>
          </tr>
          <tr>
            <td style="background:#FFFFFF;border:1px solid ${C.line};border-radius:20px;overflow:hidden;">
              <div style="height:6px;background:${C.clay};line-height:6px;font-size:0;">&nbsp;</div>
              <div style="padding:30px 32px 26px;">
                <h1 style="margin:0 0 18px;font-family:${SERIF};font-size:26px;line-height:1.25;font-weight:700;color:${C.ink};">${escapeHtml(e.title)}</h1>
                ${blocks}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 10px 0;text-align:center;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.muted};">
              ${appName} · Verified hiring<br />
              This is an automated email. Please do not reply to it.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

// The plain-text copy (mail apps that don't show HTML, and better spam scores)
const renderText = (e) => [
    process.env.APP_NAME || "rôle.",
    "",
    e.title,
    "",
    e.greeting,
    ...(e.paragraphs || []).map(plain),
    e.code ? `\nYour code: ${e.code}${e.codeNote ? ` (${plain(e.codeNote)})` : ""}\n` : null,
    e.button && safeUrl(e.button.url) ? `${e.button.label}: ${e.button.url}` : null,
    e.note ? `\n${plain(e.note)}` : null,
    "",
    "This is an automated email. Please do not reply to it.",
].filter((line) => line !== null && line !== undefined).join("\n");

// { subject, html, text } of a template with its data (also used by scripts/mailTest.js for previews)
const renderEmail = (template, data = {}) => {
    const build = TEMPLATES[template];
    if (!build) {
        throw new Error(`Unknown email template "${template}"`);
    }
    const email = build(data);
    return { subject: email.subject, html: renderHtml(email), text: renderText(email) };
};

// Sends one email. Returns { sent: true } (or { sent: false } when sending is off). Throws when SMTP fails,
// so callers can answer "we couldn't send the email" (rest_mail_failed)
const sendEmail = async ({ to, template, data }) => {
    const { subject, html, text } = renderEmail(template, data);
    if (!isMailEnabled()) {
        console.log(`[Email not sent: MAIL_ENABLED is off] ${template} → ${maskForLog(to)}`);
        return { sent: false };
    }
    await transporter.sendMail({ from: sender(), to, subject, html, text });
    return { sent: true };
};

// For emails that must not slow down or fail the request (security notices): sent in the background, errors logged
const sendEmailLater = (options) => {
    sendEmail(options).catch((error) => console.error(`Email "${options.template}" not sent:`, error.message));
};

// Checks the SMTP login without sending anything (scripts/mailTest.js verify)
const verifyConnection = () => transporter.verify();

export default { sendEmail, sendEmailLater, renderEmail, isMailEnabled, verifyConnection };
export { escapeHtml, TEMPLATES };
