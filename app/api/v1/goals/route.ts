import { NextResponse } from 'next/server';
import { computeGoalCatalogWithAvailability } from '@/lib/experienceProfile';
import { ensureServerInit } from '@/server/auth/guards';
import { listPublishedPackageSummaries } from '@/server/data/cmsRepository';
import { listLanguages } from '@/server/data/languageRepository';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    await ensureServerInit();
    const url = new URL(request.url);
    const profileParam = url.searchParams.get('profile');
    const profileId =
      profileParam === 'middle_school' ? 'middle_school' : 'high_school';

    const [packages, allLanguages] = await Promise.all([
      listPublishedPackageSummaries(),
      listLanguages(),
    ]);
    const enabledLanguages = allLanguages.filter((l) => l.enabled);

    const goals = computeGoalCatalogWithAvailability(
      packages,
      enabledLanguages,
      profileId
    );

    return NextResponse.json(
      { goals },
      {
        headers: {
          'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to load learning goal catalog.',
      },
      { status: 500 }
    );
  }
}
