/**
 * Single source of truth for admin module routes.
 * Each admin module lives at its own App Router path under `app/admin`,
 * so deep links, refresh and the browser back/forward buttons work.
 */
export const ADMIN_SECTION_PATHS = {
  overview: '/admin',
  cms: '/admin/cms',
  'story-sources': '/admin/story-sources',
  'age-groups': '/admin/age-groups',
  media: '/admin/media',
  notifications: '/admin/notifications',
  'ai-providers': '/admin/ai-providers',
  'storage-providers': '/admin/storage-providers',
  languages: '/admin/languages',
  users: '/admin/users',
} as const;

export type AdminSection = keyof typeof ADMIN_SECTION_PATHS;

export function getAdminPath(section: AdminSection): string {
  return ADMIN_SECTION_PATHS[section];
}

export function isAdminSection(value: string): value is AdminSection {
  return Object.prototype.hasOwnProperty.call(ADMIN_SECTION_PATHS, value);
}

/**
 * Resolves the active admin module from a pathname.
 * Returns 'overview' for `/admin`, null when the path is not an admin module.
 */
export function getAdminSectionFromPathname(
  pathname: string | null | undefined
): AdminSection | null {
  const segments = (pathname ?? '')
    .split('/')
    .filter(Boolean)
    .map((segment) => segment.toLowerCase());
  if (segments[0] !== 'admin') return null;
  const slug = segments[1];
  if (!slug) return 'overview';
  return isAdminSection(slug) ? slug : null;
}
