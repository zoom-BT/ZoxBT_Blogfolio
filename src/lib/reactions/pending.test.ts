import { describe, expect, it } from 'vitest';
import { PENDING_KEY, PENDING_MAX_AGE_MS, savePendingAction, settlePendingOnClose, takePendingAction } from './pending';

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

const target = { kind: 'blog' as const, slug: 'tunezine-ai' };
const T0 = 1_000_000;

describe('action en attente', () => {
  it('retrouve l’action sur la même publication', () => {
    const storage = memoryStorage();
    savePendingAction(storage, target, { type: 'comment', body: 'Bonjour', parentId: 3 }, T0);
    expect(takePendingAction(storage, target, T0 + 1000)).toEqual({ type: 'comment', body: 'Bonjour', parentId: 3 });
  });

  it('ignore une action posée sur une autre publication', () => {
    const storage = memoryStorage();
    savePendingAction(storage, target, { type: 'like' }, T0);
    expect(takePendingAction(storage, { kind: 'research', slug: 'tunezine-ai' }, T0)).toBeNull();
  });

  it('oublie une action de plus de 30 minutes', () => {
    const storage = memoryStorage();
    savePendingAction(storage, target, { type: 'like' }, T0);
    expect(takePendingAction(storage, target, T0 + PENDING_MAX_AGE_MS)).toEqual({ type: 'like' });
    savePendingAction(storage, target, { type: 'like' }, T0);
    expect(takePendingAction(storage, target, T0 + PENDING_MAX_AGE_MS + 1)).toBeNull();
  });

  it('ne sert l’action qu’une fois', () => {
    const storage = memoryStorage();
    savePendingAction(storage, target, { type: 'like' }, T0);
    takePendingAction(storage, target, T0);
    expect(takePendingAction(storage, target, T0)).toBeNull();
    expect(storage.items.has(PENDING_KEY)).toBe(false);
  });

  it('résiste à un contenu illisible', () => {
    const storage = memoryStorage();
    storage.setItem(PENDING_KEY, '{oups');
    expect(takePendingAction(storage, target, T0)).toBeNull();
    storage.setItem(PENDING_KEY, JSON.stringify({ kind: 'blog', slug: 'tunezine-ai', savedAt: T0, action: { type: 'x' } }));
    expect(takePendingAction(storage, target, T0)).toBeNull();
  });
});

describe('fermeture de la fenêtre de connexion', () => {
  it('oublie l’action quand le visiteur ferme la fenêtre lui-même', () => {
    const storage = memoryStorage();
    savePendingAction(storage, target, { type: 'like' }, T0);
    settlePendingOnClose(storage, 'dismissed');
    expect(takePendingAction(storage, target, T0)).toBeNull();
  });

  it('garde l’action quand la connexion a abouti', () => {
    const storage = memoryStorage();
    savePendingAction(storage, target, { type: 'like' }, T0);
    settlePendingOnClose(storage, 'done');
    expect(takePendingAction(storage, target, T0)).toEqual({ type: 'like' });
  });
});
