'use client';
import { useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Field, SelectField } from '@/components/ui/Field';
import { closeModal, toast } from '@/store/ui-store';
import { useSession } from '@/store/session-store';
import { onboardingService } from '@/services/onboarding.service';
import { errMsg } from '@/services/api-client';
import type { ApiResponse, OnboardingStatus } from '@/types/api';
import { sleep } from '@/lib/utils';
import { DOC_STEP, IDENTITY_KEYS, type StepKey } from '../lib/flow';
import { emailError, fileError, FREE_MAIL, nameError } from '../lib/validators';
import { DemoCode } from '@/features/auth/components/DemoCode';
import { checkDocuments, rememberDocuments } from '../lib/document-check';
import { LoadingQuote } from '@/components/ui/LoadingQuote';
import { UploadOverlay } from '@/components/ui/UploadOverlay';
import { tipsFor } from '../lib/step-tips';
import { pendingIdentity, rememberIdentity } from '../lib/identity-session';
import { ROUTES } from '@/constants/routes';
import { StepTips } from './StepTips';

const IMG_PDF = ['pdf', 'jpg', 'jpeg', 'png'];
const DOCS = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'];
const ACCEPT_IMG_PDF = '.pdf,.jpg,.jpeg,.png';

/** Upload rules per document step: [types, max MB, max files, accept, hint]. */
const UPLOAD: Partial<Record<StepKey, [string[], number, number, string, string]>> = {
  inst: [IMG_PDF, 10, 1, ACCEPT_IMG_PDF, 'PDF, JPG or PNG, up to 10 MB.'],
  fl2: [IMG_PDF, 10, 1, ACCEPT_IMG_PDF, 'PDF, JPG or PNG, up to 10 MB.'],
  w1: [IMG_PDF, 10, 6, ACCEPT_IMG_PDF, 'PDF, JPG or PNG, up to 10 MB each.'],
  w3: [DOCS, 5, 6, '.pdf,.doc,.docx,.jpg,.jpeg,.png', 'PDF, DOC, DOCX, JPG or PNG, up to 5 MB each.'],
  i3: [['pdf', 'doc', 'docx'], 5, 1, '.pdf,.doc,.docx', 'PDF, DOC or DOCX, up to 5 MB.'],
  f2: [IMG_PDF, 10, 6, ACCEPT_IMG_PDF, 'PDF, JPG or PNG, up to 10 MB each.'],
};

const DONE_MSG: Partial<Record<StepKey, string>> = {
  inst: 'Institution proof received',
  co1: 'Registration proof received',
  fl2: 'Company registration received',
  w1: 'Documents received',
  w3: 'Documents received',
  i3: 'Resume received',
  f2: 'Past work attached',
};

const DOC_TYPE: Record<string, string> = { 'ID card': 'id_card', 'Bonafide letter': 'bonafide_letter', 'Graduation certificate': 'graduation_certificate' };
const BUSINESS: Record<string, string> = { OPC: 'opc', 'Pvt Ltd': 'pvt_ltd', LLP: 'llp' };

function Title({ a, b, sub }: { a: string; b: string; sub: ReactNode }) {
  return (
    <>
      <h2>
        {a} <em>{b}</em>
      </h2>
      <div className="ss">{sub}</div>
    </>
  );
}

