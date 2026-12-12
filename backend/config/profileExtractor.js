// Builds a job seeker's profile card from their resume with text-extraction libraries (no paid API, nothing leaves
// the server): PDF → unpdf, DOCX → mammoth, DOC → word-extractor, JPG / PNG → tesseract.js OCR (English data from
// the @tesseract.js-data/eng package, no download).
//
// The text is then read section by section (Experience, Education, Skills…). Only lines the resume really has are
// copied: nothing is guessed or added. A line the rules don't understand is left out, and the job seeker can add it
// by hand. The extracted text is never saved or logged.
import { createRequire } from "module";
import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";
import WordExtractor from "word-extractor";
import { createWorker } from "tesseract.js";
import common from "./common.js";
import constant from "./constant.js";

const { PROFILE_LIMITS, PROFILE_WORK_TYPES } = constant;
const require = createRequire(import.meta.url);
const ENG_DATA = require("@tesseract.js-data/eng");

// ---------- 1. Text from a file ----------

// A saved document's original bytes (files are stored encrypted)
const readDocument = (storedName) => common.readEncryptedFile(storedName); // here or on Cloudinary

// One OCR worker per build (made only when an image is read). ocr.close() when the build is done
const ocrSession = () => {
    let worker = null;
    return {
        async read(bytes) {
            if (!worker) {
                // errorHandler: without it tesseract.js throws a failed read (e.g. a corrupt image) outside the promise,
                // which stops the whole server. With it the error only rejects recognize(), and the build fails normally
                worker = await createWorker("eng", 1, {
                    langPath: ENG_DATA.langPath, gzip: ENG_DATA.gzip, cacheMethod: "none", errorHandler: () => {},
                });
            }
            const { data } = await worker.recognize(bytes);
            return data.text;
        },
        async close() {
            if (worker) {
                await worker.terminate();
            }
        },
    };
};

// The text of one document ("" when it has none, e.g. a scanned PDF)
const documentText = async (doc, ocr) => {
    const bytes = await readDocument(doc.stored_name);
    if (doc.file_type === "pdf") {
        const pdf = await getDocumentProxy(new Uint8Array(bytes));
        const { text } = await extractText(pdf, { mergePages: true });
        return text;
    }
    if (doc.file_type === "docx") {
        const { value } = await mammoth.extractRawText({ buffer: bytes });
        return value;
    }
    if (doc.file_type === "doc") {
        const word = await new WordExtractor().extract(bytes);
        return word.getBody();
    }
    if (doc.file_type === "jpg" || doc.file_type === "png") {
        return ocr.read(bytes);
    }
    return "";
};

// ---------- 2. Reading a resume ----------

// Section headings (the line holds only the heading, any case, with or without ":")
const HEADINGS = {
    experience: ["experience", "work experience", "professional experience", "relevant experience", "employment",
        "employment history", "work history", "career history", "internships", "internship", "internship experience"],
    education: ["education", "academics", "academic background", "academic qualifications", "qualifications",
        "educational qualifications", "education and qualifications", "education & qualifications", "academic details"],
    skills: ["skills", "key skills", "technical skills", "core skills", "skills and tools", "skills & tools", "tools",
        "core competencies", "competencies", "technologies", "tech stack", "skill set", "skillset", "areas of expertise"],
    about: ["summary", "profile", "professional summary", "profile summary", "about", "about me", "objective",
        "career objective", "professional profile", "career summary"],
    certifications: ["certifications", "certification", "certificates", "licenses", "licenses and certifications",
        "licenses & certifications", "certifications and licenses", "courses", "courses and certifications",
        "courses & certifications", "training", "trainings"],
    projects: ["projects", "academic projects", "key projects", "personal projects", "case studies", "portfolio",
        "selected projects", "selected work"],
    other: ["achievements", "awards", "languages", "interests", "hobbies", "references", "contact", "contact details",
        "personal details", "personal information", "declaration", "publications", "volunteering",
        "extracurricular activities", "strengths"],
};

