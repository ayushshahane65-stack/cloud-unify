/* ===================================================
   CloudUnify — Login Page Logic
   =================================================== */

// ─── Redirect if already logged in ───────────────

(function checkAuth() {
  const token = localStorage.getItem('cu_token');
  const API_BASE = '';
  if (token) {
    // Verify token is still valid
    fetch(`${API_BASE}/api/auth/me`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => {
      if (res.ok) {
        window.location.href = 'index.html';
      } else {
        localStorage.removeItem('cu_token');
        localStorage.removeItem('cu_user');
      }
    })
    .catch(() => {
      // Token invalid or server down, stay on login
      localStorage.removeItem('cu_token');
      localStorage.removeItem('cu_user');
    });
  }
})();

// ─── Form Switching ──────────────────────────────

function switchForm(target, event) {
  if (event) event.preventDefault();

  document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
  const targetForm = document.getElementById(`form-${target}`);
  if (targetForm) {
    targetForm.classList.add('active');
  }

  // Clear messages
  clearMessages();
  clearErrors();
}

function showForgotPassword(event) {
  if (event) event.preventDefault();
  switchForm('forgot', event);
}

// ─── Login Handler ───────────────────────────────

async function handleLogin(event) {
  event.preventDefault();
  clearErrors();
  clearMessages();

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  // Client-side validation
  let hasError = false;

  if (!email) {
    showFieldError('login-email', 'Please enter your email');
    hasError = true;
  } else if (!isValidEmail(email)) {
    showFieldError('login-email', 'Please enter a valid email');
    hasError = true;
  }

  if (!password) {
    showFieldError('login-password', 'Please enter your password');
    hasError = true;
  }

  if (hasError) return;

  // Submit
  const btn = document.getElementById('btn-login');
  setButtonLoading(btn, true);

  const API_BASE = '';
  try {
    const resp = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await resp.json();

    if (data.success) {
      showMessage('login-message', 'success', '✓ ' + data.message + ' Redirecting...');
      localStorage.setItem('cu_token', data.token);
      localStorage.setItem('cu_user', JSON.stringify(data.user));

      // Smooth redirect
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 800);
    } else {
      showMessage('login-message', 'error', data.message);
      setButtonLoading(btn, false);
    }
  } catch (err) {
    showMessage('login-message', 'error', 'Connection error. Please try again.');
    setButtonLoading(btn, false);
  }
}

// ─── Signup Handler ──────────────────────────────

async function handleSignup(event) {
  event.preventDefault();
  clearErrors();
  clearMessages();

  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;

  // Client-side validation
  let hasError = false;

  if (!name || name.length < 2) {
    showFieldError('signup-name', 'Please enter your full name');
    hasError = true;
  }

  if (!email) {
    showFieldError('signup-email', 'Please enter your email');
    hasError = true;
  } else if (!isValidEmail(email)) {
    showFieldError('signup-email', 'Please enter a valid email');
    hasError = true;
  }

  if (!password) {
    showFieldError('signup-password', 'Please enter a password');
    hasError = true;
  } else if (password.length < 6) {
    showFieldError('signup-password', 'Password must be at least 6 characters');
    hasError = true;
  }

  if (hasError) return;

  // Submit
  const btn = document.getElementById('btn-signup');
  setButtonLoading(btn, true);

  const API_BASE = '';
  try {
    const resp = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await resp.json();

    if (data.success) {
      showMessage('signup-message', 'success', '✓ ' + data.message + ' Redirecting...');
      localStorage.setItem('cu_token', data.token);
      localStorage.setItem('cu_user', JSON.stringify(data.user));

      setTimeout(() => {
        window.location.href = 'index.html';
      }, 800);
    } else {
      showMessage('signup-message', 'error', data.message);
      setButtonLoading(btn, false);
    }
  } catch (err) {
    showMessage('signup-message', 'error', 'Connection error. Please try again.');
    setButtonLoading(btn, false);
  }
}

// ─── Forgot Password Handler ────────────────────

async function handleForgotPassword(event) {
  event.preventDefault();
  clearErrors();
  clearMessages();

  const email = document.getElementById('forgot-email').value.trim();

  if (!email) {
    showFieldError('forgot-email', 'Please enter your email');
    return;
  }

  if (!isValidEmail(email)) {
    showFieldError('forgot-email', 'Please enter a valid email');
    return;
  }

  const btn = document.getElementById('btn-forgot');
  setButtonLoading(btn, true);

  const API_BASE = '';
  try {
    const resp = await fetch(`${API_BASE}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });

    const data = await resp.json();

    showMessage('forgot-message', 'success', data.message);
    setButtonLoading(btn, false);
  } catch (err) {
    showMessage('forgot-message', 'error', 'Connection error. Please try again.');
    setButtonLoading(btn, false);
  }
}

// ─── Password Strength ──────────────────────────

function updatePasswordStrength(password) {
  const container = document.getElementById('password-strength');
  const label = document.getElementById('strength-label');
  const bars = [
    document.getElementById('str-bar-1'),
    document.getElementById('str-bar-2'),
    document.getElementById('str-bar-3'),
    document.getElementById('str-bar-4'),
  ];

  if (!password) {
    container.classList.remove('visible');
    bars.forEach(b => b.className = 'strength-bar');
    label.textContent = '';
    label.className = 'strength-label';
    return;
  }

  container.classList.add('visible');

  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  let level, levelText;
  if (score <= 1) { level = 'weak'; levelText = 'Weak'; }
  else if (score === 2) { level = 'fair'; levelText = 'Fair'; }
  else if (score === 3) { level = 'good'; levelText = 'Good'; }
  else { level = 'strong'; levelText = 'Strong'; }

  bars.forEach((bar, i) => {
    if (i < (level === 'weak' ? 1 : level === 'fair' ? 2 : level === 'good' ? 3 : 4)) {
      bar.className = `strength-bar ${level}`;
    } else {
      bar.className = 'strength-bar';
    }
  });

  label.textContent = levelText;
  label.className = `strength-label ${level}`;
}

// ─── Toggle Password Visibility ─────────────────

function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;

  if (input.type === 'password') {
    input.type = 'text';
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
  } else {
    input.type = 'password';
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  }
}

// ─── Helpers ─────────────────────────────────────

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showFieldError(fieldId, message) {
  const group = document.getElementById(`${fieldId}-group`);
  const errorEl = document.getElementById(`${fieldId}-error`);
  if (group) group.classList.add('error');
  if (errorEl) errorEl.textContent = message;
}

function clearErrors() {
  document.querySelectorAll('.form-group').forEach(g => g.classList.remove('error'));
  document.querySelectorAll('.field-error').forEach(e => e.textContent = '');
}

function showMessage(elementId, type, text) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.className = `auth-message ${type}`;
  el.textContent = text;
}

function clearMessages() {
  document.querySelectorAll('.auth-message').forEach(el => {
    el.className = 'auth-message';
    el.textContent = '';
  });
}

function setButtonLoading(btn, loading) {
  if (!btn) return;
  if (loading) {
    btn.classList.add('loading');
    btn.disabled = true;
  } else {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}
