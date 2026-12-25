'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UNREACHABLE_MESSAGE } from '@/lib/analytics/labels';
import type { AdminState } from '@/lib/reactions/admin-list';

const button =
  'rounded-lg border border-[var(--border-light)] px-3 py-1 text-xs font-medium transition hover:border-[var(--text-primary)] disabled:opacity-50';

const ERRORS: Record<number, string> = {
  401: 'Session expirée. Reconnectez-vous.',
  404: "Ce commentaire ou ce compte n'existe plus. Rechargez la page.",
};

export default function CommentModeration({
  id,
  userId,
  state,
  authorBlocked,
  authorIsOwner,
}: {
  id: number;
  userId: string;
  state: AdminState;
  authorBlocked: boolean;
  authorIsOwner: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (url: string, method: 'PATCH' | 'DELETE', payload?: unknown) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(url, {
        method,
        ...(payload === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }),
      });
      if (!response.ok) {
        setError(ERRORS[response.status] ?? UNREACHABLE_MESSAGE);
        return;
      }
      setConfirming(false);
      router.refresh();
    } catch {
      setError(UNREACHABLE_MESSAGE);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        {state !== 'supprime' &&
          (state === 'masque' ? (
            <button type="button" className={button} disabled={busy} onClick={() => run(`/api/admin/comments/${id}`, 'PATCH', { action: 'reafficher' })}>
              Réafficher
            </button>
          ) : (
            <button type="button" className={button} disabled={busy} onClick={() => run(`/api/admin/comments/${id}`, 'PATCH', { action: 'masquer' })}>
              Masquer
            </button>
          ))}
        {!confirming && (
          <button type="button" className={button} disabled={busy} onClick={() => setConfirming(true)}>
            Supprimer
          </button>
        )}
        {!authorIsOwner && (
          <button
            type="button"
            className={button}
            disabled={busy}
            onClick={() => run(`/api/admin/users/${userId}`, 'PATCH', { blocked: !authorBlocked })}
          >
            {authorBlocked ? "Débloquer l'auteur" : "Bloquer l'auteur"}
          </button>
        )}
      </div>
      {confirming && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span>Supprimer définitivement ce commentaire, réponses comprises ?</span>
          <button
            type="button"
            className={`${button} border-[var(--accent-danger)] text-[var(--accent-danger)]`}
            disabled={busy}
            onClick={() => run(`/api/admin/comments/${id}`, 'DELETE')}
          >
            Oui, supprimer
          </button>
          <button type="button" className={button} disabled={busy} onClick={() => setConfirming(false)}>
            Annuler
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-[var(--accent-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
