import { createReactionsDeps } from '@/lib/reactions/deps';
import { handleSaveProfile } from '@/lib/reactions/handlers';
import { errorResponse, INVALID_BODY, readJsonBody, toResponse } from '@/lib/reactions/http';

export const dynamic = 'force-dynamic';

/** POST /api/profile { displayName } → creates or renames the visitor's profile. */
export async function POST(request: Request) {
  const deps = createReactionsDeps();
  if (!deps) return errorResponse(503);
  const body = await readJsonBody(request);
  if (body === INVALID_BODY) return errorResponse(400);
  return toResponse(await handleSaveProfile(body, deps));
}