const headingOf = (line) => {
    if (line.length > 40) {
        return null;
    }
    // "E X P E R I E N C E" → "experience"
    const joined = /^(\p{L} )+\p{L}$/u.test(line) ? line.replace(/ /g, "") : line;
    const key = joined.toLowerCase().replace(/[:\-–—_|•·]+$/u, "").replace(/^[\s\-–—_|•·]+/u, "").replace(/\s+/g, " ").trim();
    for (const [section, names] of Object.entries(HEADINGS)) {
        if (names.includes(key)) {
            return section;
        }
    }
    return null;
};

const CITIES = ["Mumbai", "Delhi", "New Delhi", "Bengaluru", "Bangalore", "Hyderabad", "Ahmedabad", "Chennai", "Kolkata",
    "Pune", "Surat", "Jaipur", "Lucknow", "Kanpur", "Nagpur", "Indore", "Thane", "Bhopal", "Visakhapatnam", "Patna",
    "Vadodara", "Ghaziabad", "Ludhiana", "Agra", "Nashik", "Faridabad", "Rajkot", "Varanasi", "Srinagar", "Amritsar",
    "Noida", "Gurugram", "Gurgaon", "Navi Mumbai", "Ranchi", "Coimbatore", "Jodhpur", "Madurai", "Raipur", "Kota",
    "Chandigarh", "Guwahati", "Mysuru", "Mysore", "Gandhinagar", "Bhubaneswar", "Kochi", "Thiruvananthapuram", "Dehradun",
    "Udaipur", "Mangaluru", "Goa", "Panaji", "Jamnagar", "Bhavnagar", "Anand", "Vapi", "Valsad"];
const CITY_RE = new RegExp(`\\b(${CITIES.map((c) => c.replace(/ /g, "\\s+")).join("|")})\\b`, "i");
const cityIn = (text) => {
    const match = text.match(CITY_RE);
    return match ? CITIES.find((c) => c.toLowerCase() === match[1].toLowerCase().replace(/\s+/g, " ")) : null;
};

// Indian states, union territories and the country: part of an address line ("Ahmedabad, Gujarat, India"), never
// a headline. Without this, "Gujarat" was taken as a job seeker's headline and shown as the card's title
const PLACES = ["India", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
    "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Orissa", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
    "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu", "Daman and Diu", "Delhi", "NCR", "Jammu and Kashmir", "Ladakh",
    "Lakshadweep", "Puducherry", "Pondicherry"];
const PLACE_RE = new RegExp(`^(${PLACES.map((p) => p.replace(/ /g, "\\s+")).join("|")})(\\s*[-–]?\\s*\\d{6})?$`, "i");
// A whole part that is only a place: a city, a state / union territory or "India" (optionally with a PIN code)
const isPlace = (text) => PLACE_RE.test(text.trim()) || cityIn(text) === text.trim();

// "Sarjaa Chennai, India" → { company: "Sarjaa", location: "Chennai, India" }: a company line that ends with a city or a
// state (and maybe ", India"). null when the line doesn't end with a place, or is only a place
const PLACE_ALT = [...CITIES, ...PLACES].map((p) => p.replace(/ /g, "\\s+")).join("|");
const PLACE_TAIL_RE = new RegExp(`[,\\s]+((?:${PLACE_ALT})(?:\\s*,\\s*(?:${PLACE_ALT}))*)\\s*$`, "i");
const splitPlace = (text) => {
    const match = String(text || "").match(PLACE_TAIL_RE);
    if (!match || match.index === 0) {
        return null;
    }
    const company = text.slice(0, match.index).replace(/[,\s]+$/, "").trim();
    return company ? { company, location: match[1].replace(/\s+/g, " ").trim() } : null;
};

// "Founder (Part Time)" → { title: "Founder", employment_type: "part_time" } (the closing bracket may be missing)
const WORK_TYPE_WORDS = { "part time": "part_time", "part-time": "part_time", "full time": "full_time", "full-time": "full_time",
    internship: "internship", intern: "internship", freelance: "freelance", freelancer: "freelance", contract: "freelance" };
const splitWorkType = (title) => {
    const match = String(title || "").match(/^(.+?)\s*\(\s*([a-z -]+?)\s*\)?\s*$/i);
    const type = match ? WORK_TYPE_WORDS[match[2].toLowerCase()] : null;
    return type ? { title: match[1].trim(), employment_type: type } : { title, employment_type: null };
};

