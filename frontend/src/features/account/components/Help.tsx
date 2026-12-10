'use client';
import { openModal } from '@/store/ui-store';
import { SupportChatBox } from '@/components/shared/SupportChatBox';
import { FEATURES } from '@/constants/features';

export function Help() {
  return (
    <>
      <div className="wrap" style={{ maxWidth: 820 }}>
        <div className="pledge">
          <div className="pt">Our commitment against fraud</div>
          <div style={{ color: 'var(--text-2)' }}>
            Recruiters can never charge a candidate a fee, at any stage or for any reason. No one on rôle. may ask another person for money, except a freelancer asking for an advance on their own work. Report anyone who asks. A report freezes the account for 24 hours while our team reviews it. A valid report means the account is deleted for good.
          </div>
        </div>
        <div className="warn mt12">
          <b>A freelancer advance is a private deal.</b> rôle. holds no money and does not guarantee the work. If you pay an advance, you do so at your own risk.
        </div>
        {FEATURES.supportChat && (
          <div className="vrow mt16">
            <div>
              <div className="t">Live chat</div>
              <div className="s">Our team works Monday to Friday, 9am to 7pm. You will hear back within 24 hours of a working day.</div>
            </div>
            <span className="badge clay">9am to 7pm</span>
          </div>
        )}
        <div className={FEATURES.supportChat ? 'vrow' : 'vrow mt16'}>
          <div>
            <div className="t">Email</div>
            <div className="s">yashvi@rolehq.co</div>
          </div>
        </div>
        <div className="vrow">
          <div>
            <div className="t">Appeals</div>
            <div className="s">Appeal a verification result, a suspension, a deletion or a Credit loss here. We answer within 2 to 5 business days.</div>
          </div>
          <a className="mini" href="mailto:yashvi@rolehq.co?subject=Appeal">
            Email an appeal
          </a>
        </div>
        <button className="btn line mt8" onClick={() => openModal('report')}>
          Report an account
        </button>
      </div>
      {FEATURES.supportChat && <SupportChatBox />}
    </>
  );
}
