import { describe, expect, it, vi } from 'vitest';
import {
  ensureProfileFromProvider,
  handleCreateComment,
  handleDeleteComment,
  handleEditComment,
  handleGetReactions,
  handleSaveProfile,
  handleSetLike,
  type ReactionsDeps,
  type SessionUser,
} from './handlers';
import type { CommentRecord, CommentRow, Profile } from './types';

const ADMIN = 'tchoutzine@gmail.com';
const NOW = new Date('2026-12-26T12:00:00.000Z');
const SLUG = 'introduction-nlp-langues-africaines';
const AWA: SessionUser = { id: 'u1', email: 'awa@x.com' };
const OWNER: SessionUser = { id: 'owner', email: ADMIN };

const awaProfile: Profile = { userId: 'u1', email: 'awa@x.com', displayName: 'Awa', avatarUrl: null, blockedAt: null };
const ownerProfile: Profile = { userId: 'owner', email: ADMIN, displayName: 'Balbino', avatarUrl: null, blockedAt: null };

function record(id: number, overrides: Partial<CommentRecord> = {}): CommentRecord {
  return {
    id,
    kind: 'blog',
    slug: SLUG,
    parentId: null,
    userId: 'u1',
    body: `texte ${id}`,
    hiddenAt: null,
    deletedAt: null,
    authorBlocked: false,
    ...overrides,
  };
}

const threadRow: CommentRow = {
  id: 1,
  parentId: null,
  userId: 'u1',
  body: 'Bonjour',
  createdAt: '2026-12-25T10:00:00.000Z',
  editedAt: null,
  hiddenAt: null,
  deletedAt: null,
  author: { displayName: 'Awa', avatarUrl: null, email: 'awa@x.com', blockedAt: null },
};

function makeDeps(user: SessionUser | null = AWA, profile: Profile | null = awaProfile) {
  const profiles = new Map<string, Profile>();
  if (profile) profiles.set(profile.userId, profile);
  if (user?.id === 'owner' && !profiles.has('owner')) profiles.set('owner', ownerProfile);
  const deps = {
    adminEmail: ADMIN,
    siteUrl: 'https://zoxbt.is-a.dev',
    now: () => NOW,
    getSessionUser: vi.fn(async () => user),
    publicationTitle: vi.fn((kind: string, slug: string) =>
      kind === 'blog' && slug === SLUG ? 'Introduction au NLP' : null,
    ),
    getProfile: vi.fn(async (id: string) => profiles.get(id) ?? null),
    saveProfile: vi.fn(async () => {}),
    listThread: vi.fn(async () => [threadRow]),
    countLikes: vi.fn(async () => 3),
    hasLiked: vi.fn(async () => true),
    setLike: vi.fn(async () => {}),
    countCommentsSince: vi.fn(async () => 0),
    getComment: vi.fn(async (id: number) => (id === 1 ? record(1) : null)),
    insertComment: vi.fn(async () => ({ id: 77 })),
    updateCommentBody: vi.fn(async () => {}),
    softDeleteComment: vi.fn(async () => {}),
    notify: vi.fn(),
  } satisfies ReactionsDeps;
  return deps;
}

const newComment = { kind: 'blog', slug: SLUG, body: '  Très clair  ' };

