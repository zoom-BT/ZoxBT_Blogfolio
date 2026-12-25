import { ERROR_CODES, type ErrorCode, type ReactionsPayload, type Target } from './types';

export type ApiResult<T> = { ok: true; data: T } | { ok: false; code: ErrorCode };

const JSON_HEADERS = { 'content-type': 'application/json' };

function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && (ERROR_CODES as readonly string[]).includes(value);
}

/** Any network failure, non-JSON answer or unknown error counts as "unavailable": the page itself stays intact. */
async function call<T>(f: typeof fetch, path: string, init: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await f(path, init);
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      return { ok: false, code: 'unavailable' };
    }
    if (response.ok) return { ok: true, data: body as T };
    const code = (body as { error?: unknown } | null)?.error;
    return { ok: false, code: isErrorCode(code) ? code : 'unavailable' };
  } catch {
    return { ok: false, code: 'unavailable' };
  }
}

function send(method: string, payload?: unknown): RequestInit {
  return payload === undefined ? { method } : { method, headers: JSON_HEADERS, body: JSON.stringify(payload) };
}

export function fetchReactions(t: Target, f: typeof fetch = fetch): Promise<ApiResult<ReactionsPayload>> {
  const query = new URLSearchParams({ kind: t.kind, slug: t.slug });
  return call(f, `/api/reactions?${query}`, { cache: 'no-store' });
}

export function setLike(
  t: Target,
  liked: boolean,
  f: typeof fetch = fetch,
): Promise<ApiResult<{ likes: { count: number; liked: boolean } }>> {
  return call(f, '/api/likes', send('POST', { kind: t.kind, slug: t.slug, liked }));
}

export function postComment(
  t: Target,
  body: string,
  parentId: number | null,
  f: typeof fetch = fetch,
): Promise<ApiResult<{ id: number }>> {
  return call(f, '/api/comments', send('POST', { kind: t.kind, slug: t.slug, body, parentId }));
}

export function editComment(id: number, body: string, f: typeof fetch = fetch): Promise<ApiResult<{ ok: true }>> {
  return call(f, `/api/comments/${id}`, send('PATCH', { body }));
}

export function deleteComment(id: number, f: typeof fetch = fetch): Promise<ApiResult<{ ok: true }>> {
  return call(f, `/api/comments/${id}`, send('DELETE'));
}

export function saveDisplayName(name: string, f: typeof fetch = fetch): Promise<ApiResult<{ ok: true }>> {
  return call(f, '/api/profile', send('POST', { displayName: name }));
}
