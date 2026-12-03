const en = {
	// General
	rest_keywords_success: "Success!",
	rest_keywords_error: "An error occurred",
	rest_keywords_unauthorized: "Unauthorized",
	rest_keywords_forbidden: "You do not have permission to perform this action",
	rest_keywords_required_fields_missing: "Required fields are missing",
	rest_invalid_request_payload: "Invalid request data",
	rest_invalid_file: "Invalid file. Please check the file type and size",
	rest_no_data_found: "No data found",
	rest_route_not_found: "This API does not exist",

	// Token / session
	rest_token_missing: "Token missing",
	Token_expired_Please_login_again: "Token expired. Please login again",
	Invalid_token: "Invalid token",
	You_Are_Not_Logged_In: "You are not logged in",

	// Sign up
	rest_email_already_exists: "Email already exists. Please try with a different email",
	rest_user_mobile_already_exists: "Mobile number is already registered. Please login",
	rest_signup_otp_sent: "OTP sent to your email. Please verify to continue",
	rest_user_not_found: "User not found",
	rest_signup_successful: "Account created successfully",
	rest_account_inactive: "Your account is not active. Please contact support",

	// Login / logout
	rest_login_successful: "Login successful",
	rest_invalid_login_credentials: "Invalid email or password",
	rest_user_mobile_not_found: "Mobile number is not registered",
	rest_already_logged_out: "You are already logged out",
	rest_logout_successful: "Logout successful",

	// Edit profile / change password
	rest_profile_updated_successfully: "Profile updated successfully",
	rest_email_change_otp_sent: "OTP sent to your new email. Your email will change after you verify it",
	rest_email_updated_successfully: "Email updated successfully",
	rest_old_password_incorrect: "Current password is incorrect",
	rest_password_changed_successfully: "Password changed successfully",

	// OTP
	rest_otp_mail_failed: "We couldn't send the OTP email right now. Please try again in a few minutes",
	rest_user_email_not_found: "This email is not registered",
	rest_keywords_otp_sent: "OTP sent successfully",
	rest_otp_wait_before_resend: "Please wait before requesting a new OTP",
	rest_otp_limit_reached: "Too many codes were requested. Please try again in an hour",
	rest_sms_failed: "We couldn't send the SMS right now. Please try again in a few minutes",
	rest_too_many_requests: "Too many attempts. Please wait a few minutes and try again",
	rest_invalid_otp: "Invalid OTP",
	rest_expired_otp: "OTP has expired. Please request a new one",
	rest_otp_attempts_exceeded: "Too many wrong attempts. Please request a new OTP",

	// Onboarding / verification
	rest_account_exists_login: "You already have an account. Log in to continue where you left off",
	rest_login_locked: "Too many wrong passwords. Please try again in 15 minutes",
	rest_documents_uploaded: "Documents received",
	rest_onboarding_saved: "Saved",
	rest_identity_verified: "Identity verified",
	rest_identity_unavailable: "Identity verification is not available yet. Please try again later",
	rest_verification_submitted: "Submitted. You can use rôle. while we check your documents (up to 7 days)",
	rest_verification_incomplete: "Please finish every step before you submit",
	rest_verification_locked: "Your verification is complete and can no longer be changed",
	rest_step_locked: "Please finish the previous step first",
	rest_step_not_available: "This step is not available for your account right now",
	rest_client_email_own: "Enter your client's email, not your own",
	rest_file_required: "Please choose a file to upload",
	rest_doc_type_required: "Please choose the document type",
	rest_file_type_not_allowed: "This file type is not allowed, or the file is not what its name says. Upload the original document",
	rest_file_too_large: "The file is too large",
	rest_too_many_files: "Too many files for this step",
	rest_file_duplicate: "The same file was added twice. Each document must be a different file",
	rest_file_used_for_other_step: "This file was already uploaded for another step. Each step needs its own document",

	// Recruiter verification
	rest_business_type_required: "Please choose the type of business",
	rest_company_documents_count: "Upload 1 registration document for an OPC or a founder, and 2 for a Pvt Ltd or LLP",
	rest_domain_free_mail: "Use your own company domain, not a free mail service",
	rest_domain_not_live: "We could not find this domain online. Check the spelling and that your site is live",
	rest_domain_verified: "Your domain is live",
	rest_work_email_domain: "Use an email address on your company domain",
	rest_work_email_used: "This work email is already used by another account",
	rest_email_code_sent: "Code sent to your work email",
	rest_work_email_verified: "Work email confirmed",
	rest_mail_failed: "We couldn't send the email right now. Please try again in a few minutes",
	rest_stage_required: "Complete Stage 1 to enter the app",
	rest_entered_app: "Welcome to rôle.",

	// Jobs
	rest_verification_required: "Please complete your verification first",
	rest_verification_failed: "We could not verify your documents, so your account can no longer use rôle.",
	rest_job_applied: "Application sent",
	rest_already_applied: "You have already applied for this job",
	rest_job_posted: "Job posted",
	rest_job_limit_reached: "You have reached the job listing limit of your stage. Complete the next stage to post more",

	// Profile card
	rest_profile_saved: "Profile saved",
	rest_profile_build_not_allowed: "Your profile can be built from your documents only right after verification",
	rest_profile_no_readable_documents: "We couldn't read the text in your resume (scanned PDFs can't be read). Please fill in your card yourself",
	rest_profile_no_resume_found: "We couldn't find a resume in your documents. Please fill in your card yourself",
	rest_profile_build_failed: "We couldn't build your card right now. Please try again, or fill it in yourself",
	rest_profile_not_allowed: "Please complete your verification before you set up your profile",

	// Sign-up email code, password reset, account (change email / phone, delete)
	rest_signup_email_code_sent: "Code sent to your email",
	rest_reset_code_sent: "If an account uses this email, we have sent a code to it",
	rest_password_reset: "Your password has been reset. Please log in with your new password",
	rest_email_same: "This is already your email",
	rest_mobile_same: "This is already your mobile number",
	rest_mobile_updated_successfully: "Mobile number updated successfully",
	rest_account_deleted: "Your account has been deleted",
};

export default en;
