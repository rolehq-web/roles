'use client';
import { Loader } from '@/components/ui/Loader';
/* Edit profile (job seeker): the card from GET /profile/me, saved with PUT /profile.
   Entries from the documents show "Verified" once the documents passed the check after Submit; anything added
   or changed by hand is self-declared ("Add proof") — the backend decides, the app only shows it. */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { Field, TextAreaField } from '@/components/ui/Field';
import { UploadProgress } from '@/components/ui/UploadProgress';
import { toast } from '@/store/ui-store';
import { useSession } from '@/store/session-store';
import { profileService } from '@/services/profile.service';
import { errMsg } from '@/services/api-client';
import { refreshStatus } from '@/features/auth/actions';
import { verificationDue } from '@/features/onboarding/components/VerificationBanner';
import { certLine, eduLine, fmtBirthDate, fmtRange, keepCertification, keepEducation, keepExperience, missingFields, MISSING_LABELS, type MissingKey } from '../lib/profile-format';
import type { EntryBadge, Profile, ProfileCertification, ProfileEducation, ProfileExperience, ProfileProject } from '@/types/api';

type Kind = 'experience' | 'education' | 'certifications';
const GENDERS: [NonNullable<Profile['gender']>, string][] = [
  ['female', 'Female'],
  ['male', 'Male'],
  ['non_binary', 'Non-binary'],
  ['not_said', 'Prefer not to say'],
];

const Label = ({ children, first }: { children: string; first?: boolean }) => (
  <div className="lbl" style={{ color: 'var(--on-ink-3)', margin: first ? '0 0 10px' : '24px 0 10px' }}>
    {children}
  </div>
);

const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.doc,.docx';
const MAX_FILE_MB = 10;

/** Opens the file picker; calls back with a file of an allowed size. */
function pickFile(onFile: (f: File) => void) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = FILE_ACCEPT;
  input.onchange = () => {
    const f = input.files?.[0];
    if (!f) return;
    if (f.size > MAX_FILE_MB * 1048576) return toast(f.name + ' is larger than ' + MAX_FILE_MB + ' MB.');
    onFile(f);
  };
  input.click();
}

/**
 * One entry: title, line, its badge and an inline editor. The badge:
 * Verified = from the documents and the check is done; Checking = from the documents, check still running;
 * Proof added = the job seeker uploaded proof (the team checks it); otherwise "Add proof" uploads a file.
 */
function EntryRow({ title, line, entry, checking, onProof, onEdit, editing, children }: {
  title: string; line: string; entry: { verified?: boolean; from_documents?: boolean; proof_file_id?: number | null };
  checking: boolean; onProof: (id: number) => void; onEdit: () => void; editing: boolean; children: ReactNode;
}) {
  const [pct, setPct] = useState<number | null>(null); // the proof upload, while it runs
  const busy = pct != null;
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  const addProof = () =>
    pickFile(async (f) => {
      setPct(0);
      const j = await profileService.uploadFile('proof', f, setPct);
      setPct(null);
      if (j.code !== 1 || !j.data) return toast(errMsg(j));
      onProof(j.data.file.id);
      toast('Proof added.', 'Press Save to keep it. Our team checks it, then the entry shows Verified.');
    });
  let badge: ReactNode;
  if (entry.verified)
    badge = (
      <span className="badge ok">
        <Icon name="check" size={13} />
        Verified
      </span>
    );
  else if (entry.proof_file_id)
    badge = (
      <button className="badge clay" style={{ cursor: 'pointer' }} title="Open the proof" onClick={(e) => (stop(e), void profileService.openFile(entry.proof_file_id!))}>
        <Icon name="file" size={13} />
        Proof added
      </button>
    );
  else if (entry.from_documents && checking) badge = <span className="badge clay">Checking</span>;
  else
    badge = (
      <button className="mini" disabled={busy} onClick={(e) => (stop(e), addProof())}>
        {busy ? (pct! >= 100 ? 'Saving…' : `Uploading ${Math.round(pct!)}%`) : 'Add proof'}
      </button>
    );
  return (
    <div style={{ marginBottom: 10 }}>
      <div className="vrow" style={{ marginBottom: 0, cursor: 'pointer' }} onClick={onEdit}>
        <div style={{ minWidth: 0 }}>
          <div className="t">{title || 'Untitled'}</div>
          {line && <div className="s">{line}</div>}
        </div>
        {badge}
      </div>
      {editing && (
        <div className="panel" style={{ marginTop: 8, padding: 16 }}>
          {children}
        </div>
      )}
    </div>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="btn line sm mt8" onClick={onClick}>
      <Icon name="plus" size={16} />
      {label}
    </button>
  );
}

