export interface SupabaseEnv {
  url: string;
  publishableKey: string;
  secretKey: string;
}

const DEFAULT_ADMIN_EMAIL = 'tchoutzine@gmail.com';

type Env = Record<string, string | undefined>;

/** Supabase settings, or null when any of the three variables is missing (tracking and admin then stay off). */
export function getSupabaseEnv(env: Env = process.env): SupabaseEnv | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const secretKey = env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !publishableKey || !secretKey) return null;
  return { url, publishableKey, secretKey };
}

export function getAdminEmail(env: Env = process.env): string {
  return (env.ADMIN_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL).toLowerCase();
}