describe('handleGetReactions', () => {
  it('refuse une rubrique ou un slug invalide', async () => {
    expect(await handleGetReactions({ kind: 'x', slug: SLUG }, makeDeps())).toEqual({ status: 400, body: { error: 'bad_request' } });
    expect((await handleGetReactions({ kind: 'blog', slug: null }, makeDeps())).status).toBe(400);
  });

  it('répond 404 pour une publication inexistante', async () => {
    expect(await handleGetReactions({ kind: 'blog', slug: 'nlp' }, makeDeps())).toEqual({ status: 404, body: { error: 'not_found' } });
  });

  it('sert un visiteur déconnecté sans chercher ses likes', async () => {
    const deps = makeDeps(null);
    const result = await handleGetReactions({ kind: 'blog', slug: SLUG }, deps);
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ likes: { count: 3, liked: false }, commentCount: 1, viewer: null });
    expect(deps.hasLiked).not.toHaveBeenCalled();
  });

  it('décrit le visiteur connecté', async () => {
    const result = await handleGetReactions({ kind: 'blog', slug: SLUG }, makeDeps());
    expect(result.body).toMatchObject({
      likes: { count: 3, liked: true },
      viewer: { needsProfile: false, displayName: 'Awa', isOwner: false, blocked: false },
    });
  });

  it('signale un compte sans profil', async () => {
    const result = await handleGetReactions({ kind: 'blog', slug: SLUG }, makeDeps(AWA, null));
    expect(result.body).toMatchObject({ viewer: { needsProfile: true, displayName: null } });
  });

  it('traite une session illisible comme une visite déconnectée', async () => {
    const deps = makeDeps();
    deps.getSessionUser.mockRejectedValue(new Error('jwt'));
    const result = await handleGetReactions({ kind: 'blog', slug: SLUG }, deps);
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ viewer: null });
  });

  it('répond 503 quand la base ne répond pas', async () => {
    const deps = makeDeps();
    deps.listThread.mockRejectedValue(new Error('paused'));
    expect(await handleGetReactions({ kind: 'blog', slug: SLUG }, deps)).toEqual({ status: 503, body: { error: 'unavailable' } });
  });

  it('n’envoie jamais d’adresse email', async () => {
    const result = await handleGetReactions({ kind: 'blog', slug: SLUG }, makeDeps());
    expect(JSON.stringify(result.body)).not.toContain('awa@x.com');
  });
});

describe('handleSetLike', () => {
  const body = { kind: 'blog', slug: SLUG, liked: true };

  it('exige une session, un profil et un compte non bloqué', async () => {
    expect(await handleSetLike(body, makeDeps(null))).toEqual({ status: 401, body: { error: 'unauthorized' } });
    expect(await handleSetLike(body, makeDeps(AWA, null))).toEqual({ status: 409, body: { error: 'profile_required' } });
    expect(await handleSetLike(body, makeDeps(AWA, { ...awaProfile, blockedAt: '2026-12-20T00:00:00Z' }))).toEqual({
      status: 403,
      body: { error: 'blocked' },
    });
  });

  it('transmet l’état demandé sans jamais basculer', async () => {
    const deps = makeDeps();
    await handleSetLike(body, deps);
    const result = await handleSetLike(body, deps);
    expect(deps.setLike).toHaveBeenCalledTimes(2);
    expect(deps.setLike).toHaveBeenNthCalledWith(1, 'blog', SLUG, 'u1', true);
    expect(deps.setLike).toHaveBeenNthCalledWith(2, 'blog', SLUG, 'u1', true);
    expect(result).toEqual({ status: 200, body: { likes: { count: 3, liked: true } } });
  });

  it('refuse un état absent ou non booléen, et une publication inexistante', async () => {
    expect((await handleSetLike({ kind: 'blog', slug: SLUG }, makeDeps())).status).toBe(400);
    expect((await handleSetLike({ ...body, liked: 'oui' }, makeDeps())).status).toBe(400);
    expect((await handleSetLike({ ...body, slug: 'nlp' }, makeDeps())).status).toBe(404);
  });
});

