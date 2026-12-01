import { NextResponse } from 'next/server';
import { getLearningMediaAsset } from '@/server/modules/storage';
import { readStoredObject } from '@/server/providers/storageManager';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ assetId: string }> };

/**
 * Serves a media asset through the app so private buckets (e.g. Backblaze B2
 * without a public URL) still produce working image/audio links.
 */
export async function GET(_request: Request, context: RouteContext) {
  const { assetId } = await context.params;
  const asset = await getLearningMediaAsset(assetId);
  if (!asset || asset.archivedAt) {
    return new NextResponse('Not found', { status: 404 });
  }

  const object = await readStoredObject({
    storageConnectionId: asset.storageConnectionId,
    storageBucket: asset.storageBucket,
    storagePath: asset.storagePath,
    storageProvider: asset.storageProvider,
  }).catch(() => null);

  if (!object) {
    // Older assets already have a direct URL; send the browser there if http(s).
    if (asset.publicUrl && /^https?:\/\//i.test(asset.publicUrl)) {
      return NextResponse.redirect(asset.publicUrl);
    }
    return new NextResponse('Not found', { status: 404 });
  }

  return new NextResponse(new Uint8Array(object.body), {
    headers: {
      'Content-Type': object.contentType || asset.mimeType,
      'Content-Length': String(object.body.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
