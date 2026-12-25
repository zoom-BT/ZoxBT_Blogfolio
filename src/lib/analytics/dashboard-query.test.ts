import { describe, expect, it } from 'vitest';
import { adminHref, filtersToJson, parseDashboardQuery, withFilter } from './dashboard-query';

const now = new Date('2026-12-25T10:00:00Z');

describe('parseDashboardQuery', () => {
  it('par défaut : 7 jours, sans filtre', () => {
    expect(parseDashboardQuery({}, now)).toEqual({
      period: '7j',
      from: new Date('2026-12-18T10:00:00Z'),
      filters: {},
    });
  });

  it('aujourd’hui commence à minuit, heure de Douala', () => {
    expect(parseDashboardQuery({ periode: 'aujourdhui' }, now).from).toEqual(new Date('2026-12-24T23:00:00Z'));
  });

  it('30 jours, tout, période inconnue', () => {
    expect(parseDashboardQuery({ periode: '30j' }, now).from).toEqual(new Date('2026-11-25T10:00:00Z'));
    expect(parseDashboardQuery({ periode: 'tout' }, now).from).toBeNull();
    expect(parseDashboardQuery({ periode: 'nimporte' }, now).period).toBe('7j');
  });

  it('garde les filtres connus seulement', () => {
    expect(parseDashboardQuery({ source: 'LinkedIn', pays: 'CM', inconnu: 'x' }, now).filters).toEqual({
      source: 'LinkedIn',
      pays: 'CM',
    });
  });

  it('valeur multiple → première ; valeur longue → 200 caractères', () => {
    expect(parseDashboardQuery({ source: ['a', 'b'] }, now).filters.source).toBe('a');
    expect(parseDashboardQuery({ ville: 'v'.repeat(500) }, now).filters.ville?.length).toBe(200);
  });
});

describe('adminHref et withFilter', () => {
  const q30 = parseDashboardQuery({ periode: '30j' }, now);

  it('ajoute puis retire un filtre', () => {
    const once = withFilter(q30, 'source', 'LinkedIn');
    expect(adminHref(once)).toBe('/admin?periode=30j&source=LinkedIn');
    expect(adminHref(withFilter(once, 'source', 'LinkedIn'))).toBe('/admin?periode=30j');
  });

  it('requête par défaut → /admin', () => {
    expect(adminHref({ period: '7j', filters: {} })).toBe('/admin');
  });

  it('garde la base donnée', () => {
    expect(adminHref(withFilter(q30, 'page', '/fr/blog/x'), '/admin/article')).toBe(
      '/admin/article?periode=30j&page=%2Ffr%2Fblog%2Fx',
    );
  });
});

describe('filtersToJson', () => {
  it('traduit les clés en noms de colonnes', () => {
    expect(filtersToJson({ pays: 'CM', page: '/fr/blog/x' })).toEqual({ country: 'CM', path: '/fr/blog/x' });
  });
});
