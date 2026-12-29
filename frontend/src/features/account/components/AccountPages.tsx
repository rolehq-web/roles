'use client';
import { Loader } from '@/components/ui/Loader';
/* Smaller account screens: verification, resumes, hide and block, manage account, warnings. */
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { Field } from '@/components/ui/Field';
import { useRole, useSession } from '@/store/session-store';
import { openModal, toast } from '@/store/ui-store';
import { useApp } from '@/store/app-store';
import { errMsg } from '@/services/api-client';
import { onboardingService } from '@/services/onboarding.service';
import { resumeService } from '@/services/resume.service';
import { verificationDue } from '@/features/onboarding/components/VerificationBanner';
import type { Resume, ResumeList, Verification, VerificationStep } from '@/types/api';
import { accountService } from '@/services/account.service';
import { LoadingQuote } from '@/components/ui/LoadingQuote';
import { UploadProgress } from '@/components/ui/UploadProgress';

const Verified = () => (
  <span className="badge ok">
    <Icon name="check" size={13} />
    Verified
  </span>
);

function VRow({ t, s, right }: { t: string; s: string; right?: React.ReactNode }) {
  return (
    <div className="vrow">
      <div>
        <div className="t">{t}</div>
        <div className="s">{s}</div>
      </div>
      {right}
    </div>
  );
}

const STEP_TEXT: Record<string, [string, string]> = {
  institution: ['Institution verification', 'ID card, bonafide letter, or graduation certificate'],
  identity: ['Identity match', 'With your Aadhaar, through DigiLocker'],
  employment: ['Employment check', '3 payslips or receipts, or an employment letter (with stamp)'],
  resume_docs: ['Resume + docs', 'Resume checked against proof and certificates'],
  client_attestation: ['Client attestation', 'A past client confirms your work'],
  case_studies: ['Case studies', 'Samples of your work'],
  resume: ['Resume', 'Your latest resume'],
  company_registration: ['Registration proof', '1 doc for OPC, 2 for Pvt Ltd/LLP'],
  domain: ['Company domain', 'Your company website is live'],
  work_email: ['Work email', 'Confirmed with a code sent to your work email'],
};

/** The badge of one step: what the user did, and the result of the check after Submit. */
function StepBadge({ step, overall }: { step: VerificationStep; overall: Verification['status'] }) {
  if (step.status === 'rejected' || overall === 'failed') return <span className="badge red">Not verified</span>;
  if (step.status === 'verified' || (overall === 'verified' && step.done)) return <Verified />;
  if (!step.done) return <span className="badge ink" style={{ background: 'rgba(0,0,0,.06)', color: 'var(--text-2)' }}>Not done</span>;
  return <span className="badge clay">{overall === 'pending' ? 'Checking' : 'Submitted'}</span>;
}

/** Verification: each step of the user's flow and its result, from GET /onboarding/status. */
export function VerificationSummary() {
  const status = useSession((st) => st.status);
  const setStatus = useSession((st) => st.setStatus);

  useEffect(() => {
    void onboardingService.status().then((j) => {
      if (j.code === 1 && j.data) setStatus(j.data);
    });
  }, [setStatus]);

  if (!status) return <Loader variant="page" label="Loading your verification…" />;
  const overall = status.verification?.status ?? null;
  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      {overall === 'pending' && (
        <div className="note" style={{ marginBottom: 16 }}>
          We are checking your documents{status.verification.due_at ? ` (by ${verificationDue(status.verification.due_at)})` : ''}. You can use rôle. as normal until then.
        </div>
      )}
      {overall === 'verified' && (
        <div className="note" style={{ marginBottom: 16 }}>
          Your documents are verified. Entries on your card that come from them show the Verified badge.
        </div>
      )}
      {status.steps.map((step) => {
        const [t, s] = STEP_TEXT[step.key] || [step.key.replace(/_/g, ' '), ''];
        const files = step.files.map((f) => f.name).join(', ');
        return <VRow key={step.key} t={t} s={files ? `${s} · ${files}` : s} right={<StepBadge step={step} overall={overall} />} />;
      })}
      <div className="note mt8">
        Documents are deleted within 2 to 5 days of checking. Only the result stays. Your verification never expires. If a check is unclear, a person on our team reviews it, and you can appeal in the Help center.
      </div>
    </div>
  );
}

