import { describe, expect, it } from 'vitest';
import { buildAdminList, isMissingTable, parseAdminFilter, topLiked, type AdminCommentRow } from './admin-list';
import type { Kind } from './types';

function row(over: Partial<AdminCommentRow> & { id: number }): AdminCommentRow {
  return {
    kind: 'blog',
    slug: 'tunezine-ai',
    parentId: null,
    body: `texte ${over.id}`,
    createdAt: `2026-12-2${over.id}T10:00:00.000Z`,
    editedAt: null,
    hiddenAt: null,
    deletedAt: null,
    userId: 'u1',
    author: { displayName: 'Awa', email: 'awa@example.com', blockedAt: null },
    ...over,
  };
}

const titles: Record<string, string> = { 'blog/tunezine-ai': 'TCHOUTZIFY', 'research/grokking-noise-dynamics': 'Grokking' };
const title = (kind: Kind, slug: string) => titles[`${kind}/${slug}`] ?? null;

describe('buildAdminList', () => {
  it('trie du plus récent au plus ancien, avec titre et lien', () => {
    const list = buildAdminList([row({ id: 1 }), row({ id: 3 }), row({ id: 2, kind: 'research', slug: 'grokking-noise-dynamics' })], title, 'tous');
    expect(list.map((item) => item.id)).toEqual([3, 2, 1]);
    expect(list[1]).toMatchObject({ title: 'Grokking', link: '/fr/research/grokking-noise-dynamics#commentaire-2' });
    expect(list[0]).toMatchObject({ title: 'TCHOUTZIFY', link: '/fr/blog/tunezine-ai#commentaire-3', authorName: 'Awa', authorEmail: 'awa@example.com' });
  });

  it('reprend le slug quand la publication n’existe plus', () => {
    const [item] = buildAdminList([row({ id: 1, slug: 'ancien-article' })], title, 'tous');
    expect(item.title).toBe('ancien-article');
  });

  it('donne l’état de chaque commentaire, la suppression en premier', () => {
    const blocked = { displayName: 'Bob', email: 'bob@example.com', blockedAt: '2026-12-25T00:00:00Z' };
    const list = buildAdminList(
      [
        row({ id: 1 }),
        row({ id: 2, hiddenAt: '2026-12-25T00:00:00Z' }),
        row({ id: 3, author: blocked, userId: 'u2' }),
        row({ id: 4, deletedAt: '2026-12-25T00:00:00Z', hiddenAt: '2026-12-25T00:00:00Z', body: '' }),
        row({ id: 5, hiddenAt: '2026-12-25T00:00:00Z', author: blocked, userId: 'u2' }),
      ],
      title,
      'tous',
    );
    const byId = Object.fromEntries(list.map((item) => [item.id, item]));
    expect(byId[1]).toMatchObject({ state: 'visible', body: 'texte 1', authorBlocked: false });
    expect(byId[2].state).toBe('masque');
    expect(byId[3]).toMatchObject({ state: 'auteur_bloque', authorBlocked: true });
    expect(byId[4]).toMatchObject({ state: 'supprime', body: null });
    expect(byId[5].state).toBe('masque');
  });

  it('compte les réponses et repère les réponses', () => {
    const list = buildAdminList([row({ id: 1 }), row({ id: 2, parentId: 1 }), row({ id: 3, parentId: 1 }), row({ id: 4 })], title, 'tous');
    const byId = Object.fromEntries(list.map((item) => [item.id, item]));
    expect(byId[1]).toMatchObject({ replies: 2, isReply: false });
    expect(byId[2]).toMatchObject({ replies: 0, isReply: true });
    expect(byId[4].replies).toBe(0);
  });

  it('filtre les commentaires masqués ou d’auteurs bloqués', () => {
    const blocked = { displayName: 'Bob', email: 'bob@example.com', blockedAt: '2026-12-25T00:00:00Z' };
    const list = buildAdminList(
      [row({ id: 1 }), row({ id: 2, hiddenAt: '2026-12-25T00:00:00Z' }), row({ id: 3, author: blocked }), row({ id: 4, deletedAt: '2026-12-25T00:00:00Z', body: '' })],
      title,
      'masques',
    );
    expect(list.map((item) => item.id)).toEqual([3, 2]);
  });
});

describe('parseAdminFilter', () => {
  it('ne reconnaît que « masques »', () => {
    expect(parseAdminFilter('masques')).toBe('masques');
    expect(parseAdminFilter('tous')).toBe('tous');
    expect(parseAdminFilter(undefined)).toBe('tous');
    expect(parseAdminFilter(['masques'])).toBe('tous');
    expect(parseAdminFilter('MASQUES')).toBe('tous');
  });
});

describe('topLiked', () => {
  it('regroupe par publication, trie et coupe', () => {
    const likes = [
      { kind: 'blog' as const, slug: 'tunezine-ai' },
      { kind: 'research' as const, slug: 'grokking-noise-dynamics' },
      { kind: 'blog' as const, slug: 'tunezine-ai' },
      { kind: 'blog' as const, slug: 'ancien-article' },
      { kind: 'research' as const, slug: 'grokking-noise-dynamics' },
      { kind: 'blog' as const, slug: 'tunezine-ai' },
    ];
    expect(topLiked(likes, title)).toEqual([
      { title: 'TCHOUTZIFY', link: '/fr/blog/tunezine-ai', likes: 3 },
      { title: 'Grokking', link: '/fr/research/grokking-noise-dynamics', likes: 2 },
      { title: 'ancien-article', link: '/fr/blog/ancien-article', likes: 1 },
    ]);
    expect(topLiked(likes, title, 2)).toHaveLength(2);
  });
});

describe('isMissingTable', () => {
  it('reconnaît une table pas encore créée', () => {
    expect(isMissingTable({ code: 'PGRST205', message: "Could not find the table 'public.comments' in the schema cache" })).toBe(true);
    expect(isMissingTable({ code: '42P01', message: 'relation "public.likes" does not exist' })).toBe(true);
  });

  it('laisse passer les autres erreurs', () => {
    expect(isMissingTable({ code: 'PGRST301' })).toBe(false);
    expect(isMissingTable(new TypeError('fetch failed'))).toBe(false);
    expect(isMissingTable(null)).toBe(false);
  });
});
