// Plays 20 bot campaigns and compares the learned prediction with the prototype's straight-line guess.
import { DISTRICTS } from '../src/districts/index.js';
import { createSim } from '../src/sim/sim.js';
import { createPlayerModel } from '../src/ai/playerModel.js';
import { createBot } from '../src/ai/bot.js';

let hits = 0, turns = 0, baseline = 0;
for (let seed = 1; seed <= 20; seed++) {
  const model = createPlayerModel();
  for (const district of DISTRICTS) {
    const sim = createSim({ district, model, seed: seed * 100 });
    const bot = createBot();
    while (sim.running && sim.time < 240) sim.step(bot(sim, 1 / 60), 1 / 60);
  }
  hits += model.stats.hits; turns += model.stats.decisions; baseline += model.stats.baseline;
}
const pct = (n) => `${((100 * n) / turns).toFixed(1)}%`;
console.log(`Turns: ${turns}\nLearned model: ${pct(hits)}\nStraight-line guess: ${pct(baseline)}`);
