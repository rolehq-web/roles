// What each email says. Every email is sent with mail.sendEmail({ to, template: "<name>", data }) and drawn by the
// one layout in config/mail.js, so a new email is only a new entry here.
//
// An entry gets `data` (what the caller passed) and returns:
//   subject    the email's subject line
//   preheader  the grey line inboxes show after the subject (optional)
//   title      the heading inside the email
//   greeting   "Hi Rahul," (optional; leave out for people we don't know yet)
//   paragraphs text blocks. Plain text: it is escaped. **like this** becomes bold
//   code       a 6-digit code shown big (optional), with codeNote under it
//   button     { label, url } (optional)
//   note       small print at the bottom of the card (optional)
import constant from "./constant.js";

const appName = () => process.env.APP_NAME || "rôle.";
const minutes = () => constant.OTP_EXPIRY_MINUTES;
// "Hi Rahul," (first name only)
const hi = (name) => {
    const first = String(name || "").trim().split(/\s+/)[0];
    return first ? `Hi ${first},` : "Hi,";
};
// The frontend's address, for links in emails (e.g. https://role.example.com/forgot-password)
const appLink = (pathname) => `${constant.ADMIN_PANEL_URL.replace(/\/$/, "")}${pathname}`;

// "rahul@gmail.com" → "ra•••@gmail.com", so an email about an address change doesn't show the whole new address
const maskEmail = (email) => {
    const [local, domain] = String(email || "").split("@");
    return domain ? `${local.slice(0, 2)}•••@${domain}` : "";
};

// The code emails: what each code is for (data.purpose)
const CODE_TEXT = {
    signup: {
        subject: () => `Your ${appName()} sign-up code`,
        title: "Confirm your email",
        intro: () => `Enter this code on the sign-up screen to confirm this is your email and create your ${appName()} account.`,
        unknown: "If you didn't try to sign up, you can ignore this email. No account is created without this code.",
    },
    forgot_password: {
        subject: () => `Reset your ${appName()} password`,
        title: "Reset your password",
        intro: () => "Enter this code with your new password to reset it. After the reset you are logged out on every device.",
        unknown: "If you didn't ask to reset your password, ignore this email. Your password stays the same.",
    },
    email_change: {
        subject: () => `Confirm your new ${appName()} email`,
        title: "Confirm your new email",
        intro: () => `Enter this code in ${appName()} to make this your new login email.`,
        unknown: "If you didn't ask for this, ignore this email. Nothing changes without this code.",
    },
    work_email: {
        subject: () => `Confirm your work email for ${appName()}`,
        title: "Confirm your work email",
        intro: () => `Enter this code in ${appName()} to confirm this mailbox belongs to your company.`,
        unknown: "If you didn't ask for this, ignore this email.",
    },
};

const TEMPLATES = {
    // A 6-digit code. data: { code, purpose: signup | forgot_password | email_change | work_email, name? }
    otp: ({ code, purpose, name }) => {
        const t = CODE_TEXT[purpose];
        if (!t) {
            throw new Error(`mail template otp: unknown purpose "${purpose}"`);
        }
        return {
            subject: t.subject(),
            preheader: `Your code is ${code}. It expires in ${minutes()} minutes.`,
            title: t.title,
            greeting: hi(name),
            paragraphs: [t.intro()],
            code,
            codeNote: `Expires in ${minutes()} minutes`,
            note: `**Never share this code** with anyone, including ${appName()} staff. ${t.unknown}`,
        };
    },

    // After a password reset. data: { name }
    password_changed: ({ name }) => ({
        subject: `Your ${appName()} password was changed`,
        preheader: "If this wasn't you, reset your password now.",
        title: "Your password was changed",
        greeting: hi(name),
        paragraphs: [
            `The password of your ${appName()} account was just reset, and you were logged out on every device.`,
            "If this was you, there is nothing else to do.",
            "**If it wasn't you,** reset your password now and contact our support team.",
        ],
        button: { label: "Reset my password", url: appLink("/forgot-password") },
    }),

    // To the OLD address after the login email changed. data: { name, newEmail }
    email_changed: ({ name, newEmail }) => ({
        subject: `Your ${appName()} email was changed`,
        preheader: "Your account now uses a different email.",
        title: "Your login email was changed",
        greeting: hi(name),
        paragraphs: [
            `Your ${appName()} account now logs in with **${maskEmail(newEmail)}** instead of this address.`,
            "**If you didn't make this change,** contact our support team right away.",
        ],
    }),

    // After the account was deleted. data: { name }
    account_deleted: ({ name }) => ({
        subject: `Your ${appName()} account was deleted`,
        preheader: "Your account and its documents have been removed.",
        title: "Your account was deleted",
        greeting: hi(name),
        paragraphs: [
            `Your ${appName()} account has been deleted. Your verification documents, profile card and job applications were removed, and you were logged out on every device.`,
            "You can sign up again with this email at any time.",
        ],
        note: "If you didn't delete your account, contact our support team.",
    }),

    // To the client a freelancer named in "Client attestation". data: { clientName, freelancer, token }.
    // The link opens the answer page (yes / no), no account needed
    client_attestation: ({ clientName, freelancer, token }) => ({
        subject: `${freelancer} named you as a client on ${appName()}`,
        preheader: "Did you work with them? One click to answer.",
        title: "Did you work with this freelancer?",
        greeting: hi(clientName),
        paragraphs: [
            `**${freelancer}** is verifying their freelance work on ${appName()}, a hiring app, and named you as a client they worked for.`,
            "Please tell us whether that is true. It takes one click, and you don't need an account.",
        ],
        button: { label: "Answer yes or no", url: appLink(`/attest?token=${encodeURIComponent(token)}`) },
        note: `The link works for ${constant.CLIENT_ATTESTATION.LINK_DAYS} days. If you don't know this person, open it and answer **No**. Your email is used only for this question.`,
    }),

    // Any other message (announcements, one-off emails), no code needed.
    // data: { subject, title, name?, paragraphs: [...], button?: { label, url }, note? }
    message: ({ subject, title, name, paragraphs = [], button, note, preheader }) => ({
        subject,
        preheader,
        title,
        greeting: name === undefined ? undefined : hi(name),
        paragraphs,
        button,
        note,
    }),
};

export default TEMPLATES;
