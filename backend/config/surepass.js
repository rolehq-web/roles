// Surepass "DigiLocker via link": the identity step (SUREPASS_* in .env). The user logs in to DigiLocker on Surepass's
// page and shares their Aadhaar from there, so there is no card photo and no Aadhaar number to type here.
//   1. POST /api/v1/digilocker/initialize                   → client_id + the link the user opens
//   2. the user finishes on that page and is sent back to our redirect_url
//   3. GET  /api/v1/digilocker/status/<client_id>           → finished, failed or still open
//      GET  /api/v1/digilocker/download-aadhaar/<client_id> → the Aadhaar data: the proof that it is done
// Bearer token. Sandbox https://sandbox.surepass.app, production https://kyc-api.surepass.app.
//
// Aadhaar data: the caller learns whether a real Aadhaar was shared and its date of birth (for the job seeker's card).
// Everything else Surepass sends (name, number, address, photo, XML link) is dropped here. Nothing is logged
import constant from "./constant.js";

const { IDENTITY } = constant;

// true when SUREPASS_API_TOKEN is set
const isReady = () => Boolean(process.env.SUREPASS_API_TOKEN);

// client_id goes into a URL path and into our signed session: letters, digits, _ and - only
const CLIENT_ID = /^[A-Za-z0-9_-]{1,128}$/;

// One call to Surepass. Returns { ok, status, data } (data = the "data" of its answer), or { errorKey } when Surepass
// is down, timed out, refused our token or has no credit left. Only its message_code is logged, never the answer
const call = async (method, path, body) => {
    const baseUrl = (process.env.SUREPASS_BASE_URL || IDENTITY.SANDBOX_URL).replace(/\/+$/, "");
    const where = `surepass ${method} ${path.split("/")[1]}`; // without the client_id
    let response;
    let answer = null;
    try {
        response = await fetch(`${baseUrl}/api/v1/digilocker${path}`, {
            method,
            headers: {
                Authorization: `Bearer ${process.env.SUREPASS_API_TOKEN}`,
                ...(body ? { "Content-Type": "application/json" } : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
            signal: AbortSignal.timeout(IDENTITY.TIMEOUT_MS),
        });
        answer = await response.json().catch(() => null);
    } catch (error) {
        console.error(`${where}: request failed:`, error.name);
        return { errorKey: "rest_identity_unavailable" };
    }

    const ok = response.ok && answer?.success === true;
    if (!ok) {
        console.error(`${where}: HTTP`, response.status, answer?.message_code ?? "");
        // 401 / 402 / 403: our token or credits, 429: too many calls, 5xx: Surepass or DigiLocker is down
        if ([401, 402, 403, 429].includes(response.status) || response.status >= 500) {
            return { errorKey: "rest_identity_unavailable" };
        }
    }
    return { ok, status: response.status, data: answer?.data ?? null };
};

// Starts a DigiLocker session. Returns { clientId, url } (url = the page the user opens) or { errorKey }
const startDigilocker = async (redirectUrl) => {
    if (!redirectUrl.startsWith("https://")) {
        // Surepass refuses other URLs. In production this means ADMIN_PANEL_URL is wrong
        console.error("surepass.startDigilocker: the return address must start with https:// (check ADMIN_PANEL_URL, or SUREPASS_RETURN_URL locally)");
        return { errorKey: "rest_identity_unavailable" };
    }
    const result = await call("POST", "/initialize", {
        data: { ...IDENTITY.DIGILOCKER_OPTIONS, expiry_minutes: IDENTITY.LINK_MINUTES, redirect_url: redirectUrl },
    });
    if (result.errorKey) {
        return result;
    }
    const clientId = String(result.data?.client_id || "");
    const url = String(result.data?.url || "");
    if (!result.ok || !CLIENT_ID.test(clientId) || !url.startsWith("https://")) {
        // Field names only, to see what came back if the answer has another shape
        console.error("surepass.startDigilocker: no client_id / url in the answer; keys:", Object.keys(result.data || {}));
        return { errorKey: "rest_identity_unavailable" };
    }
    return { clientId, url };
};

// The date of birth as "YYYY-MM-DD" (from that, DD-MM-YYYY or DD/MM/YYYY), or null: some Aadhaars hold only the year
const readBirthDate = (value) => {
    const text = String(value || "").trim();
    const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const indian = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
    const date = iso ? text : indian ? `${indian[3]}-${indian[2]}-${indian[1]}` : null;
    const time = date ? new Date(`${date}T00:00:00Z`) : null;
    // A day that doesn't exist (31 Feb) is invalid or turns into another day
    if (!time || Number.isNaN(time.getTime()) || time.toISOString().slice(0, 10) !== date) {
        return null;
    }
    return date >= "1900-01-01" && time.getTime() < Date.now() ? date : null;
};

// Has the user of this session shared their Aadhaar? Returns { ok: true, birthDate: "YYYY-MM-DD" | null } or { errorKey }:
// rest_identity_not_completed (closed, cancelled or not finished), rest_identity_not_aadhaar (no Aadhaar in that
// DigiLocker account), rest_identity_unavailable
const checkDigilocker = async (clientId) => {
    // Asked first so the Aadhaar isn't downloaded for a session that is still open or failed
    const session = await call("GET", `/status/${clientId}`);
    if (session.errorKey) {
        return session;
    }
    if (!session.ok || session.data?.failed === true || session.data?.completed === false) {
        return { errorKey: "rest_identity_not_completed" };
    }

    const result = await call("GET", `/download-aadhaar/${clientId}`);
    if (result.errorKey) {
        return result;
    }
    if (!result.ok) {
        return { errorKey: "rest_identity_not_completed" };
    }
    // The step is verified only on real Aadhaar data: a name and a (masked) number ending in 4 digits
    const aadhaar = result.data?.aadhaar_xml_data;
    if (!aadhaar?.full_name || !/\d{4}$/.test(String(aadhaar.masked_aadhaar || ""))) {
        // Field names only, to see what came back if the answer has another shape
        console.error("surepass.checkDigilocker: no Aadhaar in the answer; keys:", Object.keys(result.data || {}), Object.keys(aadhaar || {}));
        return { errorKey: "rest_identity_not_aadhaar" };
    }
    return { ok: true, birthDate: readBirthDate(aadhaar.dob) };
};

export default { isReady, startDigilocker, checkDigilocker };
