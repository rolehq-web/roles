/* Backend integration for the rôle. app (app.js).
   Loads after app.js and swaps the demo logic (login, signup, onboarding, jobs) for real API calls.
   Requests go to /api/v1/* on this Next.js server, which proxies them to the backend with the api-key. */
(function boot() {
  if (!window.SCREENS || !window.MODALS || !window.draw || !window.vok) return setTimeout(boot, 30);

  var BASE = '/api/v1';
  var TK = 'role_token', DU = 'role_device_uid';
  function getTok() { try { return localStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function setTok(t) { try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); } catch (e) {} }
  function deviceUid() {
    var d = '';
    try { d = localStorage.getItem(DU) || ''; } catch (e) {}
    if (!d) { d = 'web-' + Math.random().toString(36).slice(2) + Date.now().toString(36); try { localStorage.setItem(DU, d); } catch (e) {} }
    return d;
  }

  /* ---------- request helper ---------- */
  function api(method, path, body) {
    var h = { 'Accept-Language': 'en' }, t = getTok(), init = { method: method, headers: h, cache: 'no-store' };
    if (t) h.token = t;
    if (body instanceof FormData) init.body = body;
    else if (body !== undefined) { h['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }
    return fetch(BASE + path, init).then(function (r) {
      return r.json().catch(function () { return { code: 0, message: 'Unexpected server response (HTTP ' + r.status + ').' }; })
        .then(function (j) {
          if (r.status === 429) j = { code: 0, message: j.message || 'Too many requests. Try again in a minute.' };
          if (j.code === -1 && t) { setTok(''); signedIn = false; HIST = []; toast('Session expired.', 'Please log in again.'); go('login'); }
          return j;
        });
    }).catch(function () { return { code: 0, message: 'Could not reach the server. Check your connection.' }; });
  }
  window.roleApi = api;
  function errMsg(j) {
    if (j.code === 2 && j.data && typeof j.data === 'object') { var k = Object.keys(j.data); if (k.length) return j.data[k[0]]; }
    return j.message || 'Something went wrong.';
  }
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.lab = btn.textContent; btn.disabled = true; btn.textContent = label || 'Please wait…'; }
    else { btn.disabled = false; if (btn.dataset.lab) btn.textContent = btn.dataset.lab; }
  }

  /* ---------- onboarding status → screens ---------- */
  var STEP2KEY = {
    candidate: { institution: 'inst', full_time: { identity: 'w2', employment: 'w1', resume_docs: 'w3' }, freelancer: { identity: 'f3', client_attestation: 'f1', case_studies: 'f2' }, intern: { identity: 'i1', resume: 'i3' } },
    employer: { registered_company: { company_registration: 'co1', identity: 'co2' }, founder: { identity: 'fl1', company_registration: 'fl2', domain: 'fl3', work_email: 'fl4' } }
  };
  var S = window.ROLE_STATUS = { last: null };
  function applyStatus(st) {
    if (!st) return;
    S.last = st;
    if (st.role) R = st.role;
    ST.vdone = ST.vdone || {};
    var type = st.candidate_type || st.company_type, map = STEP2KEY[R] || {};
    (st.steps || []).forEach(function (s) {
      var k = s.key === 'institution' ? map.institution : (map[type] || {})[s.key];
      if (!k) return;
      if (s.status === 'submitted' || s.status === 'verified') ST.vdone[k] = 1; else delete ST.vdone[k];
    });
    if (st.face_match_accepted) ST.faceOk = true;
  }
  function screenFor(st) {
    var n = st && st.next_step;
    if (n === 'institution_verification') return 'c-inst';
    if (n === 'candidate_type') return 'c-type';
    if (n === 'candidate_verification') return ({ full_time: 'c-work', freelancer: 'c-free', intern: 'c-intern' })[st.candidate_type] || 'c-type';
    if (n === 'company_type') return 'e-type';
    if (n === 'company_verification') return ({ registered_company: 'e-co', founder: 'e-ladder' })[st.company_type] || 'e-type';
    if (n === 'build_profile') return 'c-choice';
    return 'discover'; // limited_access, active, waiting for review
  }
  function refreshStatus() {
    return api('GET', '/onboarding/status').then(function (j) { if (j.code === 1) applyStatus(j.data); return j; });
  }

  function afterAuth(d, welcome) {
    setTok(d.token);
    if (d.device_uid) try { localStorage.setItem(DU, d.device_uid); } catch (e) {}
    S.user = d.user || null;
    if (d.user) { R = d.user.role; ST.myEmail = d.user.email; }
    signedIn = true; HIST = [];
    refreshStatus().then(function (j) {
      var dest = screenFor(j.code === 1 ? j.data : d);
      go(dest);
      if (welcome) toast(welcome[0], welcome[1]);
      takePendingApply();
    });
  }

  /* ---------- login ---------- */
  window.finishLogin = function () {
    var e = $('loginEmail'), p = $('loginPassword');
    if (!e || !e.value.trim() || !p || !p.value) { toast('Enter your email and password to continue.'); return; }
    var btn = document.querySelector('#main .btn.clay'); busy(btn, 1, 'Logging in…');
    api('POST', '/auth/login', { email: e.value.trim().toLowerCase(), password: p.value, device_uid: deviceUid(), device_type: 'web' }).then(function (j) {
      busy(btn, 0);
      if (j.code !== 1) {
        if (j.data && j.data.retry_after_minutes) toast(j.message, 'Try again in ' + j.data.retry_after_minutes + ' min.');
        else toast(errMsg(j));
        return;
      }
      afterAuth(j.data, ['Welcome back.', 'You are signed in as a ' + (j.data.user.role === 'employer' ? 'recruiter.' : 'job seeker.')]);
    });
  };
  // Enter key submits login
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' && cur === 'login' && ev.target && (ev.target.id === 'loginEmail' || ev.target.id === 'loginPassword')) finishLogin();
  });

  /* ---------- signup ---------- */
  var SU = SCREENS['signup'];
  SCREENS['signup'] = function () {
    var ids = ['suName', 'suEmail', 'suPassword', 'suPhone', 'suOtp'], i = 0;
    return SU().replace("toast('Code sent by SMS.')", 'apiSendOtp(this)')
      .replace(/<input (?!type="checkbox")/g, function (m) { return ids[i] ? '<input id="' + ids[i++] + '" ' : m; })
      .replace('id="suPhone" placeholder="+91"', 'id="suPhone" placeholder="+91 9876543210" inputmode="tel"')
      .replace('id="suOtp" placeholder="6 digit code"', 'id="suOtp" placeholder="6 digit code" inputmode="numeric" maxlength="6"');
  };
  function readPhone() {
    var raw = (($('suPhone') || {}).value || '').replace(/[\s-]/g, ''), m = raw.match(/^\+(\d{1,4})(\d{6,14})$/);
    if (m) return { country_code: '+' + m[1], mobile_number: m[2] };
    var d = raw.replace(/\D/g, '');
    if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
    return { country_code: '+91', mobile_number: d };
  }
  var otpUntil = 0;
  window.apiSendOtp = function (btn) {
    var ph = readPhone();
    if (!/^\d{6,14}$/.test(ph.mobile_number)) { toast('Enter a valid mobile number.', 'For example +91 9876543210.'); return; }
    if (Date.now() < otpUntil) { toast('Please wait ' + Math.ceil((otpUntil - Date.now()) / 1000) + 's before resending.'); return; }
    busy(btn, 1, 'Sending…');
    api('POST', '/auth/send-otp', { country_code: ph.country_code, mobile_number: ph.mobile_number, purpose: 'signup' }).then(function (j) {
      busy(btn, 0);
      if (j.code !== 1) { toast(errMsg(j)); return; }
      otpUntil = Date.now() + ((j.data && j.data.resend_after_seconds) || 60) * 1000;
      toast('Code sent by SMS.', 'It is valid for ' + Math.round(((j.data && j.data.expires_in_seconds) || 300) / 60) + ' minutes.');
    });
  };
  window.finishSignup = function () {
    var g = function (id) { var e = $(id); return e ? e.value.trim() : ''; }, ph = readPhone(), emp = R === 'employer';
    var body = {
      role: emp ? 'employer' : 'candidate', full_name: g('suName'), email: g('suEmail').toLowerCase(), password: ($('suPassword') || {}).value || '',
      country_code: ph.country_code, mobile_number: ph.mobile_number, otp: g('suOtp'), is_adult: true, accept_terms: true,
      device_uid: deviceUid(), device_type: 'web'
    };
    if (!emp) body.accept_reference_check = true;
    if (!body.full_name || !body.email || !body.password || !body.mobile_number || !body.otp) { toast('Fill in every field, including the SMS code.'); return; }
    var btn = $('subtn'); busy(btn, 1, 'Creating account…');
    api('POST', '/auth/signup', body).then(function (j) {
      busy(btn, 0);
      if (j.code !== 1) { toast(errMsg(j)); return; }
      afterAuth(j.data, ['Account created.', 'Next: verification.']);
    });
  };

  /* ---------- logout ---------- */
  var LO = logout;
  window.logout = function () {
    setTok(''); S.last = null; S.user = null; ST.vdone = {}; APIJOBS.length = 0;
    try { localStorage.removeItem('role_verify_pending'); localStorage.removeItem('role_applied'); } catch (e) {}
    APPLIED.length = 0;
    LO(); loadJobs();
  };

  /* ---------- onboarding: type pickers ---------- */
  var TYPEOF = { 'c-work': 'full_time', 'c-free': 'freelancer', 'c-intern': 'intern', 'e-co': 'registered_company', 'e-ladder': 'founder' };
  window.pickOpt = function (g, d) {
    var t = TYPEOF[d]; if (!t) return go(d);
    var emp = g === 'e';
    api('POST', emp ? '/onboarding/company-type' : '/onboarding/candidate-type', emp ? { company_type: t } : { candidate_type: t }).then(function (j) {
      if (j.code !== 1) { toast(errMsg(j)); return; }
      applyStatus(j.data); go(d);
    });
  };

  /* ---------- onboarding: each verification step ---------- */
  var DOCSTEP = { inst: 'institution', w1: 'employment', w3: 'resume_docs', i3: 'resume', f2: 'case_studies', co1: 'company_registration', fl2: 'company_registration' };
  var IDK = ['w2', 'f3', 'i1', 'co2', 'fl1'];
  var DOCTYPE = { 'ID card': 'id_card', 'Bonafide letter': 'bonafide_letter', 'Graduation certificate': 'graduation_certificate' };
  var BIZ = { 'OPC': 'opc', 'Pvt Ltd': 'pvt_ltd', 'LLP': 'llp' };
  var VOK = vok;
  function dlgBtn() { return document.querySelector('#dlg .btn.clay'); }
  function stepDone(k, msg) {
    return function (j) {
      var b = dlgBtn(); busy(b, 0);
      if (j.code !== 1) {
        var m = errMsg(j);
        if (j.data && j.data.allowed_types) m += ' Allowed: ' + j.data.allowed_types.join(', ');
        return vfail(m);
      }
      applyStatus(j.data); VOK(k, msg);
    };
  }
  window.vok = function (k, msg) {
    var g = function (id) { var e = $(id); return e ? e.value : ''; }, b = dlgBtn();
    busy(b, 1, 'Uploading…');
    if (DOCSTEP[k]) {
      var fd = new FormData(), inps = [$('vff'), $('vff2')];
      if (k === 'co1' && g('vbt') === 'OPC') inps = [$('vff')];
      if (k === 'fl2') inps = [$('vff')];
      inps.forEach(function (i) { if (i && i.files) for (var n = 0; n < i.files.length; n++) fd.append('files', i.files[n]); });
      if (k === 'inst') fd.append('doc_type', DOCTYPE[g('vf1')] || 'id_card');
      if (k === 'co1') fd.append('business_type', BIZ[g('vbt')] || 'pvt_ltd');
      if (k === 'fl2') fd.append('business_type', 'opc');
      return api('POST', '/onboarding/documents/' + DOCSTEP[k], fd).then(stepDone(k, msg));
    }
    if (IDK.indexOf(k) >= 0) return api('POST', '/onboarding/identity', { accept_face_match: true }).then(stepDone(k, msg));
    if (k === 'f1') return api('POST', '/onboarding/client-attestation', { client_name: g('vf1').trim(), client_email: g('vf2').trim().toLowerCase() }).then(stepDone(k, msg));
    if (k === 'fl3') return api('POST', '/onboarding/domain', { domain: g('vf1').trim().toLowerCase() }).then(stepDone(k, msg));
    busy(b, 0); return VOK(k, msg);
  };
  // work email: real code by email instead of the demo code
  var VSUB = vSub;
  window.vSub = function (k) {
    if (k !== 'fl4') return VSUB(k);
    var o = ST.vf, v = (($('vf1') || {}).value || '').trim(), b = dlgBtn(), m;
    if (!o.step) {
      m = vEmailErr(v, 1); if (m) return vfail(m);
      busy(b, 1, 'Sending…');
      return api('POST', '/onboarding/work-email/send-code', { work_email: v.toLowerCase() }).then(function (j) {
        busy(b, 0);
        if (j.code !== 1) return vfail(errMsg(j));
        o.email = v.toLowerCase(); o.step = 1; modal('vf', 'fl4');
      });
    }
    if (!/^\d{6}$/.test(v)) return vfail('Enter all 6 digits.');
    busy(b, 1, 'Checking…');
    return api('POST', '/onboarding/work-email/verify', { work_email: o.email, otp: v }).then(stepDone('fl4', 'Work email confirmed'));
  };
  var MVF = MODALS.vf;
  MODALS.vf = function (k) {
    return MVF(k).replace(/<div class="note">Demo only\. The code is \d+\.<\/div>/, '')
      .replace(/<p class="muted"[^>]*>Demo number: [^<]*<\/p>/, '');
  };

  /* ---------- submit for review ---------- */
  var VSUBMIT = verifySubmitted;
  window.verifySubmitted = function () {
    var b = document.querySelector('#main .btn.clay[onclick="verifySubmitted()"]'); busy(b, 1, 'Submitting…');
    api('POST', '/onboarding/submit').then(function (j) {
      busy(b, 0);
      if (j.code !== 1) {
        var ms = j.data && j.data.missing_steps;
        toast(errMsg(j), ms && ms.length ? 'Missing: ' + ms.join(', ').replace(/_/g, ' ') : '');
        return;
      }
      applyStatus(j.data);
      if (j.data && j.data.next_step === 'build_profile') { go('c-choice'); return; }
      VSUBMIT();
    });
  };
  // founder: "enter app" with limited access
  window.apiEnterApp = function () {
    api('POST', '/onboarding/enter-app').then(function (j) { if (j.code !== 1) return toast(errMsg(j)); applyStatus(j.data); go('discover'); });
  };

  /* ---------- jobs from the backend ---------- */
  var APIJOBS = window.APIJOBS = [];
  var JT = { full_time: 'Full-time', part_time: 'Part-time', freelance: 'Freelance', internship: 'Internship' };
  var WM = { onsite: 'Onsite', remote: 'Remote', hybrid: 'Hybrid' };
  var COLORS = ['#B46D39', '#5B6B4E', '#3E5C76', '#8A4F7D', '#6B5B3E', '#2F6F6A'];
  function lpa(n) { return Math.round(n / 10000) / 10; }
  function payTxt(j) {
    var a = Number(j.salary_min) || 0, b = Number(j.salary_max) || 0;
    if (!a && !b) return 'Not disclosed';
    if (j.job_type === 'internship' && b && b < 600000) return '₹' + Math.round((a || b) / 12).toLocaleString('en-IN') + (b && a !== b ? '–' + Math.round(b / 12).toLocaleString('en-IN') : '') + ' / month';
    return '₹' + lpa(a || b) + (b && a !== b ? '–' + lpa(b) : '') + ' LPA';
  }
  function toJob(j, i) {
    var co = j.company_name || 'Company', ini = co.split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
    var intern = j.job_type === 'internship';
    return {
      key: 'api-' + j.id, apiId: j.id, coName: co, ini: ini, color: COLORS[j.id % COLORS.length], size: '', dept: JT[j.job_type] || 'Jobs',
      title: j.title, ind: JT[j.job_type] || 'Jobs', msme: 0, loc: (j.location || 'India').split(/[,(]/)[0].trim(), mode: WM[j.work_mode] || 'Onsite',
      skills: [], pay: payTxt(j), exp: intern ? 'Fresher' : 'Any', cats: intern ? [] : ['white'], desc: j.description || '', req: 'Not specified.',
      isNew: j.posted_at && Date.now() - new Date(j.posted_at).getTime() < 3 * 864e5, postedAt: j.posted_at
    };
  }
  function loadJobs() {
    var all = [], page = 1;
    (function next() {
      api('GET', '/jobs/guest?page=' + page + '&limit=50').then(function (j) {
        if (j.code !== 1 || !j.data) { finish(); return; }
        all = all.concat(j.data.jobs || []);
        var total = Number(j.data.pagination && j.data.pagination.total) || 0;
        if (all.length < total && page < 10 && (j.data.jobs || []).length) { page++; next(); } else finish();
      });
    })();
    function finish() { APIJOBS.length = 0; all.forEach(function (j, i) { APIJOBS.push(toJob(j, i)); }); draw(); }
  }
  window.roleLoadJobs = loadJobs;
  var LAJ = lpAllJobs;
  window.lpAllJobs = function () { return APIJOBS.slice(); }; // only jobs from the database (static demo jobs hidden)
  var JAGO = jAgo;
  window.jAgo = function (j, i) { if (j.postedAt) return fmtAgo(new Date(j.postedAt).getTime()); return JAGO(j, i); };

  /* ---------- apply ---------- */
  var APPLY = applyJob;
  window.applyJob = function (k) {
    if (String(k).indexOf('api-') !== 0) return APPLY(k);
    if (!signedIn || R !== 'candidate') return APPLY(k); // demo flow: stores pending apply, goes to signup
    if (isApplied(k)) { toast('You already applied to this job.'); return; }
    var id = k.slice(4);
    api('POST', '/jobs/' + id + '/apply').then(function (j) {
      if (j.code === 1) { recApply(k); closeModal(); var jb = lpFindJob(k); toast('Applied to ' + (jb ? jb.title : 'the job') + '.', 'You can track it in Jobs → Applied.'); draw(); return; }
      if (j.data && j.data.next_step) { closeModal(); applyStatus(j.data); toast(errMsg(j), 'Finish your verification to apply.'); go(screenFor(j.data)); return; }
      if (/already/i.test(j.message || '')) recApply(k);
      toast(errMsg(j)); draw();
    });
  };
  window.takePendingApply = function () {
    if (!signedIn || R !== 'candidate') return;
    var k = null; try { k = localStorage.getItem('role_pending_apply'); localStorage.removeItem('role_pending_apply'); } catch (e) {}
    if (k) setTimeout(function () { applyJob(k); }, 400);
  };

  /* ---------- post a job (recruiter) ---------- */
  function jobType(y) { y = y.toLowerCase(); return /intern/.test(y) ? 'internship' : /part/.test(y) ? 'part_time' : /freelan|contract/.test(y) ? 'freelance' : 'full_time'; }
  function workMode(l) { return /remote/i.test(l) ? 'remote' : /hybrid/i.test(l) ? 'hybrid' : 'onsite'; }
  var SAVEJOB = saveJob;
  window.saveJob = function () {
    if (ST.editJob != null) return SAVEJOB(); // editing: no update API yet, kept local
    var g = function (id) { return (($(id) || {}).value || '').trim(); }, t = g('pjT'), y = g('pjY'), l = g('pjL'), p = g('pjP'), d = g('pjD'), x = g('pjE');
    var err = $('pjErr'), fail = function (m) { err.textContent = m; err.style.display = 'block'; };
    if (!t || !y || !l || !p || !d) return fail('Fill in all fields marked *.');
    var desc = d + (x ? '\n\nWhat is expected:\n' + x : '');
    if (desc.length < 10) return fail('Describe the rôle in at least 10 characters.');
    var body = {
      title: t, company_name: (S.user && S.user.full_name) ? (myCo().name || S.user.full_name) : myCo().name,
      location: l.replace(/\s*·?\s*(remote|hybrid|onsite)\s*/ig, ' ').trim() || l, job_type: jobType(y), work_mode: workMode(l), description: desc
    };
    var sal = jSal(p.replace(/lpa/i, 'LPA'));
    if (sal) { body.salary_min = Math.round(sal[0] * 100000); body.salary_max = Math.round(sal[1] * 100000); }
    var btn = document.querySelector('#main .btn.clay[onclick="saveJob()"]'); busy(btn, 1, 'Posting…');
    api('POST', '/jobs', body).then(function (j) {
      busy(btn, 0);
      if (j.code !== 1) {
        if (j.data && j.data.job_listings != null) return fail(j.message + ' (limit: ' + j.data.job_listings + ')');
        if (j.data && j.data.next_step) { applyStatus(j.data); return fail(errMsg(j) + ' Finish your verification first.'); }
        return fail(errMsg(j));
      }
      SAVEJOB(); // keeps the local list for the recruiter's Jobs screen
      loadJobs();
    });
  };

  /* ---------- pagination for the jobs list (10 per page) ---------- */
  var PER = 10; ST.jpage = 1;
  if (!document.getElementById('jpg-css')) {
    var cs = document.createElement('style'); cs.id = 'jpg-css';
    cs.textContent = '.jpager{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;margin:24px 0 8px}' +
      '.jpager button{min-width:40px;height:40px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#ddd);background:#fff;color:#1f2937;font:inherit;font-weight:600;cursor:pointer}' +
      '.jpager button.on{background:var(--clay,#B46D39);border-color:var(--clay,#B46D39);color:#fff}' +
      '.jpager button:disabled{opacity:.45;cursor:default}.jpager span{color:var(--on-ink-3,#999);padding:0 4px}';
    document.head.appendChild(cs);
  }
  // lists that get pages: [container, item selector, items per page, state key]
  var PAGED = { jobs: ['#jlist', ':scope > .jr', PER, 'jpage'], cos: ['.cogrid', ':scope > .cocard', 12, 'copage'] };
  ST.copage = 1;
  function pageOne(key) {
    var c = PAGED[key], b = document.querySelector(c[0]); if (!b) return;
    var old = b.parentNode.querySelector('.jpager[data-k="' + key + '"]'); if (old) old.remove();
    var rows = [].slice.call(b.querySelectorAll(c[1])), per = c[2], pages = Math.ceil(rows.length / per);
    if (ST[c[3]] > pages) ST[c[3]] = Math.max(1, pages);
    var p = ST[c[3]] || 1;
    rows.forEach(function (r, i) { r.style.display = (i >= (p - 1) * per && i < p * per) ? '' : 'none'; });
    if (pages < 2) return;
    var nums = [], i, btn = function (n, label, extra) { return '<button ' + (extra || '') + ' onclick="jPage(' + n + ',\'' + key + '\')">' + label + '</button>'; };
    for (i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - p) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
    b.insertAdjacentHTML('afterend', '<div class="jpager" data-k="' + key + '">' + btn(p - 1, '‹ Prev', p === 1 ? 'disabled' : '') +
      nums.map(function (n) { return n === '…' ? '<span>…</span>' : btn(n, n, n === p ? 'class="on"' : ''); }).join('') +
      btn(p + 1, 'Next ›', p === pages ? 'disabled' : '') + '</div>');
  }
  function paginate() { pageOne('jobs'); pageOne('cos'); }
  window.jPage = function (n, key) {
    key = key || 'jobs'; var c = PAGED[key]; ST[c[3]] = n; pageOne(key);
    var b = document.querySelector(c[0]); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  var JL = jList;
  window.jList = function () { ST.jpage = 1; JL.apply(this, arguments); paginate(); };
  var DR = draw;
  window.draw = function () { DR.apply(this, arguments); paginate(); };

  /* ---------- start ---------- */
  if (signedIn && !getTok()) { signedIn = false; cur = 'landing'; try { localStorage.removeItem('role_sess'); sessionStorage.removeItem('role_sess'); } catch (e) {} }
  if (getTok()) refreshStatus().then(function (j) {
    if (j.code !== 1) return;
    var dest = screenFor(j.data);
    if (dest !== 'discover' && !isOnb(cur)) go(dest); else draw();
  });
  loadJobs();
  draw();
})();
