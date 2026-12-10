// Digio: reads an Aadhaar card image for the identity step (DIGIO_* in .env).
// POST <DIGIO_BASE_URL>/v4/client/kyc/analyze/file/idcard, Basic auth (client id : client secret),
// form-data "front_part" = the image. Sandbox: https://ext.digio.in:444, production: https://api.digio.in.
//
// Aadhaar data: the image is only held in memory and passed on to Digio. Neither the image nor anything Digio
// reads from it (number, name, date of birth, address) is saved or logged by this server; the caller only learns
// whether it is an Aadhaar card and whether the name on it is the name the user typed
import constant from "./constant.js";

const { IDENTITY } = constant;
const ANALYZE_PATH = "/v4/client/kyc/analyze/file/idcard";
const MIME = { jpg: "image/jpeg", png: "image/png" };

// true when DIGIO_CLIENT_ID and DIGIO_CLIENT_SECRET are set
const isReady = () => Boolean(process.env.DIGIO_CLIENT_ID && process.env.DIGIO_CLIENT_SECRET);

// Digio's answer may hold the card's fields at the top or one level down (data / result / a list of detections).
// Returns the first object that has a name or a document type
const findCard = (body) => {
    const places = [body, body?.data, body?.result];
    for (const list of [body, body?.detections, body?.results, body?.data]) {
        if (Array.isArray(list)) {
            places.push(...list);
        }
    }
    return places.find((p) => p && typeof p === "object" && !Array.isArray(p) && (p.name || p.id_type || p.document_type)) || null;
};

// An Aadhaar number as printed: 12 digits, or masked with only the last 4 shown (XXXX XXXX 1234)
const looksLikeAadhaarNumber = (value) => {
    const text = String(value || "").replace(/\s|-/g, "");
    return /^\d{12}$/.test(text) || /^[x*]{8}\d{4}$/i.test(text);
};

// The words of a name, for comparing: lowercase letters only ("Rahul K. Sharma" → ["rahul", "k", "sharma"])
const nameWords = (name) => String(name || "").toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);

// The typed name and the card's name match when they have the same words, ignoring case, dots and spacing
// ("rahul k. sharma" = "RAHUL K SHARMA"; "Rahul Sharma" ≠ "Rahul Kumar Sharma": the full name as printed is needed)
const namesMatch = (typedName, cardName) => {
    const a = nameWords(typedName).join(" ");
    return a.length > 0 && a === nameWords(cardName).join(" ");
};

// Sends the image to Digio and checks the name on the card against typedName ("Name as on Aadhaar card").
// Returns { ok: true } or { errorKey }: rest_identity_unreadable (not read / not a card), rest_identity_not_aadhaar,
// rest_identity_name_mismatch, rest_identity_unavailable (Digio down, timed out or refused our keys)
const checkAadhaar = async ({ buffer, fileType, typedName }) => {
    const baseUrl = (process.env.DIGIO_BASE_URL || IDENTITY.DIGIO_SANDBOX_URL).replace(/\/+$/, "");
    const auth = Buffer.from(`${process.env.DIGIO_CLIENT_ID}:${process.env.DIGIO_CLIENT_SECRET}`).toString("base64");
    const form = new FormData();
    form.append("front_part", new Blob([buffer], { type: MIME[fileType] }), `aadhaar_front.${fileType}`);

    let response;
    try {
        response = await fetch(baseUrl + ANALYZE_PATH, {
            method: "POST",
            headers: { Authorization: `Basic ${auth}` },
            body: form,
            signal: AbortSignal.timeout(IDENTITY.TIMEOUT_MS),
        });
    } catch (error) {
        console.error("digio.checkAadhaar: request failed:", error.name, error.message);
        return { errorKey: "rest_identity_unavailable" };
    }

    let body = null;
    try {
        body = await response.json();
    } catch {
        body = null;
    }

    if (!response.ok) {
        // Only Digio's error code / message are logged, never the rest of the answer
        console.error("digio.checkAadhaar: HTTP", response.status, body?.code ?? "", body?.message ?? "");
        // 401 / 403: our keys are wrong; 5xx: Digio is down. Anything else: the image couldn't be used
        if (response.status === 401 || response.status === 403 || response.status >= 500) {
            return { errorKey: "rest_identity_unavailable" };
        }
        return { errorKey: "rest_identity_unreadable" };
    }

    const card = findCard(body);
    if (!card) {
        // Field names only (no values), to see what Digio sent if its answer has another shape
        console.error("digio.checkAadhaar: no card in the answer; keys:", body && typeof body === "object" ? Object.keys(body) : typeof body);
        return { errorKey: "rest_identity_unreadable" };
    }

    const idType = String(card.id_type || card.document_type || card.type || "").toLowerCase();
    const idNumber = card.id_no || card.id_number || card.document_number;
    if (!idType.includes("aadhaar") && !idType.includes("aadhar") && !looksLikeAadhaarNumber(idNumber)) {
        return { errorKey: "rest_identity_not_aadhaar" };
    }
    if (!card.name) {
        return { errorKey: "rest_identity_unreadable" };
    }
    if (!namesMatch(typedName, card.name)) {
        return { errorKey: "rest_identity_name_mismatch" };
    }
    return { ok: true };
};

export default { isReady, checkAadhaar, namesMatch };
