import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import {
  getMessaging,
  getToken,
  isSupported as isMessagingSupported,
} from 'firebase/messaging';

// Static dot-access is required so Next.js inlines NEXT_PUBLIC_* into client bundles.
const apiKey = (
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
  process.env.VITE_FIREBASE_API_KEY ||
  ''
).trim();
const authDomain = (
  process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
  process.env.VITE_FIREBASE_AUTH_DOMAIN ||
  ''
).trim();
const projectId = (
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  process.env.VITE_FIREBASE_PROJECT_ID ||
  ''
).trim();
const storageBucket = (
  process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
  process.env.VITE_FIREBASE_STORAGE_BUCKET ||
  ''
).trim();
const messagingSenderId = (
  process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
  process.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
  ''
).trim();
const appId = (
  process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
  process.env.VITE_FIREBASE_APP_ID ||
  ''
).trim();
const measurementId = (
  process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ||
  process.env.VITE_FIREBASE_MEASUREMENT_ID ||
  ''
).trim();
const firestoreDatabaseId = (
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID ||
  process.env.VITE_FIREBASE_DATABASE_ID ||
  ''
).trim();

export const isFirebaseConfigured = Boolean(apiKey && projectId);
export const firebaseProjectId = projectId;
export const firebaseDatabaseId = firestoreDatabaseId;

const forceDefaultAuthDomain =
  (process.env.NEXT_PUBLIC_FIREBASE_USE_DEFAULT_AUTH_DOMAIN || '')
    .trim()
    .toLowerCase() === 'true';

const firstPartyAuthHostsRaw = (
  process.env.NEXT_PUBLIC_FIREBASE_FIRST_PARTY_AUTH_HOSTS || ''
).trim();

const allowedFirstPartyAuthHosts = new Set(
  firstPartyAuthHostsRaw
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
);

/**
 * Resolves Firebase authDomain safely:
 * - Uses current window.location.host ONLY when explicitly allowlisted via
 *   FIREBASE_FIRST_PARTY_AUTH_HOSTS / NEXT_PUBLIC_FIREBASE_FIRST_PARTY_AUTH_HOSTS
 *   (or when configuredAuthDomain already matches window.location.host) so hosts
 *   whose /__/auth/handler is NOT registered in GCP OAuth Credentials (such as
 *   AI Studio *.run.app preview/shared URLs) never fail with redirect_uri_mismatch.
 * - Otherwise uses configuredAuthDomain or <projectId>.firebaseapp.com.
 */
export function resolveClientAuthDomain(
  configuredAuthDomain: string,
  configuredProjectId: string
): string {
  const fallback =
    configuredAuthDomain.trim() ||
    (configuredProjectId.trim() ? `${configuredProjectId.trim()}.firebaseapp.com` : '');

  if (typeof window === 'undefined' || forceDefaultAuthDomain) {
    return fallback;
  }

  const hostname = window.location.hostname.toLowerCase();
  const host = window.location.host.toLowerCase();
  const isLocalHost =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.endsWith('.local');

  if (!isLocalHost && window.location.protocol === 'https:' && host) {
    if (
      allowedFirstPartyAuthHosts.has(hostname) ||
      allowedFirstPartyAuthHosts.has(host) ||
      fallback.toLowerCase() === host
    ) {
      return window.location.host;
    }
  }

  return fallback;
}

const firebaseConfig = {
  apiKey,
  authDomain: resolveClientAuthDomain(authDomain, projectId),
  projectId,
  storageBucket: storageBucket || (projectId ? `${projectId}.firebasestorage.app` : ''),
  messagingSenderId,
  appId,
  ...(measurementId ? { measurementId } : {}),
};

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let activeAuthDomain = firebaseConfig.authDomain;
let runtimeVapidKey = (
  process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
  process.env.VITE_FIREBASE_VAPID_KEY ||
  ''
).trim();
let runtimeInitPromise: Promise<boolean> | null = null;

export function getActiveFirebaseAuthDomain(): string {
  return activeAuthDomain;
}

/**
 * Returns true when Firebase Auth is initialized with the current origin's host
 * (meaning the same-origin /__/auth/* reverse proxy is active and whitelisted).
 */
export function isUsingFirstPartyAuthDomain(): boolean {
  if (typeof window === 'undefined' || !activeAuthDomain) return false;
  return activeAuthDomain.toLowerCase() === window.location.host.toLowerCase();
}

