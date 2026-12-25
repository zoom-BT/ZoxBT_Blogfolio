import { describe, expect, it } from 'vitest';
import { formatRelative } from './time';

const NOW = new Date('2026-12-26T12:00:00.000Z');

function ago(ms: number): string {
  return new Date(NOW.getTime() - ms).toISOString();
}

/** Intl may use no-break spaces: compare on plain spaces. */
function plain(text: string): string {
  return text.replace(/[\u00a0\u202f]/g, ' ');
}

describe('formatRelative', () => {
  it('dit « à l’instant » sous une minute', () => {
    expect(formatRelative(ago(30_000), NOW, 'fr')).toBe("à l'instant");
    expect(formatRelative(ago(30_000), NOW, 'en')).toBe('just now');
  });

  it('compte les heures', () => {
    expect(plain(formatRelative(ago(3 * 3_600_000), NOW, 'fr'))).toBe('il y a 3 heures');
    expect(plain(formatRelative(ago(3 * 3_600_000), NOW, 'en'))).toBe('3 hours ago');
  });

  it('compte les jours', () => {
    expect(plain(formatRelative(ago(2 * 86_400_000), NOW, 'fr'))).toBe('il y a 2 jours');
    expect(plain(formatRelative(ago(2 * 86_400_000), NOW, 'en'))).toBe('2 days ago');
  });

  it('donne la date au-delà de 30 jours', () => {
    expect(plain(formatRelative('2026-07-14T10:00:00.000Z', NOW, 'fr'))).toBe('14 juil. 2026');
    expect(plain(formatRelative('2026-07-14T10:00:00.000Z', NOW, 'en'))).toBe('Jul 14, 2026');
  });
});
