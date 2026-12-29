'use client';
import { Loader } from '@/components/ui/Loader';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Field, TextAreaField } from '@/components/ui/Field';
import { useRole, useSession } from '@/store/session-store';
import { toast } from '@/store/ui-store';
import { useApp, ROLES_BASE, syncMatching } from '@/store/app-store';
import { jobsService, type CreateJobBody } from '@/services/jobs.service';
import { matchingService } from '@/services/matching.service';
import { errMsg } from '@/services/api-client';
import type { MyJob } from '@/types/api';
import { founderLimits } from '@/features/onboarding/actions';
import { JOB_TYPE, MAX_SALARY, WORK_MODE, jobTypeOf, payFromForm, payIsMonthly, payText, splitDescription, workModeOf } from '../lib/job-utils';
import { useJobs } from '../store';
import { accountService } from '@/services/account.service';

/** The job types a recruiter picks from: full-time pay is written in LPA, every other type per month. */
const TYPES = [JOB_TYPE.full_time, JOB_TYPE.part_time, JOB_TYPE.internship, JOB_TYPE.freelance];
/** "Full-time", "Internship"… from what a saved row or an older form held ("Contract" → "Freelance"). */
const typeLabel = (y: string) => (y.trim() ? JOB_TYPE[jobTypeOf(y)] : '');

/** The salary box's label, example and accepted formats for the type picked. */
function payBox(type: string) {
  const t = jobTypeOf(type);
  if (!type) return { label: 'Salary / stipend *', ex: 'Pick the type first', help: 'Pick the type first: full-time salary is written in LPA, internships, freelance and part-time work per month.' };
  if (!payIsMonthly(t)) return { label: 'Salary (LPA) *', ex: 'e.g. 8–12 LPA', help: 'In LPA (lakh a year): 8–12 LPA · 6 LPA · 4.5–6 LPA, or write "Not disclosed".' };
  return {
    label: (t === 'internship' ? 'Stipend' : 'Pay') + ' per month (₹) *',
    ex: 'e.g. ₹20,000 / month',
    help: 'Per month, in rupees: ₹20,000 · ₹15,000–25,000 · 20k' + (t === 'internship' ? '.' : ', or write "Not disclosed".'),
  };
}

/** The line under the salary box: what can be typed, then what it will be saved as (or what is wrong). */
function payHint(text: string, type: string): string {
  const box = payBox(type);
  if (!text.trim() || !type) return box.help;
  const r = payFromForm(text, jobTypeOf(type));
  if (r === null) return '✓ Saved as Not disclosed.';
  if (typeof r === 'string') return '⚠ ' + r + ' ' + box.help;
  if (r[1] > MAX_SALARY) return '⚠ That is more than ₹100 crore a year. Check the zeros.';
  return '✓ Saved as ' + payText({ salary_min: r[0], salary_max: r[1], job_type: jobTypeOf(type) }) + '.';
}

const MAX_SKILLS = 10;
const MAX_SKILL = 32;
/** "Branding, Figma, branding" → ["Branding", "Figma"] (once each, cut to the backend's limits) */
function skillsOf(text: string): string[] {
  const out: string[] = [];
  for (const s of text.split(',')) {
    const skill = s.trim().slice(0, MAX_SKILL);
    if (skill && !out.some((x) => x.toLowerCase() === skill.toLowerCase()) && out.length < MAX_SKILLS) out.push(skill);
  }
  return out;
}

/** A saved job as the form's text fields (editing it): the same text the form sends when posting. */
function formOf(j: MyJob) {
  const { covers, expected } = splitDescription(j.description);
  const place = j.location || '';
  const mode = j.work_mode === 'onsite' || place.toLowerCase() === j.work_mode ? '' : ' · ' + WORK_MODE[j.work_mode];
  return {
    t: j.title,
    y: JOB_TYPE[j.job_type],
    l: place + mode,
    p: payText(j),
    d: covers,
    x: expected,
    emin: j.experience_min == null ? '' : String(j.experience_min),
    emax: j.experience_max == null ? '' : String(j.experience_max),
    co: j.company_name,
    ind: j.company_industry || '',
    size: j.team_size ? String(j.team_size) : '',
    sk: (j.skills || []).join(', '),
    good: j.strengths || '',
    hard: j.growth_areas || '',
  };
}

