export interface VisitEvent {
  created_at: string;
  visitor_hash: string;
  type: 'pageview' | 'click';
  name: string | null;
  target: string | null;
  path: string;
  city: string | null;
  country: string | null;
  source: string;
}

export interface Visit {
  visitorHash: string;
  start: string;
  end: string;
  city: string | null;
  country: string | null;
  source: string;
  steps: { at: string; kind: 'page' | 'click'; path: string; name: string | null; target: string | null }[];
}

export const VISIT_GAP_MS = 30 * 60 * 1000;

const time = (iso: string) => new Date(iso).getTime();

/** Groups events into visits: same fingerprint, no gap longer than gapMs. Most recent visits first. */
export function groupVisits(events: VisitEvent[], gapMs: number = VISIT_GAP_MS): Visit[] {
  const sorted = [...events].sort((a, b) => time(a.created_at) - time(b.created_at));
  const open = new Map<string, Visit>();
  const visits: Visit[] = [];

  for (const ev of sorted) {
    let visit = open.get(ev.visitor_hash);
    if (!visit || time(ev.created_at) - time(visit.end) > gapMs) {
      visit = {
        visitorHash: ev.visitor_hash,
        start: ev.created_at,
        end: ev.created_at,
        city: ev.city,
        country: ev.country,
        source: ev.source,
        steps: [],
      };
      open.set(ev.visitor_hash, visit);
      visits.push(visit);
    }
    visit.end = ev.created_at;
    visit.steps.push({
      at: ev.created_at,
      kind: ev.type === 'click' ? 'click' : 'page',
      path: ev.path,
      name: ev.name,
      target: ev.target,
    });
  }

  return visits.sort((a, b) => time(b.end) - time(a.end));
}
