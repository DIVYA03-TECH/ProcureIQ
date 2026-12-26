import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Clock,
  Eye,
  EyeOff,
  FileCheck2,
  GitBranch,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldX,
} from 'lucide-react';
import { LandingFooter } from '../components/landing/LandingFooter.tsx';
import { LandingNavbar } from '../components/landing/LandingNavbar.tsx';
import {
  AiCopilotShowcaseSection,
  ContactSection,
  FaqSection,
  HowItWorksSection,
  HowToUseSection,
  RolesSection,
  WhyProcureIqSection,
} from '../components/landing/LandingSections.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { AnimatedTickIcon, ButtonSpinnerContent, motionTokens } from '../motion.tsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function GoogleMark() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

type AuthTab = 'login' | 'signup';

const HERO_FEATURES = [
  {
    title: 'Multi-Level Approvals',
    description: 'Route requests through authorized tiers with no self-approval.',
    icon: GitBranch,
  },
  {
    title: 'Three-Way Invoice Matching',
    description: 'Verify POs, receipts and supplier invoices before approval.',
    icon: FileCheck2,
  },
  {
    title: 'AI Answers with Sources',
    description: 'Ask policy questions backed by document references.',
    icon: Bot,
  },
];

function HeroDashboardIllustration() {
  return (
    <div
      aria-hidden="true"
      className="rounded-[16px] bg-white/[0.06] border border-white/[0.14] backdrop-blur-sm overflow-hidden shadow-[0_24px_48px_-24px_rgba(0,0,0,0.4)]"
    >
      {/* Mini app chrome */}
      <div className="px-3.5 py-2.5 border-b border-white/[0.1] bg-white/[0.03] flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-landing-coral/80" />
          <span className="w-2 h-2 rounded-full bg-landing-mint/80" />
          <span className="w-2 h-2 rounded-full bg-white/30" />
        </div>
        <span className="text-[11px] font-medium text-white/75 tracking-wide">
          ProcureIQ · Executive Workspace
        </span>
        <span className="h-2 w-10 rounded-full bg-landing-mint/35" />
      </div>

      {/* Mini body */}
      <div className="grid grid-cols-12 min-h-[148px]">
        {/* Mini sidebar rail */}
        <div className="col-span-3 border-r border-white/[0.08] bg-white/[0.025] p-2.5 space-y-2">
          <div className="h-2 w-3/4 rounded bg-landing-mint/60" />
          <div className="h-2 w-full rounded bg-white/20" />
          <div className="h-2 w-5/6 rounded bg-white/15" />
          <div className="h-2 w-4/5 rounded bg-white/15" />
          <div className="h-2 w-2/3 rounded bg-white/12" />
        </div>

        {/* Mini content canvas */}
        <div className="col-span-9 p-3.5 space-y-3">
          {/* KPI structural tiles (no fabricated figures) */}
          <div className="grid grid-cols-3 gap-2">
            {['Approvals', 'Orders', 'Invoices'].map((label, idx) => (
              <div
                key={label}
                className="rounded-lg bg-white/[0.06] border border-white/[0.1] px-2.5 py-2"
              >
                <div className="text-[10px] text-white/65 truncate">{label}</div>
                <div
                  className={`mt-1.5 h-2 rounded-full ${
                    idx === 0
                      ? 'w-2/3 bg-landing-mint/75'
                      : idx === 1
                        ? 'w-1/2 bg-white/45'
                        : 'w-3/5 bg-landing-coral/75'
                  }`}
                />
              </div>
            ))}
          </div>

          {/* Workflow bars + activity trend */}
          <div className="rounded-lg bg-white/[0.05] border border-white/[0.08] p-2.5 flex items-end justify-between gap-1.5 h-[62px]">
            {[38, 62, 48, 78, 56, 86, 64, 72].map((h, i) => (
              <div
                key={i}
                className={`flex-1 rounded-t-[3px] ${
                  i === 5
                    ? 'bg-landing-mint/85'
                    : i % 3 === 0
                      ? 'bg-landing-coral/70'
                      : 'bg-white/28'
                }`}
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const {
    firebaseUser,
    emailVerified,
    profile,
    signingIn,
    authError,
    authNotice,
    clearAuthMessages,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    checkAccessStatus,
    logout,
  } = useAuth();

  const [tab, setTab] = useState<AuthTab>('login');
  const [forgotMode, setForgotMode] = useState(false);
  const loginEmailInputRef = useRef<HTMLInputElement>(null);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginErrors, setLoginErrors] = useState<{ email?: string; password?: string }>({});

  // Sign-up form state
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPw, setShowSignupPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [signupErrors, setSignupErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  // Forgot password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState<string | undefined>(undefined);

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setForgotMode(false);
    setLoginErrors({});
    setSignupErrors({});
    setResetError(undefined);
    clearAuthMessages();
  };

  const scrollToLogin = () => {
    switchTab('login');
    const el = document.getElementById('login-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.setTimeout(() => {
      loginEmailInputRef.current?.focus({ preventScroll: true });
    }, 350);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { email?: string; password?: string } = {};
    const emailClean = loginEmail.trim();
    if (!emailClean) errs.email = 'Enter your work email address.';
    else if (!EMAIL_PATTERN.test(emailClean)) errs.email = 'Enter a valid email address.';
    if (!loginPassword) errs.password = 'Enter your password.';
    setLoginErrors(errs);
    if (Object.keys(errs).length > 0) return;

    await signInWithEmail(emailClean, loginPassword, rememberMe);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof signupErrors = {};
    const nameClean = fullName.trim();
    const emailClean = signupEmail.trim();

    if (!nameClean) errs.fullName = 'Enter your full name.';
    else if (nameClean.length < 2) errs.fullName = 'Full name must be at least 2 characters.';

    if (!emailClean) errs.email = 'Enter your work email address.';
    else if (!EMAIL_PATTERN.test(emailClean)) errs.email = 'Enter a valid email address.';

    if (!signupPassword) errs.password = 'Create a password.';
    else if (signupPassword.length < 8) errs.password = 'Use at least 8 characters.';
    else if (!/[A-Z]/.test(signupPassword)) errs.password = 'Include at least one uppercase letter.';
    else if (!/[a-z]/.test(signupPassword)) errs.password = 'Include at least one lowercase letter.';
    else if (!/[0-9]/.test(signupPassword)) errs.password = 'Include at least one number.';

    if (!confirmPassword) errs.confirmPassword = 'Confirm your password.';
    else if (signupPassword !== confirmPassword) errs.confirmPassword = 'Passwords do not match.';

    setSignupErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const ok = await signUpWithEmail(nameClean, emailClean, signupPassword);
    if (ok) {
      setSignupPassword('');
      setConfirmPassword('');
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = resetEmail.trim();
    if (!clean) {
      setResetError('Enter your work email address.');
      return;
    }
    if (!EMAIL_PATTERN.test(clean)) {
      setResetError('Enter a valid email address.');
      return;
    }
    setResetError(undefined);
    await sendPasswordReset(clean);
  };

  const isWaitingApproval =
    Boolean(firebaseUser) &&
    Boolean(profile) &&
    (profile?.status === 'Pending' || !emailVerified);
  const isInactive = Boolean(firebaseUser) && profile?.status === 'Inactive';

  const inputBase =
    'w-full h-10 px-3.5 text-sm text-landing-text bg-landing-surface border rounded-[10px] placeholder:text-landing-muted/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary/25 focus:border-landing-primary';

  const primaryBtn =
    'w-full h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-white bg-landing-primary hover:bg-landing-primary-hover rounded-[10px] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary focus-visible:ring-offset-2 shadow-[0_1px_2px_rgba(6,78,74,0.12)]';

  const renderFieldError = (id: string, msg?: string) => (
    <AnimatePresence initial={false}>
      {msg && (
        <motion.p
          id={id}
          role="alert"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={{ duration: motionTokens.duration.fast, ease: motionTokens.ease.out }}
          className="mt-1 text-xs text-status-red-text font-medium"
        >
          {msg}
        </motion.p>
      )}
    </AnimatePresence>
  );

  const renderWaitingOrInactiveCard = () => {
    if (isInactive) {
      return (
        <div className="space-y-5">
          <div className="w-12 h-12 rounded-xl bg-status-red-bg border border-status-red-border flex items-center justify-center text-status-red-text">
            <ShieldX className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-landing-text">
              Account inactive
            </h2>
            <p className="mt-2 text-sm text-landing-muted leading-relaxed">
              Your account ({firebaseUser?.email}) is currently inactive and cannot access the ProcureIQ workspace. Contact your organization Admin to restore access.
            </p>
          </div>
          <button type="button" onClick={() => void logout()} className={primaryBtn}>
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-5">
        <div className="w-12 h-12 rounded-xl bg-landing-mint-soft border border-landing-border flex items-center justify-center text-landing-primary">
          {emailVerified ? (
            <Clock className="w-6 h-6" aria-hidden="true" />
          ) : (
            <MailCheck className="w-6 h-6" aria-hidden="true" />
          )}
        </div>

        <div>
          <h2 className="font-display text-2xl font-semibold text-landing-text">
            Waiting for approval
          </h2>
          <p className="mt-2 text-sm text-landing-muted leading-relaxed">
            You are signed in as{' '}
            <span className="font-semibold text-landing-text">{firebaseUser?.email}</span>.
          </p>
        </div>

        <ol className="space-y-2.5 text-sm text-landing-muted">
          <li className="flex items-start gap-2.5 p-3 rounded-[12px] border border-landing-border bg-landing-bg">
            {emailVerified ? (
              <AnimatedTickIcon className="w-4 h-4 text-status-green-text shrink-0 mt-0.5" />
            ) : (
              <AlertCircle
                className="w-4 h-4 text-status-amber-text shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <div>
              <div className="font-semibold text-landing-text">
                1. Email verification {emailVerified ? 'complete' : 'required'}
              </div>
              <p className="text-xs text-landing-muted mt-0.5">
                {emailVerified
                  ? 'Your email address is verified.'
                  : 'Open the verification link sent to your inbox before your account can enter the workspace.'}
              </p>
            </div>
          </li>
          <li className="flex items-start gap-2.5 p-3 rounded-[12px] border border-landing-border bg-landing-bg">
            <Clock className="w-4 h-4 text-landing-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-semibold text-landing-text">2. Admin approval</div>
              <p className="text-xs text-landing-muted mt-0.5">
                An Admin approves new accounts and assigns your role under Settings → Users &amp; Roles before first use.
              </p>
            </div>
          </li>
        </ol>

        {authError && (
          <div
            role="alert"
            className="p-3 rounded-[12px] bg-status-red-bg border border-status-red-border text-xs text-status-red-text leading-relaxed animate-shake-once"
          >
            {authError}
          </div>
        )}
        {authNotice && (
          <div
            role="status"
            className="p-3 rounded-[12px] bg-status-green-bg border border-status-green-border text-xs text-status-green-text leading-relaxed"
          >
            {authNotice}
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void checkAccessStatus()}
            className={primaryBtn}
          >
            <ButtonSpinnerContent loading={signingIn}>
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Check approval status</span>
            </ButtonSpinnerContent>
          </button>

          {!emailVerified && (
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void resendVerificationEmail()}
              className="w-full h-11 px-4 text-sm font-medium text-landing-text bg-landing-surface border border-landing-border rounded-[12px] hover:bg-landing-bg disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary"
            >
              Resend verification email
            </button>
          )}

          <button
            type="button"
            onClick={() => void logout()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-landing-muted hover:text-landing-text rounded-[12px] hover:bg-landing-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-landing-bg text-landing-text flex flex-col overflow-x-clip">
      <LandingNavbar onLoginClick={scrollToLogin} />

      <main className="flex-1">
        {/* 1. Split-Screen Hero + Login Section (55:45 CSS Grid below sticky 68px navbar) */}
        <section
          id="login-section"
          className="scroll-mt-[68px] w-full grid grid-cols-1 lg:grid-cols-[55%_45%] lg:min-h-[calc(100vh-68px)] border-b border-landing-border overflow-x-clip"
        >
          {/* Left Deep-Teal Brand Panel (55%) */}
          <div className="relative overflow-hidden min-w-0 bg-landing-dark text-white px-6 py-10 sm:px-10 sm:py-12 lg:px-10 xl:px-14 lg:py-8 flex flex-col justify-center">
            {/* Subtle clipped decorative accents (no grid overlay, hidden on mobile) */}
            <div
              aria-hidden="true"
              className="hidden sm:block pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full bg-landing-mint/[0.06]"
            />
            <div
              aria-hidden="true"
              className="hidden sm:block pointer-events-none absolute -bottom-32 -left-24 w-72 h-72 rounded-full bg-landing-coral/[0.06]"
            />

            <div className="relative z-10 w-full max-w-[580px] mx-auto space-y-5">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-landing-mint">
                  Enterprise Procure-to-Pay
                </p>
                <h1 className="font-display text-[2rem] sm:text-[2.35rem] lg:text-[2.5rem] xl:text-[2.85rem] font-semibold leading-[1.1] tracking-[-0.028em] text-white text-balance">
                  Procure-to-Pay,{' '}
                  <span className="text-landing-mint">
                    from request to payment.
                  </span>
                </h1>
                <p className="text-[14.5px] sm:text-[15.5px] text-white/82 leading-relaxed max-w-lg">
                  ProcureIQ helps you track purchases, approvals and invoices, and ask questions about your policies.
                </p>
              </div>

              {/* Realistic ERP Dashboard Illustration */}
              <div className="hidden sm:block">
                <HeroDashboardIllustration />
              </div>

              {/* Three compact soft-transparent highlight cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {HERO_FEATURES.map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={feat.title}
                      className="rounded-[12px] bg-white/[0.06] border border-white/[0.12] p-3 transition-colors duration-200 hover:bg-white/[0.09] hover:border-landing-mint/35"
                    >
                      <div className="w-7 h-7 rounded-lg bg-landing-mint/15 text-landing-mint flex items-center justify-center mb-2">
                        <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </div>
                      <h2 className="font-display text-[12.5px] font-semibold text-white leading-snug">
                        {feat.title}
                      </h2>
                      <p className="mt-1 text-[11.5px] text-white/75 leading-snug">
                        {feat.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Light Mint-Gray Auth Panel (45%) */}
          <div className="min-w-0 bg-landing-hero-right flex items-center justify-center px-4 py-8 sm:px-8 sm:py-10 lg:px-8 xl:px-12 lg:py-6">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: motionTokens.duration.slow, ease: motionTokens.ease.out }}
              className="w-full max-w-[440px] bg-landing-surface rounded-[16px] border border-landing-border shadow-[0_12px_32px_-18px_rgba(6,78,74,0.16),0_2px_6px_-2px_rgba(6,78,74,0.04)] p-5 sm:p-6"
            >
              {isWaitingApproval || isInactive ? (
                renderWaitingOrInactiveCard()
              ) : (
                <>
                  {/* Login / Sign Up Tabs */}
                  <div
                    role="tablist"
                    aria-label="Account access mode"
                    className="relative grid grid-cols-2 p-1 rounded-[10px] bg-landing-hero-right border border-landing-border mb-4"
                  >
                    {(['login', 'signup'] as const).map((key) => {
                      const selected = tab === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={selected && !forgotMode}
                          onClick={() => switchTab(key)}
                          className={`relative h-9 text-sm font-semibold rounded-[8px] focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary ${
                            selected ? 'text-landing-text' : 'text-landing-muted hover:text-landing-text'
                          }`}
                        >
                          {selected && (
                            <motion.span
                              layoutId="login-tab-pill"
                              transition={motionTokens.spring.pill}
                              className="absolute inset-0 rounded-[8px] bg-landing-surface border border-landing-border shadow-[0_1px_2px_rgba(6,78,74,0.06)]"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10">
                            {key === 'login' ? 'Log in' : 'Sign up'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence initial={false}>
                    {authError && (
                      <motion.div
                        role="alert"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="mb-4 p-3 rounded-[12px] bg-status-red-bg border border-status-red-border text-xs text-status-red-text leading-relaxed flex items-start gap-2 animate-shake-once"
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{authError}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence initial={false}>
                    {authNotice && (
                      <motion.div
                        role="status"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="mb-4 p-3 rounded-[12px] bg-status-green-bg border border-status-green-border text-xs text-status-green-text leading-relaxed flex items-start gap-2"
                      >
                        <AnimatedTickIcon className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{authNotice}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence mode="wait" initial={false}>
                    {forgotMode ? (
                      <motion.form
                        key="forgot"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: motionTokens.duration.route, ease: motionTokens.ease.out }}
                        onSubmit={(e) => void handleResetSubmit(e)}
                        noValidate
                        className="space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-landing-text">
                            Reset your password
                          </h2>
                          <p className="mt-1 text-sm text-landing-muted">
                            Enter your work email and we&apos;ll send a reset link if an account exists.
                          </p>
                        </div>

                        <div>
                          <label
                            htmlFor="reset-email"
                            className="block text-[13px] font-semibold text-landing-text mb-1.5"
                          >
                            Work email
                          </label>
                          <input
                            id="reset-email"
                            type="email"
                            autoComplete="email"
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                            aria-invalid={Boolean(resetError)}
                            aria-describedby={resetError ? 'reset-email-error' : undefined}
                            placeholder="name@company.com"
                            className={`${inputBase} ${resetError ? 'border-status-red-text' : 'border-landing-border'}`}
                          />
                          {renderFieldError('reset-email-error', resetError)}
                        </div>

                        <button type="submit" disabled={signingIn} className={primaryBtn}>
                          <ButtonSpinnerContent loading={signingIn}>
                            <span>Send reset link</span>
                          </ButtonSpinnerContent>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setForgotMode(false);
                            setResetError(undefined);
                            clearAuthMessages();
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 text-sm font-medium text-landing-primary hover:underline py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary rounded"
                        >
                          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                          Back to Log in
                        </button>
                      </motion.form>
                    ) : tab === 'login' ? (
                      <motion.div
                        key="login"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: motionTokens.duration.route, ease: motionTokens.ease.out }}
                        className="space-y-3"
                      >
                        <div>
                          <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-landing-text">
                            Welcome back
                          </h2>
                          <p className="mt-0.5 text-[13px] text-landing-muted">
                            Log in to your organization&apos;s ProcureIQ workspace.
                          </p>
                        </div>

                        <form
                          onSubmit={(e) => void handleLoginSubmit(e)}
                          noValidate
                          className="space-y-3"
                        >
                          <div>
                            <label
                              htmlFor="login-email"
                              className="block text-[12.5px] font-semibold text-landing-text mb-1"
                            >
                              Work email
                            </label>
                            <input
                              ref={loginEmailInputRef}
                              id="login-email"
                              type="email"
                              autoComplete="email"
                              value={loginEmail}
                              onChange={(e) => setLoginEmail(e.target.value)}
                              aria-invalid={Boolean(loginErrors.email)}
                              aria-describedby={loginErrors.email ? 'login-email-error' : undefined}
                              placeholder="name@company.com"
                              className={`${inputBase} ${loginErrors.email ? 'border-status-red-text' : 'border-landing-border'}`}
                            />
                            {renderFieldError('login-email-error', loginErrors.email)}
                          </div>

                          <div>
                            <label
                              htmlFor="login-password"
                              className="block text-[12.5px] font-semibold text-landing-text mb-1"
                            >
                              Password
                            </label>
                            <div className="relative">
                              <input
                                id="login-password"
                                type={showLoginPw ? 'text' : 'password'}
                                autoComplete="current-password"
                                value={loginPassword}
                                onChange={(e) => setLoginPassword(e.target.value)}
                                aria-invalid={Boolean(loginErrors.password)}
                                aria-describedby={
                                  loginErrors.password ? 'login-password-error' : undefined
                                }
                                placeholder="Enter your password"
                                className={`${inputBase} pr-11 ${loginErrors.password ? 'border-status-red-text' : 'border-landing-border'}`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowLoginPw((v) => !v)}
                                aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-landing-muted hover:text-landing-text rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary"
                              >
                                {showLoginPw ? (
                                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <Eye className="w-4 h-4" aria-hidden="true" />
                                )}
                              </button>
                            </div>
                            {renderFieldError('login-password-error', loginErrors.password)}
                          </div>

                          <div className="flex items-center justify-between gap-3">
                            <label
                              htmlFor="login-remember"
                              className="inline-flex items-center gap-2 text-[13px] text-landing-muted cursor-pointer select-none"
                            >
                              <input
                                id="login-remember"
                                type="checkbox"
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                                className="w-4 h-4 rounded border-landing-border text-landing-primary focus:ring-landing-primary"
                              />
                              <span>Remember me</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setForgotMode(true);
                                setResetEmail(loginEmail);
                                setResetError(undefined);
                                clearAuthMessages();
                              }}
                              className="text-[13px] font-semibold text-landing-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary rounded"
                            >
                              Forgot password?
                            </button>
                          </div>

                          <button type="submit" disabled={signingIn} className={primaryBtn}>
                            <ButtonSpinnerContent loading={signingIn}>
                              <span>Log in</span>
                            </ButtonSpinnerContent>
                          </button>
                        </form>

                        <div className="relative flex items-center py-0.5">
                          <div className="flex-1 border-t border-landing-border" />
                          <span className="px-3 text-xs font-medium text-landing-muted">or</span>
                          <div className="flex-1 border-t border-landing-border" />
                        </div>

                        <button
                          type="button"
                          disabled={signingIn}
                          onClick={() => void signInWithGoogle()}
                          className="w-full h-10 inline-flex items-center justify-center gap-2.5 px-4 text-sm font-medium text-landing-text bg-landing-surface border border-landing-border hover:bg-landing-hero-right rounded-[10px] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary"
                        >
                          <GoogleMark />
                          <span>Continue with Google</span>
                        </button>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="signup"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: motionTokens.duration.route, ease: motionTokens.ease.out }}
                        className="space-y-3"
                      >
                        <div>
                          <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-landing-text">
                            Create an account
                          </h2>
                          <p className="mt-1 text-xs font-medium text-landing-dark bg-landing-mint-soft border border-landing-border rounded-[8px] px-2.5 py-1.5">
                            An Admin approves new accounts before first use.
                          </p>
                        </div>

                        <form
                          onSubmit={(e) => void handleSignupSubmit(e)}
                          noValidate
                          className="space-y-2.5"
                        >
                          <div>
                            <label
                              htmlFor="signup-name"
                              className="block text-[13px] font-semibold text-landing-text mb-1"
                            >
                              Full name
                            </label>
                            <input
                              id="signup-name"
                              type="text"
                              autoComplete="name"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              aria-invalid={Boolean(signupErrors.fullName)}
                              aria-describedby={
                                signupErrors.fullName ? 'signup-name-error' : undefined
                              }
                              placeholder="Jane Doe"
                              className={`${inputBase} ${signupErrors.fullName ? 'border-status-red-text' : 'border-landing-border'}`}
                            />
                            {renderFieldError('signup-name-error', signupErrors.fullName)}
                          </div>

                          <div>
                            <label
                              htmlFor="signup-email"
                              className="block text-[13px] font-semibold text-landing-text mb-1"
                            >
                              Work email
                            </label>
                            <input
                              id="signup-email"
                              type="email"
                              autoComplete="email"
                              value={signupEmail}
                              onChange={(e) => setSignupEmail(e.target.value)}
                              aria-invalid={Boolean(signupErrors.email)}
                              aria-describedby={
                                signupErrors.email ? 'signup-email-error' : undefined
                              }
                              placeholder="name@company.com"
                              className={`${inputBase} ${signupErrors.email ? 'border-status-red-text' : 'border-landing-border'}`}
                            />
                            {renderFieldError('signup-email-error', signupErrors.email)}
                          </div>

                          <div>
                            <label
                              htmlFor="signup-password"
                              className="block text-[13px] font-semibold text-landing-text mb-1"
                            >
                              Password
                            </label>
                            <div className="relative">
                              <input
                                id="signup-password"
                                type={showSignupPw ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={signupPassword}
                                onChange={(e) => setSignupPassword(e.target.value)}
                                aria-invalid={Boolean(signupErrors.password)}
                                aria-describedby={
                                  signupErrors.password
                                    ? 'signup-password-error'
                                    : 'signup-password-hint'
                                }
                                placeholder="Min. 8 characters"
                                className={`${inputBase} pr-11 ${signupErrors.password ? 'border-status-red-text' : 'border-landing-border'}`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowSignupPw((v) => !v)}
                                aria-label={showSignupPw ? 'Hide password' : 'Show password'}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-landing-muted hover:text-landing-text rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary"
                              >
                                {showSignupPw ? (
                                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <Eye className="w-4 h-4" aria-hidden="true" />
                                )}
                              </button>
                            </div>
                            {signupErrors.password ? (
                              renderFieldError('signup-password-error', signupErrors.password)
                            ) : (
                              <p
                                id="signup-password-hint"
                                className="mt-1 text-[11px] text-landing-muted"
                              >
                                Use 8+ characters with uppercase, lowercase and a number.
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="signup-confirm"
                              className="block text-[13px] font-semibold text-landing-text mb-1"
                            >
                              Confirm password
                            </label>
                            <div className="relative">
                              <input
                                id="signup-confirm"
                                type={showConfirmPw ? 'text' : 'password'}
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                aria-invalid={Boolean(signupErrors.confirmPassword)}
                                aria-describedby={
                                  signupErrors.confirmPassword ? 'signup-confirm-error' : undefined
                                }
                                placeholder="Re-enter your password"
                                className={`${inputBase} pr-11 ${signupErrors.confirmPassword ? 'border-status-red-text' : 'border-landing-border'}`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowConfirmPw((v) => !v)}
                                aria-label={
                                  showConfirmPw ? 'Hide confirm password' : 'Show confirm password'
                                }
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-landing-muted hover:text-landing-text rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary"
                              >
                                {showConfirmPw ? (
                                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <Eye className="w-4 h-4" aria-hidden="true" />
                                )}
                              </button>
                            </div>
                            {renderFieldError('signup-confirm-error', signupErrors.confirmPassword)}
                          </div>

                          <button type="submit" disabled={signingIn} className={primaryBtn}>
                            <ButtonSpinnerContent loading={signingIn}>
                              <span>Create account</span>
                            </ButtonSpinnerContent>
                          </button>
                        </form>

                        <div className="relative flex items-center">
                          <div className="flex-1 border-t border-landing-border" />
                          <span className="px-3 text-xs font-medium text-landing-muted">or</span>
                          <div className="flex-1 border-t border-landing-border" />
                        </div>

                        <button
                          type="button"
                          disabled={signingIn}
                          onClick={() => void signInWithGoogle()}
                          className="w-full h-10 inline-flex items-center justify-center gap-2.5 px-4 text-sm font-medium text-landing-text bg-landing-surface border border-landing-border hover:bg-landing-hero-right rounded-[10px] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary"
                        >
                          <GoogleMark />
                          <span>Sign up with Google</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              )}
            </motion.div>
          </div>
        </section>

        {/* 4. Why ProcureIQ (Light mint #F5FAF9) */}
        <WhyProcureIqSection />

        {/* 5. How It Works (White) */}
        <HowItWorksSection />

        {/* 6. How to Use (Light mint #F5FAF9) */}
        <HowToUseSection onLoginClick={scrollToLogin} />

        {/* 7. Roles & Responsibilities (White) */}
        <RolesSection />

        {/* 8. AI Copilot Showcase (Deep teal #073F3D) */}
        <AiCopilotShowcaseSection />

        {/* 9. FAQ Accordion (Light mint #F5FAF9) */}
        <FaqSection />

        {/* 10. Contact Section (White) */}
        <ContactSection />
      </main>

      {/* 11. Deep-Teal Footer */}
      <LandingFooter onLoginClick={scrollToLogin} />
    </div>
  );
}
