const WINDOW = 2; // seconds per measurement
const SLOW = 1 / 45;

/**
 * Lowers quality on slow machines, but only while it helps. If a step down does
 * not speed frames up (display capped by battery saver, say), it is undone for good.
 */
export function createGovernor(start) {
  let level = start;
  let locked = false;
  let before = null; // average frame time ahead of the last step down
  let time = 0;
  let frames = 0;
  return {
    get level() { return level; },
    frame(dt) {
      if (locked || dt <= 0) return;
      time += dt;
      frames++;
      if (time < WINDOW) return;
      const avg = time / frames;
      time = 0;
      frames = 0;
      if (before !== null && avg > before * 0.87) {
        level++;
        locked = true;
        return;
      }
      if (avg > SLOW && level > 0) { before = avg; level--; } else before = null;
    }
  };
}
