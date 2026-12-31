/**
 * Formats an ISO timestamp as a short relative time (e.g. "2 minutes ago",
 * localized to the active locale) for provider health labels.
 */
export function formatRelativeTime(iso: string, locale: string): string {
  const differenceSeconds = Math.round(
    (Date.now() - new Date(iso).getTime()) / 1000
  );
  if (!Number.isFinite(differenceSeconds)) return iso;
  const formatter = new Intl.RelativeTimeFormat(
    locale.startsWith('vi') ? 'vi' : 'en',
    { numeric: 'auto' }
  );
  if (differenceSeconds < 60) {
    return formatter.format(-Math.max(differenceSeconds, 0), 'second');
  }
  if (differenceSeconds < 3600) {
    return formatter.format(-Math.round(differenceSeconds / 60), 'minute');
  }
  if (differenceSeconds < 86400) {
    return formatter.format(-Math.round(differenceSeconds / 3600), 'hour');
  }
  return formatter.format(-Math.round(differenceSeconds / 86400), 'day');
}
