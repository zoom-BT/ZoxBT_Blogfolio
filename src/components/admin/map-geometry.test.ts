import { describe, expect, it } from 'vitest';
import { bubbleRadius, replaySchedule } from './map-geometry';

describe('bubbleRadius', () => {
  it('grandit avec la racine des visites et se réduit avec le zoom', () => {
    expect(bubbleRadius(0, 1)).toBe(2);
    expect(bubbleRadius(100, 1)).toBe(17);
    expect(bubbleRadius(100, 2)).toBe(8.5);
  });
});

describe('replaySchedule', () => {
  it('répartit les points selon leur date', () => {
    expect(
      replaySchedule(
        [{ t: '2026-12-01T00:00:00Z' }, { t: '2026-12-02T00:00:00Z' }, { t: '2026-12-03T00:00:00Z' }],
        12000,
      ),
    ).toEqual([0, 6000, 12000]);
  });

  it('un point → [0], aucun → []', () => {
    expect(replaySchedule([{ t: '2026-12-01T00:00:00Z' }], 12000)).toEqual([0]);
    expect(replaySchedule([], 12000)).toEqual([]);
  });
});
