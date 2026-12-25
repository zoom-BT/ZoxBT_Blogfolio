import { publicationPath, type Kind } from './types';

export type AdminFilter = 'tous' | 'masques';
export type AdminState = 'visible' | 'masque' | 'auteur_bloque' | 'supprime';

export interface AdminCommentRow {
  id: number;
  kind: Kind;
  slug: string;
  parentId: number | null;
  body: string;
  createdAt: string;
  editedAt: string | null;
  hiddenAt: string | null;
  deletedAt: string | null;
  userId: string;
  author: { displayName: string; email: string; blockedAt: string | null };
}

export interface AdminCommentItem {
  id: number;
  createdAt: string;
  title: string;
  link: string;
  isReply: boolean;
  authorName: string;
  authorEmail: string;
  userId: string;
  authorBlocked: boolean;
  body: string | null;
  state: AdminState;
  replies: number;
}

type TitleOf = (kind: Kind, slug: string) => string | null;

export function parseAdminFilter(raw: unknown): AdminFilter {
  return raw === 'masques' ? 'masques' : 'tous';
}

function stateOf(row: AdminCommentRow): AdminState {
  if (row.deletedAt) return 'supprime';
  if (row.hiddenAt) return 'masque';
  if (row.author.blockedAt) return 'auteur_bloque';
  return 'visible';
}

function newestFirst(a: { createdAt: string; id: number }, b: { createdAt: string; id: number }): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  return b.id - a.id;
}

/** The admin's moderation list: every comment, newest first, with its state; 'masques' keeps what visitors no longer see. */
export function buildAdminList(rows: AdminCommentRow[], title: TitleOf, filter: AdminFilter): AdminCommentItem[] {
  const replies = new Map<number, number>();
  for (const row of rows) {
    if (row.parentId !== null) replies.set(row.parentId, (replies.get(row.parentId) ?? 0) + 1);
  }

  return rows
    .map((row): AdminCommentItem => {
      const state = stateOf(row);
      return {
        id: row.id,
        createdAt: row.createdAt,
        title: title(row.kind, row.slug) ?? row.slug,
        link: `${publicationPath(row.kind, row.slug, 'fr')}#commentaire-${row.id}`,
        isReply: row.parentId !== null,
        authorName: row.author.displayName,
        authorEmail: row.author.email,
        userId: row.userId,
        authorBlocked: row.author.blockedAt !== null,
        body: state === 'supprime' ? null : row.body,
        state,
        replies: replies.get(row.id) ?? 0,
      };
    })
    .filter((item) => filter === 'tous' || item.state === 'masque' || item.state === 'auteur_bloque')
    .sort(newestFirst);
}

/** Most liked publications, most likes first. */
export function topLiked(
  likes: { kind: Kind; slug: string }[],
  title: TitleOf,
  limit = 10,
): { title: string; link: string; likes: number }[] {
  const counts = new Map<string, { kind: Kind; slug: string; likes: number }>();
  for (const like of likes) {
    const key = `${like.kind}/${like.slug}`;
    const entry = counts.get(key) ?? { kind: like.kind, slug: like.slug, likes: 0 };
    entry.likes += 1;
    counts.set(key, entry);
  }
  return [...counts.values()]
    .sort((a, b) => b.likes - a.likes || a.slug.localeCompare(b.slug))
    .slice(0, limit)
    .map((entry) => ({
      title: title(entry.kind, entry.slug) ?? entry.slug,
      link: publicationPath(entry.kind, entry.slug, 'fr'),
      likes: entry.likes,
    }));
}

/** True when Supabase says a table does not exist yet: migration 003 has not been run. */
export function isMissingTable(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === 'PGRST205' || code === '42P01';
}
