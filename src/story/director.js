import { callOf } from './script.js';

const STREAK = 3;
const readTime = (text) => 1.6 + text.length * 0.045;

/**
 * Turns game events into character calls. Each call plays once per run, and one
 * line shows at a time. onLine(null) means the channel is quiet again.
 */
export function createDirector(chapter, bus, onLine) {
  const used = new Set();
  let queue = [];
  let left = 0;
  let talking = false;
  let right = 0;
  let wrong = 0;
  let lastTurn = null;

  function trigger(key, urgent = false) {
    if (used.has(key)) return;
    const lines = callOf(chapter, key);
    if (!lines.length) return;
    used.add(key);
    if (urgent) { queue = lines; left = 0; }
    else if (queue.length < 3) queue.push(...lines);
  }
  for (const key of ['loot', 'takedown', 'recovered', 'brawl', 'echoHit', 'echoLoot']) bus.on(key, () => trigger(key));
  for (const key of ['tigersArrive', 'stolen', 'exitOpen', 'hurry']) bus.on(key, () => trigger(key, true));
  // Okoro only claims to have read you when the model really did.
  bus.on('decision', ({ hit, turn }) => {
    right = hit && turn === lastTurn ? right + 1 : hit ? 1 : 0;
    wrong = hit ? 0 : wrong + 1;
    lastTurn = turn;
    if (right >= STREAK && turn !== 'uturn') trigger(`read${turn[0].toUpperCase()}${turn.slice(1)}`);
    if (wrong >= STREAK) trigger('surprised');
  });
  return {
    update(dt) {
      left -= dt;
      if (left > 0) return;
      const next = queue.shift();
      if (next) { left = readTime(next.en); talking = true; onLine(next); }
      else if (talking) { talking = false; onLine(null); }
    }
  };
}
