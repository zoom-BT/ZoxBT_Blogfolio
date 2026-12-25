import AdminHeader from '@/components/admin/AdminHeader';
import ConfigMissing from '@/components/admin/ConfigMissing';
import { requireAdmin } from '@/lib/auth/require-admin';
import { getSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (!getSupabaseEnv()) return <ConfigMissing />;
  await requireAdmin();

  return (
    <>
      <AdminHeader title="Statistiques" />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <p className="text-[var(--text-secondary)]">Tableau de bord</p>
      </main>
    </>
  );
}
