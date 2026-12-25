import Link from 'next/link';
import { adminHref, withFilter, type DashboardQuery } from '@/lib/analytics/dashboard-query';
import type { Dimension, RankRow } from '@/lib/analytics/dashboard-types';
import { DIMENSION_FILTER, valueLabel } from '@/lib/analytics/labels';

export default function RankList({
  title,
  dim,
  rows,
  q,
  titles,
  unit = 'visiteurs',
  useClicks = false,
}: {
  title: string;
  dim: Dimension;
  rows: RankRow[];
  q: DashboardQuery;
  titles: Record<string, string>;
  unit?: string;
  /** Rank by pageviews (clicks for outbound links) instead of visitors. */
  useClicks?: boolean;
}) {
  const filterKey = DIMENSION_FILTER[dim];
  const count = (r: RankRow) => (useClicks ? r.pageviews : r.visitors);
  const max = Math.max(1, ...rows.map(count));

  return (
    <section className="rounded-xl border border-[var(--border-light)] p-4">
      <h2 className="flex items-baseline justify-between text-sm font-semibold">
        <span>{title}</span>
        <span className="font-normal text-[var(--text-secondary)]">{unit}</span>
      </h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--text-secondary)]">Aucune donnée pour cette période.</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {rows.map((row) => {
            const label = valueLabel(dim, row.value, titles);
            const active = filterKey ? q.filters[filterKey] === row.value : false;
            return (
              <li key={row.value}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-baseline gap-2">
                    {filterKey ? (
                      <Link
                        href={adminHref(withFilter(q, filterKey, row.value))}
                        title={row.value}
                        className={`truncate hover:underline ${active ? 'font-semibold' : ''}`}
                      >
                        {label}
                      </Link>
                    ) : (
                      <span title={row.value} className="truncate">
                        {label}
                      </span>
                    )}
                    {dim === 'path' && (
                      <Link
                        href={adminHref(withFilter(q, 'page', row.value), '/admin/article')}
                        className="shrink-0 text-xs text-[var(--text-secondary)] underline"
                      >
                        détail
                      </Link>
                    )}
                  </span>
                  <span className="shrink-0 tabular-nums">{count(row).toLocaleString('fr-FR')}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-[var(--border-light)]" aria-hidden="true">
                  <div
                    className="h-1.5 rounded-full bg-[var(--viz-series-1)]"
                    style={{ width: `${Math.max(2, (count(row) / max) * 100)}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
