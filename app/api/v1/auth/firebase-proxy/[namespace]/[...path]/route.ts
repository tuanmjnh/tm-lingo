import { NextRequest, NextResponse } from 'next/server';
import { proxyFirebaseAuthHelper } from '@/server/auth/firebaseProxy';

export const dynamic = 'force-dynamic';

type RouteContext = {
  params: Promise<{ namespace: string; path: string[] }>;
};

async function handle(request: NextRequest, context: RouteContext) {
  const { namespace, path } = await context.params;
  if (namespace !== 'auth' && namespace !== 'firebase') {
    return NextResponse.json(
      { error: 'Invalid Firebase proxy namespace.' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
  return proxyFirebaseAuthHelper(request, namespace, path ?? []);
}

export async function GET(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function HEAD(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}

export async function OPTIONS(request: NextRequest, context: RouteContext) {
  return handle(request, context);
}
