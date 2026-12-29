'use client';
/* "Write your card" (Do it yourself): the job seeker fills in their profile card in five numbered sections.
   Saving publishes the card (PUT /profile) and opens Discover. Date of birth comes from DigiLocker, email and phone
   from the account: shown here, never sent. Gender is the job seeker's own pick ("Prefer not to say" included). */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { Field, TextAreaField } from '@/components/ui/Field';
import { toast } from '@/store/ui-store';
import { useSession } from '@/store/session-store';
import { profileService } from '@/services/profile.service';
import { errMsg } from '@/services/api-client';
import { refreshStatus } from '@/features/auth/actions';
import { fmtMonth } from '../lib/profile-format';
import type { Profile, ProfileCertification, ProfileEducation, ProfileExperience } from '@/types/api';

type WorkType = NonNullable<ProfileExperience['employment_type']>;
const WORK_TYPES: [WorkType, string][] = [
  ['full_time', 'Full-time'],
  ['part_time', 'Part-time'],
  ['freelance', 'Freelance'],
  ['internship', 'Internship'],
  ['self_employed', 'Self-employed'],
];
const GENDERS: [NonNullable<Profile['gender']>, string][] = [
  ['female', 'Female'],
  ['male', 'Male'],
  ['non_binary', 'Non-binary'],
  ['not_said', 'Prefer not to say'],
];
const MAX_SKILLS = 30;
const MAX_SKILL = 64;

/* What the form holds: dates and years as typed ("Jun 2022", "2026 or expected"), turned into API values on save */
interface Job {
  title: string; company: string; employment_type: WorkType; location: string;
  from: string; to: string; is_current: boolean; description: string; proof_file_id: number | null;
}
interface School { degree: string; field: string; institution: string; from: string; to: string; grade: string; proof_file_id: number | null }
interface Cert { name: string; issuer: string; year: string; link: string; proof_file_id: number | null }

const blankJob = (): Job => ({ title: '', company: '', employment_type: 'full_time', location: '', from: '', to: '', is_current: false, description: '', proof_file_id: null });
const blankSchool = (): School => ({ degree: '', field: '', institution: '', from: '', to: '', grade: '', proof_file_id: null });
const blankCert = (): Cert => ({ name: '', issuer: '', year: '', link: '', proof_file_id: null });

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** "Jun 2022", "June 2022", "06/2022", "2022-06", "2022" → "2022-06" / "2022". "" → null. undefined = not a date */
function parseMonth(text: string): string | null | undefined {
  const t = text.trim().toLowerCase();
  if (!t) return null;
  let m = t.match(/^([a-z]{3})[a-z]*\.?\s*,?\s*(\d{4})$/);
  if (m) {
    const i = MONTHS.indexOf(m[1]);
    return i < 0 ? undefined : `${m[2]}-${String(i + 1).padStart(2, '0')}`;
  }
  m = t.match(/^(\d{1,2})\s*[/-]\s*(\d{4})$/);
  if (m) return Number(m[1]) >= 1 && Number(m[1]) <= 12 ? `${m[2]}-${m[1].padStart(2, '0')}` : undefined;
  m = t.match(/^(\d{4})(?:\s*[/-]\s*(\d{1,2}))?$/);
  if (m) {
    if (!m[2]) return m[1];
    return Number(m[2]) >= 1 && Number(m[2]) <= 12 ? `${m[1]}-${m[2].padStart(2, '0')}` : undefined;
  }
  return undefined;
}
/** The first year in the text ("2026 or expected" → 2026). "" → null, undefined = no year */
function parseYear(text: string): number | null | undefined {
  const t = text.trim();
  if (!t) return null;
  const m = t.match(/\b(19[5-9]\d|20\d\d|2100)\b/);
  return m ? Number(m[1]) : undefined;
}

const toJob = (e: ProfileExperience): Job => ({
  title: e.title || '', company: e.company || '', employment_type: e.employment_type || 'full_time', location: e.location || '',
  from: fmtMonth(e.start), to: e.is_current ? '' : fmtMonth(e.end), is_current: e.is_current, description: e.description || '', proof_file_id: e.proof_file_id ?? null,
});
const toSchool = (e: ProfileEducation): School => ({
  degree: e.degree || '', field: e.field || '', institution: e.institution || '', from: e.start_year ? String(e.start_year) : '',
  to: e.year ? String(e.year) : '', grade: e.grade || '', proof_file_id: e.proof_file_id ?? null,
});
const toCert = (c: ProfileCertification): Cert => ({ name: c.name || '', issuer: c.issuer || '', year: c.year ? String(c.year) : '', link: c.link || '', proof_file_id: c.proof_file_id ?? null });

