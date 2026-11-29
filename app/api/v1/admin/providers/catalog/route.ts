import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { jsonError, withStaffCapability } from '@/server/auth/guards';
import { recordStaffAudit } from '@/server/auth/hubClient';
import {
  listProviderDefinitions,
  upsertProviderDefinition,
} from '@/server/providers/providerCatalog';
import type { ProviderKind } from '@/packages/contracts/types';

const fieldSchema = z.object({
  key: z.string().min(1).max(60),
  label: z.string().min(1).max(120),
  type: z.enum(['text', 'password', 'url', 'select']),
  required: z.boolean().optional(),
  secret: z.boolean().optional(),
  placeholder: z.string().max(240).optional(),
  defaultValue: z.string().max(240).optional(),
  helpText: z.string().max(300).optional(),
  options: z
    .array(z.object({ value: z.string().max(120), label: z.string().max(120) }))
    .max(20)
    .optional(),
});

const upsertDefinitionSchema = z.object({
  key: z.string().regex(/^[a-z0-9_]{2,40}$/),
  kind: z.enum(['ai', 'storage']),
  name: z.string().min(1).max(80),
  adapter: z.enum(['s3', 'supabase', 'cloudinary', 'uploadthing', 'openai_compatible', 'google_ai']),
  description: z.string().max(240).optional(),
  docsUrl: z.string().max(240).optional(),
  fields: z.array(fieldSchema).max(20).optional(),
  defaultValues: z.record(z.string(), z.string().max(240)).optional(),
});

export async function GET(request: NextRequest) {
  return withStaffCapability(
    request,
    {},
    'tm-lingo.providers.manage',
    async () => {
      const params = request.nextUrl.searchParams;
      const kindParam = params.get('kind');
      const kind: ProviderKind | undefined =
        kindParam === 'ai' || kindParam === 'storage' ? kindParam : undefined;
      const definitions = await listProviderDefinitions({
        kind,
        includeArchived: params.get('includeArchived') === '1',
      });
      return NextResponse.json({ definitions });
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
      const parsed = upsertDefinitionSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError('Invalid provider definition payload', 400);
      }

      try {
        const definition = await upsertProviderDefinition(parsed.data);
        await recordStaffAudit({
          action: 'provider.catalog.upsert',
          modelName: 'provider_definitions',
          docId: `${definition.kind}:${definition.key}`,
          actorName: staff.displayName || staff.email || 'Admin',
          actorEmail: staff.email || undefined,
          summary: `Saved custom ${definition.kind} provider "${definition.name}" (${definition.key})`,
        });
        return NextResponse.json({ definition }, { status: 201 });
      } catch (err) {
        return jsonError(
          err instanceof Error ? err.message : 'Failed to save provider definition',
          400
        );
      }
    }
  );
}
