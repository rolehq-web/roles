// How well a job seeker's profile card fits a job: 0–100, from five checks that only use what both sides wrote.
// No AI and nothing sent anywhere. It ranks cards (best first) and is shown as "82% match"; it never hides anyone.
// Disability, gender and date of birth are never part of it. Missing data counts as half, not as zero.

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

    // 4. Place: remote, or the card's city is in the job's location
    let placePart = HALF;
    if (job.work_mode === "remote") {
        placePart = 1;
    } else if (profile.city) {
        placePart = String(job.location || "").toLowerCase().includes(profile.city.toLowerCase()) ? 1 : 0.2;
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

export default { fitScore };
