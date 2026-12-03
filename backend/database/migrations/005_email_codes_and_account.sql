-- Run on an existing database (after 004):
--   psql -U postgres -d role_app -f database/migrations/005_email_codes_and_account.sql
-- (schema.sql already has these changes for new databases)

-- ---------- More one-time code purposes ----------
-- signup_email: the email code on the sign-up screen (both roles)
-- forgot_password: "Forgot password?" reset code (email)
-- email_change / phone_change: changing the account's email (code to the new address) or mobile number (SMS)
ALTER TABLE otp_codes DROP CONSTRAINT otp_codes_purpose_check;
ALTER TABLE otp_codes ADD CONSTRAINT otp_codes_purpose_check CHECK (purpose IN (
    'signup', 'signup_email', 'work_email', 'forgot_password', 'email_change', 'phone_change'));

-- users.email_verified_at already exists: from now on it is set at sign-up (email code) and when the email changes.
-- Accounts made before this have NULL: their email was never confirmed (forgot-password confirms it).
