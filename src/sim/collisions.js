import { clamp } from '../core/math.js';

/** Pushes a car out of walls. Returns the hardest impact speed (0 if none). */
export function resolveWalls(car, world) {
  let impact = 0;
  const bounce = (nx, ny, depth) => {
    car.x += nx * depth;
    car.y += ny * depth;
    const vn = car.vx * nx + car.vy * ny;
    if (vn >= 0) return;
    impact = Math.max(impact, -vn);
    car.vx -= 1.25 * vn * nx;
    car.vy -= 1.25 * vn * ny;
  };

  const r = car.radius;
  if (car.x < r) bounce(1, 0, r - car.x);
  if (car.x > world.width - r) bounce(-1, 0, car.x - world.width + r);
  if (car.y < r) bounce(0, 1, r - car.y);
  if (car.y > world.height - r) bounce(0, -1, car.y - world.height + r);

  const [cx, cy] = world.tileOf(car.x, car.y);
  for (let ty = cy - 1; ty <= cy + 1; ty++) {
    for (let tx = cx - 1; tx <= cx + 1; tx++) {
      if (tx < 0 || ty < 0 || !world.isSolidTile(tx, ty)) continue;
      const b = world.tileRect(tx, ty);
      const px = clamp(car.x, b.x, b.x + b.w);
      const py = clamp(car.y, b.y, b.y + b.h);
      const dx = car.x - px;
      const dy = car.y - py;
      const d = Math.hypot(dx, dy);
      if (d >= r) continue;
      if (d > 0.001) { bounce(dx / d, dy / d, r - d); continue; }
      // Centre is inside the block: leave through the nearest side.
      const sides = [[-1, 0, car.x - b.x], [1, 0, b.x + b.w - car.x], [0, -1, car.y - b.y], [0, 1, b.y + b.h - car.y]];
      const [nx, ny, depth] = sides.sort((p, q) => p[2] - q[2])[0];
      bounce(nx, ny, depth + r);
    }
  }
  return impact;
}

/** Separates two cars. Returns the contact, or null if they do not touch. */
export function separate(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const d = Math.hypot(dx, dy) || 0.001;
  const depth = a.radius + b.radius - d;
  if (depth <= 0) return null;
  const nx = dx / d;
  const ny = dy / d;
  a.x += nx * depth / 2; a.y += ny * depth / 2;
  b.x -= nx * depth / 2; b.y -= ny * depth / 2;
  const closing = -((a.vx - b.vx) * nx + (a.vy - b.vy) * ny);
  return { nx, ny, closing, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
