// A tiny seeded generator (mulberry32) so a screenshot seed always replays
// the same falling pattern: the same seed, the same frame.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from the seeded generator. */
export function range(random, min, max) {
  return min + random() * (max - min);
}
