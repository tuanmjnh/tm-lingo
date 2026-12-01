import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { evaluatePronunciationAudioWithAI } from '../../../../../server/providers/aiManager';
import { consumeRateLimit, getRequestIp } from '../../../../../server/security/rateLimit';

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/aac',
  'audio/x-m4a',
]);

const evaluateSchema = z.object({
  targetText: z.string().trim().min(1).max(220),
  spokenLocale: z.string().trim().min(2).max(16).default('en'),
  mimeType: z.string().trim().min(5).max(80).default('audio/webm'),
  audioBase64: z.string().trim().min(100).max(2_800_000),
});

function normalizeMimeType(raw: string): string {
  const base = raw.split(';')[0]?.trim().toLowerCase() || 'audio/webm';
  return ALLOWED_AUDIO_MIMES.has(base) ? base : 'audio/webm';
}

export async function POST(request: NextRequest) {
  const ip = getRequestIp(request);
  const rl = consumeRateLimit(`pronunciation:${ip}`, {
    limit: 20,
    windowMs: 5 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: 'Too many pronunciation checks. Please wait a moment and try again.',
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON payload' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  const parsed = evaluateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid pronunciation payload', details: parsed.error.flatten() },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  try {
    const result = await evaluatePronunciationAudioWithAI({
      targetText: parsed.data.targetText,
      spokenLocale: parsed.data.spokenLocale,
      mimeType: normalizeMimeType(parsed.data.mimeType),
      audioBase64: parsed.data.audioBase64,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to evaluate audio right now';
    const isUnconfigured = message.includes('AI_AUDIO_UNAVAILABLE');
    return NextResponse.json(
      {
        error: isUnconfigured
          ? 'AI audio evaluation is not configured on this server yet.'
          : 'Unable to evaluate pronunciation audio right now.',
      },
      {
        status: isUnconfigured ? 503 : 502,
        headers: { 'Cache-Control': 'private, no-store' },
      }
    );
  }
}
