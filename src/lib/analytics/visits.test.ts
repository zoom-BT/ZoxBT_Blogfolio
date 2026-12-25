import { describe, expect, it } from 'vitest';
import { groupVisits, type VisitEvent } from './visits';

const ev = (at: string, hash = 'h1', extra: Partial<VisitEvent> = {}): VisitEvent => ({
  created_at: `2026-12-25T${at}:00.000Z`,
  visitor_hash: hash,
  type: 'pageview',
  name: null,
  target: null,
  path: '/fr',
  city: 'Douala',
  country: 'CM',
  source: 'LinkedIn',
  ...extra,
});

describe('groupVisits', () => {
  it('trois événements rapprochés → une visite, étapes dans l’ordre', () => {
    const visits = groupVisits([ev('10:12', 'h1', { path: '/fr/c' }), ev('10:00', 'h1', { path: '/fr/a' }), ev('10:05', 'h1', { path: '/fr/b' })]);
    expect(visits).toHaveLength(1);
    expect(visits[0].steps.map((s) => s.path)).toEqual(['/fr/a', '/fr/b', '/fr/c']);
    expect(visits[0].start).toBe('2026-12-25T10:00:00.000Z');
    expect(visits[0].end).toBe('2026-12-25T10:12:00.000Z');
  });

  it('40 minutes d’écart → deux visites', () => {
    expect(groupVisits([ev('10:00'), ev('10:40')])).toHaveLength(2);
  });

  it('deux empreintes → deux visites, la plus récente d’abord', () => {
    const visits = groupVisits([ev('09:00', 'h1'), ev('11:00', 'h2')]);
    expect(visits.map((v) => v.visitorHash)).toEqual(['h2', 'h1']);
  });

  it('provenance et lieu du premier événement ; un clic est une étape click', () => {
    const visits = groupVisits([
      ev('10:00', 'h1', { source: 'WhatsApp', city: 'Yaoundé' }),
      ev('10:01', 'h1', { type: 'click', name: 'cv_download', source: 'Interne', city: 'Douala' }),
    ]);
    expect(visits[0]).toMatchObject({ source: 'WhatsApp', city: 'Yaoundé', country: 'CM' });
    expect(visits[0].steps[1]).toMatchObject({ kind: 'click', name: 'cv_download' });
  });
});
