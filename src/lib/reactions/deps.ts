import 'server-only';
import { waitUntil } from '@vercel/functions';
import { SITE_CONFIG } from '@/lib/constants';
import { createAdminClient } from '@/lib/supabase/admin-client';
import { getAdminEmail } from '@/lib/supabase/env';
import { createServerSupabase } from '@/lib/supabase/server';
import type { ReactionsDeps } from './handlers';
import { sendMail } from './mailer';
import { publicationTitle } from './publications';
import type { CommentRecord, CommentRow, Kind, Profile } from './types';

interface AuthorColumns {
  display_name: string;
  avatar_url: string | null;
  email: string;
  blocked_at: string | null;
}

interface ThreadRowColumns {
  id: number;
  parent_id: number | null;
  user_id: string;
  body: string;
  created_at: string;
  edited_at: string | null;
  hidden_at: string | null;
  deleted_at: string | null;
  profiles: AuthorColumns;
}

interface RecordColumns {
  id: number;
  kind: Kind;
  slug: string;
  parent_id: number | null;
  user_id: string;
  body: string;
  hidden_at: string | null;
  deleted_at: string | null;
  profiles: { blocked_at: string | null } | null;
}

interface ProfileColumns {
  user_id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  blocked_at: string | null;
}

function toProfile(row: ProfileColumns): Profile {
  return {
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    blockedAt: row.blocked_at,
  };
}

/** Real dependencies of the reactions handlers, backed by Supabase. Null when Supabase is not configured. */
export function createReactionsDeps(): ReactionsDeps | null {
  const db = createAdminClient();
  if (!db) return null;

  return {
    adminEmail: getAdminEmail(),
    siteUrl: SITE_CONFIG.url,
    now: () => new Date(),

    async getSessionUser() {
      const supabase = await createServerSupabase();
      if (!supabase) return null;
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) return null;
      return { id: data.user.id, email: data.user.email ?? null };
    },

    publicationTitle: (kind, slug) => publicationTitle(kind, slug, 'fr'),

    async getProfile(userId) {
      const { data, error } = await db
        .from('profiles')
        .select('user_id, email, display_name, avatar_url, blocked_at')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      return data ? toProfile(data as ProfileColumns) : null;
    },

    async saveProfile(p) {
      const { error } = await db
        .from('profiles')
        .upsert(
          { user_id: p.userId, email: p.email, display_name: p.displayName, avatar_url: p.avatarUrl },
          { onConflict: 'user_id' },
        );
      if (error) throw error;
    },

    async listThread(kind, slug) {
      const { data, error } = await db
        .from('comments')
        .select(
          'id, parent_id, user_id, body, created_at, edited_at, hidden_at, deleted_at, profiles(display_name, avatar_url, email, blocked_at)',
        )
        .eq('kind', kind)
        .eq('slug', slug)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return ((data ?? []) as unknown as ThreadRowColumns[]).map(
        (row): CommentRow => ({
          id: row.id,
          parentId: row.parent_id,
          userId: row.user_id,
          body: row.body,
          createdAt: row.created_at,
          editedAt: row.edited_at,
          hiddenAt: row.hidden_at,
          deletedAt: row.deleted_at,
          author: {
            displayName: row.profiles.display_name,
            avatarUrl: row.profiles.avatar_url,
            email: row.profiles.email,
            blockedAt: row.profiles.blocked_at,
          },
        }),
      );
    },

    async countLikes(kind, slug) {
      const { count, error } = await db
        .from('likes')
        .select('user_id', { count: 'exact', head: true })
        .eq('kind', kind)
        .eq('slug', slug);
      if (error) throw error;
      return count ?? 0;
    },

    async hasLiked(kind, slug, userId) {
      const { count, error } = await db
        .from('likes')
        .select('user_id', { count: 'exact', head: true })
        .eq('kind', kind)
        .eq('slug', slug)
        .eq('user_id', userId);
      if (error) throw error;
      return (count ?? 0) > 0;
    },

    async setLike(kind, slug, userId, liked) {
      const { error } = liked
        ? await db
            .from('likes')
            .upsert({ kind, slug, user_id: userId }, { onConflict: 'kind,slug,user_id', ignoreDuplicates: true })
        : await db.from('likes').delete().eq('kind', kind).eq('slug', slug).eq('user_id', userId);
      if (error) throw error;
    },

    async countCommentsSince(userId, since) {
      const { count, error } = await db
        .from('comments')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', since.toISOString());
      if (error) throw error;
      return count ?? 0;
    },

    async getComment(id) {
      const { data, error } = await db
        .from('comments')
        .select('id, kind, slug, parent_id, user_id, body, hidden_at, deleted_at, profiles(blocked_at)')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const row = data as unknown as RecordColumns;
      const record: CommentRecord = {
        id: row.id,
        kind: row.kind,
        slug: row.slug,
        parentId: row.parent_id,
        userId: row.user_id,
        body: row.body,
        hiddenAt: row.hidden_at,
        deletedAt: row.deleted_at,
        authorBlocked: Boolean(row.profiles?.blocked_at),
      };
      return record;
    },

    async insertComment(c) {
      const { data, error } = await db
        .from('comments')
        .insert({ kind: c.kind, slug: c.slug, parent_id: c.parentId, user_id: c.userId, body: c.body })
        .select('id')
        .single();
      if (error) throw error;
      return { id: (data as { id: number }).id };
    },

    async updateCommentBody(id, body, editedAt) {
      const { error } = await db.from('comments').update({ body, edited_at: editedAt.toISOString() }).eq('id', id);
      if (error) throw error;
    },

    async softDeleteComment(id, deletedAt) {
      const { error } = await db.from('comments').update({ body: '', deleted_at: deletedAt.toISOString() }).eq('id', id);
      if (error) throw error;
    },

    notify(mail) {
      waitUntil(
        sendMail(mail).catch((e: unknown) => {
          console.error('notification email failed', e instanceof Error ? e.message : 'unknown error');
        }),
      );
    },
  };
}
