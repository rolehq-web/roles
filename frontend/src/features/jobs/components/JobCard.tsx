'use client';
import { memo } from 'react';
import { Icon, Glyph } from '@/components/ui/Icon';
import { openModal } from '@/store/ui-store';
import { useJobs } from '../store';
import { modeText, placeText, type Job } from '../lib/job-utils';

export function SaveJobButton({ jobKey }: { jobKey: string }) {
  const on = useJobs((s) => s.saved.indexOf(jobKey) >= 0);
  const toggle = useJobs((s) => s.toggleSave);
  return (
    <button
      className={on ? 'jbm on' : 'jbm'}
      aria-label="Save job"
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation();
        toggle(jobKey);
      }}
    >
      <Glyph name="bookmark" />
    </button>
  );
}

function VerifiedTick() {
  return (
    <i className="vt">
      <Icon name="check" size={10} />
    </i>
  );
}

/** Job card in a grid (home page "Latest rôles"). */
export const JobCard = memo(function JobCard({ job: j }: { job: Job }) {
  const open = () => openModal('job', j.key);
  return (
    <div className="jc" role="button" tabIndex={0} onClick={open} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())}>
      <div className="jch">
        <span className="jcl" style={{ background: j.color }}>
          {j.ini}
        </span>
        <div className="jcn">
          <b>
            {j.coName} <VerifiedTick />
          </b>
          <small>
            {j.dept}
            {j.size ? ' · ' + j.size : ''}
          </small>
        </div>
        <SaveJobButton jobKey={j.key} />
      </div>
      <div className="jct">
        {j.title}
        {j.isNew && <span className="jnew">New</span>}
      </div>
      <div className="jci">{j.ind}</div>
      {j.msme && <span className="jmsme">MSME</span>}
      <div className="jcm">
        <span>
          <Glyph name="location" />
          {placeText(j)}
        </span>
        {modeText(j) && (
          <span>
            <Glyph name="laptop" />
            {modeText(j)}
          </span>
        )}
      </div>
      {j.skills.length > 0 && (
        <div className="jcs">
          {j.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      )}
      <div className="jcp">
        <span>
          ₹ {j.pay.replace(/^₹\s?/, '')}
          {/disclosed/.test(j.pay) ? ' PA' : ''}
        </span>
        <span>
          <Glyph name="cap" />
          {j.exp} Exp
        </span>
      </div>
      <div className="jcv">View details →</div>
    </div>
  );
});

/** What the job seeker sees for each application status (job_applications.status). */
const APPLY_STATUS: Record<string, string> = {
  applied: 'Under review by the recruiter',
  shortlisted: 'Accepted · it is a match, see Matches and Chat',
  rejected: 'Not selected this time',
  hired: 'Hired',
};

/** Job row in a list (jobs page, in-app jobs). `applied` shows the application status line. */
export const JobRow = memo(function JobRow({ job: j, showApply, applied }: { job: Job; showApply?: boolean; applied?: { at: number; ago: string; status?: string } }) {
  const isApplied = useJobs((s) => s.applied.some((a) => a.key === j.key));
  const apply = useJobs((s) => s.apply);
  const open = () => openModal('job', j.key);
  return (
    <div className="jr" role="button" tabIndex={0} onClick={open} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())}>
      <span className="jcl" style={{ background: j.color }}>
        {j.ini}
      </span>
      <div className="jrb">
        <div className="jrt">
          {j.title}
          {j.isNew && <span className="jnew">New</span>}
        </div>
        <div className="jci">{j.ind}</div>
        {j.msme && <span className="jmsme">MSME</span>}
        <div className="jrc">
          {j.coName.toUpperCase()} <VerifiedTick />
        </div>
        <div className="jcm">
          <span>
            <Glyph name="location" />
            {placeText(j)}
          </span>
          {modeText(j) && <span>· {modeText(j)}</span>}
          <span>· {j.exp}</span>
          <span>· {j.pay}</span>
        </div>
        {j.skills.length > 0 && (
          <div className="jcs">
            {j.skills.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        )}
        {applied && (
          <div className="apst">
            <span className="badge ok">
              <Icon name="check" size={12} />
              Applied {applied.ago}
            </span>
            <span className="muted" style={{ fontSize: 12.5 }}>
              Status: {APPLY_STATUS[applied.status || 'applied'] || APPLY_STATUS.applied}
            </span>
          </div>
        )}
      </div>
      <div className="jrr">
        <small>{j.ago}</small>
        {showApply &&
          (isApplied ? (
            <span className="badge ok">
              <Icon name="check" size={12} />
              Applied
            </span>
          ) : (
            <button
              className="btn clay sm"
              onClick={(e) => {
                e.stopPropagation();
                void apply(j.key);
              }}
            >
              Apply
            </button>
          ))}
        <SaveJobButton jobKey={j.key} />
      </div>
    </div>
  );
});
