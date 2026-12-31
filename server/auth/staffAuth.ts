import crypto from 'node:crypto';
import {
  AuthError,
  createHmacJwtVerifier,
  verifyBearerToken,
  type AuthUser,
} from '@tuanmjnh/tm-auth';
import { grantsCapability, isRootClaims } from '@tuanmjnh/tm-core';
import { SignJWT } from 'jose';
import type { NextRequest, NextResponse } from 'next/server';
import type {
  AuthUserProfile,
  ManagedUserRecord,
  StaffAuditLogEntry,
  StaffRoleRecord,
  UserRole,
} from '../../packages/contracts/types';
import {
  HARD_DELETE_CAPABILITY,
  isRootRoleList,
  isRootStaff,
} from '../../packages/contracts/permissions';
import { env } from '../config/env';
import { getMongoCollection } from '../db/mongo';

export { HARD_DELETE_CAPABILITY, isRootStaff };

export const STAFF_SESSION_COOKIE = 'tm_lingo_staff_sid';
export const STAFF_ACCESS_COOKIE = 'tm_lingo_staff_token';
export const STAFF_REFRESH_COOKIE = 'tm_lingo_staff_refresh';

const STAFF_TOKEN_ISSUER = 'tm-lingo-staff';
const STAFF_TOKEN_AUDIENCE = 'tm-lingo-admin';
const STAFF_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const STAFF_SESSION_TTL_MS = STAFF_TOKEN_TTL_SECONDS * 1000;
const SETUP_LOCK_ID = 'tm_lingo_initial_root_lock';

const ADMIN_CAPABILITIES = [
  'tm-lingo.content.read',
  'tm-lingo.content.write',
  'tm-lingo.content.review',
  'tm-lingo.content.publish',
  'tm-lingo.media.write',
  'tm-lingo.notifications.manage',
  'tm-lingo.providers.manage',
  'users.read',
  'users.update',
  'roles.read',
  'logs.read',
  'apps.logs.read',
];

const ROOT_CAPABILITIES = ['*', HARD_DELETE_CAPABILITY, ...ADMIN_CAPABILITIES];

const TEACHER_CAPABILITIES = [
  'tm-lingo.content.read',
  'tm-lingo.content.write',
  'tm-lingo.content.review',
  'tm-lingo.media.write',
  'tm-lingo.notifications.manage',
];

const CAPABILITY_ALIASES: Record<string, readonly string[]> = {
  'tm-lingo.content.read': ['content.read', 'apps.read'],
  'tm-lingo.content.write': ['content.write', 'content.manage'],
  'tm-lingo.content.review': ['content.review', 'content.manage'],
  'tm-lingo.content.publish': ['content.publish', 'content.manage'],
  'tm-lingo.media.write': ['media.upload', 'media.write', 'media.delete'],
  'tm-lingo.notifications.manage': ['notifications.manage', 'notifications.send'],
  'tm-lingo.providers.manage': ['connections.write', 'configs.write'],
  'users.read': ['users.manage', 'users.update'],
  'users.update': ['users.manage'],
  'logs.read': ['apps.logs.read', 'platform.audit.read'],
};

const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32);

function getSigningSecret(): Uint8Array {
  const configured = env.AUTH_JWT_SECRET.trim() || env.SESSION_SECRET.trim();
  if (configured) {
    return new TextEncoder().encode(configured);
  }
  return new Uint8Array(EPHEMERAL_SIGNING_KEY);
}