// Header words that are never a headline: "Anywhere" (from "Location: Anywhere"), "Indian" (from "Nationality:
// Indian"), personal details and the document's own title
const NOT_HEADLINE = ["anywhere", "remote", "indian", "nationality", "single", "married", "unmarried", "male", "female",
    "resume", "cv", "curriculum vitae", "bio data", "biodata", "profile", "contact", "address"];

// Can this text be shown as a job seeker's headline? Not a place, not a city inside it, no digits or contact
// details, not a header word. Also used for cards saved before these rules (matchingModule.cardHeadline)
export const isUsableHeadline = (text) => {
    const t = String(text || "").trim();
    return t.length >= 2 && t.length <= 60 && !/\d/.test(t) && !CONTACT_RE.test(t) && !isPlace(t) && !cityIn(t)
        && !NOT_HEADLINE.includes(t.toLowerCase());
};

// ----- Dates -----
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DATE = `(?:${MONTH}\\s*,?\\s*'?\\d{2,4}|\\d{1,2}\\s*[/.-]\\s*\\d{4}|(?:19|20)\\d{2})`;
const NOW = "(?:present|current|currently|now|till\\s+date|to\\s+date|ongoing|today)";
const RANGE_RE = new RegExp(`(${DATE})\\s*(?:-|–|—|to|till|until)\\s*(${DATE}|${NOW})`, "i");
const NOW_RE = new RegExp(`^${NOW}$`, "i");

