// Every email the backend sends goes through sendEmail({ to, template, data }):
//
//   import mail from "../../../config/mail.js";
//   await mail.sendEmail({ to: email, template: "otp", data: { code, purpose: "signup" } });
//   await mail.sendEmail({ to: email, template: "password_changed", data: { name } });
//
// The text of each email is in config/mailTemplates.js; this file draws all of them with one layout (HTML + a plain
// text copy) and sends them:
//   - through Brevo's transactional email API (HTTPS) when BREVO_API_KEY is set. Works on hosts that block SMTP
//     ports (Render's free plan). MAIL_FROM must be a sender verified in Brevo (Senders, Domains & Dedicated IPs).
//   - with nodemailer over SMTP (SMTP_* in .env): when there is no BREVO_API_KEY, and as the fallback when Brevo
//     refuses or can't be reached (daily limit used up, Brevo down…), if SMTP_USER and SMTP_PASSWORD are set.
//
// Emails are really sent in production, or anywhere with MAIL_ENABLED=true in .env (to test the emails locally).
// Otherwise nothing is sent and the log says which email would have gone out.
import nodemailer from "nodemailer";
import constant from "./constant.js";
import TEMPLATES from "./mailTemplates.js";

const { MAIL } = constant;

// ---------- Sending ----------

const port = Number(process.env.SMTP_PORT) || 587;
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465, // 465 = TLS from the start; 587 = STARTTLS
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    // nodemailer waits up to 2 minutes by default: a host that blocks SMTP ports would hang the request that long
    connectionTimeout: MAIL.TIMEOUT_MS,
    greetingTimeout: MAIL.TIMEOUT_MS,
    socketTimeout: MAIL.TIMEOUT_MS,
});

const isMailEnabled = () => process.env.NODE_ENV === "production" || process.env.MAIL_ENABLED === "true";

// "brevo" when BREVO_API_KEY is set, otherwise "smtp"
const provider = () => (process.env.BREVO_API_KEY ? "brevo" : "smtp");

// SMTP can be used (as the fallback of Brevo) only when its login is set
const hasSmtp = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);

// From: { name, address }. MAIL_FROM may be "a@b.com" (the name is APP_NAME) or "Name <a@b.com>"
const sender = () => {
    const appName = process.env.APP_NAME || "rôle.";
    const value = String(process.env.MAIL_FROM || process.env.SMTP_USER || "").trim();
    const match = value.match(/^"?([^"<]*?)"?\s*<([^>]+)>$/);
    return match ? { name: match[1].trim() || appName, address: match[2].trim() } : { name: appName, address: value };
};

// One call to Brevo's API. Returns the answer's JSON; throws with Brevo's error code / message (never the email's
// content) when Brevo refuses or can't be reached
const brevoRequest = async (path, { method = "GET", body } = {}) => {
    let response;
    try {
        response = await fetch(MAIL.BREVO_API_URL + path, {
            method,
            headers: { "api-key": process.env.BREVO_API_KEY, accept: "application/json", "content-type": "application/json" },
            body: body ? JSON.stringify(body) : undefined,
            signal: AbortSignal.timeout(MAIL.TIMEOUT_MS),
        });
    } catch (error) {
        throw new Error(`Brevo not reachable: ${error.name} ${error.message}`);
    }

    let answer = null;
    try {
        answer = await response.json();
    } catch {
        answer = null;
    }
    if (!response.ok) {
        // 401 = wrong API key; 400 "unauthorized sender" = MAIL_FROM isn't a verified sender in Brevo
        throw new Error(`Brevo HTTP ${response.status}: ${answer?.code ?? ""} ${answer?.message ?? ""}`.trim());
    }
    return answer;
};

// Brevo accepts an email from a sender it doesn't know and rejects it a moment later (only its logs show it), so the
// SMTP fallback could never catch that. Before using Brevo, check that MAIL_FROM is an active sender in Brevo or on a
// domain authenticated there (asked again every MAIL.SENDER_CHECK_MINUTES). Not verified → the email goes over SMTP.
let senderCheck = { address: null, ok: false, at: 0 };
const brevoKnowsSender = async () => {
    const address = sender().address.toLowerCase();
    if (senderCheck.address === address && Date.now() - senderCheck.at < MAIL.SENDER_CHECK_MINUTES * 60 * 1000) {
        return senderCheck.ok;
    }
    try {
        const [senders, domains] = await Promise.all([brevoRequest("/senders"), brevoRequest("/senders/domains")]);
        const domain = address.split("@")[1];
        const ok = (senders?.senders || []).some((s) => s.active && String(s.email).toLowerCase() === address)
            || (domains?.domains || []).some((d) => d.authenticated && String(d.domain_name).toLowerCase() === domain);
        if (!ok) {
            console.error(`mail: ${address} is not a verified sender in Brevo (Senders, Domains & Dedicated IPs): emails go over SMTP`);
        }
        senderCheck = { address, ok, at: Date.now() };
        return ok;
    } catch (error) {
        // Couldn't ask (Brevo down, key refused): not kept, and the send itself will fail and fall back to SMTP
        console.error("mail: couldn't check the sender in Brevo:", error.message);
        return true;
    }
};

