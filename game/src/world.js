// The world: everything that moves, spawns, collides and scores. The
// renderer only paints this state; the input only steers it. Fixed-step,
// seeded, and deterministic: the same seed and the same steering replay
// the same game, which is what the screenshot scenes rely on.
import { BOLT, FIELD, GUNNER, LIVES, PLASMA, PLAYER, SHARD, SPIKER, spawnGap, waveSize, waveSpeed } from './config.js';
import { range } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_PICKUP = 8;

export const KIND_DART = 'dart';
export const KIND_WEAVER = 'weaver';
export const KIND_GUNNER = 'gunner';

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      score: 0,
      lives: LIVES,
      wave: 1,
      combo: 0,
      comboTimer: 0,
      player: { x: FIELD.width / 2 - PLAYER.width / 2, y: PLAYER.y, width: PLAYER.width, height: PLAYER.height, fireIn: 0, invulnerableIn: 0 },
      bolts: [],
      enemies: [],
      plasma: [],
      shards: [],
      particles: [],
      stars: makeStars(),
      spawnLeft: 0,
      spawnIn: 0.6,
      shardIn: 1.2,
      waveBannerIn: 0,
      time: 0,
      kills: 0,
      caught: 0,
    };
  }

  // Three parallax star layers, fixed at reset so a screenshot is stable.
  function makeStars() {
    const stars = [];
    for (let layer = 0; layer < 3; layer += 1) {
      const count = 26 + layer * 14;
      for (let i = 0; i < count; i += 1) {
        stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, layer, size: 1 + layer * 0.7, twinkle: random() * Math.PI * 2 });
      }
    }
    return stars;
  }

  function startWave() {
    state.spawnLeft = waveSize(state.wave);
    state.spawnIn = 0.5;
    state.waveBannerIn = 1.6;
  }

  function spawnEnemy() {
    const roll = random();
    const kind = state.wave >= 3 && roll < 0.22 ? KIND_GUNNER : roll < 0.55 ? KIND_WEAVER : KIND_DART;
    const base = waveSpeed(state.wave) * range(random, 0.85, 1.25);
    const size = kind === KIND_GUNNER ? GUNNER : SPIKER;
    state.enemies.push({
      kind,
      x: range(random, 20, FIELD.width - size.width - 20),
      y: -size.height - 4,
      width: size.width,
      height: size.height,
      vy: kind === KIND_GUNNER ? base * 0.55 : base,
      vx: kind === KIND_WEAVER ? range(random, 40, 90) * (random() < 0.5 ? -1 : 1) : 0,
      phase: random() * Math.PI * 2,
      hp: kind === KIND_GUNNER ? 3 : 1,
      shootIn: range(random, 1.2, 2.4),
      score: kind === KIND_GUNNER ? GUNNER.score : SPIKER.score,
    });
  }

  function spawnShard() {
    state.shards.push({
      x: range(random, 30, FIELD.width - 30),
      y: -SHARD.size,
      size: SHARD.size,
      vy: SHARD.fallSpeed * range(random, 0.85, 1.2),
      phase: random() * Math.PI * 2,
      spin: 0,
    });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = range(random, speed * 0.3, speed);
      state.particles.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, life: range(random, 0.35, 0.7), max: 0.7, color, size: range(random, 2, 4.5) });
    }
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function addScore(base) {
    const multiplier = 1 + Math.min(state.combo, 20) * 0.1;
    state.score += Math.round(base * multiplier);
  }

  function loseLife() {
    state.lives -= 1;
    state.combo = 0;
    state.player.invulnerableIn = PLAYER.invulnerableSeconds;
    burst(state.player.x + PLAYER.width / 2, state.player.y + PLAYER.height / 2, '#ff5d5d', 26, 260);
    if (state.lives <= 0) return EVENT_OVER;
    return EVENT_HIT;
  }

  /** Advance the world one fixed step. `steer` is -1/0/1, `firing` shoots. */
  function step(dt, steer, firing, demo) {
    const events = stepWorld(dt, steer, firing, demo);
    return events;
  }

  function stepWorld(dt, steer, firing, demo) {
    let events = 0;
    state.time += dt;
    const player = state.player;

    // The starfield drifts down slowly, faster on the near layer.
    for (const star of state.stars) {
      star.y += (6 + star.layer * 10) * dt;
      star.twinkle += dt * 2;
      if (star.y > FIELD.height) {
        star.y = -2;
        star.x = random() * FIELD.width;
      }
    }
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.waveBannerIn > 0) state.waveBannerIn -= dt;
    if (player.invulnerableIn > 0) player.invulnerableIn -= dt;

    // Steering: keyboard wins, the mouse target steers toward the pointer.
    if (steer !== 0) {
      player.x = Math.min(FIELD.width - PLAYER.width, Math.max(0, player.x + steer * PLAYER.speed * dt));
    }
    if (player.fireIn > 0) player.fireIn -= dt;
    if (firing && player.fireIn <= 0) {
      player.fireIn = PLAYER.fireInterval;
      state.bolts.push({ x: player.x + PLAYER.width / 2 - BOLT.width / 2, y: player.y - BOLT.height, width: BOLT.width, height: BOLT.height, vy: -BOLT.speed });
    }

    // Spawning.
    if (state.spawnLeft > 0) {
      state.spawnIn -= dt;
      if (state.spawnIn <= 0) {
        state.spawnIn = spawnGap(state.wave);
        state.spawnLeft -= 1;
        spawnEnemy();
      }
    }
    state.shardIn -= dt;
    if (state.shardIn <= 0) {
      state.shardIn = range(random, 1.3, 2.1);
      spawnShard();
    }

    // Bolts rise and leave the field.
    for (const bolt of state.bolts) bolt.y += bolt.vy * dt;
    state.bolts = state.bolts.filter((b) => b.y + b.height > -8);

    // Enemies descend; weavers sway, gunners shoot.
    for (const enemy of state.enemies) {
      enemy.y += enemy.vy * dt;
      enemy.phase += dt * 2.4;
      if (enemy.kind === KIND_WEAVER) {
        enemy.x += Math.sin(enemy.phase) * enemy.vx * dt;
        enemy.x = Math.min(FIELD.width - enemy.width, Math.max(0, enemy.x));
      }
      if (enemy.kind === KIND_GUNNER) {
        enemy.shootIn -= dt;
        if (enemy.shootIn <= 0) {
          enemy.shootIn = GUNNER.shootEvery * range(random, 0.85, 1.2);
          state.plasma.push({ x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height, radius: PLASMA.radius, vy: PLASMA.speed });
        }
      }
    }

    // Plasma orbs drift down.
    for (const orb of state.plasma) orb.y += orb.vy * dt;
    state.plasma = state.plasma.filter((o) => o.y - o.radius < FIELD.height + 8);

    // Shards fall and sway.
    for (const shard of state.shards) {
      shard.y += shard.vy * dt;
      shard.phase += dt * 2;
      shard.spin += dt * 3;
      shard.x += Math.sin(shard.phase) * SHARD.sway * dt;
    }
    state.shards = state.shards.filter((s) => s.y < FIELD.height + SHARD.size);

    // Bolt hits an enemy.
    for (const bolt of state.bolts) {
      if (bolt.dead) continue;
      for (const enemy of state.enemies) {
        if (enemy.dead || !overlaps(bolt, enemy)) continue;
        bolt.dead = true;
        enemy.hp -= 1;
        burst(bolt.x + BOLT.width / 2, bolt.y, '#35f0ff', 5, 120);
        if (enemy.hp <= 0) {
          enemy.dead = true;
          state.kills += 1;
          state.combo += 1;
          state.comboTimer = 4;
          addScore(enemy.score);
          burst(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, enemy.kind === KIND_GUNNER ? '#ff3df0' : '#ffd23d', 18, 220);
        }
        break;
      }
    }
    state.bolts = state.bolts.filter((b) => !b.dead);
    state.enemies = state.enemies.filter((e) => !e.dead);

    // An enemy that slips past the bottom costs a life — unless this is the
    // ambient title demo, where it simply drifts away.
    for (const enemy of state.enemies) {
      if (enemy.y > FIELD.height + 10) {
        enemy.dead = true;
        if (!demo && player.invulnerableIn <= 0) events |= loseLife();
      }
    }
    state.enemies = state.enemies.filter((e) => !e.dead);
    if (events & EVENT_OVER) return events;

    // Plasma or the enemy itself hits the ship (never in the title demo).
    if (!demo && player.invulnerableIn <= 0) {
      for (const orb of state.plasma) {
        const cx = Math.min(Math.max(orb.x, player.x), player.x + PLAYER.width);
        const cy = Math.min(Math.max(orb.y, player.y), player.y + PLAYER.height);
        if ((orb.x - cx) ** 2 + (orb.y - cy) ** 2 < orb.radius * orb.radius) {
          orb.dead = true;
          events |= loseLife();
          break;
        }
      }
      state.plasma = state.plasma.filter((o) => !o.dead);
      if (!(events & EVENT_OVER)) {
        for (const enemy of state.enemies) {
          if (overlaps(player, enemy)) {
            enemy.dead = true;
            burst(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff5d5d', 18, 220);
            events |= loseLife();
            break;
          }
        }
        state.enemies = state.enemies.filter((e) => !e.dead);
      }
      if (events & EVENT_OVER) return events;
    }

    // Catching a shard: score, combo, a chime.
    for (const shard of state.shards) {
      if (shard.dead) continue;
      const box = { x: shard.x - shard.size / 2, y: shard.y - shard.size / 2, width: shard.size, height: shard.size };
      if (overlaps(player, box)) {
        shard.dead = true;
        state.caught += 1;
        state.combo += 1;
        state.comboTimer = 4;
        addScore(SHARD.score);
        burst(shard.x, shard.y, '#5dff8f', 10, 160);
        events |= EVENT_PICKUP;
      }
    }
    state.shards = state.shards.filter((s) => !s.dead);

    // The wave is clear: bonus, next wave, fresh spawns. In the title demo
    // the waves just loop forever at wave 1.
    if (state.spawnLeft === 0 && state.enemies.length === 0 && state.lives > 0) {
      if (demo) {
        state.wave = 1;
        startWave();
        return events;
      }
      const bonus = 100 * state.wave;
      state.score += bonus;
      state.wave += 1;
      events |= EVENT_WAVE;
      startWave();
    }
    return events;
  }

  return {
    state,
    reset() {
      Object.assign(state, freshState());
      startWave();
    },
    step,
  };
}
