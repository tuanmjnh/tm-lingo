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

export function formatFirebaseAuthError(
  error: unknown,
  locale = 'vi'
): string {
  const isVi = locale === 'vi';
  const rawMessage =
    error instanceof Error ? error.message : String(error ?? '');
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const combined = `${code} ${rawMessage}`.toLowerCase();

  if (combined.includes('auth/unauthorized-domain')) {
    const host =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : '';
    if (isVi) {
      return host
        ? `Tên miền "${host}" chưa được cấp phép đăng nhập Google trong Firebase Console. Vào Authentication → Settings → Authorized domains và thêm "${host}" (hoặc đăng nhập tạm bằng Email/Mật khẩu bên dưới).`
        : 'Tên miền hiện tại chưa có trong danh sách Authorized domains của Firebase Console (Authentication → Settings → Authorized domains).';
    }
    return host
      ? `Domain "${host}" is not authorized for Google Sign-In in Firebase Console. Add "${host}" under Authentication → Settings → Authorized domains (or sign in with Email/Password below).`
      : 'This domain is not listed under Firebase Console → Authentication → Settings → Authorized domains.';
  }

  if (combined.includes('auth/popup-blocked')) {
    return isVi
      ? 'Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng cho phép pop-up cho trang này và thử lại.'
      : 'The browser blocked the Google sign-in pop-up. Please allow pop-ups for this site and try again.';
  }

  if (combined.includes('auth/popup-closed-by-user')) {
    return isVi
      ? 'Cửa sổ đăng nhập Google đã được đóng trước khi hoàn tất.'
      : 'The Google sign-in window was closed before completing sign-in.';
  }

  if (combined.includes('auth/operation-not-allowed')) {
    return isVi
      ? 'Phương thức đăng nhập này chưa được bật trong Firebase Console (Authentication → Sign-in method).'
      : 'This sign-in method is not enabled in Firebase Console (Authentication → Sign-in method).';
  }

  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/user-not-found')
  ) {
    return isVi
      ? 'Email hoặc mật khẩu chưa chính xác. Vui lòng kiểm tra lại.'
      : 'Incorrect email or password. Please check and try again.';
  }

  if (combined.includes('auth/email-already-in-use')) {
    return isVi
      ? 'Email này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập.'
      : 'This email is already registered. Please switch to Sign In.';
  }

  if (combined.includes('auth/too-many-requests')) {
    return isVi
      ? 'Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.'
      : 'Too many attempts. Please wait a moment and try again.';
  }

  return (
    rawMessage ||
    (isVi ? 'Đăng nhập không thành công. Vui lòng thử lại.' : 'Sign-in failed. Please try again.')
  );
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
