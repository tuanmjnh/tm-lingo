'use client';

import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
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
  isUsingFirstPartyAuthDomain,
} from '@/lib/firebase';
import {
  getPlatformInfo,
  sanitizeSameOriginReturnPath,
} from '@/lib/platform';

export const isFirebaseAuthConfigured = isFirebaseConfigured;

const GOOGLE_REDIRECT_MARKER_KEY = 'tm_lingo_google_redirect_v1';
const GOOGLE_REDIRECT_FLAG_KEY = 'google_auth_redirecting';
const REDIRECT_MARKER_TTL_MS = 5 * 60 * 1000;

interface GoogleRedirectMarker {
  startedAt: number;
  returnPath: string;
}

export interface GoogleSignInOutcome {
  mode: 'popup' | 'redirect';
  user: User | null;
}

export interface GoogleRedirectCompletion {
  handled: boolean;
  user: User | null;
  returnPath: string | null;
  error: unknown | null;
}

let redirectCompletionPromise: Promise<GoogleRedirectCompletion> | null = null;

function requireAuth(): Auth {
  if (!auth) {
    throw new Error(
      'Firebase chưa được cấu hình. Vui lòng thiết lập các biến môi trường NEXT_PUBLIC_FIREBASE_* (xem .env.example).'
    );
  }
  return auth;
}

function readRedirectMarker(): GoogleRedirectMarker | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(GOOGLE_REDIRECT_MARKER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GoogleRedirectMarker>;
    if (
      typeof parsed.startedAt !== 'number' ||
      Date.now() - parsed.startedAt > REDIRECT_MARKER_TTL_MS
    ) {
      window.sessionStorage.removeItem(GOOGLE_REDIRECT_MARKER_KEY);
      return null;
    }
    return {
      startedAt: parsed.startedAt,
      returnPath: sanitizeSameOriginReturnPath(parsed.returnPath),
    };
  } catch {
    return null;
  }
}

function saveRedirectMarker(returnPath: string): void {
  if (typeof window === 'undefined') return;
  try {
    // Store ONLY lightweight non-sensitive UX state — never OAuth tokens or secrets
    const marker: GoogleRedirectMarker = {
      startedAt: Date.now(),
      returnPath: sanitizeSameOriginReturnPath(returnPath),
    };
    window.sessionStorage.setItem(
      GOOGLE_REDIRECT_MARKER_KEY,
      JSON.stringify(marker)
    );
    window.sessionStorage.setItem(GOOGLE_REDIRECT_FLAG_KEY, 'true');
  } catch {
    // ignore storage errors in private mode
  }
}

export function clearPendingGoogleRedirect(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(GOOGLE_REDIRECT_MARKER_KEY);
    window.sessionStorage.removeItem(GOOGLE_REDIRECT_FLAG_KEY);
  } catch {
    // ignore
  }
}

export function hasPendingGoogleRedirect(): boolean {
  return readRedirectMarker() !== null;
}

