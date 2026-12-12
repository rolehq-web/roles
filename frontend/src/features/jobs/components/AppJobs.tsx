'use client';
import { Loader } from '@/components/ui/Loader';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROUTES } from '@/constants/routes';
import { Icon } from '@/components/ui/Icon';
import { Segmented } from '@/components/ui/Segmented';
import { useRole } from '@/store/session-store';
import { openModal } from '@/store/ui-store';
import { useApp, ROLES_BASE } from '@/store/app-store';
import { useJobs } from '../store';
import { useJobFacets } from '../hooks';
import { JobsBrowser } from './JobsBrowser';
import { useMatchingSync } from '@/features/matching/hooks';

/** Job seeker: every job, with Applied and Saved tabs. */
function SeekerJobs() {
  const total = useJobFacets()?.total ?? 0;
  const applied = useJobs((s) => s.applied.length);
  const saved = useJobs((s) => s.saved.length);
  const [tab, setTab] = useState<'all' | 'applied' | 'saved'>('all');
  return (
    <div className="wrap injobs" style={{ maxWidth: 1640 }}>
      <Segmented
        className="ajtabs"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'all', label: `All jobs (${total})` },
          { value: 'applied', label: `Applied (${applied})` },
          { value: 'saved', label: `Saved (${saved})` },
        ]}
      />
      <JobsBrowser key={tab} showApply only={tab === 'all' ? undefined : tab} />
    </div>
  );
}

/** Recruiter: their open rôles with applicants, edit and delete. */
function RecruiterJobs() {
  const router = useRouter();
  const loaded = useMatchingSync(); // the recruiter's real open jobs (and the requests on each)
  const roles = useApp((s) => s.roles);
  const roleIds = useApp((s) => s.live.roleIds);
  const req = useApp((s) => s.req.employer);
  const set = useApp((s) => s.set);
  const del = useApp((s) => s.deleteRole);
  const btn = { color: 'var(--text)', borderColor: 'var(--line)' };
  return (
    <div className="wrap" style={{ maxWidth: 900 }}>
      <div className="row" style={{ marginBottom: 18 }}>
        <p className="sub grow" style={{ margin: 0 }}>
          {loaded ? roles.length + ' open rôle' + (roles.length === 1 ? '' : 's') + '. Job seekers see these in Jobs and on your company profile.' : 'Your open rôles'}
        </p>
        <button
          className="btn clay sm"
          onClick={() => {
            set((d) => void (d.editJob = null));
            router.push(ROUTES.postJob);
          }}
        >
          <Icon name="plus" size={15} />
          Post a job
        </button>
      </div>
      {!loaded && <Loader quote label="Loading your jobs…" />}
      {loaded && roles.map((r, i) => {
        const n = req.filter((x) => x.job === i).length;
        return (
          <div key={i} className="card" style={{ padding: '18px 22px', marginBottom: 12 }}>
            <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
              <div className="grow">
                <div style={{ fontWeight: 700, fontSize: 17 }}>{r[0]}</div>
                <div className="sub" style={{ fontSize: 13.5, marginTop: 4 }}>
                  {r[1]} · {r[2]}
                </div>
                <div className="row mt8" style={{ gap: 8 }}>
                  <span className="badge ok">
                    <Icon name="check" size={12} />
                    Live
                  </span>
                  <span className={n ? 'badge clay' : 'badge'}>
                    {n} applicant{n === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
              <button
                className="btn line sm"
                style={btn}
                onClick={() => {
                  set((d) => void (d.jd = i));
                  openModal('jd');
                }}
              >
                View
              </button>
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
              {(roleIds[i] != null || i >= ROLES_BASE) && (
                <button className="btn line sm" style={{ ...btn, color: '#c2463e' }} onClick={() => confirm('Delete "' + r[0] + '"?') && del(i)}>
                  Delete
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AppJobs() {
  return useRole() === 'candidate' ? <SeekerJobs /> : <RecruiterJobs />;
}
