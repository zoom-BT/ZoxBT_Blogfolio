import { NextResponse } from 'next/server';
import { safeNextPath } from '@/lib/reactions/auth';
import { createReactionsDeps } from '@/lib/reactions/deps';
import { ensureProfileFromProvider } from '@/lib/reactions/handlers';
import { createServerSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** '/fr/blog/x#reactions' → '/fr/blog/x?connexion=echec#reactions'. */
function withFailure(path: string): string {
  const [beforeHash, hash] = path.split('#', 2);
  const separator = beforeHash.includes('?') ? '&' : '?';
  return `${beforeHash}${separator}connexion=echec${hash !== undefined ? `#${hash}` : ''}`;
}

/** GET /auth/callback?code=...&next=... : end of Google sign-in, back to the page the visitor came from. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNextPath(url.searchParams.get('next'));
  const code = url.searchParams.get('code');
  const failure = () => NextResponse.redirect(new URL(withFailure(next), url.origin));

  if (!code) return failure();
  const supabase = await createServerSupabase();
  if (!supabase) return failure();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return failure();

  try {
    const { data } = await supabase.auth.getUser();
    const deps = createReactionsDeps();
    if (data.user && deps) {
      await ensureProfileFromProvider(
        { id: data.user.id, email: data.user.email ?? null, metadata: data.user.user_metadata ?? {} },
        deps,
      );
    }
  } catch {
    // Without a profile, the visitor is simply asked for a display name.
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
