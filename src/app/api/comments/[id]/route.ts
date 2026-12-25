import { createReactionsDeps } from '@/lib/reactions/deps';
import { handleDeleteComment, handleEditComment } from '@/lib/reactions/handlers';
import { errorResponse, INVALID_BODY, readJsonBody, toResponse } from '@/lib/reactions/http';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

/** PATCH /api/comments/<id> { body } → edits one's own comment. */
export async function PATCH(request: Request, { params }: Context) {
  const deps = createReactionsDeps();
  if (!deps) return errorResponse(503);
  const body = await readJsonBody(request);
  if (body === INVALID_BODY) return errorResponse(400);
  const { id } = await params;
  return toResponse(await handleEditComment(id, body, deps));
}

/** DELETE /api/comments/<id> → deletes one's own comment. */
export async function DELETE(_request: Request, { params }: Context) {
  const deps = createReactionsDeps();
  if (!deps) return errorResponse(503);
  const { id } = await params;
  return toResponse(await handleDeleteComment(id, deps));
}
