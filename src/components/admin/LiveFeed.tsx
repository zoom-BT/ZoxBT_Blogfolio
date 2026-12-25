import { clickLabel, countryName, pathLabel } from '@/lib/analytics/labels';
import type { Visit } from '@/lib/analytics/visits';

const timeFormat = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Douala',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export default function LiveFeed({ online, visits, titles }: { online: number; visits: Visit[]; titles: Record<string, string> }) {
  return (
    <section className="rounded-xl border border-[var(--border-light)] p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <span className="inline-block h-2 w-2 rounded-full bg-[#3fb950]" aria-hidden="true" />
        En ce moment : {online} {online > 1 ? 'visiteurs' : 'visiteur'}
      </h2>
      <h3 className="mt-4 text-sm text-[var(--text-secondary)]">Dernières visites</h3>
      {visits.length === 0 ? (
        <p className="mt-2 text-sm text-[var(--text-secondary)]">Aucune visite pour le moment.</p>
      ) : (
        <ul className="mt-2 divide-y divide-[var(--border-light)]">
          {visits.map((visit) => (
            <li key={`${visit.visitorHash}-${visit.start}`} className="py-2 text-sm">
              <div className="flex flex-wrap gap-x-3 text-[var(--text-secondary)]">
                <span className="tabular-nums">{timeFormat.format(new Date(visit.start))}</span>
                <span>{visit.city ?? countryName(visit.country)}</span>
                <span>via {visit.source}</span>
              </div>
              <div className="mt-0.5">
                {visit.steps
                  .map((s) => (s.kind === 'click' && s.name ? clickLabel(s.name, s.target) : pathLabel(s.path, titles)))
                  .join(' → ')}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
