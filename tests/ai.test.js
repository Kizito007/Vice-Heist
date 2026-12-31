import { describe, expect, it } from 'vitest';
import { DISTRICTS } from '../src/districts/index.js';
import { buildWorld } from '../src/sim/world.js';
import { createPlayerModel, turnAt } from '../src/ai/playerModel.js';
import { createRng } from '../src/core/rng.js';
import { dispatch } from '../src/ai/dispatcher.js';
import { DISTRICTS as D } from '../src/districts/index.js';

const world = buildWorld(DISTRICTS[0]);
const ctx = { goal: null, threat: null, pressure: true, lastTurn: null };

/** Drives a synthetic player with a fixed taste in turns. */
function train(model, taste, steps, seed = 1) {
  const rng = createRng(seed);
  let from = world.startNode;
  let node = world.nodes[from].links[0];
  let hits = 0, n = 0;
  for (let i = 0; i < steps; i++) {
    const options = world.nodes[node].links.filter((l) => l !== from);
    const liked = options.find((o) => turnAt(world, from, node, o) === taste);
    const to = liked !== undefined && rng.next() < 0.85 ? liked : rng.pick(options);
    const r = model.observe(world, { from, node, to, ctx });
    if (!r.forced) { n++; hits += r.hit; }
    [from, node] = [node, to];
  }
  return hits / n;
}

describe('player model', () => {
  it('names turns correctly with y pointing down', () => {
    const at = (tx, ty) => world.nodes.find((n) => n.tx === tx && n.ty === ty).id;
    expect(turnAt(world, at(0, 2), at(2, 2), at(4, 2))).toBe('straight');
    expect(turnAt(world, at(0, 2), at(2, 2), at(2, 4))).toBe('right');
    expect(turnAt(world, at(0, 2), at(2, 2), at(2, 0))).toBe('left');
    expect(turnAt(world, at(0, 2), at(2, 2), at(0, 2))).toBe('uturn');
  });
  it('learns a left-turner and beats the straight-line guess', () => {
    const model = createPlayerModel();
    train(model, 'left', 60);
    const before = { ...model.stats };
    const late = train(model, 'left', 200, 2);
    const base = (model.stats.baseline - before.baseline) / (model.stats.decisions - before.decisions);
    expect(late).toBeGreaterThan(0.7);
    expect(late).toBeGreaterThan(base + 0.2);
    expect(model.insight()).toMatchObject({ turn: 'left', mood: 'pressure' });
  });
  it('unlearns when the player changes habits', () => {
    const model = createPlayerModel();
    train(model, 'left', 150);
    const early = train(model, 'right', 10, 3);
    train(model, 'right', 100, 4);
    const late = train(model, 'right', 100, 5);
    expect(late).toBeGreaterThan(0.7);
    expect(late).toBeGreaterThan(early);
  });
  it('gives probabilities that add up to 1', () => {
    const p = createPlayerModel().predict(world, world.startNode, world.nodes[world.startNode].links[0], ctx);
    expect(p.reduce((s, o) => s + o.p, 0)).toBeCloseTo(1);
  });
  it('survives a save and load', () => {
    const model = createPlayerModel();
    train(model, 'left', 40);
    expect(createPlayerModel(JSON.parse(JSON.stringify(model))).toJSON()).toEqual(model.toJSON());
  });
});

describe('dispatcher', () => {
  const node = (tx, ty) => world.nodes.find((n) => n.tx === tx && n.ty === ty);
  const mid = node(2, 4);
  const seen = (heat) => ({
    player: { x: mid.x + 180, y: mid.y, vx: 300, vy: 0, angle: 0 },
    track: { from: mid.id }, ctx, heat,
    units: [[6, 2], [6, 6], [10, 4], [0, 0]].map(([x, y], i) => ({ id: i + 1, x: node(x, y).x, y: node(x, y).y, maxSpeed: 420, stunned: false }))
  });
  const rules = { ...D[0].police, blockers: 3 };
  it('sends blockers to different predicted junctions and keeps a chaser', () => {
    const { orders, prediction } = dispatch(world, createPlayerModel(), seen(5), rules);
    const cut = [...orders.values()].filter((o) => o.type !== 'chase');
    expect(cut.length).toBeGreaterThan(0);
    expect(cut.length).toBeLessThanOrEqual(3);
    expect(new Set(cut.map((o) => o.node)).size).toBe(cut.length);
    for (const o of cut) expect(prediction.reach.has(o.node)).toBe(true);
    expect([...orders.values()].some((o) => o.type === 'chase')).toBe(true);
  });
  it('limits blockers by heat', () => {
    const { orders } = dispatch(world, createPlayerModel(), seen(1), rules);
    expect([...orders.values()].filter((o) => o.type !== 'chase').length).toBeLessThanOrEqual(1);
  });
});
