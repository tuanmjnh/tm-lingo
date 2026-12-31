import crypto from 'node:crypto';

// Next.js natively loads .env and .env.local; serverless/Cloudflare runtimes inject
// process.env dynamically per request. Reading process.env through live getters ensures
// Cloudflare Workers secrets and dynamic runtime env updates are always observed.

const EPHEMERAL_SESSION_FALLBACK = crypto.randomBytes(32).toString('hex');

function readStr(value: string | undefined, fallback = ''): string {
  return typeof value === 'string' && value.length > 0 ? value : fallback;
}

function readFirstStr(values: Array<string | undefined>, fallback = ''): string {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val;
    }
  }
  return fallback;
}

function readNodeEnv(): 'development' | 'test' | 'production' {
  const raw = process.env.NODE_ENV;
  if (raw === 'production' || raw === 'test') return raw;
  return 'development';
}

function readPort(): number {
  const raw = Number(process.env.PORT);
  if (Number.isInteger(raw) && raw >= 1 && raw <= 65535) return raw;
  return 3000;
}

export interface ServerEnv {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  APP_BASE_URL: string;
  CAPACITOR_SERVER_URL: string;
  VITE_APP_NAME: string;
  VITE_DEFAULT_INTERFACE_LOCALE: string;
  VITE_DEFAULT_LEARNING_LOCALE: string;
  FIREBASE_PROJECT_ID: string;
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: string;
  NEXT_PUBLIC_FIREBASE_DATABASE_ID: string;
  NEXT_PUBLIC_FIREBASE_VAPID_KEY: string;
  MONGODB_URI: string;
  MONGODB_DATABASE: string;
  AI_CONFIG_SECRET: string;
  AUTH_PROVIDER: string;
  AUTH_JWT_SECRET: string;
  ROOT_EMAIL: string;
  ROOT_USERNAME: string;
  ROOT_PASSWORD: string;
  ROOT_DISPLAY_NAME: string;
  ADMIN_EMAIL: string;
  ADMIN_USERNAME: string;
  ADMIN_PASSWORD: string;
  ADMIN_DISPLAY_NAME: string;
  GEMINI_API_KEY: string;
  GEMINI_TEXT_MODEL: string;
  GEMINI_IMAGE_MODEL: string;
  GEMINI_TTS_MODEL: string;
  OBJECT_STORAGE_ENDPOINT: string;
  OBJECT_STORAGE_REGION: string;
  OBJECT_STORAGE_BUCKET: string;
  OBJECT_STORAGE_ACCESS_KEY: string;
  OBJECT_STORAGE_SECRET_KEY: string;
  OBJECT_STORAGE_PUBLIC_BASE_URL: string;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  SUPABASE_STORAGE_BUCKET: string;
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
  B2_REGION: string;
  B2_BUCKET_NAME: string;
  B2_KEY_ID: string;
  B2_APPLICATION_KEY: string;
  B2_ENDPOINT: string;
  B2_PUBLIC_URL: string;
  UPLOADTHING_TOKEN: string;
  VAPID_SUBJECT: string;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  SESSION_SECRET: string;
}

