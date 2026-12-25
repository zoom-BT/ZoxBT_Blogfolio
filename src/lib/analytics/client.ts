import type { ClickName, EntryContext, TrackPayload } from './types';

export const NO_TRACK_KEY = 'blogfolio-no-track';
const ENDPOINT = '/api/track';

/** A click on a link worth counting: a CV download or a link to another site. */
export function classifyLinkClick(href: string, siteOrigin: string): { name: 'cv_download' | 'outbound'; target: string } | null {
  let url: URL;
  try {
    url = new URL(href, siteOrigin);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

  const site = new URL(siteOrigin);
  if (url.host === site.host) {
    const match = url.pathname.match(/^\/cv\/([^/]+\.pdf)$/i);
    return match ? { name: 'cv_download', target: decodeURIComponent(match[1]) } : null;
  }
  return { name: 'outbound', target: url.href };
}

export function shouldSendPageview(prevPath: string | null, nextPath: string): boolean {
  return prevPath !== nextPath;
}

function defaultNavigator(): Pick<Navigator, 'sendBeacon'> | undefined {
  return typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function' ? navigator : undefined;
}

function defaultFetch(): typeof fetch | undefined {
  return typeof fetch === 'function' ? fetch : undefined;
}

/** Fire-and-forget delivery. Uses sendBeacon (survives page close), falls back to fetch keepalive. Never throws. */
export function send(
  payload: TrackPayload,
  nav: Pick<Navigator, 'sendBeacon'> | undefined = defaultNavigator(),
  fetchImpl: typeof fetch | undefined = defaultFetch(),
): void {
  const body = JSON.stringify(payload);
  try {
    if (nav && typeof nav.sendBeacon === 'function') {
      if (nav.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' }))) return;
    }
  } catch {
    // Fall through to fetch.
  }
  try {
    fetchImpl?.(ENDPOINT, { method: 'POST', body, keepalive: true, headers: { 'content-type': 'text/plain' } })?.catch?.(() => {});
  } catch {
    // Tracking never shows an error.
  }
}

let entryCache: Omit<EntryContext, 'path' | 'locale'> | null = null;

/** Context of the visit. Referrer and campaign parameters are frozen at document load, so in-app navigations keep them. */
export function getEntryContext(path: string): EntryContext {
  if (!entryCache) {
    const params = new URLSearchParams(window.location.search);
    entryCache = {
      referrer: document.referrer || null,
      utmSource: params.get('utm_source'),
      utmMedium: params.get('utm_medium'),
      utmCampaign: params.get('utm_campaign'),
      ref: params.get('ref'),
      screenW: typeof screen !== 'undefined' ? screen.width : null,
      lang: typeof navigator !== 'undefined' ? navigator.language : null,
    };
  }
  const locale = path === '/fr' || path.startsWith('/fr/') ? 'fr' : path === '/en' || path.startsWith('/en/') ? 'en' : null;
  return { ...entryCache, path, locale };
}

let current: { pageviewId: string; ctx: EntryContext } | null = null;

export function setCurrentPageview(pageviewId: string, ctx: EntryContext): void {
  current = { pageviewId, ctx };
}

export function trackClick(name: ClickName, target: string | null = null): void {
  if (!current) return;
  if (typeof window !== 'undefined' && isTrackingDisabled(window.location.pathname)) return;
  send({ type: 'click', pageviewId: current.pageviewId, name, target, ...current.ctx });
}

export function isTrackingDisabled(pathname: string): boolean {
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return true;
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(NO_TRACK_KEY) === '1';
  } catch {
    return false;
  }
}

export function newPageviewId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}
