/* Game Master's Keep · Phase 4.1 authentication entry
   Neon Managed Better Auth. This file contains no database/admin secrets. */
const NEON_AUTH_URL = 'https://ep-ancient-hat-bdv9eakf.neonauth.c-8.us-east-2.aws.neon.tech/neondb/auth';

const $auth = (id) => document.getElementById(id);
let authClient;
let authMode = 'signin';
let pendingVerificationEmail = '';

function authMessage(message, kind = 'info') {
  const box = $auth('authMessage');
  if (!box) return;
  box.textContent = message;
  box.dataset.kind = kind;
  box.hidden = !message;
}

function showAuthMode(mode) {
  authMode = mode;
  const signup = mode === 'signup';
  $auth('authForm').hidden = false;
  $auth('authVerifyForm').hidden = true;
  $auth('authSwitchRow').hidden = false;
  $auth('authVerifyAccessRow').hidden = signup;
  $auth('authNameField').hidden = !signup;
  $auth('authSubmit').textContent = signup ? 'Create account' : 'Sign in';
  $auth('authModeTitle').textContent = signup ? 'Create your account' : 'Welcome back';
  $auth('authModeCopy').textContent = signup
    ? 'Register with your email address. Email verification is required.'
    : 'Sign in with the email address and password associated with your account.';
  $auth('authSwitchText').textContent = signup ? 'Already have an account?' : 'New to the Keep?';
  $auth('authSwitch').textContent = signup ? 'Sign in' : 'Create an account';
  $auth('authName').required = signup;
  authMessage('');
}

function showVerificationMode(email) {
  authMode = 'verify';
  pendingVerificationEmail = email;
  $auth('authForm').hidden = true;
  $auth('authVerifyForm').hidden = false;
  $auth('authSwitchRow').hidden = true;
  $auth('authVerifyAccessRow').hidden = true;
  $auth('authModeTitle').textContent = 'Verify your email';
  $auth('authModeCopy').textContent = 'Enter the six-digit code sent to your email address. The code expires after a short time.';
  $auth('authVerifyEmail').value = email;
  $auth('authOtp').value = '';
  authMessage('A verification code was sent to your email.');
  $auth('authOtp').focus();
}
let adminCheckGeneration = 0;

async function refreshAdminStatus(user) {
  const generation = ++adminCheckGeneration;

  document.body.classList.remove('gmk-admin');

  try {
    const token = await window.GMKAuth.getAccessToken();

    const response = await fetch(
      'https://br-wispy-forest-bd3vedg0-gmkapi.compute.c-8.us-east-2.aws.neon.tech/api/me',
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store'
      }
    );

    if (!response.ok) {
      throw new Error('Unable to verify membership.');
    }

    const data = await response.json();

    if (generation !== adminCheckGeneration) return null;
    if (data.user?.id !== user?.id) return null;

    return {
      isAdmin: data.user?.isAdmin === true,
      approvedMembership: data.user?.approvedMembership === true,
      membershipStatus: data.user?.membershipStatus
    };

  } catch {
    return null;
  }
}
const membershipViews = Object.freeze({
  pending: ['Membership Pending', 'Your journey awaits. An administrator must approve your membership.', 'Your membership is awaiting approval.', '⌛'],
  suspended: ['Membership Suspended', 'Your adventure has been temporarily interrupted.', 'Your access is suspended until an administrator restores it.', '⚠'],
  rejected: ['Membership Rejected', 'Your application for membership has been declined.', 'Contact an administrator if you believe this is an error.', '×'],
  banned: ['YOU SHALL NOT PASS!', "Congratulations! You've rolled a natural 1 on your membership saving throw.", 'Your membership has been banned indefinitely. Contact an administrator if you believe this is an error.', '⛔'],
  unknown: ['Membership Verification', 'Access to the Keep requires administrator approval.', 'Unable to verify membership. Please try again.', '?']
});

function clearMembershipTheme() {
  delete $auth('authGate').dataset.membership;
  $auth('authGate').querySelector('.auth-brand-mark').textContent = '✦';
}

function renderMembershipStatus(permissions) {
  const raw = permissions?.membershipStatus;
  const status = ['pending', 'suspended', 'rejected', 'banned'].includes(raw) ? raw : 'unknown';
  const [title, copy, message, mark] = membershipViews[status];
  const gate = $auth('authGate');
  gate.dataset.membership = status;
  gate.querySelector('.auth-brand-mark').textContent = mark;
  $auth('authModeTitle').textContent = title;
  $auth('authModeCopy').textContent = copy;
  $auth('authMembershipMessage').textContent = message;
}

