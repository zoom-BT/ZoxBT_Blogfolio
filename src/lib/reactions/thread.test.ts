import { describe, expect, it } from 'vitest';
import { buildThread } from './thread';
import type { CommentRow } from './types';

const ADMIN = 'tchoutzine@gmail.com';
const AWA = 'u-awa';
const OWNER = 'u-owner';

function row(id: number, overrides: Partial<CommentRow> = {}): CommentRow {
  return {
    id,
    parentId: null,
    userId: AWA,
    body: `texte ${id}`,
    createdAt: `2026-12-2${id}T10:00:00.000Z`,
    editedAt: null,
    hiddenAt: null,
    deletedAt: null,
    author: { displayName: 'Awa', avatarUrl: null, email: 'a@x.com', blockedAt: null },
    ...overrides,
  };
}

const owner = { displayName: 'Balbino', avatarUrl: 'https://lh3.googleusercontent.com/o', email: ADMIN, blockedAt: null };

describe('buildThread', () => {
  it('range les commentaires du plus ancien au plus récent et les réponses sous leur parent', () => {
    const rows = [row(3, { parentId: 1, userId: OWNER, author: owner }), row(2), row(1)];
    const { comments, count } = buildThread(rows, { viewerId: null, adminEmail: ADMIN });
    expect(comments.map((c) => c.id)).toEqual([1, 2]);
    expect(comments[0].replies.map((r) => r.id)).toEqual([3]);
    expect(comments[1].replies).toEqual([]);
    expect(count).toBe(3);
  });

  it('marque l’auteur, mes commentaires et les modifiés', () => {
    const rows = [row(1, { editedAt: '2026-12-21T11:00:00.000Z' }), row(2, { userId: OWNER, author: owner })];
    const { comments } = buildThread(rows, { viewerId: AWA, adminEmail: ADMIN });
    expect(comments[0]).toMatchObject({ mine: true, edited: true, author: { name: 'Awa', isOwner: false } });
    expect(comments[1]).toMatchObject({
      mine: false,
      edited: false,
      author: { name: 'Balbino', avatarUrl: 'https://lh3.googleusercontent.com/o', isOwner: true },
    });
  });

  it('ne laisse passer aucune adresse email ni aucun identifiant de compte', () => {
    const rows = [row(1), row(2, { parentId: 1, userId: OWNER, author: owner })];
    const text = JSON.stringify(buildThread(rows, { viewerId: AWA, adminEmail: ADMIN }));
    expect(text).not.toContain('a@x.com');
    expect(text).not.toContain(ADMIN);
    expect(text).not.toContain(AWA);
    expect(text).not.toContain(OWNER);
  });

  it('retire un commentaire masqué avec ses réponses', () => {
    const rows = [row(1, { hiddenAt: '2026-12-22T00:00:00.000Z' }), row(2, { parentId: 1, userId: OWNER, author: owner })];
    expect(buildThread(rows, { viewerId: null, adminEmail: ADMIN })).toEqual({ comments: [], count: 0 });
  });

  it('retire les commentaires d’un auteur bloqué, et les réponses posées dessous', () => {
    const blocked = { displayName: 'Troll', avatarUrl: null, email: 't@x.com', blockedAt: '2026-12-22T00:00:00.000Z' };
    const rows = [
      row(1, { userId: 'u-troll', author: blocked }),
      row(2, { parentId: 1 }),
      row(3),
      row(4, { parentId: 3, userId: 'u-troll', author: blocked }),
    ];
    const { comments, count } = buildThread(rows, { viewerId: null, adminEmail: ADMIN });
    expect(comments.map((c) => c.id)).toEqual([3]);
    expect(comments[0].replies).toEqual([]);
    expect(count).toBe(1);
  });

  it('retire un commentaire supprimé sans réponse visible', () => {
    const rows = [row(1, { deletedAt: '2026-12-22T00:00:00.000Z', body: '' })];
    expect(buildThread(rows, { viewerId: AWA, adminEmail: ADMIN })).toEqual({ comments: [], count: 0 });
  });

  it('garde la mention « supprimé » quand une réponse visible en dépend', () => {
    const rows = [row(1, { deletedAt: '2026-12-22T00:00:00.000Z', body: '' }), row(2, { parentId: 1, userId: OWNER, author: owner })];
    const { comments, count } = buildThread(rows, { viewerId: AWA, adminEmail: ADMIN });
    expect(comments).toHaveLength(1);
    expect(comments[0]).toMatchObject({ id: 1, deleted: true, body: null, author: null, mine: false });
    expect(comments[0].replies.map((r) => r.id)).toEqual([2]);
    expect(count).toBe(1);
  });

  it('retire une réponse supprimée', () => {
    const rows = [row(1), row(2, { parentId: 1, deletedAt: '2026-12-22T00:00:00.000Z', body: '' })];
    const { comments, count } = buildThread(rows, { viewerId: null, adminEmail: ADMIN });
    expect(comments[0].replies).toEqual([]);
    expect(count).toBe(1);
  });
});
