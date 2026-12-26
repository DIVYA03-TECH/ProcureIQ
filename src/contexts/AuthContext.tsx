import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { loadSettings } from '../services/erpService.ts';
import {
  auth,
  db,
  googleProvider,
  testConnection,
} from '../services/firebase.ts';
import type { OrgSettings, UserProfile } from '../types/erp.ts';
import { DEFAULT_SETTINGS } from '../utils/business.ts';

interface SessionStatusResponse {
  isInitialAdmin: boolean;
  emailVerified: boolean;
  profileExists: boolean;
  role: UserProfile['role'];
  status: UserProfile['status'];
}

interface AuthContextValue {
  firebaseUser: User | null;
  emailVerified: boolean;
  profile: UserProfile | null;
  settings: OrgSettings;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  authNotice: string | null;
  clearAuthMessages: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  signUpWithEmail: (fullName: string, email: string, password: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  checkAccessStatus: () => Promise<void>;
  logout: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 8 characters).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in pop-up. Allow pop-ups and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet in Firebase Authentication. Enable it in Firebase Console → Authentication → Sign-in method.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact your Admin.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

async function fetchBackendSessionStatus(user: User): Promise<SessionStatusResponse> {
  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/auth/session-status', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      return {
        isInitialAdmin: false,
        emailVerified: user.emailVerified,
        profileExists: false,
        role: 'Employee',
        status: 'Pending',
      };
    }
    return (await res.json()) as SessionStatusResponse;
  } catch {
    return {
      isInitialAdmin: false,
      emailVerified: user.emailVerified,
      profileExists: false,
      role: 'Employee',
      status: 'Pending',
    };
  }
}

