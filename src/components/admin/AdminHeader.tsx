'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import AdminTabs from './AdminTabs';
import NoTrackToggle from './NoTrackToggle';

export default function AdminHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const signOut = async () => {
    setBusy(true);
    await createBrowserSupabase().auth.signOut();
    router.replace('/admin/connexion');
    router.refresh();
  };

  return (
    <header className="border-b border-[var(--border-light)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">{title}</h1>
          {children}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <ThemeToggle />
          <NoTrackToggle />
          <a href="/fr" className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            Voir le site
          </a>
          <button
            type="button"
            onClick={signOut}
            disabled={busy}
            className="rounded-lg border border-[var(--border-light)] px-3 py-1.5 text-sm font-medium transition hover:border-[var(--text-primary)] disabled:opacity-60"
          >
            Se déconnecter
          </button>
        </div>
      </div>
      <AdminTabs />
    </header>
  );
}
