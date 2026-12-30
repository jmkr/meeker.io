// Jet's muzzle lightens a touch each year until 2036. Set to false to keep him young.
export const jetAges = true;

// The clock affects materials only. No storage, timers or network requests.
export function patina(year) {
  return Math.max(0, Math.min(1, (year - 2026) / 10));
}

export function quality(width, height, ratio, compact = false) {
  const pixels = Math.max(1, width * height);
  const limit = budget => Math.min(ratio, 2, Math.sqrt(budget / pixels));
  return {
    still: limit(compact ? 2300000 : 5200000),
    motion: limit(compact ? 1200000 : 2300000)
  };
}

// Always trace the *actual* resting surface. A lower-resolution texture
// would eventually replace sharp wood grain as the blend reaches 100%.
export function traceSize(canvas) {
  const {width, height} = canvas;
  return {width, height, strips: width * height > 2300000 ? 4 : 2};
}