export const env: ServerEnv = {
  get NODE_ENV() {
    return readNodeEnv();
  },
  get PORT() {
    return readPort();
  },
  get APP_BASE_URL() {
    return readStr(process.env.APP_BASE_URL, 'http://localhost:3000');
  },
  get CAPACITOR_SERVER_URL() {
    return readStr(process.env.CAPACITOR_SERVER_URL, 'https://app.tm-lingo.app');
  },
  get VITE_APP_NAME() {
    return readFirstStr(
      [process.env.NEXT_PUBLIC_APP_NAME, process.env.VITE_APP_NAME],
      'TM-Lingo'
    );
  },
  get VITE_DEFAULT_INTERFACE_LOCALE() {
    return readFirstStr(
      [
        process.env.NEXT_PUBLIC_DEFAULT_INTERFACE_LOCALE,
        process.env.VITE_DEFAULT_INTERFACE_LOCALE,
      ],
      'vi'
    );
  },
  get VITE_DEFAULT_LEARNING_LOCALE() {
    return readFirstStr(
      [
        process.env.NEXT_PUBLIC_DEFAULT_LEARNING_LOCALE,
        process.env.VITE_DEFAULT_LEARNING_LOCALE,
      ],
      'en'
    );
  },
  get FIREBASE_PROJECT_ID() {
    return readFirstStr([
      process.env.FIREBASE_PROJECT_ID,
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      process.env.VITE_FIREBASE_PROJECT_ID,
    ]);
  },
  get NEXT_PUBLIC_FIREBASE_PROJECT_ID() {
    return readFirstStr([
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      process.env.FIREBASE_PROJECT_ID,
      process.env.VITE_FIREBASE_PROJECT_ID,
    ]);
  },
  get NEXT_PUBLIC_FIREBASE_DATABASE_ID() {
    return readFirstStr([
      process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID,
      process.env.VITE_FIREBASE_DATABASE_ID,
    ]);
  },
  get NEXT_PUBLIC_FIREBASE_VAPID_KEY() {
    return readFirstStr([
      process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
      process.env.VITE_FIREBASE_VAPID_KEY,
    ]);
  },
  get MONGODB_URI() {
    return readStr(process.env.MONGODB_URI);
  },
  get MONGODB_DATABASE() {
    return readStr(process.env.MONGODB_DATABASE, 'tm_lingo');
  },
  get AI_CONFIG_SECRET() {
    return readStr(process.env.AI_CONFIG_SECRET);
  },
  get AUTH_PROVIDER() {
    return readFirstStr(
      [process.env.AUTH_PROVIDER, process.env.NEXT_PUBLIC_AUTH_PROVIDER],
      'tm-auth'
    );
  },
  get AUTH_JWT_SECRET() {
    return readStr(process.env.AUTH_JWT_SECRET);
  },
  get ROOT_EMAIL() {
    return readStr(process.env.ROOT_EMAIL);
  },
  get ROOT_USERNAME() {
    return readStr(process.env.ROOT_USERNAME);
  },
  get ROOT_PASSWORD() {
    return readStr(process.env.ROOT_PASSWORD);
  },
  get ROOT_DISPLAY_NAME() {
    return readStr(process.env.ROOT_DISPLAY_NAME);
  },
  get ADMIN_EMAIL() {
    return readStr(process.env.ADMIN_EMAIL);
  },
  get ADMIN_USERNAME() {
    return readStr(process.env.ADMIN_USERNAME);
  },
  get ADMIN_PASSWORD() {
    return readStr(process.env.ADMIN_PASSWORD);
  },
  get ADMIN_DISPLAY_NAME() {
    return readStr(process.env.ADMIN_DISPLAY_NAME);
  },
  get GEMINI_API_KEY() {
    return readStr(process.env.GEMINI_API_KEY);
  },
  get GEMINI_TEXT_MODEL() {
    return readStr(process.env.GEMINI_TEXT_MODEL, 'gemini-2.5-flash');
  },
  get GEMINI_IMAGE_MODEL() {
    return readStr(process.env.GEMINI_IMAGE_MODEL, 'gemini-2.5-flash-image');
  },
  get GEMINI_TTS_MODEL() {
    return readStr(process.env.GEMINI_TTS_MODEL, 'gemini-3.8-flash-lite-tts');
  },
  get OBJECT_STORAGE_ENDPOINT() {
    return readStr(process.env.OBJECT_STORAGE_ENDPOINT);
  },
  get OBJECT_STORAGE_REGION() {
    return readStr(process.env.OBJECT_STORAGE_REGION, 'auto');
  },
  get OBJECT_STORAGE_BUCKET() {
    return readStr(process.env.OBJECT_STORAGE_BUCKET, 'assets');
  },
  get OBJECT_STORAGE_ACCESS_KEY() {
    return readStr(process.env.OBJECT_STORAGE_ACCESS_KEY);
  },
  get OBJECT_STORAGE_SECRET_KEY() {
    return readStr(process.env.OBJECT_STORAGE_SECRET_KEY);
  },
  get OBJECT_STORAGE_PUBLIC_BASE_URL() {
    return readStr(process.env.OBJECT_STORAGE_PUBLIC_BASE_URL);
  },
  get SUPABASE_URL() {
    return readStr(process.env.SUPABASE_URL);
  },
  get SUPABASE_SERVICE_ROLE_KEY() {
    return readStr(process.env.SUPABASE_SERVICE_ROLE_KEY);
  },
  get SUPABASE_STORAGE_BUCKET() {
    return readStr(process.env.SUPABASE_STORAGE_BUCKET, 'assets');
  },
  get CLOUDINARY_CLOUD_NAME() {
    return readStr(process.env.CLOUDINARY_CLOUD_NAME);
  },
  get CLOUDINARY_API_KEY() {
    return readStr(process.env.CLOUDINARY_API_KEY);
  },
  get CLOUDINARY_API_SECRET() {
    return readStr(process.env.CLOUDINARY_API_SECRET);
  },
  get B2_REGION() {
    return readStr(process.env.B2_REGION, 'us-west-004');
  },
  get B2_BUCKET_NAME() {
    return readStr(process.env.B2_BUCKET_NAME);
  },
  get B2_KEY_ID() {
    return readStr(process.env.B2_KEY_ID);
  },
  get B2_APPLICATION_KEY() {
    return readStr(process.env.B2_APPLICATION_KEY);
  },
  get B2_ENDPOINT() {
    return readStr(process.env.B2_ENDPOINT);
  },
  get B2_PUBLIC_URL() {
    return readStr(process.env.B2_PUBLIC_URL);
  },
  get UPLOADTHING_TOKEN() {
    return readStr(process.env.UPLOADTHING_TOKEN);
  },
  get VAPID_SUBJECT() {
    return readStr(process.env.VAPID_SUBJECT, 'mailto:admin@tm-lingo.local');
  },
  get VAPID_PUBLIC_KEY() {
    return readStr(process.env.VAPID_PUBLIC_KEY);
  },
  get VAPID_PRIVATE_KEY() {
    return readStr(process.env.VAPID_PRIVATE_KEY);
  },
  get SESSION_SECRET() {
    return readStr(process.env.SESSION_SECRET);
  },
};

