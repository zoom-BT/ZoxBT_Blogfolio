import Link from 'next/link';
import { adminHref, FILTER_COLUMNS, withFilter, type DashboardQuery, type FilterKey } from '@/lib/analytics/dashboard-query';
import type { Dimension } from '@/lib/analytics/dashboard-types';
import { valueLabel } from '@/lib/analytics/labels';

const KEY_LABELS: Record<FilterKey, string> = {
  source: 'Provenance',
  pays: 'Pays',
  ville: 'Ville',
  page: 'Page',
  appareil: 'Appareil',
  navigateur: 'Navigateur',
  systeme: 'Système',
  langue: 'Langue',
  reseau: 'Réseau',
};

export default function FilterChips({
  q,
  titles,
  base = '/admin',
  locked = [],
}: {
  q: DashboardQuery;
  titles: Record<string, string>;
  base?: string;
  locked?: FilterKey[];
}) {
  const active = (Object.keys(q.filters) as FilterKey[]).filter((k) => q.filters[k] && !locked.includes(k));
  if (active.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Filtres actifs">
      {active.map((key) => (
        <Link
          key={key}
          href={adminHref(withFilter(q, key, null), base)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-medium)] px-3 py-1 text-sm hover:border-[var(--text-primary)]"
          aria-label={`Retirer le filtre ${KEY_LABELS[key]}`}
        >
          <span className="text-[var(--text-secondary)]">{KEY_LABELS[key]} :</span>
          <span className="font-medium">{valueLabel(FILTER_COLUMNS[key] as Dimension, q.filters[key]!, titles)}</span>
          <span aria-hidden="true">✕</span>
        </Link>
      ))}
      {active.length > 1 && (
        <Link
          href={adminHref({ period: q.period, filters: Object.fromEntries(locked.map((k) => [k, q.filters[k]])) }, base)}
          className="text-sm text-[var(--text-secondary)] underline"
        >
          Tout effacer
        </Link>
      )}
    </div>
  );
}
