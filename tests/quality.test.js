import { expect, it } from 'vitest';
import { createGovernor } from '../src/render/three/quality.js';

const run = (g, seconds, frameTime) => { for (let t = 0; t < seconds; t += frameTime(g.level)) g.frame(frameTime(g.level)); };
it('keeps full quality on a fast machine', () => {
  const g = createGovernor(2); run(g, 20, () => 1 / 60); expect(g.level).toBe(2);
});
it('steps down when that makes frames faster', () => {
  const g = createGovernor(2); run(g, 20, (l) => [1 / 60, 1 / 35, 1 / 20][l]); expect(g.level).toBe(0);
});
it('does not punish a display capped at 30 fps', () => {
  const g = createGovernor(2); run(g, 20, () => 1 / 30); expect(g.level).toBe(2);
});
