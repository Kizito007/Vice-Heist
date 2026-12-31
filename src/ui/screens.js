import { t, money } from './i18n.js';
import { UPGRADES, MAX_LEVEL, priceOf } from '../campaign/campaign.js';

const root = document.getElementById('screen');
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–');
const actions = (list) => `<div class="actions">${list.map(([id, label, quiet]) => `<button data-act="${id}" class="${quiet ? 'quiet' : ''}">${label}</button>`).join('')}</div>`;

let redraw = null;
function show(html, on) {
  root.innerHTML = `<div class="card">${html()}</div>`;
  root.onclick = (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act) on(act);
  };
  redraw = () => show(html, on);
  root.querySelector('.actions button')?.focus();
}
export const hideScreen = () => { root.replaceChildren(); redraw = null; };
export const redrawScreen = () => redraw?.();

const key = (k, label) => `<li><kbd>${k}</kbd>${t(label)}</li>`;
const habit = (model) => {
  const h = model.insight();
  return h ? `<p>${t(h.mood === 'pressure' ? 'habit' : 'habitCalm', { turn: t(h.turn), p: Math.round(h.share * 100) })}.</p>` : '';
};
const facts = (sim, { stats }) => `<dl class="facts">
  <div><dt>${t('fCash')}</dt><dd>${money(sim.cash)}</dd></div>
  <div><dt>${t('fDown')}</dt><dd>${sim.takedowns}</dd></div>
  <div><dt>${t('fGuess')}</dt><dd>${pct(stats.hits, stats.decisions)}</dd></div>
  <div><dt>${t('fBase')}</dt><dd>${pct(stats.baseline, stats.decisions)}</dd></div></dl>`;

export const screens = {
  menu: (campaign, note, on) => show(() => `<h1>${t('title')}</h1><p>${t('tagline')}</p>${note ? `<p>${t(note)}</p>` : ''}
    <ul class="keys">${key('WASD', 'kDrive')}${key('Shift', 'kNitro')}${key('Space', 'kDrift')}${key('B', 'kBrain')}${key('V', 'kView')}${key('Esc', 'kPause')}${key('M', 'kMute')}<li>${t('kPad')}</li></ul>
    ${actions(campaign.started ? [['play', t('resume', { name: t(campaign.district.id) })], ['new', t('newGame'), 1]] : [['play', t('play')]])}`, on),
  paused: (on) => show(() => `<h1>${t('paused')}</h1>${actions([['resume', t('goOn')], ['menu', t('menu'), 1]])}`, on),
  wrecked: (sim, campaign, reason, on) => show(() => `<h1>${t('wrecked')}</h1><p>${t(reason)} ${t('retryText')}</p>${facts(sim, campaign.model)}${habit(campaign.model)}${actions([['retry', t('again')], ['menu', t('menu'), 1]])}`, on),
  won: (sim, campaign, on) => show(() => `<h1>${t('wonTitle')}</h1><p>${t('wonText')}</p>${facts({ cash: campaign.data.earned, takedowns: campaign.data.takedowns }, campaign.model)}${habit(campaign.model)}${actions([['new', t('newGame')]])}`, on),
  cleared: (sim, campaign, from, on) => show(() => `<h1>${t('cleared', { name: t(from) })}</h1>${facts(sim, campaign.model)}${habit(campaign.model)}
    <p>${t('bank', { cash: money(campaign.data.bank) })}</p>
    <div class="shop">${UPGRADES.map((u) => {
      const lvl = campaign.data.upgrades[u];
      const maxed = lvl >= MAX_LEVEL;
      return `<div><b>${t(u)}</b><p>${t(`${u}D`)}. ${t('level', { n: lvl })}</p><button data-act="buy:${u}" ${maxed || campaign.data.bank < priceOf(lvl) ? 'disabled' : ''}>${maxed ? t('max') : t('buy', { price: money(priceOf(lvl)) })}</button></div>`;
    }).join('')}</div>${actions([['next', t('next', { name: t(campaign.district.id) })]])}`, on)
};
