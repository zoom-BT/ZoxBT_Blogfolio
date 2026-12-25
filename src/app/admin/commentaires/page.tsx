import type { Metadata } from 'next';
import Link from 'next/link';
import AdminHeader from '@/components/admin/AdminHeader';
import CommentModeration from '@/components/admin/CommentModeration';
import ConfigMissing from '@/components/admin/ConfigMissing';
import KpiCards, { formatCount } from '@/components/admin/KpiCards';
import { UNREACHABLE_MESSAGE } from '@/lib/analytics/labels';
import { isAdminEmail } from '@/lib/auth/admin';
import { requireAdmin } from '@/lib/auth/require-admin';
import { buildAdminList, isMissingTable, parseAdminFilter, topLiked, type AdminState } from '@/lib/reactions/admin-list';
import { getAdminComments, getAllLikes } from '@/lib/reactions/admin-queries';
import { publicationTitle } from '@/lib/reactions/publications';
import type { Kind } from '@/lib/reactions/types';
import { getAdminEmail, getSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Commentaires' };

const MISSING_TABLES_MESSAGE =
  "Les tables des commentaires n'existent pas encore. Exécutez supabase/migrations/003_comments_likes.sql dans le SQL Editor de Supabase (étape 5 de docs/setup/commentaires-et-likes.md), puis rechargez la page.";

const STATE_LABEL: Record<AdminState, string> = {
  visible: 'Visible',
  masque: 'Masqué',
  auteur_bloque: 'Auteur bloqué',
  supprime: 'Supprimé par son auteur',
};

const STATE_CLASS: Record<AdminState, string> = {
  visible: 'border-[var(--accent-success)] text-[var(--accent-success)]',
  masque: 'border-[var(--accent-warning)] text-[var(--accent-warning)]',
  auteur_bloque: 'border-[var(--accent-danger)] text-[var(--accent-danger)]',
  supprime: 'border-[var(--border-medium)] text-[var(--text-secondary)]',
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Douala' });
}

export default async function CommentsAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!getSupabaseEnv()) return <ConfigMissing />;
  await requireAdmin();

  const filter = parseAdminFilter((await searchParams).filtre);
  const adminEmail = getAdminEmail();
  const title = (kind: Kind, slug: string) => publicationTitle(kind, slug);

  let data;
  let failure = UNREACHABLE_MESSAGE;
  try {
    const [rows, likes] = await Promise.all([getAdminComments(), getAllLikes()]);
    const all = buildAdminList(rows, title, 'tous');
    data = {
      items: filter === 'tous' ? all : buildAdminList(rows, title, filter),
      visible: all.filter((item) => item.state === 'visible').length,
      moderated: all.filter((item) => item.state === 'masque' || item.state === 'auteur_bloque').length,
      likes: likes.length,
      top: topLiked(likes, title),
    };
  } catch (error) {
    if (isMissingTable(error)) failure = MISSING_TABLES_MESSAGE;
    else console.error(error);
    data = null;
  }

  const chip = (value: 'tous' | 'masques', label: string) => (
    <Link
      href={value === 'tous' ? '/admin/commentaires' : '/admin/commentaires?filtre=masques'}
      aria-current={filter === value ? 'page' : undefined}
      className={`rounded-full border px-3 py-1 text-sm transition ${
        filter === value
          ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--text-inverse)]'
          : 'border-[var(--border-light)] hover:border-[var(--text-primary)]'
      }`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <AdminHeader title="Commentaires" />
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {!data ? (
          <p role="alert" className="rounded-xl border border-[var(--accent-warning)] p-4 text-sm">
            {failure}
          </p>
        ) : (
          <>
            <KpiCards
              items={[
                { label: 'Commentaires visibles', value: formatCount(data.visible) },
                { label: 'Masqués ou auteur bloqué', value: formatCount(data.moderated) },
                { label: 'Likes', value: formatCount(data.likes) },
              ]}
            />

            <section className="rounded-xl border border-[var(--border-light)] p-4">
              <h2 className="text-sm font-semibold">Publications les plus likées</h2>
              {data.top.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--text-secondary)]">Aucun like pour le moment.</p>
              ) : (
                <ol className="mt-3 space-y-2">
                  {data.top.map((item) => (
                    <li key={item.link} className="flex items-baseline justify-between gap-4 text-sm">
                      <a href={item.link} target="_blank" rel="noreferrer" className="truncate hover:underline">
                        {item.title}
                      </a>
                      <span className="tabular-nums text-[var(--text-secondary)]">{formatCount(item.likes)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section>
              <div className="flex flex-wrap items-center gap-2">
                {chip('tous', 'Tous')}
                {chip('masques', 'Masqués ou auteur bloqué')}
              </div>

              {data.items.length === 0 ? (
                <p className="mt-4 text-sm text-[var(--text-secondary)]">
                  {filter === 'tous' ? 'Aucun commentaire pour le moment.' : 'Rien de masqué.'}
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {data.items.map((item) => (
                    <li key={item.id} className="rounded-xl border border-[var(--border-light)] p-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="font-semibold">{item.authorName}</span>
                        <a href={`mailto:${item.authorEmail}`} className="text-[var(--text-secondary)] hover:underline">
                          {item.authorEmail}
                        </a>
                        <span className={`rounded-full border px-2 py-0.5 text-xs ${STATE_CLASS[item.state]}`}>{STATE_LABEL[item.state]}</span>
                        {item.authorBlocked && item.state !== 'auteur_bloque' && (
                          <span className={`rounded-full border px-2 py-0.5 text-xs ${STATE_CLASS.auteur_bloque}`}>Auteur bloqué</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {formatDate(item.createdAt)} · {item.isReply ? 'Réponse sur ' : ''}
                        <a href={item.link} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-[var(--text-primary)]">
                          {item.title}
                        </a>
                        {item.replies > 0 && ` · ${item.replies} réponse${item.replies > 1 ? 's' : ''}`}
                      </p>
                      {item.body === null ? (
                        <p className="mt-2 text-sm italic text-[var(--text-secondary)]">Texte effacé par son auteur.</p>
                      ) : (
                        <p className="mt-2 whitespace-pre-line break-words text-sm">{item.body}</p>
                      )}
                      <CommentModeration
                        id={item.id}
                        userId={item.userId}
                        state={item.state}
                        authorBlocked={item.authorBlocked}
                        authorIsOwner={isAdminEmail(item.authorEmail, adminEmail)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
