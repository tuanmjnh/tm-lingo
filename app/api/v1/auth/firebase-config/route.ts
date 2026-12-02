import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Exposes public Firebase Web Client configuration at runtime so deployments
 * that only configure Variables & Secrets at runtime (e.g. Cloudflare Workers)
 * can still initialize Firebase Authentication and Firestore in the browser.
 */
export async function GET() {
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

  return NextResponse.json(
    {
      configured: Boolean(apiKey && projectId),
      apiKey,
      authDomain: authDomain || (projectId ? `${projectId}.firebaseapp.com` : ''),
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
        'Cache-Control': 'no-store',
      },
    }
  );
}
