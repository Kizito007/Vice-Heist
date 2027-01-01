import { describe, expect, it } from 'vitest';
import { DISTRICTS, HEISTS } from '../src/districts/index.js';
import { createSim } from '../src/sim/sim.js';
import { createPlayerModel } from '../src/ai/playerModel.js';
import { createBot } from '../src/ai/bot.js';
import { idle } from '../src/input/controls.js';

const DT = 1 / 60;
function play(district, seed, { model = createPlayerModel(), upgrades, driver = createBot(), limit = 200 } = {}) {
  const sim = createSim({ district, model, seed, upgrades });
  while (sim.running && sim.time < limit) {
    sim.step(driver(sim, DT), DT);
    for (const c of [sim.player, ...sim.police, ...sim.traffic]) {
      if (!Number.isFinite(c.x + c.y + c.vx + c.vy + c.angle)) throw new Error('car state is not a number');
    }
  }
  return sim;
}

describe.each(HEISTS)('bot plays $id', (district) => {
  const runs = Array.from({ length: 10 }, (_, i) => play(district, i + 1, { upgrades: { speed: 1, armor: 1, nitro: 1 } }));
  it('always ends, and can be won', () => {
    expect(runs.every((r) => r.outcome)).toBe(true);
    expect(runs.filter((r) => r.outcome === 'cleared').length).toBeGreaterThanOrEqual(3);
  });
  it('is dangerous if you just sit there', () => {
    expect(play(district, 3, { driver: idle }).outcome).toBe('wrecked');
  });
});

it('gives identical runs for the same seed', () => {
  const [a, b] = [play(DISTRICTS[2], 7), play(DISTRICTS[2], 7)];
  expect([a.time, a.cash, a.player.x, a.player.hp]).toEqual([b.time, b.cash, b.player.x, b.player.hp]);
});
