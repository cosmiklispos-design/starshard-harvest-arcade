// Starshard Harvest — tuning constants. One place for every number the
// world and the renderer agree on, so a balance tweak never needs a hunt.
export const FIELD = { width: 960, height: 640 };
export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'starshard-harvest-best';

// The player's harvester ship.
export const PLAYER = {
  width: 54,
  height: 28,
  y: 578,
  speed: 430,
  fireInterval: 0.17,
  invulnerableSeconds: 2.0,
};

// Player bolts.
export const BOLT = { width: 6, height: 16, speed: 660 };

// Falling star shards the player catches.
export const SHARD = { size: 20, fallSpeed: 95, sway: 34, score: 50 };

// Enemy spikers.
export const SPIKER = { width: 44, height: 36, score: 100 };
export const GUNNER = { width: 52, height: 40, score: 150, shootEvery: 2.1 };
export const PLASMA = { radius: 7, speed: 215 };

// A wave spawns this many spikers, then a short breather with a bonus.
export function waveSize(wave) {
  return 4 + wave * 2;
}
export function waveSpeed(wave) {
  return 62 + wave * 13;
}
export function spawnGap(wave) {
  return Math.max(0.34, 0.78 - wave * 0.05);
}
