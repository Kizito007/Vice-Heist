import { describe, expect, it } from 'vitest';
import { DISTRICTS } from '../src/districts/index.js';
import { buildWorld } from '../src/sim/world.js';
import { findPath } from '../src/ai/pathfinder.js';
import { resolveWalls } from '../src/sim/collisions.js';

describe.each(DISTRICTS)('district $id', (district) => {
  const world = buildWorld(district);
  it('has a tidy map with one start and one exit', () => {
    const text = district.map.join('');
    expect(new Set(district.map.map((r) => r.length)).size).toBe(1);
    expect(text.split('S')).toHaveLength(2);
    expect(text.split('E')).toHaveLength(2);
    expect(text).toMatch(/^[-+| SE]+$/);
  });
  it('lets the player reach every junction', () => {
    for (const n of world.nodes) expect(findPath(world, world.startNode, n.id), `junction ${n.tx},${n.ty}`).not.toBeNull();
  });
  it('has open road along every street', () => {
    for (const [a, b] of world.edges) {
      for (let k = 0; k <= 1; k += 0.1) {
        const p = world.nodes[a], q = world.nodes[b];
        expect(world.isSolid(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k)).toBe(false);
      }
    }
  });
  it('pushes a car out of every block', () => {
    for (const s of world.solids) {
      const car = { x: s.x + 5, y: s.y + s.h / 2, vx: 300, vy: 0, radius: 17 };
      for (let i = 0; i < 4; i++) resolveWalls(car, world);
      expect(world.isSolid(car.x, car.y)).toBe(false);
    }
  });
});

it('pathfinding can avoid a street', () => {
  const world = buildWorld(DISTRICTS[0]);
  const [a, b] = world.edges[0];
  expect(findPath(world, a, b).path).toEqual([a, b]);
  expect(findPath(world, a, b, [a, b]).path.length).toBeGreaterThan(2);
});
