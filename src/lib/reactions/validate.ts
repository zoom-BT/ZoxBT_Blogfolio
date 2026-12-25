import { BODY_MAX, KINDS, NAME_MAX, NAME_MIN, RESERVED_NAMES, type Kind, type Target } from './types';

const SLUG_PATTERN = /^[a-z0-9-]{1,200}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function codePointLength(text: string): number {
  return Array.from(text).length;
}

function field(body: unknown, key: string): unknown {
  return body !== null && typeof body === 'object' ? (body as Record<string, unknown>)[key] : undefined;
}

/** Lowercase, without accents: 'Tchoutzïne' and 'tchoutzine' compare equal. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function parseTarget(kind: unknown, slug: unknown): Target | null {
  if (typeof kind !== 'string' || !(KINDS as readonly string[]).includes(kind)) return null;
  if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug)) return null;
  return { kind: kind as Kind, slug };
}

/** The comment text without surrounding spaces, or null when empty or longer than BODY_MAX characters. */
export function parseCommentBody(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  const length = codePointLength(text);
  return length >= 1 && length <= BODY_MAX ? text : null;
}

export function parseDisplayName(
  raw: unknown,
  isOwner: boolean,
): { ok: true; name: string } | { ok: false; error: 'invalid_name' | 'reserved_name' } {
  if (typeof raw !== 'string') return { ok: false, error: 'invalid_name' };
  const name = raw.trim().replace(/\s+/g, ' ');
  const length = codePointLength(name);
  if (length < NAME_MIN || length > NAME_MAX || name.includes('@')) return { ok: false, error: 'invalid_name' };
  if (!isOwner) {
    const folded = fold(name);
    if (RESERVED_NAMES.some((reserved) => folded.includes(reserved))) return { ok: false, error: 'reserved_name' };
  }
  return { ok: true, name };
}

export function parseCommentId(raw: unknown): number | null {
  let value: number;
  if (typeof raw === 'number') value = raw;
  else if (typeof raw === 'string' && /^[1-9][0-9]*$/.test(raw)) value = Number(raw);
  else return null;
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function parseUserId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const id = raw.toLowerCase();
  return UUID_PATTERN.test(id) ? id : null;
}

export function parseModerationAction(body: unknown): 'masquer' | 'reafficher' | null {
  const action = field(body, 'action');
  return action === 'masquer' || action === 'reafficher' ? action : null;
}

export function parseBlockedFlag(body: unknown): boolean | null {
  const blocked = field(body, 'blocked');
  return typeof blocked === 'boolean' ? blocked : null;
}