async function unlockForSignedInUser(user) {
  document.body.classList.remove('gmk-authenticated', 'gmk-admin');
  $auth('authGate').hidden = false;

  const verification = refreshAdminStatus(user);
  const generation = adminCheckGeneration;
  const permissions = await verification;

  if (generation !== adminCheckGeneration) return;

  if (!permissions || !permissions.approvedMembership) {
    document.dispatchEvent(new CustomEvent('gmk:signed-out'));

    $auth('authForm').hidden = true;
    $auth('authVerifyForm').hidden = true;
    $auth('authSwitchRow').hidden = true;
    $auth('authVerifyAccessRow').hidden = true;
    $auth('authMembershipPanel').hidden = false;

    renderMembershipStatus(permissions);

    const status = $auth('accountStatus');
    if (status) status.textContent = 'ACCESS RESTRICTED';

    return;
  }

  $auth('authMembershipPanel').hidden = true;
  clearMembershipTheme();

  document.body.classList.toggle('gmk-admin', permissions.isAdmin);
  document.body.classList.add('gmk-authenticated');

  $auth('authGate').hidden = true;

  const label = user?.name || user?.email || 'Signed in';
  const badge = $auth('accountIdentity');
  if (badge) badge.textContent = label;

  const status = $auth('accountStatus');
  if (status) status.textContent = 'ACCOUNT CONNECTED';

  document.dispatchEvent(new CustomEvent('gmk:authenticated', {
    detail: { user }
  }));
}
function lockForSignedOutUser() {
    adminCheckGeneration++;
  clearMembershipTheme();
  document.body.classList.remove('gmk-admin');
  document.body.classList.remove('gmk-authenticated');
  $auth('authGate').hidden = false;
  $auth('authMembershipPanel').hidden = true;
showAuthMode('signin');
  document.dispatchEvent(new CustomEvent('gmk:signed-out'));
  const status = $auth('accountStatus');
  if (status) status.textContent = 'SIGN IN REQUIRED';
}

function unwrapError(result) {
  if (result?.error) throw result.error;
  return result?.data ?? result;
}

async function refreshSession() {
  const result = unwrapError(await authClient.getSession());
  const session = result?.session || result;
  const user = session?.user || result?.user;
  if (user && session) {
    await unlockForSignedInUser(user);
    return true;
  }
  return false;
}

async function initializeAuth() {
  try {
    const { createAuthClient } = await import('https://esm.sh/@neondatabase/auth@latest');
    authClient = createAuthClient(NEON_AUTH_URL);
    if (!await refreshSession()) lockForSignedOutUser();
    $auth('authConnectionNote').textContent = 'Connected to the Game Master’s Keep development authentication service.';
  } catch (error) {
    lockForSignedOutUser();
    $auth('authConnectionNote').textContent = 'The authentication service could not be reached. Check your connection and try again.';
    authMessage(error?.message || 'Could not initialize the authentication service.', 'error');
  }
}

$auth('authSwitch')?.addEventListener('click', () => showAuthMode(authMode === 'signin' ? 'signup' : 'signin'));
$auth('authOpenVerify')?.addEventListener('click', () => {
  const email = $auth('authEmail').value.trim();
  if (!email) {
    authMessage('Enter your email address above first, then choose this option again.', 'error');
    $auth('authEmail').focus();
    return;
  }
  showVerificationMode(email);
});

$auth('authForm')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!authClient) {
    authMessage('The authentication service is not ready yet. Refresh the page and try again.', 'error');
    return;
  }
  const button = $auth('authSubmit');
  const submittingMode = authMode;
  button.disabled = true;
  button.textContent = submittingMode === 'signup' ? 'Creating account…' : 'Signing in…';
  authMessage('');
  try {
    const email = $auth('authEmail').value.trim();
    const password = $auth('authPassword').value;
    const result = submittingMode === 'signup'
      ? await authClient.signUp.email({ name: $auth('authName').value.trim(), email, password })
      : await authClient.signIn.email({ email, password });
    unwrapError(result);
    if (await refreshSession()) {
      if ($auth('authMembershipPanel').hidden) authMessage(submittingMode === 'signup' ? 'Account created and signed in.' : 'You are signed in.', 'success');
    } else if (submittingMode === 'signup') {
      showVerificationMode(email);
    } else {
      authMessage('Your email still needs verification. Enter the code we sent you.', 'error');
      showVerificationMode(email);
    }
  } catch (error) {
    const message = error?.message || 'Authentication failed. Please check your details and try again.';
    if (submittingMode === 'signin' && /email.*(not|isn.t)\s*verified|verification.*required/i.test(message)) {
      showVerificationMode($auth('authEmail').value.trim());
      authMessage('Your account exists, but its email is not verified yet. Enter the six-digit code we sent you.', 'error');
    } else {
      authMessage(message, 'error');
    }
  } finally {
    button.disabled = false;
    button.textContent = authMode === 'signup' ? 'Create account' : 'Sign in';
  }
});

