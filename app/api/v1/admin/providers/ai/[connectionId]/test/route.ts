import { NextRequest, NextResponse } from 'next/server';
import { withStaffCapability } from '@/server/auth/guards';
import { testAIConnection } from '@/server/providers/aiManager';

type RouteContext = { params: Promise<{ connectionId: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  return withStaffCapability(
    request,
    context,
    'tm-lingo.providers.manage',
    async () => {
      const { connectionId } = await context.params;
      try {
        const result = await testAIConnection(connectionId);
        return NextResponse.json(result);
      } catch (err) {
        return NextResponse.json(
          {
            ok: false,
            message:
              err instanceof Error
                ? err.message
                : 'AI connection test failed unexpectedly.',
            discoveredModels: [],
            latencyMs: 0,
            testedAt: new Date().toISOString(),
          },
          { status: 200 }
        );
      }
    }
  );
}