/** The pop-up for one verification step. */
export function VerifyStepModal({ k }: { k: StepKey }) {
  const setStatus = useSession((s) => s.setStatus);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  // upload progress 0–100 while files go up; null when nothing is uploading
  const [pct, setPct] = useState<number | null>(null);
  // names of the files going up, shown in the upload pop-up
  const [busyFiles, setBusyFiles] = useState<string[]>([]);
  const [v, setV] = useState<Record<string, string>>({ docType: 'ID card', biz: 'Pvt Ltd' });
  const [step, setStep] = useState(0); // work email: 0 = email, 1 = code
  const [workEmail, setWorkEmail] = useState('');
  const [demoCode, setDemoCode] = useState<string>();
  const f1 = useRef<HTMLInputElement>(null);
  const f2 = useRef<HTMLInputElement>(null);

  const val = (name: string) => v[name] || '';
  const set = (name: string) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [name]: e.target.value }));
  const fail = (m: string) => {
    setErr(m);
    setBusy('');
    setPct(null);
  };

  /** A successful step: save the new status, close, say what happened. */
  const done = (j: ApiResponse<OnboardingStatus & { allowed_types?: string[] }>, msg: string) => {
    if (j.code !== 1 || !j.data) {
      let m = errMsg(j);
      if (j.data?.allowed_types) m += ' Allowed: ' + j.data.allowed_types.join(', ');
      return fail(m);
    }
    setStatus(j.data);
    setBusy('');
    setPct(null);
    closeModal();
    toast(msg);
  };

  const identity = IDENTITY_KEYS.indexOf(k) >= 0;
  const idMatch = k === 'w2' || k === 'f3' || k === 'i1';
  const isDoc = k in DOC_STEP;
  const twoDocs = k === 'co1' && val('biz') !== 'OPC';

  async function submit() {
    setErr('');

    if (isDoc) {
      const inputs = k === 'co1' ? (twoDocs ? [f1.current, f2.current] : [f1.current]) : [f1.current];
      const rule = UPLOAD[k] || [IMG_PDF, 10, 1, '', ''];
      for (let i = 0; i < inputs.length; i++) {
        const m = fileError(inputs[i]?.files, rule[0], rule[1], rule[2]);
        if (m) return fail(k === 'co1' ? 'Document ' + (i + 1) + ': ' + m : m);
      }
      const files = inputs.flatMap((i) => (i?.files ? Array.from(i.files) : []));
      setBusyFiles(files.map((f) => f.name));
      setBusy('Checking document…');
      const [m] = await Promise.all([checkDocuments(k, files), sleep(900)]);
      if (m) return fail(m);

      setBusy('Uploading…');
      setPct(0);
      const fd = new FormData();
      files.forEach((f) => fd.append('files', f));
      if (k === 'inst') fd.append('doc_type', DOC_TYPE[val('docType')] || 'id_card');
      if (k === 'co1') fd.append('business_type', BUSINESS[val('biz')] || 'pvt_ltd');
      if (k === 'fl2') fd.append('business_type', 'opc');
      const j = await onboardingService.documents(DOC_STEP[k as keyof typeof DOC_STEP], fd, setPct);
      if (j.code === 1) rememberDocuments(k, files);
      return done(j, DONE_MSG[k] || 'Documents received');
    }

    if (identity) {
      // The user leaves for DigiLocker and comes back to ROUTES.identityReturn, which finishes the step.
      setBusy('Opening DigiLocker…');
      const j = await onboardingService.identityStart();
      if (j.code !== 1 || !j.data) return fail(errMsg(j));
      if (j.data.url === null) return done({ ...j, data: j.data.status }, 'Identity verified');
      rememberIdentity(j.data.session);
      window.location.assign(j.data.url);
      return;
    }

    if (k === 'f1') {
      const m = nameError(val('name'), 'your client name') || emailError(val('email'));
      if (m) return fail(m);
      const em = val('email').trim().toLowerCase();
      setBusy('Uploading…');
      return done(await onboardingService.clientAttestation(val('name').trim(), em), 'Sent to ' + em);
    }

    if (k === 'fl3') {
      const d = val('domain').trim().toLowerCase();
      if (!d) return fail('Enter your company domain.');
      if (!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(d)) return fail('That domain is not valid. Use the form yourcompany.com.');
      if (FREE_MAIL.indexOf(d) >= 0) return fail('Use your own company domain, not a free mail service.');
      setBusy('Uploading…');
      return done(await onboardingService.domain(d), d + ' is live');
    }

    if (k === 'fl4') {
      if (step === 0) {
        const e = val('email').trim();
        const m = emailError(e, true);
        if (m) return fail(m);
        setBusy('Sending…');
        const j = await onboardingService.workEmailSendCode(e.toLowerCase());
        if (j.code !== 1) return fail(errMsg(j));
        setBusy('');
        setWorkEmail(e.toLowerCase());
        setDemoCode(j.data?.demo_code);
        setV((x) => ({ ...x, code: '' }));
        setStep(1);
        return;
      }
      if (!/^\d{6}$/.test(val('code'))) return fail('Enter all 6 digits.');
      setBusy('Checking…');
      return done(await onboardingService.workEmailVerify(workEmail, val('code')), 'Work email confirmed');
    }
  }

  const fileNote = isDoc && k !== 'f2' && (
    <div className="note" style={{ marginBottom: 12 }}>
      Every file is checked before it is accepted. It must be the document asked for, clear enough to read, and not used for another step.
    </div>
  );

  const actions = (label: string) => (
    <>
      {fileNote}
      <div className="warn" role="alert" style={{ display: err ? 'block' : 'none', marginBottom: 12 }}>
        {err}
      </div>
      {busy && isDoc && (
        <UploadOverlay
          title={busy === 'Checking document…' ? 'Checking your document' : 'Uploading your document'}
          percent={pct}
          files={busyFiles}
          status={busy === 'Checking document…' ? 'Making sure it is the document asked for…' : undefined}
          quote={<LoadingQuote variant="hero" />}
        >
          <StepTips tips={tipsFor(k)} />
        </UploadOverlay>
      )}
      <div className="row">
        <button className="btn clay grow" disabled={!!busy} onClick={() => void submit()}>
          {busy || label}
        </button>
        <button className="btn line" onClick={closeModal}>
          Cancel
        </button>
      </div>
    </>
  );

  const fileField = (label: string, ref: typeof f1, multiple = false, rule = UPLOAD[k]) => (
    <div className="fld">
      <label htmlFor={ref === f2 ? 'vff2' : 'vff'}>{label}</label>
      <input id={ref === f2 ? 'vff2' : 'vff'} ref={ref} type="file" multiple={multiple} accept={rule ? rule[3] : ACCEPT_IMG_PDF} />
      {rule && (
        <p className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>
          {rule[4]}
        </p>
      )}
    </div>
  );

  if (k === 'fl4' && step === 0)
    return (
      <>
        <Title a="Work" b="email" sub="Confirm your work email." />
        <Field label="Work email" type="email" placeholder="name@yourcompany.com" autoComplete="off" value={val('email')} onChange={set('email')} />
        {actions('Send code')}
      </>
    );
  if (k === 'fl4')
    return (
      <>
        <Title
          a="Enter the"
          b="code"
          sub={
            <>
              We sent a 6 digit code to <b>{workEmail}</b>.
            </>
          }
        />
        <Field label="6 digit code" placeholder="000000" inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={val('code')} onChange={(e) => setV((x) => ({ ...x, code: e.target.value.replace(/\D/g, '') }))} />
        <DemoCode code={demoCode} />
        {actions('Confirm email')}
        <p className="mt12">
          <button
            className="link"
            style={{ color: 'var(--clay)' }}
            onClick={() => {
              setStep(0);
              setErr('');
            }}
          >
            Use a different email
          </button>
        </p>
      </>
    );

  if (k === 'inst')
    return (
      <>
        <Title a="Institution" b="verification" sub="ID card, bonafide letter, or graduation certificate." />
        <SelectField label="Document" options={['ID card', 'Bonafide letter', 'Graduation certificate']} value={val('docType')} onChange={set('docType')} />
        {fileField('File', f1)}
        {actions('Upload')}
      </>
    );

  if (k === 'co1')
    return (
      <>
        <Title a="Registration" b="proof" sub="1 doc for OPC, 2 for Pvt Ltd/LLP. e.g. GST, Udyam, MSME, shop licence." />
        <SelectField label="Type of business" options={['OPC', 'Pvt Ltd', 'LLP']} value={val('biz')} onChange={set('biz')} />
        {fileField('Document 1', f1, false, [IMG_PDF, 10, 1, ACCEPT_IMG_PDF, 'PDF, JPG or PNG, up to 10 MB.'])}
        {twoDocs && fileField('Document 2', f2, false, [IMG_PDF, 10, 1, ACCEPT_IMG_PDF, ''])}
        {actions('Upload')}
      </>
    );

  if (k === 'fl2')
    return (
      <>
        <Title a="Company" b="registration" sub="Upload one document." />
        {fileField('Document', f1)}
        {actions('Upload')}
      </>
    );

  if (k === 'fl3')
    return (
      <>
        <Title a="Domain" b="live" sub="Your company domain works." />
        <Field label="Company domain" placeholder="yourcompany.com" autoComplete="off" autoCapitalize="none" value={val('domain')} onChange={set('domain')} />
        {actions('Check domain')}
      </>
    );

  if (identity)
    return (
      <>
        <Title a="Identity" b={idMatch ? 'match' : 'verification'} sub="Share your Aadhaar from DigiLocker, the Government of India's document wallet." />
        <div className="note" style={{ marginBottom: 12 }}>
          Keep the phone linked to your Aadhaar with you: DigiLocker sends a code to it. Finish within 10 minutes and you come straight back here. We never see your DigiLocker login.{' '}
          {k === 'co2' || k === 'fl1'
            ? 'We don’t keep your Aadhaar number or anything else from it.'
            : 'From your Aadhaar we keep only your date of birth, for your profile. Recruiters see it after a match. We never keep your Aadhaar number, address or photo.'}
        </div>
        {actions('Continue to DigiLocker')}
        {pendingIdentity() && (
          <p className="mt12">
            <Link className="link" style={{ color: 'var(--clay)' }} href={ROUTES.identityReturn} onClick={closeModal}>
              Already finished in DigiLocker? Check now
            </Link>
          </p>
        )}
      </>
    );

  if (k === 'w1')
    return (
      <>
        <Title a="Employment" b="check" sub="3 payslips or receipts, or an employment letter (with stamp)." />
        {fileField('Documents', f1, true)}
        {actions('Upload')}
      </>
    );
  if (k === 'w3')
    return (
      <>
        <Title a="Resume" b="+ docs" sub="Resume checked against proof and certificates." />
        {fileField('Documents', f1, true)}
        {actions('Upload')}
      </>
    );
  if (k === 'i3')
    return (
      <>
        <Title a="Your" b="resume" sub="Upload your resume." />
        {fileField('Resume', f1)}
        {actions('Upload')}
      </>
    );
  if (k === 'f1')
    return (
      <>
        <Title a="Client" b="attestation" sub="Enter client name + email. We email them directly; you are in CC." />
        <Field label="Client name" placeholder="Name of your client" autoComplete="off" value={val('name')} onChange={set('name')} />
        <Field label="Client email" type="email" placeholder="client@theircompany.com" autoComplete="off" value={val('email')} onChange={set('email')} />
        {actions('Send')}
      </>
    );
  if (k === 'f2')
    return (
      <>
        <Title a="Case" b="studies" sub="Attach your past work." />
        {fileField('Files', f1, true)}
        {actions('Attach')}
      </>
    );
  return null;
}
