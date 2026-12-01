'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { Field, SelectField, TextAreaField } from '@/components/ui/Field';
import { useRole } from '@/store/session-store';
import { toast } from '@/store/ui-store';
import { useApp } from '@/store/app-store';
import { useMe } from '@/features/app/hooks';
import { SeekerProfileEditor } from '@/features/profile/components/SeekerProfileEditor';

function Entry({ t, s, verified }: { t: string; s: string; verified: boolean }) {
  return (
    <div className="vrow" style={{ marginBottom: 10 }}>
      <div>
        <div className="t">{t}</div>
        <div className="s">{s}</div>
      </div>
      {verified ? (
        <span className="badge ok">
          <Icon name="check" size={13} />
          Verified
        </span>
      ) : (
        <button className="mini" onClick={() => toast('Proof upload is simulated')}>
          Add proof
        </button>
      )}
    </div>
  );
}

const Label = ({ children, first }: { children: string; first?: boolean }) => (
  <div className="lbl" style={{ color: 'var(--on-ink-3)', margin: first ? '0 0 10px' : '24px 0 10px' }}>
    {children}
  </div>
);

function SaveClose() {
  const router = useRouter();
  return (
    <button
      className="btn clay mt20"
      onClick={() => {
        toast('Profile saved');
        router.push(ROUTES.account);
      }}
    >
      Save and close
    </button>
  );
}

/** The company's open rôles, each editable in place. */
function RoleEditor() {
  const roles = useApp((s) => s.roles);
  const set = useApp((s) => s.set);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const fields: Array<[number, string, string, boolean]> = [
    [0, 'Rôle title', 'Product Designer', false],
    [1, 'Details: type, place, hours', 'Full-time · Mumbai · Hybrid', false],
    [2, 'Pay', '₹12–16 LPA', false],
    [3, 'What the rôle covers', 'Describe the work, day to day.', true],
    [4, 'What is expected', 'Skills, years of experience, working style.', true],
  ];
  const btn = { color: 'var(--text)', borderColor: 'var(--line)' };
  return (
    <>
      {roles.map((r, i) =>
        open[i] ? (
          <div key={i} className="card" style={{ padding: '18px 22px', marginBottom: 12 }}>
            {fields.map(([k, label, ph, ta]) => {
              const onChange = (e: { target: { value: string } }) => set((d) => void (d.roles[i][k] = e.target.value));
              return ta ? (
                <TextAreaField key={k} label={<span style={{ color: 'var(--text-2)' }}>{label}</span>} style={{ marginBottom: 12 }} placeholder={ph} value={r[k]} onChange={onChange} />
              ) : (
                <Field key={k} label={<span style={{ color: 'var(--text-2)' }}>{label}</span>} style={{ marginBottom: 12 }} placeholder={ph} value={r[k]} onChange={onChange} />
              );
            })}
            <button
              className="btn clay sm"
              onClick={() => {
                setOpen((o) => ({ ...o, [i]: false }));
                toast('Rôle saved.', 'Candidates see the update right away. You can edit it again anytime.');
              }}
            >
              Save rôle
            </button>
          </div>
        ) : (
          <div key={i} className="card" style={{ padding: '16px 22px', marginBottom: 12 }}>
            <div className="row" style={{ gap: 12 }}>
              <div className="grow">
                <div style={{ fontWeight: 600, fontSize: 16 }}>{r[0]}</div>
                <div className="sub" style={{ fontSize: 13.5 }}>
                  {r[1]} · {r[2]}
                </div>
              </div>
              <button className="btn line sm" style={btn} onClick={() => setOpen((o) => ({ ...o, [i]: true }))}>
                Edit
              </button>
            </div>
          </div>
        ),
      )}
      <button
        className="btn line sm mt8"
        onClick={() => {
          const i = roles.length;
          set((d) => void d.roles.push(['', '', '', '', '']));
          setOpen((o) => ({ ...o, [i]: true }));
        }}
      >
        <Icon name="plus" size={16} />
        Add a rôle
      </button>
    </>
  );
}

function RecruiterEdit() {
  const me = useMe();
  return (
    <div className="wrap" style={{ maxWidth: 1000 }}>
      <div className="note">Changing company details pauses the Verified tag until we re-check them.</div>
      <div className="cols c-eq mt24" style={{ alignItems: 'start' }}>
        <div>
          <Label first>Company</Label>
          <Entry t="Studio Meraki" s="Brand and digital agency · 24 people" verified />
          <Entry t="Registration" s="CIN on file" verified />
          <Entry t="Domain" s="merakistudio.in" verified />
          <Label>Open rôles</Label>
          <p className="sub" style={{ marginBottom: 12, fontSize: 13.5 }}>
            Write the details and description for each rôle. Candidates read them in a pop-up on your profile.
          </p>
          <RoleEditor />
        </div>
        <div>
          <div className="panel">
            <div className="lbl">Your profile</div>
            <Field className="mt12" label="Name" defaultValue={me.name} autoComplete="name" />
            <Field label="Rôle" defaultValue="Founder · Studio Meraki" />
            <TextAreaField label="About the company" defaultValue="Small studio with direct client contact for every designer." />
            <SelectField label="Number of employees" options={['1 to 10', '11 to 50', '51 to 200', '201 to 500', '500+']} defaultValue="11 to 50" />
            <div className="fld">
              <label>Time since incorporation</label>
              <div className="row" style={{ gap: 10 }}>
                <input type="number" min={0} defaultValue={3} aria-label="Years" style={{ flex: 1 }} />
                <span style={{ color: 'var(--on-ink-3)' }}>years</span>
                <input type="number" min={0} max={11} defaultValue={4} aria-label="Months" style={{ flex: 1 }} />
                <span style={{ color: 'var(--on-ink-3)' }}>months</span>
              </div>
            </div>
            <SaveClose />
          </div>
        </div>
      </div>
    </div>
  );
}

export function EditProfile() {
  return useRole() === 'candidate' ? <SeekerProfileEditor /> : <RecruiterEdit />;
}
