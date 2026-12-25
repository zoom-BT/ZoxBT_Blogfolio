import { parseDashboardQuery } from '@/lib/analytics/dashboard-query';
import { getReplayPoints } from '@/lib/analytics/queries';
import { requireAdminApi } from '@/lib/auth/require-admin';

export const dynamic = 'force-dynamic';

/** GET /api/admin/replay?<dashboard query> → { points } for the "Rejouer" animation. */
export async function GET(request: Request) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;

  const q = parseDashboardQuery(Object.fromEntries(new URL(request.url).searchParams), new Date());
  try {
    const points = await getReplayPoints(q);
    return Response.json({ points }, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 503 });
  }
}
