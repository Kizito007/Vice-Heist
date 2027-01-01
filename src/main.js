import { startLoop } from './core/loop.js';
import { createInput } from './input/input.js';
import { idle } from './input/controls.js';
import { createRun } from './sim/run.js';
import { createBot, createHunterBot } from './ai/bot.js';
import { createCampaign } from './campaign/campaign.js';
import { createRenderer2D } from './render/canvas/renderer2d.js';
import { createRenderer3D } from './render/three/renderer3d.js';
import { createAudio } from './audio/audio.js';
import { createHud } from './ui/hud.js';
import { createVoice } from './audio/voice.js';
import { createDirector } from './story/director.js';
import { introOf, choiceOf } from './story/script.js';
import { screens, hideScreen, redrawScreen, playScene } from './ui/screens.js';
import { applyLabels, toggleLang, language } from './ui/i18n.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);

// ?chapter=docks opens a chapter for testing and leaves the real save alone.
const jump = params.get('chapter');
const campaign = jump
  ? createCampaign({ getItem: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, setItem() {} })
  : createCampaign();
if (jump) campaign.jump(jump);
const audio = createAudio();
const voice = createVoice();
const hud = createHud();
let note = null;

const flat = createRenderer2D($('view2d'));
let solid = null;
if (params.get('view') !== '2d') {
  try { solid = createRenderer3D($('view3d')); } catch (err) { console.warn('3D view unavailable:', err.message); note = 'no3d'; }
}
let view = solid ?? flat;

let sim = null;
let state = 'menu'; // menu | story | playing | paused | over
let showBrain = true;
let bot = null;
let director = null;

function useView(next) {
  view = next;
  $('view3d').hidden = view !== solid;
  $('view2d').hidden = view !== flat;
}
function newSim() {
  const seed = Number(params.get('seed')) || (Date.now() % 1e9);
  sim = createRun({ district: campaign.district, model: campaign.model, upgrades: campaign.data.upgrades, effect: campaign.effectFor(campaign.district.id), seed });
  solid?.load(sim);
  flat.load(sim);
}
function toMenu() {
  newSim();
  state = 'menu';
  hud.show(false);
  screens.menu(campaign, note, (act) => {
    if (act === 'new') campaign.reset();
    chapter();
  });
}
/** Story scene for the current district, then the drive. */
function chapter() {
  audio.start();
  const id = campaign.district.id;
  const choice = campaign.data.choices[id] ? null : choiceOf(id);
  newSim();
  state = 'story';
  hud.show(false);
  playScene(introOf(id), choice, {
    onLine: (line) => voice.say(line, language()),
    done: (pick) => { if (pick) campaign.choose(id, pick); play(); }
  });
}
function play() {
  voice.stop();
  newSim();
  const run = sim;
  audio.start();
  audio.attach(run);
  hud.attach(run);
  director = createDirector(campaign.district.id, run.bus, (line) => {
    hud.call(line);
    if (line) voice.say(line, language());
  });
  bot = params.has('autopilot') ? (run.mode === 'hunt' ? createHunterBot() : createBot()) : null;
  run.bus.on('wrecked', ({ reason }) => {
    campaign.save(); // the police remember, even when you lose
    end(() => screens.wrecked(run, campaign, reason, (act) => (act === 'retry' ? play() : toMenu())));
  });
  run.bus.on('cleared', () => {
    const from = campaign.district.id;
    const won = campaign.complete(run);
    end(() => {
      if (won) {
        const finale = () => screens.won(run, campaign, () => { campaign.reset(); toMenu(); });
        return playScene(introOf('ending'), null, { onLine: (line) => voice.say(line, language()), done: finale });
      }
      const shop = () => screens.cleared(run, campaign, from, (act) => {
        if (act.startsWith('buy:')) { campaign.buy(act.slice(4)); shop(); } else chapter();
      });
      shop();
    });
  });
  run.bus.on('caught', () => {
    campaign.finishHunt(run);
    end(() => screens.caught(run, campaign, chapter));
  });
  run.bus.on('escaped', () => end(() => screens.escaped(run, (act) => {
    if (act === 'retry') return play();
    campaign.finishHunt(run);
    chapter();
  })));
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
    if (code === 'KeyM') { audio.toggleMute(); voice.toggleMute(); }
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
    director.update(dt);
  },
  (alpha, dt) => {
    const menu = state === 'menu' || state === 'story';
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
