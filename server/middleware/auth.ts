import type { NextFunction, Request, Response } from 'express';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };
import { canAccessWorkspace, isInitialAdminEmail } from '../auth/policy.ts';

if (!getApps().length) {
  initializeApp({ projectId: firebaseConfig.projectId });
}

const adminAuth = getAuth();
const SAFE_UID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified: boolean;
    name?: string;
    idToken: string;
  };
}

export interface RemoteUserProfile {
  status: string;
  role: string;
  displayName?: string;
}

/**
 * Fetches the caller's own user document from Firestore REST API using their
 * own verified Firebase ID token (no IAM/service-account elevation required;
 * strictly enforced by firestore.rules).
 */
export async function fetchOwnUserProfile(
  uid: string,
  idToken: string
): Promise<RemoteUserProfile | null> {
  if (!SAFE_UID_REGEX.test(uid)) return null;
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(dbId)}/documents/users/${encodeURIComponent(uid)}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Unable to verify account status (HTTP ${res.status}).`);
  }

  const doc = (await res.json()) as {
    fields?: {
      status?: { stringValue?: string };
      role?: { stringValue?: string };
      displayName?: { stringValue?: string };
    };
  };
  const fields = doc.fields;
  if (!fields) return null;
  return {
    status: fields.status?.stringValue || 'Pending',
    role: fields.role?.stringValue || 'Employee',
    displayName: fields.displayName?.stringValue,
  };
}

/**
 * Verifies the Firebase ID token signature without rejecting unverified emails.
 * Used strictly by auth status endpoints so newly registered users can see
 * their verification and approval status.
 */
export async function requireFirebaseTokenAny(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing bearer token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Empty bearer token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: Boolean(decoded.email_verified),
      name: decoded.name,
      idToken: token,
    };
    next();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid token';
    console.warn('Auth verification failed:', message);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

/**
 * Verifies a Firebase ID token, requires a verified email address, AND checks
 * that the user's account is approved (Active) or matches the server-side
 * INITIAL_ADMIN_EMAIL environment variable.
 */
export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing bearer token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Empty bearer token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const emailVerified = Boolean(decoded.email_verified);
    if (!emailVerified) {
      res.status(403).json({ error: 'Verify your email address before accessing ProcureIQ.' });
      return;
    }

    if (!isInitialAdminEmail(decoded.email, emailVerified)) {
      const profile = await fetchOwnUserProfile(decoded.uid, token);
      const access = canAccessWorkspace({
        emailVerified,
        status: profile?.status ?? 'Pending',
      });
      if (!access.allowed) {
        res.status(403).json({ error: access.message, code: access.code });
        return;
      }
    }

    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified,
      name: decoded.name,
      idToken: token,
    };
    next();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid token';
    console.warn('Auth verification failed:', message);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}
