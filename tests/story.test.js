import { expect, it } from 'vitest';
import { createBus } from '../src/core/events.js';
import { createDirector } from '../src/story/director.js';
import { allLines, CHAPTERS } from '../src/story/script.js';
import { CAST, portrait } from '../src/story/characters.js';
import { DISTRICTS } from '../src/districts/index.js';
import { createSim } from '../src/sim/sim.js';
import { createPlayerModel } from '../src/ai/playerModel.js';
import { idle } from '../src/input/controls.js';

it('has a chapter per district, known speakers, both languages and unique ids', () => {
  for (const d of DISTRICTS) expect(CHAPTERS[d.id].intro.length).toBeGreaterThan(0);
  const lines = allLines();
  expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
  for (const l of lines) { expect(CAST[l.who]).toBeDefined(); expect(l.en && l.ar).toBeTruthy(); }
  for (const id of Object.keys(CAST)) expect(portrait(id)).toContain('<svg');
});
it('plays a call once and then goes quiet', () => {
  const bus = createBus(); const heard = [];
  const d = createDirector('strip', bus, (l) => heard.push(l?.id ?? null));
  bus.emit('loot'); bus.emit('loot');
  for (let i = 0; i < 600; i++) d.update(1 / 60);
  expect(heard).toEqual(['strip-loot-1', null]);
});
it('lets Okoro claim a read only after three correct guesses of that turn', () => {
  const bus = createBus(); const heard = [];
  const d = createDirector('strip', bus, (l) => l && heard.push(l.id));
  const turn = (hit, t) => { bus.emit('decision', { hit, turn: t }); d.update(1 / 60); };
  turn(true, 'left'); turn(true, 'left'); turn(false, 'left'); turn(true, 'left'); turn(true, 'left');
  expect(heard).toEqual([]);
  turn(true, 'left');
  expect(heard).toEqual(['strip-readLeft-1']);
});

const docks = DISTRICTS[1];
function withTigers(effect) {
  const sim = createSim({ district: { ...docks, tigers: { units: 2, afterDrops: 0 } }, model: createPlayerModel(), seed: 4, effect });
  const log = [];
  sim.bus.on('*', (type, e) => log.push({ type, ...e }));
  return { sim, log };
}
const until = (sim, test, limit = 60) => {
  while (!test() && sim.time < limit && sim.running) { sim.player.safe = 1; sim.step(idle(), 1 / 60); }
  return test();
};
it('Tigers steal the drop, and ramming the thief returns it', () => {
  const { sim, log } = withTigers();
  expect(until(sim, () => sim.tigers.some((t) => t.carrying))).toBe(true);
  expect(sim.loot).not.toBeNull(); // the level can still be finished
  const thief = sim.tigers.find((t) => t.carrying);
  const value = thief.carrying;
  const before = sim.cash;
  thief.stun = 0;
  const { player } = sim;
  Object.assign(player, { x: thief.x - 30, y: thief.y, vx: 600, vy: 0, angle: 0, nitro: 100 });
  Object.assign(thief, { vx: 0, vy: 0 });
  sim.step({ ...idle(), throttle: 1, nitro: true }, 1 / 60);
  expect(log.some((e) => e.type === 'recovered' && e.value === value)).toBe(true);
  expect(sim.cash).toBe(before + value + 500);
});
it('story choices change how many Tigers come', () => {
  const count = (effect) => { const { sim } = withTigers(effect); until(sim, () => false, 20); return sim.tigers.length; };
  expect(count({})).toBe(2);
  expect(count({ tigers: -1 })).toBe(1);
});
it('police and Tigers wreck each other', () => {
  const { sim, log } = withTigers();
  until(sim, () => sim.police.length && sim.tigers.length);
  const [p, t] = [sim.police[0], sim.tigers[0]];
  const n = sim.world.nodes[sim.world.nodes[sim.world.startNode].links[0]]; // near the player, so nobody is despawned
  Object.assign(p, { x: n.x - 15, y: n.y, vx: 200, vy: 0, stun: 0 });
  Object.assign(t, { x: n.x + 15, y: n.y, vx: -350, vy: 0, stun: 0 });
  sim.step(idle(), 1 / 60);
  expect(log.some((e) => e.type === 'brawl')).toBe(true);
  expect(p.stun).toBeGreaterThan(0);
});
