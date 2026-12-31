export const STEP = 1 / 60;

/** Runs update() at a fixed 60 Hz and render() once per display frame. */
export function startLoop(update, render) {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, 0.1);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
    render(acc / STEP, elapsed);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