// "Apr 2023" → "2023-04", "04/2023" → "2023-04", "2023" → "2023", "Jan '24" → "2024-01"
const toMonth = (text) => {
    const t = text.toLowerCase().replace(/[.,']/g, " ").replace(/\s+/g, " ").trim();
    let match = t.match(/^([a-z]+) (\d{2,4})$/);
    if (match) {
        const month = MONTHS.indexOf(match[1].slice(0, 3)) + 1;
        const year = match[2].length === 2 ? 2000 + Number(match[2]) : Number(match[2]);
        return month > 0 ? `${year}-${String(month).padStart(2, "0")}` : String(year);
    }
    match = t.match(/^(\d{1,2})\s*[/-]\s*(\d{4})$/);
    if (match && Number(match[1]) >= 1 && Number(match[1]) <= 12) {
        return `${match[2]}-${match[1].padStart(2, "0")}`;
    }
    match = t.match(/^(\d{4})$/);
    return match ? match[1] : null;
};

// ----- Lines -----
const BULLET_RE = /^[•\-*▪●◦‣–—>·o]\s+/u;
const isBullet = (line) => BULLET_RE.test(line);
const isSentence = (line) => line.split(/\s+/).length > 12 || /[.;]$/.test(line);
const CONTACT_RE = /@|https?:|www\.|linkedin|github|\+?\d[\d\s-]{7,}\d/i;
// Splits "Title, Company | Mumbai" into its parts
const partsOf = (text) => text
    .split(/\s*(?:,|\||·|•|\s[-–—]\s|\s@\s)\s*/u)
    .map((p) => p.replace(/^[(\[]+|[)\]]+$/g, "").trim())
    .filter(Boolean);

const NAME_WORD_RE = /^[\p{Lu}][\p{L}.'-]*$/u;
const looksLikeName = (line) => {
    const words = line.split(/\s+/);
    return line.length <= 40 && words.length >= 2 && words.length <= 4 && words.every((w) => NAME_WORD_RE.test(w));
};

// ----- Sections -----
const header = (lines, accountName) => {
    const top = lines.slice(0, 8);
    const accountWords = new Set((accountName || "").toLowerCase().split(/\s+/).filter((w) => w.length > 1));
    const candidates = top.map((line, i) => ({ line, i })).filter(({ line }) => looksLikeName(line) && !CONTACT_RE.test(line));
    const name = candidates.find(({ line }) => line.toLowerCase().split(/\s+/).some((w) => accountWords.has(w))) || candidates[0];

    let headline = null;
    if (name) {
        for (const line of top.slice(name.i + 1, name.i + 4)) {
            // skip sentences and the name written again ("PRIYA SHARMA" / "Priya Sharma")
            if (isSentence(line) || line.toLowerCase() === name.line.toLowerCase()) {
                continue;
            }
            const part = partsOf(line).find(isUsableHeadline);
            if (part) {
                headline = part;
                break;
            }
        }
    }
    const city = top.map(cityIn).find(Boolean) || null;
    return { full_name: name ? name.line : null, headline, city };
};

const experienceOf = (lines) => {
    const entries = [];
    let pending = []; // title / company lines seen since the last entry
    for (const raw of lines) {
        const line = raw.replace(BULLET_RE, "");
        const range = line.match(RANGE_RE);
        if (!range) {
            if (!isBullet(raw) && !isSentence(line) && line.length <= 80) {
                pending.push(line);
            }
            continue;
        }
        const start = toMonth(range[1]);
        const isCurrent = NOW_RE.test(range[2].trim());
        const end = isCurrent ? null : toMonth(range[2]);
        const rest = line.replace(range[0], " ").replace(/\(\s*\)/g, " ").replace(/\s+/g, " ").trim();

        let title = null;
        let company = null;
        let location = null;
        const at = rest.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
        if (at) {
            title = at[1];
            company = partsOf(at[2]).find((p) => !cityIn(p)) || null;
        } else {
            const parts = partsOf(rest).filter((p) => !(cityIn(p) && p.split(/\s+/).length <= 2));
            const before = pending.slice(-2);
            if (parts.length >= 2) {
                [title, company] = parts;
            } else if (parts.length === 1) {
                // "Sarjaa Chennai, India" above "Associate Marketing Manager  Apr 2026 – Present": the line above
                // is the company and its place, the date line holds the role
                const placed = before.length ? splitPlace(before[before.length - 1]) : null;
                if (placed) {
                    title = parts[0];
                    ({ company, location } = placed);
                } else {
                    title = before.length ? before[before.length - 1] : parts[0];
                    company = before.length ? parts[0] : null;
                }
            } else if (before.length) {
                // the same two lines without anything on the date line: company + place first, then the role
                const placed = before.length === 2 ? splitPlace(before[0]) : null;
                if (placed) {
                    title = before[1];
                    ({ company, location } = placed);
                } else {
                    title = before[0];
                    company = before[1] ?? null;
                }
            }
        }
        if (title || company) {
            const typed = splitWorkType(title);
            entries.push({ title: typed.title, company, location, employment_type: typed.employment_type, start, end, is_current: isCurrent });
        }
        pending = [];
    }
    return entries;
};

const DEGREE_RE = /\b(b\.?\s?tech|m\.?\s?tech|b\.?\s?e\.?|m\.?\s?e\.?|b\.?\s?des|m\.?\s?des|b\.?\s?sc|m\.?\s?sc|b\.?\s?com|m\.?\s?com|b\.?\s?a\.?|m\.?\s?a\.?|bba|mba|bca|mca|b\.?\s?arch|m\.?\s?arch|ph\.?\s?d|bachelor(?:'s)?|master(?:'s)?|diploma|pgdm|post\s?graduate|hsc|ssc|higher secondary|senior secondary|secondary school|class (?:x|xii|10|12)|10th|12th|matriculation|intermediate|llb|llm|mbbs|b\.?\s?pharm|m\.?\s?pharm)(?=\s|,|$|\()/i;
const INSTITUTION_RE = /(university|college|institute|school|academy|\biit\b|\biim\b|\bnit\b|\biiit\b|\bnid\b|polytechnic|vidyalaya|vidyapeeth|vidyapith)/i;
const GRADE_RE = /(cgpa|gpa|grade|percentage|%|\bscore\b)/i;
const YEAR_RE = /\b(19[5-9]\d|20\d{2})\b/g;

const educationOf = (lines) => {
    const entries = [];
    for (const raw of lines) {
        if (isBullet(raw) || isSentence(raw)) {
            continue;
        }
        const years = raw.match(YEAR_RE) || [];
        const year = years.length ? Number(years[years.length - 1]) : null;
        // "2014 - 2018" → start_year 2014 (a single year is when it was completed)
        const startYear = years.length >= 2 ? Number(years[0]) : null;
        const parts = partsOf(raw.replace(RANGE_RE, " ").replace(YEAR_RE, " ").replace(/\(\s*\)/g, " "))
            .filter((p) => !GRADE_RE.test(p) && /\p{L}/u.test(p));
        const degreePart = parts.find((p) => DEGREE_RE.test(p)) || null;
        const institution = parts.find((p) => p !== degreePart && INSTITUTION_RE.test(p)) || null;

        if (!degreePart) {
            // "NID, Ahmedabad 2020" under the degree line: the previous entry's college / year
            const last = entries[entries.length - 1];
            if (last && institution && !last.institution) {
                last.institution = institution;
                last.year = last.year ?? year;
                last.start_year = last.start_year ?? startYear;
            }
            continue;
        }
        let degree = degreePart;
        let field = null;
        const inMatch = degreePart.match(/^(.+?)\s+in\s+(.+)$/i);
        if (inMatch) {
            [, degree, field] = inMatch;
        } else {
            field = parts.find((p) => p !== degreePart && p !== institution && !cityIn(p)) || null;
        }
        entries.push({ degree, field, institution, start_year: startYear, year });
    }
    return entries;
};

// "Google UX Design Certificate, Coursera, 2022" / "• AWS Cloud Practitioner – Amazon (2023)" / "X by Y, 2021"
const certificationsOf = (lines) => {
    const entries = [];
    for (const raw of lines) {
        const line = raw.replace(BULLET_RE, "");
        if (isSentence(line) || line.length > 160) {
            continue;
        }
        const years = line.match(YEAR_RE) || [];
        const rest = line.replace(YEAR_RE, " ").replace(/\(\s*\)/g, " ").replace(/\s+/g, " ").trim();
        let name = null;
        let issuer = null;
        const by = rest.match(/^(.+?)\s+(?:by|from|issued by)\s+(.+)$/i);
        if (by) {
            [, name, issuer] = by;
        } else {
            [name, issuer = null] = partsOf(rest);
        }
        if (name && /\p{L}/u.test(name)) {
            entries.push({ name, issuer: issuer ? partsOf(issuer)[0] : null, year: years.length ? Number(years[years.length - 1]) : null });
        }
    }
    return entries;
};

const URL_RE = /\b(?:https?:\/\/|www\.)[^\s)>\]]+|\b[a-z0-9-]+\.(?:com|in|io|dev|me|co|org|net|app|design)\/[^\s)>\]]*/i;

