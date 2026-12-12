'use client';
/* Pop-ups of "Manage account": change email, change phone, delete account. Each asks for the current password. */
import { useState } from 'react';
import { Field } from '@/components/ui/Field';
import { closeModal, toast } from '@/store/ui-store';
import { useSession } from '@/store/session-store';
import { accountService } from '@/services/account.service';
import { errMsg } from '@/services/api-client';
import { logout } from '@/features/auth/actions';
import { cleanEmail, EmailOtpField, emptyEmail, type EmailOtpValue } from '@/features/auth/components/EmailOtpField';
import { emptyPhone, PhoneOtpField, phoneNumberError, type PhoneOtpValue } from '@/features/auth/components/PhoneOtpField';
import { PHONE_OTP } from '@/constants/features';

const CANCEL_STYLE = { color: 'var(--text)', borderColor: 'rgba(31,41,55,.25)' };

function Actions({ label, busy, err, onGo, danger }: { label: string; busy: boolean; err: string; onGo: () => void; danger?: boolean }) {
  return (
    <>
      <div className="warn" role="alert" style={{ display: err ? 'block' : 'none', margin: '4px 0 12px' }}>
        {err}
      </div>
      <div className="row mt12">
        <button
          className={danger ? 'btn grow' : 'btn clay grow'}
          style={danger ? { background: 'var(--red)', color: '#fff' } : undefined}
          disabled={busy}
          onClick={onGo}
        >
          {busy ? 'Please wait…' : label}
        </button>
        <button className="btn line" style={CANCEL_STYLE} onClick={closeModal}>
          Cancel
        </button>
      </div>
    </>
  );
}

function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Field
      label="Current password"
      type="password"
      autoComplete="current-password"
      placeholder="Your password"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function ChangeEmailModal() {
  const current = useSession((s) => s.user?.email);
  const [mail, setMail] = useState<EmailOtpValue>(emptyEmail);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const go = async () => {
    setErr('');
    if (!mail.sentTo || mail.sentTo !== cleanEmail(mail.email)) return setErr('Send the code to your new email first.');
    if (!/^\d{6}$/.test(mail.otp)) return setErr('Enter the 6 digit code from the email.');
    if (!password) return setErr('Enter your current password.');
    setBusy(true);
    const j = await accountService.verifyEmail(mail.sentTo, mail.otp, password);
    setBusy(false);
    if (j.code !== 1 || !j.data) return setErr(errMsg(j));
    useSession.getState().setUser(j.data.user);
    closeModal();
    toast('Email changed.', 'Log in with ' + j.data.user.email + ' from now on.');
  };

  return (
    <>
      <h2>
        Change your <em>email</em>
      </h2>
      <div className="ss">Now: {current}. We send a code to the new address to make sure it is yours.</div>
      <EmailOtpField value={mail} onChange={setMail} label="New email" send={(e) => accountService.sendEmailCode(e)} />
      <PasswordField value={password} onChange={setPassword} />
      <Actions label="Change email" busy={busy} err={err} onGo={() => void go()} />
    </>
  );
}

export function ChangePhoneModal() {
  const user = useSession((s) => s.user);
  const [phone, setPhone] = useState<PhoneOtpValue>(emptyPhone);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const go = async () => {
    setErr('');
    if (PHONE_OTP) {
      if (!phone.sentTo || phone.sentTo !== phone.cc + phone.mobile) return setErr('Send the code to your new number first.');
      if (!/^\d{6}$/.test(phone.otp)) return setErr('Enter the 6 digit code from the SMS.');
    } else {
      const wrong = phoneNumberError(phone);
      if (wrong) return setErr(wrong);
    }
    if (!password) return setErr('Enter your current password.');
    setBusy(true);
    const j = await accountService.verifyPhone(phone.cc, phone.mobile, PHONE_OTP ? phone.otp : undefined, password);
    setBusy(false);
    if (j.code !== 1 || !j.data) return setErr(errMsg(j));
    useSession.getState().setUser(j.data.user);
    closeModal();
    toast('Phone number changed.');
  };

  return (
    <>
      <h2>
        Change your <em>phone</em>
      </h2>
      <div className="ss">
        Now: {user?.country_code} {user?.mobile_number}.{PHONE_OTP ? ' We send an SMS code to the new number.' : ''}
      </div>
      <PhoneOtpField value={phone} onChange={setPhone} label="New phone" send={(cc, m) => accountService.sendPhoneCode(cc, m)} />
      <PasswordField value={password} onChange={setPassword} />
      <Actions label="Change phone" busy={busy} err={err} onGo={() => void go()} />
    </>
  );
}

export function DeleteAccountModal() {
  const role = useSession((s) => s.role);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const go = async () => {
    setErr('');
    if (!password) return setErr('Enter your password to delete your account.');
    setBusy(true);
    const j = await accountService.deleteAccount(password);
    setBusy(false);
    if (j.code !== 1) return setErr(errMsg(j));
    closeModal();
    logout();
    toast('Your account has been deleted.');
  };

  return (
    <>
      <h2>
        Delete your <em>account</em>?
      </h2>
      <div className="ss">This cannot be undone.</div>
      <div className="lbl">What is removed now</div>
      <p>
        {role === 'candidate'
          ? 'Your profile card, your verification documents and your job applications.'
          : 'Your verification documents, and every job you posted is closed.'}{' '}
        You are logged out on every device.
      </p>
      <div className="lbl">Want the other side?</div>
      <p>The app has no switch between recruiter and job seeker. Delete this account and open a new one with the same email.</p>
      <PasswordField value={password} onChange={setPassword} />
      <Actions label="Delete my account" busy={busy} err={err} onGo={() => void go()} danger />
    </>
  );
}
