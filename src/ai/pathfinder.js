import { dist } from '../core/math.js';

/**
 * A* over the road graph.
 * @param {[number, number]|null} avoid a street the path may not use
 * @returns {{path:number[], length:number}|null}
 */
export function findPath(world, from, to, avoid = null) {
  const { nodes } = world;
  const cost = new Map([[from, 0]]);
  const came = new Map();
  const open = new Set([from]);
  const banned = (a, b) => avoid && ((a === avoid[0] && b === avoid[1]) || (a === avoid[1] && b === avoid[0]));
  while (open.size) {
    let best = -1;
    let bestF = Infinity;
    for (const id of open) {
      const f = cost.get(id) + dist(nodes[id], nodes[to]);
      if (f < bestF) { bestF = f; best = id; }
    }
    if (best === to) {
      const path = [to];
      while (came.has(path[0])) path.unshift(came.get(path[0]));
      return { path, length: cost.get(to) };
    }
    open.delete(best);
    for (const next of nodes[best].links) {
      if (banned(best, next)) continue;
      const g = cost.get(best) + dist(nodes[best], nodes[next]);
      if (g < (cost.get(next) ?? Infinity)) {
        cost.set(next, g);
        came.set(next, best);
        open.add(next);
      }
    }
  }
  return null;
}

/** Path from any point on the road, trying both ends when mid-street. */
export function findPathFrom(world, point, to, avoid = null) {
  const loc = world.locate(point.x, point.y);
  if (!loc) return null;
  const starts = loc.edge ?? [loc.node];
  let best = null;
  for (const s of starts) {
    const p = findPath(world, s, to, avoid);
    if (!p) continue;
    const length = p.length + dist(point, world.nodes[s]);
    if (!best || length < best.length) best = { path: p.path, length };
  }
  return best;
}
