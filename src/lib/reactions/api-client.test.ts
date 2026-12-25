import { describe, expect, it, vi } from 'vitest';
import { deleteComment, editComment, fetchReactions, postComment, saveDisplayName, setLike } from './api-client';

const target = { kind: 'blog' as const, slug: 'tunezine-ai' };

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('api-client', () => {
  it('renvoie les données d’une réponse réussie, sans cache', async () => {
    const payload = { likes: { count: 1, liked: false }, comments: [], commentCount: 0, viewer: null };
    const f = vi.fn(async () => jsonResponse(200, payload));
    expect(await fetchReactions(target, f)).toEqual({ ok: true, data: payload });
    expect(f).toHaveBeenCalledWith('/api/reactions?kind=blog&slug=tunezine-ai', { cache: 'no-store' });
  });

  it('renvoie le code d’erreur du serveur', async () => {
    const f = vi.fn(async () => jsonResponse(429, { error: 'rate_limited' }));
    expect(await postComment(target, 'x', null, f)).toEqual({ ok: false, code: 'rate_limited' });
  });

  it('traite une panne comme une indisponibilité', async () => {
    const html = vi.fn(async () => new Response('<html>Bad gateway</html>', { status: 503 }));
    expect(await fetchReactions(target, html)).toEqual({ ok: false, code: 'unavailable' });
    const offline = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(await fetchReactions(target, offline)).toEqual({ ok: false, code: 'unavailable' });
    const unknown = vi.fn(async () => jsonResponse(500, { error: 'boom' }));
    expect(await fetchReactions(target, unknown)).toEqual({ ok: false, code: 'unavailable' });
  });

  it('envoie l’état voulu du like', async () => {
    const f = vi.fn(async () => jsonResponse(200, { likes: { count: 2, liked: true } }));
    await setLike(target, true, f);
    expect(f).toHaveBeenCalledWith('/api/likes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'blog', slug: 'tunezine-ai', liked: true }),
    });
  });

  it('appelle les bonnes routes pour commenter, modifier, supprimer et nommer', async () => {
    const f = vi.fn<typeof fetch>(async () => jsonResponse(200, { ok: true }));
    await postComment(target, 'Bonjour', 4, f);
    await editComment(12, 'Corrigé', f);
    await deleteComment(12, f);
    await saveDisplayName('Awa', f);
    expect(f.mock.calls.map((call) => [call[0], call[1]?.method, call[1]?.body])).toEqual([
      ['/api/comments', 'POST', JSON.stringify({ kind: 'blog', slug: 'tunezine-ai', body: 'Bonjour', parentId: 4 })],
      ['/api/comments/12', 'PATCH', JSON.stringify({ body: 'Corrigé' })],
      ['/api/comments/12', 'DELETE', undefined],
      ['/api/profile', 'POST', JSON.stringify({ displayName: 'Awa' })],
    ]);
  });
});
