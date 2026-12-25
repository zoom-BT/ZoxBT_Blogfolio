import 'server-only';
import type { User } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';
import { getAdminEmail } from '@/lib/supabase/env';
import { isAdminEmail } from './admin';

/** The signed-in user if it is the admin, otherwise null (also null when Supabase is not configured). */
export async function getAdminUser(): Promise<User | null> {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return isAdminEmail(data.user.email, getAdminEmail()) ? data.user : null;
}

/** For admin pages: returns the admin or redirects to the sign-in page. */
export async function requireAdmin(): Promise<User> {
  const user = await getAdminUser();
  if (!user) redirect('/admin/connexion');
  return user;
}

/** For admin API routes: returns the admin or a 401 response to send back as is. */
export async function requireAdminApi(): Promise<User | Response> {
  const user = await getAdminUser();
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
  return user;
}
