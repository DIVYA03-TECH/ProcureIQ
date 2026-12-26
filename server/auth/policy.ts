export type AccountStatus = 'Pending' | 'Active' | 'Inactive';
export type AppRole =
  | 'Admin'
  | 'Manager'
  | 'Procurement Officer'
  | 'Finance Officer'
  | 'Employee';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return String(email ?? '').trim().toLowerCase();
}

/**
 * Reads the initial Admin email strictly from server-side environment variables.
 * Never exposed directly to unauthenticated clients.
 */
export function getInitialAdminEmail(env: NodeJS.ProcessEnv = process.env): string {
  return normalizeEmail(env.INITIAL_ADMIN_EMAIL ?? '');
}

export function isInitialAdminEmail(
  email: string | undefined | null,
  emailVerified: boolean,
  env: NodeJS.ProcessEnv = process.env
): boolean {
  if (!emailVerified || !email) return false;
  const configured = getInitialAdminEmail(env);
  if (!configured) return false;
  return normalizeEmail(email) === configured;
}

/**
 * Determines the initial role and approval status for a newly created account.
 * Callers cannot choose their own role; any client-supplied role is ignored.
 */
export function resolveInitialAccountAccess(
  email: string,
  emailVerified: boolean,
  env: NodeJS.ProcessEnv = process.env
): { role: AppRole; status: AccountStatus } {
  if (isInitialAdminEmail(email, emailVerified, env)) {
    return { role: 'Admin', status: 'Active' };
  }
  return { role: 'Employee', status: 'Pending' };
}

export function validateEmailFormat(email: string): string | null {
  const clean = normalizeEmail(email);
  if (!clean) return 'Enter your work email address.';
  if (clean.length > 200 || !EMAIL_REGEX.test(clean)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validatePasswordStrength(password: string): string | null {
  if (!password) return 'Enter a password.';
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (password.length > 128) return 'Password must be 128 characters or fewer.';
  if (!/[A-Z]/.test(password)) return 'Include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Include at least one lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Include at least one number.';
  return null;
}

export function validateSignUpFields(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = String(input.fullName ?? '').trim();
  if (!name) errors.fullName = 'Enter your full name.';
  else if (name.length < 2) errors.fullName = 'Full name must be at least 2 characters.';
  else if (name.length > 120) errors.fullName = 'Full name must be 120 characters or fewer.';

  const emailErr = validateEmailFormat(input.email);
  if (emailErr) errors.email = emailErr;

  const pwErr = validatePasswordStrength(input.password);
  if (pwErr) errors.password = pwErr;

  if (!input.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function canAccessWorkspace(user: {
  emailVerified: boolean;
  status?: string | null;
} | null): { allowed: boolean; code: 'OK' | 'UNAUTHENTICATED' | 'UNVERIFIED' | 'PENDING' | 'INACTIVE'; message: string } {
  if (!user) {
    return {
      allowed: false,
      code: 'UNAUTHENTICATED',
      message: 'Please sign in to access ProcureIQ.',
    };
  }
  if (!user.emailVerified) {
    return {
      allowed: false,
      code: 'UNVERIFIED',
      message: 'Verify your email address before accessing the workspace.',
    };
  }
  if (!user.status || user.status === 'Pending') {
    return {
      allowed: false,
      code: 'PENDING',
      message: 'Your account is waiting for Admin approval.',
    };
  }
  if (user.status === 'Inactive') {
    return {
      allowed: false,
      code: 'INACTIVE',
      message: 'Your account has been deactivated. Contact your Admin.',
    };
  }
  if (user.status !== 'Active') {
    return {
      allowed: false,
      code: 'PENDING',
      message: 'Your account is waiting for Admin approval.',
    };
  }
  return {
    allowed: true,
    code: 'OK',
    message: 'Access granted.',
  };
}
