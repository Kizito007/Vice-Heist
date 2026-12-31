import { clamp, dist, wrapAngle } from '../core/math.js';
import { idle } from '../input/controls.js';

/** True if a car could drive straight from a to b. */
export function clearLine(world, a, b) {
  const d = dist(a, b);
  const nx = -(b.y - a.y) / (d || 1) * 20;
  const ny = (b.x - a.x) / (d || 1) * 20;
  for (let s = 0; s <= d; s += 24) {
    const x = a.x + ((b.x - a.x) * s) / (d || 1);
    const y = a.y + ((b.y - a.y) * s) / (d || 1);
    if (world.isSolid(x + nx, y + ny) || world.isSolid(x - nx, y - ny)) return false;
  }
  return true;
}

/** Steers a car toward a point. `corner` is the speed wanted on arrival. */
export function steerTo(car, target, corner = Infinity) {
  const c = idle();
  const forward = car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
  const speed = Math.hypot(car.vx, car.vy);
  const diff = wrapAngle(Math.atan2(target.y - car.y, target.x - car.x) - car.angle);
  c.steer = clamp(diff * 2.4, -1, 1) * (forward < -10 ? -1 : 1);
  const bend = Math.abs(diff);
  let want = bend > 1.1 ? 130 : bend > 0.5 ? 240 : Infinity;
  const room = Math.max(0, dist(car, target) - 40);
  want = Math.min(want, Math.sqrt(corner * corner + 2 * 700 * room));
  if (speed > want + 15) c.brake = 1;
  else c.throttle = 1;
  return c;
}

/** Follows a list of junctions, slowing for bends. Consumes junctions as it reaches them. */
export function followPath(world, car, path, final = null) {
  const loc = world.locate(car.x, car.y);
  while (path.length > 1 && (loc?.node === path[0] || dist(car, world.nodes[path[0]]) < world.roadWidth * 0.45)) path.shift();
  // Mid-street and the path starts behind us: skip straight to the far end.
  if (path.length > 1 && loc?.edge?.includes(path[0]) && loc.edge.includes(path[1])) path.shift();
  if (!path.length) return final ? steerTo(car, final) : idle();
  const node = world.nodes[path[0]];
  const next = path.length > 1 ? world.nodes[path[1]] : final;
  let corner = Infinity;
  if (next) {
    const bend = Math.abs(wrapAngle(Math.atan2(next.y - node.y, next.x - node.x) - Math.atan2(node.y - car.y, node.x - car.x)));
    if (bend > 0.6) corner = 230;
  }
  return steerTo(car, node, corner);
}

/** Backs out when a car has been pushing against something. */
export function unstick(car, controls, dt) {
  const speed = Math.hypot(car.vx, car.vy);
  car.stuck = controls.throttle && speed < 25 ? (car.stuck ?? 0) + dt : 0;
  if (car.stuck > 0.6) { car.backing = 0.65; car.stuck = 0; }
  if (car.backing > 0) {
    car.backing -= dt;
    return { ...idle(), brake: 1, steer: -Math.sign(controls.steer || 1) };
  }
  return controls;
}

/** Turns a dispatcher order into controls for one police car. */
export function driveUnit(world, unit, seen, rules, dt) {
  const { order } = unit;
  const { player } = seen;
  const gap = dist(unit, player);
  const lead = clamp(gap / 900, 0, 0.4);
  const aim = { x: player.x + player.vx * lead, y: player.y + player.vy * lead };
  const ram = () => steerTo(unit, clearLine(world, unit, aim) ? aim : player);

  if (order.type !== 'chase') {
    const spot = world.nodes[order.node];
    unit.holding = rules.hold && dist(unit, spot) < 55 && gap > 230;
    if (unit.holding) return { ...idle(), handbrake: true, brake: Math.hypot(unit.vx, unit.vy) > 20 ? 1 : 0 };
    if (gap < 260 && clearLine(world, unit, player)) return unstick(unit, ram(), dt);
    if (order.path.length > 1 || dist(unit, spot) > 50) {
      return unstick(unit, followPath(world, unit, order.path, rules.hold ? null : player), dt);
    }
  }
  unit.holding = false;
  if (gap < 520 && clearLine(world, unit, player)) return unstick(unit, ram(), dt);
  return unstick(unit, followPath(world, unit, order.path, player), dt);
}