// A project = a title line; the first bullet / sentence under it is its description; a link anywhere in it is kept
const projectsOf = (lines) => {
    const entries = [];
    for (const raw of lines) {
        const urlMatch = raw.match(URL_RE);
        const link = urlMatch ? urlMatch[0] : null;
        const line = raw.replace(BULLET_RE, "").replace(URL_RE, " ").replace(/\s+/g, " ").replace(/[\s|:–—-]+$/u, "").trim();
        const last = entries[entries.length - 1];
        // "Title – what it was." on one line is a new project even though it ends like a sentence
        const split = isBullet(raw) ? null
            : line.match(/^(.{2,80}?)\s+[–—|:]\s+(.+)$/u) || line.match(/^(.{2,80}?)\s+-\s+(.+)$/);
        if (split && split[1].split(/\s+/).length <= 10 && !/[.;]$/.test(split[1])) {
            entries.push({ title: split[1], description: split[2], link });
            continue;
        }
        if (isBullet(raw) || isSentence(line)) {
            if (last && !last.description && line) {
                last.description = line;
            }
            if (last && !last.link && link) {
                last.link = link;
            }
            continue;
        }
        if (!line) {
            if (last && !last.link && link) {
                last.link = link;
            }
            continue;
        }
        entries.push({ title: line, description: null, link });
    }
    return entries;
};

const skillsOf = (lines) => {
    const skills = [];
    for (const raw of lines) {
        let line = raw.replace(BULLET_RE, "");
        const label = line.match(/^([^:]{2,30}):\s*(.+)$/);
        if (label) {
            line = label[2];
        }
        const items = line.split(/\s*[,|•·;]\s*/u).map((s) => s.trim()).filter(Boolean);
        if (items.length === 1 && isSentence(line)) {
            continue;
        }
        for (const item of items) {
            const words = item.split(/\s+/).length;
            // "SAMPLE - DEMO ONLY": a shouted phrase, not a skill ("AWS", "UI UX" are fine)
            const shouted = words > 2 && item === item.toUpperCase() && /\p{Lu}/u.test(item);
            if (item.length <= 40 && words <= 5 && /\p{L}/u.test(item) && !shouted) {
                skills.push(item);
            }
        }
    }
    return skills;
};

