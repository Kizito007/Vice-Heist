// Plays 20 bot campaigns and compares the learned prediction with the prototype's straight-line guess.
import { DISTRICTS, HEISTS } from '../src/districts/index.js';
import { createSim } from '../src/sim/sim.js';
import { createPlayerModel } from '../src/ai/playerModel.js';
import { createHunt } from '../src/sim/hunt.js';
import { createBot, createHunterBot } from '../src/ai/bot.js';

const hunt = DISTRICTS.find((d) => d.hunt);
const caught = { predict: 0, follow: 0 };
let hits = 0, turns = 0, baseline = 0;
for (let seed = 1; seed <= 20; seed++) {
  const model = createPlayerModel();
  for (const district of HEISTS) {
    const sim = createSim({ district, model, seed: seed * 100 });
    const bot = createBot();
    while (sim.running && sim.time < 240) sim.step(bot(sim, 1 / 60), 1 / 60);
  }
  // The police chapter: does using the prediction beat simply following?
  for (const mode of ['predict', 'follow']) {
    const sim = createHunt({ district: hunt, model, seed });
    const bot = createHunterBot({ predict: mode === 'predict' });
    while (sim.running) sim.step(bot(sim, 1 / 60), 1 / 60);
    if (sim.outcome === 'caught') caught[mode]++;
  }
  hits += model.stats.hits; turns += model.stats.decisions; baseline += model.stats.baseline;
}
const pct = (n) => `${((100 * n) / turns).toFixed(1)}%`;
console.log(`Turns: ${turns}\nLearned model: ${pct(hits)}\nStraight-line guess: ${pct(baseline)}`);
console.log(`Echo caught by cutting it off: ${caught.predict} of 20\nEcho caught by following: ${caught.follow} of 20`);
