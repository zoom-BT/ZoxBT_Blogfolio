import { describe, expect, it } from 'vitest';
import { parseTrackPayload } from './validate';

const base = {
  type: 'pageview',
  pageviewId: '3f2b8c1e-1111-4222-8333-444455556666',
  path: '/fr/blog/x',
  locale: 'fr',
  referrer: null,
  utmSource: null,
  utmMedium: null,
  utmCampaign: null,
  ref: null,
  screenW: null,
  lang: null,
};

const click = { ...base, type: 'click', name: 'cv_download', target: 'Tchoutzine_Balbino_CV_Research_FR.pdf' };
const engagement = { type: 'engagement', pageviewId: base.pageviewId, durationMs: 1200, scrollPct: 80 };

describe('parseTrackPayload', () => {
  it('page vue valide → identique', () => {
    expect(parseTrackPayload(base)).toEqual(base);
  });

  it('chemin sans / initial → null', () => {
    expect(parseTrackPayload({ ...base, path: 'fr/blog' })).toBeNull();
  });

  it('chemin de 10 000 caractères → tronqué à 300', () => {
    const r = parseTrackPayload({ ...base, path: '/' + 'a'.repeat(9999) });
    expect(r && 'path' in r ? r.path.length : 0).toBe(300);
  });

  it('chaînes longues tronquées', () => {
    const r = parseTrackPayload({ ...base, referrer: 'r'.repeat(2000), utmSource: 'u'.repeat(300), lang: 'l'.repeat(100) });
    expect(r && r.type === 'pageview' ? [r.referrer?.length, r.utmSource?.length, r.lang?.length] : null).toEqual([500, 100, 35]);
  });

  it('locale inconnue → null', () => {
    const r = parseTrackPayload({ ...base, locale: 'de' });
    expect(r && r.type === 'pageview' ? r.locale : 'absent').toBeNull();
  });

  it('largeur d’écran négative → null, décimale → arrondie', () => {
    const neg = parseTrackPayload({ ...base, screenW: -3 });
    const dec = parseTrackPayload({ ...base, screenW: 1080.6 });
    expect(neg && neg.type === 'pageview' ? neg.screenW : 'absent').toBeNull();
    expect(dec && dec.type === 'pageview' ? dec.screenW : 'absent').toBe(1081);
  });

  it('clic au nom inconnu → null', () => {
    expect(parseTrackPayload({ ...click, name: 'hack' })).toBeNull();
  });

  it('clic valide, cible longue tronquée à 500', () => {
    const r = parseTrackPayload({ ...click, target: 't'.repeat(900) });
    expect(r && r.type === 'click' ? [r.name, r.target?.length] : null).toEqual(['cv_download', 500]);
  });

  it('identifiant de page vue invalide → null', () => {
    expect(parseTrackPayload({ ...base, pageviewId: 'x' })).toBeNull();
    expect(parseTrackPayload({ ...base, pageviewId: '<script>alert(1)</script>' })).toBeNull();
  });

  it('engagement ramené aux bornes', () => {
    const at = (durationMs: number, scrollPct: number) => {
      const r = parseTrackPayload({ ...engagement, durationMs, scrollPct });
      return r && r.type === 'engagement' ? [r.durationMs, r.scrollPct] : null;
    };
    expect(at(-5, 80)).toEqual([0, 80]);
    expect(at(1e12, 80)).toEqual([86400000, 80]);
    expect(at(1200, 140)).toEqual([1200, 100]);
    expect(at(1200, 33.4)).toEqual([1200, 33]);
  });

  it('type inconnu ou corps invalide → null', () => {
    expect(parseTrackPayload({ ...base, type: 'autre' })).toBeNull();
    expect(parseTrackPayload('hello')).toBeNull();
    expect(parseTrackPayload(null)).toBeNull();
    expect(parseTrackPayload([])).toBeNull();
  });
});
