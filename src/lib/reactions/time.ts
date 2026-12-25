import type { Locale } from './types';

const TIME_ZONE = 'Africa/Douala';
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
];
const MONTH_MS = 30 * 86_400_000;

/** "il y a 3 heures" / "3 hours ago", or a short date beyond 30 days. */
export function formatRelative(iso: string, now: Date, locale: Locale): string {
  const elapsed = now.getTime() - Date.parse(iso);
  if (elapsed < 60_000) return locale === 'fr' ? "à l'instant" : 'just now';
  if (elapsed > MONTH_MS) {
    return new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: TIME_ZONE,
    }).format(new Date(iso));
  }
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'always' });
  for (const [unit, ms] of UNITS) {
    if (elapsed >= ms) return format.format(-Math.floor(elapsed / ms), unit);
  }
  return format.format(-1, 'minute');
}
