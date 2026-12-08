/* =========================================================
   CODIFY — SIGN IN SCRIPT
   Real client-side auth backed by localStorage. Accounts and
   sessions created here are the same store index.html reads,
   so whatever you sign in with shows up as real dashboard data.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* ==================== ACCOUNT STORE ==================== */
  const DB_KEY = 'codify_db_v1';
  const SESSION_KEY = 'codify_session_v1';

  function loadDB() {
    try { return JSON.parse(localStorage.getItem(DB_KEY)) || { users: {} }; }
    catch (e) { return { users: {} }; }
  }
  function saveDB(db) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) {}
  }
  function setSession(email) {
    try { localStorage.setItem(SESSION_KEY, email); } catch (e) {}
  }
  function seededActivity(seed) {
    let s = seed || 1;
    const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    return Array.from({ length: 130 }, () => Math.floor(rand() * 5));
  }
  function seedDemoUser(db) {
    if (db.users['demo@codify.dev']) return db;
    db.users['demo@codify.dev'] = {
      email: 'demo@codify.dev',
      password: 'codify123',
      name: 'Jordan Silva',
      joined: '2025-11-02',
      stats: { solved: 127, easy: 74, medium: 41, hard: 12, streak: 12 },
      solvedIds: [1, 2, 5, 7],
      submissions: [
        { problem: 'Two Sum',           language: 'Java',       status: 'Accepted',     runtime: '42 ms', date: 'Aug 18' },
        { problem: 'Climbing Stairs',   language: 'Python',     status: 'Accepted',     runtime: '61 ms', date: 'Aug 17' },
        { problem: 'Merge Intervals',   language: 'Java',       status: 'Wrong Answer', runtime: '—',     date: 'Aug 16' },
        { problem: 'LRU Cache',         language: 'C++',        status: 'Accepted',     runtime: '18 ms', date: 'Aug 14' },
        { problem: 'Valid Parentheses', language: 'JavaScript', status: 'Accepted',     runtime: '77 ms', date: 'Aug 12' },
      ],
      activity: seededActivity(127),
    };
    saveDB(db);
    return db;
  }

  const db = seedDemoUser(loadDB());

  /* ==================== TABS ==================== */
  const tabSignIn = document.getElementById('tabSignIn');
  const tabSignUp = document.getElementById('tabSignUp');
  const tabIndicator = document.getElementById('tabIndicator');
  const panelSignIn = document.getElementById('panelSignIn');
  const panelSignUp = document.getElementById('panelSignUp');
  const goToSignUp = document.getElementById('goToSignUp');
  const goToSignIn = document.getElementById('goToSignIn');

  function showSignIn() {
    tabSignIn.classList.add('is-active'); tabSignIn.setAttribute('aria-selected', 'true');
    tabSignUp.classList.remove('is-active'); tabSignUp.setAttribute('aria-selected', 'false');
    tabIndicator.classList.remove('pos-right');
    panelSignIn.hidden = false;
    panelSignUp.hidden = true;
  }
  function showSignUp() {
    tabSignUp.classList.add('is-active'); tabSignUp.setAttribute('aria-selected', 'true');
    tabSignIn.classList.remove('is-active'); tabSignIn.setAttribute('aria-selected', 'false');
    tabIndicator.classList.add('pos-right');
    panelSignUp.hidden = false;
    panelSignIn.hidden = true;
  }

  tabSignIn.addEventListener('click', showSignIn);
  tabSignUp.addEventListener('click', showSignUp);
  goToSignUp.addEventListener('click', showSignUp);
  goToSignIn.addEventListener('click', showSignIn);

  /* ==================== SIGN IN ==================== */
  const signinForm = document.getElementById('panelSignIn');
  const signinEmail = document.getElementById('signinEmail');
  const signinPassword = document.getElementById('signinPassword');
  const signinError = document.getElementById('signinError');
  const signinSubmit = document.getElementById('signinSubmit');

  function showError(el, message) {
    el.textContent = message;
    el.hidden = false;
  }
  function hideError(el) {
    el.hidden = true;
  }

  signinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    hideError(signinError);
    signinEmail.classList.remove('has-error');
    signinPassword.classList.remove('has-error');

    const email = signinEmail.value.trim().toLowerCase();
    const password = signinPassword.value;

    if (!email || !password) {
      showError(signinError, 'Enter your email and password to continue.');
      return;
    }

    const user = db.users[email];
    if (!user || user.password !== password) {
      showError(signinError, 'Incorrect email or password.');
      signinEmail.classList.add('has-error');
      signinPassword.classList.add('has-error');
      return;
    }

    setBusy(signinSubmit, 'Signing in…');
    setTimeout(() => {
      setSession(email);
      const payload = encodeURIComponent(JSON.stringify(user));
      window.location.href = `index.html?session=${encodeURIComponent(email)}&user=${payload}`;
    }, 550);
  });

  /* ==================== SIGN UP ==================== */
  const signupForm = document.getElementById('panelSignUp');
  const signupName = document.getElementById('signupName');
  const signupEmail = document.getElementById('signupEmail');
  const signupPassword = document.getElementById('signupPassword');
  const signupConfirm = document.getElementById('signupConfirm');
  const signupError = document.getElementById('signupError');
  const signupSubmit = document.getElementById('signupSubmit');

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    hideError(signupError);
    [signupName, signupEmail, signupPassword, signupConfirm].forEach(f => f.classList.remove('has-error'));

    const name = signupName.value.trim();
    const email = signupEmail.value.trim().toLowerCase();
    const password = signupPassword.value;
    const confirm = signupConfirm.value;

    if (!name || !email || !password || !confirm) {
      showError(signupError, 'Fill in every field to create your account.');
      return;
    }
    if (!EMAIL_RE.test(email)) {
      showError(signupError, 'Enter a valid email address.');
      signupEmail.classList.add('has-error');
      return;
    }
    if (password.length < 6) {
      showError(signupError, 'Password must be at least 6 characters.');
      signupPassword.classList.add('has-error');
      return;
    }
    if (password !== confirm) {
      showError(signupError, 'Passwords do not match.');
      signupPassword.classList.add('has-error');
      signupConfirm.classList.add('has-error');
      return;
    }
    if (db.users[email]) {
      showError(signupError, 'An account with this email already exists.');
      signupEmail.classList.add('has-error');
      return;
    }

    db.users[email] = {
      email,
      password,
      name,
      joined: new Date().toISOString().slice(0, 10),
      stats: { solved: 0, easy: 0, medium: 0, hard: 0, streak: 0 },
      solvedIds: [],
      submissions: [],
      activity: new Array(130).fill(0),
    };
    saveDB(db);

    setBusy(signupSubmit, 'Creating account…');
    setTimeout(() => {
      setSession(email);
      const payload = encodeURIComponent(JSON.stringify(db.users[email]));
      window.location.href = `index.html?session=${encodeURIComponent(email)}&user=${payload}`;
    }, 550);
  });

  function setBusy(button, label) {
    button.disabled = true;
    button.querySelector('.btn-label').textContent = label;
  }

});
