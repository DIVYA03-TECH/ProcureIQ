import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  canAccessWorkspace,
  isInitialAdminEmail,
  resolveInitialAccountAccess,
  validateEmailFormat,
  validatePasswordStrength,
  validateSignUpFields,
} from '../server/auth/policy.ts';
import { AuthRateLimiter } from '../server/auth/rateLimiter.ts';

let passed = 0;

function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

// 1. Sign-up validation
test('sign-up rejects missing name, invalid email, weak password, mismatched confirmation', () => {
  const errors = validateSignUpFields({
    fullName: ' ',
    email: 'not-an-email',
    password: 'weak',
    confirmPassword: 'other',
  });
  assert.ok(errors.fullName, 'Expected fullName error');
  assert.ok(errors.email, 'Expected email error');
  assert.ok(errors.password, 'Expected password error');
  assert.ok(errors.confirmPassword, 'Expected confirmPassword error');
});

test('sign-up accepts valid input with strong password', () => {
  const errors = validateSignUpFields({
    fullName: 'Asha Patel',
    email: 'asha.patel@company.com',
    password: 'StrongPassword9',
    confirmPassword: 'StrongPassword9',
  });
  assert.deepEqual(errors, {});
});

test('email and password validators catch edge cases', () => {
  assert.ok(validateEmailFormat(''));
  assert.equal(validateEmailFormat('ops@company.com'), null);
  assert.ok(validatePasswordStrength('alllowercase1'));
  assert.ok(validatePasswordStrength('ALLUPPERCASE1'));
  assert.ok(validatePasswordStrength('NoDigitsHere'));
  assert.ok(validatePasswordStrength('Sh0rt'));
  assert.equal(validatePasswordStrength('ValidPass1'), null);
});

// 2. Role assignment & INITIAL_ADMIN_EMAIL env var enforcement
test('new non-admin accounts (verified or unverified) always start as Pending Employee', () => {
  const fakeEnv = { INITIAL_ADMIN_EMAIL: 'admin@company.com' };
  assert.deepEqual(resolveInitialAccountAccess('newuser@company.com', false, fakeEnv), {
    role: 'Employee',
    status: 'Pending',
  });
  assert.deepEqual(resolveInitialAccountAccess('newuser@company.com', true, fakeEnv), {
    role: 'Employee',
    status: 'Pending',
  });
});

test('initial Admin email requires BOTH env var match AND verified email', () => {
  const fakeEnv = { INITIAL_ADMIN_EMAIL: 'admin@company.com' };
  assert.equal(isInitialAdminEmail('admin@company.com', false, fakeEnv), false);
  assert.deepEqual(resolveInitialAccountAccess('admin@company.com', false, fakeEnv), {
    role: 'Employee',
    status: 'Pending',
  });
  assert.equal(isInitialAdminEmail('ADMIN@company.com', true, fakeEnv), true);
  assert.deepEqual(resolveInitialAccountAccess('ADMIN@company.com', true, fakeEnv), {
    role: 'Admin',
    status: 'Active',
  });
});

test('missing INITIAL_ADMIN_EMAIL env var never promotes anyone to Admin', () => {
  assert.equal(isInitialAdminEmail('anyone@company.com', true, {}), false);
  assert.deepEqual(resolveInitialAccountAccess('anyone@company.com', true, {}), {
    role: 'Employee',
    status: 'Pending',
  });
});

// 3. Repeated login attempt rate limiting
test('rate limiter allows up to maxAttempts, blocks next, and unlocks after lockout expires', () => {
  let now = 1_000_000;
  const limiter = new AuthRateLimiter(5, 15 * 60 * 1000, 15 * 60 * 1000, () => now);
  const key = 'email:user@company.com';

  assert.equal(limiter.check(key).allowed, true);
  assert.equal(limiter.record(key).allowed, true); // 1
  assert.equal(limiter.record(key).allowed, true); // 2
  assert.equal(limiter.record(key).allowed, true); // 3
  assert.equal(limiter.record(key).allowed, true); // 4
  const fifth = limiter.record(key); // 5 -> locked
  assert.equal(fifth.allowed, false);
  assert.ok(fifth.retryAfterSeconds > 0);

  // Subsequent check while locked is blocked
  assert.equal(limiter.check(key).allowed, false);

  // After lockout expires, access is restored
  now += 15 * 60 * 1000 + 1;
  assert.equal(limiter.check(key).allowed, true);
});

test('rate limiter reset clears failure history after verified login', () => {
  const limiter = new AuthRateLimiter(5, 60_000, 60_000);
  limiter.record('email:alice@company.com');
  limiter.record('email:alice@company.com');
  limiter.record('email:alice@company.com');
  limiter.reset('email:alice@company.com');
  assert.equal(limiter.check('email:alice@company.com').remaining, 5);
});

// 4. Approval & blocked access gate
test('workspace access blocks unauthenticated, unverified, Pending, and Inactive users', () => {
  assert.equal(canAccessWorkspace(null).code, 'UNAUTHENTICATED');
  assert.equal(canAccessWorkspace(null).allowed, false);

  assert.equal(canAccessWorkspace({ emailVerified: false, status: 'Active' }).code, 'UNVERIFIED');
  assert.equal(canAccessWorkspace({ emailVerified: false, status: 'Pending' }).allowed, false);

  assert.equal(canAccessWorkspace({ emailVerified: true, status: 'Pending' }).code, 'PENDING');
  assert.equal(canAccessWorkspace({ emailVerified: true, status: 'Pending' }).allowed, false);

  assert.equal(canAccessWorkspace({ emailVerified: true, status: 'Inactive' }).code, 'INACTIVE');
  assert.equal(canAccessWorkspace({ emailVerified: true, status: 'Inactive' }).allowed, false);

  assert.equal(canAccessWorkspace({ emailVerified: true, status: 'Active' }).code, 'OK');
  assert.equal(canAccessWorkspace({ emailVerified: true, status: 'Active' }).allowed, true);
});

// 5. Security rules & client secret boundary checks
test('firestore.rules enforces Pending status, blocks self-activation/role choice, and gates staff/chats', () => {
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  assert.match(rules, /function isActiveUser\(\)\s*\{\s*return userDocExists\(\) && userStatus\(\) == 'Active';/);
  assert.match(rules, /function hasRole\(r\)\s*\{\s*return isActiveUser\(\) && userRole\(\) == r;/);
  assert.match(rules, /function isStaff\(\)\s*\{\s*return isVerified\(\) && \(isBootstrappedAdmin\(\) \|\| isActiveUser\(\)\);/);
  assert.match(rules, /incoming\(\)\.role == 'Employee' && incoming\(\)\.status == 'Pending'/);
  assert.match(rules, /incoming\(\)\.role == existing\(\)\.role\s*&& incoming\(\)\.status == existing\(\)\.status/);
  assert.match(rules, /match \/chat_sessions\/\{sessionId\}\s*\{\s*allow get: if isStaff\(\)/);
});

test('frontend src/services/firebase.ts does not hardcode an initial Admin email', () => {
  const fb = fs.readFileSync(path.resolve(process.cwd(), 'src/services/firebase.ts'), 'utf8');
  assert.equal(fb.includes('BOOTSTRAPPED_ADMIN_EMAIL'), false);
  assert.equal(fb.includes('lokwanidivya768@gmail.com'), false);
});

console.log(`\nAll ${passed} auth security tests passed.`);
