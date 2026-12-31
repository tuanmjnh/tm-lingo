import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { jsonError, withStaffCapability } from '@/server/auth/guards';
import { createStaffAccount, listStaffUsers } from '@/server/auth/staffAuth';

const createStaffSchema = z.object({
  email: z.string().trim().email().max(120),
  username: z.string().trim().min(2).max(60).optional(),
  displayName: z.string().trim().min(1).max(80).optional(),
  role: z.enum(['teacher', 'admin']),
  password: z.string().min(8).max(128),
});

export async function GET(request: NextRequest) {
  return withStaffCapability(
    request,
    {},
    'users.read',
    async ({ accessToken }) => {
      const result = await listStaffUsers(accessToken);
      return NextResponse.json(result);
    }
  );
}

export async function POST(request: NextRequest) {
  return withStaffCapability(
    request,
    {},
    'users.update',
    async ({ staff }) => {
      const body = await request.json().catch(() => ({}));
      const parsed = createStaffSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(
          'Please provide a valid email, role (teacher/admin), and password of at least 8 characters.',
          400
        );
      }

      try {
        const user = await createStaffAccount({
          ...parsed.data,
          actor: staff,
        });
        return NextResponse.json({ user }, { status: 201 });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to create staff account';
        const lower = message.toLowerCase();
        const status = lower.includes('forbidden')
          ? 403
          : lower.includes('already exists')
            ? 409
            : 400;
        return jsonError(message, status);
      }
    }
  );
}
