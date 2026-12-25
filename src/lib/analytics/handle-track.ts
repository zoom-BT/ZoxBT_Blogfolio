import { isBot, parseUserAgent } from './device';
import { dayKey, visitorHash } from './hash';
import { classifySource, INTERNAL_SOURCE } from './source';
import type { EventRow } from './types';
import { parseTrackPayload } from './validate';

export interface TrackContext {
  ip: string;
  userAgent: string | null;
  now: Date;
  siteHosts: string[];
  geo: { country: string | null; region: string | null; city: string | null; lat: number | null; lon: number | null };
}

export interface TrackDeps {
  isAdminRequest(): Promise<boolean>;
  getDailySalt(day: string): Promise<string>;
  countRecentEvents(visitorHash: string, since: Date): Promise<number>;
  lastSourceToday(visitorHash: string): Promise<string | null>;
  lookupNetwork(ip: string): Promise<string | null>;
  insertEvent(row: EventRow): Promise<void>;
  updateEngagement(pageviewId: string, visitorHash: string, durationMs: number, scrollPct: number): Promise<void>;
}

export const RATE_LIMIT_PER_MINUTE = 60;

/** Validates, enriches and stores one tracking event. Never throws: tracking must not affect the site. */
export async function handleTrack(body: unknown, ctx: TrackContext, deps: TrackDeps): Promise<void> {
  try {
    const payload = parseTrackPayload(body);
    if (!payload) return;
    if (isBot(ctx.userAgent)) return;
    const ua = ctx.userAgent ?? '';
    if (await deps.isAdminRequest()) return;

    const salt = await deps.getDailySalt(dayKey(ctx.now));
    const hash = await visitorHash(salt, ctx.ip, ua);

    if (payload.type === 'engagement') {
      await deps.updateEngagement(payload.pageviewId, hash, payload.durationMs, payload.scrollPct);
      return;
    }

    const recent = await deps.countRecentEvents(hash, new Date(ctx.now.getTime() - 60_000));
    if (recent >= RATE_LIMIT_PER_MINUTE) return;

    const classified = classifySource({
      referrer: payload.referrer,
      utmSource: payload.utmSource,
      ref: payload.ref,
      siteHosts: ctx.siteHosts,
    });
    const source =
      classified.source === INTERNAL_SOURCE ? (await deps.lastSourceToday(hash)) ?? 'Direct' : classified.source;

    const { device, os, browser } = parseUserAgent(ua);
    const network = await deps.lookupNetwork(ctx.ip);

    await deps.insertEvent({
      type: payload.type,
      name: payload.type === 'click' ? payload.name : null,
      target: payload.type === 'click' ? payload.target : null,
      pageview_id: payload.pageviewId,
      path: payload.path,
      locale: payload.locale,
      visitor_hash: hash,
      referrer_host: classified.referrerHost,
      source,
      utm_source: payload.utmSource,
      utm_medium: payload.utmMedium,
      utm_campaign: payload.utmCampaign,
      country: ctx.geo.country,
      region: ctx.geo.region,
      city: ctx.geo.city,
      lat: ctx.geo.lat,
      lon: ctx.geo.lon,
      network,
      device,
      os,
      browser,
      screen_w: payload.screenW,
      lang: payload.lang,
    });
  } catch {
    // Swallowed on purpose: a paused or unreachable database must never break the public site.
  }
}
