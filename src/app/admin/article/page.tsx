import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminHeader from '@/components/admin/AdminHeader';
import ConfigMissing from '@/components/admin/ConfigMissing';
import FilterChips from '@/components/admin/FilterChips';
import KpiCards, { formatCount } from '@/components/admin/KpiCards';
import PeriodPicker from '@/components/admin/PeriodPicker';
import RankList from '@/components/admin/RankList';
import { adminHref, parseDashboardQuery, withFilter } from '@/lib/analytics/dashboard-query';
import { formatDuration, pathLabel, UNREACHABLE_MESSAGE } from '@/lib/analytics/labels';
import { getArticleStats, getBreakdown } from '@/lib/analytics/queries';
import { buildTitleMap } from '@/lib/analytics/titles';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Article' };

export default async function ArticlePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!getSupabaseEnv()) return <ConfigMissing />;
  await requireAdmin();

  const q = parseDashboardQuery(await searchParams, new Date());
  const page = q.filters.page;
  if (!page) redirect('/admin');

  const titles = buildTitleMap();
  let data;
  try {
    const [stats, sources, countries] = await Promise.all([
      getArticleStats(page, q),
      getBreakdown(q, 'source'),
      getBreakdown(q, 'country'),
    ]);
    data = { stats, sources, countries };
  } catch {
    data = null;
  }

  return (
    <>
      <AdminHeader title="Statistiques">
        <Link href={adminHref(withFilter(q, 'page', null))} className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          ← Tableau de bord
        </Link>
      </AdminHeader>
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div>
          <h2 className="text-2xl font-bold">{pathLabel(page, titles)}</h2>
          <p className="mt-1 font-mono text-sm text-[var(--text-secondary)]">{page}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <PeriodPicker q={q} base="/admin/article" />
          <FilterChips q={q} titles={titles} base="/admin/article" locked={['page']} />
        </div>

        {!data ? (
          <p role="alert" className="rounded-xl border border-[var(--accent-warning)] p-4 text-sm">
            {UNREACHABLE_MESSAGE}
          </p>
        ) : (
          <>
            <KpiCards
              items={[
                { label: 'Lecteurs', value: formatCount(data.stats.readers) },
                { label: 'Temps moyen', value: formatDuration(data.stats.avgDurationMs) },
                {
                  label: 'Défilement moyen',
                  value: data.stats.avgScrollPct === null ? '-' : `${Math.round(data.stats.avgScrollPct)} %`,
                },
              ]}
            />
            <div className="grid gap-6 lg:grid-cols-2">
              <RankList title="D'où ils viennent" dim="source" rows={data.sources} q={q} titles={titles} />
              <RankList title="Pays" dim="country" rows={data.countries} q={q} titles={titles} />
            </div>
          </>
        )}
      </main>
    </>
  );
}
