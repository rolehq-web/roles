// How well a job seeker's profile card fits a job: 0–100, from five checks that only use what both sides wrote.
// No AI and nothing sent anywhere. It ranks cards (best first) and is shown as "82% match"; it never hides anyone.
// Disability, gender and date of birth are never part of it. Missing data counts as half, not as zero.
import constant from "./constant.js";

const STOP_WORDS = new Set(["and", "the", "for", "with", "of", "in", "to", "a", "an", "at", "on", "senior", "junior",
    "sr", "jr", "lead", "head", "associate", "assistant", "intern", "trainee", "executive", "manager", "specialist",
    "officer", "i", "ii", "iii", "-", "&", "/"]);

const words = (text) => new Set(String(text || "").toLowerCase().split(/[^\p{L}\p{N}+#.]+/u)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w)));

// "react native" is found in the text as a whole phrase (any case)
const hasPhrase = (text, phrase) => {
    const escaped = phrase.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, "u").test(text);
};

// Which job types suit each kind of job seeker
const TYPE_FITS = {
    full_time: ["full_time", "part_time"],
    freelancer: ["freelance", "part_time"],
    intern: ["internship"],
};

const HALF = 0.5;

// Every name of a city, lowercase: "Bangalore" → ["bengaluru", "bangalore"]. A city not in CITY_ALIASES → itself
export const citySpellings = (city) => {
    const name = String(city || "").trim().toLowerCase();
    if (!name) return [];
    return constant.CITY_ALIASES.find((names) => names.includes(name)) || [name];
};

// Every name of the known cities written in a job's location ("Bangalore, Karnataka" → ["bengaluru", "bangalore"])
const citiesIn = (location) => {
    const text = String(location || "").toLowerCase();
    return constant.CITY_ALIASES.filter((names) => names.some((name) => text.includes(name))).flat();
};

// The kinds of job seeker a job type suits (TYPE_FITS read the other way): internship → ["intern"]
const candidateTypesFor = (jobType) => Object.keys(TYPE_FITS).filter((type) => TYPE_FITS[type].includes(jobType));

// profile: { headline, city, skills: [], experience: [{ title }], experience_months }
// candidateType: users.candidate_type. job: { title, description, skills: [], location, job_type, work_mode, experience_min, experience_max }
// → { score, parts: [{ key, label, got, max }] }
export const fitScore = (profile, candidateType, job) => {
    const jobText = `${job.title || ""}\n${job.description || ""}\n${(job.skills || []).join(", ")}`.toLowerCase();

    // 1. Skills on the card that the job asks for
    const skills = (profile.skills || []).slice(0, 15);
    let skillPart = HALF;
    if (skills.length > 0) {
        const found = skills.filter((skill) => hasPhrase(jobText, skill)).length;
        skillPart = Math.min(1, found / Math.min(4, skills.length));
    }

    // 2. The headline / job titles against the job's title
    const jobTitleWords = words(job.title);
    const ownTitles = [profile.headline, ...(profile.experience || []).slice(0, 3).map((e) => e.title)].filter(Boolean);
    let titlePart = HALF;
    if (ownTitles.length > 0 && jobTitleWords.size > 0) {
        const own = words(ownTitles.join(" "));
        const shared = [...jobTitleWords].filter((w) => own.has(w)).length;
        titlePart = Math.min(1, shared / Math.min(2, jobTitleWords.size));
    }

    // 3. Years of experience against the job's range (a year off costs a quarter)
    const min = job.experience_min ?? job.experience_max;
    const max = job.experience_max ?? job.experience_min;
    let expPart = HALF;
    if (min !== null && min !== undefined && profile.experience_months !== null && profile.experience_months !== undefined) {
        const years = profile.experience_months / 12;
        const off = years < min ? min - years : years > max + 2 ? years - (max + 2) : 0;
        expPart = Math.max(0, 1 - off * 0.25);
    }

    // 4. Place: remote, or the card's city is in the job's location (by any of its names: Bangalore = Bengaluru)
    let placePart = HALF;
    if (job.work_mode === "remote") {
        placePart = 1;
    } else if (profile.city) {
        const location = String(job.location || "").toLowerCase();
        placePart = citySpellings(profile.city).some((name) => location.includes(name)) ? 1 : 0.2;
    }

    // 5. Kind of job: an intern for internships, a freelancer for freelance work…
    let typePart = HALF;
    if (candidateType && TYPE_FITS[candidateType]) {
        typePart = TYPE_FITS[candidateType].includes(job.job_type) ? 1 : 0.2;
    }

    const parts = [
        { key: "skills", label: "Skills the job asks for", max: 35, share: skillPart },
        { key: "title", label: "Past rôles and headline", max: 20, share: titlePart },
        { key: "experience", label: "Years of experience", max: 25, share: expPart },
        { key: "place", label: "Location and work mode", max: 10, share: placePart },
        { key: "type", label: "Kind of job", max: 10, share: typePart },
    ].map(({ share, ...part }) => ({ ...part, got: Math.round(part.max * share) }));

    return { score: parts.reduce((sum, part) => sum + part.got, 0), parts };
};

// ---------- Picking the deck's pool in the database ----------
// A deck can't run fitScore on every card, so the database first ranks all of them with the same five checks in a
// cheaper form (a skill found anywhere in the text, a title word anywhere, every name of the city), and only the best
// MATCHING.DECK_POOL get the exact fitScore above. So a good card gets into the deck however old it is, not only the
// newest ones. Same points as fitScore (35 / 20 / 25 / 10 / 10, missing data = half); experience is left at half for
// job seekers' cards (their years are worked out from the entries in JS). Values are placeholders from $next on.
// → { sql, values }: sql is a number to ORDER BY

// The recruiter's deck: job seekers for this job (p = candidate_profiles, u = users)
export const candidatePreScore = (job, next) => {
    const values = [
        `${job.title || ""}\n${job.description || ""}\n${(job.skills || []).join(", ")}`.toLowerCase(),
        [...words(job.title)],
        job.work_mode === "remote",
        String(job.location || "").toLowerCase(),
        citiesIn(job.location),
        candidateTypesFor(job.job_type),
    ];
    const [text, titleWords, remote, location, cities, types] = values.map((_, i) => `$${next + i}`);
    const sql = `(
        CASE WHEN COALESCE(jsonb_typeof(p.skills), '') <> 'array' OR jsonb_array_length(p.skills) = 0 THEN 17.5
             ELSE 35.0 * LEAST(1, (SELECT COUNT(*) FROM jsonb_array_elements_text(p.skills) WITH ORDINALITY AS s(skill, n)
                                   WHERE s.n <= 15 AND s.skill <> '' AND position(lower(s.skill) IN ${text}::text) > 0)::numeric
                                  / LEAST(4, jsonb_array_length(p.skills))) END
      + CASE WHEN COALESCE(p.headline, '') = '' AND p.experience IS NULL THEN 10
             WHEN cardinality(${titleWords}::text[]) = 0 THEN 10
             WHEN EXISTS (SELECT 1 FROM unnest(${titleWords}::text[]) w
                          WHERE position(w IN lower(COALESCE(p.headline, '') || ' ' || COALESCE(p.experience::text, ''))) > 0) THEN 20
             ELSE 0 END
      + 12.5
      + CASE WHEN ${remote}::boolean THEN 10
             WHEN COALESCE(trim(p.city), '') = '' THEN 5
             WHEN position(lower(trim(p.city)) IN ${location}::text) > 0 OR lower(trim(p.city)) = ANY(${cities}::text[]) THEN 10
             ELSE 2 END
      + CASE WHEN u.candidate_type IS NULL THEN 5 WHEN u.candidate_type = ANY(${types}::text[]) THEN 10 ELSE 2 END
    )`;
    return { sql, values };
};

// The job seeker's deck: jobs for this card (j = jobs). profile = fitInput(card) or {}
export const jobPreScore = (profile, candidateType, next) => {
    const ownTitles = [profile.headline, ...(profile.experience || []).slice(0, 3).map((e) => e.title)].filter(Boolean);
    const months = profile.experience_months;
    const values = [
        (profile.skills || []).slice(0, 15).map((skill) => String(skill).toLowerCase()).filter(Boolean),
        [...words(ownTitles.join(" "))],
        months === null || months === undefined ? null : months / 12,
        citySpellings(profile.city),
        TYPE_FITS[candidateType] || null,
    ];
    const [skills, titleWords, years, cities, jobTypes] = values.map((_, i) => `$${next + i}`);
    const jobText = "lower(j.title || ' ' || COALESCE(j.description, '') || ' ' || COALESCE(j.skills::text, ''))";
    const low = "COALESCE(j.experience_min, j.experience_max)";
    const high = "COALESCE(j.experience_max, j.experience_min)";
    const sql = `(
        CASE WHEN cardinality(${skills}::text[]) = 0 THEN 17.5
             ELSE 35.0 * LEAST(1, (SELECT COUNT(*) FROM unnest(${skills}::text[]) s WHERE position(s IN ${jobText}) > 0)::numeric
                                  / LEAST(4, cardinality(${skills}::text[]))) END
      + CASE WHEN cardinality(${titleWords}::text[]) = 0 THEN 10
             WHEN EXISTS (SELECT 1 FROM unnest(${titleWords}::text[]) w WHERE position(w IN lower(j.title)) > 0) THEN 20
             ELSE 0 END
      + CASE WHEN ${years}::numeric IS NULL OR ${low} IS NULL THEN 12.5
             ELSE GREATEST(0, 25 * (1 - 0.25 * CASE WHEN ${years}::numeric < ${low} THEN ${low} - ${years}::numeric
                                                    WHEN ${years}::numeric > ${high} + 2 THEN ${years}::numeric - (${high} + 2)
                                                    ELSE 0 END)) END
      + CASE WHEN j.work_mode = 'remote' THEN 10
             WHEN cardinality(${cities}::text[]) = 0 THEN 5
             WHEN EXISTS (SELECT 1 FROM unnest(${cities}::text[]) c WHERE position(c IN lower(COALESCE(j.location, ''))) > 0) THEN 10
             ELSE 2 END
      + CASE WHEN ${jobTypes}::text[] IS NULL THEN 5 WHEN j.job_type = ANY(${jobTypes}::text[]) THEN 10 ELSE 2 END
    )`;
    return { sql, values };
};

export default { fitScore };