$auth('authVerifyForm')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!authClient) return authMessage('The authentication service is not ready. Refresh and try again.', 'error');
  const button = $auth('authVerifySubmit');
  const email = pendingVerificationEmail || $auth('authVerifyEmail').value.trim();
  const otp = $auth('authOtp').value.trim();
  if (!/^\d{6}$/.test(otp)) return authMessage('Enter the six-digit code from your email.', 'error');
  button.disabled = true;
  button.textContent = 'Verifying…';
  authMessage('');
  try {
    if (!authClient.emailOtp?.verifyEmail) {
      throw new Error('This authentication client does not expose the email-code verification method. The login interface is ready, but the Neon Auth client configuration needs to be checked.');
    }
    unwrapError(await authClient.emailOtp.verifyEmail({ email, otp }));
    if (await refreshSession()) {
      if ($auth('authMembershipPanel').hidden) authMessage('Email verified. You are signed in.', 'success');
    } else {
      showAuthMode('signin');
      $auth('authEmail').value = email;
      $auth('authPassword').focus();
      authMessage('Email verified successfully. Sign in with your password to enter the Keep.', 'success');
    }
  } catch (error) {
    authMessage(error?.message || 'That code could not be verified. Check it and try again.', 'error');
  } finally {
    button.disabled = false;
    button.textContent = 'Verify email';
  }
});

$auth('authResendCode')?.addEventListener('click', async () => {
  if (!authClient) return authMessage('The authentication service is not ready. Refresh and try again.', 'error');
  const button = $auth('authResendCode');
  const email = pendingVerificationEmail || $auth('authVerifyEmail').value.trim();
  button.disabled = true;
  button.textContent = 'Sending…';
  try {
    if (!authClient.emailOtp?.sendVerificationOtp) {
      throw new Error('This authentication client does not expose the resend-code method.');
    }
    unwrapError(await authClient.emailOtp.sendVerificationOtp({ email, type: 'email-verification' }));
    authMessage('A new verification code has been requested. Check your inbox.', 'success');
  } catch (error) {
    authMessage(error?.message || 'Could not resend the verification code.', 'error');
  } finally {
    button.disabled = false;
    button.textContent = 'Resend verification code';
  }
});

$auth('authBackToSignIn')?.addEventListener('click', () => {
  showAuthMode('signin');
  if (pendingVerificationEmail) $auth('authEmail').value = pendingVerificationEmail;
});

async function signOutCurrentUser() {
  if (!authClient) return;
  try {
    unwrapError(await authClient.signOut());
    lockForSignedOutUser();
    $auth('authMembershipPanel').hidden = true;
    showAuthMode('signin');
    authMessage('You have been signed out.', 'success');
  } catch (error) {
    authMessage(error?.message || 'Could not sign out.', 'error');
  }
}

$auth('signOutButton')?.addEventListener('click', signOutCurrentUser);

$auth('authMembershipSignOut')?.addEventListener('click', signOutCurrentUser);


$auth('authCheckApproval')?.addEventListener('click', async () => {
  const button = $auth('authCheckApproval');
  button.disabled = true;
  button.textContent = 'Checking approval...';

  try {
    authMessage('');

    if (!await refreshSession()) {
      lockForSignedOutUser();
      $auth('authMembershipPanel').hidden = true;
      showAuthMode('signin');
    } else if (!$auth('authMembershipPanel').hidden) {
      authMessage(
        'Status checked. ' + $auth('authMembershipMessage').textContent
      );
    }
  } catch (error) {
    authMessage(error?.message || 'Could not check approval status.', 'error');
  } finally {
    button.disabled = false;
    button.textContent = 'Check Approval Status';
  }
});


showAuthMode('signin');

/* Phase 4.2 preparation: expose a short-lived Neon Auth JWT to trusted app code.
   This does not expose credentials; the token is requested only when needed. */
window.GMKAuth = Object.freeze({
  async getAccessToken() {
    if (!authClient) {
      throw new Error('Authentication is not ready yet.');
    }

    const response = await fetch(`${NEON_AUTH_URL}/token`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new Error(`Neon Auth token request failed (HTTP ${response.status}).`);
    }
    const payload = await response.json();
    const token = payload?.token;

    if (typeof token !== 'string' || !token) {
      throw new Error('No signed-in access token is available. Please sign in again.');
    }

    return token;
  }
});
initializeAuth();