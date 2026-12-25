import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import ConfigMissing from '@/components/admin/ConfigMissing';
import LoginForm from '@/components/admin/LoginForm';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { getAdminUser } from '@/lib/auth/require-admin';
import { getSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Connexion' };

export default async function ConnexionPage() {
  if (!getSupabaseEnv()) return <ConfigMissing />;
  if (await getAdminUser()) redirect('/admin');

  return (
    <main className="relative flex min-h-screen items-center justify-center px-6">
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>
      <LoginForm />
    </main>
  );
}