const fmtSize = (bytes: number) => (bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB');
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Opens a saved resume from Cloudinary (a link that works for a few minutes). A file still on our server
 *  (Cloudinary not set up yet) is read from the backend: a PDF in a new tab, a Word file as a download. */
async function openResume(r: Resume) {
  // Opened before the request, so the browser doesn't treat it as an unasked pop-up
  const tab = window.open('', '_blank');
  const link = await resumeService.link(r.id);
  if (link.code === 1 && link.data?.url) {
    if (tab) tab.location.href = link.data.url;
    else window.location.href = link.data.url;
    return;
  }
  if (r.file_type !== 'pdf') tab?.close();
  const blob = await resumeService.file(r.id);
  if (!blob) {
    tab?.close();
    toast('We could not open this resume. Please try again.');
    return;
  }
  const url = URL.createObjectURL(blob);
  if (r.file_type === 'pdf' && tab && !tab.closed) tab.location.href = url;
  else {
    const a = document.createElement('a');
    a.href = url;
    a.download = r.file_name;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Upload a new resume: the file, a name to tell it apart, optional tags. It becomes the default. */
function UploadResume({ limits, onDone }: { limits: ResumeList['limits']; onDone: (d: ResumeList) => void }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [tags, setTags] = useState('');
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState<number | null>(null); // upload progress 0–100
  const input = useRef<HTMLInputElement>(null);
  const accept = limits.types.map((t) => '.' + t).join(',');
  const typesText = limits.types.map((t) => t.toUpperCase()).join(', ');

  const pick = (f: File | null) => {
    if (!f) return;
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    if (!limits.types.includes(ext)) return toast(`Please choose a ${typesText} file.`);
    if (f.size > limits.max_mb * 1024 * 1024) return toast(`The file is larger than ${limits.max_mb} MB.`);
    setFile(f);
    if (!name.trim()) setName(f.name.replace(/\.[^.]+$/, '').slice(0, 64));
  };

  const reset = () => {
    setOpen(false);
    setFile(null);
    setName('');
    setTags('');
  };

  const upload = async () => {
    if (!file) return toast('Please choose a file.');
    setBusy(true);
    setPct(0);
    const j = await resumeService.upload(file, name.trim(), tags.trim(), setPct);
    setBusy(false);
    setPct(null);
    if (j.code !== 1 || !j.data) return toast(errMsg(j));
    toast(j.message || 'Resume uploaded');
    onDone(j.data);
    reset();
  };

  if (!open)
    return (
      <button
        className="vrow"
        style={{ width: '100%', border: '2px dashed var(--clay-light)', background: 'transparent', color: 'var(--sand)', justifyContent: 'center', textAlign: 'center' }}
        onClick={() => setOpen(true)}
      >
        <div>
          <div className="t">Upload a new resume</div>
          <div className="s" style={{ color: 'var(--on-ink-2)' }}>
            {typesText}, up to {limits.max_mb} MB. Give it a name so it is easy to tell apart. It becomes your default.
          </div>
        </div>
      </button>
    );

  return (
    <div className="panel">
      <div className="lbl">Upload a new resume</div>
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => pick(e.target.files?.[0] || null)} />
      <div className="row mt12" style={{ gap: 12, flexWrap: 'wrap' }}>
        <button className="btn line sm" onClick={() => input.current?.click()}>
          <Icon name="file" size={15} />
          {file ? 'Choose another file' : 'Choose a file'}
        </button>
        <span className="muted" style={{ fontSize: 13.5 }}>
          {file ? `${file.name} · ${fmtSize(file.size)}` : `${typesText}, up to ${limits.max_mb} MB`}
        </span>
      </div>
      <Field className="mt16" label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Product Design: Senior" maxLength={64} />
      <Field label="Tags (optional)" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Product Design, Figma" maxLength={170} hint="Separate tags with commas. Up to 5." />
      <div className="row" style={{ gap: 12 }}>
        <button className="btn clay sm" onClick={() => void upload()} disabled={busy || !file}>
          {busy ? 'Uploading…' : 'Upload'}
        </button>
        <button className="link" onClick={reset} disabled={busy}>
          Cancel
        </button>
      </div>
      {busy && (
        <div className="mt16">
          {pct != null && <UploadProgress percent={pct} />}
          <LoadingQuote />
        </div>
      )}
    </div>
  );
}

/** Account → Resumes: the job seeker's saved resumes (GET /resumes). The resume from verification shows here too. */
export function Resumes() {
  const [data, setData] = useState<ResumeList | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<number | null>(null);

  useEffect(() => {
    void resumeService.list().then((j) => {
      if (j.code === 1 && j.data) setData(j.data);
      else toast(errMsg(j));
    });
  }, []);

  const act = async (id: number, call: (id: number) => ReturnType<typeof resumeService.remove>) => {
    setBusy(id);
    const j = await call(id);
    setBusy(null);
    setConfirm(null);
    if (j.code !== 1 || !j.data) return toast(errMsg(j));
    setData(j.data);
    toast(j.message);
  };

  if (!data) return <Loader variant="page" label="Loading your resumes…" />;
  const full = data.resumes.length >= data.limits.max;
  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      <p className="sub" style={{ marginBottom: 20 }}>
        Keep one resume per kind of rôle. When you reply to a recruiter you choose which one they see.
      </p>
      {data.resumes.length === 0 && <div className="note" style={{ marginBottom: 12 }}>You have no saved resumes yet. Upload one below.</div>}
      {data.resumes.map((r) => (
        <div className="vrow" key={r.id} style={{ alignItems: 'flex-start' }}>
          <div className="row" style={{ alignItems: 'flex-start', minWidth: 0 }}>
            <span style={{ color: 'var(--clay)' }}>
              <Icon name="file" size={24} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div className="t" style={{ overflowWrap: 'anywhere' }}>{r.name}</div>
              <div className="s">
                {r.file_type.toUpperCase()} · {fmtSize(r.size_bytes)} · {r.from_verification ? 'From your verification' : 'Uploaded ' + fmtDate(r.uploaded_at)}
              </div>
              {r.tags.length > 0 && (
                <div className="tags mt8">
                  {r.tags.map((t) => (
                    <span key={t} className="tag" style={{ fontSize: 12, padding: '3px 11px' }}>
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <div className="row mt8" style={{ gap: 16 }}>
                <button className="link" style={{ color: 'var(--clay)', fontSize: 13.5 }} onClick={() => void openResume(r)}>
                  Open
                </button>
                {confirm === r.id ? (
                  <>
                    <button className="link" style={{ color: 'var(--red)', fontSize: 13.5 }} disabled={busy === r.id} onClick={() => void act(r.id, resumeService.remove)}>
                      {busy === r.id ? 'Deleting…' : 'Yes, delete it'}
                    </button>
                    <button className="link" style={{ color: 'var(--text-2)', fontSize: 13.5 }} onClick={() => setConfirm(null)}>
                      Keep it
                    </button>
                  </>
                ) : (
                  <button className="link" style={{ color: 'var(--text-2)', fontSize: 13.5 }} onClick={() => setConfirm(r.id)}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
          {r.is_default ? (
            <span className="badge ok">Default</span>
          ) : (
            <button className="mini" disabled={busy === r.id} onClick={() => void act(r.id, resumeService.makeDefault)}>
              Make default
            </button>
          )}
        </div>
      ))}
      {full ? (
        <div className="note">You can keep up to {data.limits.max} resumes. Delete one to upload another.</div>
      ) : (
        <UploadResume limits={data.limits} onDone={setData} />
      )}
    </div>
  );
}

export function HideAndBlock() {
  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      <div className="panel">
        <div className="fld" style={{ margin: 0 }}>
          <label htmlFor="hideq">Search a person or company</label>
          <input id="hideq" placeholder="Search to hide" />
        </div>
      </div>
      <div className="vrow mt16">
        <div>
          <div className="t">Supari Studios</div>
          <div className="s">Content studio</div>
        </div>
        <span className="badge red">Hidden</span>
      </div>
    </div>
  );
}

export function ManageAccount() {
  const user = useSession((st) => st.user);
  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      <VRow
        t="Email"
        s={(user?.email || '') + (user && !user.email_verified ? ' · not confirmed yet' : '') + ' · used to log in and to reset your password'}
        right={
          <button className="btn line sm" onClick={() => openModal('changeemail')}>
            Change
          </button>
        }
      />
      <div className="mt12" />
      <VRow
        t="Phone"
        s={user ? `${user.country_code} ${user.mobile_number}` : ''}
        right={
          <button className="btn line sm" onClick={() => openModal('changephone')}>
            Change
          </button>
        }
      />
      <div className="mt12" />
      <VRow
        t="Delete account"
        s="Permanent. Your profile, documents and applications are removed, and your jobs are closed."
        right={
          <button className="btn sm" style={{ background: 'var(--red)', color: '#fff' }} onClick={() => openModal('delete')}>
            Delete
          </button>
        }
      />
      <div className="note mt12">Deleting your account does not end a suspension. Nobody can open a second account while one is suspended.</div>
    </div>
  );
}

type Notice = [string, string, Array<[string, string]>];

const SEEKER: Notice[] = [
  ['Warning 1 of 3', 'You have been inactive for 30 days', [['What triggered it', 'No swipe, reply, profile edit or application in 30 days.'], ['What we did', 'Ghost mode is now on. You are hidden from every deck. You can still log in and chat with your matches.'], ['What comes next', 'Switch Ghost mode off any time. If you then stay inactive for another 30 days, you get the next warning.']]],
  ['Warning 2 of 3', 'Another 30 days of no activity', [['What triggered it', 'You switched Ghost mode off and then did nothing for 30 more days.'], ['What we did', 'Ghost mode is on again.'], ['What comes next', 'A third warning suspends your account for 2 months.']]],
  ['Suspended for 2 months', 'Your account is suspended', [['What triggered it', 'A third warning after repeated inactivity.'], ['What this means', 'Your account is hidden and you cannot use the app. It is not erased. When the suspension ends, log in to the same account. Everything verified stays verified. You verify only what is new. Your Credits restart from zero.'], ['How long we keep it', 'We keep a suspended account for 2 years after the suspension ends, then erase it.']]],
];
const RECRUITER: Notice[] = [
  ['Alert, not a warning', 'Your Credits have halved', [['What triggered it', 'Your Credits dropped from 12 to 6, mostly from slow or missing replies.'], ['What we did', 'Sent this note to your rôle. chat: "Your Credits have halved. Not hiring right now? Switch on Ghost mode to protect the rest."'], ['What comes next', 'Reply to waiting candidates to earn Credits back, or switch on Ghost mode. This alert is not a strike.']]],
  ['Warning 1 of 3', 'Your Credits reached zero', [['What triggered it', 'Your Credits fell to 0.'], ['What we did', 'Ghost mode switched on by itself. You are hidden from Discovery, and candidates in your chats are told you are not hiring at the moment.'], ['What comes next', 'Switch Ghost mode off and keep replying. Ghost mode stops new penalties while it is on. If your Credits reach zero again, you get Warning 2.']]],
  ['Warning 2 of 3', 'Your Credits reached zero again', [['What triggered it', 'Your Credits fell to 0 for the second time.'], ['What we did', 'Ghost mode switched on again.'], ['What comes next', 'A third time at zero suspends your account for 3 months.']]],
  ['Suspended for 3 months', 'Your account is suspended', [['What triggered it', 'Your Credits reached zero for the third time.'], ['What this means', 'Your account is hidden and you cannot use the app, except the Help center. It is not erased. When the suspension ends, log in to the same account. Everything verified stays verified. Your Credits restart from zero and your badge restarts at Newcomer.'], ['How long we keep it', 'We keep a suspended account for 2 years after the suspension ends, then erase it.']]],
];

export function Warnings() {
  const router = useRouter();
  const cand = useRole() === 'candidate';
  const T = cand ? SEEKER : RECRUITER;
  const labels = cand ? ['Warning 1', 'Warning 2', 'Suspension'] : ['Alert', 'Warning 1', 'Warning 2', 'Suspension'];
  // level from the server: 0 none, then the notices in order (job seekers 1–3, recruiters 1–4)
  const [level, setLevel] = useState<number | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => {
    void accountService.standing().then((j) => setLevel(j.code === 1 && j.data ? j.data.warning.level : 0));
  }, []);
  if (level == null) return <Loader variant="page" label="Loading your account standing…" />;
  const n = Math.min(pick ?? (level || 1), T.length);
  const [eb, title, rows] = T[n - 1];
  return (
    <div className="wrap" style={{ maxWidth: 820 }}>
      <div className={level ? 'warn' : 'note'} style={{ marginBottom: 16 }}>
        {level ? <b>Your account: {labels[Math.min(level, labels.length) - 1]}.</b> : <b>Your account has no warnings.</b>}{' '}
        {level ? 'The notice is below.' : 'Below is how each notice would read.'}
      </div>
      <div className="seg">
        {labels.map((l, i) => (
          <button key={l} className={n === i + 1 ? 'on' : ''} onClick={() => setPick(i + 1)}>
            {l}
          </button>
        ))}
      </div>
      <p className="muted mt12" style={{ fontSize: 13 }}>
        This is how each notice reads.
      </p>
      <div className="panel mt16">
        <div className="eyebrow">{eb}</div>
        <h1 className="h-m mt8">{title}</h1>
        {rows.map(([l, t]) => (
          <div className="mt16" key={l}>
            <div className="lbl">{l}</div>
            <p className="mt4" style={{ color: 'var(--sand)' }}>
              {t}
            </p>
          </div>
        ))}
        {!(!cand && n === 1) && (
          <>
            <div className="row mt24">
              <button className="btn clay" onClick={() => router.push(ROUTES.help)}>
                Appeal in the Help center
              </button>
            </div>
            <p className="muted mt12" style={{ fontSize: 13 }}>
              We answer appeals within 2 to 5 business days.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