const num = (v: string) => (v ? Number(v) : null);

/** An empty card for a job seeker who has none yet (only the account name filled in). */
const blankProfile = (fullName: string, birthDate: string | null): Profile => ({
  full_name: fullName, headline: null, city: null, about: null,
  experience: [], education: [], skills: [], certifications: [], projects: [],
  strengths: null, growth_areas: null, disability: null, date_of_birth: birthDate, gender: null,
  needs_proof: 0, source: 'manual', status: 'draft', experience_months: null, name_matches_account: true,
  published_at: null, updated_at: new Date().toISOString(),
});
const monthValue = (m: string | null) => (m ? (m.length === 4 ? m + '-01' : m) : '');

/** onboarding: the "Write your card" step (saving publishes the card and opens Discover). */
export function SeekerProfileEditor({ onboarding }: { onboarding?: boolean } = {}) {
  const router = useRouter();
  const verification = useSession((s) => s.status?.verification);
  const accountName = useSession((s) => s.user?.full_name || '');
  const account = useSession((s) => s.user);
  const [loaded, setLoaded] = useState(false);
  const [p, setP] = useState<Profile | null>(null);
  // No card yet: the editor opens empty. intro says why (e.g. the build found no resume)
  const [intro, setIntro] = useState<{ message: string | null; canBuild: boolean } | null>(null);
  const [building, setBuilding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);
  const [projUp, setProjUp] = useState<{ name: string; pct: number } | null>(null); // a case study going up

  useEffect(() => {
    void profileService.me().then((j) => {
      if (j.code !== 1 || !j.data) toast(errMsg(j));
      // a card from the documents without a name: the account's name
      else if (j.data.profile) setP({ ...j.data.profile, full_name: j.data.profile.full_name || accountName });
      else if (j.data.build.status === 'building') setBuilding(true);
      else {
        setP(blankProfile(accountName, j.data.date_of_birth));
        setIntro({ message: j.data.build.message, canBuild: j.data.can_auto_build && (j.data.build.status === null || j.data.build.can_retry) });
      }
      setLoaded(true);
    });
  }, [accountName]);

  if (!loaded) return <Loader variant="page" label="Loading your profile…" />;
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
  if (!p) return <div className="wrap muted">We could not load your profile. Please refresh the page.</div>;

  const set = (patch: Partial<Profile>) => setP({ ...p, ...patch });
  // Changing an entry makes it self-declared until the backend says otherwise (it checks against the resume)
  const update = <T extends object>(kind: Kind, i: number, patch: Partial<T>) =>
    set({ [kind]: (p[kind] as T[]).map((e, k) => (k === i ? { ...e, ...patch, verified: false, from_documents: 'proof_file_id' in patch ? (e as EntryBadge).from_documents : false } : e)) } as Partial<Profile>);
  const remove = (kind: Kind | 'projects', i: number) => {
    set({ [kind]: (p[kind] as unknown[]).filter((_, k) => k !== i) } as Partial<Profile>);
    setOpen(null);
  };
  const add = (kind: Kind | 'projects', blank: object) => {
    const list = p[kind] as unknown[];
    set({ [kind]: [...list, blank] } as Partial<Profile>);
    setOpen(`${kind}-${list.length}`);
  };
  const toggle = (key: string) => setOpen((o) => (o === key ? null : key));
  const setProject = (i: number, patch: Partial<ProfileProject>) => set({ projects: p.projects.map((x, k) => (k === i ? { ...x, ...patch } : x)) });

  // entries recruiters see as self-declared: not verified, not from documents being checked, no proof yet
  const checking = verification?.status !== 'verified';
  const needsProof = [...p.experience, ...p.education, ...p.certifications].filter((e) => !e.verified && !e.proof_file_id && !(e.from_documents && checking)).length;
  const uploadProject = (i: number | null) =>
    pickFile(async (f) => {
      setProjUp({ name: f.name, pct: 0 });
      const j = await profileService.uploadFile('project', f, (pct) => setProjUp({ name: f.name, pct }));
      setProjUp(null);
      if (j.code !== 1 || !j.data) return toast(errMsg(j));
      const fileId = j.data.file.id;
      const title = f.name.replace(/\.[^.]+$/, '').slice(0, 128);
      if (i === null) {
        set({ projects: [...p.projects, { title, description: '', link: '', file_id: fileId }] });
        setOpen(`projects-${p.projects.length}`);
      } else setProject(i, { file_id: fileId });
      toast(f.name + ' uploaded.', 'Press Save to keep it.');
    });
  // what the documents didn't give (or the job seeker hasn't written yet): asked for by hand and outlined below
  const missing = missingFields(p);
  const miss = (k: MissingKey) => (missing.includes(k) ? 'miss' : undefined);

  const addSkill = () => {
    const s = newSkill.trim();
    if (s && !p.skills.some((x) => x.toLowerCase() === s.toLowerCase())) set({ skills: [...p.skills, s] });
    setNewSkill('');
  };

  const save = async () => {
    if (!(p.full_name || '').trim()) return toast('Please add your name.');
    if ((p.strengths || '').trim().length < 2 || (p.growth_areas || '').trim().length < 2) return toast('Please write your strengths and growth areas.');
    setSaving(true);
    const j = await profileService.save({
      full_name: (p.full_name || '').trim(),
      headline: (p.headline || '').trim() || null,
      city: (p.city || '').trim() || null,
      about: (p.about || '').trim() || null,
      experience: p.experience.filter(keepExperience),
      education: p.education.filter(keepEducation),
      skills: p.skills,
      certifications: p.certifications.filter(keepCertification),
      projects: p.projects.filter((x) => (x.title || '').trim()),
      strengths: (p.strengths || '').trim(),
      growth_areas: (p.growth_areas || '').trim(),
      disability: (p.disability || '').trim() || null,
      gender: p.gender || null,
    });
    setSaving(false);
    if (j.code !== 1 || !j.data) return toast(errMsg(j));
    // the first save publishes the card and moves the account to active
    if (p.status !== 'published') await refreshStatus();
    toast(p.status === 'published' ? 'Profile saved' : 'Your card is live.', p.status === 'published' ? undefined : 'Start discovering rôles.');
    router.push(onboarding || p.status !== 'published' ? ROUTES.discover : ROUTES.account);
  };

  return (
    <div className="wrap seditor" style={{ maxWidth: 1400 }}>
      {intro && (
        <div className="note" style={{ marginBottom: 16 }}>
          <b>You have no profile card yet.</b> {intro.message ? intro.message + '.' : 'Fill it in below and press Save to publish it.'}
          {intro.canBuild && (
            <>
              {' '}
              <Link className="link" href={ROUTES.profileAuto}>
                Build it from my documents
              </Link>
            </>
          )}
        </div>
      )}
      {missing.length > 0 && (
        <div className="note" style={{ marginBottom: 16, background: 'var(--clay-tint)', color: '#7A3F27' }}>
          <b>{p.source === 'auto' && p.status !== 'published' ? 'We could not find these in your documents:' : 'Your card is missing:'}</b> {missing.map((k) => MISSING_LABELS[k]).join(', ')}.
          Please add them below (outlined). Recruiters match on them.
        </div>
      )}
      {needsProof > 0 && (
        <div className="note" style={{ background: 'rgba(168,69,63,.14)', color: 'var(--red-soft)' }}>
          <b>
            {needsProof} {needsProof === 1 ? 'entry needs' : 'entries need'} proof.
          </b>{' '}
          {verification?.status === 'pending'
            ? `Entries from your documents get the Verified badge once we finish checking them (by ${verificationDue(verification.due_at)}). Others show as self-declared until you add proof.`
            : 'Recruiters see them marked self-declared until you add proof.'}
        </div>
      )}
      <div className="cols c-eq mt24" style={{ alignItems: 'start' }}>
        <div>
          <Label first>{missing.includes('experience') ? 'Work experience · not found, please add' : 'Work experience'}</Label>
          {p.experience.map((e, i) => (
            <EntryRow key={i} title={e.title || ''} line={[e.company, fmtRange(e)].filter(Boolean).join(' · ')} entry={e} checking={checking} onProof={(id) => update<ProfileExperience>('experience', i, { proof_file_id: id })} editing={open === `experience-${i}`} onEdit={() => toggle(`experience-${i}`)}>
              <div className="g2">
                <Field label="Job title" value={e.title || ''} onChange={(ev) => update<ProfileExperience>('experience', i, { title: ev.target.value })} maxLength={128} />
                <Field label="Company" value={e.company || ''} onChange={(ev) => update<ProfileExperience>('experience', i, { company: ev.target.value })} maxLength={128} />
                <Field label="From" type="month" value={monthValue(e.start)} onChange={(ev) => update<ProfileExperience>('experience', i, { start: ev.target.value || null })} />
                <Field label="To" type="month" disabled={e.is_current} value={e.is_current ? '' : monthValue(e.end)} onChange={(ev) => update<ProfileExperience>('experience', i, { end: ev.target.value || null })} />
              </div>
              <label className="cm-chk">
                <input type="checkbox" checked={e.is_current} onChange={(ev) => update<ProfileExperience>('experience', i, { is_current: ev.target.checked, end: ev.target.checked ? null : e.end })} />I currently work here
              </label>
              <button className="link mt8" onClick={() => remove('experience', i)}>
                Remove this job
              </button>
            </EntryRow>
          ))}
          <AddButton label="Add a new job" onClick={() => add('experience', { title: '', company: '', start: null, end: null, is_current: false })} />

          <Label>{missing.includes('education') ? 'Education · not found, please add' : 'Education'}</Label>
          {p.education.map((e, i) => (
            <EntryRow key={i} title={e.institution || e.degree || ''} line={e.institution ? eduLine(e) : eduLine({ ...e, degree: null })} entry={e} checking={checking} onProof={(id) => update<ProfileEducation>('education', i, { proof_file_id: id })} editing={open === `education-${i}`} onEdit={() => toggle(`education-${i}`)}>
              <div className="g2">
                <Field label="College or school" value={e.institution || ''} onChange={(ev) => update<ProfileEducation>('education', i, { institution: ev.target.value })} maxLength={128} />
                <Field label="Qualification" value={e.degree || ''} onChange={(ev) => update<ProfileEducation>('education', i, { degree: ev.target.value })} placeholder="B.Des" maxLength={128} />
                <Field label="Subject" value={e.field || ''} onChange={(ev) => update<ProfileEducation>('education', i, { field: ev.target.value })} maxLength={128} />
                <Field label="From (year)" type="number" min={1950} max={2100} value={e.start_year ?? ''} onChange={(ev) => update<ProfileEducation>('education', i, { start_year: num(ev.target.value) })} />
                <Field label="To (year)" type="number" min={1950} max={2100} value={e.year ?? ''} onChange={(ev) => update<ProfileEducation>('education', i, { year: num(ev.target.value) })} />
              </div>
              <button className="link" onClick={() => remove('education', i)}>
                Remove this entry
              </button>
            </EntryRow>
          ))}
          <AddButton label="Add a school or college" onClick={() => add('education', { degree: '', field: '', institution: '', start_year: null, year: null })} />

          <Label>Licenses and certifications</Label>
          {p.certifications.map((c, i) => (
            <EntryRow key={i} title={c.name || ''} line={certLine(c)} entry={c} checking={checking} onProof={(id) => update<ProfileCertification>('certifications', i, { proof_file_id: id })} editing={open === `certifications-${i}`} onEdit={() => toggle(`certifications-${i}`)}>
              <div className="g2">
                <Field label="Certification" value={c.name || ''} onChange={(ev) => update<ProfileCertification>('certifications', i, { name: ev.target.value })} maxLength={128} />
                <Field label="Issued by" value={c.issuer || ''} onChange={(ev) => update<ProfileCertification>('certifications', i, { issuer: ev.target.value })} maxLength={128} />
                <Field label="Year" type="number" min={1950} max={2100} value={c.year ?? ''} onChange={(ev) => update<ProfileCertification>('certifications', i, { year: num(ev.target.value) })} />
              </div>
              <button className="link" onClick={() => remove('certifications', i)}>
                Remove this certification
              </button>
            </EntryRow>
          ))}
          <AddButton label="Add a license or certification" onClick={() => add('certifications', { name: '', issuer: '', year: null })} />

          <Label>Case studies</Label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 16 }}>
            {p.projects.map((x, i) => (
              <div key={i} style={{ background: 'var(--sand)', color: 'var(--ink)', borderRadius: 16, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div style={{ position: 'relative', height: 92, background: 'linear-gradient(135deg,#B46D39,#7b7a5c)', display: 'grid', placeItems: 'center', padding: '0 12px', textAlign: 'center' }}>
                  {x.file_id && (
                    <span className="badge ok" style={{ position: 'absolute', top: 10, right: 10, height: 24, fontSize: 12 }}>
                      Uploaded
                    </span>
                  )}
                  <i style={{ color: 'rgba(247,241,232,.8)', fontSize: 13 }}>{x.title || 'New project'}</i>
                </div>
                <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                  {open === `projects-${i}` ? (
                    <>
                      <Field label="Title" value={x.title || ''} onChange={(ev) => setProject(i, { title: ev.target.value })} maxLength={128} />
                      <Field label="What it was" value={x.description || ''} onChange={(ev) => setProject(i, { description: ev.target.value })} maxLength={256} />
                      <Field label="Link" value={x.link || ''} onChange={(ev) => setProject(i, { link: ev.target.value })} placeholder="https://" maxLength={512} />
                      <button className="btn line sm" style={{ color: 'var(--text)', borderColor: 'var(--line)', alignSelf: 'flex-start' }} disabled={!!projUp} onClick={() => uploadProject(i)}>
                        <Icon name="file" size={14} />
                        {x.file_id ? 'Replace the file' : 'Upload a file'}
                      </button>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <button className="link" onClick={() => setOpen(null)}>
                          Done
                        </button>
                        <button className="link" onClick={() => remove('projects', i)}>
                          Remove
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ fontWeight: 700, fontSize: 15.5 }}>{x.title}</div>
                      {x.description && <div style={{ fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.5 }}>{x.description}</div>}
                      <div className="row" style={{ marginTop: 'auto', paddingTop: 8, justifyContent: 'space-between' }}>
                        {x.file_id ? (
                          <button className="link" style={{ fontSize: 14 }} onClick={() => void profileService.openFile(x.file_id!)}>
                            View case study →
                          </button>
                        ) : x.link ? (
                          <a className="link" href={x.link} target="_blank" rel="noopener noreferrer nofollow" style={{ fontSize: 14 }}>
                            View case study →
                          </a>
                        ) : (
                          <span />
                        )}
                        <button className="link" style={{ fontSize: 13 }} onClick={() => setOpen(`projects-${i}`)}>
                          Edit
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="uptile mt12">
            <div className="t">Upload a project, case study or research paper</div>
            <div className="s">PDF, up to {MAX_FILE_MB} MB, or paste a link.</div>
            {projUp && (
              <div className="mt12" style={{ textAlign: 'left' }} aria-live="polite">
                <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{projUp.name}</div>
                <UploadProgress percent={projUp.pct} />
              </div>
            )}
            <div className="row mt12" style={{ gap: 10, justifyContent: 'center' }}>
              <button className="btn clay sm" disabled={!!projUp} onClick={() => uploadProject(null)}>
                <Icon name="file" size={15} />
                Upload a file
              </button>
              <button className="btn line sm" onClick={() => add('projects', { title: '', description: '', link: '' })}>
                Paste a link
              </button>
            </div>
          </div>
        </div>

        <div>
          <div className="panel">
            <div className="lbl">Basics</div>
            <Field className="mt12" label="Name" value={p.full_name || ''} onChange={(e) => set({ full_name: e.target.value })} autoComplete="name" maxLength={128} />
            <Field className={miss('headline')} label="Headline" value={p.headline || ''} onChange={(e) => set({ headline: e.target.value })} placeholder="Product Designer" maxLength={128} />
            <Field className={miss('city')} label="City" value={p.city || ''} onChange={(e) => set({ city: e.target.value })} placeholder="Mumbai" maxLength={64} />
            {account && (
              <div className="g2">
                <Field label="Email" value={account.email} disabled hint="From your account" />
                <Field label="Phone" value={`${account.country_code} ${account.mobile_number}`} disabled hint="From your account" />
              </div>
            )}
            <Field
              label="Date of birth"
              value={p.date_of_birth ? fmtBirthDate(p.date_of_birth) : ''}
              placeholder="Not received from DigiLocker"
              disabled
            />
            <div className="fld">
              <label htmlFor="pe-gender">Gender</label>
              <select id="pe-gender" value={p.gender || ''} onChange={(e) => set({ gender: (e.target.value || null) as Profile['gender'] })}>
                <option value="">Not given</option>
                {GENDERS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <Field label="Disability (optional)" value={p.disability || ''} onChange={(e) => set({ disability: e.target.value })} placeholder="Leave blank if you prefer not to share" maxLength={256} />
            <p className="muted" style={{ fontSize: 12.5, margin: '-6px 0 16px' }}>
              Date of birth comes from DigiLocker. Gender is optional (you can pick Prefer not to say). Recruiters see these only after a match. None of them is used in your fit score.
            </p>
            <TextAreaField className={miss('about')} label="About you" value={p.about || ''} onChange={(e) => set({ about: e.target.value })} maxLength={1024} />
            <Field label="Strengths" value={p.strengths || ''} onChange={(e) => set({ strengths: e.target.value })} placeholder="For example: ships fast, writes clearly" maxLength={256} />
            <Field label="Growth areas" value={p.growth_areas || ''} onChange={(e) => set({ growth_areas: e.target.value })} placeholder="For example: new to managing teams" maxLength={256} />
            <div className={missing.includes('skills') ? 'lbl miss-l' : 'lbl'}>Skills{missing.includes('skills') ? ' · add at least one' : ''}</div>
            <div className="tags mt8">
              {p.skills.map((s) => (
                <button key={s} className="chip on" title="Remove" onClick={() => set({ skills: p.skills.filter((x) => x !== s) })}>
                  {s} ×
                </button>
              ))}
              <input
                className="chip"
                style={{ minWidth: 120 }}
                placeholder="+ Add a skill"
                aria-label="Add a skill"
                value={newSkill}
                maxLength={64}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSkill()}
                onBlur={addSkill}
              />
            </div>
            <button className="btn clay mt20" onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save and close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
