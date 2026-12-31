import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { jsonError, withStaffCapability } from '@/server/auth/guards';
import {
  deleteStaffUser,
  recordStaffAudit,
  updateStaffUser,
} from '@/server/auth/staffAuth';

const updateStaffSchema = z
  .object({
    role: z.enum(['teacher', 'admin']).optional(),
    displayName: z.string().trim().min(1).max(80).optional(),
    isActive: z.boolean().optional(),
    password: z.string().min(8).max(128).optional(),
  })
  .refine(
    (data) =>
      data.role !== undefined ||
      data.displayName !== undefined ||
      data.isActive !== undefined ||
      data.password !== undefined,
    { message: 'At least one field must be provided for update' }
  );

type RouteContext = { params: Promise<{ userId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  return withStaffCapability(
    request,
    context,
    'users.update',
    async ({ staff, accessToken }) => {
      const { userId } = await context.params;
      const body = await request.json().catch(() => ({}));
      const parsed = updateStaffSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(
          'Invalid staff update payload (password must be at least 8 characters if provided).',
          400
        );
      }
      if (userId === staff.id && parsed.data.role && parsed.data.role !== 'admin') {
        await recordStaffAudit({
          action: 'staff.role.update_blocked',
          modelName: 'staff_accounts',
          docId: userId,
          actorName: staff.displayName || staff.email || 'Admin',
          actorEmail: staff.email || undefined,
          summary: `Blocked attempt to remove the admin role from own account ${staff.email || staff.id}`,
        });
        return jsonError(
          'Cannot remove admin role from your own active account.',
          400
        );
      }
      try {
        const updated = await updateStaffUser({
          accessToken,
          targetUserId: userId,
          ...parsed.data,
          actor: staff,
        });
        if (!updated) {
          return jsonError('Staff user not found', 404);
        }
        return NextResponse.json({ user: updated });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to update staff account';
        const status = message.toLowerCase().includes('forbidden') ? 403 : 400;
        return jsonError(message, status);
      }
    }
  );
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return withStaffCapability(
    request,
    context,
    'users.update',
    async ({ staff }) => {
      const { userId } = await context.params;
      try {
        const deleted = await deleteStaffUser({
          targetUserId: userId,
          actor: staff,
        });
        if (!deleted) {
          return jsonError('Staff user not found', 404);
        }
        return NextResponse.json({ ok: true });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to delete staff account';
        const status = message.toLowerCase().includes('forbidden') ? 403 : 400;
        return jsonError(message, status);
      }
    }
  );
}
