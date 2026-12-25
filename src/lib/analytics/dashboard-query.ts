export type Period = 'aujourdhui' | '7j' | '30j' | 'tout';
export const PERIODS: readonly Period[] = ['aujourdhui', '7j', '30j', 'tout'];
const DEFAULT_PERIOD: Period = '7j';

/** URL key (French, as shown in the admin) → column of public.events. */
export const FILTER_COLUMNS = {
  source: 'source',
  pays: 'country',
  ville: 'city',
  page: 'path',
  appareil: 'device',
  navigateur: 'browser',
  systeme: 'os',
  langue: 'lang',
  reseau: 'network',
} as const;
export type FilterKey = keyof typeof FILTER_COLUMNS;
const FILTER_KEYS = Object.keys(FILTER_COLUMNS) as FilterKey[];

export interface DashboardQuery {
  period: Period;
  from: Date | null;
  filters: Partial<Record<FilterKey, string>>;
}

const DAY_MS = 86_400_000;
/** Africa/Douala is UTC+1 all year round (no daylight saving). */
const DOUALA_OFFSET_MS = 3_600_000;
const MAX_FILTER_LENGTH = 200;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function periodStart(period: Period, now: Date): Date | null {
  switch (period) {
    case 'tout':
      return null;
    case 'aujourdhui': {
      const local = new Date(now.getTime() + DOUALA_OFFSET_MS);
      return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - DOUALA_OFFSET_MS);
    }
    case '30j':
      return new Date(now.getTime() - 30 * DAY_MS);
    default:
      return new Date(now.getTime() - 7 * DAY_MS);
  }
}

export function parseDashboardQuery(sp: Record<string, string | string[] | undefined>, now: Date): DashboardQuery {
  const raw = first(sp.periode);
  const period = PERIODS.includes(raw as Period) ? (raw as Period) : DEFAULT_PERIOD;
  const filters: DashboardQuery['filters'] = {};
  for (const key of FILTER_KEYS) {
    const value = first(sp[key]);
    if (value) filters[key] = value.slice(0, MAX_FILTER_LENGTH);
  }
  return { period, from: periodStart(period, now), filters };
}

export function adminHref(q: Pick<DashboardQuery, 'period' | 'filters'>, base = '/admin'): string {
  const params = new URLSearchParams();
  if (q.period !== DEFAULT_PERIOD) params.set('periode', q.period);
  for (const key of FILTER_KEYS) {
    const value = q.filters[key];
    if (value) params.set(key, value);
  }
  const search = params.toString();
  return search ? `${base}?${search}` : base;
}

/** Sets a filter; the same value again (or null) removes it. */
export function withFilter(q: DashboardQuery, key: FilterKey, value: string | null): DashboardQuery {
  const filters = { ...q.filters };
  if (value === null || filters[key] === value) delete filters[key];
  else filters[key] = value;
  return { ...q, filters };
}

export function withPeriod(q: DashboardQuery, period: Period): DashboardQuery {
  return { ...q, period };
}

export function filtersToJson(filters: DashboardQuery['filters']): Record<string, string> {
  const json: Record<string, string> = {};
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value) json[FILTER_COLUMNS[key]] = value;
  }
  return json;
}
