import { NAME_MAX } from './types';
import { parseDisplayName } from './validate';

const FALLBACK_PATH = '/fr';

/**
 * Where to send a visitor back after Google sign-in: a path of this site only.
 * Rejects '//host', '/\host', schemes, whitespace and control characters (browsers drop tabs and
 * newlines, so '/\t/evil.com' would become '//evil.com').
 */
export function safeNextPath(raw: string | null): string {
  if (!raw || !/^\/[^/\\]/.test(raw)) return FALLBACK_PATH;
  if (/[\s\\\u0000-\u001f\u007f]/.test(raw)) return FALLBACK_PATH;
  return raw;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

/** Display name and photo taken from a Google account, or null when the visitor must choose a name. */
export function profileFromProvider(
  meta: Record<string, unknown>,
  isOwner: boolean,
): { displayName: string; avatarUrl: string | null } | null {
  const rawName = text(meta.full_name) ?? text(meta.name);
  if (!rawName) return null;
  const cut = Array.from(rawName.trim().replace(/\s+/g, ' ')).slice(0, NAME_MAX).join('').trim();
  const parsed = parseDisplayName(cut, isOwner);
  if (!parsed.ok) return null;

  const rawAvatar = text(meta.avatar_url) ?? text(meta.picture);
  const avatarUrl = rawAvatar && rawAvatar.startsWith('https://') ? rawAvatar : null;
  return { displayName: parsed.name, avatarUrl };
}
