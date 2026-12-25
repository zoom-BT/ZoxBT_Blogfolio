import { describe, expect, it } from 'vitest';
import { dayKey, visitorHash } from './hash';

describe('visitorHash', () => {
  it('mêmes entrées → même empreinte hexadécimale de 64 caractères', async () => {
    const a = await visitorHash('s1', '41.202.207.1', 'UA');
    const b = await visitorHash('s1', '41.202.207.1', 'UA');
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it('sel différent → empreinte différente', async () => {
    const a = await visitorHash('s1', '41.202.207.1', 'UA');
    const b = await visitorHash('s2', '41.202.207.1', 'UA');
    expect(a).not.toBe(b);
  });
});

describe('dayKey', () => {
  it('date UTC au format AAAA-MM-JJ', () => {
    expect(dayKey(new Date('2026-12-25T23:30:00Z'))).toBe('2026-12-25');
  });
});
