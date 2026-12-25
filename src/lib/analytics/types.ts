import type { Device } from './device';

export type ClickName = 'cv_download' | 'outbound' | 'share' | 'contact_submit' | 'lang_switch';
export const CLICK_NAMES: readonly ClickName[] = ['cv_download', 'outbound', 'share', 'contact_submit', 'lang_switch'];

/** What the browser knows about the visit, sent with every page view and click. */
export interface EntryContext {
  path: string;
  locale: 'fr' | 'en' | null;
  referrer: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  ref: string | null;
  screenW: number | null;
  lang: string | null;
}

export type TrackPayload =
  | ({ type: 'pageview'; pageviewId: string } & EntryContext)
  | ({ type: 'click'; pageviewId: string; name: ClickName; target: string | null } & EntryContext)
  | { type: 'engagement'; pageviewId: string; durationMs: number; scrollPct: number };

/** One row of public.events as inserted by the server (id, created_at and engagement columns excluded). */
export interface EventRow {
  type: 'pageview' | 'click';
  name: ClickName | null;
  target: string | null;
  pageview_id: string;
  path: string;
  locale: string | null;
  visitor_hash: string;
  referrer_host: string | null;
  source: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  lat: number | null;
  lon: number | null;
  network: string | null;
  device: Device;
  os: string | null;
  browser: string | null;
  screen_w: number | null;
  lang: string | null;
}
