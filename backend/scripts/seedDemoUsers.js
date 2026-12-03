// Creates (or resets) two demo accounts for local testing:  npm run seed:demo
// Never runs against a hosted or production database, because the password is in the code.
import "dotenv/config";
import bcrypt from "bcryptjs";
import constant from "../config/constant.js";

const isLocal = ["localhost", "127.0.0.1"].includes(process.env.DB_HOST);
if (process.env.NODE_ENV === "production" || process.env.DATABASE_URL || !isLocal) {
    console.error("Demo accounts are for a local database only.");
    process.exit(1);
}
const { default: db } = await import("../config/db.js");

const PASSWORD = "Demo@12345";
const USERS = [
    { role: "candidate", name: "Demo Job Seeker", email: "jobseeker@example.com", mobile: "9000000001", candidateType: "full_time", companyType: null },
    { role: "employer", name: "Demo Recruiter", email: "recruiter@example.com", mobile: "9000000002", candidateType: null, companyType: "registered_company" },
];

try {
    const hash = await bcrypt.hash(PASSWORD, constant.BCRYPT_ROUNDS);
    for (const u of USERS) {
        const { rows } = await db.query(
            `INSERT INTO users (role, full_name, email, country_code, mobile_number, password_hash, mobile_verified_at,
                 email_verified_at, onboarding_step, candidate_type, company_type, verification_completed_at,
                 verification_status, verification_decided_at)
             VALUES ($1, $2, $3, '+91', $4, $5, NOW(), NOW(), 'active', $6, $7, NOW(), 'verified', NOW())
             ON CONFLICT (email) WHERE is_deleted = 0 DO UPDATE SET
                 password_hash = EXCLUDED.password_hash, onboarding_step = 'active', verification_status = 'verified',
                 failed_login_count = 0, login_locked_until = NULL, is_active = 1
             RETURNING id`,
            [u.role, u.name, u.email, u.mobile, hash, u.candidateType, u.companyType],
        );
        if (u.role === "candidate") {
            await db.query(
                `INSERT INTO candidate_profiles (user_id, full_name, headline, city, skills, about, source, status, published_at)
                 SELECT $1::bigint, $2, 'Frontend Developer', 'Mumbai', '["React","JavaScript","CSS"]', 'Demo profile for testing.', 'manual', 'published', NOW()
                 WHERE NOT EXISTS (SELECT 1 FROM candidate_profiles WHERE user_id = $1::bigint AND is_deleted = 0)`,
                [rows[0].id, u.name],
            );
        }
        console.log(`${u.role}: ${u.email} / ${PASSWORD}`);
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    await db.end();
}