const sendWithBrevo = ({ to, subject, html, text, template }) => {
    const from = sender();
    return brevoRequest("/smtp/email", {
        method: "POST",
        body: {
            sender: { name: from.name, email: from.address },
            to: [{ email: to }],
            subject,
            htmlContent: html,
            textContent: text,
            tags: [template], // filter by email type in Brevo's logs
        },
    });
};

// "rahul@gmail.com" → "ra…@gmail.com" for logs (an email address is personal data)
const maskForLog = (email) => String(email).replace(/^(.{2}).*@/, "$1…@");

// ---------- Layout ----------

// Brand colours (same as the website)
const C = { ink: "#1F2937", clay: "#B46D39", sand: "#F7F1E8", line: "#E8DFD3", text: "#1F2937", muted: "#8B8378", soft: "#5B5245", cream: "#F3E3D8", creamMuted: "#BFB3A5" };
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
    // The logo on the dark band (image 320 × 147, shown at 96 × 44). When images are blocked the alt text shows,
    // styled like the word mark; without MAIL.LOGO_URL the word mark is typed
    const logo = MAIL.LOGO_URL
        ? `<img src="${escapeHtml(MAIL.LOGO_URL)}" width="96" height="44" alt="${appName}" style="display:block;width:96px;height:44px;border:0;outline:none;text-decoration:none;font-family:${SERIF};font-size:28px;font-weight:700;color:${C.cream};" />`
        : `<span style="font-family:${SERIF};font-size:28px;font-weight:700;color:${C.cream};">${appName.replace(/\.$/, `<span style="color:${C.clay};">.</span>`)}</span>`;
    const p =(text, style = "") => `<p style="margin:0 0 14px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.soft};${style}">${rich(text)}</p>`;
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
            <td style="background:#FFFFFF;border:1px solid ${C.line};border-radius:20px;overflow:hidden;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="${C.ink}" style="background:${C.ink};border-radius:19px 19px 0 0;">
                <tr>
                  <td style="padding:24px 32px;">${logo}</td>
                  <td align="right" style="padding:24px 32px;font-family:${SANS};font-size:11px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:${C.creamMuted};">Verified hiring</td>
                </tr>
              </table>
              <div style="height:4px;background:${C.clay};line-height:4px;font-size:0;">&nbsp;</div>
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

const sendWithSmtp = ({ to, subject, html, text }) => transporter.sendMail({ from: sender(), to, subject, html, text });

// Sends one email: Brevo first (when BREVO_API_KEY is set), SMTP when Brevo fails or isn't set up.
// Returns { sent: true, via: "brevo" | "smtp" } (or { sent: false } when sending is off). Throws when every way
// failed, so callers can answer "we couldn't send the email" (rest_mail_failed)
const sendEmail = async ({ to, template, data }) => {
    const { subject, html, text } = renderEmail(template, data);
    if (!isMailEnabled()) {
        console.log(`[Email not sent: MAIL_ENABLED is off] ${template} → ${maskForLog(to)}`);
        return { sent: false };
    }

    // Brevo, unless MAIL_FROM isn't a verified sender there and SMTP can send instead
    if (provider() === "brevo" && (!hasSmtp() || await brevoKnowsSender())) {
        try {
            await sendWithBrevo({ to, subject, html, text, template });
            return { sent: true, via: "brevo" };
        } catch (error) {
            console.error(`mail.sendEmail: ${template} → ${maskForLog(to)} failed (brevo):`, error.message);
            if (!hasSmtp()) {
                throw error;
            }
            console.log(`mail.sendEmail: ${template} → ${maskForLog(to)} trying SMTP instead`);
        }
    }

    try {
        await sendWithSmtp({ to, subject, html, text });
        return { sent: true, via: "smtp" };
    } catch (error) {
        console.error(`mail.sendEmail: ${template} → ${maskForLog(to)} failed (smtp):`, error.message);
        throw error;
    }
};

// For emails that must not slow down or fail the request (security notices): sent in the background, errors logged
// (by sendEmail)
const sendEmailLater = (options) => {
    sendEmail(options).catch(() => {});
};

// Checks each way of sending without sending anything (scripts/mailTest.js verify). Brevo: reads the account the
// API key belongs to. SMTP: logs in. → { brevo, smtp }, each null (not set up), { ok: true, account? } or
// { ok: false, error }
const verifyConnection = async () => {
    const check = async (run) => {
        try {
            return { ok: true, ...(await run()) };
        } catch (error) {
            return { ok: false, error: error.message };
        }
    };
    const brevo = provider() === "brevo"
        ? await check(async () => {
            const account = await brevoRequest("/account");
            senderCheck.at = 0; // ask Brevo again now
            return { account: account?.companyName || account?.email || "", senderOk: await brevoKnowsSender() };
        })
        : null;
    const smtp = hasSmtp() || provider() === "smtp" ? await check(() => transporter.verify().then(() => ({}))) : null;
    return { brevo, smtp };
};

export default { sendEmail, sendEmailLater, renderEmail, isMailEnabled, verifyConnection, provider };
export { escapeHtml, TEMPLATES };
