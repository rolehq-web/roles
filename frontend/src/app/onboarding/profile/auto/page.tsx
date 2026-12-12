'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { Field, TextAreaField } from '@/components/ui/Field';
import { initials, prefersReducedMotion, sleep } from '@/lib/utils';
import { navigate } from '@/lib/navigation';
import { toast } from '@/store/ui-store';
import { useSession } from '@/store/session-store';
import { StepBar } from '@/features/onboarding/components/parts';
import { refreshStatus } from '@/features/auth/actions';
import { profileService } from '@/services/profile.service';
import { errMsg } from '@/services/api-client';
import {
  certLine,
  eduLine,
  experienceMonths as draftMonths,
  fmtExperience,
  fmtRange,
  keepCertification,
  keepEducation,
  keepExperience,
  missingFields,
} from '@/features/profile/lib/profile-format';
import type { ApiResponse, Profile, ProfileCertification, ProfileEducation, ProfileExperience, ProfileProject, ProfileState } from '@/types/api';
import { LoadingQuote } from '@/components/ui/LoadingQuote';

/** How often the page asks whether the background build is done, and when it gives up. */
const POLL_MS = 2500;
const POLL_LIMIT_MS = 90_000;

const ITEMS = ['Reading your resume', 'Reading your qualification documents', 'Matching each field to your profile', 'Laying out your card'];

type Phase = 'loading' | 'building' | 'ready' | 'error';

/** The card as the job seeker edits it. */
interface Draft {
  full_name: string;
  headline: string;
  city: string;
  about: string;
  experience: ProfileExperience[];
  education: ProfileEducation[];
  skills: string;
  certifications: ProfileCertification[];
  projects: ProfileProject[];
}

const toDraft = (p: Profile): Draft => ({
  // no name in the documents: the account's name
  full_name: p.full_name || useSession.getState().user?.full_name || '',
  headline: p.headline || '',
  city: p.city || '',
  about: p.about || '',
  experience: p.experience,
  education: p.education,
  skills: p.skills.join(', '),
  certifications: p.certifications,
  projects: p.projects,
});

const skillList = (text: string) => text.split(',').map((s) => s.trim()).filter(Boolean);

/** Seven sparks that fly out of a tick when it turns on. */
function Sparks() {
  const [sparks] = useState(() =>
    Array.from({ length: 7 }, (_, k) => {
      const a = (k / 7) * 6.283 + Math.random() * 0.6;
      const d = 20 + Math.random() * 14;
      return { dx: Math.cos(a) * d + 'px', dy: Math.sin(a) * d + 'px', delay: Math.random() * 0.08 + 's' };
    }),
  );
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOn(false), 1000);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  return (
    <>
      {sparks.map((s, i) => (
        <i key={i} className="spk" style={{ ['--dx' as string]: s.dx, ['--dy' as string]: s.dy, animationDelay: s.delay }} />
      ))}
    </>
  );
}

const boxStyle = { border: '1px solid rgba(31,41,55,.15)', borderRadius: 14, padding: '14px 14px 2px', marginBottom: 12, position: 'relative' as const };
const removeStyle = { position: 'absolute' as const, right: 14, top: 10, fontSize: 13 };

