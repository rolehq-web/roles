// Adds the demo companies of the mockup (Studio Meraki, Supari Studios, Kaleido Films, Northline Accounts) as real,
// verified recruiters with open jobs, so job seekers see them in Discover:  npm run seed:companies
// Safe to run again: accounts are reset, a job that is already there (same recruiter + title) is left alone.
// Never runs against a hosted or production database, because the password is in the code.
import "dotenv/config";
import bcrypt from "bcryptjs";
import constant from "../config/constant.js";

const isLocal = ["localhost", "127.0.0.1"].includes(process.env.DB_HOST);
if (process.env.NODE_ENV === "production" || process.env.DATABASE_URL || !isLocal) {
    console.error("Demo companies are for a local database only.");
    process.exit(1);
}
const { default: db } = await import("../config/db.js");

const PASSWORD = "Demo@12345";
const LPA = 100000; // ₹ 1 lakh per year

const COMPANIES = [
    {
        name: "Riya Kapoor", email: "riya@studiomeraki.example.com", mobile: "9000000011",
        company: "Studio Meraki", industry: "Brand and digital agency", size: 24,
        jobs: [
            {
                title: "Product Designer", location: "Mumbai", job_type: "full_time", work_mode: "hybrid",
                salary: [12 * LPA, 16 * LPA], experience: [3, 6],
                skills: ["Branding", "Figma", "Client work"],
                strengths: "Small team, direct client contact", growth: "Fast pace, light process",
                description: "Small studio with direct client contact for every designer on the team. Hiring for a product designer who can own work end to end.\n\n• Turn briefs into flows, wireframes and high-fidelity screens in Figma\n• Run quick usability tests every sprint and act on what you find\n• Build and maintain the design system for each client\n• Present your decisions to clients every second Thursday\n\nWhat is expected:\n• 3 to 6 years of shipped product design work\n• A portfolio of 2 to 3 case studies\n• Strong Figma skills: components, variants, auto layout, prototyping",
            },
            {
                title: "Design Intern", location: "Mumbai", job_type: "internship", work_mode: "onsite",
                salary: [3 * LPA, 3 * LPA], experience: [0, 1],
                skills: ["Figma", "Photoshop", "Illustrator"],
                strengths: "Real client work from week two", growth: "In office five days a week",
                description: "A paid six-month internship on live client work. A mentor is assigned on day one, with a weekly one-to-one.\n\n• Prepare and clean Figma files, export assets and keep libraries tidy\n• Design smaller screens and components under a senior designer\n• Help run usability tests and summarise findings\n\nWhat is expected:\n• Studying, or recently graduated, in design or a related field\n• A portfolio with at least 3 pieces\n• Working knowledge of Figma",
            },
            {
                title: "Motion Designer", location: "Mumbai", job_type: "freelance", work_mode: "remote",
                salary: [7.8 * LPA, 10.8 * LPA], experience: [3, 8],
                skills: ["After Effects", "Premiere Pro", "Storyboarding"],
                strengths: "Flexible hours, judged on delivery", growth: "Tight monthly delivery targets",
                description: "A 6-month renewable contract to animate brand and social work for product launches and campaigns.\n\n• Storyboard and animate 15 to 60 second videos for Instagram, YouTube and ads\n• Build reusable motion templates for the team\n• Deliver 6 to 8 videos a month, with two rounds of revisions each\n\nWhat is expected:\n• 3 or more years of professional motion work\n• Fluency in After Effects\n• A reel under 90 seconds that shows pacing, timing and typography",
            },
        ],
    },
    {
        name: "Arjun Mehta", email: "arjun@supari.example.com", mobile: "9000000012",
        company: "Supari Studios", industry: "Content and social media studio", size: 40,
        jobs: [
            {
                title: "Social Media Manager", location: "Mumbai", job_type: "full_time", work_mode: "hybrid",
                salary: [8 * LPA, 11 * LPA], experience: [2, 5],
                skills: ["Instagram", "Content calendar", "Analytics"],
                strengths: "Big consumer brands, creative freedom", growth: "Weekend launches now and then",
                description: "We run social for six consumer brands. Hiring a social media manager to own two of them, from the monthly plan to the numbers.\n\n• Plan the monthly content calendar with the brand team\n• Brief writers, designers and editors, and review their work\n• Report what worked every week and change the plan\n\nWhat is expected:\n• 2 to 5 years running brand accounts\n• Strong writing in English; Hindi is a plus\n• Comfort with Meta Business Suite and basic analytics",
            },
            {
                title: "Copywriter", location: "Mumbai", job_type: "full_time", work_mode: "onsite",
                salary: [5 * LPA, 7 * LPA], experience: [1, 3],
                skills: ["Copywriting", "Social media", "Hindi"],
                strengths: "Your words go live every day", growth: "Many small briefs at once",
                description: "A copywriter for social, ads and short video scripts across our brands.\n\n• Write captions, ad copy and 30-second scripts\n• Pitch campaign ideas with the art team\n• Keep each brand's voice consistent\n\nWhat is expected:\n• 1 to 3 years of agency or brand writing\n• A folder of 10 pieces you are proud of\n• Writing in English and Hindi",
            },
        ],
    },
    {
        name: "Neha Iyer", email: "neha@kaleidofilms.example.com", mobile: "9000000013",
        company: "Kaleido Films", industry: "Film and video production house", size: 18,
        jobs: [
            {
                title: "Video Editor", location: "Mumbai", job_type: "full_time", work_mode: "onsite",
                salary: [6 * LPA, 9 * LPA], experience: [2, 5],
                skills: ["Premiere Pro", "DaVinci Resolve", "Storytelling"],
                strengths: "Ad films and documentaries, good gear", growth: "Long days during shoot weeks",
                description: "We make ad films and short documentaries. Hiring an editor to cut two to three projects a month, from rough cut to final grade.\n\n• Build rough cuts from the director's notes\n• Do the basic colour grade and sound clean-up\n• Deliver every format the client needs\n\nWhat is expected:\n• 2 to 5 years of professional editing\n• A showreel with at least one long-form piece\n• Premiere Pro or DaVinci Resolve",
            },
        ],
    },
    {
        name: "Vikram Shah", email: "vikram@northline.example.com", mobile: "9000000014",
        company: "Northline Accounts", industry: "Accounting and tax firm", size: 60,
        jobs: [
            {
                title: "Financial Analyst", location: "Mumbai", job_type: "full_time", work_mode: "hybrid",
                salary: [9 * LPA, 13 * LPA], experience: [2, 4],
                skills: ["Excel", "Financial modelling", "Tally"],
                strengths: "Steady hours, clear growth path", growth: "Busy quarter ends",
                description: "We do accounts, tax and advisory for 200 small businesses. Hiring an analyst for our advisory team.\n\n• Build monthly MIS reports and cash-flow forecasts for clients\n• Prepare budgets and explain the numbers to founders\n• Support the audit team at the year end\n\nWhat is expected:\n• 2 to 4 years in finance or accounting\n• Strong Excel: lookups, pivots, simple models\n• CA Inter, CFA Level 1 or an MBA in finance",
            },
            {
                title: "Accountant", location: "Mumbai", job_type: "full_time", work_mode: "onsite",
                salary: [4 * LPA, 6 * LPA], experience: [1, 3],
                skills: ["Tally", "GST", "Bookkeeping"],
                strengths: "Mentoring from senior CAs", growth: "Many clients at once",
                description: "An accountant to keep the books of 15 to 20 small clients.\n\n• Record entries in Tally and reconcile bank statements\n• File GST and TDS returns on time\n• Prepare the trial balance every month\n\nWhat is expected:\n• 1 to 3 years of bookkeeping\n• Good knowledge of Tally and GST\n• B.Com or similar",
            },
        ],
    },
];

