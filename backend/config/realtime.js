// Real-time chat: a WebSocket (the `ws` package) that only pushes events to the app. Messages are still sent with
// the REST APIs, so validation, transactions and rate limits stay in one place.
//
// 1. The app asks POST /api/v1/chats/realtime-ticket through the frontend proxy (so with the api-key and the login
//    token) → { ticket, url }. ticket = "<user id>.<device id>.<expiry>.<HMAC>", signed with JWT_WEB_TOKEN and valid
//    REALTIME.TICKET_SECONDS: the login token never goes into a URL and the api-key never reaches the browser.
// 2. The browser opens url?ticket=… straight to this server (the Next.js proxy can't carry a WebSocket).
// 3. On the upgrade: the Origin must be ADMIN_PANEL_URL, the ticket valid and the device still logged in. The socket
//    is then kept under its user id.
// 4. Modules call realtime.sendTo(userId, event) after a change is saved. Events: message:new, chat:read,
//    matching:changed (realtime.matchingChanged: which lists of Requests / Matches / Applied to load again).
// 5. The only thing the app sends: { type: "typing", chat_id } while writing → the other side of that chat gets
//    { type: "typing", chat_id } (nothing stored). See onClientMessage for the limits.
//
// Every PING_SECONDS dead sockets are dropped; every RECHECK_SECONDS the sockets of logged-out devices and of blocked,
// deleted or failed-verification accounts are closed (code 4001).
// Works with one server process. With several, events must be shared (Redis pub/sub or Postgres LISTEN / NOTIFY).
import crypto from "crypto";
import { WebSocketServer, WebSocket } from "ws";
import db from "./db.js";
import constant from "./constant.js";

const { REALTIME, VERIFICATION_STATUS } = constant;

// user id → the Set of that user's open sockets (tabs and devices)
const sockets = new Map();

// ---------- Tickets ----------

const sign = (body) => crypto.createHmac("sha256", process.env.JWT_WEB_TOKEN).update(`realtime:${body}`).digest("base64url");

const makeTicket = (userId, deviceId) => {
    const expires = Math.floor(Date.now() / 1000) + REALTIME.TICKET_SECONDS;
    const body = `${userId}.${deviceId}.${expires}`;
    return `${body}.${sign(body)}`;
};

// → { userId, deviceId }, or null when the ticket is malformed, forged or expired
const readTicket = (ticket) => {
    const parts = String(ticket || "").split(".");
    if (parts.length !== 4) {
        return null;
    }
    const [userId, deviceId, expires, signature] = parts;
    const expected = Buffer.from(sign(`${userId}.${deviceId}.${expires}`));
    const given = Buffer.from(signature);
    if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
        return null;
    }
    if (Number(expires) < Date.now() / 1000) {
        return null;
    }
    return { userId: Number(userId), deviceId: Number(deviceId) };
};

// The devices (of these ids) that are still logged in, on an account that may use the app: the same rules as
// tokenMiddleware
const loggedInDevices = async (deviceIds) => {
    const result = await db.query(
        `SELECT d.id FROM user_devices d
         JOIN users u ON u.id = d.user_id AND u.is_deleted = 0 AND u.is_active = 1
                     AND u.verification_status IS DISTINCT FROM $2
         WHERE d.id = ANY($1::bigint[]) AND d.is_active = 1 AND d.is_deleted = 0 AND d.token_hash IS NOT NULL`,
        [deviceIds, VERIFICATION_STATUS.FAILED],
    );
    return new Set(result.rows.map((row) => Number(row.id)));
};

// ---------- Sockets ----------

// The other person of a chat (chat_id = the chat's id, the pair's oldest match), when this socket's user is in it
// and it is still open; null otherwise. Asked in the database once per socket and chat, then kept on the socket
const otherSideOf = async (ws, chatId) => {
    if (!ws.chats.has(chatId)) {
        if (ws.chats.size >= REALTIME.TYPING.CHATS_PER_SOCKET) {
            return null;
        }
        ws.chats.set(chatId, null); // while asking: a second typing for this chat doesn't ask again
        const result = await db.query(
            `SELECT m.candidate_id, m.employer_id FROM matches m
             WHERE m.id = $1 AND m.is_deleted = 0 AND (m.candidate_id = $2 OR m.employer_id = $2)
               AND EXISTS (SELECT 1 FROM matches o WHERE o.candidate_id = m.candidate_id AND o.employer_id = m.employer_id
                           AND o.is_deleted = 0 AND o.status = 'active')`,
            [chatId, ws.userId],
        );
        const pair = result.rows[0];
        const otherId = pair ? (Number(pair.candidate_id) === ws.userId ? Number(pair.employer_id) : Number(pair.candidate_id)) : null;
        ws.chats.set(chatId, otherId);
    }
    return ws.chats.get(chatId);
};

