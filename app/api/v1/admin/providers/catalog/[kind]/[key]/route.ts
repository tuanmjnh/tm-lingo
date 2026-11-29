import { NextRequest, NextResponse } from 'next/server';
import {
  enforceHardDeleteRootGuard,
  jsonError,
  withStaffCapability,
} from '@/server/auth/guards';
import { recordStaffAudit } from '@/server/auth/hubClient';
import { deleteProviderDefinition } from '@/server/providers/providerCatalog';
import type { ProviderKind } from '@/packages/contracts/types';

type RouteContext = { params: Promise<{ kind: string; key: string }> };

export async function DELETE(request: NextRequest, context: RouteContext) {
  return withStaffCapability(
    request,
    context,
    'tm-lingo.providers.manage',
    async ({ staff }) => {
      const { kind, key } = await context.params;
      if (kind !== 'ai' && kind !== 'storage') {
        return jsonError('Unknown provider kind', 400);
      }
      const mode =
        request.nextUrl.searchParams.get('mode') === 'hard' ? 'hard' : 'soft';
      const rootGuard = enforceHardDeleteRootGuard(staff, mode);
      if (rootGuard) return rootGuard;

      try {
        const result = await deleteProviderDefinition(
          kind as ProviderKind,
          key,
          mode
        );
        if (!result.ok) {
          return jsonError('Provider definition not found', 404);
        }
        await recordStaffAudit({
          action:
            mode === 'hard'
              ? 'provider.catalog.hard_delete'
              : 'provider.catalog.archive',
          modelName: 'provider_definitions',
          docId: `${kind}:${key}`,
          actorName: staff.displayName || staff.email || 'Admin',
          actorEmail: staff.email || undefined,
          summary:
            mode === 'hard'
              ? `Permanently deleted custom provider ${kind}:${key}`
              : `Archived custom provider ${kind}:${key}`,
        });
        return NextResponse.json({ removed: true, mode });
      } catch (err) {
        return jsonError(
          err instanceof Error ? err.message : 'Failed to delete provider definition',
          400
        );
      }
    }
  );
}