function initFirebaseInstances(cfg: {
  apiKey: string;
  authDomain?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  measurementId?: string;
  databaseId?: string;
  vapidKey?: string;
}): boolean {
  if (!cfg.apiKey || !cfg.projectId) return false;
  if (app && auth && db) return true;

  const resolvedDomain = resolveClientAuthDomain(
    cfg.authDomain || '',
    cfg.projectId
  );
  activeAuthDomain = resolvedDomain;

  const options = {
    apiKey: cfg.apiKey,
    authDomain: resolvedDomain,
    projectId: cfg.projectId,
    storageBucket: cfg.storageBucket || `${cfg.projectId}.firebasestorage.app`,
    messagingSenderId: cfg.messagingSenderId || '',
    appId: cfg.appId || '',
    ...(cfg.measurementId ? { measurementId: cfg.measurementId } : {}),
  };

  app = getApps().length > 0 ? getApp() : initializeApp(options);
  const dbId = (cfg.databaseId || '').trim();
  db =
    dbId && dbId !== '(default)'
      ? getFirestore(app, dbId)
      : getFirestore(app);
  auth = getAuth(app);
  if (typeof window !== 'undefined') {
    // Configure local persistence upfront so signInWithPopup can run
    // synchronously inside user tap gestures on iOS Safari / PWA.
    void setPersistence(auth, browserLocalPersistence).catch(() => undefined);
  }
  if (cfg.vapidKey?.trim()) {
    runtimeVapidKey = cfg.vapidKey.trim();
  }
  return true;
}

if (isFirebaseConfigured) {
  initFirebaseInstances({
    apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId,
    appId,
    measurementId,
    databaseId: firestoreDatabaseId,
    vapidKey: runtimeVapidKey,
  });
}

export async function ensureFirebaseClientReady(): Promise<boolean> {
  if (app && auth && db) return true;
  if (typeof window === 'undefined') return false;
  if (runtimeInitPromise) return runtimeInitPromise;

  runtimeInitPromise = (async () => {
    try {
      const res = await fetch('/api/v1/auth/firebase-config', {
        cache: 'no-store',
      });
      if (!res.ok) return false;
      const data = (await res.json()) as {
        configured?: boolean;
        apiKey?: string;
        authDomain?: string;
        projectId?: string;
        storageBucket?: string;
        messagingSenderId?: string;
        appId?: string;
        measurementId?: string;
        databaseId?: string;
        vapidKey?: string;
      };
      if (!data.configured || !data.apiKey || !data.projectId) {
        return false;
      }
      return initFirebaseInstances({
        apiKey: data.apiKey,
        authDomain: data.authDomain,
        projectId: data.projectId,
        storageBucket: data.storageBucket,
        messagingSenderId: data.messagingSenderId,
        appId: data.appId,
        measurementId: data.measurementId,
        databaseId: data.databaseId,
        vapidKey: data.vapidKey,
      });
    } catch {
      return false;
    }
  })();

  return runtimeInitPromise;
}

export { app, auth, db };
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function requestFcmWebPushToken(): Promise<string | null> {
  await ensureFirebaseClientReady();
  if (!app) return null;
  const vapidKey = runtimeVapidKey;
  if (!vapidKey) return null;
  const supported = await isMessagingSupported().catch(() => false);
  if (!supported) return null;

  const registration =
    'serviceWorker' in navigator
      ? await navigator.serviceWorker.ready
      : undefined;
  const messaging = getMessaging(app);
  return getToken(messaging, {
    vapidKey,
    serviceWorkerRegistration: registration,
  });
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function isFirestoreOfflineError(error: unknown): boolean {
  if (!error) return false;
  const code =
    typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '').toLowerCase()
      : '';
  const msg =
    error instanceof Error
      ? error.message.toLowerCase()
      : String(error).toLowerCase();
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('failed to get document because the client is offline') ||
    msg.includes('network error')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  if (isFirestoreOfflineError(error)) {
    console.warn('Firestore offline: ', JSON.stringify(errInfo));
  } else {
    console.error('Firestore Error: ', JSON.stringify(errInfo));
  }
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (typeof window === 'undefined' || !db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.warn('Firebase client is currently offline.');
    }
  }
}

if (typeof window !== 'undefined' && db) {
  void testConnection();
}
