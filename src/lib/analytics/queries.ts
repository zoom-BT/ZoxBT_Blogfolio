import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin-client';
import { filtersToJson, type DashboardQuery } from './dashboard-query';
import type { ArticleStats, DailyPoint, Dimension, Kpis, LiveEvent, MapBubble, RankRow, ReplayPoint } from './dashboard-types';
import type { VisitEvent } from './visits';

const ONLINE_WINDOW_MS = 5 * 60 * 1000;
const REPLAY_LIMIT = 5000;
const LIVE_FIRST = 20;
const LIVE_NEXT = 50;
const LIVE_COLUMNS = 'id, created_at, type, name, target, path, city, country, lat, lon, source';
const VISIT_COLUMNS = 'created_at, visitor_hash, type, name, target, path, city, country, source';

function db(): SupabaseClient {
  const client = createAdminClient();
  if (!client) throw new Error('Supabase non configuré');
  return client;
}

const num = (v: unknown): number => Number(v ?? 0);
const numOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

function rangeArgs(q: DashboardQuery) {
  return { p_from: q.from?.toISOString() ?? null, p_filters: filtersToJson(q.filters) };
}

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T[]> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw error;
  return (data ?? []) as T[];
}

export async function getKpis(q: DashboardQuery): Promise<Kpis> {
  const [row] = await rpc<Record<string, unknown>>('analytics_kpis', rangeArgs(q));
  return {
    visitors: num(row?.visitors),
    pageviews: num(row?.pageviews),
    avgDurationMs: numOrNull(row?.avg_duration_ms),
    cvDownloads: num(row?.cv_downloads),
  };
}

export async function getDaily(q: DashboardQuery): Promise<DailyPoint[]> {
  const rows = await rpc<Record<string, unknown>>('analytics_daily', rangeArgs(q));
  return rows.map((r) => ({ day: String(r.day), visitors: num(r.visitors), pageviews: num(r.pageviews) }));
}

export async function getBreakdown(q: DashboardQuery, dim: Dimension, limit = 10): Promise<RankRow[]> {
  const rows = await rpc<Record<string, unknown>>('analytics_breakdown', { ...rangeArgs(q), p_dimension: dim, p_limit: limit });
  return rows.map((r) => ({ value: String(r.value), visitors: num(r.visitors), pageviews: num(r.pageviews) }));
}

export async function getMapBubbles(q: DashboardQuery): Promise<MapBubble[]> {
  const rows = await rpc<Record<string, unknown>>('analytics_map', rangeArgs(q));
  return rows.map((r) => ({
    city: String(r.city),
    country: (r.country as string | null) ?? null,
    lat: num(r.lat),
    lon: num(r.lon),
    visitors: num(r.visitors),
  }));
}

export async function getRecentEvents(limit: number): Promise<VisitEvent[]> {
  const { data, error } = await db()
    .from('events')
    .select(VISIT_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as VisitEvent[];
}

export async function getOnlineCount(now: Date): Promise<number> {
  const { data, error } = await db()
    .from('events')
    .select('visitor_hash')
    .gte('created_at', new Date(now.getTime() - ONLINE_WINDOW_MS).toISOString())
    .limit(1000);
  if (error) throw error;
  return new Set((data ?? []).map((r) => r.visitor_hash as string)).size;
}

export async function getArticleStats(path: string, q: DashboardQuery): Promise<ArticleStats> {
  const [row] = await rpc<Record<string, unknown>>('analytics_article', { p_path: path, p_from: q.from?.toISOString() ?? null });
  return {
    readers: num(row?.readers),
    avgDurationMs: numOrNull(row?.avg_duration_ms),
    avgScrollPct: numOrNull(row?.avg_scroll_pct),
  };
}

/** First call (sinceId null): the last 20 events. Then: up to 50 newer events. Always oldest first. */
export async function getLiveEvents(sinceId: number | null): Promise<{ lastId: number; events: LiveEvent[] }> {
  const query = db().from('events').select(LIVE_COLUMNS);
  const { data, error } =
    sinceId === null
      ? await query.order('id', { ascending: false }).limit(LIVE_FIRST)
      : await query.gt('id', sinceId).order('id', { ascending: true }).limit(LIVE_NEXT);
  if (error) throw error;
  const events = ((data ?? []) as LiveEvent[]).map((e) => ({ ...e, id: Number(e.id) }));
  if (sinceId === null) events.reverse();
  const lastId = events.reduce((max, e) => Math.max(max, e.id), sinceId ?? 0);
  return { lastId, events };
}

export async function getReplayPoints(q: DashboardQuery): Promise<ReplayPoint[]> {
  const rows = await rpc<Record<string, unknown>>('analytics_replay', { ...rangeArgs(q), p_limit: REPLAY_LIMIT });
  return rows.map((r) => ({ t: String(r.t), city: String(r.city), lat: num(r.lat), lon: num(r.lon) }));
}