// What the app sends: only { type: "typing", chat_id }. One per TYPING.MIN_GAP_MS per socket is handled (the rest
// dropped); anything else is ignored
const onClientMessage = async (ws, data) => {
    const now = Date.now();
    if (now - ws.lastTyping < REALTIME.TYPING.MIN_GAP_MS) {
        return;
    }
    let event;
    try {
        event = JSON.parse(String(data));
    } catch {
        return;
    }
    const chatId = Number(event?.chat_id);
    if (event?.type !== "typing" || !Number.isSafeInteger(chatId) || chatId <= 0) {
        return;
    }
    ws.lastTyping = now;
    try {
        const otherId = await otherSideOf(ws, chatId);
        if (otherId) sendTo(otherId, { type: "typing", chat_id: chatId });
    } catch (error) {
        console.error("realtime.typing:", error.message);
    }
};

const keep = (ws, who) => {
    ws.userId = who.userId;
    ws.deviceId = who.deviceId;
    ws.alive = true;
    ws.chats = new Map(); // chat id → the other person (otherSideOf)
    ws.lastTyping = 0;
    if (!sockets.has(who.userId)) {
        sockets.set(who.userId, new Set());
    }
    sockets.get(who.userId).add(ws);

    ws.on("pong", () => {
        ws.alive = true;
    });
    // Only "typing" is read (maxPayload closes the socket on anything big)
    ws.on("message", (data) => void onClientMessage(ws, data));
    ws.on("error", () => ws.terminate());
    ws.on("close", () => {
        const mine = sockets.get(who.userId);
        if (mine) {
            mine.delete(ws);
            if (mine.size === 0) sockets.delete(who.userId);
        }
    });
    ws.send(JSON.stringify({ type: "ready" }));
};

// Closes the connection before it becomes a WebSocket
const refuse = (socket, status) => {
    socket.write(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    socket.destroy();
};

// Hooks the WebSocket into the HTTP server (server.js, after app.listen)
const attach = (server) => {
    const wss = new WebSocketServer({ noServer: true, maxPayload: REALTIME.MAX_PAYLOAD_BYTES });
    const allowedOrigin = constant.ADMIN_PANEL_URL.replace(/\/+$/, "");

    server.on("upgrade", async (req, socket, head) => {
        socket.on("error", () => socket.destroy());
        try {
            const url = new URL(req.url, "http://localhost");
            if (url.pathname !== REALTIME.PATH) {
                return refuse(socket, "404 Not Found");
            }
            // Only the frontend may open one (browsers always send Origin; a WebSocket has no CORS)
            if (String(req.headers.origin || "").replace(/\/+$/, "") !== allowedOrigin) {
                return refuse(socket, "403 Forbidden");
            }
            const who = readTicket(url.searchParams.get("ticket"));
            if (!who) {
                return refuse(socket, "401 Unauthorized");
            }
            const allowed = await loggedInDevices([who.deviceId]);
            if (!allowed.has(who.deviceId)) {
                return refuse(socket, "401 Unauthorized");
            }
            if ((sockets.get(who.userId)?.size || 0) >= REALTIME.MAX_PER_USER) {
                return refuse(socket, "429 Too Many Requests");
            }
            wss.handleUpgrade(req, socket, head, (ws) => keep(ws, who));
        } catch (error) {
            console.error("realtime.upgrade:", error.message);
            refuse(socket, "500 Internal Server Error");
        }
    });

    // Dead connections (a phone that lost the network) never send "close": ping them and drop the silent ones
    setInterval(() => {
        for (const ws of wss.clients) {
            if (!ws.alive) {
                ws.terminate();
                continue;
            }
            ws.alive = false;
            ws.ping();
        }
    }, REALTIME.PING_SECONDS * 1000).unref();

    // Logged out, blocked, deleted, verification failed: close their sockets too
    setInterval(async () => {
        const open = [...wss.clients];
        if (open.length === 0) return;
        try {
            const allowed = await loggedInDevices([...new Set(open.map((ws) => ws.deviceId))]);
            for (const ws of open) {
                if (!allowed.has(ws.deviceId)) ws.close(4001, "logged out");
            }
        } catch (error) {
            console.error("realtime.recheck:", error.message);
        }
    }, REALTIME.RECHECK_SECONDS * 1000).unref();
};

// Sends an event to every open socket of this user (nothing happens when they aren't connected)
const sendTo = (userId, event) => {
    const mine = sockets.get(Number(userId));
    if (!mine) return;
    const text = JSON.stringify(event);
    for (const ws of mine) {
        if (ws.readyState === WebSocket.OPEN) ws.send(text);
    }
};

// Requests, matches or applications changed for this user: { type: "matching:changed", lists } with the lists the app
// should load again (received, sent, matches, applied). Only names: the app asks for that one list, never the deck
const matchingChanged = (userId, lists) => sendTo(userId, { type: "matching:changed", lists });

export default { attach, makeTicket, sendTo, matchingChanged };