function decodeRaw32ByteKey(raw: string): Uint8Array | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return new Uint8Array(Buffer.from(trimmed, 'hex'));
  }
  if (
    /^[A-Za-z0-9+/_-]+={0,2}$/.test(trimmed) &&
    trimmed.length >= 43 &&
    trimmed.length <= 44
  ) {
    try {
      const normalized = trimmed.replace(/-/g, '+').replace(/_/g, '/');
      const decoded = Buffer.from(normalized, 'base64');
      if (decoded.byteLength === 32) {
        return new Uint8Array(decoded);
      }
    } catch {
      // fall through
    }
  }
  return null;
}

function sha256Bytes(value: string): Uint8Array {
  return new Uint8Array(crypto.createHash('sha256').update(value).digest());
}

/**
 * Returns a valid 32-byte Uint8Array AES-256-GCM key for encrypting AI & Storage credentials.
 * Prioritizes AI_CONFIG_SECRET (supporting 64-char hex, 32-byte base64, or passphrase),
 * then falls back to AUTH_JWT_SECRET, SESSION_SECRET, or an ephemeral fallback.
 */
export function getMasterEncryptionKey(): Uint8Array {
  const aiSecret = env.AI_CONFIG_SECRET.trim();
  if (aiSecret) {
    const rawKey = decodeRaw32ByteKey(aiSecret);
    if (rawKey) return rawKey;
    return sha256Bytes(`tm-lingo-config:${aiSecret}`);
  }

  const seed =
    env.AUTH_JWT_SECRET.trim() ||
    env.SESSION_SECRET.trim() ||
    EPHEMERAL_SESSION_FALLBACK;

  return sha256Bytes(`tm-lingo-config:${seed}`);
}

/**
 * Returns deduplicated 32-byte candidate decryption keys in priority order so
 * credentials encrypted under earlier secret precedence or format conventions
 * still decrypt cleanly and can be re-encrypted under the primary key.
 */
export function getCandidateMasterEncryptionKeys(): Uint8Array[] {
  const candidates: Uint8Array[] = [];
  const seen = new Set<string>();
  const push = (key: Uint8Array | null) => {
    if (!key || key.byteLength !== 32) return;
    const fingerprint = Buffer.from(key).toString('hex');
    if (seen.has(fingerprint)) return;
    seen.add(fingerprint);
    candidates.push(key);
  };

  push(getMasterEncryptionKey());

  const aiSecret = env.AI_CONFIG_SECRET.trim();
  if (aiSecret) {
    push(decodeRaw32ByteKey(aiSecret));
    const utf8 = Buffer.from(aiSecret, 'utf8');
    if (utf8.byteLength === 32) {
      push(new Uint8Array(utf8));
    }
    push(sha256Bytes(`tm-lingo-config:${aiSecret}`));
    push(sha256Bytes(aiSecret));
  }

  const jwtSecret = env.AUTH_JWT_SECRET.trim();
  if (jwtSecret) {
    push(decodeRaw32ByteKey(jwtSecret));
    push(sha256Bytes(`tm-lingo-config:${jwtSecret}`));
    push(sha256Bytes(jwtSecret));
  }

  const sessionSecret = env.SESSION_SECRET.trim();
  if (sessionSecret) {
    push(decodeRaw32ByteKey(sessionSecret));
    push(sha256Bytes(`tm-lingo-config:${sessionSecret}`));
    push(sha256Bytes(sessionSecret));
  }

  // Legacy decryption fallback for credentials encrypted before tm-hub-client removal
  const legacySecret = readStr(process.env.HUB_APP_SECRET).trim();
  if (legacySecret) {
    push(decodeRaw32ByteKey(legacySecret));
    push(sha256Bytes(`tm-lingo-config:${legacySecret}`));
    push(sha256Bytes(legacySecret));
  }

  push(sha256Bytes(`tm-lingo-config:${EPHEMERAL_SESSION_FALLBACK}`));

  return candidates;
}

