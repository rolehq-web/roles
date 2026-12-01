'use client';
import { useState } from 'react';
import { toast } from '@/store/ui-store';
import { lsGet, lsSet } from '@/lib/storage';
import { emailError } from '@/features/onboarding/lib/validators';

/** "Stay updated" email box in the footer (kept in this browser until a newsletter API exists). */
export function SubscribeBox() {
  const [email, setEmail] = useState('');
  const submit = () => {
    const v = email.trim();
    const m = emailError(v);
    if (m) {
      toast(m);
      return;
    }
    const L = lsGet<string[]>('role_subs', []);
    if (L.indexOf(v.toLowerCase()) < 0) lsSet('role_subs', [...L, v.toLowerCase()]);
    setEmail('');
    toast('Subscribed.', 'Job alerts and hiring news will go to ' + v + '.');
  };
  return (
    <div className="lpftsub">
      <b>Stay updated</b>
      <small>Job alerts and hiring news, straight to your inbox.</small>
      <input type="email" placeholder="Enter your email" aria-label="Your email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      <button className="btn clay full" onClick={submit}>
        Subscribe
      </button>
    </div>
  );
}
