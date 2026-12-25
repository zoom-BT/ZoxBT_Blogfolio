import { getLiveEvents, getOnlineCount } from '@/lib/analytics/queries';
import { requireAdminApi } from '@/lib/auth/require-admin';

export const dynamic = 'force-dynamic';

/** GET /api/admin/live?since=<id> → { online, lastId, events } for the live dots on the map. */
export async function GET(request: Request) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;

  const raw = new URL(request.url).searchParams.get('since');
  const since = raw !== null && /^\d{1,15}$/.test(raw) ? Number(raw) : null;

  try {
    const [online, live] = await Promise.all([getOnlineCount(new Date()), getLiveEvents(since)]);
    return Response.json({ online, ...live }, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 503 });
  }
}