function getStaffJwtVerifier() {
  return createHmacJwtVerifier({
    secret: getSigningSecret(),
    issuer: STAFF_TOKEN_ISSUER,
    audience: STAFF_TOKEN_AUDIENCE,
    providerId: 'tm-auth',
    clockToleranceSeconds: 30,
  });
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, saltHex, hashHex] = parts;
  if (!saltHex || !hashHex) return false;
  try {
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(password, saltHex, expected.length);
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function normalizeUsername(raw: string, fallback = 'staff'): string {
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return cleaned.length >= 2 ? cleaned.slice(0, 60) : fallback;
}

interface StoredStaffSession {
  sessionId: string;
  accessToken: string;
  refreshToken?: string;
  userId: string;
  expiresAt: number;
  updatedAt: string;
}

interface StoredStaffAccount {
  userId: string;
  email: string;
  username: string;
  displayName: string;
  role: UserRole;
  roles: string[];
  passwordHash: string;
  isActive: boolean;
  managedBy: 'env' | 'mongodb' | 'setup';
  createdAt: string;
  updatedAt: string;
}

interface SetupLockDoc {
  lockId: string;
  claimedByUserId: string;
  claimedAt: string;
}

interface EnvStaffSeed {
  userId: string;
  email: string;
  username: string;
  password: string;
  displayName: string;
  role: UserRole;
  roles: string[];
}

const globalStaffState = globalThis as typeof globalThis & {
  __tmLingoStaffSessions?: Map<string, StoredStaffSession>;
  __tmLingoStaffAccounts?: Map<string, StoredStaffAccount>;
  __tmLingoSetupClaimed?: boolean;
  __tmLingoAuditLogs?: StaffAuditLogEntry[];
  __tmLingoEnvSyncFingerprint?: string;
};

const staffSessionsMemory =
  globalStaffState.__tmLingoStaffSessions ??
  (globalStaffState.__tmLingoStaffSessions = new Map());

const staffAccountsMemory =
  globalStaffState.__tmLingoStaffAccounts ??
  (globalStaffState.__tmLingoStaffAccounts = new Map());

const localAuditMemory =
  globalStaffState.__tmLingoAuditLogs ??
  (globalStaffState.__tmLingoAuditLogs = []);

let setupInFlight: Promise<StaffLoginResult> | null = null;
let envSyncInFlight: Promise<void> | null = null;

function capabilitiesForRoles(roles: string[], primaryRole: UserRole): string[] {
  if (isRootRoleList(roles)) return ROOT_CAPABILITIES;
  if (primaryRole === 'admin') return ADMIN_CAPABILITIES;
  return TEACHER_CAPABILITIES;
}

function getEnvStaffSeeds(): EnvStaffSeed[] {
  const seeds: EnvStaffSeed[] = [];

  if (env.ROOT_PASSWORD && env.ROOT_PASSWORD.length >= 4) {
    const email = (env.ROOT_EMAIL.trim() || 'root@tm-lingo.local').toLowerCase();
    const username = normalizeUsername(
      env.ROOT_USERNAME.trim() || email.split('@')[0] || 'root',
      'root'
    );
    seeds.push({
      userId: 'staff-root-env',
      email,
      username,
      password: env.ROOT_PASSWORD,
      displayName: env.ROOT_DISPLAY_NAME.trim() || 'System Root',
      role: 'admin',
      roles: ['root'],
    });
  }

  if (env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length >= 4) {
    const email = (env.ADMIN_EMAIL.trim() || 'admin@tm-lingo.local').toLowerCase();
    const username = normalizeUsername(
      env.ADMIN_USERNAME.trim() || email.split('@')[0] || 'admin',
      'admin'
    );
    const clashesWithRoot = seeds.some(
      (s) => s.email === email || s.username === username
    );
    if (!clashesWithRoot) {
      seeds.push({
        userId: 'staff-admin-env',
        email,
        username,
        password: env.ADMIN_PASSWORD,
        displayName: env.ADMIN_DISPLAY_NAME.trim() || 'Administrator',
        role: 'admin',
        roles: ['admin'],
      });
    }
  }

  return seeds;
}

function computeEnvSeedsFingerprint(seeds: EnvStaffSeed[]): string {
  const hash = crypto.createHash('sha256');
  for (const s of seeds) {
    hash.update(`${s.userId}|${s.email}|${s.username}|${s.displayName}|${s.password};`);
  }
  return hash.digest('hex');
}

function toManagedUser(acc: StoredStaffAccount): ManagedUserRecord {
  return {
    userId: acc.userId,
    email: acc.email,
    username: acc.username,
    displayName: acc.displayName,
    role: acc.role,
    roles: acc.roles,
    isActive: acc.isActive,
    source: 'tm-auth',
    managedBy: acc.managedBy ?? 'mongodb',
    createdAt: acc.createdAt,
    updatedAt: acc.updatedAt,
  };
}

/**
 * Syncs env-configured Root and Admin accounts into MongoDB `staff_accounts` and
 * `user_roles` (hashing passwords with salted scrypt). Always treats process.env
 * as authoritative so changing env credentials takes effect immediately.
 */
export async function syncEnvStaffAccountsToMongo(force = false): Promise<void> {
  const seeds = getEnvStaffSeeds();
  if (seeds.length === 0) return;

  const fingerprint = computeEnvSeedsFingerprint(seeds);
  if (!force && globalStaffState.__tmLingoEnvSyncFingerprint === fingerprint) {
    return;
  }

  if (envSyncInFlight) {
    await envSyncInFlight;
    return;
  }

  envSyncInFlight = (async () => {
    const accountsCol = await getMongoCollection<StoredStaffAccount>('staff_accounts');
    const rolesCol = await getMongoCollection<ManagedUserRecord>('user_roles');
    const now = new Date().toISOString();

    for (const seed of seeds) {
      const existingMem = staffAccountsMemory.get(seed.userId);
      const existingDb = accountsCol
        ? await accountsCol.findOne({ userId: seed.userId }, { projection: { _id: 0 } })
        : null;
      const existing = existingDb ?? existingMem;

      const passwordMatches =
        existing?.passwordHash
          ? verifyPasswordScrypt(seed.password, existing.passwordHash)
          : false;
      const passwordHash = passwordMatches
        ? existing!.passwordHash
        : hashPasswordScrypt(seed.password);

      const record: StoredStaffAccount = {
        userId: seed.userId,
        email: seed.email,
        username: seed.username,
        displayName: seed.displayName,
        role: seed.role,
        roles: seed.roles,
        passwordHash,
        isActive: true,
        managedBy: 'env',
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      staffAccountsMemory.set(seed.userId, record);

      if (accountsCol) {
        await accountsCol.deleteMany({
          userId: { $ne: seed.userId },
          managedBy: 'env',
          $or: [{ email: seed.email }, { username: seed.username }],
        });
        const conflict = await accountsCol.findOne({
          userId: { $ne: seed.userId },
          $or: [{ email: seed.email }, { username: seed.username }],
        });
        if (!conflict) {
          await accountsCol.updateOne(
            { userId: seed.userId },
            { $set: record },
            { upsert: true }
          );
        }
      }

      if (rolesCol) {
        await rolesCol.updateOne(
          { userId: seed.userId },
          { $set: toManagedUser(record) },
          { upsert: true }
        );
      }
    }

    globalStaffState.__tmLingoEnvSyncFingerprint = fingerprint;
  })();

  try {
    await envSyncInFlight;
  } finally {
    envSyncInFlight = null;
  }
}

function derivePrimaryStaffRole(roles: string[], capabilities: string[]): UserRole {
  const lowerRoles = roles.map((r) => r.toLowerCase());
  if (
    lowerRoles.some(
      (r) => r === 'admin' || r === 'super_admin' || r === 'superadmin' || r === 'root'
    ) ||
    capabilities.includes('*') ||
    capabilities.includes('tm-lingo.providers.manage') ||
    capabilities.includes('users.read')
  ) {
    return 'admin';
  }
  return 'teacher';
}

function authUserToProfile(authUser: AuthUser): AuthUserProfile {
  const claims = authUser.claims ?? {};
  const roles = Array.isArray(claims.roles)
    ? claims.roles.filter((r): r is string => typeof r === 'string')
    : typeof claims.role === 'string'
      ? [claims.role]
      : ['teacher'];
  const rawCaps = Array.isArray(claims.capabilities)
    ? claims.capabilities.filter((c): c is string => typeof c === 'string')
    : Array.isArray(claims.permissions)
      ? claims.permissions.filter((c): c is string => typeof c === 'string')
      : [];
  const primaryRole = derivePrimaryStaffRole(roles, rawCaps);
  const capabilities =
    rawCaps.length > 0 ? rawCaps : capabilitiesForRoles(roles, primaryRole);

  return {
    id: authUser.id,
    email: authUser.email ?? null,
    displayName: authUser.name ?? authUser.email ?? null,
    role: primaryRole,
    provider: 'tm-auth',
    roles,
    capabilities,
  };
}

async function signStaffAccessToken(profile: AuthUserProfile): Promise<string> {
  return new SignJWT({
    sub: profile.id,
    email: profile.email ?? undefined,
    name: profile.displayName ?? undefined,
    role: profile.role,
    roles: profile.roles ?? [profile.role],
    permissions: profile.capabilities ?? [],
    capabilities: profile.capabilities ?? [],
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuer(STAFF_TOKEN_ISSUER)
    .setAudience(STAFF_TOKEN_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${STAFF_TOKEN_TTL_SECONDS}s`)
    .sign(getSigningSecret());
}

export async function createStaffSessionRecord(input: {
  accessToken: string;
  refreshToken?: string | null;
  userId: string;
  maxAgeSeconds?: number;
}): Promise<string> {
  const sessionId = crypto.randomBytes(32).toString('hex');
  const ttlMs = (input.maxAgeSeconds ?? STAFF_TOKEN_TTL_SECONDS) * 1000;
  const record: StoredStaffSession = {
    sessionId,
    accessToken: input.accessToken,
    refreshToken: input.refreshToken || undefined,
    userId: input.userId,
    expiresAt: Date.now() + Math.min(ttlMs, STAFF_SESSION_TTL_MS),
    updatedAt: new Date().toISOString(),
  };

  staffSessionsMemory.set(sessionId, record);

  const col = await getMongoCollection<StoredStaffSession>('staff_sessions');
  if (col) {
    await col.updateOne({ sessionId }, { $set: record }, { upsert: true });
  }
  return sessionId;
}

async function getStaffSessionRecord(
  sessionId: string
): Promise<StoredStaffSession | null> {
  const mem = staffSessionsMemory.get(sessionId);
  if (mem) {
    if (mem.expiresAt <= Date.now()) {
      staffSessionsMemory.delete(sessionId);
      return null;
    }
    return mem;
  }

  const col = await getMongoCollection<StoredStaffSession>('staff_sessions');
  if (col) {
    const doc = await col.findOne({ sessionId }, { projection: { _id: 0 } });
    if (doc) {
      if (doc.expiresAt <= Date.now()) {
        await col.deleteOne({ sessionId });
        return null;
      }
      staffSessionsMemory.set(sessionId, doc);
      return doc;
    }
  }
  return null;
}

async function deleteStaffSessionRecord(sessionId?: string | null): Promise<void> {
  if (!sessionId) return;
  staffSessionsMemory.delete(sessionId);
  const col = await getMongoCollection<StoredStaffSession>('staff_sessions');
  if (col) {
    await col.deleteOne({ sessionId });
  }
}

async function revokeAllSessionsForUser(userId: string): Promise<void> {
  for (const [sid, session] of staffSessionsMemory.entries()) {
    if (session.userId === userId) {
      staffSessionsMemory.delete(sid);
    }
  }
  const col = await getMongoCollection<StoredStaffSession>('staff_sessions');
  if (col) {
    await col.deleteMany({ userId });
  }
}

function isLocalhostHost(host?: string | null): boolean {
  if (!host) return false;
  const hostname = host.split(',')[0]?.trim().toLowerCase().replace(/:\d+$/, '');
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname === '::1'
  );
}

function isHttpsRequest(request?: NextRequest): boolean {
  if (request) {
    const origin = request.headers.get('origin')?.trim().toLowerCase() ?? '';
    if (origin.startsWith('https://')) return true;

    const referer = request.headers.get('referer')?.trim().toLowerCase() ?? '';
    if (referer.startsWith('https://')) return true;

    const forwardedProto = request.headers
      .get('x-forwarded-proto')
      ?.split(',')[0]
      ?.trim()
      .toLowerCase();
    if (forwardedProto === 'https') return true;

    if (request.url.startsWith('https://')) return true;

    const host =
      request.headers.get('x-forwarded-host') || request.headers.get('host');
    if (host && !isLocalhostHost(host)) {
      return true;
    }

    if (forwardedProto === 'http' && isLocalhostHost(host)) {
      return false;
    }
  }
  return env.NODE_ENV === 'production';
}

export function extractStaffBearerToken(request: NextRequest): string | undefined {
  const header = request.headers.get('authorization')?.trim();
  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    return undefined;
  }
  const token = header.slice(7).trim();
  return token || undefined;
}

export function setStaffCookies(
  response: NextResponse,
  tokens: {
    sessionId?: string;
    accessToken?: string;
    refreshToken?: string | null;
    maxAgeSeconds?: number;
  },
  request?: NextRequest
): void {
  const secure = isHttpsRequest(request);
  const cookieBase = {
    httpOnly: true,
    sameSite: (secure ? 'none' : 'lax') as 'none' | 'lax',
    secure,
    ...(secure ? { partitioned: true } : {}),
    path: '/',
  };

  if (tokens.sessionId) {
    response.cookies.set(STAFF_SESSION_COOKIE, tokens.sessionId, {
      ...cookieBase,
      maxAge: tokens.maxAgeSeconds ?? STAFF_TOKEN_TTL_SECONDS,
    });
    response.cookies.set(STAFF_ACCESS_COOKIE, '', { ...cookieBase, maxAge: 0 });
    response.cookies.set(STAFF_REFRESH_COOKIE, '', { ...cookieBase, maxAge: 0 });
    return;
  }

  if (tokens.accessToken) {
    response.cookies.set(STAFF_ACCESS_COOKIE, tokens.accessToken, {
      ...cookieBase,
      maxAge: tokens.maxAgeSeconds ?? STAFF_TOKEN_TTL_SECONDS,
    });
  }
}

export function clearStaffCookies(
  response: NextResponse,
  request?: NextRequest
): void {
  const secure = isHttpsRequest(request);
  const cookieBase = {
    httpOnly: true,
    sameSite: (secure ? 'none' : 'lax') as 'none' | 'lax',
    secure,
    ...(secure ? { partitioned: true } : {}),
    path: '/',
    maxAge: 0,
  };
  response.cookies.set(STAFF_SESSION_COOKIE, '', cookieBase);
  response.cookies.set(STAFF_ACCESS_COOKIE, '', cookieBase);
  response.cookies.set(STAFF_REFRESH_COOKIE, '', cookieBase);
}

async function hasStoredRootOrAdminAccount(): Promise<boolean> {
  if (globalStaffState.__tmLingoSetupClaimed) return true;

  for (const acc of staffAccountsMemory.values()) {
    if (acc.isActive && acc.passwordHash && (acc.role === 'admin' || isRootRoleList(acc.roles))) {
      return true;
    }
  }

  const col = await getMongoCollection<StoredStaffAccount>('staff_accounts');
  if (col) {
    const existing = await col.findOne(
      {
        isActive: true,
        passwordHash: { $exists: true, $ne: '' },
      },
      { projection: { _id: 0, userId: 1 } }
    );
    if (existing) {
      globalStaffState.__tmLingoSetupClaimed = true;
      return true;
    }
  }

  const lockCol = await getMongoCollection<SetupLockDoc>('staff_setup_locks');
  if (lockCol) {
    const lock = await lockCol.findOne({ lockId: SETUP_LOCK_ID }, { projection: { _id: 0 } });
    if (lock) {
      globalStaffState.__tmLingoSetupClaimed = true;
      return true;
    }
  }

  return false;
}

/**
 * Returns true only when NO env Root/Admin credentials are set AND no staff
 * account has been stored yet in MongoDB/memory (first-run bootstrap).
 */
export async function isStaffSetupRequired(): Promise<boolean> {
  if (getEnvStaffSeeds().length > 0) return false;
  return !(await hasStoredRootOrAdminAccount());
}

export interface StaffLoginResult {
  user: AuthUserProfile;
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}

/**
 * One-time atomic first-run setup to claim the initial Root Admin account.
 * Permanently locks itself once claimed or whenever ROOT_PASSWORD/ADMIN_PASSWORD is set in env.
 */
export async function setupInitialRootAdmin(input: {
  email: string;
  username?: string;
  displayName?: string;
  password: string;
}): Promise<StaffLoginResult> {
  if (getEnvStaffSeeds().length > 0) {
    throw new AuthError(
      'auth.forbidden',
      'Initial setup is disabled because ROOT_PASSWORD or ADMIN_PASSWORD is already configured in the environment.'
    );
  }

  if (setupInFlight) {
    throw new AuthError(
      'auth.forbidden',
      'Initial setup is already in progress. Please wait and sign in.'
    );
  }

  const run = (async (): Promise<StaffLoginResult> => {
    if (await hasStoredRootOrAdminAccount()) {
      throw new AuthError(
        'auth.forbidden',
        'An administrator account has already been initialized. Please sign in.'
      );
    }

    const email = input.email.trim().toLowerCase();
    const username = normalizeUsername(
      input.username || email.split('@')[0] || 'root',
      'root'
    );
    const displayName = input.displayName?.trim() || 'System Root';
    const now = new Date().toISOString();
    const userId = `staff-root-${crypto.randomUUID()}`;

    const lockCol = await getMongoCollection<SetupLockDoc>('staff_setup_locks');
    if (lockCol) {
      const claimResult = await lockCol.updateOne(
        { lockId: SETUP_LOCK_ID },
        {
          $setOnInsert: {
            lockId: SETUP_LOCK_ID,
            claimedByUserId: userId,
            claimedAt: now,
          },
        },
        { upsert: true }
      );
      if (claimResult.upsertedCount === 0) {
        globalStaffState.__tmLingoSetupClaimed = true;
        throw new AuthError(
          'auth.forbidden',
          'An administrator account has already been initialized. Please sign in.'
        );
      }
    }

    const account: StoredStaffAccount = {
      userId,
      email,
      username,
      displayName,
      role: 'admin',
      roles: ['root'],
      passwordHash: hashPasswordScrypt(input.password),
      isActive: true,
      managedBy: 'setup',
      createdAt: now,
      updatedAt: now,
    };

    staffAccountsMemory.set(userId, account);
    globalStaffState.__tmLingoSetupClaimed = true;

    const accountsCol = await getMongoCollection<StoredStaffAccount>('staff_accounts');
    if (accountsCol) {
      await accountsCol.insertOne({ ...account });
    }

    const rolesCol = await getMongoCollection<ManagedUserRecord>('user_roles');
    if (rolesCol) {
      await rolesCol.updateOne(
        { userId },
        { $set: toManagedUser(account) },
        { upsert: true }
      );
    }

    const profile: AuthUserProfile = {
      id: userId,
      email: account.email,
      displayName: account.displayName,
      role: 'admin',
      provider: 'tm-auth',
      roles: ['root'],
      capabilities: ROOT_CAPABILITIES,
    };

    const accessToken = await signStaffAccessToken(profile);

    await recordStaffAudit({
      action: 'staff.setup',
      modelName: 'staff_accounts',
      docId: userId,
      actorName: profile.displayName || profile.email || 'Root',
      actorEmail: profile.email || undefined,
      summary: 'Initialized standalone root administrator account in MongoDB',
    });

    return {
      user: profile,
      accessToken,
      expiresIn: STAFF_TOKEN_TTL_SECONDS,
    };
  })();

  setupInFlight = run;
  try {
    return await run;
  } finally {
    setupInFlight = null;
  }
}

async function findStaffAccountByIdentifier(
  identifier: string
): Promise<StoredStaffAccount | null> {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) return null;

  const col = await getMongoCollection<StoredStaffAccount>('staff_accounts');
  if (col) {
    const doc = await col.findOne(
      {
        $or: [{ email: normalized }, { username: normalized }],
      },
      { projection: { _id: 0 } }
    );
    if (doc) {
      staffAccountsMemory.set(doc.userId, doc);
      return doc;
    }
  }

  for (const acc of staffAccountsMemory.values()) {
    if (
      acc.email.toLowerCase() === normalized ||
      acc.username.toLowerCase() === normalized
    ) {
      return acc;
    }
  }

  return null;
}

/**
 * Authenticates a staff member against env-configured Root/Admin (highest
 * precedence, auto-synced to MongoDB) or MongoDB-managed staff accounts.
 */
export async function loginStaffWithCredentials(input: {
  identifier: string;
  password: string;
}): Promise<StaffLoginResult> {
  await syncEnvStaffAccountsToMongo();

  const identifier = input.identifier.trim().toLowerCase();
  const password = input.password;

  const envSeed = getEnvStaffSeeds().find(
    (s) => s.email === identifier || s.username === identifier
  );
  if (envSeed) {
    if (!timingSafeStringEqual(password, envSeed.password)) {
      throw new AuthError('auth.invalid_credentials', 'Invalid staff credentials.');
    }

    const profile: AuthUserProfile = {
      id: envSeed.userId,
      email: envSeed.email,
      displayName: envSeed.displayName,
      role: envSeed.role,
      provider: 'tm-auth',
      roles: envSeed.roles,
      capabilities: capabilitiesForRoles(envSeed.roles, envSeed.role),
    };
    const accessToken = await signStaffAccessToken(profile);

    await recordStaffAudit({
      action: 'staff.login',
      modelName: 'staff_session',
      docId: profile.id,
      actorName: profile.displayName || profile.email || 'Staff',
      actorEmail: profile.email || undefined,
      summary: `Staff signed in via TM-Auth (${envSeed.roles.join(', ')}, env-managed)`,
    });

    return {
      user: profile,
      accessToken,
      expiresIn: STAFF_TOKEN_TTL_SECONDS,
    };
  }

  const account = await findStaffAccountByIdentifier(identifier);
  if (!account || !account.isActive || !verifyPasswordScrypt(password, account.passwordHash)) {
    throw new AuthError('auth.invalid_credentials', 'Invalid staff credentials.');
  }

  const profile: AuthUserProfile = {
    id: account.userId,
    email: account.email,
    displayName: account.displayName || account.email,
    role: account.role,
    provider: 'tm-auth',
    roles: account.roles,
    capabilities: capabilitiesForRoles(account.roles, account.role),
  };
  const accessToken = await signStaffAccessToken(profile);

  await recordStaffAudit({
    action: 'staff.login',
    modelName: 'staff_session',
    docId: profile.id,
    actorName: profile.displayName || profile.email || 'Staff',
    actorEmail: profile.email || undefined,
    summary: `Staff signed in via TM-Auth (${account.roles.join(', ') || account.role})`,
  });

  return {
    user: profile,
    accessToken,
    expiresIn: STAFF_TOKEN_TTL_SECONDS,
  };
}

export interface ResolvedStaffSession {
  user: AuthUserProfile;
  accessToken: string;
  refreshedTokens?: {
    sessionId?: string;
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
}

export async function verifyStaffAccessToken(
  accessToken: string
): Promise<AuthUserProfile | null> {
  try {
    const verifier = getStaffJwtVerifier();
    const authUser = await verifyBearerToken(`Bearer ${accessToken}`, verifier);
    return authUserToProfile(authUser);
  } catch (err) {
    if (err instanceof AuthError) {
      return null;
    }
    return null;
  }
}

export async function resolveStaffSessionFromRequest(
  request: NextRequest
): Promise<ResolvedStaffSession | null> {
  const sessionId = request.cookies.get(STAFF_SESSION_COOKIE)?.value?.trim();
  const storedSession = sessionId
    ? await getStaffSessionRecord(sessionId)
    : null;

  const accessToken =
    storedSession?.accessToken ||
    request.cookies.get(STAFF_ACCESS_COOKIE)?.value?.trim() ||
    extractStaffBearerToken(request);

  if (!accessToken) return null;

  const user = await verifyStaffAccessToken(accessToken);
  if (!user) return null;

  return { user, accessToken };
}

export async function logoutStaffSession(request: NextRequest): Promise<void> {
  const sessionId = request.cookies.get(STAFF_SESSION_COOKIE)?.value?.trim();
  await deleteStaffSessionRecord(sessionId);
}

export function hasStaffCapability(
  user: AuthUserProfile,
  requiredCapability?: string
): boolean {
  if (!requiredCapability) return true;
  if (requiredCapability === HARD_DELETE_CAPABILITY) {
    return isRootStaff(user) || isRootClaims({ roles: user.roles, permissions: user.capabilities });
  }

  const caps = user.capabilities ?? [];
  if (grantsCapability(caps, requiredCapability, CAPABILITY_ALIASES)) {
    return true;
  }

  if (user.role === 'admin' && user.provider === 'tm-auth') {
    return true;
  }

  return false;
}

export async function listStaffUsers(
  _accessToken: string
): Promise<{ users: ManagedUserRecord[]; source: 'tm-auth' | 'local' }> {
  await syncEnvStaffAccountsToMongo();

  const byId = new Map<string, ManagedUserRecord>();

  for (const seed of getEnvStaffSeeds()) {
    const now = new Date().toISOString();
    byId.set(seed.userId, {
      userId: seed.userId,
      email: seed.email,
      username: seed.username,
      displayName: seed.displayName,
      role: seed.role,
      roles: seed.roles,
      isActive: true,
      source: 'tm-auth',
      managedBy: 'env',
      createdAt: now,
      updatedAt: now,
    });
  }

  for (const acc of staffAccountsMemory.values()) {
    byId.set(acc.userId, toManagedUser(acc));
  }

  const accountsCol = await getMongoCollection<StoredStaffAccount>('staff_accounts');
  if (accountsCol) {
    const docs = await accountsCol
      .find({}, { projection: { _id: 0, passwordHash: 0 } })
      .sort({ createdAt: 1 })
      .limit(100)
      .toArray();
    for (const acc of docs) {
      byId.set(acc.userId, toManagedUser(acc));
    }
  }

  const rolesCol = await getMongoCollection<ManagedUserRecord>('user_roles');
  if (rolesCol) {
    const roleDocs = await rolesCol
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: 1 })
      .limit(100)
      .toArray();
    for (const doc of roleDocs) {
      if (!byId.has(doc.userId)) {
        byId.set(doc.userId, {
          ...doc,
          source: doc.source ?? 'tm-auth',
          managedBy: doc.managedBy ?? 'mongodb',
        });
      }
    }
  }

  return { users: Array.from(byId.values()), source: 'tm-auth' };
}

export async function createStaffAccount(input: {
  email: string;
  username?: string;
  displayName?: string;
  role: 'teacher' | 'admin';
  password: string;
  actor: AuthUserProfile;
}): Promise<ManagedUserRecord> {
  await syncEnvStaffAccountsToMongo();

  if (input.role === 'admin' && !isRootStaff(input.actor)) {
    throw new Error('Forbidden: Only root can create administrator accounts.');
  }

  const email = input.email.trim().toLowerCase();
  const username = normalizeUsername(
    input.username?.trim() || email.split('@')[0] || 'staff',
    'staff'
  );
  const displayName = input.displayName?.trim() || email;

  const existing = await findStaffAccountByIdentifier(email);
  const existingByUser =
    existing ?? (await findStaffAccountByIdentifier(username));
  if (existingByUser) {
    throw new Error('A staff account with this email or username already exists.');
  }

  const now = new Date().toISOString();
  const userId = `staff-${crypto.randomUUID()}`;
  const account: StoredStaffAccount = {
    userId,
    email,
    username,
    displayName,
    role: input.role,
    roles: [input.role],
    passwordHash: hashPasswordScrypt(input.password),
    isActive: true,
    managedBy: 'mongodb',
    createdAt: now,
    updatedAt: now,
  };

  staffAccountsMemory.set(userId, account);

  const accountsCol = await getMongoCollection<StoredStaffAccount>('staff_accounts');
  if (accountsCol) {
    await accountsCol.insertOne({ ...account });
  }

  const managed = toManagedUser(account);
  const rolesCol = await getMongoCollection<ManagedUserRecord>('user_roles');
  if (rolesCol) {
    await rolesCol.updateOne(
      { userId },
      { $set: managed },
      { upsert: true }
    );
  }

  await recordStaffAudit({
    action: 'staff.create',
    modelName: 'staff_accounts',
    docId: userId,
    actorName: input.actor.displayName || input.actor.email || 'Admin',
    actorEmail: input.actor.email || undefined,
    summary: `Created ${input.role} account for ${email} in MongoDB`,
  });

  return managed;
}

export async function updateStaffUser(input: {
  accessToken: string;
  targetUserId: string;
  role?: UserRole;
  displayName?: string;
  isActive?: boolean;
  password?: string;
  actor: AuthUserProfile;
}): Promise<ManagedUserRecord | null> {
  await syncEnvStaffAccountsToMongo();

  const isEnvSeed = getEnvStaffSeeds().some((s) => s.userId === input.targetUserId);
  if (isEnvSeed) {
    throw new Error(
      'Forbidden: Environment-configured Root/Admin accounts must be updated via server environment variables.'
    );
  }

  const accountsCol = await getMongoCollection<StoredStaffAccount>('staff_accounts');
  const rolesCol = await getMongoCollection<ManagedUserRecord>('user_roles');

  const existingAccount =
    staffAccountsMemory.get(input.targetUserId) ??
    (accountsCol
      ? await accountsCol.findOne(
          { userId: input.targetUserId },
          { projection: { _id: 0 } }
        )
      : null);

  const existingRole =
    existingAccount ??
    (rolesCol
      ? await rolesCol.findOne(
          { userId: input.targetUserId },
          { projection: { _id: 0 } }
        )
      : null);

  if (!existingRole) return null;

  if (existingAccount?.managedBy === 'env') {
    throw new Error(
      'Forbidden: Environment-configured Root/Admin accounts must be updated via server environment variables.'
    );
  }

  if (isRootRoleList(existingRole.roles) && !isRootStaff(input.actor)) {
    throw new Error('Forbidden: Only root can modify a root account.');
  }

  if (input.targetUserId === input.actor.id) {
    if (input.role && input.role !== 'admin') {
      throw new Error('Cannot remove admin role from your own active account.');
    }
    if (input.isActive === false) {
      throw new Error('Cannot deactivate your own active account.');
    }
  }

  if (input.role === 'admin' && existingRole.role !== 'admin' && !isRootStaff(input.actor)) {
    throw new Error('Forbidden: Only root can promote a staff account to admin.');
  }

  const nextRole: UserRole = input.role ?? existingRole.role;
  const nextRoles = isRootRoleList(existingRole.roles) ? ['root'] : [nextRole];
  const nextDisplayName =
    input.displayName?.trim() || existingRole.displayName || existingRole.email;
  const nextIsActive =
    typeof input.isActive === 'boolean'
      ? input.isActive
      : existingRole.isActive ?? true;
  const updatedAt = new Date().toISOString();

  if (existingAccount) {
    const nextPasswordHash = input.password
      ? hashPasswordScrypt(input.password)
      : existingAccount.passwordHash;
    const updatedAcc: StoredStaffAccount = {
      ...existingAccount,
      role: nextRole,
      roles: nextRoles,
      displayName: nextDisplayName,
      isActive: nextIsActive,
      passwordHash: nextPasswordHash,
      updatedAt,
    };
    staffAccountsMemory.set(updatedAcc.userId, updatedAcc);
    if (accountsCol) {
      await accountsCol.updateOne(
        { userId: updatedAcc.userId },
        {
          $set: {
            role: nextRole,
            roles: nextRoles,
            displayName: nextDisplayName,
            isActive: nextIsActive,
            passwordHash: nextPasswordHash,
            updatedAt,
          },
        }
      );
    }
  }

  const updatedRecord: ManagedUserRecord = {
    userId: existingRole.userId,
    email: existingRole.email,
    username: existingAccount?.username,
    displayName: nextDisplayName,
    role: nextRole,
    roles: nextRoles,
    isActive: nextIsActive,
    source: 'tm-auth',
    managedBy: existingAccount?.managedBy ?? 'mongodb',
    createdAt: existingRole.createdAt,
    updatedAt,
  };

  if (rolesCol) {
    await rolesCol.updateOne(
      { userId: updatedRecord.userId },
      { $set: updatedRecord },
      { upsert: true }
    );
  }

  if (input.isActive === false || input.password) {
    await revokeAllSessionsForUser(updatedRecord.userId);
  }

  await recordStaffAudit({
    action: input.password ? 'staff.password.reset' : 'staff.update',
    modelName: 'staff_accounts',
    docId: updatedRecord.userId,
    actorName: input.actor.displayName || input.actor.email || 'Admin',
    actorEmail: input.actor.email || undefined,
    summary: input.password
      ? `Reset password for staff account ${updatedRecord.email}`
      : `Updated staff account ${updatedRecord.email} (role: ${nextRole}, active: ${nextIsActive})`,
  });

  return updatedRecord;
}

export async function updateStaffUserRole(input: {
  accessToken: string;
  targetUserId: string;
  role: UserRole;
  actor: AuthUserProfile;
}): Promise<ManagedUserRecord | null> {
  return updateStaffUser(input);
}

export async function deleteStaffUser(input: {
  targetUserId: string;
  actor: AuthUserProfile;
}): Promise<boolean> {
  await syncEnvStaffAccountsToMongo();

  if (input.targetUserId === input.actor.id) {
    throw new Error('Cannot delete your own active account.');
  }

  if (getEnvStaffSeeds().some((s) => s.userId === input.targetUserId)) {
    throw new Error(
      'Forbidden: Environment-configured Root/Admin accounts cannot be deleted from the UI.'
    );
  }

  const accountsCol = await getMongoCollection<StoredStaffAccount>('staff_accounts');
  const rolesCol = await getMongoCollection<ManagedUserRecord>('user_roles');

  const existing =
    staffAccountsMemory.get(input.targetUserId) ??
    (accountsCol
      ? await accountsCol.findOne(
          { userId: input.targetUserId },
          { projection: { _id: 0 } }
        )
      : null);

  if (!existing) {
    const roleDoc = rolesCol
      ? await rolesCol.findOne(
          { userId: input.targetUserId },
          { projection: { _id: 0 } }
        )
      : null;
    if (!roleDoc) return false;
    if (isRootRoleList(roleDoc.roles)) {
      throw new Error('Forbidden: Root accounts cannot be deleted.');
    }
    if (roleDoc.role === 'admin' && !isRootStaff(input.actor)) {
      throw new Error('Forbidden: Only root can delete an administrator account.');
    }
    await rolesCol!.deleteOne({ userId: input.targetUserId });
    await revokeAllSessionsForUser(input.targetUserId);
    return true;
  }

  if (existing.managedBy === 'env' || isRootRoleList(existing.roles)) {
    throw new Error('Forbidden: Root and environment-managed accounts cannot be deleted.');
  }

  if (existing.role === 'admin' && !isRootStaff(input.actor)) {
    throw new Error('Forbidden: Only root can delete an administrator account.');
  }

  staffAccountsMemory.delete(input.targetUserId);
  if (accountsCol) {
    await accountsCol.deleteOne({ userId: input.targetUserId });
  }
  if (rolesCol) {
    await rolesCol.deleteOne({ userId: input.targetUserId });
  }
  await revokeAllSessionsForUser(input.targetUserId);

  await recordStaffAudit({
    action: 'staff.delete',
    modelName: 'staff_accounts',
    docId: input.targetUserId,
    actorName: input.actor.displayName || input.actor.email || 'Admin',
    actorEmail: input.actor.email || undefined,
    summary: `Deleted staff account ${existing.email} from MongoDB`,
  });

  return true;
}

export async function listStaffRoles(
  _accessToken: string
): Promise<{ roles: StaffRoleRecord[]; source: 'tm-auth' | 'local' }> {
  return {
    source: 'tm-auth',
    roles: [
      {
        id: 'role-root',
        name: 'root',
        description:
          'System Root (ROOT_*) — full administration plus exclusive Hard Delete & Admin account management',
        permissions: ROOT_CAPABILITIES,
        isSystem: true,
      },
      {
        id: 'role-admin',
        name: 'admin',
        description:
          'TM-Lingo Administrator (ADMIN_* / MongoDB) — providers, CMS publish, Archive/Restore & teacher management',
        permissions: ADMIN_CAPABILITIES,
        isSystem: true,
      },
      {
        id: 'role-teacher',
        name: 'teacher',
        description:
          'Curriculum authoring, media library & notification management (Soft Delete / Archive only)',
        permissions: TEACHER_CAPABILITIES,
        isSystem: true,
      },
    ],
  };
}

export async function recordStaffAudit(input: {
  action: string;
  modelName: string;
  docId: string;
  actorName: string;
  actorEmail?: string;
  summary: string;
}): Promise<void> {
  const entry: StaffAuditLogEntry = {
    id: `audit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    action: input.action,
    modelName: input.modelName,
    docId: input.docId,
    actorName: input.actorName,
    actorEmail: input.actorEmail,
    summary: input.summary,
    source: 'tm-auth',
    at: new Date().toISOString(),
  };

  localAuditMemory.unshift(entry);
  if (localAuditMemory.length > 100) {
    localAuditMemory.length = 100;
  }

  try {
    const col = await getMongoCollection<StaffAuditLogEntry>('staff_audit_logs');
    if (col) {
      await col.insertOne({ ...entry });
    }
  } catch {
    // Non-blocking audit persistence
  }
}

export async function listStaffAuditLogs(
  _accessToken: string,
  limit = 40
): Promise<{ logs: StaffAuditLogEntry[]; source: 'tm-auth' | 'local' }> {
  const col = await getMongoCollection<StaffAuditLogEntry>('staff_audit_logs');
  const docs = col
    ? await col
        .find({}, { projection: { _id: 0 } })
        .sort({ at: -1 })
        .limit(limit)
        .toArray()
    : localAuditMemory.slice(0, limit);

  return {
    logs: docs.slice(0, limit),
    source: 'tm-auth',
  };
}