export function isRedirectingAuth(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.sessionStorage.getItem(GOOGLE_REDIRECT_FLAG_KEY) === 'true' ||
      hasPendingGoogleRedirect()
    );
  } catch {
    return false;
  }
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

  if (combined.includes('auth/embedded-iframe-unsupported')) {
    return isVi
      ? 'Đăng nhập Google không khả dụng bên trong khung nhúng (iframe). Vui lòng mở trực tiếp địa chỉ TM-Lingo trên một tab trình duyệt độc lập rồi thử lại.'
      : 'Google Sign-In cannot run inside an embedded frame. Please open TM-Lingo directly in a top-level browser tab and try again.';
  }

  if (combined.includes('redirect_uri_mismatch')) {
    const redirectUri =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}/__/auth/handler`
        : 'https://<ten-mien>/__/auth/handler';
    return isVi
      ? `Chưa khai báo Redirect URI cho Google OAuth. Vào Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Web Client và thêm "${redirectUri}" vào Authorized redirect URIs (hoặc đăng nhập bằng Email/Mật khẩu bên dưới).`
      : `Google OAuth Redirect URI is not registered yet. Add "${redirectUri}" to Authorized redirect URIs in Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Web Client (or sign in with Email/Password below).`;
  }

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
      ? 'Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng bấm "Cho phép" (Allow) khi Safari/trình duyệt hỏi mở cửa sổ đăng nhập rồi thử lại, hoặc đăng nhập bằng Email/Mật khẩu bên dưới.'
      : 'The browser blocked the Google sign-in window. Please tap "Allow" when Safari or your browser asks to open the sign-in window and try again, or sign in with Email/Password below.';
  }

  if (
    combined.includes('auth/popup-closed-by-user') ||
    combined.includes('auth/cancelled-popup-request') ||
    combined.includes('auth/redirect-cancelled-by-user')
  ) {
    return isVi
      ? 'Quá trình đăng nhập Google đã bị huỷ trước khi hoàn tất. Bạn có thể bấm thử lại bất cứ lúc nào.'
      : 'Google sign-in was cancelled before finishing. You can try again anytime.';
  }

  if (combined.includes('auth/account-exists-with-different-credential')) {
    return isVi
      ? 'Email này đã được đăng ký bằng phương thức khác (ví dụ Email/Mật khẩu). Vui lòng đăng nhập bằng phương thức ban đầu.'
      : 'An account already exists with this email using a different sign-in method. Please sign in with your original method.';
  }

  if (combined.includes('auth/network-request-failed')) {
    return isVi
      ? 'Không thể kết nối mạng để xác thực Google. Vui lòng kiểm tra kết nối Internet và thử lại.'
      : 'Network error during Google sign-in. Please check your connection and try again.';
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
    (isVi
      ? 'Đăng nhập không thành công. Vui lòng thử lại.'
      : 'Sign-in failed. Please try again.')
  );
}

export async function getParentIdToken(
  forceRefresh = false
): Promise<string | null> {
  const user = auth?.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

/**
 * Adaptive Google OAuth sign-in:
 * - Embedded iframe: rejects cleanly with actionable top-level tab instruction.
 * - First-party /__/auth/* proxy domain on iOS / mobile / standalone PWA:
 *   uses signInWithRedirect + getRedirectResult (same-origin, ITP-proof).
 * - Default <projectId>.firebaseapp.com (e.g. AI Studio managed *.run.app)
 *   or top-level desktop browser: calls signInWithPopup synchronously inside
 *   the click/tap gesture (no prior await when auth is ready), avoiding both
 *   redirect_uri_mismatch and Safari ITP third-party redirect cookie drops.
 */
export async function signInParentWithGoogle(
  returnPath?: string
): Promise<GoogleSignInOutcome> {
  const platform = getPlatformInfo();
  if (platform.isEmbedded) {
    const err = new Error('Embedded frame cannot complete Google OAuth') as Error & {
      code?: string;
    };
    err.code = 'auth/embedded-iframe-unsupported';
    throw err;
  }

  // Only await runtime init if auth is not ready yet — preserving Safari's
  // synchronous user-gesture token for signInWithPopup on iPhone & iOS PWA.
  if (!auth) {
    await ensureFirebaseClientReady();
  }
  const authInstance = requireAuth();

  const triggerRedirect = async (): Promise<GoogleSignInOutcome> => {
    const currentPath =
      returnPath ??
      (typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.search}`
        : '/');
    saveRedirectMarker(currentPath);
    await signInWithRedirect(authInstance, googleProvider);
    return { mode: 'redirect', user: null };
  };

  const useFirstPartyRedirect =
    platform.shouldUseRedirectAuth && isUsingFirstPartyAuthDomain();

  if (useFirstPartyRedirect) {
    return triggerRedirect();
  }

  try {
    const result = await signInWithPopup(authInstance, googleProvider);
    return { mode: 'popup', user: result.user };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    // On non-iOS browsers, fall back to redirect if a popup blocker intervened.
    // On iOS with cross-origin firebaseapp.com, redirect is blocked by Safari ITP,
    // so we surface the actionable Allow-popup guidance instead.
    if (code === 'auth/popup-blocked' && !platform.isIOS) {
      return triggerRedirect();
    }
    throw err;
  }
}

/**
 * Idempotent redirect completion called once during app auth bootstrap.
 * Deduplicated across React Strict Mode double-mounts and always clears
 * the pending redirect marker once resolved or failed.
 */
export function completeParentGoogleRedirect(): Promise<GoogleRedirectCompletion> {
  if (redirectCompletionPromise) {
    return redirectCompletionPromise;
  }

  redirectCompletionPromise = (async () => {
    const marker = readRedirectMarker();
    const ready = await ensureFirebaseClientReady();
    if (!ready || !auth) {
      if (marker) clearPendingGoogleRedirect();
      return {
        handled: Boolean(marker),
        user: null,
        returnPath: marker?.returnPath ?? null,
        error: null,
      };
    }

    try {
      const result = await getRedirectResult(auth);
      clearPendingGoogleRedirect();
      return {
        handled: Boolean(marker || result?.user),
        user: result?.user ?? null,
        returnPath: marker?.returnPath ?? null,
        error: null,
      };
    } catch (error) {
      clearPendingGoogleRedirect();
      return {
        handled: true,
        user: null,
        returnPath: marker?.returnPath ?? null,
        error,
      };
    }
  })();

  return redirectCompletionPromise;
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
  clearPendingGoogleRedirect();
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