/** A numbered section card: "1  About you" */
function Section({ n, title, sub, children }: { n: number; title: string; sub: string; children: ReactNode }) {
  return (
    <section className="panel msec">
      <div className="msec-h">
        <span className="cmn">{n}</span>
        <div>
          <h2 className="t">{title}</h2>
          <p className="s">{sub}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

/** One job / qualification / certification box, with Remove at the top right. */
function Entry({ onRemove, children }: { onRemove: () => void; children: ReactNode }) {
  return (
    <div className="cmr">
      <button type="button" className="link rm" onClick={onRemove}>
        Remove
      </button>
      {children}
    </div>
  );
}

function AddMore({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="btn clay sm" onClick={onClick}>
      <Icon name="plus" size={15} />
      {label}
    </button>
  );
}

export function ManualProfileForm() {
  const router = useRouter();
  const account = useSession((s) => s.user);
  const accountName = account?.full_name || '';
  const [loaded, setLoaded] = useState(false);
  const [building, setBuilding] = useState(false);
  const [base, setBase] = useState<Profile | null>(null);
  const [dob, setDob] = useState(''); // from DigiLocker, "YYYY-MM-DD"
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [headline, setHeadline] = useState('');
  const [disability, setDisability] = useState('');
  const [gender, setGender] = useState<Profile['gender']>(null);
  const [skills, setSkills] = useState('');
  const [about, setAbout] = useState('');
  const [jobs, setJobs] = useState<Job[]>([blankJob()]);
  const [schools, setSchools] = useState<School[]>([blankSchool()]);
  const [certs, setCerts] = useState<Cert[]>([blankCert()]);
  const [strengths, setStrengths] = useState('');
  const [growth, setGrowth] = useState('');

  useEffect(() => {
    void profileService.me().then((j) => {
      if (j.data?.date_of_birth) setDob(j.data.date_of_birth);
      if (j.code !== 1 || !j.data) toast(errMsg(j));
      else if (j.data.profile) {
        const p = j.data.profile;
        setBase(p);
        setFullName(p.full_name || accountName);
        setCity(p.city || '');
        setHeadline(p.headline || '');
        setDisability(p.disability || '');
        setGender(p.gender || null);
        setSkills(p.skills.join(', '));
        setAbout(p.about || '');
        if (p.experience.length) setJobs(p.experience.map(toJob));
        if (p.education.length) setSchools(p.education.map(toSchool));
        if (p.certifications.length) setCerts(p.certifications.map(toCert));
        setStrengths(p.strengths || '');
        setGrowth(p.growth_areas || '');
      } else if (j.data.build.status === 'building') setBuilding(true);
      else setFullName(accountName);
      setLoaded(true);
    });
  }, [accountName]);

  if (!loaded) return <div className="wrap muted">Loading your profile…</div>;
  if (building)
    return (
      <div className="wrap" style={{ maxWidth: 640 }}>
        <div className="panel">
          <div className="h-m">We are building your card</div>
          <p className="sub mt8">We are reading your resume. This takes a few seconds.</p>
          <Link className="btn clay mt16" href={ROUTES.profileAuto}>
            See my card
          </Link>
        </div>
      </div>
    );

  const editAt = <T,>(list: T[], setList: (l: T[]) => void, i: number, patch: Partial<T>) => setList(list.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const job = (i: number, patch: Partial<Job>) => editAt(jobs, setJobs, i, patch);
  const school = (i: number, patch: Partial<School>) => editAt(schools, setSchools, i, patch);
  const cert = (i: number, patch: Partial<Cert>) => editAt(certs, setCerts, i, patch);

  const save = async () => {
    if (!fullName.trim()) return toast('Please add your full name.');

    const experience: ProfileExperience[] = [];
    for (const e of jobs) {
      if (!e.title.trim() && !e.company.trim()) continue;
      const start = parseMonth(e.from);
      const end = e.is_current ? null : parseMonth(e.to);
      if (start === undefined || end === undefined) return toast(`Please write the dates of “${e.title || e.company}” like Jun 2022.`);
      experience.push({
        title: e.title.trim(), company: e.company.trim(), employment_type: e.employment_type, location: e.location.trim() || null,
        start, end, is_current: e.is_current, description: e.description.trim() || null, proof_file_id: e.proof_file_id,
      });
    }
    const education: ProfileEducation[] = [];
    for (const e of schools) {
      if (!e.degree.trim() && !e.institution.trim()) continue;
      const startYear = parseYear(e.from);
      const year = parseYear(e.to);
      if (startYear === undefined || year === undefined) return toast(`Please write the years of “${e.degree || e.institution}” like 2023.`);
      if (startYear && year && startYear > year) return toast(`“${e.degree || e.institution}” ends before it starts.`);
      education.push({ degree: e.degree.trim(), field: e.field.trim() || null, institution: e.institution.trim(), start_year: startYear, year, grade: e.grade.trim() || null, proof_file_id: e.proof_file_id });
    }
    const certifications: ProfileCertification[] = [];
    for (const c of certs) {
      if (!c.name.trim()) continue;
      const year = parseYear(c.year);
      if (year === undefined) return toast(`Please write the year of “${c.name}” like 2025.`);
      certifications.push({ name: c.name.trim(), issuer: c.issuer.trim() || null, year, link: c.link.trim() || null, proof_file_id: c.proof_file_id });
    }
    const skillList: string[] = [];
    for (const s of skills.split(',')) {
      const skill = s.trim().slice(0, MAX_SKILL);
      if (skill && !skillList.some((x) => x.toLowerCase() === skill.toLowerCase()) && skillList.length < MAX_SKILLS) skillList.push(skill);
    }
    if (strengths.trim().length < 2 || growth.trim().length < 2) return toast('Please write your strengths and growth areas.');

    setSaving(true);
    const j = await profileService.save({
      full_name: fullName.trim(),
      headline: headline.trim() || null,
      city: city.trim() || null,
      about: about.trim() || null,
      experience,
      education,
      skills: skillList,
      certifications,
      projects: base?.projects || [],
      strengths: strengths.trim(),
      growth_areas: growth.trim(),
      disability: disability.trim() || null,
      gender,
    });
    setSaving(false);
    if (j.code !== 1 || !j.data) return toast(errMsg(j));
    // the first save publishes the card and moves the account to active
    await refreshStatus();
    toast('Your card is live.', 'Start discovering rôles.');
    router.push(ROUTES.discover);
  };

  return (
    <div className="wrap mform">
      <Section n={1} title="About you" sub="Your personal details and the first thing a recruiter reads.">
        <div className="g2">
          <Field label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" autoComplete="name" maxLength={128} />
          <Field label="Date of birth" type="date" value={dob} disabled hint="From DigiLocker. Shown in full on your profile. Never part of your fit score." />
          <Field label="Phone number" value={account ? `${account.country_code} ${account.mobile_number}` : ''} placeholder="+91" disabled />
          <Field label="Email" value={account?.email || ''} placeholder="name@example.com" disabled />
          <Field label="City" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Mumbai" maxLength={64} />
          <Field label="Headline" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Rôle · years of experience" maxLength={128} />
          <div className="fld">
            <label htmlFor="mf-gender">Gender</label>
            <select id="mf-gender" value={gender || ''} onChange={(e) => setGender((e.target.value || null) as Profile['gender'])}>
              <option value="">Not given</option>
              {GENDERS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <p className="muted mhint">Optional. Recruiters see it only after a match. Never part of your fit score.</p>
          </div>
        </div>
        <Field
          label="Disability (optional)"
          value={disability}
          onChange={(e) => setDisability(e.target.value)}
          placeholder="Leave blank if you prefer not to share"
          maxLength={256}
          hint="Recruiters who see your profile can read this. We never use it in your fit score or filters. It is your choice, and you can remove it any time."
        />
        <Field label="Top skills" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Separate skills with commas" maxLength={1024} />
        <TextAreaField label="About you" value={about} onChange={(e) => setAbout(e.target.value)} placeholder="What drives you. The best problem you have solved." maxLength={1024} />
      </Section>

      <Section n={2} title="Work experience" sub="Start with your latest job. Founders and self-employed people can add their own venture here.">
        {jobs.map((e, i) => (
          <Entry key={i} onRemove={() => setJobs(jobs.filter((_, k) => k !== i))}>
            <div className="g2">
              <Field label="Job title" value={e.title} onChange={(ev) => job(i, { title: ev.target.value })} placeholder="Product designer" maxLength={128} />
              <Field label="Company or venture" value={e.company} onChange={(ev) => job(i, { company: ev.target.value })} placeholder="Studio name" maxLength={128} />
              <div className="fld">
                <label htmlFor={`mf-type-${i}`}>Type</label>
                <select id={`mf-type-${i}`} value={e.employment_type} onChange={(ev) => job(i, { employment_type: ev.target.value as WorkType })}>
                  {WORK_TYPES.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <Field label="Location" value={e.location} onChange={(ev) => job(i, { location: ev.target.value })} placeholder="Mumbai" maxLength={64} />
              <Field label="From" value={e.from} onChange={(ev) => job(i, { from: ev.target.value })} placeholder="Jun 2022" maxLength={16} />
              <Field label="To" value={e.is_current ? 'Present' : e.to} onChange={(ev) => job(i, { to: ev.target.value })} placeholder="Mar 2025" disabled={e.is_current} maxLength={16} />
            </div>
            <label className="cm-chk">
              <input type="checkbox" checked={e.is_current} onChange={(ev) => job(i, { is_current: ev.target.checked })} />I currently work here
            </label>
            <TextAreaField className="mt12" label="What you did" value={e.description} onChange={(ev) => job(i, { description: ev.target.value })} placeholder="Two or three lines on your rôle and your biggest result." maxLength={512} />
          </Entry>
        ))}
        <AddMore label={jobs.length ? 'Add another job' : 'Add a job'} onClick={() => setJobs([...jobs, blankJob()])} />
        <p className="muted mhint mt12">Currently working at a company, or running your own? Tick “I currently work here” on that entry.</p>
      </Section>

      <Section n={3} title="Education and qualifications" sub="Degrees, diplomas and school, with the years you attended.">
        {schools.map((e, i) => (
          <Entry key={i} onRemove={() => setSchools(schools.filter((_, k) => k !== i))}>
            <div className="g2">
              <Field label="Qualification" value={e.degree} onChange={(ev) => school(i, { degree: ev.target.value })} placeholder="BBA, Marketing Management" maxLength={128} />
              <Field label="College or school" value={e.institution} onChange={(ev) => school(i, { institution: ev.target.value })} placeholder="Institution name" maxLength={128} />
              <Field label="From" value={e.from} onChange={(ev) => school(i, { from: ev.target.value })} placeholder="2023" inputMode="numeric" maxLength={16} />
              <Field label="To" value={e.to} onChange={(ev) => school(i, { to: ev.target.value })} placeholder="2026 or expected" maxLength={32} />
              <Field label="Grade or percentage (optional)" value={e.grade} onChange={(ev) => school(i, { grade: ev.target.value })} placeholder="8.2 CGPA" maxLength={32} />
            </div>
          </Entry>
        ))}
        <AddMore label={schools.length ? 'Add another qualification' : 'Add a qualification'} onClick={() => setSchools([...schools, blankSchool()])} />
      </Section>

      <Section n={4} title="Certifications" sub="Courses, licences and training you completed. Optional.">
        {certs.map((c, i) => (
          <Entry key={i} onRemove={() => setCerts(certs.filter((_, k) => k !== i))}>
            <div className="g2">
              <Field label="Certification" value={c.name} onChange={(ev) => cert(i, { name: ev.target.value })} placeholder="Name of the course or licence" maxLength={128} />
              <Field label="Issued by" value={c.issuer} onChange={(ev) => cert(i, { issuer: ev.target.value })} placeholder="Organisation" maxLength={128} />
              <Field label="Year" value={c.year} onChange={(ev) => cert(i, { year: ev.target.value })} placeholder="2025" inputMode="numeric" maxLength={8} />
              <Field label="Credential link (optional)" value={c.link} onChange={(ev) => cert(i, { link: ev.target.value })} placeholder="https://" type="url" maxLength={512} />
            </div>
          </Entry>
        ))}
        <AddMore label={certs.length ? 'Add another certification' : 'Add a certification'} onClick={() => setCerts([...certs, blankCert()])} />
        <p className="muted mhint mt12">Skip this step if you have none. You can add them later in Edit profile.</p>
      </Section>

      <Section n={5} title="Strengths and growth" sub="Recruiters see both. Honest answers get better matches.">
        <div className="g2">
          <Field label="Strengths" value={strengths} onChange={(e) => setStrengths(e.target.value)} placeholder="For example: ships clean work fast" maxLength={256} />
          <Field label="Growth areas" value={growth} onChange={(e) => setGrowth(e.target.value)} placeholder="For example: new to managing teams" maxLength={256} />
        </div>
      </Section>

      <div className="row mform-foot">
        <Link className="link" href={ROUTES.profileChoice}>
          Back
        </Link>
        <button type="button" className="btn clay" onClick={() => void save()} disabled={saving}>
          {saving ? 'Saving…' : 'Save and start discovering'}
        </button>
      </div>
    </div>
  );
}
