import { startLoop } from './core/loop.js';
import { createInput } from './input/input.js';
import { idle } from './input/controls.js';
import { createSim } from './sim/sim.js';
import { createBot } from './ai/bot.js';
import { createCampaign } from './campaign/campaign.js';
import { createRenderer2D } from './render/canvas/renderer2d.js';
import { createRenderer3D } from './render/three/renderer3d.js';
import { createAudio } from './audio/audio.js';
import { createHud } from './ui/hud.js';
import { screens, hideScreen, redrawScreen } from './ui/screens.js';
import { applyLabels, toggleLang } from './ui/i18n.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);

const campaign = createCampaign();
const audio = createAudio();
const hud = createHud();
let note = null;

const flat = createRenderer2D($('view2d'));
let solid = null;
if (params.get('view') !== '2d') {
  try { solid = createRenderer3D($('view3d')); } catch (err) { console.warn('3D view unavailable:', err.message); note = 'no3d'; }
}
let view = solid ?? flat;

let sim = null;
let state = 'menu'; // menu | playing | paused | over
let showBrain = true;
let bot = null;

function useView(next) {
  view = next;
  $('view3d').hidden = view !== solid;
  $('view2d').hidden = view !== flat;
}
function newSim() {
  const seed = Number(params.get('seed')) || (Date.now() % 1e9);
  sim = createSim({ district: campaign.district, model: campaign.model, upgrades: campaign.data.upgrades, seed });
  solid?.load(sim);
  flat.load(sim);
}
function toMenu() {
  newSim();
  state = 'menu';
  hud.show(false);
  screens.menu(campaign, note, (act) => {
    if (act === 'new') campaign.reset();
    play();
  });
}
function play() {
  newSim();
  const run = sim;
  audio.start();
  audio.attach(run);
  hud.attach(run);
  bot = params.has('autopilot') ? createBot() : null;
  run.bus.on('wrecked', ({ reason }) => {
    campaign.save(); // the police remember, even when you lose
    end(() => screens.wrecked(run, campaign, reason, (act) => (act === 'retry' ? play() : toMenu())));
  });
  run.bus.on('cleared', () => {
    const from = campaign.district.id;
    const won = campaign.complete(run);
    end(() => {
      if (won) return screens.won(run, campaign, () => { campaign.reset(); toMenu(); });
      const shop = () => screens.cleared(run, campaign, from, (act) => {
        if (act.startsWith('buy:')) { campaign.buy(act.slice(4)); shop(); } else play();
      });
      shop();
    });
  });
  state = 'playing';
  hideScreen();
  hud.show(true);
}
function end(showScreen) {
  state = 'over';
  setTimeout(() => { hud.show(false); showScreen(); }, 900);
}
function pause() {
  if (state !== 'playing') return;
  state = 'paused';
  screens.paused((act) => (act === 'resume' ? resume() : toMenu()));
}
function resume() {
  if (state !== 'paused') return;
  state = 'playing';
  hideScreen();
}

const input = createInput({
  touchRoot: $('touch'),
  onKey(code) {
    if (code === 'KeyB') showBrain = !showBrain;
    if (code === 'KeyM') audio.toggleMute();
    if (code === 'KeyV' && solid) useView(view === solid ? flat : solid);
    if (code === 'Escape') (state === 'paused' ? resume : pause)();
    if (code === 'Digit0' || code === 'Numpad0') { toggleLang(); redrawScreen(); }
  }
});
addEventListener('blur', pause);

useView(view);
applyLabels();
toMenu();

startLoop(
  (dt) => {
    if (state !== 'playing') return;
    sim.step(bot ? bot(sim, dt) : input.read(), dt);
  },
  (alpha, dt) => {
    const menu = state === 'menu';
    view.render(state === 'playing' ? alpha : 1, state === 'paused' ? 0 : dt, { showBrain, menu });
    if (state === 'playing' || state === 'over') hud.update(sim, view.project, showBrain, dt);
    audio.update(state === 'playing' ? sim : null);
  }
);

// Read-only window for the browser tests.
window.__viceHeist = {
  get state() { return state; },
  get sim() { return sim; },
  get campaign() { return campaign; },
  get is3d() { return view === solid; },
  get quality() { return solid?.quality; },
  idle
};
