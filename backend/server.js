// Must be the first import so every module below sees the .env values
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import db from "./config/db.js";
import Codes from "./config/status_codes.js";
import middleware from "./middleware/middleware.js";
import authRoutes from "./modules/v1/routes/authRoute.js";
import onboardingRoutes from "./modules/v1/routes/onboardingRoute.js";
import jobRoutes from "./modules/v1/routes/jobRoute.js";
import profileRoutes from "./modules/v1/routes/profileRoute.js";
import accountRoutes from "./modules/v1/routes/accountRoute.js";
import resumeRoutes from "./modules/v1/routes/resumeRoute.js";
import matchingRoutes from "./modules/v1/routes/matchingRoute.js";
import chatRoutes from "./modules/v1/routes/chatRoute.js";
import reportRoutes from "./modules/v1/routes/reportRoute.js";
import startCronJobs from "./config/cron.js";
import realtime from "./config/realtime.js";
import constant from "./config/constant.js";

// Without these the server would run but logins / OTPs / encrypted bodies would be unsafe or broken
const REQUIRED_ENV = ["API_KEY", "JWT_WEB_TOKEN", "OTP_SECRET", "FILE_ENCRYPTION_KEY", "KEY", "IV"];
const missingEnv = REQUIRED_ENV.filter((name) => !process.env[name]);
if (missingEnv.length > 0) {
  console.error(`✗ Missing in .env: ${missingEnv.join(", ")}`);
  process.exit(1);
}

const PORT = constant.PORT;
const app = express();

// Security headers (and no "X-Powered-By: Express"). cross-origin: the frontend on another domain may show /uploads images
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// Behind a host's proxy (e.g. Render): take the visitor's IP from X-Forwarded-For
app.set("trust proxy", 1);

// Health check for the host / uptime monitors: no api-key, no token, no database query
app.get("/health", (req, res) => res.json({ status: "ok", uptime_seconds: Math.round(process.uptime()) }));

app.use(cors({
  origin: constant.ADMIN_PANEL_URL,
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));

// Bodies larger than 100 KB are refused (files go through multer, not these)
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(express.json({ limit: "100kb" }));
app.use(express.text({ type: "text/plain", limit: "100kb" })); // encrypted bodies arrive as text/plain

// Resolve response language from the Accept-Language header (en / hi / gu)
app.use(middleware.extractHeaderLanguage);

app.use("/uploads", express.static("uploads"));

// The visitor's IP sent by the frontend's proxy (with the api-key), so per-IP limits count each visitor, not the frontend
app.use(middleware.clientIp);
// Every API request from one IP, before the api-key and token checks reach the database (constant.RATE_LIMITS.API_PER_IP)
app.use(middleware.rateLimiter(constant.RATE_LIMITS.API_PER_IP.max, constant.RATE_LIMITS.API_PER_IP.minutes));
app.use(middleware.checkApi);
app.use(middleware.decryption);
app.use(middleware.tokenMiddleware);
// Every API of a logged-in account (constant.RATE_LIMITS.API), on top of each route's own limit
app.use(middleware.apiRateLimiter);

// API Routes
app.use("/api/v1/auth/", authRoutes);
app.use("/api/v1/onboarding/", onboardingRoutes);
app.use("/api/v1/jobs/", jobRoutes);
app.use("/api/v1/profile/", profileRoutes);
app.use("/api/v1/account/", accountRoutes);
app.use("/api/v1/resumes/", resumeRoutes);
app.use("/api/v1/matching/", matchingRoutes);
app.use("/api/v1/chats/", chatRoutes);
app.use("/api/v1/reports/", reportRoutes);

// Unknown route → JSON 404 instead of Express's HTML page
app.use((req, res) => middleware.sendApiResponse(res, Codes.NOT_FOUND, Codes.RESPONSE_ERROR, "rest_route_not_found", null));

// Bad JSON / rejected uploads / unexpected errors → JSON response instead of Express's HTML page
app.use((err, req, res, next) => {
  // Uploads: a file too big, too many files (or in the wrong field), a file type that isn't allowed
  if (err.code === "LIMIT_FILE_SIZE") {
    return middleware.sendError(res, "rest_file_too_large");
  }
  if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
    return middleware.sendError(res, "rest_too_many_files");
  }
  if (err.name === "MulterError" || err.code === "INVALID_FILE_TYPE") {
    return middleware.sendApiResponse(res, Codes.SUCCESS, Codes.RESPONSE_ERROR, "rest_invalid_file", null);
  }
  // Bad JSON, a body too large… (any 4xx from the body parsers)
  if (err.status >= 400 && err.status < 500) {
    return middleware.sendApiResponse(res, Codes.SUCCESS, Codes.RESPONSE_ERROR, "rest_invalid_request_payload", null);
  }
  console.error("Unhandled error:", err);
  return middleware.sendApiResponse(res, Codes.INTERNAL_ERROR, Codes.RESPONSE_ERROR, "rest_keywords_error", null);
});

// Checks the database, then starts the server
async function startServer() {
  try {
    await db.query("SELECT 1");
    console.log("✓ Database connected");
  } catch (error) {
    console.error("✗ Database connection failed:", error.message);
    process.exit(1);
  }

  startCronJobs();
  const server = app.listen(PORT, () => {
    console.log(`✓ Server is running on port ${PORT}`);
  });
  // Real-time chat: WebSocket at constant.REALTIME.PATH on the same port
  realtime.attach(server);
}

// A forgotten await somewhere is logged instead of stopping the server
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
});

startServer();
