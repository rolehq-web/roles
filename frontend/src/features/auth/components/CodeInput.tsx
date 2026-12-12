'use client';
import { useState } from 'react';
import type { ApiResponse } from '@/types/api';
import type { VerifiedOtp } from '@/services/auth.service';
import { errMsg } from '@/services/api-client';
import { Icon } from '@/components/ui/Icon';

/**
 * The 6-digit code box under Email / Phone. With `verify` (sign-up) it has a "Verify" button next to it
 * (/auth/verify-otp): a right code gives a token (onVerified) and the box turns into a "Verified" line with "Change".
 * Without `verify` (account screens) it is the plain box and the code is checked when the form is saved.
 */
export function CodeInput({
  id,
  label,
  sent,
  otp,
  onOtp,
  verify,
  verified,
  verifiedText,
  onVerified,
  onChangeTarget,
}: {
  id: string;
  label: string;
  /** A code was sent to what is typed above. */
  sent: boolean;
  otp: string;
  onOtp: (otp: string) => void;
  verify?: () => Promise<ApiResponse<VerifiedOtp>>;
  verified?: boolean;
  /** "Email verified", "Phone verified". */
  verifiedText?: string;
  onVerified?: (token: string) => void;
  /** "Change": unlock the email / number above (the token is dropped). */
  onChangeTarget?: () => void;
}) {
  const [checking, setChecking] = useState(false);
  const [err, setErr] = useState('');

  const check = async () => {
    if (!verify || checking) return;
    setErr('');
    if (!/^\d{6}$/.test(otp)) return setErr('Enter all 6 digits.');
    setChecking(true);
    const j = await verify();
    setChecking(false);
    if (j.code !== 1 || !j.data?.verified_token) return setErr(errMsg(j));
    onVerified?.(j.data.verified_token);
  };

  if (verify && verified)
    return (
      <div className="fld">
        <label>{label}</label>
        <div className="cvok" role="status">
          <span className="cvok-i">
            <Icon name="check" size={14} />
          </span>
          <span className="grow">{verifiedText || 'Verified'}</span>
          {onChangeTarget && (
            <button type="button" className="link" onClick={onChangeTarget}>
              Change
            </button>
          )}
        </div>
      </div>
    );

  return (
    <div className="fld">
      <label htmlFor={id}>{label}</label>
      <div className="row" style={{ gap: 8 }}>
        <input
          id={id}
          placeholder={sent ? '6 digit code' : 'Send the code first'}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          disabled={!sent || checking}
          style={{ flex: 1, minWidth: 0 }}
          value={otp}
          onChange={(e) => {
            setErr('');
            onOtp(e.target.value.replace(/\D/g, ''));
          }}
          onKeyDown={(e) => {
            // Enter checks this code instead of sending the whole form
            if (verify && e.key === 'Enter') {
              e.preventDefault();
              void check();
            }
          }}
        />
        {verify && (
          <button type="button" className="mini" style={{ flexShrink: 0 }} onClick={() => void check()} disabled={!sent || checking || otp.length !== 6}>
            {checking ? 'Checking…' : 'Verify'}
          </button>
        )}
      </div>
      {err && (
        <p role="alert" style={{ fontSize: 12.5, marginTop: 6, color: 'var(--red-soft)' }}>
          {err}
        </p>
      )}
    </div>
  );
}
