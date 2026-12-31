import { NextRequest, NextResponse } from 'next/server';
import { withStaffCapability } from '@/server/auth/guards';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return withStaffCapability(
    request,
    {},
    undefined,
    async ({ staff }) => {
      return NextResponse.json(
        {
          user: staff,
          iamMode: 'tm-auth' as const,
        },
        {
          headers: {
            'Cache-Control': 'private, no-store, no-cache, must-revalidate',
          },
        }
      );
    }
  );
}
