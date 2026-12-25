import { requireAdminApi } from '@/lib/auth/require-admin';
import { setUserBlocked } from '@/lib/reactions/admin-queries';
import { errorResponse, INVALID_BODY, readJsonBody } from '@/lib/reactions/http';
import { parseBlockedFlag, parseUserId } from '@/lib/reactions/validate';

export const dynamic = 'force-dynamic';

/** PATCH /api/admin/users/<id> { blocked: boolean } */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const userId = parseUserId((await params).id);
  if (userId === null) return Response.json({ error: 'not_found' }, { status: 404 });
  const body = await readJsonBody(request);
  const blocked = body === INVALID_BODY ? null : parseBlockedFlag(body);
  if (blocked === null) return errorResponse(400);
  try {
    const found = await setUserBlocked(userId, blocked);
    return found
      ? Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
      : Response.json({ error: 'not_found' }, { status: 404 });
  } catch (error) {
    console.error(error);
    return errorResponse(503);
  }
}
