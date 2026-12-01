import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ensureServerInit, jsonError } from '@/server/auth/guards';
import {
  createStaffSessionRecord,
  loginStaffWithCredentials,
  setStaffCookies,
} from '@/server/auth/hubClient';
import { isTmHubConfigured } from '@/server/config/env';
import {
  consumeRateLimit,
  getRequestIp,
  resetRateLimit,
} from '@/server/security/rateLimit';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[\w.-]{2,60}$/;

const IP_LIMIT = { limit: 30, windowMs: 10 * 60 * 1000 };
const IDENTIFIER_LIMIT = { limit: 10, windowMs: 15 * 60 * 1000 };

const loginSchema = z
  .object({
    identifier: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().max(120).optional(),
    username: z.string().trim().max(60).optional(),
    password: z.string().min(4).max(128),
  })
  .transform((data) => ({
    identifier: (data.identifier || data.email || data.username || '').trim(),
    password: data.password,
  }));

export async function POST(request: NextRequest) {
  await ensureServerInit();

  const ipKey = `staff-login:ip:${getRequestIp(request)}`;
  const ipLimit = consumeRateLimit(ipKey, IP_LIMIT);
  if (!ipLimit.allowed) {
    return jsonError(
      'Too many sign-in attempts from this network. Please try again later.',
      429
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = loginSchema.safeParse(body);
  const rawIdentifier =
    typeof body?.identifier === 'string'
      ? body.identifier
      : typeof body?.email === 'string'
        ? body.email
        : typeof body?.username === 'string'
          ? body.username
          : '';
  const identifierKey = `staff-login:id:${rawIdentifier.trim().toLowerCase() || 'unknown'}`;
  const identifierLimit = consumeRateLimit(identifierKey, IDENTIFIER_LIMIT);
  if (!identifierLimit.allowed) {
    return jsonError(
      'Too many sign-in attempts for this account. Please try again later.',
      429
    );
  }

  if (
    !parsed.success ||
    (!EMAIL_PATTERN.test(parsed.data.identifier) &&
      !USERNAME_PATTERN.test(parsed.data.identifier))
  ) {
    return jsonError(
      'Please enter a valid staff email or username and password.',
      400
    );
  }

  try {
    const result = await loginStaffWithCredentials(parsed.data);
    const sessionId = await createStaffSessionRecord({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      userId: result.user.id,
      maxAgeSeconds: result.expiresIn,
    });

    resetRateLimit(identifierKey);

    const response = NextResponse.json(
      {
        user: result.user,
        iamMode: isTmHubConfigured() ? 'tm-hub' : 'local-dev',
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    setStaffCookies(
      response,
      {
        sessionId,
        refreshToken: result.refreshToken,
        maxAgeSeconds: result.expiresIn,
      },
      request
    );
    return response;
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : 'Staff sign-in failed',
      401
    );
  }
}
