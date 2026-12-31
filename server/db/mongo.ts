import {
  createMongoConnectionManager,
  redactMongoUriCredentials,
} from '@tuanmjnh/tm-mongo';
import mongoose, { type Connection } from 'mongoose';
import type { Collection, Db, Document } from 'mongodb';
import { env } from '../config/env';

const POOL_NAME = 'tm-lingo-primary';

let lastConnectionError: string | null = null;
let indexesEnsured = false;

const mongoManager = createMongoConnectionManager<Connection>({
  createConnection: (uri, options) => mongoose.createConnection(uri, options),
  cooldownMs: 30_000,
  log: (level, message) => {
    const safeMessage = redactMongoUriCredentials(message);
    if (level === 'warn') {
      lastConnectionError = safeMessage;
      console.warn(`[MongoDB] ${safeMessage}`);
    } else {
      console.log(`[MongoDB] ${safeMessage}`);
    }
  },
});

export async function connectMongo(): Promise<Db | null> {
  const uri = env.MONGODB_URI?.trim();
  if (!uri) {
    lastConnectionError = 'MONGODB_URI is not configured';
    return null;
  }

  const dbName = env.MONGODB_DATABASE || 'tm_lingo';
  const conn = await mongoManager.get(uri, dbName, POOL_NAME, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  });

  if (!conn || !conn.db) {
    if (!lastConnectionError) {
      lastConnectionError = 'MongoDB connection unavailable';
    }
    return null;
  }

  const db = conn.db as unknown as Db;
  lastConnectionError = null;

  if (!indexesEnsured) {
    indexesEnsured = true;
    await ensureIndexes(db).catch((err) => {
      const msg =
        err instanceof Error ? redactMongoUriCredentials(err.message) : 'Index init warning';
      console.warn(`[MongoDB] ${msg}`);
    });
  }

  return db;
}

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.allSettled([
    // Parent accounts (Firebase Auth)
    db.collection('accounts').createIndex({ firebaseUid: 1 }, { unique: true }),
    db.collection('accounts').createIndex({ email: 1 }),

    // Learners & Progress
    db.collection('learners').createIndex({ id: 1 }, { unique: true }),
    db.collection('learners').createIndex({ parentAccountId: 1 }),
    db.collection('learners').createIndex({ ageBand: 1 }),
    db.collection('lesson_progress').createIndex(
      {
        parentAccountId: 1,
        learnerId: 1,
        lessonId: 1,
        learningLocale: 1,
        mode: 1,
      },
      { unique: true }
    ),
    db.collection('story_positions').createIndex(
      { parentAccountId: 1, learnerId: 1, storyId: 1 },
      { unique: true }
    ),

    // Age Groups & Grade Levels (Pre-K through Grade 12)
    db.collection('age_groups').createIndex({ id: 1 }, { unique: true }),
    db.collection('age_groups').createIndex({ sortOrder: 1 }),

    // CMS Content, Publication Snapshots & AI Jobs
    db.collection('learning_packages').createIndex({ id: 1 }, { unique: true }),
    db.collection('learning_packages').createIndex({ status: 1, updatedAt: -1 }),
    db.collection('learning_packages').createIndex({ ageBand: 1, status: 1 }),
    db.collection('stories').createIndex({ id: 1 }, { unique: true }),
    db.collection('stories').createIndex({ status: 1, updatedAt: -1 }),
    db.collection('stories').createIndex({ ageBands: 1, status: 1 }),
    db.collection('story_sources').createIndex({ id: 1 }, { unique: true }),
    db.collection('story_sources').createIndex({ sortOrder: 1 }),
    db
      .collection('publication_snapshots')
      .createIndex({ snapshotId: 1 }, { unique: true }),
    db
      .collection('publication_snapshots')
      .createIndex({ entityType: 1, entityId: 1, version: -1 }),
    db.collection('generation_jobs').createIndex({ id: 1 }, { unique: true }),
    db.collection('generation_jobs').createIndex({ createdAt: -1 }),

    // Self-managed AI & Storage Provider Connections + Media Assets
    db
      .collection('ai_connections')
      .createIndex({ ownerId: 1, connectionId: 1 }, { unique: true }),
    db
      .collection('ai_connection_health')
      .createIndex({ connectionId: 1 }, { unique: true }),
    db
      .collection('storage_connections')
      .createIndex({ connectionId: 1 }, { unique: true }),
    db.collection('media_assets').createIndex({ id: 1 }, { unique: true }),
    db.collection('media_assets').createIndex({ createdAt: -1 }),

    // Family Web Push Notifications (100% local to TM-Lingo)
    db
      .collection('push_subscriptions')
      .createIndex({ 'subscription.endpoint': 1 }, { unique: true }),
    db
      .collection('notification_campaigns')
      .createIndex({ id: 1 }, { unique: true }),
    db
      .collection('notification_delivery_logs')
      .createIndex({ sentAt: -1 }),

    // Standalone Staff Auth (@tuanmjnh/tm-auth) & Audit Logs
    db.collection('staff_accounts').createIndex({ userId: 1 }, { unique: true }),
    db.collection('staff_accounts').createIndex({ email: 1 }, { unique: true }),
    db.collection('staff_accounts').createIndex({ username: 1 }, { unique: true }),
    db.collection('staff_sessions').createIndex({ sessionId: 1 }, { unique: true }),
    db.collection('staff_setup_locks').createIndex({ lockId: 1 }, { unique: true }),
    db.collection('staff_audit_logs').createIndex({ at: -1 }),
    db.collection('user_roles').createIndex({ userId: 1 }, { unique: true }),
  ]);
}

export async function getMongoDb(): Promise<Db | null> {
  return connectMongo();
}

export async function getMongoCollection<T extends Document>(
  name: string
): Promise<Collection<T> | null> {
  const db = await connectMongo();
  return db ? db.collection<T>(name) : null;
}

export function getMongoStatus() {
  return {
    configured: Boolean(env.MONGODB_URI?.trim()),
    connected: mongoManager.isConnected(POOL_NAME),
    databaseName: env.MONGODB_DATABASE || 'tm_lingo',
    lastError: lastConnectionError,
    manager: 'tm-mongo' as const,
  };
}

export async function closeMongo(): Promise<void> {
  await mongoManager.close(POOL_NAME);
  indexesEnsured = false;
}
