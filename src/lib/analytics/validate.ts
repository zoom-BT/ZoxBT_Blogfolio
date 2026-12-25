import { CLICK_NAMES, type ClickName, type EntryContext, type TrackPayload } from './types';

const PAGEVIEW_ID = /^[A-Za-z0-9-]{8,40}$/;
const MAX_DURATION_MS = 86_400_000;

type Obj = Record<string, unknown>;

function isObject(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  return value.slice(0, max);
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function clampInt(value: unknown, min: number, max: number): number {
  const n = num(value) ?? min;
  return Math.round(Math.min(max, Math.max(min, n)));
}

function screenWidth(value: unknown): number | null {
  const n = num(value);
  if (n === null || n < 0 || n > 10_000) return null;
  return Math.round(n);
}

function entryContext(body: Obj): EntryContext | null {
  if (typeof body.path !== 'string' || !body.path.startsWith('/')) return null;
  return {
    path: body.path.slice(0, 300),
    locale: body.locale === 'fr' || body.locale === 'en' ? body.locale : null,
    referrer: str(body.referrer, 500),
    utmSource: str(body.utmSource, 100),
    utmMedium: str(body.utmMedium, 100),
    utmCampaign: str(body.utmCampaign, 100),
    ref: str(body.ref, 100),
    screenW: screenWidth(body.screenW),
    lang: str(body.lang, 35),
  };
}

export function parseTrackPayload(body: unknown): TrackPayload | null {
  if (!isObject(body)) return null;
  if (typeof body.pageviewId !== 'string' || !PAGEVIEW_ID.test(body.pageviewId)) return null;
  const pageviewId = body.pageviewId;

  if (body.type === 'engagement') {
    return {
      type: 'engagement',
      pageviewId,
      durationMs: clampInt(body.durationMs, 0, MAX_DURATION_MS),
      scrollPct: clampInt(body.scrollPct, 0, 100),
    };
  }

  if (body.type !== 'pageview' && body.type !== 'click') return null;
  const ctx = entryContext(body);
  if (!ctx) return null;

  if (body.type === 'pageview') return { type: 'pageview', pageviewId, ...ctx };

  if (typeof body.name !== 'string' || !CLICK_NAMES.includes(body.name as ClickName)) return null;
  return { type: 'click', pageviewId, name: body.name as ClickName, target: str(body.target, 500), ...ctx };
}
