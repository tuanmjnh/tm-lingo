import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { jsonError } from '@/server/auth/guards';
import { consumeRateLimit, getRequestIp } from '@/server/security/rateLimit';
import { importStoryFromSource } from '@/server/services/storySourceService';

const importSchema = z.object({
  sourceId: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/),
  externalId: z.string().min(1).max(120),
});

export async function POST(request: NextRequest) {
  const ip = getRequestIp(request);
  const rl = consumeRateLimit(`story-import:${ip}`, {
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: 'Bạn tải truyện quá nhanh. Vui lòng đợi một chút rồi thử lại nhé.',
        retryAfterSeconds: rl.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          'Cache-Control': 'private, no-store',
          'Retry-After': String(rl.retryAfterSeconds),
        },
      }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Thông tin truyện cần tải không hợp lệ.', 400);
  }

  try {
    const result = await importStoryFromSource({
      sourceId: parsed.data.sourceId,
      externalId: parsed.data.externalId,
    });
    return NextResponse.json(result, {
      status: result.alreadyExisted ? 200 : 201,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Không thể tải truyện lúc này.';
    return jsonError(message, 400);
  }
}
