'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { geoNaturalEarth1, geoPath, type GeoProjection } from 'd3-geo';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, zoomTransform, type D3ZoomEvent, type ZoomBehavior } from 'd3-zoom';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { adminHref, withFilter, type DashboardQuery } from '@/lib/analytics/dashboard-query';
import type { LiveEvent, MapBubble, ReplayPoint } from '@/lib/analytics/dashboard-types';
import { clickLabel, countryName, pathLabel } from '@/lib/analytics/labels';
import { bubbleRadius, replaySchedule, ZOOM_BOUNDS } from './map-geometry';

const W = 960;
const H = 540;
const BLUE = '#58a6ff';
const GREEN = '#3fb950';
const LIVE_POLL_MS = 8000;
const REPLAY_MS = 12000;
const PULSE_KEEP_MS = 6000;
const UNKNOWN_CITY = 'Ville inconnue';

interface Transform {
  x: number;
  y: number;
  k: number;
}

interface Pulse {
  id: string;
  x: number;
  y: number;
  color: string;
}

interface ReplayState {
  progress: number;
  date: string;
  total: number;
  counts: Map<string, { city: string; x: number; y: number; n: number }>;
}

const hourFormat = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Douala' });
const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Africa/Douala' });

function liveText(e: LiveEvent, titles: Record<string, string>): string {
  const where = `${e.city ?? UNKNOWN_CITY} (${countryName(e.country)})`;
  const what = e.type === 'click' && e.name ? clickLabel(e.name, e.target) : pathLabel(e.path, titles);
  return `${hourFormat.format(new Date(e.created_at))} · ${where} · ${e.source} → ${what}`;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export default function TrafficMap({
  bubbles,
  query,
  titles,
  initialOnline,
}: {
  bubbles: MapBubble[];
  query: DashboardQuery;
  titles: Record<string, string>;
  initialOnline: number;
}) {
  const router = useRouter();
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [land, setLand] = useState<Feature<Geometry>[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<Transform>({ x: 0, y: 0, k: 1 });
  const [online, setOnline] = useState(initialOnline);
  const [toast, setToast] = useState('');
  const [pulses, setPulses] = useState<Pulse[]>([]);
  const [seenLive, setSeenLive] = useState(false);
  const [replay, setReplay] = useState<ReplayState | null>(null);
  const [replayBusy, setReplayBusy] = useState(false);

  // World shapes, loaded on demand so they never weigh on other pages.
  useEffect(() => {
    let cancelled = false;
    import('world-atlas/countries-110m.json')
      .then((mod) => {
        if (cancelled) return;
        const world = (mod.default ?? mod) as unknown as Topology<{ countries: GeometryCollection }>;
        const all = feature(world, world.objects.countries) as FeatureCollection<Geometry>;
        setLand(all.features.filter((f) => f.id !== '010'));
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const projection: GeoProjection | null = useMemo(() => {
    if (!land) return null;
    return geoNaturalEarth1().fitExtent(
      [
        [8, 8],
        [W - 8, H - 8],
      ],
      { type: 'FeatureCollection', features: land },
    );
  }, [land]);

  const landPaths = useMemo(() => {
    if (!projection || !land) return [];
    const path = geoPath(projection);
    return land.map((f, i) => ({ key: String(f.id ?? i), d: path(f) ?? '' }));
  }, [projection, land]);

  const project = useCallback(
    (lon: number, lat: number): [number, number] | null => (projection ? projection([lon, lat]) : null),
    [projection],
  );

  // Wheel, drag and pinch zoom.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !projection) return;
    const behavior = d3zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 40])
      .translateExtent([
        [0, 0],
        [W, H],
      ])
      .on('zoom', (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
        const { x, y, k } = event.transform;
        setView({ x, y, k });
      });
    zoomRef.current = behavior;
    const selection = select(svg);
    selection.call(behavior);
    return () => {
      selection.on('.zoom', null);
    };
  }, [projection]);

  const animateTo = useCallback((target: Transform) => {
    const svg = svgRef.current;
    const behavior = zoomRef.current;
    if (!svg || !behavior) return;
    const from = zoomTransform(svg);
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 750);
      const e = easeInOut(t);
      const k = from.k * (target.k / from.k) ** e;
      const x = from.x + (target.x - from.x) * e;
      const y = from.y + (target.y - from.y) * e;
      select(svg).call(behavior.transform, zoomIdentity.translate(x, y).scale(k));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, []);

  const zoomTo = useCallback(
    (preset: 'monde' | keyof typeof ZOOM_BOUNDS) => {
      if (preset === 'monde' || !projection) {
        animateTo({ x: 0, y: 0, k: 1 });
        return;
      }
      const [[lonMin, latMin], [lonMax, latMax]] = ZOOM_BOUNDS[preset];
      const a = projection([lonMin, latMax]);
      const b = projection([lonMax, latMin]);
      if (!a || !b) return;
      const k = Math.min(40, 0.9 / Math.max((b[0] - a[0]) / W, (b[1] - a[1]) / H));
      const cx = (a[0] + b[0]) / 2;
      const cy = (a[1] + b[1]) / 2;
      animateTo({ x: W / 2 - k * cx, y: H / 2 - k * cy, k });
    },
    [animateTo, projection],
  );

  const addPulse = useCallback(
    (lon: number, lat: number, color: string, keepMs = PULSE_KEEP_MS) => {
      const p = project(lon, lat);
      if (!p) return;
      const id = `${Date.now()}-${Math.random()}`;
      setPulses((list) => [...list, { id, x: p[0], y: p[1], color }]);
      setTimeout(() => setPulses((list) => list.filter((item) => item.id !== id)), keepMs);
    },
    [project],
  );

  // Live dots: poll every 8 s while the tab is visible.
  useEffect(() => {
    if (!projection) return;
    let lastId: number | null = null;
    let stopped = false;

    const poll = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await fetch(lastId === null ? '/api/admin/live' : `/api/admin/live?since=${lastId}`, { cache: 'no-store' });
        if (!res.ok || stopped) return;
        const data = (await res.json()) as { online: number; lastId: number; events: LiveEvent[] };
        setOnline(data.online);
        const first = lastId === null;
        lastId = data.lastId;
        const latest = data.events[data.events.length - 1];
        if (latest) {
          setToast(liveText(latest, titles));
          setSeenLive(true);
        }
        if (first) return;
        for (const e of data.events) if (e.lat !== null && e.lon !== null) addPulse(e.lon, e.lat, GREEN);
      } catch {
        // Network hiccup: try again at the next tick.
      }
    };

    poll();
    const id = setInterval(poll, LIVE_POLL_MS);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [projection, titles, addPulse]);

  const startReplay = useCallback(async () => {
    if (replayBusy || !projection) return;
    setReplayBusy(true);
    let points: ReplayPoint[] = [];
    try {
      const res = await fetch(adminHref(query, '/api/admin/replay'), { cache: 'no-store' });
      if (res.ok) points = ((await res.json()) as { points: ReplayPoint[] }).points;
    } catch {
      points = [];
    }
    if (points.length === 0) {
      setToast('Rien à rejouer sur cette période.');
      setReplayBusy(false);
      return;
    }

    const offsets = replaySchedule(points, REPLAY_MS);
    const counts: ReplayState['counts'] = new Map();
    const firstT = new Date(points[0].t).getTime();
    const lastT = new Date(points[points.length - 1].t).getTime();
    let k = 0;
    let total = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const elapsed = now - start;
      while (k < points.length && offsets[k] <= elapsed) {
        const p = points[k++];
        const xy = projection([p.lon, p.lat]);
        if (xy) {
          const key = `${p.city}|${p.lat.toFixed(2)}|${p.lon.toFixed(2)}`;
          const entry = counts.get(key) ?? { city: p.city, x: xy[0], y: xy[1], n: 0 };
          entry.n += 1;
          counts.set(key, entry);
          addPulse(p.lon, p.lat, BLUE, 700);
        }
        total += 1;
      }
      const progress = Math.min(1, elapsed / REPLAY_MS);
      setReplay({
        progress,
        date: dayFormat.format(new Date(firstT + (lastT - firstT) * progress)),
        total,
        counts: new Map(counts),
      });
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        setTimeout(() => {
          setReplay(null);
          setReplayBusy(false);
        }, 1500);
      }
    };
    requestAnimationFrame(frame);
  }, [replayBusy, projection, query, addPulse]);

  const periodBubbles = useMemo(
    () =>
      bubbles
        .map((b) => ({ ...b, xy: project(b.lon, b.lat) }))
        .filter((b): b is MapBubble & { xy: [number, number] } => b.xy !== null)
        .sort((a, b) => b.visitors - a.visitors),
    [bubbles, project],
  );

  const openCity = (city: string) => {
    if (city !== UNKNOWN_CITY) router.push(adminHref(withFilter(query, 'ville', city)));
  };

  const empty = bubbles.length === 0 && !seenLive;
  const btn =
    'rounded-md border border-[#30363d] bg-[#21262d] px-2.5 py-1 text-xs font-semibold text-[#e6edf3] hover:border-[#8b949e] disabled:cursor-default disabled:opacity-50';

  return (
    <section aria-label="Carte du trafic" className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-[#0d1117] text-[#e6edf3]">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="block h-full w-full cursor-grab touch-none active:cursor-grabbing">
        <g transform={`translate(${view.x},${view.y}) scale(${view.k})`}>
          <g>
            {landPaths.map((p) => (
              <path key={p.key} d={p.d} fill="#1c2330" stroke="#2d3644" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
            ))}
          </g>

          <g>
            {(replay ? [...replay.counts.values()].map((c) => ({ key: c.city + c.x, city: c.city, country: null, visitors: c.n, xy: [c.x, c.y] as [number, number] })) : periodBubbles.map((b) => ({ key: `${b.city}|${b.country}`, city: b.city, country: b.country, visitors: b.visitors, xy: b.xy }))).map((b) => (
              <circle
                key={b.key}
                cx={b.xy[0]}
                cy={b.xy[1]}
                r={bubbleRadius(b.visitors, view.k)}
                fill={`${BLUE}44`}
                stroke={BLUE}
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
                tabIndex={replay ? -1 : 0}
                role={replay ? undefined : 'button'}
                className={replay ? undefined : 'cursor-pointer outline-none focus:stroke-white'}
                onClick={replay ? undefined : () => openCity(b.city)}
                onKeyDown={replay ? undefined : (e) => (e.key === 'Enter' || e.key === ' ') && openCity(b.city)}
              >
                <title>{`${b.city}${b.country ? ` (${countryName(b.country)})` : ''} : ${b.visitors} ${b.visitors > 1 ? 'visiteurs' : 'visiteur'}`}</title>
              </circle>
            ))}
          </g>

          <g pointerEvents="none">
            {pulses.map((p) => (
              <g key={p.id}>
                <circle cx={p.x} cy={p.y} r={3 / view.k} fill="none" stroke={p.color} strokeWidth={2} vectorEffect="non-scaling-stroke">
                  <animate attributeName="r" from={3 / view.k} to={26 / view.k} dur="1.6s" fill="freeze" />
                  <animate attributeName="stroke-opacity" from="1" to="0" dur="1.6s" fill="freeze" />
                </circle>
                <circle cx={p.x} cy={p.y} r={3.5 / view.k} fill={p.color} style={{ filter: `drop-shadow(0 0 6px ${p.color})` }} />
              </g>
            ))}
          </g>
        </g>
      </svg>

      <div className="pointer-events-none absolute left-3 top-2.5 flex items-center gap-2 text-xs font-semibold">
        <span className="live-dot inline-block h-2 w-2 rounded-full bg-[#3fb950]" aria-hidden="true" />
        <span>
          {online} {online > 1 ? 'visiteurs' : 'visiteur'} en ce moment
        </span>
      </div>

      <div className="absolute right-3 top-2 flex flex-wrap justify-end gap-1.5">
        <button type="button" className={btn} onClick={() => zoomTo('monde')}>
          Monde
        </button>
        <button type="button" className={btn} onClick={() => zoomTo('afrique')}>
          Afrique
        </button>
        <button type="button" className={btn} onClick={() => zoomTo('cameroun')}>
          Cameroun
        </button>
        <button type="button" className={btn} onClick={startReplay} disabled={replayBusy || !projection}>
          ▶ Rejouer
        </button>
      </div>

      <div className="pointer-events-none absolute right-3 top-10 flex gap-3 text-[11px] text-[#8b949e]">
        <span className="flex items-center gap-1">
          <i className="inline-block h-2 w-2 rounded-full" style={{ background: BLUE }} aria-hidden="true" /> Visites de la période
        </span>
        <span className="flex items-center gap-1">
          <i className="inline-block h-2 w-2 rounded-full" style={{ background: GREEN }} aria-hidden="true" /> En direct
        </span>
      </div>

      {replay ? (
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 text-xs" aria-live="polite">
          <span className="min-w-[52px] font-semibold">{replay.date}</span>
          <div className="h-1 flex-1 overflow-hidden rounded bg-[#30363d]">
            <div className="h-full bg-[#58a6ff]" style={{ width: `${replay.progress * 100}%` }} />
          </div>
          <span className="min-w-[70px] text-right text-[#8b949e]">
            {replay.total} {replay.total > 1 ? 'visites' : 'visite'}
          </span>
        </div>
      ) : (
        toast && (
          <div
            className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-md border border-[#30363d] bg-[rgba(22,27,34,0.92)] px-2.5 py-1 text-xs"
            aria-live="polite"
          >
            {toast}
          </div>
        )
      )}

      {(empty || failed) && !replay && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-[#8b949e]">
          {failed ? 'Impossible de charger la carte.' : 'Pas encore de visite sur cette période'}
        </div>
      )}
    </section>
  );
}
