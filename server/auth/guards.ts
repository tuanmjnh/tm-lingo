import { NextRequest, NextResponse } from 'next/server';
import type {
  AuthUserProfile,
  DeleteMode,
} from '../../packages/contracts/types';
import { isRootStaff } from '../../packages/contracts/permissions';
import { connectMongo } from '../db/mongo';
import { getParentUserFromRequest } from './firebaseAuth';
import {
  hasStaffCapability,
  resolveStaffSessionFromRequest,
  setStaffCookies,
  syncEnvStaffAccountsToMongo,
} from './staffAuth';

export const GUEST_PARENT_ID = 'parent-demo-01';

let initPromise: Promise<void> | null = null;

export function ensureServerInit(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await connectMongo();
      await syncEnvStaffAccountsToMongo();
    })().catch((err) => {
      console.error('[Server Init Error]', err);
      initPromise = null;
    });
  }
  return initPromise;
}

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function enforceHardDeleteRootGuard(
  staff: AuthUserProfile,
  mode: DeleteMode
): NextResponse | null {
  if (mode === 'hard' && !isRootStaff(staff)) {
    return jsonError(
      'Forbidden: Permanent deletion (Hard Delete) requires the root role.',
      403
    );
  }
  return null;
}

export function resolveParentId(user: AuthUserProfile | null): string {
  return user?.id ?? GUEST_PARENT_ID;
}

export async function withParentAuth<TContext = unknown>(
  request: NextRequest,
  context: TContext,
  options: { allowGuest?: boolean },
  handler: (args: {
    request: NextRequest;
    context: TContext;
    parent: AuthUserProfile | null;
    parentAccountId: string;
  }) => Promise<NextResponse>
): Promise<NextResponse> {
  await ensureServerInit();
  const parent = await getParentUserFromRequest(request);

  if (!parent && !options.allowGuest) {
    return jsonError('Parent authentication required. Please sign in with Firebase.', 401);
  }

  const response = await handler({
    request,
    context,
    parent,
    parentAccountId: resolveParentId(parent),
  });
  if (!response.headers.has('Cache-Control')) {
    response.headers.set('Cache-Control', 'private, no-store');
  }
  return response;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function passesStaffCsrfCheck(request: NextRequest): boolean {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) return true;
  if (request.headers.get('authorization')?.toLowerCase().startsWith('bearer ')) {
    return true;
  }
  if (request.headers.get('x-requested-with')) {
    return true;
  }
  const host =
    request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    request.headers.get('host');
  if (!host) return false;

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }

  return false;
}

export async function withStaffCapability<TContext = unknown>(
  request: NextRequest,
  context: TContext,
  requiredCapability: string | undefined,
  handler: (args: {
    request: NextRequest;
    context: TContext;
    staff: AuthUserProfile;
    accessToken: string;
  }) => Promise<NextResponse>
): Promise<NextResponse> {
  await ensureServerInit();

  if (!passesStaffCsrfCheck(request)) {
    return jsonError('Forbidden: invalid request origin.', 403);
  }

  const session = await resolveStaffSessionFromRequest(request);
  if (!session) {
    return jsonError('Staff authentication required. Please sign in to the Admin Portal.', 401);
  }

  if (requiredCapability && !hasStaffCapability(session.user, requiredCapability)) {
    return jsonError(
      `Forbidden: missing required capability "${requiredCapability}".`,
      403
    );
  }

  const response = await handler({
    request,
    context,
    staff: session.user,
    accessToken: session.accessToken,
  });

  // If a token refresh rotated credentials, only update HttpOnly cookies.
  // The token itself never reaches client JavaScript.
  if (session.refreshedTokens) {
    setStaffCookies(
      response,
      {
        sessionId: session.refreshedTokens.sessionId,
        accessToken: session.refreshedTokens.accessToken,
        refreshToken: session.refreshedTokens.refreshToken,
        maxAgeSeconds: session.refreshedTokens.expiresIn,
      },
      request
    );
  }

  if (!response.headers.has('Cache-Control')) {
    response.headers.set('Cache-Control', 'private, no-store');
  }

  return response;
}