export function getRuntimeEnvironmentSummary(mongoStatus?: {
  connected: boolean;
  lastError: string | null;
}) {
  const has = (val: string) => Boolean(val && val.trim().length > 0);
  const firebaseConfigured = has(env.FIREBASE_PROJECT_ID);
  const mongodbConfigured = has(env.MONGODB_URI);
  const rootEnvConfigured = has(env.ROOT_PASSWORD);
  const adminEnvConfigured = has(env.ADMIN_PASSWORD);
  const objectStorageConfigured =
    has(env.OBJECT_STORAGE_ENDPOINT) &&
    has(env.OBJECT_STORAGE_BUCKET) &&
    has(env.OBJECT_STORAGE_ACCESS_KEY) &&
    has(env.OBJECT_STORAGE_SECRET_KEY);

  return {
    nodeEnv: env.NODE_ENV,
    appBaseUrl: env.APP_BASE_URL,
    activeStack: {
      parentAuth: firebaseConfigured ? 'firebase-auth' : 'guest-local',
      staffAuth: 'tm-auth-standalone',
      storage: objectStorageConfigured ? 's3-r2-env' : 'self-managed-mongodb',
      ai: 'self-managed-tm-ai-client',
      database: mongodbConfigured
        ? mongoStatus?.connected
          ? 'mongodb-connected'
          : 'mongodb-configured'
        : 'in-memory',
      push: 'w3c-web-push',
    },
    databaseMode: mongodbConfigured ? 'mongodb' : 'in-memory',
    databaseName: env.MONGODB_DATABASE,
    providers: {
      mongodbConfigured,
      mongodbConnected: mongoStatus?.connected ?? false,
      firebaseConfigured,
      authProvider: env.AUTH_PROVIDER,
      tmAuthStandalone: true,
      rootEnvConfigured,
      adminEnvConfigured,
      authJwtSecretConfigured: has(env.AUTH_JWT_SECRET),
      aiConfigSecretConfigured: has(env.AI_CONFIG_SECRET),
      webPushConfigured: has(env.VAPID_PUBLIC_KEY) && has(env.VAPID_PRIVATE_KEY),
      geminiConfigured: has(env.GEMINI_API_KEY),
      geminiModels: {
        text: env.GEMINI_TEXT_MODEL,
        image: env.GEMINI_IMAGE_MODEL,
        tts: env.GEMINI_TTS_MODEL,
      },
      objectStorageConfigured,
    },
    configuredKeys: {
      APP_BASE_URL: has(env.APP_BASE_URL),
      FIREBASE_PROJECT_ID: firebaseConfigured,
      FIREBASE_DATABASE_ID: has(env.NEXT_PUBLIC_FIREBASE_DATABASE_ID),
      AUTH_PROVIDER: has(env.AUTH_PROVIDER),
      ROOT_EMAIL: has(env.ROOT_EMAIL),
      ROOT_PASSWORD: rootEnvConfigured,
      ADMIN_EMAIL: has(env.ADMIN_EMAIL),
      ADMIN_PASSWORD: adminEnvConfigured,
      AUTH_JWT_SECRET: has(env.AUTH_JWT_SECRET),
      AI_CONFIG_SECRET: has(env.AI_CONFIG_SECRET),
      VAPID_SUBJECT: has(env.VAPID_SUBJECT),
      VAPID_PUBLIC_KEY: has(env.VAPID_PUBLIC_KEY),
      VAPID_PRIVATE_KEY: has(env.VAPID_PRIVATE_KEY),
      MONGODB_URI: has(env.MONGODB_URI),
      MONGODB_DATABASE: has(env.MONGODB_DATABASE),
      GEMINI_API_KEY: has(env.GEMINI_API_KEY),
      OBJECT_STORAGE_ENDPOINT: has(env.OBJECT_STORAGE_ENDPOINT),
      OBJECT_STORAGE_BUCKET: has(env.OBJECT_STORAGE_BUCKET),
      OBJECT_STORAGE_ACCESS_KEY: has(env.OBJECT_STORAGE_ACCESS_KEY),
      OBJECT_STORAGE_SECRET_KEY: has(env.OBJECT_STORAGE_SECRET_KEY),
      OBJECT_STORAGE_PUBLIC_BASE_URL: has(env.OBJECT_STORAGE_PUBLIC_BASE_URL),
      SESSION_SECRET: has(env.SESSION_SECRET),
    },
  };
}
