import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CLIENT_DIRS = ['components', 'lib', 'hooks'];
const SERVER_ONLY_MODULES = [
  'mongoose',
  'mongodb',
  'firebase-admin',
  'server-only',
  'node:crypto',
];
const SERVER_ONLY_ENV_KEYS = [
  'MONGODB_URI',
  'ROOT_PASSWORD',
  'ADMIN_PASSWORD',
  'HUB_APP_SECRET',
  'HUB_DEVICE_SECRET',
  'AUTH_JWT_SECRET',
  'SESSION_SECRET',
  'AI_CONFIG_SECRET',
  'VAPID_PRIVATE_KEY',
  'GEMINI_API_KEY',
  'AZURE_SPEECH_KEY',
  'OBJECT_STORAGE_SECRET_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'CLOUDINARY_API_SECRET',
  'B2_APPLICATION_KEY',
  'UPLOADTHING_TOKEN',
  'FIREBASE_SERVICE_ACCOUNT',
];

const FORBIDDEN = [
  { name: "import from '@/server/*'", regex: /from\s+['"]@\/server\// },
  {
    name: 'import of firebase-applet-config.json',
    regex: /firebase-applet-config\.json/,
  },
  ...SERVER_ONLY_MODULES.map((mod) => ({
    name: `server-only module "${mod}"`,
    regex: new RegExp(`from\\s+['"]${mod}['"]`),
  })),
  ...SERVER_ONLY_ENV_KEYS.map((key) => ({
    name: `process.env.${key} in client code`,
    regex: new RegExp(`process\\.env\\.${key}\\b`),
  })),
];

function walk(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next') continue;
      walk(full, results);
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const files = CLIENT_DIRS.flatMap((dir) => walk(path.join(ROOT, dir)));

// App Router pages/layouts are client-reachable too; API and Firebase /__/ proxy routes are server-only.
const appDir = path.join(ROOT, 'app');
for (const file of walk(appDir)) {
  const rel = path.relative(appDir, file);
  const isServerRoute =
    rel.startsWith(`api${path.sep}`) ||
    rel === 'api' ||
    rel.startsWith(`__${path.sep}`) ||
    rel === '__';
  if (!isServerRoute) files.push(file);
}

const violations = [];
for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  for (const rule of FORBIDDEN) {
    if (rule.regex.test(content)) {
      violations.push({ file: path.relative(ROOT, file), rule: rule.name });
    }
  }
}

if (violations.length > 0) {
  console.error('Client/Server boundary violations detected:');
  for (const v of violations) console.error(` - ${v.file}: ${v.rule}`);
  process.exit(1);
}

console.log(
  `Client/Server boundary check passed across ${files.length} files (0 violations).`
);
