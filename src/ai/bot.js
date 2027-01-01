import { clamp, dist } from '../core/math.js';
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
      const near = [...sim.police, ...sim.tigers].filter((u) => u.stun <= 0 && dist(u, player) < 600)
        .map((u) => world.locate(u.x, u.y)?.edge).find(Boolean) ?? null;
      path = (findPathFrom(world, player, goalNode, near) ?? findPathFrom(world, player, goalNode))?.path ?? [];
    }
    const direct = dist(player, goal) < 500 && clearLine(world, player, goal);
    const c = direct ? steerTo(player, goal) : followPath(world, player, path, goal);
    c.nitro = nitro && c.throttle > 0 && Math.abs(c.steer) < 0.25 && player.nitro > 35;
    return unstick(player, c, dt);
  };
}

/**
 * A stand-in hunter for the police chapter. With `predict` it cuts Echo off at the
 * junction the model expects; without, it only ever follows.
 */
export function createHunterBot({ predict = true, nitro = true } = {}) {
  let path = [];
  let goal = null;
  let wait = 0;
  return (sim, dt) => {
    const { player, echo, world } = sim;
    if (!sim.running) return idle();
    const gap = dist(player, echo);
    wait -= dt;
    if (wait <= 0) {
      wait = 0.4;
      goal = null;
      const loc = world.locate(echo.x, echo.y);
      let node = loc?.node ?? echo.path[0];
      let score = 0;
      if (predict) for (const [id, r] of sim.plan.reach) {
        const route = findPathFrom(world, player, id);
        const early = route && r.distance / 400 - route.length / 430;
        if (route && early > -0.3 && early < 2.5 && r.p > score) { score = r.p; node = id; }
      }
      goal = world.nodes[node];
      path = findPathFrom(world, player, node)?.path ?? [];
    }
    const lead = clamp(gap / 900, 0, 0.4);
    const aim = { x: echo.x + echo.vx * lead, y: echo.y + echo.vy * lead };
    const direct = gap < 520 && clearLine(world, player, aim);
    const c = direct ? steerTo(player, aim) : followPath(world, player, path, goal ?? echo);
    c.nitro = nitro && c.throttle > 0 && Math.abs(c.steer) < 0.25 && player.nitro > (direct ? 10 : 45);
    return unstick(player, c, dt);
  };
}
