import { describe, expect, it, vi } from 'vitest';
import { classifyLinkClick, isTrackingDisabled, send, shouldSendPageview } from './client';
import type { TrackPayload } from './types';

const SITE = 'https://zoxbt.is-a.dev';
const payload: TrackPayload = { type: 'engagement', pageviewId: '3f2b8c1e-1111-4222-8333-444455556666', durationMs: 1200, scrollPct: 80 };

describe('classifyLinkClick', () => {
  it('CV en lien absolu ou relatif', () => {
    expect(classifyLinkClick(`${SITE}/cv/Tchoutzine_Balbino_CV_Research_FR.pdf`, SITE)).toEqual({
      name: 'cv_download',
      target: 'Tchoutzine_Balbino_CV_Research_FR.pdf',
    });
    expect(classifyLinkClick('/cv/Tchoutzine_Balbino_CV_Research_EN.pdf', SITE)).toEqual({
      name: 'cv_download',
      target: 'Tchoutzine_Balbino_CV_Research_EN.pdf',
    });
  });

  it('lien sortant', () => {
    expect(classifyLinkClick('https://github.com/zoom-BT', SITE)).toEqual({ name: 'outbound', target: 'https://github.com/zoom-BT' });
  });

  it('lien interne ou mailto → null', () => {
    expect(classifyLinkClick(`${SITE}/fr/blog`, SITE)).toBeNull();
    expect(classifyLinkClick('mailto:a@b.c', SITE)).toBeNull();
  });
});

describe('shouldSendPageview', () => {
  it('une seule page vue par changement de chemin', () => {
    expect(shouldSendPageview(null, '/fr')).toBe(true);
    expect(shouldSendPageview('/fr', '/fr')).toBe(false);
    expect(shouldSendPageview('/fr', '/fr/blog')).toBe(true);
  });
});

describe('send', () => {
  it('utilise sendBeacon quand il existe', () => {
    const sendBeacon = vi.fn(() => true);
    const fetchSpy = vi.fn();
    send(payload, { sendBeacon }, fetchSpy as unknown as typeof fetch);
    expect(sendBeacon).toHaveBeenCalledWith('/api/track', expect.any(Blob));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('repli sur fetch keepalive sans sendBeacon', () => {
    const fetchSpy = vi.fn(async () => new Response(null, { status: 204 }));
    send(payload, undefined, fetchSpy as unknown as typeof fetch);
    expect(fetchSpy).toHaveBeenCalledWith('/api/track', {
      method: 'POST',
      body: JSON.stringify(payload),
      keepalive: true,
      headers: { 'content-type': 'text/plain' },
    });
  });

  it('sendBeacon qui lève → repli sur fetch, sans erreur', () => {
    const fetchSpy = vi.fn(async () => new Response(null, { status: 204 }));
    const sendBeacon = vi.fn(() => {
      throw new Error('bloqué');
    });
    expect(() => send(payload, { sendBeacon }, fetchSpy as unknown as typeof fetch)).not.toThrow();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe('isTrackingDisabled', () => {
  it('admin désactivé, site public actif', () => {
    expect(isTrackingDisabled('/admin')).toBe(true);
    expect(isTrackingDisabled('/fr/blog')).toBe(false);
  });
});
