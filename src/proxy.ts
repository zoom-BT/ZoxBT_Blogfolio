import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseEnv } from '@/lib/supabase/env';

const SIGN_IN_PATH = '/admin/connexion';
const NO_INDEX = 'noindex, nofollow';

/** Refreshes the admin session on /admin and /api/admin, and sends signed-out visitors to the sign-in page. */
export async function proxy(request: NextRequest) {
  const env = getSupabaseEnv();
  let response = NextResponse.next({ request });
  if (!env) {
    response.headers.set('X-Robots-Tag', NO_INDEX);
    return response;
  }

  const supabase = createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/');

  if (isAdminPage && pathname !== SIGN_IN_PATH && !data.user) {
    const url = request.nextUrl.clone();
    url.pathname = SIGN_IN_PATH;
    url.search = '';
    const redirect = NextResponse.redirect(url);
    redirect.headers.set('X-Robots-Tag', NO_INDEX);
    return redirect;
  }

  response.headers.set('X-Robots-Tag', NO_INDEX);
  return response;
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
