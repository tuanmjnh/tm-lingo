import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateRoleplayTurnWithAI } from '../../../../../server/providers/aiManager';
import { consumeRateLimit, getRequestIp } from '../../../../../server/security/rateLimit';
import {
  getRoleplayScenarioById,
  isAgeBandEligibleForRoleplay,
  listRoleplayScenariosForAgeBand,
} from '../../../../../server/services/roleplayService';

const roleplayTurnSchema = z.object({
  scenarioId: z.string().trim().min(2).max(40),
  ageBand: z.string().trim().min(2).max(16),
  learningLocale: z.string().trim().min(2).max(16).default('en'),
  explanationLocale: z.string().trim().min(2).max(16).default('vi'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(360),
      })
    )
    .max(12)
    .default([]),
  userMessage: z.string().trim().min(1).max(320),
});

export async function GET(request: NextRequest) {
  const ageBand = request.nextUrl.searchParams.get('ageBand') || undefined;
  return NextResponse.json(
    { scenarios: listRoleplayScenariosForAgeBand(ageBand) },
    { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
  );
}

export async function POST(request: NextRequest) {
  const ip = getRequestIp(request);
  const rl = consumeRateLimit(`roleplay:${ip}`, {
    limit: 30,
    windowMs: 10 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: 'Too many roleplay turns. Take a short break and try again shortly.',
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

  const parsed = roleplayTurnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid roleplay request', details: parsed.error.flatten() },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  if (!isAgeBandEligibleForRoleplay(parsed.data.ageBand)) {
    return NextResponse.json(
      {
        error:
          'Safe AI Roleplay is available for learners aged 9–18 (Grades 4–12).',
      },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  const scenario = getRoleplayScenarioById(parsed.data.scenarioId);
  if (!scenario) {
    return NextResponse.json(
      { error: 'Unknown roleplay scenario' },
      { status: 404, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  try {
    const result = await generateRoleplayTurnWithAI({
      scenarioTitle: scenario.titleEn,
      partnerRole: scenario.partnerRoleEn,
      scenarioContext: scenario.summaryEn,
      ageBand: parsed.data.ageBand,
      cefrHint: scenario.cefrHint,
      learningLocale: parsed.data.learningLocale,
      explanationLocale: parsed.data.explanationLocale,
      history: parsed.data.history,
      userMessage: parsed.data.userMessage,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to generate roleplay turn';
    const isUnconfigured = message.includes('No AI Provider configured');
    return NextResponse.json(
      {
        error: isUnconfigured
          ? 'AI Roleplay requires an active AI provider or server GEMINI_API_KEY.'
          : 'Unable to continue the roleplay conversation right now.',
      },
      {
        status: isUnconfigured ? 503 : 502,
        headers: { 'Cache-Control': 'private, no-store' },
      }
    );
  }
}
