import { dist } from '../core/math.js';
import { findPathFrom } from './pathfinder.js';
import { predictRoutes } from './predictor.js';

/**
 * @typedef {{type:'chase'|'block'|'flank', node:number|null, path:number[], p:number, lead:number}} Order
 */

/** Decides what every police unit does next, from what the police can see. */
export function dispatch(world, model, seen, rules, previous = new Map()) {
  const prediction = predictRoutes(world, model, seen);
  /** @type {Map<number, Order>} */
  const orders = new Map();
  const playerSpeed = Math.max(220, Math.hypot(seen.player.vx, seen.player.vy));
  const street = world.locate(seen.player.x, seen.player.y)?.edge ?? null;

  // Every (unit, junction) pair the unit can win the race to.
  const options = [];
  for (const unit of seen.units) {
    if (unit.stunned) continue;
    for (const [node, { p, distance }] of prediction.reach) {
      if (p < 0.15) continue;
      const route = findPathFrom(world, unit, node, rules.flank ? street : null);
      if (!route) continue;
      const lead = distance / playerSpeed - route.length / (unit.maxSpeed * 0.8);
      const sticky = previous.get(unit.id)?.node === node ? 0.15 : 0;
      if (lead < (sticky ? -0.8 : -0.3)) continue;
      options.push({ unit, node, p, lead, path: route.path, score: p + sticky - route.length / 9000 });
    }
  }
  options.sort((a, b) => b.score - a.score);

  // Greedy assignment: one unit per junction, up to the blockers allowed right now.
  const limit = Math.min(rules.blockers, seen.heat, Math.max(0, seen.units.length - 1));
  const taken = new Set();
  for (const o of options) {
    if (taken.size >= limit) break;
    if (orders.has(o.unit.id) || taken.has(o.node)) continue;
    taken.add(o.node);
    orders.set(o.unit.id, { type: rules.flank && taken.size > 1 ? 'flank' : 'block', node: o.node, path: o.path, p: o.p, lead: o.lead });
  }

  for (const unit of seen.units) {
    if (orders.has(unit.id)) continue;
    const loc = world.locate(seen.player.x, seen.player.y);
    const ends = loc ? loc.edge ?? [loc.node] : [];
    let best = null;
    for (const e of ends) {
      const r = findPathFrom(world, unit, e);
      if (r && (!best || r.length + dist(world.nodes[e], seen.player) < best.length)) {
        best = { path: r.path, length: r.length + dist(world.nodes[e], seen.player) };
      }
    }
    orders.set(unit.id, { type: 'chase', node: null, path: best?.path ?? [], p: 0, lead: 0 });
  }
  return { orders, prediction };
}
