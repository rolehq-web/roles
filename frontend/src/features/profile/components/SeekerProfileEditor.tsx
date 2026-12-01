'use client';
/* Edit profile (job seeker): the card from GET /profile/me, saved with PUT /profile.
   Entries from the documents show "Verified" once the documents passed the check after Submit; anything added
   or changed by hand is self-declared ("Add proof") — the backend decides, the app only shows it. */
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
import { verificationDue } from '@/features/onboarding/components/VerificationBanner';
import { certLine, eduLine, fmtRange, keepCertification, keepEducation, keepExperience } from '../lib/profile-format';
import type { Profile, ProfileCertification, ProfileEducation, ProfileExperience, ProfileProject } from '@/types/api';

type Kind = 'experience' | 'education' | 'certifications';
const GENDER: Record<string, string> = { female: 'Female', male: 'Male', non_binary: 'Non-binary', not_said: 'Prefer not to say' };

const Label = ({ children, first }: { children: string; first?: boolean }) => (
  <div className="lbl" style={{ color: 'var(--on-ink-3)', margin: first ? '0 0 10px' : '24px 0 10px' }}>
    {children}
  </div>
);

/** One entry: title, line, the Verified badge or "Add proof", and an inline editor. */
function EntryRow({ title, line, verified, onEdit, editing, children }: { title: string; line: string; verified?: boolean; onEdit: () => void; editing: boolean; children: ReactNode }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div className="vrow" style={{ marginBottom: 0, cursor: 'pointer' }} onClick={onEdit}>
        <div style={{ minWidth: 0 }}>
          <div className="t">{title || 'Untitled'}</div>
          {line && <div className="s">{line}</div>}
        </div>
        {verified ? (
          <span className="badge ok">
            <Icon name="check" size={13} />
            Verified
          </span>
        ) : (
          <button
            className="mini"
            onClick={(e) => {
              e.stopPropagation();
              toast('Adding proof is coming soon.', 'Until then this entry shows as self-declared.');
            }}
          >
            Add proof
          </button>
        )}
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
const monthValue = (m: string | null) => (m ? (m.length === 4 ? m + '-01' : m) : '');

export function SeekerProfileEditor() {
  const router = useRouter();
  const verification = useSession((s) => s.status?.verification);
  const [loaded, setLoaded] = useState(false);
  const [p, setP] = useState<Profile | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void profileService.me().then((j) => {
      if (j.code === 1 && j.data?.profile) setP(j.data.profile);
      else if (j.code !== 1) toast(errMsg(j));
      setLoaded(true);
    });
  }, []);

  if (!loaded) return <div className="wrap muted">Loading your profile…</div>;
  if (!p)
    return (
      <div className="wrap" style={{ maxWidth: 640 }}>
        <div className="panel">
          <div className="h-m">You have no profile card yet</div>
          <p className="sub mt8">Build it from your documents or write it yourself.</p>
          <Link className="btn clay mt16" href={ROUTES.profileChoice}>
            Build my profile
          </Link>
        </div>
      </div>
    );

  const set = (patch: Partial<Profile>) => setP({ ...p, ...patch });
  // Changing an entry makes it self-declared until the backend says otherwise (it checks against the resume)
  const update = <T extends object>(kind: Kind, i: number, patch: Partial<T>) =>
    set({ [kind]: (p[kind] as T[]).map((e, k) => (k === i ? { ...e, ...patch, verified: false } : e)) } as Partial<Profile>);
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

  const needsProof = [...p.experience, ...p.education, ...p.certifications].filter((e) => !e.verified).length;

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
    });
    setSaving(false);
    if (j.code !== 1 || !j.data) return toast(errMsg(j));
    toast('Profile saved');
    router.push(ROUTES.account);
  };

  return (
    <div className="wrap" style={{ maxWidth: 1000 }}>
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
          <Label first>Work experience</Label>
          {p.experience.map((e, i) => (
            <EntryRow key={i} title={e.title || ''} line={[e.company, fmtRange(e)].filter(Boolean).join(' · ')} verified={e.verified} editing={open === `experience-${i}`} onEdit={() => toggle(`experience-${i}`)}>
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

          <Label>Education</Label>
          {p.education.map((e, i) => (
            <EntryRow key={i} title={e.institution || e.degree || ''} line={e.institution ? eduLine(e) : eduLine({ ...e, degree: null })} verified={e.verified} editing={open === `education-${i}`} onEdit={() => toggle(`education-${i}`)}>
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
            <EntryRow key={i} title={c.name || ''} line={certLine(c)} verified={c.verified} editing={open === `certifications-${i}`} onEdit={() => toggle(`certifications-${i}`)}>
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
                <div style={{ height: 92, background: 'linear-gradient(135deg,#B46D39,#7b7a5c)', display: 'grid', placeItems: 'center', padding: '0 12px', textAlign: 'center' }}>
                  <i style={{ color: 'rgba(247,241,232,.8)', fontSize: 13 }}>{x.title || 'New project'}</i>
                </div>
                <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                  {open === `projects-${i}` ? (
                    <>
                      <Field label="Title" value={x.title || ''} onChange={(ev) => setProject(i, { title: ev.target.value })} maxLength={128} />
                      <Field label="What it was" value={x.description || ''} onChange={(ev) => setProject(i, { description: ev.target.value })} maxLength={256} />
                      <Field label="Link" value={x.link || ''} onChange={(ev) => setProject(i, { link: ev.target.value })} placeholder="https://" maxLength={512} />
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
                        {x.link ? (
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
          <AddButton label="Add a project or case study" onClick={() => add('projects', { title: '', description: '', link: '' })} />
          <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>
            Paste a link to the work (Behance, Dribbble, Drive, a PDF online). Uploading files here is coming soon.
          </p>
        </div>

        <div>
          <div className="panel">
            <div className="lbl">Basics</div>
            <Field className="mt12" label="Name" value={p.full_name || ''} onChange={(e) => set({ full_name: e.target.value })} autoComplete="name" maxLength={128} />
            <Field label="Headline" value={p.headline || ''} onChange={(e) => set({ headline: e.target.value })} placeholder="Product Designer" maxLength={128} />
            <Field label="City" value={p.city || ''} onChange={(e) => set({ city: e.target.value })} placeholder="Mumbai" maxLength={64} />
            <Field
              label="Date of birth"
              value={p.date_of_birth ? new Date(p.date_of_birth).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
              placeholder="From DigiLocker (not connected yet)"
              disabled
            />
            <Field label="Gender" value={p.gender ? GENDER[p.gender] : ''} placeholder="From DigiLocker (not connected yet)" disabled />
            <Field label="Disability (optional)" value={p.disability || ''} onChange={(e) => set({ disability: e.target.value })} placeholder="Leave blank if you prefer not to share" maxLength={256} />
            <p className="muted" style={{ fontSize: 12.5, margin: '-6px 0 16px' }}>
              Date of birth and gender come from DigiLocker. Recruiters can see all three. None of them is used in your fit score.
            </p>
            <TextAreaField label="About you" value={p.about || ''} onChange={(e) => set({ about: e.target.value })} maxLength={1024} />
            <Field label="Strengths" value={p.strengths || ''} onChange={(e) => set({ strengths: e.target.value })} placeholder="For example: ships fast, writes clearly" maxLength={256} />
            <Field label="Growth areas" value={p.growth_areas || ''} onChange={(e) => set({ growth_areas: e.target.value })} placeholder="For example: new to managing teams" maxLength={256} />
            <div className="lbl">Skills</div>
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
