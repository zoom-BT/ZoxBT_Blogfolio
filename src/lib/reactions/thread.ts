import { isAdminEmail } from '@/lib/auth/admin';
import type { CommentRow, PublicComment } from './types';

function byDate(a: CommentRow, b: CommentRow): number {
  return Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id - b.id;
}

/** Hidden by the owner, or written by a blocked account: gone for everyone, with its replies. */
function isRemoved(row: CommentRow): boolean {
  return row.hiddenAt !== null || row.author.blockedAt !== null;
}

function isVisible(row: CommentRow): boolean {
  return !isRemoved(row) && row.deletedAt === null;
}

/**
 * The thread as visitors see it: top-level comments oldest first, one level of replies under each.
 * A deleted comment stays as "Comment deleted" only while one of its replies is still visible.
 * `count` counts the visible comments and replies, not those placeholders.
 */
export function buildThread(
  rows: CommentRow[],
  opts: { viewerId: string | null; adminEmail: string },
): { comments: PublicComment[]; count: number } {
  const sorted = [...rows].sort(byDate);
  const repliesByParent = new Map<number, CommentRow[]>();
  for (const row of sorted) {
    if (row.parentId === null || !isVisible(row)) continue;
    const list = repliesByParent.get(row.parentId) ?? [];
    list.push(row);
    repliesByParent.set(row.parentId, list);
  }

  const toPublic = (row: CommentRow, replies: PublicComment[]): PublicComment => ({
    id: row.id,
    parentId: row.parentId,
    deleted: false,
    body: row.body,
    author: {
      name: row.author.displayName,
      avatarUrl: row.author.avatarUrl,
      isOwner: isAdminEmail(row.author.email, opts.adminEmail),
    },
    createdAt: row.createdAt,
    edited: row.editedAt !== null,
    mine: opts.viewerId !== null && row.userId === opts.viewerId,
    replies,
  });

  const comments: PublicComment[] = [];
  let count = 0;
  for (const row of sorted) {
    if (row.parentId !== null || isRemoved(row)) continue;
    const replies = (repliesByParent.get(row.id) ?? []).map((reply) => toPublic(reply, []));
    if (row.deletedAt !== null) {
      if (replies.length === 0) continue;
      comments.push({ ...toPublic(row, replies), deleted: true, body: null, author: null, edited: false, mine: false });
    } else {
      comments.push(toPublic(row, replies));
      count += 1;
    }
    count += replies.length;
  }
  return { comments, count };
}
