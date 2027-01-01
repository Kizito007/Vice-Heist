import { followPath, unstick } from './driver.js';
import { turnAt } from './playerModel.js';

/** Picks an exit at random, weighted by how likely the real player was to take it. */
export function chooseExit(world, model, rng, from, node, ctx) {
  const all = model.predict(world, from, node, ctx);
  const onward = all.filter((o) => o.turn !== 'uturn');
  const options = onward.length ? onward : all;
  let roll = rng.next() * options.reduce((s, o) => s + o.p, 0);
  for (const o of options) if ((roll -= o.p) <= 0) return o.to;
  return options[0].to;
}

/**
 * Drives Echo, the car with no driver. It holds no route plan of its own: every
 * turn is sampled from the model the police built by watching the player.
 */
export function driveEcho(world, echo, model, rng, ctx, dt) {
  const loc = world.locate(echo.x, echo.y);
  const lost = loc && echo.path.length && (loc.edge
    ? !loc.edge.includes(echo.path[0])
    : loc.node !== echo.path[0] && loc.node !== echo.from);
  if (lost) { // knocked into another street: carry on from there
    const [from, to] = loc.edge ?? [loc.node, rng.pick(world.nodes[loc.node].links)];
    echo.from = from;
    echo.path = [to];
  }
  // Pinned for a while: turn round, as a person would.
  echo.pinned = Math.hypot(echo.vx, echo.vy) < 45 ? echo.pinned + dt : 0;
  if (echo.pinned > 1.1) {
    const ahead = echo.path[0];
    echo.path = [echo.from];
    echo.from = ahead;
    echo.pinned = 0;
  }
  if (echo.path.length < 2) {
    const node = echo.path[0];
    const to = chooseExit(world, model, rng, echo.from, node, ctx);
    echo.lastTurn = turnAt(world, echo.from, node, to);
    echo.path.push(to);
  }
  const before = [...echo.path];
  const controls = followPath(world, echo, echo.path);
  const passed = before.length - echo.path.length;
  if (passed > 0) echo.from = before[passed - 1];
  return unstick(echo, { ...controls, nitro: echo.boost > 0 }, dt);
}
