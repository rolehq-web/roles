// A recruiter's Credits (their reputation, shown as the badge on every job card) and the warnings of both roles.
// Nothing is stored: everything is worked out from what already happened (requests and their replies, outcomes in
// chats, verification, activity), so it is always the live value. The rules are the ones the app shows in
// "How Credits work" and on Account → Warnings.

// Points per event, in the order the app's breakdown lists them (BadgeModal)
export const CREDIT_RULES = [
    ["profile", 5],     // company profile completed (verification done), once
    ["reply_24", 2],    // replied to a request within 24 hours (any reply counts, a decline too)
    ["reply_48", 1],    // replied in 24 to 48 hours
    ["outcome", 3],     // recorded the outcome in a chat: Hired or Not selected
    ["friend", 2],      // a friend invited completed verification (no invites yet: always 0)
    ["reply_60", -1],   // replied in 48 to 60 hours
    ["reply_late", -3], // replied after 60 hours, or never replied
    ["no_reply", -3],   // no reply by the request's end (15 days): on top of reply_late, so -6 in all
    ["friend_lied", -3], // a friend invited was found to have lied (no invites yet: always 0)
];
const POINTS = Object.fromEntries(CREDIT_RULES);
const HOUR = 3_600_000;

// The event a reply earns, from how long it took
const replyEvent = (hours) => (hours <= 24 ? "reply_24" : hours <= 48 ? "reply_48" : hours <= 60 ? "reply_60" : "reply_late");

// events: [{ at: Date, key }] (any order). The balance never goes below zero.
// → { total, breakdown: { key: count }, zeros (times it fell to 0), peak (highest balance), halved }
export const recruiterCredits = (events) => {
    const breakdown = Object.fromEntries(CREDIT_RULES.map(([key]) => [key, 0]));
    let total = 0;
    let peak = 0;
    let zeros = 0;
    for (const { key } of [...events].sort((a, b) => a.at - b.at)) {
        breakdown[key] += 1;
        const before = total;
        total = Math.max(0, total + POINTS[key]);
        peak = Math.max(peak, total);
        if (before > 0 && total === 0) {
            zeros += 1;
            peak = 0; // a new climb starts after a warning
        }
    }
    // "Your Credits have halved": an alert, not a strike
    const halved = total > 0 && peak >= 4 && total <= peak / 2;
    return { total, breakdown, zeros, peak, halved };
};

// The events of a recruiter from their rows:
// requests: requests job seekers sent them [{ status, created_at, responded_at, expires_at }]
// outcomes: [{ created_at }] (Hired / Not selected recorded), verifiedAt: verification_completed_at or null
export const creditEvents = ({ requests, outcomes, verifiedAt }) => {
    const events = [];
    if (verifiedAt) {
        events.push({ at: new Date(verifiedAt), key: "profile" });
    }
    for (const r of requests) {
        if (r.responded_at) {
            const hours = (new Date(r.responded_at) - new Date(r.created_at)) / HOUR;
            events.push({ at: new Date(r.responded_at), key: replyEvent(hours) });
        } else if (new Date(r.expires_at).getTime() <= Date.now()) {
            // never answered: late, and the extra no-reply penalty
            events.push({ at: new Date(r.expires_at), key: "reply_late" }, { at: new Date(r.expires_at), key: "no_reply" });
        }
    }
    for (const o of outcomes) {
        events.push({ at: new Date(o.created_at), key: "outcome" });
    }
    return events;
};

// Recruiter warnings: 0 none, 1 alert (Credits halved), 2 Warning 1, 3 Warning 2, 4 suspension (third time at zero)
export const recruiterWarning = ({ zeros, halved }) => (zeros > 0 ? Math.min(4, zeros + 1) : halved ? 1 : 0);

// Job seeker warnings: 30 days with no swipe, reply, profile edit, message or application is one warning.
// times: the days with activity (any order), from sign-up on. → { level: 0–3 (3 = suspension), inactive_days }
export const INACTIVE_DAYS = 30;
export const seekerWarning = (times, now = Date.now()) => {
    const days = [...times].map((t) => new Date(t).getTime()).sort((a, b) => a - b);
    let gaps = 0;
    for (let i = 1; i < days.length; i += 1) {
        if (days[i] - days[i - 1] >= INACTIVE_DAYS * 24 * HOUR) gaps += 1;
    }
    const last = days[days.length - 1] ?? now;
    const idle = Math.floor((now - last) / (24 * HOUR));
    if (idle >= INACTIVE_DAYS) gaps += 1;
    return { level: Math.min(3, gaps), inactive_days: idle };
};

export default { CREDIT_RULES, recruiterCredits, creditEvents, recruiterWarning, seekerWarning, INACTIVE_DAYS };
