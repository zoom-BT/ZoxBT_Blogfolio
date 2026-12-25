import AdminHeader from '@/components/admin/AdminHeader';
import AutoRefresh from '@/components/admin/AutoRefresh';
import ConfigMissing from '@/components/admin/ConfigMissing';
import DailyChart from '@/components/admin/DailyChart';
import FilterChips from '@/components/admin/FilterChips';
import KpiCards, { formatCount } from '@/components/admin/KpiCards';
import LiveFeed from '@/components/admin/LiveFeed';
import PeriodPicker from '@/components/admin/PeriodPicker';
import RankList from '@/components/admin/RankList';
import TrafficMap from '@/components/admin/TrafficMap';
import { parseDashboardQuery } from '@/lib/analytics/dashboard-query';
import { formatDuration, UNREACHABLE_MESSAGE } from '@/lib/analytics/labels';
import { getBreakdown, getDaily, getKpis, getMapBubbles, getOnlineCount, getRecentEvents } from '@/lib/analytics/queries';
import { buildTitleMap } from '@/lib/analytics/titles';
import { groupVisits } from '@/lib/analytics/visits';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!getSupabaseEnv()) return <ConfigMissing />;
  await requireAdmin();

  const now = new Date();
  const q = parseDashboardQuery(await searchParams, now);
  const titles = buildTitleMap();

  let data;
  try {
    const [kpis, daily, pages, sources, countries, cities, devices, oses, browsers, langs, outbound, networks, recent, online, mapBubbles] =
      await Promise.all([
        getKpis(q),
        getDaily(q),
        getBreakdown(q, 'path'),
        getBreakdown(q, 'source'),
        getBreakdown(q, 'country'),
        getBreakdown(q, 'city'),
        getBreakdown(q, 'device'),
        getBreakdown(q, 'os'),
        getBreakdown(q, 'browser'),
        getBreakdown(q, 'lang'),
        getBreakdown(q, 'outbound'),
        getBreakdown(q, 'network'),
        getRecentEvents(300),
        getOnlineCount(now),
        getMapBubbles(q),
      ]);
    data = { kpis, daily, pages, sources, countries, cities, devices, oses, browsers, langs, outbound, networks, recent, online, mapBubbles };
  } catch {
    data = null;
  }

  return (
    <>
      <AdminHeader title="Statistiques" />
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-center gap-4">
          <PeriodPicker q={q} />
          <FilterChips q={q} titles={titles} />
        </div>

        {!data ? (
          <p role="alert" className="rounded-xl border border-[var(--accent-warning)] p-4 text-sm">
            {UNREACHABLE_MESSAGE}
          </p>
        ) : (
          <>
            <AutoRefresh />
            <KpiCards
              items={[
                { label: 'Visiteurs', value: formatCount(data.kpis.visitors) },
                { label: 'Pages vues', value: formatCount(data.kpis.pageviews) },
                { label: 'Temps moyen', value: formatDuration(data.kpis.avgDurationMs) },
                { label: 'CV téléchargés', value: formatCount(data.kpis.cvDownloads) },
              ]}
            />

            <section className="rounded-xl border border-[var(--border-light)] p-4">
              <h2 className="mb-3 text-sm font-semibold">Visiteurs par jour</h2>
              <DailyChart points={data.daily} />
            </section>

            <div className="grid gap-6 lg:grid-cols-2">
              <RankList title="Pages les plus lues" dim="path" rows={data.pages} q={q} titles={titles} />
              <RankList title="D'où ils viennent" dim="source" rows={data.sources} q={q} titles={titles} />
              <RankList title="Pays" dim="country" rows={data.countries} q={q} titles={titles} />
              <RankList title="Villes" dim="city" rows={data.cities} q={q} titles={titles} />
              <RankList title="Appareils" dim="device" rows={data.devices} q={q} titles={titles} />
              <RankList title="Systèmes" dim="os" rows={data.oses} q={q} titles={titles} />
              <RankList title="Navigateurs" dim="browser" rows={data.browsers} q={q} titles={titles} />
              <RankList title="Langues" dim="lang" rows={data.langs} q={q} titles={titles} />
              <RankList title="Liens sortants" dim="outbound" rows={data.outbound} q={q} titles={titles} unit="clics" useClicks />
              {data.networks.length > 0 && (
                <RankList title="Réseaux d'origine" dim="network" rows={data.networks} q={q} titles={titles} />
              )}
            </div>

            <TrafficMap bubbles={data.mapBubbles} query={q} titles={titles} initialOnline={data.online} />

            <LiveFeed online={data.online} visits={groupVisits(data.recent).slice(0, 15)} titles={titles} />
          </>
        )}
      </main>
    </>
  );
}
