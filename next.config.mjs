import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: __dirname,
  allowedDevOrigins: [
    '**.run.app',
    '*.run.app',
    '**.googleusercontent.com',
    '**.aistudio.google.com',
    'aistudio.google.com',
    'localhost',
    '127.0.0.1',
  ],
  serverExternalPackages: ['@tuanmjnh/tm-ai-client', '@tuanmjnh/tm-hub-client'],
  turbopack: {
    resolveAlias: {
      fs: { browser: './lib/audio/emptyNodeStub.ts' },
      path: { browser: './lib/audio/emptyNodeStub.ts' },
    },
  },
  images: {
    // Images are served as-is from the asset registry / object storage.
    unoptimized: true,
  },
  env: Object.fromEntries(
    Object.entries({
      NEXT_PUBLIC_HUB_URL:
        process.env.NEXT_PUBLIC_HUB_URL ||
        process.env.VITE_PUBLIC_HUB_URL ||
        process.env.HUB_BASE_URL ||
        process.env.HUB_URL,
      NEXT_PUBLIC_HUB_APP_ID:
        process.env.NEXT_PUBLIC_HUB_APP_ID ||
        process.env.VITE_PUBLIC_HUB_APP_ID ||
        process.env.HUB_APP_ID,
      NEXT_PUBLIC_AUTH_PROVIDER:
        process.env.NEXT_PUBLIC_AUTH_PROVIDER ||
        process.env.AUTH_PROVIDER,
      NEXT_PUBLIC_FIREBASE_API_KEY:
        process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
        process.env.VITE_FIREBASE_API_KEY,
      NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN:
        process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
        process.env.VITE_FIREBASE_AUTH_DOMAIN,
      NEXT_PUBLIC_FIREBASE_PROJECT_ID:
        process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
        process.env.FIREBASE_PROJECT_ID ||
        process.env.VITE_FIREBASE_PROJECT_ID,
      NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET:
        process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
        process.env.VITE_FIREBASE_STORAGE_BUCKET,
      NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
        process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
        process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      NEXT_PUBLIC_FIREBASE_APP_ID:
        process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
        process.env.VITE_FIREBASE_APP_ID,
      NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID:
        process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID ||
        process.env.VITE_FIREBASE_MEASUREMENT_ID,
      NEXT_PUBLIC_FIREBASE_DATABASE_ID:
        process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID ||
        process.env.VITE_FIREBASE_DATABASE_ID,
      NEXT_PUBLIC_FIREBASE_VAPID_KEY:
        process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
        process.env.VITE_FIREBASE_VAPID_KEY,
      NEXT_PUBLIC_FIREBASE_FIRST_PARTY_AUTH_HOSTS:
        process.env.NEXT_PUBLIC_FIREBASE_FIRST_PARTY_AUTH_HOSTS ||
        process.env.FIREBASE_FIRST_PARTY_AUTH_HOSTS,
      NEXT_PUBLIC_FIREBASE_USE_DEFAULT_AUTH_DOMAIN:
        process.env.NEXT_PUBLIC_FIREBASE_USE_DEFAULT_AUTH_DOMAIN ||
        process.env.FIREBASE_USE_DEFAULT_AUTH_DOMAIN,
    }).filter(([, v]) => Boolean(v && v.trim()))
  ),
  async rewrites() {
    const rawProjectId = (
      process.env.FIREBASE_PROJECT_ID ||
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
      process.env.VITE_FIREBASE_PROJECT_ID ||
      ''
    ).trim();
    const validProjectId = /^[a-z0-9-]+$/.test(rawProjectId) ? rawProjectId : '';

    // Reverse proxy /__/auth/* and /__/firebase/* to Firebase Hosting helper domain
    // so iOS Safari / iPhone PWA OAuth redirects stay same-origin and bypass ITP.
    // Falls back to runtime API route proxy when projectId is injected only at runtime.
    return [
      {
        source: '/__/auth/:path*',
        destination: validProjectId
          ? `https://${validProjectId}.firebaseapp.com/__/auth/:path*`
          : '/api/v1/auth/firebase-proxy/auth/:path*',
      },
      {
        source: '/__/firebase/:path*',
        destination: validProjectId
          ? `https://${validProjectId}.firebaseapp.com/__/firebase/:path*`
          : '/api/v1/auth/firebase-proxy/firebase/:path*',
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/__/auth/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-store, max-age=0',
          },
        ],
      },
      {
        source: '/__/firebase/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'private, no-store, max-age=0',
          },
        ],
      },
      {
        source: '/(dev-sw|sw|push-sw).js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, max-age=0',
          },
          {
            key: 'Service-Worker-Allowed',
            value: '/',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
