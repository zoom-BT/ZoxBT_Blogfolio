import { createReactionsDeps } from '@/lib/reactions/deps';
import { handleGetReactions } from '@/lib/reactions/handlers';
import { errorResponse, toResponse } from '@/lib/reactions/http';

export const dynamic = 'force-dynamic';

/** GET /api/reactions?kind=blog&slug=... → likes, visible comments and who is signed in. */
export async function GET(request: Request) {
  const deps = createReactionsDeps();
  if (!deps) return errorResponse(503);
  const params = new URL(request.url).searchParams;
  return toResponse(await handleGetReactions({ kind: params.get('kind'), slug: params.get('slug') }, deps));
}
