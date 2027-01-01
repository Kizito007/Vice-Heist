import { createSim } from './sim.js';
import { createHunt } from './hunt.js';

/** Starts a district under its own rules: a heist, or the police hunt. */
export const createRun = (options) => (options.district.hunt ? createHunt(options) : createSim(options));
