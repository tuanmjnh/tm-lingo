import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { consumeRateLimit, getRequestIp } from '@/server/security/rateLimit';
import { lookupStoryWord } from '@/server/services/dictionaryService';

const lookupRequestSchema = z.object({
  word: z.string().trim().min(1).max(60),
  sentence: z.string().trim().max(400).optional(),
  sourceLocale: z
    .string()
    .trim()
    .regex(/^[a-zA-Z-]{2,10}$/)
    .default('en'),
  targetLocale: z
    .string()
    .trim()
    .regex(/^[a-zA-Z-]{2,10}$/)
    .default('vi'),
  ageBand: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{1,32}$/)
    .optional(),
});

export async function POST(request: NextRequest) {
  const ip = getRequestIp(request);
  const limit = consumeRateLimit(`dict-lookup:${ip}`, {
    limit: 60,
    windowMs: 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          'Bạn tra từ quá nhanh. Vui lòng đợi vài giây rồi thử lại nhé.',
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(limit.retryAfterSeconds),
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = lookupRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid word lookup payload.' },
      { status: 400 }
    );
  }

  const entry = await lookupStoryWord(parsed.data);
  return NextResponse.json(
    { entry },
    {
      headers: {
        'Cache-Control': 'private, max-age=3600',
      },
    }
  );
}
