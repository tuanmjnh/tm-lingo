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
  images: {
    // Images are served as-is from the asset registry / object storage.
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_HUB_URL:
      process.env.NEXT_PUBLIC_HUB_URL ||
      process.env.VITE_PUBLIC_HUB_URL ||
      process.env.HUB_BASE_URL ||
      process.env.HUB_URL ||
      '',
    // No default: a wrong id makes every Hub call answer "Invalid or inactive
    // App ID", so an unset value must stay visibly empty.
    NEXT_PUBLIC_HUB_APP_ID:
      process.env.NEXT_PUBLIC_HUB_APP_ID ||
      process.env.VITE_PUBLIC_HUB_APP_ID ||
      process.env.HUB_APP_ID ||
      '',
    NEXT_PUBLIC_AUTH_PROVIDER:
      process.env.NEXT_PUBLIC_AUTH_PROVIDER ||
      process.env.AUTH_PROVIDER ||
      'hub',
    NEXT_PUBLIC_FIREBASE_VAPID_KEY:
      process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ||
      process.env.VITE_FIREBASE_VAPID_KEY ||
      '',
  },
  async headers() {
    return [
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
