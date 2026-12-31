import { clamp, wrapAngle } from '../core/math.js';

export const PLAYER_SPEC = {
  maxSpeed: 480, accel: 620, nitroSpeed: 660, nitroAccel: 1000, turn: 3.4, grip: 8.5
};
const REVERSE_SPEED = 150;
const BRAKE = 950;

export function createCar(x, y, angle, spec) {
  return {
    x, y, angle, vx: 0, vy: 0, steer: 0, spec, radius: 17,
    drifting: false, prev: { x, y, angle }
  };
}

/** Arcade car model, shared by the player and the police. */
export function stepCar(car, controls, dt) {
  const { spec } = car;
  car.prev = { x: car.x, y: car.y, angle: car.angle };

  // Steering ramps in and returns faster, so a tap is a nudge and not a jerk.
  const want = clamp(controls.steer, -1, 1);
  const rate = (Math.abs(want) < Math.abs(car.steer) || want * car.steer < 0 ? 11 : 6.5) * dt;
  car.steer += clamp(want - car.steer, -rate, rate);

  let fx = Math.cos(car.angle);
  let fy = Math.sin(car.angle);
  let forward = car.vx * fx + car.vy * fy;
  let side = -car.vx * fy + car.vy * fx;

  // No rotation at standstill; slightly heavier at top speed; reversed when backing up.
  const roll = clamp(forward / 130, -1, 1);
  const heavy = 1 - 0.28 * clamp(Math.abs(forward) / spec.maxSpeed, 0, 1);
  const turn = spec.turn * (controls.handbrake ? 1.35 : 1) * roll * heavy;
  const da = car.steer * turn * dt;
  car.angle = wrapAngle(car.angle + da);

  // Velocity keeps its world direction as the body turns; tyres then pull it into line.
  fx = Math.cos(car.angle);
  fy = Math.sin(car.angle);
  forward = car.vx * fx + car.vy * fy;
  side = -car.vx * fy + car.vy * fx;

  const top = controls.nitro ? spec.nitroSpeed : spec.maxSpeed;
  if (controls.throttle > 0) {
    if (forward < top) {
      const push = controls.nitro ? spec.nitroAccel : spec.accel;
      const fade = 1 - Math.max(0, forward / top) ** 3;
      forward = Math.min(top, forward + controls.throttle * push * Math.max(0.06, fade) * dt);
    }
  } else if (!controls.brake) {
    forward -= Math.sign(forward) * Math.min(Math.abs(forward), 170 * dt);
  }
  // Over the limit (nitro just ended): bleed speed off instead of snapping.
  if (forward > top) forward = Math.max(top, forward - 260 * dt);

  if (controls.brake > 0) {
    if (forward > 0) forward = Math.max(0, forward - BRAKE * controls.brake * dt);
    else forward = Math.max(-REVERSE_SPEED, forward - 380 * controls.brake * dt);
  }
  if (controls.handbrake) forward *= Math.exp(-0.75 * dt);

  car.drifting = Math.abs(side) > 85 && Math.abs(forward) > 110;
  side *= Math.exp(-(controls.handbrake ? 2.1 : spec.grip) * dt);

  car.vx = fx * forward - fy * side;
  car.vy = fy * forward + fx * side;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
}

export const speedOf = (car) => Math.hypot(car.vx, car.vy);
