import { describe, expect, it } from 'vitest';
import { DISTRICTS, HEISTS } from '../src/districts/index.js';
import { buildWorld } from '../src/sim/world.js';
import { createRun } from '../src/sim/run.js';
import { createPlayerModel, turnAt } from '../src/ai/playerModel.js';
import { chooseExit } from '../src/ai/echo.js';
import { createBot, createHunterBot } from '../src/ai/bot.js';
import { createCampaign } from '../src/campaign/campaign.js';
import { createRng } from '../src/core/rng.js';
import { idle } from '../src/input/controls.js';

const DT = 1 / 60;
const district = DISTRICTS.find((d) => d.hunt);
const world = buildWorld(district);
const calm = { goal: null, threat: null, pressure: false, lastTurn: null };
const drive = (sim, driver, limit = 200) => {
  while (sim.running && sim.time < limit) {
    sim.step(driver(sim, DT), DT);
    for (const c of [sim.player, sim.echo, ...sim.police].filter(Boolean)) if (!Number.isFinite(c.x + c.y + c.vx + c.vy + c.angle)) throw new Error('car state is not a number');
  }
  return sim;
};
/** A model that watched someone who takes `taste` whenever it is possible. */
function habit(taste) {
  const model = createPlayerModel();
  const rng = createRng(3);
  let [from, node] = [world.startNode, world.nodes[world.startNode].links[0]];
  for (let i = 0; i < 200; i++) {
    const options = world.nodes[node].links.filter((l) => l !== from);
    const to = options.find((o) => turnAt(world, from, node, o) === taste) ?? rng.pick(options);
    model.observe(world, { from, node, to, ctx: calm });
    [from, node] = [node, to];
  }
  return model;
}

describe('Echo', () => {
  it.each(['left', 'right'])('copies a player who likes to turn %s', (taste) => {
    const middle = world.nodes.find((n) => n.links.length === 4);
    const model = habit(taste);
    const rng = createRng(1);
    const picks = Array.from({ length: 200 }, () => turnAt(world, middle.links[0], middle.id, chooseExit(world, model, rng, middle.links[0], middle.id, calm)));
    expect(picks.filter((p) => p === taste).length).toBeGreaterThan(140);
    expect(picks).not.toContain('uturn');
  });
  it('keeps moving around the map and never changes what was learned', () => {
    const model = habit('left');
    const before = JSON.stringify(model);
    const sim = createRun({ district, model, seed: 2 });
    const seen = new Set();
    while (sim.running) {
      sim.step(idle(), DT);
      const loc = sim.world.locate(sim.echo.x, sim.echo.y);
      if (loc?.node != null) seen.add(loc.node);
    }
    expect(seen.size).toBeGreaterThan(5);
    expect(JSON.stringify(model)).toBe(before);
  });
});

describe('the hunt', () => {
  const models = Array.from({ length: 4 }, (_, i) => {
    const model = createPlayerModel();
    drive(createRun({ district: HEISTS[0], model, seed: i + 1 }), createBot());
    return model;
  });
  const caught = (options) => Array.from({ length: 16 }, (_, i) => drive(createRun({ district, model: models[i % 4], seed: i + 1 }), createHunterBot(options)))
    .filter((s) => s.outcome === 'caught').length;

  it('rewards predicting Echo over following it', () => {
    const [cutOff, follow] = [caught({ predict: true }), caught({ predict: false })];
    expect(cutOff).toBeGreaterThanOrEqual(11);
    expect(cutOff).toBeGreaterThan(follow);
  });
  it('is not won by the helper units alone', () => {
    for (let seed = 1; seed <= 6; seed++) expect(drive(createRun({ district, model: models[0], seed }), idle).outcome).toBe('escaped');
  });
  it('makes a head-on hit hurt more than a bump from behind', () => {
    const crash = (vx) => {
      const sim = createRun({ district, model: createPlayerModel(), seed: 1 });
      const n = world.nodes[world.edges[0][0]];
      Object.assign(sim.echo, { x: n.x + 15, y: n.y, vx, vy: 0, angle: vx > 0 ? 0 : Math.PI });
      Object.assign(sim.player, { x: n.x - 15, y: n.y, vx: 480, vy: 0, angle: 0 });
      sim.step({ ...idle(), throttle: 1 }, DT);
      return 100 - sim.echo.hp;
    };
    expect(crash(-400)).toBeGreaterThan(crash(350) * 2);
  });
  it('carries on after either result, and only a catch thins out the Tigers', () => {
    for (const [outcome, effect] of [['caught', { tigers: -1 }], ['escaped', {}]]) {
      const c = createCampaign(null);
      c.jump('echo');
      c.finishHunt({ outcome, cash: 0, takedowns: 0 });
      expect(c.district.id).toBe('causeway');
      expect(c.effectFor('causeway')).toEqual(effect);
    }
  });
});
