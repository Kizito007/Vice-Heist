import { DISTRICTS } from '../districts/index.js';
import { createPlayerModel } from '../ai/playerModel.js';
import { choiceOf } from '../story/script.js';

const KEY = 'vice-heist-save-1';
export const MAX_LEVEL = 3;
export const UPGRADES = ['speed', 'armor', 'nitro'];
export const priceOf = (level) => 3000 * (level + 1);

const fresh = () => ({ district: 0, bank: 0, earned: 0, takedowns: 0, upgrades: { speed: 0, armor: 0, nitro: 0 }, model: null, choices: {}, echo: null });

/** Progress across districts: money, upgrades and what the police have learned. */
export function createCampaign(storage = globalThis.localStorage) {
  let data = fresh();
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (saved && DISTRICTS[saved.district]) data = { ...fresh(), ...saved };
  } catch { /* unreadable save: start over */ }
  let model = createPlayerModel(data.model);

  const save = () => {
    try { storage?.setItem(KEY, JSON.stringify({ ...data, model: model.toJSON() })); } catch { /* storage blocked */ }
  };
  return {
    get data() { return data; },
    get model() { return model; },
    get district() { return DISTRICTS[data.district]; },
    get isLast() { return data.district === DISTRICTS.length - 1; },
    get started() { return data.district > 0; },
    save,
    reset() { data = fresh(); model = createPlayerModel(); save(); },
    /** Banks a cleared district. Returns true if that was the last one. */
    complete(sim) {
      data.bank += sim.cash;
      data.earned += sim.cash;
      data.takedowns += sim.takedowns;
      const won = data.district === DISTRICTS.length - 1;
      if (!won) data.district++;
      save();
      return won;
    },
    /** Ends the police chapter, caught or not. The story goes on either way. */
    finishHunt(sim) {
      data.echo = sim.outcome;
      return this.complete(sim);
    },
    /** Opens a chapter directly, for testing with ?chapter=. */
    jump(id) {
      const i = DISTRICTS.findIndex((d) => d.id === id);
      if (i >= 0) data.district = i;
    },
    /** Records a story decision and applies its price, once per chapter. */
    choose(chapter, id) {
      const option = choiceOf(chapter)?.options.find((o) => o.id === id);
      if (!option || data.choices[chapter]) return false;
      data.choices[chapter] = id;
      if (option.effect.bank) data.bank = Math.round(data.bank * option.effect.bank);
      save();
      return true;
    },
    /** What the story so far changes in this chapter's simulation. */
    effectFor(chapter) {
      if (chapter === 'causeway') return data.echo === 'caught' ? { tigers: -1 } : {};
      return choiceOf(chapter)?.options.find((o) => o.id === data.choices[chapter])?.effect ?? {};
    },
    buy(kind) {
      const level = data.upgrades[kind];
      if (level === undefined || level >= MAX_LEVEL || data.bank < priceOf(level)) return false;
      data.bank -= priceOf(level);
      data.upgrades[kind]++;
      save();
      return true;
    }
  };
}
