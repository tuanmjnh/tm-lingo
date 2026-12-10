import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const VALID_HOSTNAME_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;

function extractRequestHostname(request: NextRequest): string | null {
  const raw = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    request.nextUrl.hostname ||
    ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();
  const withoutPort = raw.replace(/:\d+$/, '');
  if (!withoutPort || !VALID_HOSTNAME_RE.test(withoutPort)) {
    return null;
  }
  return withoutPort;
}

function isHttpsRequest(request: NextRequest): boolean {
  const forwardedProto = (request.headers.get('x-forwarded-proto') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (forwardedProto) return forwardedProto === 'https';
  return request.nextUrl.protocol === 'https:';
}

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.endsWith('.local')
  );
}

function resolveFirstPartyAuthDomain(
  request: NextRequest,
  configuredAuthDomain: string,
  projectId: string
): string {
  const fallback =
    configuredAuthDomain || (projectId ? `${projectId}.firebaseapp.com` : '');

  const forceDefault =
    (
      process.env.FIREBASE_USE_DEFAULT_AUTH_DOMAIN ||
      process.env.NEXT_PUBLIC_FIREBASE_USE_DEFAULT_AUTH_DOMAIN ||
      ''
    )
      .trim()
      .toLowerCase() === 'true';
  if (forceDefault) {
    return fallback;
  }

  const reqHost = extractRequestHostname(request);
  const allowlistRaw = (
    process.env.FIREBASE_FIRST_PARTY_AUTH_HOSTS || ''
  ).trim();
  if (allowlistRaw) {
    const allowedHosts = new Set(
      allowlistRaw
        .split(',')
        .map((h) => h.trim().toLowerCase())
        .filter((h) => VALID_HOSTNAME_RE.test(h))
    );
    if (reqHost && allowedHosts.has(reqHost)) {
      return reqHost;
    }
    return fallback;
  }

  // Default for HTTPS production/preview hosts: use current first-party host
  // paired with our /__/auth/* reverse proxy so iOS Safari / PWA bypasses ITP.
  if (reqHost && !isLocalHostname(reqHost) && isHttpsRequest(request)) {
    return reqHost;
  }

  return fallback;
}

/**
 * Exposes public Firebase Web Client configuration at runtime so deployments
 * across Cloudflare Workers, Vercel, Netlify, and Firebase Hosting can initialize
 * Firebase Auth with optional allowlisted first-party authDomain support.
 */
export async function GET(request: NextRequest) {
  const apiKey = (
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    process.env.VITE_FIREBASE_API_KEY ||
    ''
  ).trim();
  const configuredAuthDomain = (
    process.env.FIREBASE_AUTH_DOMAIN ||
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    process.env.VITE_FIREBASE_AUTH_DOMAIN ||
    ''
  ).trim();
  const projectId = (
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    process.env.FIREBASE_PROJECT_ID ||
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
  const databaseId = (
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID ||
    process.env.VITE_FIREBASE_DATABASE_ID ||
    ''
  ).trim();
  const vapidKey = (
    process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
    process.env.VITE_FIREBASE_VAPID_KEY ||
    ''
  ).trim();

  const authDomain = resolveFirstPartyAuthDomain(
    request,
    configuredAuthDomain,
    projectId
  );

  return NextResponse.json(
    {
      configured: Boolean(apiKey && projectId),
      apiKey,
      authDomain,
      projectId,
      storageBucket:
        storageBucket || (projectId ? `${projectId}.firebasestorage.app` : ''),
      messagingSenderId,
      appId,
      measurementId,
      databaseId,
      vapidKey,
    },
    {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    }
  );
}
