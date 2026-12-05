import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { jsonError, withStaffCapability } from '@/server/auth/guards';
import { recordStaffAudit } from '@/server/auth/hubClient';
import { listProviderDefinitions } from '@/server/providers/providerCatalog';
import { assertSafeExternalUrl } from '@/server/security/urlGuard';
import {
  DuplicateAIConnectionError,
  isChromeLocalProvider,
  listAIConnections,
  upsertAIConnection,
} from '@/server/providers/aiManager';

const upsertAISchema = z.object({
  connectionId: z.string().max(80).optional(),
  providerKey: z.string().min(2).max(40),
  baseUrl: z.string().max(240).optional(),
  apiKey: z.string().max(512).optional(),
  enabled: z.boolean().optional(),
  models: z
    .array(
      z.object({
        modelId: z.string().min(1).max(120),
        displayName: z.string().max(120).optional(),
        enabled: z.boolean().optional(),
        isPrimary: z.boolean().optional(),
      })
    )
    .optional(),
});

export async function GET(request: NextRequest) {
  return withStaffCapability(
    request,
    {},
    'tm-lingo.providers.manage',
    async () => {
      const includeArchived =
        request.nextUrl.searchParams.get('includeArchived') === '1';
      const data = await listAIConnections({ includeArchived });
      const supportedProviders = await listProviderDefinitions({ kind: 'ai' });
      return NextResponse.json({
        ...data,
        supportedProviders,
      });
    }
  );
}

export async function POST(request: NextRequest) {
  return withStaffCapability(
    request,
    {},
    'tm-lingo.providers.manage',
    async ({ staff }) => {
      const body = await request.json().catch(() => ({}));
      const parsed = upsertAISchema.safeParse(body);
      if (!parsed.success) {
        return jsonError('Invalid AI provider configuration', 400);
      }

      const isChromeLocal = isChromeLocalProvider(parsed.data.providerKey);
      const nextBaseUrl = parsed.data.baseUrl?.trim();
      if (!isChromeLocal && nextBaseUrl) {
        try {
          await assertSafeExternalUrl(nextBaseUrl);
        } catch {
          return jsonError(
            'Base URL must be a public HTTP(S) endpoint. Loopback, private-network and cloud metadata addresses are not allowed.',
            400
          );
        }
      }

      const payloadToSave = isChromeLocal
        ? {
            ...parsed.data,
            providerKey: 'chrome_local',
            baseUrl: 'chrome://ai',
            apiKey: undefined,
          }
        : parsed.data;

      try {
        const connection = await upsertAIConnection(payloadToSave);
        await recordStaffAudit({
          action: 'provider.ai.upsert',
          modelName: 'ai_connections',
          docId: connection.connectionId,
          actorName: staff.displayName || staff.email || 'Admin',
          actorEmail: staff.email || undefined,
          summary: `${parsed.data.connectionId ? 'Updated' : 'Created'} AI provider ${connection.providerName} (${connection.connectionId})`,
        });
        return NextResponse.json({ connection }, { status: 201 });
      } catch (err) {
        const status = err instanceof DuplicateAIConnectionError ? err.status : 400;
        return jsonError(
          err instanceof Error ? err.message : 'Failed to save AI provider',
          status
        );
      }
    }
  );
}
