'use client';

import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  auth,
  ensureFirebaseClientReady,
  googleProvider,
  isFirebaseConfigured,
} from '@/lib/firebase';

export const isFirebaseAuthConfigured = isFirebaseConfigured;

function requireAuth(): Auth {
  if (!auth) {
    throw new Error(
      'Firebase chưa được cấu hình. Vui lòng thiết lập các biến môi trường NEXT_PUBLIC_FIREBASE_* (xem .env.example).'
    );
  }
  return auth;
}

export async function getParentIdToken(forceRefresh = false): Promise<string | null> {
  const user = auth?.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export async function signInParentWithGoogle(): Promise<User> {
  await ensureFirebaseClientReady();
  const authInstance = requireAuth();
  await setPersistence(authInstance, browserLocalPersistence);
  const result = await signInWithPopup(authInstance, googleProvider);
  return result.user;
}

export async function signInParentWithEmail(
  email: string,
  password: string
): Promise<User> {
  await ensureFirebaseClientReady();
  const result = await signInWithEmailAndPassword(
    requireAuth(),
    email.trim(),
    password
  );
  return result.user;
}

export async function signUpParentWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  await ensureFirebaseClientReady();
  const result = await createUserWithEmailAndPassword(
    requireAuth(),
    email.trim(),
    password
  );
  if (displayName?.trim()) {
    await updateProfile(result.user, { displayName: displayName.trim() });
  }
  try {
    await sendEmailVerification(result.user);
  } catch {
    // Non-fatal if verification email rate-limited
  }
  return result.user;
}

export async function resendParentVerificationEmail(): Promise<void> {
  const user = auth?.currentUser;
  if (!user) return;
  await sendEmailVerification(user);
}

export async function reloadParentAuthUser(): Promise<User | null> {
  const currentAuth = auth;
  const user = currentAuth?.currentUser;
  if (!user) return null;
  await user.reload();
  await user.getIdToken(true);
  return currentAuth.currentUser;
}

export async function signOutParent(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeParentAuth(
  callback: (user: User | null) => void
): () => void {
  if (auth) {
    try {
      return onAuthStateChanged(
        auth,
        callback,
        () => {
          callback(null);
        }
      );
    } catch {
      callback(null);
      return () => undefined;
    }
  }

  let cancelled = false;
  let innerUnsub: (() => void) | null = null;
  void ensureFirebaseClientReady().then((ready) => {
    if (cancelled) return;
    if (!ready || !auth) {
      callback(null);
      return;
    }
    try {
      innerUnsub = onAuthStateChanged(
        auth,
        callback,
        () => {
          callback(null);
        }
      );
    } catch {
      callback(null);
    }
  });

  return () => {
    cancelled = true;
    innerUnsub?.();
  };
}