// The card from one document's text, or null when the text doesn't look like a resume
// (no Experience / Education / Skills heading: e.g. a quotation or an ID card)
export const parseResume = (text, accountName = "") => {
    const lines = text.replace(/ /g, " ").split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
    const sections = { head: [], experience: [], education: [], skills: [], about: [], certifications: [], projects: [], other: [] };
    let current = "head";
    const found = new Set();
    for (const line of lines) {
        const heading = headingOf(line);
        if (heading) {
            current = heading;
            found.add(heading);
            continue;
        }
        sections[current].push(line);
    }
    const experience = experienceOf(sections.experience);
    const education = educationOf(sections.education);
    // A resume has at least two of the three sections, or a dated job / a degree. One stray word that looks like a
    // heading ("Technologies" in a company's letterhead) is not enough
    const resumeSections = ["experience", "education", "skills"].filter((s) => found.has(s)).length;
    if (resumeSections < 2 && experience.length === 0 && education.length === 0) {
        return null;
    }
    return {
        ...header(sections.head, accountName),
        about: sections.about.join(" ") || null, // copied as written
        experience,
        education,
        skills: skillsOf(sections.skills),
        certifications: certificationsOf(sections.certifications),
        projects: projectsOf(sections.projects),
    };
};

// ---------- 3. Cleaning (also used for what the job seeker sends) ----------

const cleanText = (value, max) => {
    if (typeof value !== "string") {
        return null;
    }
    const text = value.replace(/\s+/g, " ").trim().slice(0, max);
    return text || null;
};

// "2023-04" or "2023" ("2023-4" and "2023/04" are fixed up), anything else → null
const cleanMonth = (value) => {
    const match = (typeof value === "string" ? value.trim() : "").match(/^(\d{4})(?:[-/](\d{1,2}))?$/);
    if (!match) {
        return null;
    }
    const month = match[2] ? Number(match[2]) : null;
    if (month === null) {
        return match[1];
    }
    return month >= 1 && month <= 12 ? `${match[1]}-${String(month).padStart(2, "0")}` : null;
};

const cleanYear = (value) => {
    const year = Number(value);
    return value !== null && value !== "" && Number.isInteger(year) && year >= 1950 && year <= 2100 ? year : null;
};

// Only web links (never javascript: or data:): "www.x.com/y" → "https://www.x.com/y"
const cleanLink = (value) => {
    const text = cleanText(value, PROFILE_LIMITS.LINK);
    if (!text) {
        return null;
    }
    const withScheme = /^https?:\/\//i.test(text) ? text : `https://${text}`;
    try {
        const url = new URL(withScheme);
        return ["http:", "https:"].includes(url.protocol) && url.hostname.includes(".") ? url.href : null;
    } catch {
        return null;
    }
};

// A file id from the app (POST /profile/files), or null. Whether it is the user's own is checked on save
const cleanFileId = (value) => (Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null);

