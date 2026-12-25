import Link from 'next/link';
import { adminHref, PERIODS, withPeriod, type DashboardQuery, type Period } from '@/lib/analytics/dashboard-query';

const PERIOD_LABELS: Record<Period, string> = {
  aujourdhui: "Aujourd'hui",
  '7j': '7 j',
  '30j': '30 j',
  tout: 'Tout',
};

export default function PeriodPicker({ q, base = '/admin' }: { q: DashboardQuery; base?: string }) {
  return (
    <nav aria-label="Période" className="inline-flex rounded-lg border border-[var(--border-light)] p-0.5">
      {PERIODS.map((p) => {
        const active = p === q.period;
        return (
          <Link
            key={p}
            href={adminHref(withPeriod(q, p), base)}
            aria-current={active ? 'page' : undefined}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              active
                ? 'bg-[var(--text-primary)] text-[var(--text-inverse)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {PERIOD_LABELS[p]}
          </Link>
        );
      })}
    </nav>
  );
}
