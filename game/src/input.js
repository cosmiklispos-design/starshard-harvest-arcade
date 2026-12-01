// Keyboard and mouse input. Arrows or A/D steer, Space (or a mouse click)
// fires, P or Escape pauses, Enter or Space confirms on the title and
// game-over screens. Moving the mouse steers the ship toward the pointer.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = null;
  let mouseFresh = 0;
  let firing = false;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
    if (key === ' ' || key === 'enter') actions |= ACTION_CONFIRM;
    if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
    if (key === ' ') firing = true;
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    const key = keyName(event);
    if (key === ' ') firing = false;
    keys.delete(key);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    firing = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    mouseFresh = 0.35;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      actions |= ACTION_CONFIRM;
      firing = true;
    }
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) firing = false;
  });

  return {
    /** -1, 0 or 1: the direction the ship should steer this step. */
    direction(dt) {
      if (mouseFresh > 0) mouseFresh -= dt;
      const left = keys.has('arrowleft') || keys.has('a');
      const right = keys.has('arrowright') || keys.has('d');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    /** The x the mouse last pointed at, or null when the mouse is idle. */
    mouseTarget() {
      return mouseFresh > 0 ? mouseX : null;
    },
    firing() {
      return firing || keys.has(' ');
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
