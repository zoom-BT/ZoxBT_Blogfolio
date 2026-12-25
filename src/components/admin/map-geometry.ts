type Bounds = [[number, number], [number, number]];

/** Zoom presets as [[lonMin, latMin], [lonMax, latMax]]. */
export const ZOOM_BOUNDS: { afrique: Bounds; cameroun: Bounds } = {
  afrique: [
    [-20, -36],
    [55, 38],
  ],
  cameroun: [
    [8, 1.6],
    [16.5, 13.1],
  ],
};

/** Bubble radius in map units: grows with the square root of visitors, shrinks with the zoom factor k. */
export function bubbleRadius(visitors: number, k: number): number {
  return (2 + 1.5 * Math.sqrt(Math.max(0, visitors))) / k;
}

/** Start offset (ms) of each point when the whole period is replayed in durationMs, proportional to its date. */
export function replaySchedule(points: { t: string }[], durationMs: number): number[] {
  if (points.length === 0) return [];
  const times = points.map((p) => new Date(p.t).getTime());
  const first = Math.min(...times);
  const span = Math.max(...times) - first;
  if (span <= 0) return times.map(() => 0);
  return times.map((t) => ((t - first) / span) * durationMs);
}
