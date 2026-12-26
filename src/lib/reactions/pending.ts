import type { Target } from './types';

/**
 * What a signed-out visitor was doing when the sign-in dialog opened, kept in sessionStorage so that
 * it survives the round trip to Google. Read once, then removed. Not used to follow anyone.
 */
export const PENDING_KEY = 'blogfolio-reactions-pending';
export const PENDING_MAX_AGE_MS = 1_800_000;

export type PendingAction = { type: 'like' } | { type: 'comment'; body: string; parentId: number | null };

interface Stored {
  kind: string;
  slug: string;
  savedAt: number;
  action: PendingAction;
}

function isPendingAction(value: unknown): value is PendingAction {
  if (!value || typeof value !== 'object') return false;
  const action = value as Record<string, unknown>;
  if (action.type === 'like') return true;
  return (
    action.type === 'comment' &&
    typeof action.body === 'string' &&
    (action.parentId === null || typeof action.parentId === 'number')
  );
}

export function savePendingAction(storage: Pick<Storage, 'setItem'>, target: Target, action: PendingAction, now: number): void {
  try {
    const stored: Stored = { kind: target.kind, slug: target.slug, savedAt: now, action };
    storage.setItem(PENDING_KEY, JSON.stringify(stored));
  } catch {
    // Storage full or disabled: the visitor will simply repeat the action after signing in.
  }
}

export function takePendingAction(
  storage: Pick<Storage, 'getItem' | 'removeItem'>,
  target: Target,
  now: number,
): PendingAction | null {
  try {
    const raw = storage.getItem(PENDING_KEY);
    if (raw === null) return null;
    storage.removeItem(PENDING_KEY);
    const stored = JSON.parse(raw) as Partial<Stored>;
    if (stored.kind !== target.kind || stored.slug !== target.slug) return null;
    if (typeof stored.savedAt !== 'number' || now - stored.savedAt > PENDING_MAX_AGE_MS) return null;
    return isPendingAction(stored.action) ? stored.action : null;
  } catch {
    return null;
  }
}

/**
 * The sign-in dialog closed. Dismissed by the visitor: forget what was waiting, so it never fires later by
 * surprise (Supabase reports SIGNED_IN each time the tab comes back, which reloads the block).
 */
export function settlePendingOnClose(storage: Pick<Storage, 'removeItem'>, reason: 'dismissed' | 'done'): void {
  if (reason !== 'dismissed') return;
  try {
    storage.removeItem(PENDING_KEY);
  } catch {
    // Storage disabled: nothing was saved either.
  }
}
