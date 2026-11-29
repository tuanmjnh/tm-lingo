import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  enforceHardDeleteRootGuard,
  jsonError,
  withStaffCapability,
} from '@/server/auth/guards';
import { recordStaffAudit } from '@/server/auth/hubClient';
import {
  deleteAIConnection,
  rotateAIConnectionKey,
} from '@/server/providers/aiManager';

type RouteContext = { params: Promise<{ connectionId: string }> };

const rotateSchema = z.object({
  apiKey: z.string().min(1).max(512),
});

export async function PATCH(request: NextRequest, context: RouteContext) {
  return withStaffCapability(
    request,
    context,
    'tm-lingo.providers.manage',
    async ({ staff }) => {
      const { connectionId } = await context.params;
      const body = await request.json().catch(() => ({}));
      const parsed = rotateSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError('A new API key is required to rotate', 400);
      }

      try {
        const connection = await rotateAIConnectionKey(
          connectionId,
          parsed.data.apiKey
        );
        if (!connection) {
          return jsonError('AI provider connection not found', 404);
        }
        await recordStaffAudit({
          action: 'provider.ai.rotate_key',
          modelName: 'ai_connections',
          docId: connectionId,
          actorName: staff.displayName || staff.email || 'Admin',
          actorEmail: staff.email || undefined,
          summary: `Rotated API key for AI provider ${connection.providerName} (${connectionId})`,
        });
        return NextResponse.json({ connection });
      } catch (err) {
        return jsonError(
          err instanceof Error ? err.message : 'Failed to rotate API key',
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
      const rootGuard = enforceHardDeleteRootGuard(staff, mode);
      if (rootGuard) return rootGuard;
      const result = await deleteAIConnection(connectionId, mode);
      if (!result.ok) {
        return NextResponse.json(
          { error: 'AI provider connection not found' },
          { status: 404 }
        );
      }
      await recordStaffAudit({
        action:
          mode === 'hard' ? 'provider.ai.hard_delete' : 'provider.ai.archive',
        modelName: 'ai_connections',
        docId: connectionId,
        actorName: staff.displayName || staff.email || 'Admin',
        actorEmail: staff.email || undefined,
        summary:
          mode === 'hard'
            ? `Permanently deleted AI provider connection ${connectionId}`
            : `Archived AI provider connection ${connectionId}`,
      });
      return NextResponse.json({ removed: true, mode });
    }
  );
}
