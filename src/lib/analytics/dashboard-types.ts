export interface Kpis {
  visitors: number;
  pageviews: number;
  avgDurationMs: number | null;
  cvDownloads: number;
}

export interface DailyPoint {
  day: string;
  visitors: number;
  pageviews: number;
}

export interface RankRow {
  value: string;
  visitors: number;
  pageviews: number;
}

export type Dimension = 'source' | 'country' | 'city' | 'path' | 'device' | 'browser' | 'os' | 'lang' | 'network' | 'outbound';

export interface MapBubble {
  city: string;
  country: string | null;
  lat: number;
  lon: number;
  visitors: number;
}

export interface LiveEvent {
  id: number;
  created_at: string;
  type: 'pageview' | 'click';
  name: string | null;
  target: string | null;
  path: string;
  city: string | null;
  country: string | null;
  lat: number | null;
  lon: number | null;
  source: string;
}

export interface ReplayPoint {
  t: string;
  city: string;
  lat: number;
  lon: number;
}

export interface ArticleStats {
  readers: number;
  avgDurationMs: number | null;
  avgScrollPct: number | null;
}