const client = await db.connect();
try {
    const hash = await bcrypt.hash(PASSWORD, constant.BCRYPT_ROUNDS);
    await client.query("BEGIN");
    for (const c of COMPANIES) {
        const { rows } = await client.query(
            `INSERT INTO users (role, full_name, email, country_code, mobile_number, password_hash, mobile_verified_at,
                 email_verified_at, onboarding_step, company_type, verification_completed_at,
                 verification_status, verification_decided_at)
             VALUES ('employer', $1, $2, '+91', $3, $4, NOW(), NOW(), 'active', 'registered_company', NOW(), 'verified', NOW())
             ON CONFLICT (email) WHERE is_deleted = 0 DO UPDATE SET
                 password_hash = EXCLUDED.password_hash, onboarding_step = 'active', verification_status = 'verified',
                 failed_login_count = 0, login_locked_until = NULL, is_active = 1
             RETURNING id`,
            [c.name, c.email, c.mobile, hash],
        );
        const employerId = rows[0].id;
        let added = 0;
        for (const j of c.jobs) {
            const result = await client.query(
                `INSERT INTO jobs (employer_id, title, company_name, location, job_type, work_mode, salary_min, salary_max,
                     experience_min, experience_max, description, company_industry, team_size, skills, strengths, growth_areas)
                 SELECT $1::bigint, $2::varchar, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16
                 WHERE NOT EXISTS (SELECT 1 FROM jobs WHERE employer_id = $1::bigint AND title = $2::varchar AND is_deleted = 0)`,
                [employerId, j.title, c.company, j.location, j.job_type, j.work_mode, Math.round(j.salary[0]), Math.round(j.salary[1]),
                    j.experience[0], j.experience[1], j.description, c.industry, c.size, JSON.stringify(j.skills), j.strengths, j.growth],
            );
            added += result.rowCount;
        }
        console.log(`${c.company}: ${c.email} / ${PASSWORD} (${added} new job${added === 1 ? "" : "s"})`);
    }
    await client.query("COMMIT");
} catch (error) {
    await client.query("ROLLBACK");
    console.error(error.message);
    process.exitCode = 1;
} finally {
    client.release();
    await db.end();
}
