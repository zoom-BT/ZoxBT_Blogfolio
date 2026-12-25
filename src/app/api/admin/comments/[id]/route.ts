import { requireAdminApi } from '@/lib/auth/require-admin';
import { deleteCommentForever, setCommentHidden } from '@/lib/reactions/admin-queries';
import { errorResponse, INVALID_BODY, readJsonBody } from '@/lib/reactions/http';
import { parseCommentId, parseModerationAction } from '@/lib/reactions/validate';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

const NOT_FOUND = () => Response.json({ error: 'not_found' }, { status: 404 });
const OK = () => Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });

/** PATCH /api/admin/comments/<id> { action: 'masquer' | 'reafficher' } */
export async function PATCH(request: Request, { params }: Context) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const id = parseCommentId((await params).id);
  if (id === null) return NOT_FOUND();
  const body = await readJsonBody(request);
  const action = body === INVALID_BODY ? null : parseModerationAction(body);
  if (!action) return errorResponse(400);
  try {
    return (await setCommentHidden(id, action === 'masquer')) ? OK() : NOT_FOUND();
  } catch (error) {
    console.error(error);
    return errorResponse(503);
  }
}

/** DELETE /api/admin/comments/<id>: for good, replies included. */
export async function DELETE(_request: Request, { params }: Context) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const id = parseCommentId((await params).id);
  if (id === null) return NOT_FOUND();
  try {
    return (await deleteCommentForever(id)) ? OK() : NOT_FOUND();
  } catch (error) {
    console.error(error);
    return errorResponse(503);
  }
}
