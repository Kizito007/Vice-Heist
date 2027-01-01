import { idle } from './controls.js';

const DEADZONE = 0.15;
const PREVENT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/** Merges keyboard, gamepad and touch into one Controls object. */
export function createInput({ onKey, touchRoot }) {
  const keys = new Set();
  const touch = new Set();

  addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (PREVENT.has(e.code) && !e.target.closest?.('button')) e.preventDefault(); // Space must still press buttons
    if (!e.repeat) onKey(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  // Without this, alt-tabbing while holding a key leaves it stuck down.
  const release = () => { keys.clear(); touch.clear(); };
  addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);

  for (const btn of touchRoot?.querySelectorAll('[data-touch]') ?? []) {
    const name = btn.dataset.touch;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); touch.add(name); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) {
      btn.addEventListener(ev, () => touch.delete(name));
    }
  }
  const usesTouch = matchMedia('(pointer: coarse)').matches;

  function read() {
    const c = idle();
    const down = (...codes) => codes.some((k) => keys.has(k));
    c.throttle = down('KeyW', 'ArrowUp') ? 1 : 0;
    c.brake = down('KeyS', 'ArrowDown') || touch.has('brake') ? 1 : 0;
    c.steer = (down('KeyD', 'ArrowRight') || touch.has('right') ? 1 : 0)
            - (down('KeyA', 'ArrowLeft') || touch.has('left') ? 1 : 0);
    c.handbrake = down('Space') || touch.has('drift');
    c.nitro = down('ShiftLeft', 'ShiftRight') || touch.has('nitro');
    if (usesTouch && !c.brake) c.throttle = 1; // phones accelerate on their own

    const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected);
    if (pad) {
      const x = pad.axes[0] ?? 0;
      if (Math.abs(x) > DEADZONE) c.steer = Math.sign(x) * (Math.abs(x) - DEADZONE) / (1 - DEADZONE);
      const v = (i) => pad.buttons[i]?.value ?? 0;
      c.throttle = Math.max(c.throttle, v(7));
      c.brake = Math.max(c.brake, v(6));
      c.nitro ||= v(0) > 0.5;
      c.handbrake ||= v(1) > 0.5 || v(5) > 0.5;
    }
    return c;
  }
  return { read };
}
