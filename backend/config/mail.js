import constant from "./constant.js";

// Text typed by people goes into the HTML as text, never as markup
const escapeHtml = (text) => String(text ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// OTP email. otpType picks the title / intro text: signup (default), login, forgot_password, email_change, work_email
const createOtpMailTemplate = ({ userName = "there", otp, otpType = "signup" }) => {
  const appName = escapeHtml(process.env.APP_NAME || "App");
  userName = escapeHtml(userName);
  const titles = { forgot_password: "Password Reset", login: "Login Verification", email_change: "Email Verification", work_email: "Work Email Verification" };
  const title = titles[otpType] || "Signup Verification";
  const intros = {
    forgot_password: "Enter this code in the app to reset your password.",
    login: "Enter this code in the app to log in to your account.",
    email_change: "Enter this code in the app to confirm your new email address.",
    work_email: "Enter this code in the app to confirm your work email.",
  };
  const intro = intros[otpType] || "Enter this code in the app to verify your email and finish signing up.";
  const expireMinutes = constant.OTP_EXPIRY_MINUTES;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <title>${appName} OTP</title>
</head>
<body style="margin:0;padding:0;background:#F4F7FB;font-family:Arial,Helvetica,sans-serif;color:#1E2A36;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${title} OTP, valid for ${expireMinutes} minutes.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#F4F7FB" style="background:#F4F7FB;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#FFFFFF" style="max-width:520px;background:#FFFFFF;border:1px solid #DDE3EA;border-radius:12px;border-collapse:separate;">
          <tr>
            <td align="center" bgcolor="#1F4E79" style="background:#1F4E79;border-radius:11px 11px 0 0;border-bottom:3px solid #4A90D9;padding:22px 24px;font-size:20px;font-weight:700;color:#FFFFFF;">
              ${appName}
            </td>
          </tr>
          <tr>
            <td style="padding:28px 28px 0;font-size:20px;font-weight:700;color:#1E2A36;">${title}</td>
          </tr>
          <tr>
            <td style="padding:10px 28px 0;font-size:15px;line-height:1.6;color:#1E2A36;">
              Hello ${userName},<br />
              ${intro}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:24px 28px;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center" bgcolor="#F4F7FB" style="background:#F4F7FB;border:1px solid #C7D7EA;border-radius:10px;padding:14px 20px 14px 28px;font-size:32px;line-height:1.2;font-weight:700;letter-spacing:8px;color:#1F4E79;">
                    ${otp}
                  </td>
                </tr>
              </table>
              <div style="padding-top:12px;font-size:13px;color:#5F6B78;">
                Expires in <strong style="color:#1E2A36;">${expireMinutes} minutes</strong>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:0 28px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="border-top:1px solid #DDE3EA;padding-top:16px;font-size:13px;line-height:1.6;color:#5F6B78;">
                    <strong style="color:#1E2A36;">Never share this code</strong> with anyone, including ${appName} members or staff.
                    If you didn't request it, you can safely ignore this email.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;">
          <tr>
            <td align="center" style="padding:16px 12px 0;font-size:12px;line-height:1.5;color:#5F6B78;">
              This is an automated email from ${appName}. Please do not reply.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`.trim();
};

export { createOtpMailTemplate, escapeHtml };
