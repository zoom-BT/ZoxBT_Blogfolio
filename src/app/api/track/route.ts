import { geolocation, ipAddress } from '@vercel/functions';
import { handleTrack, type TrackContext } from '@/lib/analytics/handle-track';
import { SITE_HOSTS } from '@/lib/analytics/source';
import { createTrackDeps } from '@/lib/analytics/track-deps';

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 4096;
const DEV_GEO = { country: 'CM', region: 'CE', city: 'Yaoundé', lat: 3.87, lon: 11.52 };

function toNumber(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

function readGeo(request: Request): TrackContext['geo'] {
  const g = geolocation(request);
  const geo = {
    country: g.country ?? null,
    region: g.countryRegion ?? null,
    city: g.city ?? null,
    lat: toNumber(g.latitude),
    lon: toNumber(g.longitude),
  };
  if (!geo.country && process.env.NODE_ENV !== 'production') return DEV_GEO;
  return geo;
}

function noContent() {
  return new Response(null, { status: 204 });
}

export async function POST(request: Request) {
  try {
    const length = Number(request.headers.get('content-length') ?? '0');
    if (length > MAX_BODY_BYTES) return noContent();

    const deps = createTrackDeps();
    if (!deps) return noContent();

    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return noContent();
    let body: unknown = null;
    try {
      body = JSON.parse(text);
    } catch {
      return noContent();
    }

    const host = new URL(request.url).host.toLowerCase();
    await handleTrack(
      body,
      {
        ip: ipAddress(request) ?? '0.0.0.0',
        userAgent: request.headers.get('user-agent'),
        now: new Date(),
        siteHosts: [...SITE_HOSTS, host],
        geo: readGeo(request),
      },
      deps,
    );
  } catch {
    // Never surface an error to the visitor.
  }
  return noContent();
}
