const NODE = new Set(['+', 'S', 'E']);
const ROAD = new Set(['+', 'S', 'E', '-', '|']);

/**
 * Turns a district's text map into geometry plus a road graph.
 * One map character is one tile: even bands are roads, odd bands are blocks.
 */
export function buildWorld(district) {
  const { map, road: W, block: [BW, BH] } = district;
  const cols = map[0].length;
  const rows = map.length;
  const at = (tx, ty) => map[ty]?.[tx] ?? ' ';
  const start = (i, B) => Math.floor(i / 2) * (W + B) + (i % 2 ? W : 0);
  const size = (i, B) => (i % 2 ? B : W);
  const tileRect = (tx, ty) => ({ x: start(tx, BW), y: start(ty, BH), w: size(tx, BW), h: size(ty, BH) });

  const width = start(cols - 1, BW) + W;
  const height = start(rows - 1, BH) + W;

  const nodes = [];
  const byTile = new Map();
  let startNode = 0;
  let exitNode = 0;
  for (let ty = 0; ty < rows; ty += 2) {
    for (let tx = 0; tx < cols; tx += 2) {
      const ch = at(tx, ty);
      if (!NODE.has(ch)) continue;
      const r = tileRect(tx, ty);
      const id = nodes.length;
      nodes.push({ id, tx, ty, x: r.x + r.w / 2, y: r.y + r.h / 2, links: [] });
      byTile.set(`${tx},${ty}`, id);
      if (ch === 'S') startNode = id;
      if (ch === 'E') exitNode = id;
    }
  }
  const edges = [];
  for (const n of nodes) {
    for (const [dx, dy, ch] of [[1, 0, '-'], [0, 1, '|']]) {
      const other = byTile.get(`${n.tx + dx * 2},${n.ty + dy * 2}`);
      if (other === undefined || at(n.tx + dx, n.ty + dy) !== ch) continue;
      n.links.push(other);
      nodes[other].links.push(n.id);
      edges.push([n.id, other]);
    }
  }

  // Solid tiles, merged along each row so closed streets join their blocks.
  const solids = [];
  for (let ty = 0; ty < rows; ty++) {
    let run = null;
    for (let tx = 0; tx < cols; tx++) {
      if (ROAD.has(at(tx, ty))) { run = null; continue; }
      const r = tileRect(tx, ty);
      if (run) run.w += r.w;
      else solids.push((run = { ...r }));
    }
  }

  const band = (v, B) => {
    const i = Math.floor(v / (W + B));
    return i * 2 + (v - i * (W + B) >= W ? 1 : 0);
  };
  const isSolidTile = (tx, ty) => !ROAD.has(at(tx, ty));

  /** Where on the road graph a point is: at a junction, on a street, or neither. */
  function locate(x, y) {
    const tx = band(x, BW);
    const ty = band(y, BH);
    if (isSolidTile(tx, ty)) return null;
    const node = byTile.get(`${tx},${ty}`);
    if (node !== undefined) return { node, edge: null };
    const d = at(tx, ty) === '-' ? [1, 0] : [0, 1];
    return {
      node: null,
      edge: [byTile.get(`${tx - d[0]},${ty - d[1]}`), byTile.get(`${tx + d[0]},${ty + d[1]}`)]
    };
  }

  return {
    district, width, height, roadWidth: W, nodes, edges, solids, startNode, exitNode, locate,
    tileOf: (x, y) => [band(x, BW), band(y, BH)],
    tileRect, isSolidTile,
    isSolid: (x, y) => x < 0 || y < 0 || x > width || y > height || isSolidTile(band(x, BW), band(y, BH))
  };
}
