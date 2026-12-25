import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin-client';
import type { AdminCommentRow } from './admin-list';
import type { Kind } from './types';

const PAGE = 1000;

interface AdminCommentColumns {
  id: number;
  kind: Kind;
  slug: string;
  parent_id: number | null;
  body: string;
  created_at: string;
  edited_at: string | null;
  hidden_at: string | null;
  deleted_at: string | null;
  user_id: string;
  profiles: { display_name: string; email: string; blocked_at: string | null } | null;
}

function client(): SupabaseClient {
  const supabase = createAdminClient();
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
}

/** The 1000 most recent comments, deleted and hidden ones included, with their author. */
export async function getAdminComments(): Promise<AdminCommentRow[]> {
  const { data, error } = await client()
    .from('comments')
    .select('id, kind, slug, parent_id, body, created_at, edited_at, hidden_at, deleted_at, user_id, profiles(display_name, email, blocked_at)')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(PAGE)
    .returns<AdminCommentColumns[]>();
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    kind: row.kind,
    slug: row.slug,
    parentId: row.parent_id,
    body: row.body,
    createdAt: row.created_at,
    editedAt: row.edited_at,
    hiddenAt: row.hidden_at,
    deletedAt: row.deleted_at,
    userId: row.user_id,
    author: {
      displayName: row.profiles?.display_name ?? '?',
      email: row.profiles?.email ?? '',
      blockedAt: row.profiles?.blocked_at ?? null,
    },
  }));
}

/** Every like, read in pages of 1000 (the API's limit per request). */
export async function getAllLikes(): Promise<{ kind: Kind; slug: string }[]> {
  const supabase = client();
  const likes: { kind: Kind; slug: string }[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('likes')
      .select('kind, slug')
      .order('created_at', { ascending: true })
      .order('user_id', { ascending: true })
      .range(from, from + PAGE - 1)
      .returns<{ kind: Kind; slug: string }[]>();
    if (error) throw error;
    likes.push(...(data ?? []));
    if (!data || data.length < PAGE) return likes;
  }
}

/** False when the comment does not exist. */
export async function setCommentHidden(id: number, hidden: boolean): Promise<boolean> {
  const { data, error } = await client()
    .from('comments')
    .update({ hidden_at: hidden ? new Date().toISOString() : null })
    .eq('id', id)
    .select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** Deletes the comment for good; its replies go with it (on delete cascade). */
export async function deleteCommentForever(id: number): Promise<boolean> {
  const { data, error } = await client().from('comments').delete().eq('id', id).select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

export async function setUserBlocked(userId: string, blocked: boolean): Promise<boolean> {
  const { data, error } = await client()
    .from('profiles')
    .update({ blocked_at: blocked ? new Date().toISOString() : null })
    .eq('user_id', userId)
    .select('user_id');
  if (error) throw error;
  return (data ?? []).length > 0;
}
