import { NextRequest, NextResponse } from 'next/server';
import { passesStaffCsrfCheck, jsonError } from '@/server/auth/guards';
import {
  clearStaffCookies,
  logoutStaffSession,
} from '@/server/auth/staffAuth';

export async function POST(request: NextRequest) {
  if (!passesStaffCsrfCheck(request)) {
    return jsonError('Forbidden: invalid request origin.', 403);
  }
  await logoutStaffSession(request);
  const response = NextResponse.json(
    { ok: true },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
  clearStaffCookies(response, request);
  return response;
}
