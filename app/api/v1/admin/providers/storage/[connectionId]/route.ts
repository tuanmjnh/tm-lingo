import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  enforceHardDeleteRootGuard,
  jsonError,
  withStaffCapability,
} from '@/server/auth/guards';
import { recordStaffAudit } from '@/server/auth/hubClient';
import {
  deleteStorageConnection,
  getStorageConnection,
  rotateStorageCredentials,
  setStorageConnectionEnabled,
} from '@/server/providers/storageManager';

type RouteContext = { params: Promise<{ connectionId: string }> };

const rotateSchema = z.object({
  accessKeyId: z.string().min(1).max(256),
  secretAccessKey: z.string().min(1).max(512),
});

export async function GET(request: NextRequest, context: RouteContext) {
  return withStaffCapability(
    request,
    context,
    'tm-lingo.providers.manage',
    async () => {
      const { connectionId } = await context.params;
      const connection = await getStorageConnection(connectionId);
      if (!connection) return jsonError('Storage connection not found', 404);
      return NextResponse.json({ connection });
    }
  );
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return withStaffCapability(
    request,
    context,
    'tm-lingo.providers.manage',
    async ({ staff }) => {
      const { connectionId } = await context.params;
      const body: Record<string, unknown> = await request
        .json()
        .catch(() => ({}));

      if (typeof body.enabled === 'boolean') {
        try {
          const connection = await setStorageConnectionEnabled(
            connectionId,
            body.enabled
          );
          if (!connection) {
            return jsonError('Storage connection not found', 404);
          }
          await recordStaffAudit({
            action: 'provider.storage.toggle',
            modelName: 'storage_connections',
            docId: connectionId,
            actorName: staff.displayName || staff.email || 'Admin',
            actorEmail: staff.email || undefined,
            summary: `${body.enabled ? 'Enabled' : 'Paused'} storage connection "${connection.name}"`,
          });
          return NextResponse.json({ connection });
        } catch (err) {
          return jsonError(
            err instanceof Error ? err.message : 'Failed to update the connection',
            400
          );
        }
      }

      const parsed = rotateSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError('Both access keys are required to rotate credentials', 400);
      }

      try {
        const connection = await rotateStorageCredentials(
          connectionId,
          parsed.data
        );
        if (!connection) {
          return jsonError('Storage connection not found', 404);
        }
        await recordStaffAudit({
          action: 'provider.storage.rotate_key',
          modelName: 'storage_connections',
          docId: connectionId,
          actorName: staff.displayName || staff.email || 'Admin',
          actorEmail: staff.email || undefined,
          summary: `Rotated access keys for storage connection "${connection.name}"`,
        });
        return NextResponse.json({ connection });
      } catch (err) {
        return jsonError(
          err instanceof Error ? err.message : 'Failed to rotate credentials',
          400
        );
      }
    }
  );
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return withStaffCapability(
    request,
    context,
    'tm-lingo.providers.manage',
    async ({ staff }) => {
      const { connectionId } = await context.params;
      const mode =
        request.nextUrl.searchParams.get('mode') === 'hard' ? 'hard' : 'soft';
      const purgeObjects =
        mode === 'hard' &&
        request.nextUrl.searchParams.get('purgeObjects') === '1';
      const rootGuard = enforceHardDeleteRootGuard(staff, mode);
      if (rootGuard) return rootGuard;

      let result;
      try {
        result = await deleteStorageConnection(connectionId, mode, {
          purgeObjects,
        });
      } catch (err) {
        return jsonError(
          err instanceof Error ? err.message : 'Failed to delete storage connection',
          400
        );
      }
      if (!result.ok) {
        return jsonError('Storage connection not found', 404);
      }
      await recordStaffAudit({
        action:
          mode === 'hard'
            ? 'provider.storage.hard_delete'
            : 'provider.storage.archive',
        modelName: 'storage_connections',
        docId: connectionId,
        actorName: staff.displayName || staff.email || 'Admin',
        actorEmail: staff.email || undefined,
        summary:
          mode === 'hard'
            ? `Permanently deleted storage connection ${connectionId}${
                purgeObjects
                  ? ` and purged ${result.purgedObjects ?? 0} bucket object(s)`
                  : ''
              }`
            : `Archived storage connection ${connectionId}`,
      });
      return NextResponse.json({
        removed: true,
        mode,
        purgedObjects: result.purgedObjects ?? 0,
        connection: result.connection ?? null,
      });
    }
  );
}
