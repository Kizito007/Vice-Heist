import { expect, it } from 'vitest';
import { createCampaign, priceOf } from '../src/campaign/campaign.js';
import { DISTRICTS } from '../src/districts/index.js';
import { LANGS } from '../src/ui/i18n.js';

const storage = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
};
it('moves through the districts, then wins', () => {
  const c = createCampaign(storage());
  const results = DISTRICTS.map(() => c.complete({ cash: 100, takedowns: 0 }));
  expect(results).toEqual([false, false, false, true]);
});
it('charges for upgrades and refuses when broke', () => {
  const c = createCampaign(storage());
  expect(c.buy('speed')).toBe(false);
  c.complete({ cash: priceOf(0) + 10, takedowns: 0 });
  expect(c.buy('speed')).toBe(true);
  expect(c.data).toMatchObject({ bank: 10, upgrades: { speed: 1 } });
});
it('restores progress, and ignores a broken save', () => {
  const s = storage();
  createCampaign(s).complete({ cash: 500, takedowns: 2 });
  expect(createCampaign(s).data).toMatchObject({ district: 1, bank: 500 });
  s.setItem('vice-heist-save-1', '{oops');
  expect(createCampaign(s).data.district).toBe(0);
});
it('has every text in both languages', () => {
  expect(Object.keys(LANGS.ar).sort()).toEqual(Object.keys(LANGS.en).sort());
});
