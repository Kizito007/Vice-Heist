import { clamp, dist } from '../core/math.js';
import { clearLine, followPath, steerTo, unstick } from './driver.js';
import { findPathFrom } from './pathfinder.js';

/**
 * The Tigers do not predict or coordinate like the police. One races for the cash,
 * the rest swarm the player from alternating sides.
 * Jobs: 'steal' (go for the drop), 'flee' (carrying cash), 'swarm'.
 */
export function assignTigers(world, tigers, player, loot) {
  const free = tigers.filter((t) => t.stun <= 0 && !t.carrying);
  const thief = loot && !tigers.some((t) => t.carrying)
    ? [...free].sort((a, b) => dist(a, loot) - dist(b, loot))[0] : null;
  for (const t of tigers) {
    if (t.carrying) {
      if (t.job !== 'flee' || t.hideout === undefined || dist(t, world.nodes[t.hideout]) < 120) {
        t.hideout = [...world.nodes].sort((a, b) => dist(b, player) - dist(a, player))[0].id;
      }
      t.job = 'flee';
      t.path = findPathFrom(world, t, t.hideout)?.path ?? [];
    } else if (t === thief) {
      t.job = 'steal';
      t.path = findPathFrom(world, t, loot.node)?.path ?? [];
    } else {
      t.job = 'swarm';
      const loc = world.locate(player.x, player.y);
      const ends = loc ? loc.edge ?? [loc.node] : [];
      t.path = ends.map((e) => findPathFrom(world, t, e)).filter(Boolean).sort((a, b) => a.length - b.length)[0]?.path ?? [];
    }
  }
}

export function driveTiger(world, t, player, loot, dt) {
  if (t.job === 'flee') return unstick(t, followPath(world, t, t.path), dt);
  if (t.job === 'steal' && loot) return unstick(t, followPath(world, t, t.path, loot), dt);
  const gap = dist(t, player);
  if (gap < 520 && clearLine(world, t, player)) {
    const side = clamp(gap / 4, 0, 60) * (t.id % 2 ? 1 : -1);
    const aim = { x: player.x + player.vx * 0.2 - Math.sin(player.angle) * side, y: player.y + player.vy * 0.2 + Math.cos(player.angle) * side };
    return unstick(t, steerTo(t, clearLine(world, t, aim) ? aim : player), dt);
  }
  return unstick(t, followPath(world, t, t.path, player), dt);
}
