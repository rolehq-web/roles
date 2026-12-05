const hi = {
	// General
	rest_keywords_success: "सफल!",
	rest_keywords_error: "एक त्रुटि हुई",
	rest_keywords_unauthorized: "अनधिकृत",
	rest_keywords_forbidden: "आपको यह कार्य करने की अनुमति नहीं है",
	rest_keywords_required_fields_missing: "आवश्यक फ़ील्ड गायब हैं",
	rest_invalid_request_payload: "अमान्य अनुरोध डेटा",
	rest_invalid_file: "अमान्य फ़ाइल। कृपया फ़ाइल का प्रकार और आकार जाँचें",
	rest_no_data_found: "कोई डेटा नहीं मिला",
	rest_route_not_found: "यह API मौजूद नहीं है",

	// Token / session
	rest_token_missing: "टोकन नहीं मिला",
	Token_expired_Please_login_again: "टोकन की समय-सीमा समाप्त हो गई है। कृपया फिर से लॉगिन करें",
	Invalid_token: "अमान्य टोकन",
	You_Are_Not_Logged_In: "आप लॉगिन नहीं हैं",

	// Sign up
	rest_email_already_exists: "ईमेल पहले से मौजूद है। कृपया दूसरा ईमेल आज़माएँ",
	rest_user_mobile_already_exists: "मोबाइल नंबर पहले से पंजीकृत है। कृपया लॉगिन करें",
	rest_signup_otp_sent: "आपके ईमेल पर OTP भेजा गया है। आगे बढ़ने के लिए कृपया सत्यापित करें",
	rest_user_not_found: "उपयोगकर्ता नहीं मिला",
	rest_signup_successful: "खाता सफलतापूर्वक बनाया गया",
	rest_account_inactive: "आपका खाता सक्रिय नहीं है। कृपया सहायता से संपर्क करें",

	// Login / logout
	rest_login_successful: "लॉगिन सफल",
	rest_invalid_login_credentials: "अमान्य ईमेल या पासवर्ड",
	rest_user_mobile_not_found: "मोबाइल नंबर पंजीकृत नहीं है",
	rest_already_logged_out: "आप पहले ही लॉगआउट हो चुके हैं",
	rest_logout_successful: "लॉगआउट सफल",

	// Edit profile / change password
	rest_profile_updated_successfully: "प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई",
	rest_email_change_otp_sent: "आपके नए ईमेल पर OTP भेजा गया है। सत्यापित करने के बाद ही आपका ईमेल बदलेगा",
	rest_email_updated_successfully: "ईमेल सफलतापूर्वक अपडेट हो गया",
	rest_old_password_incorrect: "वर्तमान पासवर्ड गलत है",
	rest_password_changed_successfully: "पासवर्ड सफलतापूर्वक बदल गया",

	// OTP
	rest_otp_mail_failed: "अभी OTP ईमेल नहीं भेजा जा सका। कृपया कुछ मिनट बाद फिर से प्रयास करें",
	rest_user_email_not_found: "यह ईमेल पंजीकृत नहीं है",
	rest_keywords_otp_sent: "OTP सफलतापूर्वक भेजा गया",
	rest_otp_wait_before_resend: "नया OTP माँगने से पहले कृपया प्रतीक्षा करें",
	rest_otp_limit_reached: "बहुत अधिक कोड मांगे गए हैं। कृपया एक घंटे बाद फिर से प्रयास करें",
	rest_sms_failed: "हम अभी SMS नहीं भेज सके। कृपया कुछ मिनट बाद फिर से प्रयास करें",
	rest_too_many_requests: "बहुत अधिक प्रयास हो गए। कृपया कुछ मिनट रुककर फिर से कोशिश करें",
	rest_invalid_otp: "अमान्य OTP",
	rest_expired_otp: "OTP की समय-सीमा समाप्त हो गई है। कृपया नया OTP माँगें",
	rest_otp_attempts_exceeded: "बहुत अधिक गलत प्रयास। कृपया नया OTP माँगें",

	// Onboarding / verification
	rest_account_exists_login: "आपका खाता पहले से है। जहाँ छोड़ा था वहीं से जारी रखने के लिए लॉग इन करें",
	rest_login_locked: "बहुत अधिक गलत पासवर्ड। कृपया 15 मिनट बाद फिर से प्रयास करें",
	rest_documents_uploaded: "दस्तावेज़ प्राप्त हुए",
	rest_onboarding_saved: "सहेजा गया",
	rest_identity_verified: "पहचान सत्यापित हुई",
	rest_identity_unavailable: "पहचान सत्यापन अभी उपलब्ध नहीं है। कृपया बाद में प्रयास करें",
	rest_verification_submitted: "जमा हो गया। जब तक हम आपके दस्तावेज़ जाँचते हैं (7 दिनों तक), आप rôle. का उपयोग कर सकते हैं",
	rest_verification_incomplete: "जमा करने से पहले कृपया हर चरण पूरा करें",
	rest_verification_locked: "आपका सत्यापन पूरा हो चुका है और अब बदला नहीं जा सकता",
	rest_step_locked: "कृपया पहले पिछला चरण पूरा करें",
	rest_step_not_available: "यह चरण अभी आपके खाते के लिए उपलब्ध नहीं है",
	rest_client_email_own: "अपना नहीं, अपने क्लाइंट का ईमेल दर्ज करें",
	rest_file_required: "कृपया अपलोड करने के लिए एक फ़ाइल चुनें",
	rest_doc_type_required: "कृपया दस्तावेज़ का प्रकार चुनें",
	rest_file_type_not_allowed: "इस प्रकार की फ़ाइल की अनुमति नहीं है, या फ़ाइल वैसी नहीं है जैसा उसका नाम बताता है। मूल दस्तावेज़ अपलोड करें",
	rest_file_too_large: "फ़ाइल बहुत बड़ी है",
	rest_too_many_files: "इस चरण के लिए बहुत अधिक फ़ाइलें",
	rest_file_duplicate: "एक ही फ़ाइल दो बार जोड़ी गई है। हर दस्तावेज़ अलग फ़ाइल होना चाहिए",
	rest_file_used_for_other_step: "यह फ़ाइल पहले ही किसी अन्य चरण के लिए अपलोड की जा चुकी है। हर चरण के लिए अलग दस्तावेज़ चाहिए",

	// Recruiter verification
	rest_business_type_required: "कृपया व्यवसाय का प्रकार चुनें",
	rest_company_documents_count: "OPC या संस्थापक के लिए 1 पंजीकरण दस्तावेज़ और Pvt Ltd या LLP के लिए 2 अपलोड करें",
	rest_domain_free_mail: "मुफ़्त मेल सेवा नहीं, अपनी कंपनी का डोमेन उपयोग करें",
	rest_domain_not_live: "हमें यह डोमेन ऑनलाइन नहीं मिला। वर्तनी जाँचें और देखें कि आपकी साइट चालू है",
	rest_domain_verified: "आपका डोमेन चालू है",
	rest_work_email_domain: "अपनी कंपनी के डोमेन वाला ईमेल पता उपयोग करें",
	rest_work_email_used: "यह कार्य ईमेल पहले से किसी अन्य खाते द्वारा उपयोग किया जा रहा है",
	rest_email_code_sent: "कोड आपके कार्य ईमेल पर भेजा गया",
	rest_work_email_verified: "कार्य ईमेल की पुष्टि हुई",
	rest_mail_failed: "हम अभी ईमेल नहीं भेज सके। कृपया कुछ मिनट बाद फिर से प्रयास करें",
	rest_stage_required: "ऐप में जाने के लिए चरण 1 पूरा करें",
	rest_entered_app: "rôle. में आपका स्वागत है",

	// Jobs
	rest_verification_required: "कृपया पहले अपना सत्यापन पूरा करें",
	rest_verification_failed: "हम आपके दस्तावेज़ सत्यापित नहीं कर सके, इसलिए आपका खाता अब rôle. का उपयोग नहीं कर सकता",
	rest_job_applied: "आवेदन भेजा गया",
	rest_already_applied: "आप इस नौकरी के लिए पहले ही आवेदन कर चुके हैं",
	rest_job_posted: "नौकरी पोस्ट की गई",
	rest_job_limit_reached: "आप अपने चरण की नौकरी पोस्टिंग सीमा तक पहुँच गए हैं। और पोस्ट करने के लिए अगला चरण पूरा करें",

	// Profile card
	rest_profile_saved: "प्रोफ़ाइल सहेजी गई",
	rest_profile_build_not_allowed: "दस्तावेज़ों से प्रोफ़ाइल केवल सत्यापन के तुरंत बाद बनाई जा सकती है",
	rest_profile_no_readable_documents: "हम आपके रिज़्यूमे का टेक्स्ट नहीं पढ़ सके (स्कैन की गई PDF नहीं पढ़ी जा सकती)। कृपया अपना कार्ड स्वयं भरें",
	rest_profile_no_resume_found: "हमें आपके दस्तावेज़ों में रिज़्यूमे नहीं मिला। कृपया अपना कार्ड स्वयं भरें",
	rest_profile_build_failed: "हम अभी आपका कार्ड नहीं बना सके। कृपया फिर से प्रयास करें, या इसे स्वयं भरें",
	rest_profile_not_allowed: "प्रोफ़ाइल बनाने से पहले कृपया अपना सत्यापन पूरा करें",
	rest_profile_file_uploaded: "फ़ाइल अपलोड हो गई",
	rest_profile_file_not_found: "फ़ाइल नहीं मिली",

	// Resumes and Settings
	rest_resume_uploaded: "रिज़्यूमे अपलोड हो गया। अब यही आपका डिफ़ॉल्ट है",
	rest_resume_default_set: "डिफ़ॉल्ट रिज़्यूमे बदल गया",
	rest_resume_deleted: "रिज़्यूमे हटा दिया गया",
	rest_resume_not_found: "रिज़्यूमे नहीं मिला",
	rest_resume_limit: "आप 10 तक रिज़्यूमे रख सकते हैं। नया अपलोड करने के लिए एक हटाएँ",
	rest_resume_duplicate: "यह फ़ाइल आप पहले ही सहेज चुके हैं",
	rest_resume_upload_unavailable: "रिज़्यूमे अपलोड अभी चालू नहीं है। कृपया बाद में कोशिश करें",
	rest_resume_upload_invalid: "हम इस अपलोड की पुष्टि नहीं कर सके। कृपया फ़ाइल फिर से अपलोड करें",
	rest_ghost_mode_on: "घोस्ट मोड चालू है",
	rest_ghost_mode_off: "घोस्ट मोड बंद है",

	// Matching (Discover, requests, matches)
	rest_match_job_not_found: "यह जॉब अब खुली नहीं है",
	rest_match_candidate_not_found: "यह प्रोफ़ाइल अब उपलब्ध नहीं है",
	rest_match_profile_required: "रिक्वेस्ट भेजने से पहले अपना प्रोफ़ाइल कार्ड प्रकाशित करें",
	rest_request_sent: "रिक्वेस्ट भेज दी गई",
	rest_request_already_sent: "आप इस जॉब के लिए पहले ही रिक्वेस्ट भेज चुके हैं",
	rest_request_declined_before: "यह रिक्वेस्ट पहले मना की जा चुकी है",
	rest_match_exists: "इस जॉब के लिए आपका पहले ही मैच हो चुका है",
	rest_matched: "मैच हो गया",
	rest_request_not_found: "रिक्वेस्ट नहीं मिली",
	rest_request_expired: "इस रिक्वेस्ट की समय सीमा खत्म हो गई",
	rest_request_declined: "रिक्वेस्ट मना कर दी गई",
	rest_swipe_passed: "छोड़ दिया",
	rest_pass_undone: "आपके डेक में वापस आ गया",
	rest_match_not_found: "नहीं मिला",
	rest_match_no_resume: "इस जॉब सीकर का अभी कोई रिज़्यूमे नहीं है",

	// Chat
	rest_chat_not_found: "चैट नहीं मिली",
	rest_chat_closed: "यह चैट बंद है",
	rest_chat_sent: "भेज दिया",
	rest_chat_resume_candidates: "केवल जॉब सीकर रिज़्यूमे भेज सकते हैं",
	rest_chat_no_resume: "पहले रिज़्यूमे अपलोड करें (Account → Resumes), फिर उसे भेजें",

	// Reports
	rest_report_saved: "धन्यवाद। हमारी टीम हर रिपोर्ट की जाँच करती है",
	rest_report_target_not_found: "यह अकाउंट नहीं मिला",
	rest_report_self: "आप खुद को रिपोर्ट नहीं कर सकते",

	// Sign-up email code, password reset, account (change email / phone, delete)
	rest_signup_email_code_sent: "कोड आपके ईमेल पर भेजा गया",
	rest_reset_code_sent: "यदि इस ईमेल से कोई खाता है, तो हमने उस पर एक कोड भेजा है",
	rest_password_reset: "आपका पासवर्ड रीसेट हो गया है। कृपया नए पासवर्ड से लॉग इन करें",
	rest_email_same: "यह पहले से ही आपका ईमेल है",
	rest_mobile_same: "यह पहले से ही आपका मोबाइल नंबर है",
	rest_mobile_updated_successfully: "मोबाइल नंबर सफलतापूर्वक अपडेट हो गया",
	rest_account_deleted: "आपका खाता हटा दिया गया है",
};

export default hi;
