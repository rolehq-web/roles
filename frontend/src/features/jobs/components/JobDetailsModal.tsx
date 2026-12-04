'use client';
import { Icon } from '@/components/ui/Icon';
import { closeModal } from '@/store/ui-store';
import { useSession } from '@/store/session-store';
import { useJobs } from '../store';
import { modeText, placeText } from '../lib/job-utils';

/** Pop-up with the whole job and the Apply button. */
export function JobDetailsModal({ jobKey }: { jobKey: string }) {
  const j = useJobs((s) => s.byKey[jobKey]);
  const applied = useJobs((s) => s.applied.some((a) => a.key === jobKey));
  const apply = useJobs((s) => s.apply);
  const seeker = useSession((s) => !!s.token && s.role === 'candidate');
  if (!j) return null;
  return (
    <>
      <div className="row" style={{ gap: 12, alignItems: 'center', marginBottom: 6 }}>
        <span className="jcl" style={{ background: j.color, width: 48, height: 48 }}>
          {j.ini}
        </span>
        <div>
          <b style={{ fontSize: 15 }}>{j.coName}</b>
          <div className="muted" style={{ fontSize: 13 }}>
            {j.ind}
            {j.size ? ' · ' + j.size : ''}
          </div>
        </div>
      </div>
      <h2>{j.title}</h2>
      <div className="ss">
        {[placeText(j), modeText(j), j.exp, j.pay].filter(Boolean).join(' · ')}
      </div>
      {j.skills.length > 0 && (
        <div className="jcs" style={{ margin: '8px 0 4px' }}>
          {j.skills.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      )}
      <div className="lbl">What the rôle covers</div>
      <p style={{ whiteSpace: 'pre-line' }}>{j.desc}</p>
      <div className="lbl">What is expected</div>
      <p style={{ whiteSpace: 'pre-line' }}>{j.req}</p>
      {!seeker && <div className="note mt16">Only verified job seekers can apply. Create your free account to send a request.</div>}
      {applied ? (
        <button className="btn line full mt16" disabled style={{ opacity: 0.7 }}>
          <Icon name="check" size={15} /> Applied
        </button>
      ) : (
        <button className="btn clay full mt16" onClick={() => void apply(j.key)}>
          {seeker ? 'Apply now' : 'Apply on rôle.'}
        </button>
      )}
      <button className="btn line full mt8" onClick={closeModal}>
        Close
      </button>
    </>
  );
}
