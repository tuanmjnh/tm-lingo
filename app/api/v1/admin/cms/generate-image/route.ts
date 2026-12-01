import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  jsonError,
  withStaffCapability,
} from '@/server/auth/guards';
import { recordStaffAudit } from '@/server/auth/hubClient';
import { uploadLearningMedia } from '@/server/modules/storage';
import { generateIllustrationImage } from '@/server/providers/aiManager';

const generateImageSchema = z.object({
  prompt: z.string().trim().min(2).max(500),
  title: z.string().trim().max(80).optional(),
  locale: z.string().trim().min(2).max(12).default('en'),
  style: z
    .enum(['storybook', 'flashcard', 'watercolor', 'flat-vector'])
    .default('storybook'),
  aspectRatio: z.enum(['1:1', '4:3', '3:4', '16:9']).default('4:3'),
  ageBand: z.string().trim().max(24).optional(),
});

export async function POST(request: NextRequest) {
  return withStaffCapability(
    request,
    {},
    'tm-lingo.content.write',
    async ({ staff }) => {
      const body = await request.json().catch(() => ({}));
      const parsed = generateImageSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(
          'Please provide a valid visual description (2–500 characters) to generate an illustration.',
          400
        );
      }

      try {
        const generated = await generateIllustrationImage({
          prompt: parsed.data.prompt,
          style: parsed.data.style,
          aspectRatio: parsed.data.aspectRatio,
          ageBand: parsed.data.ageBand,
        });

        const safeBase = (parsed.data.title || parsed.data.prompt)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 36);

        const asset = await uploadLearningMedia({
          parentAccountId: staff.id,
          title:
            parsed.data.title?.trim() ||
            `AI Art: ${parsed.data.prompt.slice(0, 48)}`,
          locale: parsed.data.locale,
          fileBuffer: generated.imageBuffer,
          originalName: `${safeBase || 'illustration'}.${generated.extension}`,
          mimeType: generated.mimeType,
        });

        await recordStaffAudit({
          action: 'cms.image.generate',
          modelName: 'media_assets',
          docId: asset.id,
          actorName: staff.displayName || staff.email || 'Staff',
          actorEmail: staff.email || undefined,
          summary: `Generated AI illustration (${generated.modelUsed}, ${parsed.data.style}, ${parsed.data.aspectRatio}) for "${parsed.data.prompt.slice(0, 56)}"`,
        });

        return NextResponse.json(
          {
            asset,
            providerUsed: generated.providerUsed,
            modelUsed: generated.modelUsed,
          },
          {
            status: 201,
            headers: { 'Cache-Control': 'private, no-store' },
          }
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'AI illustration generation failed';
        const status = /quota|429|RESOURCE_EXHAUSTED/i.test(message)
          ? 429
          : /API key|403|PERMISSION_DENIED/i.test(message)
            ? 403
            : 500;
        return jsonError(message, status);
      }
    }
  );
}
