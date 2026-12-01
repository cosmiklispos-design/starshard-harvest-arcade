// The renderer: one canvas, one neon look. Every screen paints the same
// HUD — score across the top, hearts in the top-left corner, the wave in
// the top-right — so any screenshot reads as a complete arcade game.
import { FIELD, LIVES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#eaf6ff';
const CYAN = '#35f0ff';
const MAGENTA = '#ff3df0';
const GOLD = '#ffd23d';
const GREEN = '#5dff8f';
const RED = '#ff5d5d';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);

  function fit() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function text(str, x, y, size, color, align = 'center', weight = 700) {
    ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function glowText(str, x, y, size, color, align = 'center', weight = 800) {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    text(str, x, y, size, color, align, weight);
    ctx.restore();
  }

  function panel(x, y, w, h, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#0a0f2a';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    ctx.strokeStyle = 'rgba(53, 240, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function drawBackground(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, '#070a1e');
    grad.addColorStop(0.55, '#0b1030');
    grad.addColorStop(1, '#12082e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of state.stars) {
      const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(star.twinkle));
      ctx.globalAlpha = alpha * (0.5 + star.layer * 0.25);
      ctx.fillStyle = star.layer === 2 ? CYAN : '#ffffff';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    // A faint horizon glow at the bottom, where the ship lives.
    const horizon = ctx.createLinearGradient(0, FIELD.height - 120, 0, FIELD.height);
    horizon.addColorStop(0, 'rgba(53, 240, 255, 0)');
    horizon.addColorStop(1, 'rgba(53, 240, 255, 0.10)');
    ctx.fillStyle = horizon;
    ctx.fillRect(0, FIELD.height - 120, FIELD.width, 120);
  }

  function drawShip(state) {
    const p = state.player;
    if (p.invulnerableIn > 0 && Math.floor(state.time * 12) % 2 === 0) return;
    const cx = p.x + p.width / 2;
    const top = p.y;
    ctx.save();
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 18;
    // Hull.
    ctx.fillStyle = '#19c8e8';
    ctx.beginPath();
    ctx.moveTo(cx, top);
    ctx.lineTo(cx + 26, top + 24);
    ctx.lineTo(cx + 14, top + 24);
    ctx.lineTo(cx, top + 16);
    ctx.lineTo(cx - 14, top + 24);
    ctx.lineTo(cx - 26, top + 24);
    ctx.closePath();
    ctx.fill();
    // Cockpit and wings.
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eaf6ff';
    ctx.beginPath();
    ctx.arc(cx, top + 10, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MAGENTA;
    ctx.fillRect(cx - 26, top + 22, 10, 4);
    ctx.fillRect(cx + 16, top + 22, 10, 4);
    // Engine flame.
    const flame = 8 + Math.sin(state.time * 22) * 4;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(cx - 6, top + 26);
    ctx.lineTo(cx + 6, top + 26);
    ctx.lineTo(cx, top + 26 + flame);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawEnemies(state) {
    for (const enemy of state.enemies) {
      const cx = enemy.x + enemy.width / 2;
      const cy = enemy.y + enemy.height / 2;
      ctx.save();
      if (enemy.kind === 'gunner') {
        ctx.shadowColor = MAGENTA;
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#c22bb8';
        ctx.beginPath();
        ctx.moveTo(cx, cy + 20);
        ctx.lineTo(cx + 24, cy - 12);
        ctx.lineTo(cx + 10, cy - 18);
        ctx.lineTo(cx, cy - 8);
        ctx.lineTo(cx - 10, cy - 18);
        ctx.lineTo(cx - 24, cy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffd7fb';
        ctx.beginPath();
        ctx.arc(cx, cy + 2, 5, 0, Math.PI * 2);
        ctx.fill();
        // Health pips for the tough gunner.
        ctx.fillStyle = MAGENTA;
        for (let i = 0; i < enemy.hp; i += 1) ctx.fillRect(cx - 12 + i * 9, cy - 26, 6, 3);
      } else {
        const dart = enemy.kind === 'dart';
        ctx.shadowColor = dart ? GOLD : '#ff9d3d';
        ctx.shadowBlur = 14;
        ctx.fillStyle = dart ? '#e8a91c' : '#e86a1c';
        ctx.beginPath();
        ctx.moveTo(cx, cy + 18);
        ctx.lineTo(cx + 20, cy - 14);
        ctx.lineTo(cx, cy - 4);
        ctx.lineTo(cx - 20, cy - 14);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff3c4';
        ctx.beginPath();
        ctx.arc(cx, cy + 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawBolts(state) {
    ctx.save();
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#bff6ff';
    for (const bolt of state.bolts) {
      ctx.fillRect(bolt.x, bolt.y, bolt.width, bolt.height);
    }
    ctx.restore();
  }

  function drawPlasma(state) {
    ctx.save();
    ctx.shadowColor = MAGENTA;
    ctx.shadowBlur = 14;
    for (const orb of state.plasma) {
      ctx.fillStyle = '#ff7df5';
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawShards(state) {
    ctx.save();
    ctx.shadowColor = GREEN;
    ctx.shadowBlur = 14;
    for (const shard of state.shards) {
      ctx.save();
      ctx.translate(shard.x, shard.y);
      ctx.rotate(Math.sin(shard.spin) * 0.5);
      const s = shard.size / 2;
      ctx.fillStyle = '#37e07a';
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.7, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d9ffe6';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.45);
      ctx.lineTo(s * 0.32, 0);
      ctx.lineTo(0, s * 0.45);
      ctx.lineTo(-s * 0.32, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHeart(x, y, size, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 16, size / 16);
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-9, -3, -6, -10, 0, -5);
    ctx.bezierCurveTo(6, -10, 9, -3, 0, 5);
    ctx.closePath();
    ctx.fillStyle = filled ? '#ff5d7a' : 'rgba(255, 93, 122, 0.22)';
    ctx.shadowColor = '#ff5d7a';
    ctx.shadowBlur = filled ? 8 : 0;
    ctx.fill();
    ctx.restore();
  }

  function drawHud(state, best) {
    // Top bar.
    ctx.fillStyle = 'rgba(5, 8, 24, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.strokeStyle = 'rgba(53, 240, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 64.5);
    ctx.lineTo(FIELD.width, 64.5);
    ctx.stroke();
    // Lives, top-left.
    text('LIVES', 20, 20, 13, 'rgba(234, 246, 255, 0.75)', 'left', 700);
    for (let i = 0; i < LIVES; i += 1) drawHeart(34 + i * 30, 44, 17, i < state.lives);
    // Score, top-centre, big.
    text('SCORE', FIELD.width / 2, 18, 13, 'rgba(234, 246, 255, 0.75)');
    glowText(String(state.score).padStart(6, '0'), FIELD.width / 2, 44, 30, CYAN);
    // Wave, top-right.
    text('WAVE', FIELD.width - 20, 20, 13, 'rgba(234, 246, 255, 0.75)', 'right', 700);
    glowText(String(state.wave).padStart(2, '0'), FIELD.width - 20, 44, 30, GOLD, 'right');
    // Combo meter under the score.
    if (state.combo >= 2) {
      const mult = (1 + Math.min(state.combo, 20) * 0.1).toFixed(1);
      glowText(`COMBO x${mult}  ·  ${state.combo} CHAIN`, FIELD.width / 2, 78, 15, GREEN);
    }
    // Wave banner.
    if (state.waveBannerIn > 0) {
      ctx.globalAlpha = Math.min(1, state.waveBannerIn);
      glowText(`WAVE ${state.wave}`, FIELD.width / 2, 150, 44, GOLD);
      ctx.globalAlpha = 1;
    }
    // Best score, small, bottom-left during play.
    text(`BEST ${Math.max(best, state.score)}`, 16, FIELD.height - 16, 13, 'rgba(234, 246, 255, 0.55)', 'left', 600);
  }

  function drawTitle(state, best) {
    panel(150, 120, 660, 400, 0.82);
    glowText('STARSHARD', FIELD.width / 2, 190, 64, CYAN);
    glowText('HARVEST', FIELD.width / 2, 252, 64, MAGENTA);
    text('Blast the spikers. Catch the falling starshards.', FIELD.width / 2, 306, 19, INK, 'center', 600);
    text('ARROWS / MOUSE — steer      SPACE / CLICK — fire', FIELD.width / 2, 344, 17, 'rgba(234, 246, 255, 0.8)', 'center', 600);
    text('Shards build your combo. Gunners shoot back. 3 lives.', FIELD.width / 2, 372, 17, 'rgba(234, 246, 255, 0.8)', 'center', 600);
    if (Math.floor(state.time * 2 + 0.5) % 2 === 0) glowText('PRESS SPACE TO PLAY', FIELD.width / 2, 428, 24, GOLD);
    text(`BEST  ${best}`, FIELD.width / 2, 478, 16, 'rgba(234, 246, 255, 0.65)', 'center', 600);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 6, 18, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    glowText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10, 52, CYAN);
    text('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 44, 18, INK, 'center', 600);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(4, 6, 18, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    glowText('GAME OVER', FIELD.width / 2, 200, 62, RED);
    text('FINAL SCORE', FIELD.width / 2, 268, 17, 'rgba(234, 246, 255, 0.75)', 'center', 700);
    glowText(String(state.score), FIELD.width / 2, 316, 52, CYAN);
    text(`WAVE REACHED  ${state.wave}      SPIKERS DOWN  ${state.kills}      SHARDS  ${state.caught}`, FIELD.width / 2, 372, 17, INK, 'center', 600);
    text(`BEST  ${Math.max(best, state.score)}`, FIELD.width / 2, 404, 17, GOLD, 'center', 700);
    if (Math.floor(state.time * 2 + 0.5) % 2 === 0) glowText('PRESS SPACE TO PLAY AGAIN', FIELD.width / 2, 462, 22, GOLD);
  }

  function draw(state, screen, best) {
    fit();
    drawBackground(state);
    if (screen === SCREEN_TITLE) {
      drawEnemies(state);
      drawShards(state);
      drawHud(state, best);
      drawTitle(state, best);
      return;
    }
    drawShards(state);
    drawEnemies(state);
    drawBolts(state);
    drawPlasma(state);
    drawParticles(state);
    drawShip(state);
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
