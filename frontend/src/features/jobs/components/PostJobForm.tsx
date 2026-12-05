'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Field, TextAreaField } from '@/components/ui/Field';
import { useRole, useSession } from '@/store/session-store';
import { toast } from '@/store/ui-store';
import { useApp, ROLES_BASE } from '@/store/app-store';
import { jobsService, type CreateJobBody } from '@/services/jobs.service';
import { errMsg } from '@/services/api-client';
import { founderLimits } from '@/features/onboarding/actions';
import { jobTypeOf, salaryRange, workModeOf } from '../lib/job-utils';
import { useJobs } from '../store';
import { lsGet, lsSet } from '@/lib/storage';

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

/** Recruiter's "Post a job" form. New jobs go to the backend; edits stay local until an update API exists. */
export function PostJobForm() {
  const router = useRouter();
  const role = useRole();
  const editJob = useApp((s) => s.editJob);
  const editing = useApp((s) => (s.editJob != null ? s.roles[s.editJob] : null));
  const parts = (editing?.[1] || '').split(' · ');
  const [f, setF] = useState({
    t: editing?.[0] || '',
    y: parts[0] || '',
    l: parts.slice(1).join(' · '),
    p: editing?.[2] || '',
    d: editing?.[3] || '',
    x: editing?.[4] || '',
    emin: '',
    emax: '',
    co: lsGet<string>('role_company', ''),
    // the Discover card: company line (kept for the next job), skill tags, the good / hard parts
    ind: lsGet<string>('role_company_industry', ''),
    size: lsGet<string>('role_company_size', ''),
    sk: '',
    good: '',
    hard: '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));

  if (role !== 'employer')
    return (
      <div className="wrap">
        <p className="sub">Only recruiters can post jobs.</p>
      </div>
    );

  const save = async () => {
    const t = f.t.trim(), y = f.y.trim(), l = f.l.trim(), p = f.p.trim(), d = f.d.trim(), x = f.x.trim();
    const co = f.co.trim();
    if (!t || !co || !y || !l || !p || !d) return setErr('Fill in all fields marked *.');
    if (/intern/i.test(y) && /^(0|unpaid|nil|none|-)$/i.test(p)) return setErr('Internships must pay a stipend.');
    const emin = f.emin === '' ? null : Number(f.emin);
    const emax = f.emax === '' ? null : Number(f.emax);
    if (emin != null && emax != null && emax < emin) return setErr('Experience "to" must be at least "from".');
    const row: [string, string, string, string, string] = [t, y + ' · ' + l, p, d, x || 'Not specified.'];

    if (editJob != null) {
      useApp.getState().saveRole(row);
      toast('Job updated.');
      router.push(ROUTES.appJobs);
      return;
    }

    const lim = founderLimits(useSession.getState().status);
    const mine = useApp.getState().roles.length - ROLES_BASE;
    if (lim && lim.jobs != null && mine >= lim.jobs)
      return setErr('Stage ' + lim.stage + ' allows ' + lim.jobs + ' job listing' + (lim.jobs === 1 ? '' : 's') + '. Finish the next verification stage to post more.');

    const desc = d + (x ? '\n\nWhat is expected:\n' + x : '');
    if (desc.length < 10) return setErr('Describe the rôle in at least 10 characters.');
    const body: CreateJobBody = {
      title: t,
      company_name: co,
      location: l.replace(/\s*·?\s*(remote|hybrid|onsite)\s*/gi, ' ').trim() || l,
      job_type: jobTypeOf(y),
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
    const sal = salaryRange(p.replace(/lpa/i, 'LPA'));
    if (sal) {
      body.salary_min = Math.round(sal[0] * 100000);
      body.salary_max = Math.round(sal[1] * 100000);
    }

    setErr('');
    setBusy(true);
    const j = await jobsService.create(body);
    setBusy(false);
    if (j.code !== 1) {
      if (j.data?.job_listings != null) return setErr(j.message + ' (limit: ' + j.data.job_listings + ')');
      if (j.data?.next_step) return setErr(errMsg(j) + ' Finish your verification first.');
      return setErr(errMsg(j));
    }
    lsSet('role_company', co);
    lsSet('role_company_industry', f.ind.trim());
    lsSet('role_company_size', f.size);
    useApp.getState().saveRole(row);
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
            <Field label="Type *" placeholder="Full-time / Internship / Contract" style={{ marginBottom: 14 }} value={f.y} onChange={set('y')} />
          </div>
          <div className="grow">
            <Field label="Location *" placeholder="e.g. Mumbai · Hybrid" style={{ marginBottom: 14 }} value={f.l} onChange={set('l')} />
          </div>
        </div>
        <Field label="Salary / stipend *" placeholder="e.g. ₹8–12 LPA or ₹20,000 / month" style={{ marginBottom: 14 }} value={f.p} onChange={set('p')} />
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
          <button className="btn clay" disabled={busy} onClick={save}>
            {busy ? 'Posting…' : editJob != null ? 'Save changes' : 'Post job'}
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
