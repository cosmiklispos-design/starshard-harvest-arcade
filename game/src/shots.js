// The screenshot scenes behind ?shot=start|play|action|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (stay under the lowest threat, chase the
// nearest shard when it is safe, fire all the time), so the frame is what a
// real game looks like and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const ACTION_SECONDS = 38;
const END_LIMIT_SECONDS = 600;
/** How far ahead, in seconds, the autopilot checks a move: the play scenes
 * only dodge a threat that is about to land, so they stay under the lowest
 * enemy and shoot it down; the end scene looks barely ahead, so it is
 * caught out once the waves speed up, as a hurried player is. */
const HORIZON_PLAY = 0.45;
const HORIZON_END = 0.3;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];

/** Seconds until moving in `direction` (-1, 0, 1) runs the ship into a
 * threat, simulating the ship's own movement over that time; Infinity when
 * it never does. */
function dangerAt(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * PLAYER.speed * t));
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      const y = enemy.y + enemy.vy * t;
      if (y + enemy.height > player.y && y < player.y + player.height && enemy.x < x + player.width + 8 && enemy.x + enemy.width > x - 8) return t;
    }
    for (const orb of state.plasma) {
      const y = orb.y + orb.vy * t;
      if (y + orb.radius > player.y && y - orb.radius < player.y + player.height && Math.abs(orb.x - (x + player.width / 2)) < player.width / 2 + orb.radius) return t;
    }
  }
  return Infinity;
}

/** Steer under the lowest enemy and shoot it; chase a shard only while no
 * enemy is close enough to matter. Dodge only a threat about to land. */
function autopilot(state, horizon) {
  const player = state.player;
  const centre = player.x + player.width / 2;
  let lowest = null;
  for (const enemy of state.enemies) {
    if (!enemy.dead && (lowest === null || enemy.y > lowest.y)) lowest = enemy;
  }
  const threatNear = lowest !== null && lowest.y > 240;
  let wanted = 0;
  if (!threatNear) {
    let shard = null;
    for (const item of state.shards) {
      if (!item.dead && (shard === null || item.y > shard.y)) shard = item;
    }
    if (shard) wanted = shard.x > centre + 10 ? 1 : shard.x < centre - 10 ? -1 : 0;
  }
  if (wanted === 0 && lowest) {
    const target = lowest.x + lowest.width / 2;
    wanted = target > centre + 8 ? 1 : target < centre - 8 ? -1 : 0;
  }
  let best = wanted;
  let bestTime = dangerAt(state, wanted, horizon);
  for (const direction of DIRECTIONS) {
    if (direction === wanted) continue;
    const time = dangerAt(state, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play, action or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'action' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'action' ? ACTION_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let i = 0; i < seconds / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, horizon), true, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
