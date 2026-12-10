import { NextRequest, NextResponse } from 'next/server';

const PROJECT_ID_RE = /^[a-z0-9-]+$/;
const SAFE_SEGMENT_RE = /^[a-zA-Z0-9._-]+$/;

const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-length',
]);

const HOP_BY_HOP_RESPONSE_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-encoding',
  'content-length',
]);

function resolveFirebaseProjectId(): string | null {
  const raw = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    ''
  ).trim();
  if (!raw || !PROJECT_ID_RE.test(raw)) {
    return null;
  }
  return raw;
}

/**
 * Transparent same-origin reverse proxy for Firebase Auth helper routes
 * (`/__/auth/**` and `/__/firebase/**`) enabling reliable Google OAuth redirect
 * on iOS Safari and standalone PWAs across Cloudflare Workers (OpenNext),
 * Vercel, and Netlify without browser-visible cross-origin redirects.
 */
export async function proxyFirebaseAuthHelper(
  request: NextRequest,
  namespace: 'auth' | 'firebase',
  rawSegments: string[]
): Promise<NextResponse> {
  const projectId = resolveFirebaseProjectId();
  if (!projectId) {
    return NextResponse.json(
      { error: 'Firebase project ID is not configured for auth proxy.' },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  if (!Array.isArray(rawSegments) || rawSegments.length === 0) {
    return NextResponse.json(
      { error: 'Missing Firebase helper path.' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  for (const segment of rawSegments) {
    if (
      !segment ||
      segment === '.' ||
      segment === '..' ||
      !SAFE_SEGMENT_RE.test(segment)
    ) {
      return NextResponse.json(
        { error: 'Invalid proxy path segment.' },
        { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
      );
    }
  }

  const upstreamHost = `${projectId}.firebaseapp.com`;
  const upstreamPath = `/__/${namespace}/${rawSegments
    .map((s) => encodeURIComponent(s))
    .join('/')}`;
  const upstreamUrl = new URL(upstreamPath, `https://${upstreamHost}`);
  upstreamUrl.search = request.nextUrl.search;

  const forwardHeaders = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (!HOP_BY_HOP_REQUEST_HEADERS.has(lower)) {
      forwardHeaders.set(key, value);
    }
  });
  forwardHeaders.set('x-forwarded-host', request.nextUrl.host);
  forwardHeaders.set(
    'x-forwarded-proto',
    request.nextUrl.protocol.replace(':', '') || 'https'
  );

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
  const body = hasBody ? await request.arrayBuffer() : undefined;

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(upstreamUrl.toString(), {
      method,
      headers: forwardHeaders,
      body,
      redirect: 'manual',
    });
  } catch {
    return NextResponse.json(
      { error: 'Upstream Firebase Auth helper is temporarily unreachable.' },
      { status: 502, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  const responseHeaders = new Headers();
  upstreamRes.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP_RESPONSE_HEADERS.has(lower)) return;
    if (lower === 'set-cookie') {
      responseHeaders.append(key, value);
    } else {
      responseHeaders.set(key, value);
    }
  });

  // Never allow edge CDNs (Cloudflare/Vercel/Netlify) or SW to cache OAuth helpers
  responseHeaders.set('Cache-Control', 'private, no-store, max-age=0');

  const responseBody =
    method === 'HEAD' ? null : await upstreamRes.arrayBuffer();

  return new NextResponse(responseBody, {
    status: upstreamRes.status,
    statusText: upstreamRes.statusText,
    headers: responseHeaders,
  });
}
