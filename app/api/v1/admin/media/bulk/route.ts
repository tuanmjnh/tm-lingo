import { NextRequest, NextResponse } from 'next/server';
import {
  enforceHardDeleteRootGuard,
  jsonError,
  withStaffCapability,
} from '@/server/auth/guards';
import { recordStaffAudit } from '@/server/auth/hubClient';
import { deleteLearningMedia, restoreLearningMedia } from '@/server/modules/storage';

const MAX_BULK_ASSETS = 50;

type BulkAction = 'archive' | 'restore' | 'hard';

function isBulkAction(value: unknown): value is BulkAction {
  return value === 'archive' || value === 'restore' || value === 'hard';
}

export async function POST(request: NextRequest) {
  return withStaffCapability(
    request,
    {},
    'tm-lingo.media.write',
    async ({ staff }) => {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return jsonError('Invalid JSON body', 400);
      }

      const payload = (body ?? {}) as { action?: unknown; assetIds?: unknown };
      if (!isBulkAction(payload.action)) {
        return jsonError('action must be one of archive, restore, hard', 400);
      }
      const action = payload.action;

      const assetIds = Array.isArray(payload.assetIds)
        ? Array.from(
            new Set(
              payload.assetIds.filter(
                (id): id is string => typeof id === 'string' && id.trim().length > 0
              )
            )
          )
        : [];
      if (assetIds.length === 0) {
        return jsonError('assetIds must contain at least one asset id', 400);
      }
      if (assetIds.length > MAX_BULK_ASSETS) {
        return jsonError(
          `At most ${MAX_BULK_ASSETS} media assets can be processed in one request`,
          400
        );
      }

      if (action === 'hard') {
        const rootGuard = enforceHardDeleteRootGuard(staff, 'hard');
        if (rootGuard) return rootGuard;
      }

      const mode = action === 'hard' ? 'hard' : 'soft';
      const succeeded: string[] = [];
      const failed: string[] = [];

      for (const assetId of assetIds) {
        try {
          if (action === 'restore') {
            const restored = await restoreLearningMedia(assetId);
            if (restored) succeeded.push(assetId);
            else failed.push(assetId);
          } else {
            const result = await deleteLearningMedia(assetId, mode);
            if (result.ok) succeeded.push(assetId);
            else failed.push(assetId);
          }
        } catch {
          failed.push(assetId);
        }
      }

      if (succeeded.length > 0) {
        const verb =
          action === 'restore'
            ? 'Restored'
            : action === 'hard'
              ? 'Permanently deleted'
              : 'Archived';
        await recordStaffAudit({
          action:
            action === 'restore'
              ? 'media.bulk_restore'
              : action === 'hard'
                ? 'media.bulk_hard_delete'
                : 'media.bulk_archive',
          modelName: 'media_assets',
          docId: succeeded[0],
          actorName: staff.displayName || staff.email || 'Staff',
          actorEmail: staff.email || undefined,
          summary: `${verb} ${succeeded.length} media asset(s): ${succeeded
            .slice(0, 10)
            .join(', ')}${succeeded.length > 10 ? '…' : ''}`,
        });
      }

      return NextResponse.json({
        action,
        requested: assetIds.length,
        succeeded,
        failed,
      });
    }
  );
}
