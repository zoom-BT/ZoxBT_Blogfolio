import 'server-only';
import { cookies } from 'next/headers';
import { getAdminUser } from '@/lib/auth/require-admin';
import { createAdminClient } from '@/lib/supabase/admin-client';
import type { TrackDeps } from './handle-track';
import { INTERNAL_SOURCE } from './source';

const NETWORK_LOOKUP_TIMEOUT_MS = 500;

/** Real dependencies of handleTrack, backed by Supabase. Null when Supabase is not configured. */
export function createTrackDeps(): TrackDeps | null {
  const db = createAdminClient();
  if (!db) return null;

  async function readSalt(day: string): Promise<string | null> {
    const { data, error } = await db!.from('daily_salts').select('salt').eq('day', day).maybeSingle();
    if (error) throw error;
    return (data?.salt as string | undefined) ?? null;
  }

  return {
    async isAdminRequest() {
      const store = await cookies();
      if (!store.getAll().some((c) => c.name.startsWith('sb-'))) return false;
      return (await getAdminUser()) !== null;
    },

    async getDailySalt(day) {
      const existing = await readSalt(day);
      if (existing) return existing;

      const salt = crypto.randomUUID() + crypto.randomUUID();
      const { error } = await db.from('daily_salts').upsert({ day, salt }, { onConflict: 'day', ignoreDuplicates: true });
      if (error) throw error;

      const cutoff = new Date(`${day}T00:00:00Z`);
      cutoff.setUTCDate(cutoff.getUTCDate() - 2);
      await db.from('daily_salts').delete().lt('day', cutoff.toISOString().slice(0, 10));

      const stored = await readSalt(day);
      if (!stored) throw new Error('daily salt missing');
      return stored;
    },

    async countRecentEvents(visitorHash, since) {
      const { count, error } = await db
        .from('events')
        .select('id', { count: 'exact', head: true })
        .eq('visitor_hash', visitorHash)
        .gte('created_at', since.toISOString());
      if (error) throw error;
      return count ?? 0;
    },

    async lastSourceToday(visitorHash) {
      const { data, error } = await db
        .from('events')
        .select('source')
        .eq('visitor_hash', visitorHash)
        .neq('source', INTERNAL_SOURCE)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data?.source as string | undefined) ?? null;
    },

    async lookupNetwork(ip) {
      const token = process.env.IPINFO_TOKEN?.trim();
      if (!token || ip === '0.0.0.0') return null;
      try {
        const res = await fetch(`https://api.ipinfo.io/lite/${encodeURIComponent(ip)}?token=${encodeURIComponent(token)}`, {
          signal: AbortSignal.timeout(NETWORK_LOOKUP_TIMEOUT_MS),
          cache: 'no-store',
        });
        if (!res.ok) return null;
        const json = (await res.json()) as { as_name?: unknown };
        return typeof json.as_name === 'string' ? json.as_name.slice(0, 200) : null;
      } catch {
        return null;
      }
    },

    async insertEvent(row) {
      const { error } = await db.from('events').insert(row);
      if (error) throw error;
    },

    async updateEngagement(pageviewId, visitorHash, durationMs, scrollPct) {
      const { error } = await db
        .from('events')
        .update({ duration_ms: durationMs, scroll_pct: scrollPct })
        .eq('pageview_id', pageviewId)
        .eq('visitor_hash', visitorHash)
        .eq('type', 'pageview');
      if (error) throw error;
    },
  };
}
