import { NextRequest, NextResponse } from 'next/server';
import {
  jsonError,
  withStaffCapability,
} from '@/server/auth/guards';
import { recordStaffAudit } from '@/server/auth/hubClient';
import { notificationService } from '@/server/modules/notifications';

type RouteContext = { params: Promise<{ subscriptionId: string }> };

export async function DELETE(request: NextRequest, context: RouteContext) {
  return withStaffCapability(
    request,
    context,
    'tm-lingo.notifications.manage',
    async ({ staff }) => {
      const { subscriptionId } = await context.params;
      const subscriptions = await notificationService.listSubscriptions();
      const target = subscriptions.find((sub) => sub.id === subscriptionId);
      const removed = await notificationService.unsubscribe(subscriptionId);
      if (!removed) {
        return jsonError('Subscription not found', 404);
      }
      await recordStaffAudit({
        action: 'notification.subscription.delete',
        modelName: 'push_subscriptions',
        docId: subscriptionId,
        actorName: staff.displayName || staff.email || 'Admin',
        actorEmail: staff.email || undefined,
        summary: target
          ? `Revoked push subscription "${target.deviceLabel}" (${target.locale})`
          : `Revoked push subscription ${subscriptionId}`,
      });
      return NextResponse.json({ removed: true });
    }
  );
}
