import { dist } from '../core/math.js';
import { turnAt } from './playerModel.js';

const DEPTH = 4;
const MIN_P = 0.04;

/**
 * Rolls the player model forward over the next junctions.
 * @returns {{head:number|null, routes:{nodes:number[],p:number}[], reach:Map<number,{p:number,distance:number}>}}
 */
export function predictRoutes(world, model, seen) {
  const reach = new Map();
  const routes = [];
  const { player, track } = seen;
  const loc = world.locate(player.x, player.y);
  if (!loc) return { head: null, routes, reach };

  let from;
  let head;
  if (loc.edge) {
    const [a, b] = loc.edge;
    const na = world.nodes[a];
    const nb = world.nodes[b];
    const moving = Math.hypot(player.vx, player.vy) > 30;
    const dx = moving ? player.vx : Math.cos(player.angle);
    const dy = moving ? player.vy : Math.sin(player.angle);
    const towardB = dx * (nb.x - na.x) + dy * (nb.y - na.y) >= 0;
    [from, head] = towardB ? [a, b] : [b, a];
  } else {
    head = loc.node;
    from = track.from ?? world.nodes[head].links[0];
  }

  const add = (node, p, distance) => {
    const r = reach.get(node);
    if (r) { r.p = Math.min(1, r.p + p); r.distance = Math.min(r.distance, distance); }
    else reach.set(node, { p, distance });
  };

  (function walk(prev, node, p, distance, nodes, lastTurn) {
    if (nodes.length > DEPTH) { routes.push({ nodes, p }); return; }
    let extended = false;
    for (const o of model.predict(world, prev, node, { ...seen.ctx, lastTurn })) {
      const q = p * o.p;
      if (q < MIN_P || nodes.includes(o.to)) continue;
      extended = true;
      const d = distance + dist(world.nodes[node], world.nodes[o.to]);
      add(o.to, q, d);
      walk(node, o.to, q, d, [...nodes, o.to], turnAt(world, prev, node, o.to));
    }
    if (!extended) routes.push({ nodes, p });
  })(from, head, 1, dist(player, world.nodes[head]), [head], seen.ctx.lastTurn);

  if (loc.edge) add(head, 1, dist(player, world.nodes[head]));
  routes.sort((a, b) => b.p - a.p);
  return { head, routes, reach };
}