describe('handleCreateComment', () => {
  it('suit l’ordre des contrôles', async () => {
    expect((await handleCreateComment(newComment, makeDeps(null))).body).toEqual({ error: 'unauthorized' });
    expect((await handleCreateComment(newComment, makeDeps(AWA, null))).body).toEqual({ error: 'profile_required' });
    expect(
      (await handleCreateComment({ ...newComment, slug: 'nlp', body: '' }, makeDeps(AWA, { ...awaProfile, blockedAt: 'x' })))
        .body,
    ).toEqual({ error: 'blocked' });
    expect((await handleCreateComment({ ...newComment, slug: 'nlp', body: '' }, makeDeps())).body).toEqual({ error: 'not_found' });
    expect((await handleCreateComment({ ...newComment, body: ' ', parentId: 999 }, makeDeps())).body).toEqual({
      error: 'invalid_body',
    });
    const deps = makeDeps();
    deps.countCommentsSince.mockResolvedValue(99);
    expect((await handleCreateComment({ ...newComment, parentId: 999 }, deps)).body).toEqual({ error: 'invalid_parent' });
    expect((await handleCreateComment(newComment, deps)).body).toEqual({ error: 'rate_limited' });
  });

  it('refuse toute réponse fabriquée', async () => {
    const parents: Record<number, CommentRecord> = {
      2: record(2, { parentId: 1 }),
      3: record(3, { slug: 'tunezine-ai' }),
      4: record(4, { kind: 'research' }),
      5: record(5, { hiddenAt: '2026-12-25T00:00:00Z' }),
      6: record(6, { deletedAt: '2026-12-25T00:00:00Z' }),
      7: record(7, { authorBlocked: true }),
    };
    for (const parentId of [2, 3, 4, 5, 6, 7, 404]) {
      const deps = makeDeps();
      deps.getComment.mockImplementation(async (id: number) => parents[id] ?? null);
      expect(await handleCreateComment({ ...newComment, parentId }, deps)).toEqual({ status: 400, body: { error: 'invalid_parent' } });
      expect(deps.insertComment).not.toHaveBeenCalled();
    }
    expect((await handleCreateComment({ ...newComment, parentId: 'abc' }, makeDeps())).body).toEqual({ error: 'invalid_parent' });
  });

  it('limite à 5 commentaires par 10 minutes et 30 par 24 heures', async () => {
    const short = makeDeps();
    short.countCommentsSince.mockResolvedValueOnce(5);
    expect((await handleCreateComment(newComment, short)).status).toBe(429);
    expect(short.countCommentsSince).toHaveBeenCalledWith('u1', new Date(NOW.getTime() - 600_000));

    const day = makeDeps();
    day.countCommentsSince.mockResolvedValueOnce(4).mockResolvedValueOnce(30);
    expect((await handleCreateComment(newComment, day)).status).toBe(429);
    expect(day.countCommentsSince).toHaveBeenLastCalledWith('u1', new Date(NOW.getTime() - 86_400_000));
  });

  it('n’applique pas de limite à Balbino et ne lui envoie pas d’email', async () => {
    const deps = makeDeps(OWNER, ownerProfile);
    deps.countCommentsSince.mockResolvedValue(50);
    expect(await handleCreateComment(newComment, deps)).toEqual({ status: 200, body: { id: 77 } });
    expect(deps.countCommentsSince).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('enregistre le texte nettoyé et prévient Balbino', async () => {
    const deps = makeDeps();
    expect(await handleCreateComment(newComment, deps)).toEqual({ status: 200, body: { id: 77 } });
    expect(deps.insertComment).toHaveBeenCalledWith({ kind: 'blog', slug: SLUG, parentId: null, userId: 'u1', body: 'Très clair' });
    expect(deps.notify).toHaveBeenCalledTimes(1);
    const mail = deps.notify.mock.calls[0][0];
    expect(mail.to).toBe(ADMIN);
    expect(mail.subject).toBe('Nouveau commentaire sur « Introduction au NLP »');
    expect(mail.text).toContain('#commentaire-77');
  });

  it('cite le commentaire d’origine pour une réponse', async () => {
    const deps = makeDeps();
    await handleCreateComment({ ...newComment, parentId: 1 }, deps);
    expect(deps.insertComment).toHaveBeenCalledWith(expect.objectContaining({ parentId: 1 }));
    expect(deps.notify.mock.calls[0][0].subject).toBe('Nouvelle réponse sur « Introduction au NLP »');
  });

  it('garde le commentaire si l’email échoue', async () => {
    const deps = makeDeps();
    deps.notify.mockImplementation(() => {
      throw new Error('smtp');
    });
    expect(await handleCreateComment(newComment, deps)).toEqual({ status: 200, body: { id: 77 } });
  });

  it('répond 503 quand l’écriture échoue', async () => {
    const deps = makeDeps();
    deps.insertComment.mockRejectedValue(new Error('paused'));
    expect(await handleCreateComment(newComment, deps)).toEqual({ status: 503, body: { error: 'unavailable' } });
  });
});

describe('handleEditComment', () => {
  it('refuse ce qui n’est pas le sien ou n’existe plus', async () => {
    expect((await handleEditComment('abc', { body: 'x' }, makeDeps())).status).toBe(404);
    expect((await handleEditComment('1', { body: 'x' }, makeDeps(null))).status).toBe(401);

    const other = makeDeps();
    other.getComment.mockResolvedValue(record(1, { userId: 'someone' }));
    expect(await handleEditComment('1', { body: 'x' }, other)).toEqual({ status: 403, body: { error: 'forbidden' } });

    for (const gone of [{ hiddenAt: 'x' }, { deletedAt: 'x' }]) {
      const deps = makeDeps();
      deps.getComment.mockResolvedValue(record(1, gone));
      expect((await handleEditComment('1', { body: 'x' }, deps)).status).toBe(404);
    }
  });

  it('refuse un compte bloqué et un texte vide', async () => {
    expect((await handleEditComment('1', { body: 'x' }, makeDeps(AWA, { ...awaProfile, blockedAt: 'x' }))).body).toEqual({
      error: 'blocked',
    });
    expect((await handleEditComment('1', { body: '  ' }, makeDeps())).body).toEqual({ error: 'invalid_body' });
  });

  it('enregistre le nouveau texte avec la date de modification', async () => {
    const deps = makeDeps();
    expect(await handleEditComment('1', { body: ' Corrigé ' }, deps)).toEqual({ status: 200, body: { ok: true } });
    expect(deps.updateCommentBody).toHaveBeenCalledWith(1, 'Corrigé', NOW);
  });
});

describe('handleDeleteComment', () => {
  it('refuse le commentaire d’un autre et un commentaire déjà supprimé', async () => {
    const other = makeDeps();
    other.getComment.mockResolvedValue(record(1, { userId: 'someone' }));
    expect((await handleDeleteComment('1', other)).status).toBe(403);

    const gone = makeDeps();
    gone.getComment.mockResolvedValue(record(1, { deletedAt: 'x' }));
    expect((await handleDeleteComment('1', gone)).status).toBe(404);
  });

  it('supprime son propre commentaire', async () => {
    const deps = makeDeps();
    expect(await handleDeleteComment('1', deps)).toEqual({ status: 200, body: { ok: true } });
    expect(deps.softDeleteComment).toHaveBeenCalledWith(1, NOW);
  });
});

describe('handleSaveProfile', () => {
  it('refuse un nom réservé, sauf à Balbino', async () => {
    expect(await handleSaveProfile({ displayName: 'Balbino' }, makeDeps())).toEqual({ status: 400, body: { error: 'reserved_name' } });
    const owner = makeDeps(OWNER, ownerProfile);
    expect((await handleSaveProfile({ displayName: 'Balbino' }, owner)).status).toBe(200);
  });

  it('garde la photo d’un profil Google existant', async () => {
    const deps = makeDeps(AWA, { ...awaProfile, avatarUrl: 'https://lh3.googleusercontent.com/a' });
    await handleSaveProfile({ displayName: 'Awa N.' }, deps);
    expect(deps.saveProfile).toHaveBeenCalledWith({
      userId: 'u1',
      email: 'awa@x.com',
      displayName: 'Awa N.',
      avatarUrl: 'https://lh3.googleusercontent.com/a',
    });
  });

  it('crée un profil email sans photo', async () => {
    const deps = makeDeps(AWA, null);
    expect(await handleSaveProfile({ displayName: 'Awa' }, deps)).toEqual({ status: 200, body: { ok: true } });
    expect(deps.saveProfile).toHaveBeenCalledWith({ userId: 'u1', email: 'awa@x.com', displayName: 'Awa', avatarUrl: null });
  });

  it('exige une session', async () => {
    expect((await handleSaveProfile({ displayName: 'Awa' }, makeDeps(null))).status).toBe(401);
  });
});

describe('ensureProfileFromProvider', () => {
  const google = { ...AWA, metadata: { full_name: 'Awa Ndiaye', avatar_url: 'https://lh3.googleusercontent.com/a' } };

  it('ne touche pas à un profil existant', async () => {
    const deps = makeDeps();
    await ensureProfileFromProvider(google, deps);
    expect(deps.saveProfile).not.toHaveBeenCalled();
  });

  it('crée le profil avec le nom et la photo Google', async () => {
    const deps = makeDeps(AWA, null);
    await ensureProfileFromProvider(google, deps);
    expect(deps.saveProfile).toHaveBeenCalledWith({
      userId: 'u1',
      email: 'awa@x.com',
      displayName: 'Awa Ndiaye',
      avatarUrl: 'https://lh3.googleusercontent.com/a',
    });
  });

  it('laisse le visiteur choisir son nom quand le nom Google est réservé', async () => {
    const deps = makeDeps(AWA, null);
    await ensureProfileFromProvider({ ...AWA, metadata: { full_name: 'Balbino fan' } }, deps);
    expect(deps.saveProfile).not.toHaveBeenCalled();
  });
});
