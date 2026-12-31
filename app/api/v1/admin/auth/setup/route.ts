import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ensureServerInit,
  jsonError,
  passesStaffCsrfCheck,
} from '@/server/auth/guards';
import {
  createStaffSessionRecord,
  isStaffSetupRequired,
  setStaffCookies,
  setupInitialRootAdmin,
} from '@/server/auth/staffAuth';
import { consumeRateLimit, getRequestIp } from '@/server/security/rateLimit';

export const dynamic = 'force-dynamic';

const SETUP_IP_LIMIT = { limit: 15, windowMs: 15 * 60 * 1000 };

const setupSchema = z.object({
  email: z.string().trim().email().max(120),
  displayName: z.string().trim().min(1).max(80).optional(),
  password: z.string().min(8).max(128),
});

export async function GET() {
  await ensureServerInit();
  const setupRequired = await isStaffSetupRequired();
  return NextResponse.json(
    {
      setupRequired,
      iamMode: 'tm-auth' as const,
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}

export async function POST(request: NextRequest) {
  await ensureServerInit();

  if (!passesStaffCsrfCheck(request)) {
    return jsonError('Forbidden: invalid request origin.', 403);
  }

  const ipKey = `staff-setup:ip:${getRequestIp(request)}`;
  const ipLimit = consumeRateLimit(ipKey, SETUP_IP_LIMIT);
  if (!ipLimit.allowed) {
    return jsonError(
      'Too many setup attempts from this network. Please try again later.',
      429
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'Please enter a valid admin email and a password of at least 8 characters.',
      400
    );
  }

  try {
    const result = await setupInitialRootAdmin(parsed.data);
    const sessionId = await createStaffSessionRecord({
      accessToken: result.accessToken,
      userId: result.user.id,
      maxAgeSeconds: result.expiresIn,
    });

    const response = NextResponse.json(
      {
        user: result.user,
        iamMode: 'tm-auth' as const,
      },
      { status: 201, headers: { 'Cache-Control': 'private, no-store' } }
    );
    setStaffCookies(
      response,
      {
        sessionId,
        maxAgeSeconds: result.expiresIn,
      },
      request
    );
    return response;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to initialize root admin account';
    const isLocked = message.toLowerCase().includes('already') || message.toLowerCase().includes('disabled');
    return jsonError(message, isLocked ? 403 : 400);
  }
}
