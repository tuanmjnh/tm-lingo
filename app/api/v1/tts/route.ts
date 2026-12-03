import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ensureServerInit, jsonError } from '@/server/auth/guards';
import { consumeRateLimit, getRequestIp } from '@/server/security/rateLimit';
import {
  normalizeTtsLocale,
  synthesizeSpeech,
} from '@/server/services/ttsService';

const ttsRequestSchema = z.object({
  text: z.string().trim().min(1).max(800),
  locale: z.string().trim().min(2).max(16).default('vi'),
  accent: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{2,24}$/)
    .optional(),
  voiceId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{1,64}$/)
    .optional(),
  providerId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]{2,64}$/)
    .optional(),
  voiceName: z
    .enum(['Kore', 'Puck', 'Zephyr', 'Charon', 'Fenrir'])
    .optional(),
});

export async function POST(request: NextRequest) {
  await ensureServerInit();

  const clientIp = getRequestIp(request);
  const rl = consumeRateLimit(`tts:${clientIp}`, {
    limit: 80,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: 'Too many speech requests. Please wait a moment.',
        retryAfterSeconds: rl.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          'Cache-Control': 'no-store',
          'Retry-After': String(rl.retryAfterSeconds),
        },
      }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = ttsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'Invalid speech request. Provide non-empty text (up to 800 characters) and a supported locale.',
      400
    );
  }

  const normalizedLocale = normalizeTtsLocale(parsed.data.locale);
  if (!normalizedLocale) {
    return jsonError(
      `Unsupported speech language "${parsed.data.locale}". Supported: vi, en, ja, ko, fr, es, zh.`,
      400
    );
  }

  try {
    const result = await synthesizeSpeech({
      text: parsed.data.text,
      locale: normalizedLocale,
      accent: parsed.data.accent,
      voiceId: parsed.data.voiceId,
      providerId: parsed.data.providerId,
      voiceName: parsed.data.voiceName,
    });

    const bodyBytes = new Uint8Array(result.audioBuffer);
    return new NextResponse(bodyBytes, {
      status: 200,
      headers: {
        'Content-Type': result.mimeType,
        'Content-Length': String(bodyBytes.byteLength),
        'Cache-Control': 'public, max-age=86400',
        'X-TTS-Engine': result.engine,
        'X-TTS-Locale': result.locale,
        'X-TTS-Accent': result.accent,
      },
    });
  } catch (err) {
    console.warn('[tts] synthesis failed:', err instanceof Error ? err.message : err);
    return jsonError('Unable to synthesize speech audio right now.', 502);
  }
}
