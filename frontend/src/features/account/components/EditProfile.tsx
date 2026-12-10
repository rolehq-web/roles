'use client';
import { Loader } from '@/components/ui/Loader';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { useRole } from '@/store/session-store';
import { useApp } from '@/store/app-store';
import { useMe } from '@/features/app/hooks';
import { useMatchingSync } from '@/features/matching/hooks';
import { SeekerProfileEditor } from '@/features/profile/components/SeekerProfileEditor';
import { accountService } from '@/services/account.service';
import { errMsg } from '@/services/api-client';
import type { CompanyInfo, CompanyStepStatus } from '@/types/api';

const STATUS: Record<CompanyStepStatus, { text: string; cls: string }> = {
  verified: { text: 'Verified', cls: 'badge ok' },
  submitted: { text: 'Being checked', cls: 'badge clay' },
  rejected: { text: 'Rejected', cls: 'badge' },
};

const BUSINESS: Record<string, string> = { opc: 'One Person Company', pvt_ltd: 'Private Limited', llp: 'LLP' };

/** One line of the company: what it is, and the state of its check (or a link to do it). */
function Entry({ t, s, status }: { t: string; s: string; status: CompanyStepStatus | null }) {
  return (
    <div className="vrow" style={{ marginBottom: 10 }}>
      <div>
        <div className="t">{t}</div>
        <div className="s">{s}</div>
      </div>
      {status ? (
        <span className={STATUS[status].cls}>
          {status === 'verified' && <Icon name="check" size={13} />}
          {STATUS[status].text}
        </span>
      ) : (
        <span className="badge">Not done</span>
      )}
    </div>
  );
}

const Label = ({ children, first }: { children: string; first?: boolean }) => (
  <div className="lbl" style={{ color: 'var(--on-ink-3)', margin: first ? '0 0 10px' : '24px 0 10px' }}>
    {children}
  </div>
);

/** The recruiter's real open jobs. Edit opens Post a job with the job filled in (saved with PUT /jobs/:id). */
function RoleList() {
  const router = useRouter();
  const roles = useApp((s) => s.roles);
  const roleIds = useApp((s) => s.live.roleIds);
  const loaded = useApp((s) => s.live.loaded.employer);
  const set = useApp((s) => s.set);
  const btn = { color: 'var(--text)', borderColor: 'var(--line)' };
  const jobs = roleIds.map((id, i) => ({ id, i, row: roles[i] })).filter((j) => j.row);
  return (
    <>
      {!loaded && <Loader label="Loading your jobs…" />}
      {loaded && !jobs.length && (
        <p className="sub" style={{ fontSize: 13.5 }}>
          No open rôles yet.
        </p>
      )}
      {jobs.map(({ id, i, row }) => (
        <div key={id} className="card" style={{ padding: '16px 22px', marginBottom: 12 }}>
          <div className="row" style={{ gap: 12 }}>
            <div className="grow">
              <div style={{ fontWeight: 600, fontSize: 16 }}>{row[0]}</div>
              <div className="sub" style={{ fontSize: 13.5 }}>
                {row[1]} · {row[2]}
              </div>
            </div>
            <button
              className="btn line sm"
              style={btn}
              onClick={() => {
                set((d) => void (d.editJob = i));
                router.push(ROUTES.postJob);
              }}
            >
              Edit
            </button>
          </div>
        </div>
      ))}
      <button
        className="btn line sm mt8"
        onClick={() => {
          set((d) => void (d.editJob = null));
          router.push(ROUTES.postJob);
        }}
      >
        <Icon name="plus" size={16} />
        Post a job
      </button>
    </>
  );
}

function RecruiterEdit() {
  const me = useMe();
  const router = useRouter();
  useMatchingSync(); // the recruiter's open jobs
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let gone = false;
    void accountService.company().then((j) => {
      if (gone) return;
      if (j.code === 1 && j.data) setCompany(j.data.company);
      else setErr(errMsg(j));
    });
    return () => {
      gone = true;
    };
  }, []);

  const c = company;
  const founder = c?.company_type === 'founder';
  const about = [c?.industry, c?.team_size ? c.team_size + (c.team_size === 1 ? ' person' : ' people') : null].filter(Boolean).join(' · ');
  return (
    <div className="wrap" style={{ maxWidth: 1000 }}>
      <div className="note">Job seekers see your company from your verification and your job posts. To change the name, what the company does or the team size, edit a job.</div>
      <div className="cols c-eq mt24" style={{ alignItems: 'start' }}>
        <div>
          <Label first>Company</Label>
          {err && <p className="sub">{err}</p>}
          {!c && !err && <Loader label="Loading your company…" />}
          {c && (
            <>
              <Entry
                t={c.name || 'No company name yet'}
                s={about || (c.name ? 'Add what the company does and its size on a job' : 'Post a job to add it')}
                status={c.verification_status === 'verified' ? 'verified' : c.verification_status === 'pending' ? 'submitted' : null}
              />
              <Entry
                t="Registration"
                s={c.registration ? (c.registration.business_type ? BUSINESS[c.registration.business_type] : 'Company document') + ' on file' : 'Not uploaded yet'}
                status={c.registration?.status ?? null}
              />
              {(founder || c.domain) && <Entry t="Domain" s={c.domain?.domain || 'Not added yet'} status={c.domain?.status ?? null} />}
              {(founder || c.work_email) && <Entry t="Work email" s={c.work_email ? 'Confirmed with a code' : 'Not added yet'} status={c.work_email?.status ?? null} />}
            </>
          )}
          <Label>Open rôles</Label>
          <p className="sub" style={{ marginBottom: 12, fontSize: 13.5 }}>
            Candidates read each rôle in a pop-up on your profile.
          </p>
          <RoleList />
        </div>
        <div>
          <div className="panel">
            <div className="lbl">Your profile</div>
            <div className="vrow mt12" style={{ marginBottom: 10 }}>
              <div>
                <div className="t">{me.name}</div>
                <div className="s">{founder ? 'Founder' : 'Recruiter'}{c?.name ? ' · ' + c.name : ''}</div>
              </div>
            </div>
            <p className="sub" style={{ fontSize: 13.5 }}>
              Your name comes from your account. Verification steps that are not done yet can be finished from Account → Verification.
            </p>
            <button className="btn line sm mt12" onClick={() => router.push(ROUTES.verification)}>
              Open verification
            </button>
            <button className="btn clay mt20" onClick={() => router.push(ROUTES.account)}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EditProfile() {
  return useRole() === 'candidate' ? <SeekerProfileEditor /> : <RecruiterEdit />;
}