/** The card in edit mode: every line can be changed, added or removed. */
function CardEditor({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  const set = (patch: Partial<Draft>) => onChange({ ...draft, ...patch });
  const setExp = (i: number, patch: Partial<ProfileExperience>) =>
    set({ experience: draft.experience.map((e, k) => (k === i ? { ...e, ...patch } : e)) });
  const setEdu = (i: number, patch: Partial<ProfileEducation>) =>
    set({ education: draft.education.map((e, k) => (k === i ? { ...e, ...patch } : e)) });
  const setCert = (i: number, patch: Partial<ProfileCertification>) =>
    set({ certifications: draft.certifications.map((c, k) => (k === i ? { ...c, ...patch } : c)) });
  const setProject = (i: number, patch: Partial<ProfileProject>) =>
    set({ projects: draft.projects.map((p, k) => (k === i ? { ...p, ...patch } : p)) });
  // <input type="month"> needs "YYYY-MM": a year alone ("2020") becomes January
  const monthValue = (m: string | null) => (m ? (m.length === 4 ? m + '-01' : m) : '');

  return (
    <div className="mt12">
      <div className="g2">
        <Field label="Full name" value={draft.full_name} onChange={(e) => set({ full_name: e.target.value })} maxLength={128} />
        <Field label="Headline" value={draft.headline} onChange={(e) => set({ headline: e.target.value })} placeholder="Product Designer" maxLength={128} />
        <Field label="City" value={draft.city} onChange={(e) => set({ city: e.target.value })} placeholder="Mumbai" maxLength={64} />
      </div>

      <div className="lbl mt8">Experience</div>
      <div className="mt8">
        {draft.experience.map((e, i) => (
          <div key={i} style={boxStyle}>
            <button className="link" style={removeStyle} onClick={() => set({ experience: draft.experience.filter((_, k) => k !== i) })}>
              Remove
            </button>
            <div className="g2 mt12">
              <Field label="Job title" value={e.title || ''} onChange={(ev) => setExp(i, { title: ev.target.value })} maxLength={128} />
              <Field label="Company" value={e.company || ''} onChange={(ev) => setExp(i, { company: ev.target.value })} maxLength={128} />
              <Field label="From" type="month" value={monthValue(e.start)} onChange={(ev) => setExp(i, { start: ev.target.value || null })} />
              <Field
                label="To"
                type="month"
                disabled={e.is_current}
                value={e.is_current ? '' : monthValue(e.end)}
                onChange={(ev) => setExp(i, { end: ev.target.value || null })}
              />
            </div>
            <label className="row" style={{ gap: 8, fontSize: 14, marginBottom: 12, cursor: 'pointer' }}>
              <input type="checkbox" checked={e.is_current} onChange={(ev) => setExp(i, { is_current: ev.target.checked, end: ev.target.checked ? null : e.end })} />I
              currently work here
            </label>
          </div>
        ))}
        <button
          className="btn line sm"
          onClick={() => set({ experience: [...draft.experience, { title: '', company: '', start: null, end: null, is_current: false }] })}
        >
          <Icon name="plus" size={15} />
          Add a job
        </button>
      </div>

      <div className="lbl mt16">Education</div>
      <div className="mt8">
        {draft.education.map((e, i) => (
          <div key={i} style={boxStyle}>
            <button className="link" style={removeStyle} onClick={() => set({ education: draft.education.filter((_, k) => k !== i) })}>
              Remove
            </button>
            <div className="g2 mt12">
              <Field label="Qualification" value={e.degree || ''} onChange={(ev) => setEdu(i, { degree: ev.target.value })} placeholder="B.Des" maxLength={128} />
              <Field label="Subject" value={e.field || ''} onChange={(ev) => setEdu(i, { field: ev.target.value })} placeholder="Visual Communication" maxLength={128} />
              <Field label="College or school" value={e.institution || ''} onChange={(ev) => setEdu(i, { institution: ev.target.value })} maxLength={128} />
              <Field
                label="From (year)"
                type="number"
                min={1950}
                max={2100}
                value={e.start_year ?? ''}
                onChange={(ev) => setEdu(i, { start_year: ev.target.value ? Number(ev.target.value) : null })}
              />
              <Field
                label="To (year)"
                type="number"
                min={1950}
                max={2100}
                value={e.year ?? ''}
                onChange={(ev) => setEdu(i, { year: ev.target.value ? Number(ev.target.value) : null })}
              />
            </div>
          </div>
        ))}
        <button
          className="btn line sm"
          onClick={() => set({ education: [...draft.education, { degree: '', field: '', institution: '', start_year: null, year: null }] })}
        >
          <Icon name="plus" size={15} />
          Add a qualification
        </button>
      </div>

      <div className="lbl mt16">Licenses and certifications</div>
      <div className="mt8">
        {draft.certifications.map((c, i) => (
          <div key={i} style={boxStyle}>
            <button className="link" style={removeStyle} onClick={() => set({ certifications: draft.certifications.filter((_, k) => k !== i) })}>
              Remove
            </button>
            <div className="g2 mt12">
              <Field label="Certification" value={c.name || ''} onChange={(ev) => setCert(i, { name: ev.target.value })} maxLength={128} />
              <Field label="Issued by" value={c.issuer || ''} onChange={(ev) => setCert(i, { issuer: ev.target.value })} maxLength={128} />
              <Field
                label="Year"
                type="number"
                min={1950}
                max={2100}
                value={c.year ?? ''}
                onChange={(ev) => setCert(i, { year: ev.target.value ? Number(ev.target.value) : null })}
              />
            </div>
          </div>
        ))}
        <button className="btn line sm" onClick={() => set({ certifications: [...draft.certifications, { name: '', issuer: '', year: null }] })}>
          <Icon name="plus" size={15} />
          Add a certification
        </button>
      </div>

      <div className="lbl mt16">Projects and case studies</div>
      <div className="mt8">
        {draft.projects.map((p, i) => (
          <div key={i} style={boxStyle}>
            <button className="link" style={removeStyle} onClick={() => set({ projects: draft.projects.filter((_, k) => k !== i) })}>
              Remove
            </button>
            <div className="g2 mt12">
              <Field label="Title" value={p.title || ''} onChange={(ev) => setProject(i, { title: ev.target.value })} maxLength={128} />
              <Field label="Link (optional)" value={p.link || ''} onChange={(ev) => setProject(i, { link: ev.target.value })} placeholder="https://" maxLength={512} />
            </div>
            <Field label="What it was" value={p.description || ''} onChange={(ev) => setProject(i, { description: ev.target.value })} maxLength={256} />
          </div>
        ))}
        <button className="btn line sm" onClick={() => set({ projects: [...draft.projects, { title: '', description: '', link: '' }] })}>
          <Icon name="plus" size={15} />
          Add a project
        </button>
      </div>

      <Field label="Skills" className="mt16" value={draft.skills} onChange={(e) => set({ skills: e.target.value })} placeholder="Separate skills with commas" />
      <TextAreaField label="About you" value={draft.about} onChange={(e) => set({ about: e.target.value })} maxLength={1024} />
    </div>
  );
}

/** The card as recruiters will see it. */
function CardView({ draft, months }: { draft: Draft; months: number | null }) {
  const sub = [draft.headline, draft.city, fmtExperience(months)].filter(Boolean).join(' · ');
  const skills = skillList(draft.skills);
  // each block rises in after the one before it (.bld .bsec in globals.css)
  return (
    <div className="bcard">
      <div className="row bsec">
        <div className="avatar round l" style={{ background: 'var(--clay)' }}>
          {initials(draft.full_name || '?')}
        </div>
        <div>
          <div className="h-m">{draft.full_name || 'Your name'}</div>
          {sub && <div className="sub">{sub}</div>}
        </div>
      </div>
      {draft.experience.length > 0 && (
        <div className="bsec">
          <div className="lbl mt20">Experience</div>
          <p className="p-text mt4">
            {draft.experience.map((e, i) => (
              <span key={i}>
                {i > 0 && <br />}
                <b>{e.title}</b>
                {e.company ? `, ${e.company}` : ''}
                {fmtRange(e) ? ` · ${fmtRange(e)}` : ''}
              </span>
            ))}
          </p>
        </div>
      )}
      {draft.about.trim() && <p className="p-text mt16 bsec">{draft.about}</p>}
      {draft.education.length > 0 && (
        <div className="bsec">
          <div className="lbl mt16">Education</div>
          <p className="p-text mt4">
            {draft.education.map((e, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {e.institution && <b>{e.institution}</b>}
                {e.institution && eduLine(e) ? ', ' : ''}
                {eduLine(e)}
              </span>
            ))}
          </p>
        </div>
      )}
      {draft.certifications.length > 0 && (
        <div className="bsec">
          <div className="lbl mt16">Certifications</div>
          <p className="p-text mt4">
            {draft.certifications.map((c, i) => (
              <span key={i}>
                {i > 0 && <br />}
                <b>{c.name}</b>
                {certLine(c) ? ` · ${certLine(c)}` : ''}
              </span>
            ))}
          </p>
        </div>
      )}
      {draft.projects.length > 0 && (
        <div className="bsec">
          <div className="lbl mt16">Projects</div>
          <p className="p-text mt4">
            {draft.projects.map((p, i) => (
              <span key={i}>
                {i > 0 && <br />}
                <b>{p.title}</b>
                {p.description ? ` · ${p.description}` : ''}
              </span>
            ))}
          </p>
        </div>
      )}
      {skills.length > 0 && (
        <div className="bsec">
          <div className="lbl mt16">Skills</div>
          <div className="tags mt8">
            {skills.map((s) => (
              <span key={s} className="tag tag-o">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** While the card is being built: a placeholder with shimmering lines where the card will appear. */
function CardSkeleton() {
  return (
    <div className="cols c-eq mt24 bskel" style={{ alignItems: 'start' }} aria-hidden="true">
      <div className="card">
        <i className="sk" style={{ width: 150, height: 22, borderRadius: 11 }} />
        <div className="row mt16">
          <i className="sk" style={{ width: 64, height: 64, borderRadius: 32 }} />
          <div className="grow">
            <i className="sk" style={{ width: '60%', height: 22 }} />
            <i className="sk mt8" style={{ width: '80%', height: 14 }} />
          </div>
        </div>
        {[90, 70, 85, 50].map((w, i) => (
          <i key={i} className="sk mt16" style={{ width: w + '%', height: 14 }} />
        ))}
      </div>
      <div className="panel">
        <i className="sk" style={{ width: '70%', height: 24 }} />
        <i className="sk mt16" style={{ height: 44 }} />
        <i className="sk mt16" style={{ height: 44 }} />
        <i className="sk mt16" style={{ width: 210, height: 48, borderRadius: 24 }} />
      </div>
    </div>
  );
}

/** "Reading your documents": the backend reads the resume in the background (started by Submit); the card is shown to check and edit. */
export default function ProfileAutoPage() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [canRetry, setCanRetry] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState(false);
  const [strengths, setStrengths] = useState('');
  const [growth, setGrowth] = useState('');
  const [saving, setSaving] = useState(false);
  const started = useRef(false);
  const alive = useRef(true);
  const ticker = useRef<ReturnType<typeof setInterval> | null>(null);
  // the tick shown now, for the timers (state is stale inside them)
  const stepRef = useRef(0);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  const stopTicks = () => {
    if (ticker.current) clearInterval(ticker.current);
    ticker.current = null;
  };

  const show = (p: Profile, animate: boolean) => {
    stopTicks();
    setProfile(p);
    setDraft(toDraft(p));
    setStrengths(p.strengths || '');
    setGrowth(p.growth_areas || '');
    if (!animate || prefersReducedMotion()) {
      setStep(ITEMS.length);
      setPhase('ready');
      return;
    }
    // the rest of the checklist ticks off one by one, then the card builds in below it
    setPhase('building');
    let n = stepRef.current;
    ticker.current = setInterval(() => {
      n = Math.min(n + 1, ITEMS.length);
      setStep(n);
      if (n >= ITEMS.length) {
        stopTicks();
        setTimeout(() => alive.current && setPhase('ready'), 450);
      }
    }, 550);
  };

  const fail = (msg: string, retry = true) => {
    stopTicks();
    setError(msg);
    setCanRetry(retry);
    setPhase('error');
  };

  // The ticks move on while the backend reads the resume; the last one waits for the card
  const startTicks = () => {
    if (ticker.current || prefersReducedMotion()) return;
    ticker.current = setInterval(() => setStep((s) => Math.min(s + 1, ITEMS.length - 1)), 700);
  };

  /** Acts on the build's state; returns true while it is still running (poll again). */
  const handle = (j: ApiResponse<ProfileState>, animate: boolean): boolean => {
    if (j.code !== 1 || !j.data) {
      fail(errMsg(j));
      return false;
    }
    const { build, profile: card } = j.data;
    if (card) {
      show(card, animate);
      return false;
    }
    if (build.status === 'building') {
      setPhase('building');
      startTicks();
      return true;
    }
    fail(build.message || 'We could not build your card from your documents. Please fill it in yourself.', build.can_retry);
    return false;
  };

  /** Polls GET /profile/me until the background build is done or failed (gives up after POLL_LIMIT_MS). */
  const poll = async () => {
    const until = Date.now() + POLL_LIMIT_MS;
    while (alive.current && Date.now() < until) {
      await sleep(POLL_MS);
      if (!alive.current) return;
      if (!handle(await profileService.me(), true)) return;
    }
    if (alive.current) fail('Building your card is taking longer than usual. Please try again in a minute.');
  };

  /** "Try again", or when no build ever ran: starts one on the backend, then polls. */
  const build = async () => {
    setError('');
    setPhase('building');
    setStep(0);
    startTicks();
    if (handle(await profileService.autoBuild(), true)) await poll();
  };

  useEffect(() => {
    alive.current = true;
    // once per visit (React's dev mode runs effects twice)
    if (started.current) return;
    started.current = true;
    void (async () => {
      // Submit already started the build: usually the card is ready by now
      const j = await profileService.me();
      if (j.code === 1 && j.data && !j.data.profile && j.data.build.status === null && j.data.can_auto_build) {
        await build(); // never built (e.g. verified before this feature)
        return;
      }
      // the card is usually built already (Submit started it): still play the checklist once, then show it
      if (handle(j, true)) await poll();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      alive.current = false;
      stopTicks();
    },
    [],
  );

  const save = async () => {
    if (!draft) return;
    if (!draft.full_name.trim()) {
      setEditing(true);
      toast('Please add your name.');
      return;
    }
    if (strengths.trim().length < 2 || growth.trim().length < 2) {
      toast('Please write your strengths and growth areas.', 'Employers see these on your card.');
      return;
    }
    setSaving(true);
    const j = await profileService.save({
      full_name: draft.full_name.trim(),
      headline: draft.headline.trim() || null,
      city: draft.city.trim() || null,
      about: draft.about.trim() || null,
      experience: draft.experience.filter(keepExperience),
      education: draft.education.filter(keepEducation),
      skills: skillList(draft.skills),
      certifications: draft.certifications.filter(keepCertification),
      projects: draft.projects.filter((p) => (p.title || '').trim()),
      strengths: strengths.trim(),
      growth_areas: growth.trim(),
    });
    if (j.code !== 1) {
      setSaving(false);
      toast(errMsg(j));
      return;
    }
    await refreshStatus();
    toast('Your card is live.', 'Start discovering roles.');
    navigate(ROUTES.discover);
  };

  const ready = phase === 'ready' && draft && profile;
  const months = draft ? draftMonths(draft.experience) : null;
  // what the documents didn't give: asked for by hand next to the card (fresh entries count once they have text)
  const missing = draft
    ? missingFields({ ...draft, experience: draft.experience.filter(keepExperience), education: draft.education.filter(keepEducation) }).filter(
        (k) => !((k === 'experience' && draft.experience.length) || (k === 'education' && draft.education.length)),
      )
    : [];

  return (
    <div className="wrap" style={{ maxWidth: 1080 }}>
      <StepBar n={4} of={4} />
      <div className="eyebrow">Your profile</div>
      <h1 className="h-l">
        {phase === 'ready' ? (
          <>
            Your <em className="c">profile card</em> is ready.
          </>
        ) : phase === 'error' ? (
          <>
            We couldn&apos;t build your <em className="c">card</em>
          </>
        ) : (
          <>
            Reading your <em className="c">documents</em>
          </>
        )}
      </h1>

      {phase !== 'error' && (
        <ul className="xl" aria-live="polite">
          {ITEMS.map((t, i) => (
            <li key={t} className={i < step ? 'on' : i === step && phase !== 'ready' ? 'cur' : ''}>
              <span className="ck">
                {i < step ? <Icon name="check" size={14} /> : i === step && phase !== 'ready' ? <span className="ckspark">✦</span> : null}
                {i < step && !prefersReducedMotion() && <Sparks />}
              </span>
              <span className="tx">{t}</span>
            </li>
          ))}
        </ul>
      )}
      {(phase === 'building' || phase === 'loading') && (
        <>
          <p className="sub mt8" style={{ fontSize: 14 }}>
            This takes up to a minute. Keep this page open.
          </p>
          <LoadingQuote className="lq-left" />
          <CardSkeleton />
        </>
      )}

      {phase === 'error' && (
        <div className="panel mt24" style={{ maxWidth: 560 }}>
          <p className="sub">{error}</p>
          <div className="row mt16 wrapr">
            {canRetry && (
              <button className="btn line" onClick={() => void build()}>
                Try again
              </button>
            )}
            <Link className={canRetry ? 'link' : 'btn clay'} href={ROUTES.profileManual}>
              Fill it in myself
            </Link>
          </div>
        </div>
      )}

      {ready && (
        <div className="cols c-eq mt24 bld" style={{ alignItems: 'start' }}>
          <div className="card">
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span className="fromdoc">{profile.source === 'auto' ? 'From your documents' : 'Your card'}</span>
              <button className="link" style={{ fontSize: 14 }} onClick={() => setEditing((v) => !v)}>
                {editing ? 'Done' : 'Edit'}
              </button>
            </div>
            {editing ? <CardEditor draft={draft} onChange={setDraft} /> : <CardView draft={draft} months={months} />}
            {!profile.name_matches_account && (
              <div className="note mt20" style={{ background: 'var(--clay-tint)', color: '#7A3F27' }}>
                The name on your documents does not match your account name. Please check these are your own documents.
              </div>
            )}
            {profile.source === 'auto' && <div className="note mt20">Nothing was added, inferred, or embellished. You can edit any line.</div>}
          </div>
          <div className="panel">
            {missing.length > 0 && (
              <div style={{ marginBottom: 22 }}>
                <div className="h-m">Not found in your documents</div>
                <p className="sub mt4" style={{ marginBottom: 14 }}>
                  Please add these by hand. Recruiters match on them.
                </p>
                {missing.includes('headline') && <Field className="miss" label="Headline" placeholder="Product Designer" value={draft.headline} onChange={(e) => setDraft({ ...draft, headline: e.target.value })} maxLength={128} />}
                {missing.includes('city') && <Field className="miss" label="City" placeholder="Mumbai" value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} maxLength={64} />}
                {missing.includes('skills') && <Field className="miss" label="Skills" placeholder="Separate skills with commas" value={draft.skills} onChange={(e) => setDraft({ ...draft, skills: e.target.value })} />}
                {missing.includes('about') && <TextAreaField className="miss" label="About you" value={draft.about} onChange={(e) => setDraft({ ...draft, about: e.target.value })} maxLength={1024} />}
                {(missing.includes('experience') || missing.includes('education')) && (
                  <div className="row wrapr" style={{ gap: 10 }}>
                    {missing.includes('experience') && (
                      <button
                        className="btn line sm"
                        onClick={() => {
                          setDraft({ ...draft, experience: [{ title: '', company: '', start: null, end: null, is_current: false }] });
                          setEditing(true);
                        }}
                      >
                        <Icon name="plus" size={15} />
                        Add work experience
                      </button>
                    )}
                    {missing.includes('education') && (
                      <button
                        className="btn line sm"
                        onClick={() => {
                          setDraft({ ...draft, education: [{ degree: '', field: '', institution: '', start_year: null, year: null }] });
                          setEditing(true);
                        }}
                      >
                        <Icon name="plus" size={15} />
                        Add education
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="h-m">Two things a resume cannot tell us</div>
            <p className="sub mt4" style={{ marginBottom: 18 }}>
              Employers see these on your card, so write them yourself.
            </p>
            <Field label="Strengths" placeholder="For example: ships fast, writes clearly" value={strengths} onChange={(e) => setStrengths(e.target.value)} maxLength={256} />
            <Field label="Growth areas" placeholder="For example: new to managing teams" value={growth} onChange={(e) => setGrowth(e.target.value)} maxLength={256} />
            <button className="btn clay mt8" onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save and start discovering'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
