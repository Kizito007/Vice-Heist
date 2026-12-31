import { dist } from '../core/math.js';
import { idle } from '../input/controls.js';
import { clearLine, followPath, steerTo, unstick } from './driver.js';
import { findPathFrom } from './pathfinder.js';

/**
 * A stand-in player that uses the same Controls as a person.
 * Used by the automated tests and by the ?autopilot demo.
 */
export function createBot({ nitro = true } = {}) {
  let path = [];
  let goalKey = '';
  let wait = 0;
  return (sim, dt) => {
    const { player, world } = sim;
    const goalNode = sim.exitOpen ? world.exitNode : sim.loot?.node;
    if (goalNode === undefined || !sim.running) return idle();
    const goal = world.nodes[goalNode];
    wait -= dt;
    if (goalKey !== String(goalNode) || wait <= 0) {
      goalKey = String(goalNode);
      wait = 1.5;
      // Go around a street that a police car is sitting in.
      const near = sim.police.filter((u) => u.stun <= 0 && dist(u, player) < 600)
        .map((u) => world.locate(u.x, u.y)?.edge).find(Boolean) ?? null;
      path = (findPathFrom(world, player, goalNode, near) ?? findPathFrom(world, player, goalNode))?.path ?? [];
    }
    const direct = dist(player, goal) < 500 && clearLine(world, player, goal);
    const c = direct ? steerTo(player, goal) : followPath(world, player, path, goal);
    c.nitro = nitro && c.throttle > 0 && Math.abs(c.steer) < 0.25 && player.nitro > 35;
    return unstick(player, c, dt);
  };
}
