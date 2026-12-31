import { describe, expect, it } from 'vitest';
import { createCar, stepCar, speedOf, PLAYER_SPEC } from '../src/sim/car.js';
import { idle } from '../src/input/controls.js';

const DT = 1 / 60;
const car = () => createCar(0, 0, 0, PLAYER_SPEC);
const run = (c, controls, seconds, each) => {
  for (let i = 0; i < seconds * 60; i++) { stepCar(c, { ...idle(), ...controls }, DT); each?.(c); }
};

describe('controls', () => {
  it('does not rotate while parked', () => {
    const c = car();
    run(c, { steer: 1 }, 1);
    expect(c.angle).toBe(0);
  });
  it('ramps steering in instead of snapping to full lock', () => {
    const c = car();
    stepCar(c, { ...idle(), steer: 1 }, DT);
    expect(c.steer).toBeGreaterThan(0);
    expect(c.steer).toBeLessThan(0.2);
  });
  it('bleeds speed off when nitro ends', () => {
    const c = car();
    run(c, { throttle: 1, nitro: true }, 3);
    const peak = speedOf(c);
    expect(peak).toBeGreaterThan(620);
    stepCar(c, { ...idle(), throttle: 1 }, DT);
    expect(peak - speedOf(c)).toBeLessThan(10);
    run(c, { throttle: 1 }, 2);
    expect(speedOf(c)).toBeLessThanOrEqual(PLAYER_SPEC.maxSpeed + 1);
  });
  it('reverses slowly, and steering flips when backing up', () => {
    const c = car();
    run(c, { brake: 1 }, 2);
    expect(c.vx).toBeLessThan(0);
    expect(speedOf(c)).toBeLessThanOrEqual(151);
    run(c, { brake: 1, steer: 1 }, 0.3);
    expect(c.angle).toBeLessThan(0);
  });
  it('reaches 90% of top speed in under two seconds', () => {
    const c = car();
    run(c, { throttle: 1 }, 2);
    expect(speedOf(c)).toBeGreaterThan(PLAYER_SPEC.maxSpeed * 0.9);
  });
});
