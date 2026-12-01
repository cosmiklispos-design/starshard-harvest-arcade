// Synthesised sound effects through WebAudio: no audio files, no network,
// nothing to load. The context is created on the first user gesture, so a
// silent screenshot run never trips the autoplay rules.
export function createAudio() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  /** Prime the context from a gesture (called on confirm). */
  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function blip(freqFrom, freqTo, seconds, type, gainValue) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + seconds);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  return {
    unlock,
    shoot() { blip(880, 320, 0.09, 'square', 0.045); },
    pickup() { blip(660, 1320, 0.12, 'sine', 0.09); },
    hit() { blip(220, 55, 0.28, 'sawtooth', 0.14); },
    explode() { blip(320, 40, 0.32, 'triangle', 0.16); },
    wave() { blip(440, 880, 0.18, 'sine', 0.08); },
  };
}
