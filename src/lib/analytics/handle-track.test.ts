import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleTrack, type TrackContext, type TrackDeps } from './handle-track';
import type { EventRow } from './types';

const IP = '41.202.207.1';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const PAGEVIEW_ID = '3f2b8c1e-1111-4222-8333-444455556666';

const ctx: TrackContext = {
  ip: IP,
  userAgent: IPHONE,
  now: new Date('2026-12-25T10:00:00Z'),
  siteHosts: ['zoxbt.is-a.dev', 'localhost'],
  geo: { country: 'CM', region: 'LT', city: 'Douala', lat: 4.05, lon: 9.7 },
};

const pageview = (referrer: string | null) => ({
  type: 'pageview',
  pageviewId: PAGEVIEW_ID,
  path: '/fr/blog/x',
  locale: 'fr',
  referrer,
  utmSource: null,
  utmMedium: null,
  utmCampaign: null,
  ref: null,
  screenW: 390,
  lang: 'fr-FR',
});

function fakeDeps() {
  return {
    isAdminRequest: vi.fn(async () => false),
    getDailySalt: vi.fn(async () => 'sel'),
    countRecentEvents: vi.fn(async () => 0),
    lastSourceToday: vi.fn(async (): Promise<string | null> => null),
    lookupNetwork: vi.fn(async (): Promise<string | null> => null),
    insertEvent: vi.fn(async (_row: EventRow) => {}),
    updateEngagement: vi.fn(async () => {}),
  } satisfies TrackDeps;
}

let deps: ReturnType<typeof fakeDeps>;
beforeEach(() => {
  deps = fakeDeps();
});

describe('handleTrack', () => {
  it('enregistre une page vue venue de LinkedIn, sans IP', async () => {
    await handleTrack(pageview('https://www.linkedin.com/feed/'), ctx, deps);
    expect(deps.insertEvent).toHaveBeenCalledTimes(1);
    const row = deps.insertEvent.mock.calls[0][0];
    expect(row).toMatchObject({ type: 'pageview', source: 'LinkedIn', device: 'mobile', city: 'Douala' });
    expect(row.visitor_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain(IP);
  });

  it('ignore Googlebot', async () => {
    await handleTrack(pageview(null), { ...ctx, userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }, deps);
    expect(deps.insertEvent).not.toHaveBeenCalled();
  });

  it('ignore l’admin connecté', async () => {
    deps.isAdminRequest.mockResolvedValue(true);
    await handleTrack(pageview(null), ctx, deps);
    expect(deps.insertEvent).not.toHaveBeenCalled();
  });

  it('ignore au-delà de 60 événements par minute', async () => {
    deps.countRecentEvents.mockResolvedValue(60);
    await handleTrack(pageview(null), ctx, deps);
    expect(deps.insertEvent).not.toHaveBeenCalled();
  });

  it('engagement : met à jour la page vue du même visiteur', async () => {
    await handleTrack(pageview(null), ctx, deps);
    const hash = deps.insertEvent.mock.calls[0][0].visitor_hash;
    await handleTrack({ type: 'engagement', pageviewId: PAGEVIEW_ID, durationMs: 1200, scrollPct: 80 }, ctx, deps);
    expect(deps.updateEngagement).toHaveBeenCalledWith(PAGEVIEW_ID, hash, 1200, 80);
    expect(deps.insertEvent).toHaveBeenCalledTimes(1);
  });

  it('référent interne : reprend la provenance du jour, sinon Direct', async () => {
    deps.lastSourceToday.mockResolvedValueOnce('LinkedIn');
    await handleTrack(pageview('https://zoxbt.is-a.dev/fr'), ctx, deps);
    await handleTrack(pageview('https://zoxbt.is-a.dev/fr'), ctx, deps);
    expect(deps.insertEvent.mock.calls.map((call) => call[0].source)).toEqual(['LinkedIn', 'Direct']);
  });

  it('une insertion qui échoue ne lève pas d’erreur', async () => {
    deps.insertEvent.mockRejectedValue(new Error('supabase en pause'));
    await expect(handleTrack(pageview(null), ctx, deps)).resolves.toBeUndefined();
  });

  it('corps invalide : aucune dépendance appelée', async () => {
    await handleTrack({ type: 'nope' }, ctx, deps);
    for (const fn of Object.values(deps)) expect(fn).not.toHaveBeenCalled();
  });
});