/** Recruiter's "Post a job" form. Posting and editing both go to the backend (POST / PUT /jobs). */
export function PostJobForm() {
  const router = useRouter();
  const role = useRole();
  const editJob = useApp((s) => s.editJob);
  const editing = useApp((s) => (s.editJob != null ? s.roles[s.editJob] : null));
  // the job's id on the server when it is one of the recruiter's real jobs
  const editId = useApp((s) => (s.editJob != null ? (s.live.roleIds[s.editJob] ?? null) : null));
  const [loading, setLoading] = useState(editId != null);
  const parts = (editing?.[1] || '').split(' · ');
  const [f, setF] = useState({
    t: editing?.[0] || '',
    y: typeLabel(parts[0] || ''),
    l: parts.slice(1).join(' · '),
    p: editing?.[2] || '',
    d: editing?.[3] || '',
    x: editing?.[4] || '',
    emin: '',
    emax: '',
    co: '',
    // the Discover card: company line (filled from the recruiter's newest job), skill tags, the good / hard parts
    ind: '',
    size: '',
    sk: '',
    good: '',
    hard: '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  // A new type keeps the amount typed, rewritten in that type's unit (₹20,000 / month ↔ 2.4 LPA)
  const setType = (e: { target: { value: string } }) => {
    const y = e.target.value;
    setF((v) => {
      const r = v.y && v.p.trim() ? payFromForm(v.p, jobTypeOf(v.y)) : undefined;
      const p = Array.isArray(r) && y ? payText({ salary_min: r[0], salary_max: r[1], job_type: jobTypeOf(y) }) : v.p;
      return { ...v, y, p };
    });
  };

  // Editing a real job: fill every field from the server's copy (the list row holds only a summary)
  // A new job: the company line of the recruiter's newest job (worked out on the server)
  useEffect(() => {
    if (editId != null) return;
    let gone = false;
    void accountService.company().then((j) => {
      const c = j.data?.company;
      if (gone || j.code !== 1 || !c) return;
      setF((v) => ({ ...v, co: v.co || c.name || '', ind: v.ind || c.industry || '', size: v.size || (c.team_size ? String(c.team_size) : '') }));
    });
    return () => {
      gone = true;
    };
  }, [editId]);

  useEffect(() => {
    if (editId == null) return;
    let gone = false;
    void matchingService.myJobs().then((j) => {
      if (gone) return;
      const job = j.data?.jobs.find((x) => x.id === editId);
      if (job) setF((v) => ({ ...v, ...formOf(job) }));
      else setErr(j.code === 1 ? 'This job is no longer open.' : errMsg(j));
      setLoading(false);
    });
    return () => {
      gone = true;
    };
  }, [editId]);

  if (role !== 'employer')
    return (
      <div className="wrap">
        <p className="sub">Only recruiters can post jobs.</p>
      </div>
    );
  // Edit: the job's details come from the server before the form shows
  if (loading) return <Loader variant="page" label="Loading the job…" />;

  const save = async () => {
    const t = f.t.trim(), y = f.y.trim(), l = f.l.trim(), p = f.p.trim(), d = f.d.trim(), x = f.x.trim();
    const co = f.co.trim();
    if (!t || !co || !y || !l || !p || !d) return setErr('Fill in all fields marked *.');
    const type = jobTypeOf(y);
    if (type === 'internship' && (/^(0|unpaid|nil|none|-)$/i.test(p) || /disclosed/i.test(p))) return setErr('Internships must pay a stipend. Write it per month (e.g. ₹15,000 / month).');
    const emin = f.emin === '' ? null : Number(f.emin);
    const emax = f.emax === '' ? null : Number(f.emax);
    if (emin != null && emax != null && emax < emin) return setErr('Experience "to" must be at least "from".');
    const row: [string, string, string, string, string] = [t, y + ' · ' + l, p, d, x || 'Not specified.'];

    if (editId == null) {
      // a quick check before asking; the server enforces the founder's limit either way
      const lim = founderLimits(useSession.getState().status);
      const app = useApp.getState();
      const mine = app.live.loaded.employer ? app.live.roleIds.length : app.roles.length - ROLES_BASE;
      if (lim && lim.jobs != null && mine >= lim.jobs)
        return setErr('Stage ' + lim.stage + ' allows ' + lim.jobs + ' job listing' + (lim.jobs === 1 ? '' : 's') + '. Finish the next verification stage to post more.');
    }

    const desc = d + (x ? '\n\nWhat is expected:\n' + x : '');
    if (desc.length < 10) return setErr('Describe the rôle in at least 10 characters.');
    const body: CreateJobBody = {
      title: t,
      company_name: co,
      location: l.replace(/\s*·?\s*(remote|hybrid|onsite)\s*/gi, ' ').trim() || l,
      job_type: type,
      work_mode: workModeOf(l),
      experience_min: emin,
      experience_max: emax,
      description: desc,
      company_industry: f.ind.trim() || null,
      team_size: f.size ? Number(f.size) : null,
      skills: skillsOf(f.sk),
      strengths: f.good.trim() || null,
      growth_areas: f.hard.trim() || null,
    };
    const sal = payFromForm(p, type);
    const box = payBox(y);
    if (typeof sal === 'string') return setErr(box.label.replace(' *', '') + ': ' + sal + ' ' + box.help);
    if (sal && sal[1] > MAX_SALARY) return setErr(box.label.replace(' *', '') + ': that is more than ₹100 crore a year. Check the zeros.');
    if (sal) {
      body.salary_min = sal[0];
      body.salary_max = sal[1];
    }

    setErr('');
    setBusy(true);
    if (editId != null) {
      const u = await jobsService.update(editId, body);
      setBusy(false);
      if (u.code !== 1) return setErr(errMsg(u));
      useApp.getState().set((d) => void (d.editJob = null));
      toast('Job updated.', 'Job seekers see the new details now.');
      void syncMatching();
      void useJobs.getState().loadFacets(true);
      router.push(ROUTES.appJobs);
      return;
    }
    const j = await jobsService.create(body);
    setBusy(false);
    if (j.code !== 1) {
      if (j.data?.job_listings != null) return setErr(j.message + ' (limit: ' + j.data.job_listings + ')');
      if (j.data?.next_step) return setErr(errMsg(j) + ' Finish your verification first.');
      return setErr(errMsg(j));
    }
    void syncMatching(); // the recruiter's jobs, from the server
    toast('Job posted.', 'Job seekers can see it now in Jobs and on your profile.');
    void useJobs.getState().loadFacets(true);
    router.push(ROUTES.appJobs);
  };

  return (
    <div className="wrap" style={{ maxWidth: 760 }}>
      <div className="panel">
        <Field label="Job title *" placeholder="e.g. Frontend Developer" style={{ marginBottom: 14 }} value={f.t} onChange={set('t')} />
        <Field label="Company name *" placeholder="e.g. Studio Meraki" style={{ marginBottom: 14 }} value={f.co} onChange={set('co')} maxLength={128} />
        <div className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
          <div className="grow">
            <Field label="What the company does" placeholder="e.g. Brand and digital agency" style={{ marginBottom: 14 }} value={f.ind} onChange={set('ind')} maxLength={64} />
          </div>
          <div className="grow">
            <Field label="Team size (people)" inputMode="numeric" placeholder="e.g. 24" style={{ marginBottom: 14 }} value={f.size} onChange={(e) => setF((v) => ({ ...v, size: e.target.value.replace(/\D/g, '').slice(0, 7) }))} />
          </div>
        </div>
        <div className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
          <div className="grow">
            <div className="fld" style={{ marginBottom: 14 }}>
              <label htmlFor="pj-type">Type *</label>
              <select id="pj-type" value={f.y} onChange={setType}>
                <option value="" disabled>
                  Choose the type
                </option>
                {TYPES.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grow">
            <Field label="Location *" placeholder="e.g. Mumbai · Hybrid" style={{ marginBottom: 14 }} value={f.l} onChange={set('l')} />
          </div>
        </div>
        <Field label={payBox(f.y).label} placeholder={payBox(f.y).ex} hint={payHint(f.p, f.y)} style={{ marginBottom: 14 }} value={f.p} onChange={set('p')} maxLength={64} disabled={!f.y} />
        <div className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
          <div className="grow">
            <Field label="Experience from (years)" inputMode="numeric" placeholder="e.g. 2" style={{ marginBottom: 14 }} value={f.emin} onChange={(e) => setF((v) => ({ ...v, emin: e.target.value.replace(/\D/g, '').slice(0, 2) }))} />
          </div>
          <div className="grow">
            <Field label="Experience to (years)" inputMode="numeric" placeholder="e.g. 5" style={{ marginBottom: 14 }} value={f.emax} onChange={(e) => setF((v) => ({ ...v, emax: e.target.value.replace(/\D/g, '').slice(0, 2) }))} />
          </div>
        </div>
        <TextAreaField label="What the rôle covers *" placeholder="Describe the work, day to day." style={{ marginBottom: 14 }} value={f.d} onChange={set('d')} />
        <TextAreaField label="What is expected" placeholder="Skills, years of experience, working style." style={{ marginBottom: 14 }} value={f.x} onChange={set('x')} />
        <Field label="Skills" placeholder="e.g. Branding, Figma, Client work" hint={`Separate with commas, up to ${MAX_SKILLS}. Shown as tags on your card in Discover.`} style={{ marginBottom: 14 }} value={f.sk} onChange={set('sk')} maxLength={400} />
        <div className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
          <div className="grow">
            <Field label="Strengths of this job" placeholder="e.g. Small team, direct client contact" style={{ marginBottom: 14 }} value={f.good} onChange={set('good')} maxLength={256} />
          </div>
          <div className="grow">
            <Field label="Growth (what could be hard)" placeholder="e.g. Fast pace, light process" style={{ marginBottom: 14 }} value={f.hard} onChange={set('hard')} maxLength={256} />
          </div>
        </div>
        {err && (
          <div className="warn" role="alert" style={{ marginBottom: 12 }}>
            {err}
          </div>
        )}
        <div className="row" style={{ gap: 12 }}>
          <button className="btn clay" disabled={busy || loading} onClick={save}>
            {loading ? 'Loading…' : busy ? 'Saving…' : editJob != null ? 'Save changes' : 'Post job'}
          </button>
          <button className="link" onClick={() => router.push(ROUTES.appJobs)}>
            Cancel
          </button>
        </div>
        <p className="muted mt12" style={{ fontSize: 13 }}>
          Internships must pay a stipend. Unpaid internships are not allowed.
        </p>
      </div>
    </div>
  );
}
