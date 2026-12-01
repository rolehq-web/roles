'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { Field, SelectField, TextAreaField } from '@/components/ui/Field';
import { StepBar } from '@/features/onboarding/components/parts';

type Kind = 'work' | 'edu' | 'cert';

function WorkRow() {
  const [current, setCurrent] = useState(false);
  const [to, setTo] = useState('');
  return (
    <>
      <div className="g2">
        <Field label="Job title" placeholder="Product designer" />
        <Field label="Company or venture" placeholder="Studio name" />
        <SelectField label="Type" options={['Full-time', 'Part-time', 'Internship', 'Freelance', 'Founder or self-employed']} />
        <Field label="Location" placeholder="Mumbai" />
        <Field label="From" placeholder="Jun 2022" />
        <Field label="To" placeholder="Mar 2025" disabled={current} value={current ? 'Present' : to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <label className="cm-chk">
        <input type="checkbox" checked={current} onChange={(e) => setCurrent(e.target.checked)} />I currently work here
      </label>
      <TextAreaField label="What you did" style={{ marginTop: 14 }} placeholder="Two or three lines on your rôle and your biggest result." />
    </>
  );
}

const ROW: Record<Kind, () => ReactNode> = {
  work: () => <WorkRow />,
  edu: () => (
    <div className="g2">
      <Field label="Qualification" placeholder="BBA, Marketing Management" />
      <Field label="College or school" placeholder="Institution name" />
      <Field label="From" placeholder="2023" />
      <Field label="To" placeholder="2026 or expected" />
      <Field label="Grade or percentage (optional)" placeholder="8.2 CGPA" />
    </div>
  ),
  cert: () => (
    <div className="g2">
      <Field label="Certification" placeholder="Name of the course or licence" />
      <Field label="Issued by" placeholder="Organisation" />
      <Field label="Year" placeholder="2025" />
      <Field label="Credential link (optional)" placeholder="https://" />
    </div>
  ),
};

function SectionHead({ n, title, sub }: { n: number; title: string; sub: string }) {
  return (
    <div className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
      <div className="cmn">{n}</div>
      <div className="grow">
        <div className="h-m" style={{ fontSize: 26 }}>
          {title}
        </div>
        <p className="sub mt4" style={{ marginBottom: 18, fontSize: 14.5 }}>
          {sub}
        </p>
      </div>
    </div>
  );
}

/** A section of entries the user can add to and remove from. */
function Repeat({ n, title, sub, kind, add, note }: { n: number; title: string; sub: string; kind: Kind; add: string; note?: string }) {
  const [ids, setIds] = useState([0]);
  const [next, setNext] = useState(1);
  return (
    <div className="panel mt24">
      <SectionHead n={n} title={title} sub={sub} />
      <div>
        {ids.map((id) => (
          <div className="cmr" key={id}>
            <button className="link" style={{ position: 'absolute', right: 18, top: 14, fontSize: 13 }} onClick={() => setIds((x) => x.filter((i) => i !== id))}>
              Remove
            </button>
            {ROW[kind]()}
          </div>
        ))}
      </div>
      <button
        className="btn clay sm"
        onClick={() => {
          setIds((x) => [...x, next]);
          setNext((v) => v + 1);
        }}
      >
        <Icon name="plus" size={15} />
        {add}
      </button>
      {note && (
        <p className="muted mt12" style={{ fontSize: 13 }}>
          {note}
        </p>
      )}
    </div>
  );
}

const hint = (t: string) => <span style={{ fontSize: 12.5 }}>{t}</span>;

/** "Write your card": the job seeker fills in their profile by hand. */
export default function ProfileManualPage() {
  return (
    <div className="wrap" style={{ maxWidth: 860 }}>
      <StepBar n={4} of={4} />
      <div className="eyebrow">Your profile</div>
      <h1 className="h-l">
        Write your <em className="c">card</em>
      </h1>
      <p className="sub mt8">Fill in what you can. Recruiters see your card after you send a request. Anything you add by hand shows as self-declared until you attach proof.</p>

      <div className="panel mt24">
        <SectionHead n={1} title="About you" sub="Your personal details and the first thing a recruiter reads." />
        <div className="g2">
          <Field label="Full name" placeholder="Your full name" autoComplete="name" />
          <Field label="Date of birth" type="date" hint={hint('Shown in full on your profile. Never part of your fit score.')} />
          <Field label="Phone number" type="tel" placeholder="+91" autoComplete="tel" />
          <Field label="Email" type="email" placeholder="name@example.com" autoComplete="email" />
          <Field label="City" placeholder="Mumbai" autoComplete="address-level2" />
          <Field label="Headline" placeholder="Rôle · years of experience" />
          <SelectField label="Gender" options={['Prefer not to say', 'Female', 'Male', 'Non-binary']} hint={hint('Comes from DigiLocker. Shown on your profile unless you choose to hide it.')} />
          <Field
            label="Disability (optional)"
            style={{ gridColumn: '1/-1' }}
            placeholder="Leave blank if you prefer not to share"
            hint={hint('Recruiters who see your profile can read this. We never use it in your fit score or filters. It is your choice, and you can remove it any time.')}
          />
          <Field label="Top skills" style={{ gridColumn: '1/-1' }} placeholder="Separate skills with commas" />
        </div>
        <TextAreaField label="About you" placeholder="What drives you. The best problem you have solved." />
      </div>

      <Repeat
        n={2}
        title="Work experience"
        sub="Start with your latest job. Founders and self-employed people can add their own venture here."
        kind="work"
        add="Add another job"
        note="Currently working at a company, or running your own? Tick “I currently work here” on that entry."
      />
      <Repeat n={3} title="Education and qualifications" sub="Degrees, diplomas and school, with the years you attended." kind="edu" add="Add another qualification" />
      <Repeat
        n={4}
        title="Certifications"
        sub="Courses, licences and training you completed. Optional."
        kind="cert"
        add="Add another certification"
        note="Skip this step if you have none. You can add them later in Edit profile."
      />

      <div className="panel mt24">
        <SectionHead n={5} title="Strengths and growth" sub="Recruiters see both. Honest answers get better matches." />
        <div className="g2">
          <Field label="Strengths" placeholder="For example: ships clean work fast" />
          <Field label="Growth areas" placeholder="For example: new to managing teams" />
        </div>
      </div>

      <div className="row mt24" style={{ justifyContent: 'space-between' }}>
        <Link className="link" href={ROUTES.profileChoice}>
          Back
        </Link>
        <Link className="btn clay" href={ROUTES.discover}>
          Save and start discovering
        </Link>
      </div>
    </div>
  );
}
