// Try the emails without going through the app.
//
//   npm run mail:test -- preview                      writes every email as an HTML file to storage/mail-previews/
//   npm run mail:test -- verify                       checks the SMTP login (SMTP_* in .env), sends nothing
//   npm run mail:test -- send you@example.com         sends one sample of every email to that address
//   npm run mail:test -- send you@example.com otp     only one template (otp, password_changed, email_changed,
//                                                     account_deleted, client_attestation, message)
import "dotenv/config";
import fs from "fs";
import path from "path";
import mail from "../config/mail.js";

// Sample data for each template (otp is sent once per purpose)
const SAMPLES = [
    ["otp", "otp-signup", { code: "482915", purpose: "signup" }],
    ["otp", "otp-forgot-password", { code: "730264", purpose: "forgot_password", name: "Rahul Sharma" }],
    ["otp", "otp-email-change", { code: "195837", purpose: "email_change", name: "Rahul Sharma" }],
    ["otp", "otp-work-email", { code: "604421", purpose: "work_email", name: "Priya Mehta" }],
    ["password_changed", "password-changed", { name: "Rahul Sharma" }],
    ["email_changed", "email-changed", { name: "Rahul Sharma", newEmail: "rahul.new@example.com" }],
    ["account_deleted", "account-deleted", { name: "Rahul Sharma" }],
    ["client_attestation", "client-attestation", { clientName: "Priya Mehta", freelancer: "Rahul Sharma", token: "sample-token" }],
    ["message", "message", {
        subject: "Welcome to rôle.",
        title: "You're in",
        name: "Rahul Sharma",
        paragraphs: ["Your documents are being checked. You can use rôle. the whole time.", "**Tip:** finish your profile card so recruiters can find you."],
        button: { label: "Open rôle.", url: "https://example.com" },
    }],
];

const [command, to, only] = process.argv.slice(2);

const run = async () => {
    if (command === "preview") {
        const dir = path.join("storage", "mail-previews");
        await fs.promises.mkdir(dir, { recursive: true });
        for (const [template, file, data] of SAMPLES) {
            const { subject, html, text } = mail.renderEmail(template, data);
            await fs.promises.writeFile(path.join(dir, `${file}.html`), html);
            await fs.promises.writeFile(path.join(dir, `${file}.txt`), `Subject: ${subject}\n\n${text}`);
            console.log(`✓ ${file}.html  (${subject})`);
        }
        console.log(`\nOpen the files in ${path.resolve(dir)} in a browser.`);
        return;
    }

    if (command === "verify") {
        await mail.verifyConnection();
        console.log(`✓ SMTP login works (${process.env.SMTP_HOST || "smtp.gmail.com"}:${process.env.SMTP_PORT || 587} as ${process.env.SMTP_USER})`);
        console.log(mail.isMailEnabled()
            ? "✓ Emails are sent (production or MAIL_ENABLED=true)"
            : "! The app doesn't send emails yet: add MAIL_ENABLED=true to .env (this script sends anyway)");
        return;
    }

    if (command === "send" && to) {
        process.env.MAIL_ENABLED = "true"; // this script always really sends
        const samples = SAMPLES.filter(([template]) => !only || template === only);
        if (samples.length === 0) {
            throw new Error(`No template "${only}"`);
        }
        for (const [template, file, data] of samples) {
            await mail.sendEmail({ to, template, data });
            console.log(`✓ sent ${file}`);
        }
        console.log(`\nCheck the inbox (and spam) of ${to}.`);
        return;
    }

    console.log("Usage: npm run mail:test -- preview | verify | send <email> [template]");
};

run().catch((error) => {
    console.error("✗", error.message);
    process.exit(1);
});