// Cuts every field to what the database and the card hold
export const cleanProfile = (raw) => {
    const experience = (Array.isArray(raw.experience) ? raw.experience : [])
        .map((e) => ({
            title: cleanText(e.title, PROFILE_LIMITS.TEXT),
            company: cleanText(e.company, PROFILE_LIMITS.TEXT),
            start: cleanMonth(e.start),
            end: e.is_current ? null : cleanMonth(e.end),
            is_current: Boolean(e.is_current),
            employment_type: PROFILE_WORK_TYPES.includes(e.employment_type) ? e.employment_type : null,
            location: cleanText(e.location, PROFILE_LIMITS.CITY),
            description: cleanText(e.description, PROFILE_LIMITS.ENTRY_TEXT),
            proof_file_id: cleanFileId(e.proof_file_id),
        }))
        .filter((e) => e.title || e.company)
        .slice(0, PROFILE_LIMITS.EXPERIENCE);

    const education = (Array.isArray(raw.education) ? raw.education : [])
        .map((e) => {
            const year = cleanYear(e.year);
            const startYear = cleanYear(e.start_year);
            return {
                degree: cleanText(e.degree, PROFILE_LIMITS.TEXT),
                field: cleanText(e.field, PROFILE_LIMITS.TEXT),
                institution: cleanText(e.institution, PROFILE_LIMITS.TEXT),
                start_year: startYear !== null && (year === null || startYear <= year) ? startYear : null,
                year,
                grade: cleanText(e.grade, PROFILE_LIMITS.GRADE),
                proof_file_id: cleanFileId(e.proof_file_id),
            };
        })
        .filter((e) => e.degree || e.institution)
        .slice(0, PROFILE_LIMITS.EDUCATION);

    const certifications = (Array.isArray(raw.certifications) ? raw.certifications : [])
        .map((c) => ({
            name: cleanText(c.name, PROFILE_LIMITS.TEXT),
            issuer: cleanText(c.issuer, PROFILE_LIMITS.TEXT),
            year: cleanYear(c.year),
            link: cleanLink(c.link),
            proof_file_id: cleanFileId(c.proof_file_id),
        }))
        .filter((c) => c.name)
        .slice(0, PROFILE_LIMITS.CERTIFICATIONS);

    const projects = (Array.isArray(raw.projects) ? raw.projects : [])
        .map((p) => ({
            title: cleanText(p.title, PROFILE_LIMITS.TEXT),
            description: cleanText(p.description, PROFILE_LIMITS.PROJECT_TEXT),
            link: cleanLink(p.link),
            file_id: cleanFileId(p.file_id),
        }))
        .filter((p) => p.title || p.file_id)
        .map((p) => ({ ...p, title: p.title || "Project" }))
        .slice(0, PROFILE_LIMITS.PROJECTS);

    const seen = new Set();
    const skills = [];
    for (const s of Array.isArray(raw.skills) ? raw.skills : []) {
        const skill = cleanText(s, PROFILE_LIMITS.SKILL);
        if (skill && !seen.has(skill.toLowerCase()) && skills.length < PROFILE_LIMITS.SKILLS) {
            seen.add(skill.toLowerCase());
            skills.push(skill);
        }
    }

    return {
        full_name: cleanText(raw.full_name, PROFILE_LIMITS.NAME),
        headline: cleanText(raw.headline, PROFILE_LIMITS.HEADLINE),
        city: cleanText(raw.city, PROFILE_LIMITS.CITY),
        about: cleanText(raw.about, PROFILE_LIMITS.ABOUT),
        experience,
        education,
        skills,
        certifications,
        projects,
    };
};

// ---------- 4. The whole build ----------

// How much of the card a parsed document fills (the best document wins)
const scoreOf = (p) => p.experience.length * 3 + p.education.length * 2 + Math.min(p.skills.length, 5)
    + p.certifications.length + p.projects.length + (p.full_name ? 1 : 0) + (p.headline ? 1 : 0) + (p.about ? 1 : 0);

// docs = verification_documents rows ({ stored_name, file_type, … }), most useful first.
// Returns { profile } or { errorKey }
export const buildFromDocuments = async (docs, accountName) => {
    const ocr = ocrSession();
    let best = null;
    let readAny = false;
    try {
        for (const doc of docs) {
            let text = "";
            try {
                text = await documentText(doc, ocr);
            } catch (error) {
                // A broken or password-protected file: try the next one (the file name only, never its text)
                console.error(`profileExtractor: could not read document ${doc.id} (${doc.file_type}):`, error.message);
                continue;
            }
            if (text.trim().length < 30) {
                continue;
            }
            readAny = true;
            const parsed = parseResume(text, accountName);
            if (!parsed) {
                continue;
            }
            const profile = cleanProfile(parsed);
            if (!best || scoreOf(profile) > scoreOf(best)) {
                best = profile;
            }
        }
    } finally {
        await ocr.close();
    }
    if (best && scoreOf(best) > 1) {
        return { profile: best };
    }
    return { errorKey: readAny ? "rest_profile_no_resume_found" : "rest_profile_no_readable_documents" };
};

export default { parseResume, cleanProfile, buildFromDocuments, isUsableHeadline };