async function postAuthEndpoint(
  url: string,
  body: Record<string, unknown>,
  bearerToken?: string
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (bearerToken) headers.Authorization = `Bearer ${bearerToken}`;
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, data };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<OrgSettings>({ ...DEFAULT_SETTINGS });
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const pendingDisplayNameRef = useRef<string | null>(null);

  const clearAuthMessages = useCallback(() => {
    setAuthError(null);
    setAuthNotice(null);
  }, []);

  const ensureUserProfile = useCallback(async (user: User): Promise<UserProfile> => {
    const userRef = doc(db, 'users', user.uid);
    const [snap, sessionStatus] = await Promise.all([
      getDoc(userRef),
      fetchBackendSessionStatus(user),
    ]);

    const isAdminEmail = sessionStatus.isInitialAdmin && user.emailVerified;

    if (snap.exists()) {
      const data = snap.data() as Omit<UserProfile, 'id'>;
      // Ensure admin sentinel exists if server confirmed initial Admin email
      if (isAdminEmail) {
        const adminRef = doc(db, 'admins', user.uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid: user.uid,
            email: user.email || '',
            grantedAt: serverTimestamp(),
          });
        }
      }
      return { id: snap.id, ...data };
    }

    // Security: New accounts (including Google) always start Pending + Employee unless
    // the server confirms INITIAL_ADMIN_EMAIL AND firestore.rules agrees.
    const assignedRole: UserProfile['role'] = isAdminEmail ? 'Admin' : 'Employee';
    const assignedStatus: UserProfile['status'] = isAdminEmail ? 'Active' : 'Pending';
    const preferredName =
      pendingDisplayNameRef.current ||
      user.displayName ||
      user.email?.split('@')[0] ||
      'User';
    pendingDisplayNameRef.current = null;

    const newProfile = {
      uid: user.uid,
      email: user.email || '',
      displayName: preferredName.trim().slice(0, 120),
      role: assignedRole,
      status: assignedStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, newProfile);
    if (isAdminEmail) {
      await setDoc(doc(db, 'admins', user.uid), {
        uid: user.uid,
        email: user.email || '',
        grantedAt: serverTimestamp(),
      });
    }

    return {
      id: user.uid,
      uid: user.uid,
      email: newProfile.email,
      displayName: newProfile.displayName,
      role: assignedRole,
      status: assignedStatus,
    };
  }, []);

  const refreshSettings = useCallback(async () => {
    const s = await loadSettings();
    setSettings(s);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    const p = await ensureUserProfile(auth.currentUser);
    setProfile(p);
    if (p.status === 'Active' && auth.currentUser.emailVerified) {
      await refreshSettings();
    }
  }, [ensureUserProfile, refreshSettings]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setEmailVerified(Boolean(user?.emailVerified));
      if (user) {
        try {
          await testConnection();
          const p = await ensureUserProfile(user);
          setProfile(p);
          if (p.status === 'Active' && user.emailVerified) {
            await refreshSettings();
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to initialize user profile.';
          setAuthError(msg);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [ensureUserProfile, refreshSettings]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string, rememberMe = true) => {
    const cleanEmail = email.trim().toLowerCase();
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const check = await postAuthEndpoint('/api/auth/login-check', { email: cleanEmail });
      if (!check.ok) {
        setAuthError(String(check.data.error || 'Too many login attempts. Please wait and try again.'));
        return;
      }

      try {
        await setPersistence(
          auth,
          rememberMe ? browserLocalPersistence : browserSessionPersistence
        ).catch(() => {});
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const token = await cred.user.getIdToken();
        void postAuthEndpoint('/api/auth/login-result', { email: cleanEmail, success: true }, token).catch(() => {});
      } catch (firebaseErr) {
        const failRes = await postAuthEndpoint('/api/auth/login-result', { email: cleanEmail, success: false }).catch(
          () => null
        );
        if (failRes && failRes.status === 429) {
          setAuthError(String(failRes.data.error || 'Too many failed login attempts. Try again later.'));
        } else {
          setAuthError(mapFirebaseAuthError(firebaseErr));
        }
      }
    } catch {
      setAuthError('Could not reach the authentication server. Please try again.');
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (fullName: string, email: string, password: string): Promise<boolean> => {
      const cleanName = fullName.trim();
      const cleanEmail = email.trim().toLowerCase();
      setSigningIn(true);
      setAuthError(null);
      setAuthNotice(null);
      try {
        const check = await postAuthEndpoint('/api/auth/register-check', {
          fullName: cleanName,
          email: cleanEmail,
        });
        if (!check.ok) {
          setAuthError(String(check.data.error || 'Unable to register right now.'));
          return false;
        }

        pendingDisplayNameRef.current = cleanName;
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
        await sendEmailVerification(cred.user).catch(() => {});
        setAuthNotice(
          'Account created. Check your inbox to verify your email address. An Admin must also approve your account before first use.'
        );
        return true;
      } catch (err) {
        pendingDisplayNameRef.current = null;
        setAuthError(mapFirebaseAuthError(err));
        return false;
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const check = await postAuthEndpoint('/api/auth/password-reset-check', { email: cleanEmail });
      if (!check.ok) {
        setAuthError(String(check.data.error || 'Too many reset requests. Please try again later.'));
        return false;
      }
      await sendPasswordResetEmail(auth, cleanEmail);
      setAuthNotice('If an account exists for that email, a password reset link has been sent.');
      return true;
    } catch (err) {
      const code = err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
      // Avoid account enumeration on user-not-found
      if (code === 'auth/user-not-found') {
        setAuthNotice('If an account exists for that email, a password reset link has been sent.');
        return true;
      }
      setAuthError(mapFirebaseAuthError(err));
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setAuthNotice('Verification email sent. Check your inbox and spam folder.');
      return true;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const checkAccessStatus = useCallback(async () => {
    if (!auth.currentUser) return;
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshedUser = auth.currentUser;
      setFirebaseUser(refreshedUser);
      setEmailVerified(Boolean(refreshedUser.emailVerified));
      const p = await ensureUserProfile(refreshedUser);
      setProfile(p);
      if (!refreshedUser.emailVerified) {
        setAuthNotice('Email is not verified yet. Open the link we sent to your inbox, then check again.');
      } else if (p.status === 'Pending') {
        setAuthNotice('Your email is verified. Still waiting for an Admin to approve your account.');
      } else if (p.status === 'Inactive') {
        setAuthError('Your account is inactive. Contact your Admin for access.');
      } else {
        await refreshSettings();
      }
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  }, [ensureUserProfile, refreshSettings]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setEmailVerified(false);
    setProfile(null);
    setAuthError(null);
    setAuthNotice(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        emailVerified,
        profile,
        settings,
        authReady,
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
        refreshSettings,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
