import { clamp, dist } from '../core/math.js';
import { speedOf } from '../sim/car.js';
import { t, money, spoken, language, applyLabels } from './i18n.js';
import { CAST, portrait } from '../story/characters.js';
import { turnAt } from '../ai/playerModel.js';

const $ = (id) => document.getElementById(id);
const ROWS = ['Palm', 'Coral', 'Marlin', 'Tide', 'Ember', 'Lantern', 'Harbor'];
const placeName = (world, node) => {
  const n = world.nodes[node];
  return `${ROWS[n.ty / 2]} & ${n.tx / 2 + 1}`;
};
const pct = (v) => Math.round(v * 100);

export function createHud() {
  const el = Object.fromEntries(['hud', 'cash', 'target', 'cash-bar', 'heat', 'hp', 'nitro', 'speed', 'brain', 'brain-next', 'brain-score', 'brain-habit', 'objective', 'toast', 'radio', 'minimap', 'arrow', 'call', 'flash'].map((k) => [k, $(k)]));
  const mini = el.minimap.getContext('2d');
  let lines = [];
  let quietUntil = 0;
  let flash = 0;

  function say(text, urgent = false) {
    const now = performance.now();
    if (!urgent && now < quietUntil) return; // keep the radio readable
    quietUntil = now + 1800;
    lines = [text, ...lines].slice(0, 3);
    el.radio.replaceChildren(...lines.map((l) => Object.assign(document.createElement('li'), { textContent: l })));
  }
  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.remove('show');
    void el.toast.offsetWidth;
    el.toast.classList.add('show');
  }

  /** Shows a character speaking while you drive, or hides the card. */
  function call(line) {
    el.call.hidden = !line;
    if (!line) return;
    const who = CAST[line.who];
    el.call.style.setProperty('--who', who.color);
    el.call.innerHTML = `${portrait(line.who)}<div><b>${language() === 'ar' ? who.ar : who.name}</b><p></p></div>`;
    el.call.querySelector('p').textContent = spoken(line);
  }

  function attach(sim) {
    lines = [];
    quietUntil = 0;
    call(null);
    const hunt = sim.mode === 'hunt';
    $('hp-label').dataset.t = hunt ? 'armorEcho' : 'armor';
    $('brain-title').dataset.t = hunt ? 'echoTitle' : 'brainTitle';
    applyLabels();
    el.heat.hidden = hunt;
    if (hunt) say(t('hTip'), true);
    say(t(hunt ? 'hStart' : 'rStart'), true);
    sim.bus.on('echoHit', (e) => { toast(`-${Math.round(e.amount)}%`); say(t('hHit', { left: Math.ceil(e.left) }), true); });
    sim.bus.on('echoLoot', (e) => say(t('hLoot', { n: e.seconds }), true));
    sim.bus.on('hurry', () => toast(t('hurry')));
    sim.bus.on('intercept', (e) => say(t(e.type === 'flank' ? 'rFlank' : 'rBlock', { unit: e.unit, place: placeName(sim.world, e.node), p: pct(e.p) })));
    sim.bus.on('decision', (e) => say(t(e.hit ? 'rRight' : 'rWrong', { turn: t(e.turn) })));
    sim.bus.on('takedown', (e) => { if (e.gang === 'police') say(t('rDown', { unit: e.unit }), true); toast(t('takedown')); });
    sim.bus.on('heat', (e) => say(t(e.up ? 'rUp' : 'rDownHeat', { heat: e.heat }), true));
    sim.bus.on('exitOpen', () => { say(t('rExit'), true); toast(t('exitToast')); });
    sim.bus.on('loot', (e) => toast(`+${money(e.value)}`));
    sim.bus.on('tigersArrive', () => say(t('rTigers'), true));
    sim.bus.on('stolen', () => toast(t('stolen')));
    sim.bus.on('recovered', (e) => toast(t('recovered', { cash: money(e.value) })));
    sim.bus.on('brawl', () => say(t('brawl'), true));
    sim.bus.on('damage', () => { flash = 0.55; });
  }

  function drawMap(sim, showBrain) {
    const { width: W, height: H } = el.minimap;
    const { world, player } = sim;
    const k = Math.min((W - 20) / world.width, (H - 20) / world.height);
    mini.setTransform(1, 0, 0, 1, 0, 0);
    mini.clearRect(0, 0, W, H);
    mini.setTransform(k, 0, 0, k, (W - world.width * k) / 2, (H - world.height * k) / 2);
    mini.strokeStyle = '#6a5494';
    mini.lineWidth = world.roadWidth * 0.45;
    mini.lineCap = 'round';
    mini.beginPath();
    for (const [a, b] of world.edges) {
      mini.moveTo(world.nodes[a].x, world.nodes[a].y);
      mini.lineTo(world.nodes[b].x, world.nodes[b].y);
    }
    mini.stroke();
    const dot = (p, color, r) => { mini.fillStyle = color; mini.beginPath(); mini.arc(p.x, p.y, r / k, 0, 7); mini.fill(); };
    if (showBrain) for (const [node, r] of sim.plan.reach) {
      mini.globalAlpha = clamp(r.p, 0.1, 0.9);
      dot(world.nodes[node], '#ff3fb4', 9);
    }
    mini.globalAlpha = 1;
    if (sim.loot) dot(sim.loot, '#ffd166', 7);
    if (sim.exitOpen) dot(world.nodes[world.exitNode], '#5dffa0', 9);
    for (const u of sim.police) dot(u, u.stun > 0 ? '#776a90' : '#4aa3ff', 5);
    for (const t of sim.tigers) { if (t.carrying) dot(t, '#ffd166', 9); dot(t, t.stun > 0 ? '#776a90' : '#ff8a1f', 5); }
    if (sim.echo) { dot(sim.echo, '#38e1ff', 9); dot(sim.echo, '#ffffff', 4); }
    mini.save();
    mini.translate(player.x, player.y);
    mini.rotate(player.angle);
    mini.fillStyle = '#fff';
    mini.beginPath();
    mini.moveTo(11 / k, 0); mini.lineTo(-7 / k, 7 / k); mini.lineTo(-7 / k, -7 / k);
    mini.fill();
    mini.restore();
  }

  /** project(x, y) gives screen position, supplied by the active renderer. */
  function update(sim, project, showBrain, dt) {
    const { player, world } = sim;
    const { target } = world.district;
    const { echo } = sim;
    el.cash.textContent = echo ? t('secs', { n: Math.ceil(sim.left) }) : money(sim.cash);
    el.target.textContent = echo ? t('huntClock') : `/ ${money(target)}`;
    el['cash-bar'].style.width = `${clamp(echo ? sim.left / world.district.hunt.time : sim.cash / target, 0, 1) * 100}%`;
    const armour = echo ?? player; // in the hunt, the bar to watch is Echo's
    el.hp.style.width = `${(armour.hp / armour.maxHp) * 100}%`;
    el.nitro.style.width = `${(player.nitro / player.maxNitro) * 100}%`;
    el.speed.textContent = Math.round(speedOf(player) * 0.24);
    if (el.heat.children.length !== 5) el.heat.replaceChildren(...Array.from({ length: 5 }, () => document.createElement('i')));
    [...el.heat.children].forEach((c, i) => c.classList.toggle('on', i < sim.heat));
    el.objective.textContent = echo ? t('huntGoal') : sim.exitOpen ? t('exit') : t('goal', { left: money(target - sim.cash) });

    el.brain.hidden = !showBrain;
    if (showBrain) {
      const [first] = sim.plan.routes;
      const watched = echo ?? player;
      const loc = world.locate(watched.x, watched.y);
      const from = loc?.edge?.find((n) => n !== sim.plan.head);
      if (first?.nodes.length > 1 && from !== undefined && loc.edge.includes(sim.plan.head)) {
        const [node, to] = first.nodes;
        const p = sim.plan.reach.get(to)?.p ?? first.p;
        el['brain-next'].textContent = t(echo ? 'echoNext' : 'next1', { turn: t(turnAt(world, from, node, to)), p: pct(p) });
      } else el['brain-next'].textContent = t('noNext');
      const { stats } = sim.model;
      el['brain-score'].textContent = !echo ? t('score', { hits: stats.hits, n: stats.decisions }) : stats.decisions ? t('builtFrom', { n: stats.decisions }) : t('builtNone');
      const h = sim.model.insight();
      el['brain-habit'].textContent = h ? t(h.mood === 'pressure' ? 'habit' : 'habitCalm', { turn: t(h.turn), p: pct(h.share) }) : '';
    }
    drawMap(sim, showBrain);

    const goal = echo ? echo : sim.exitOpen ? world.nodes[world.exitNode] : sim.loot;
    const at = goal && project(goal.x, goal.y);
    const m = 70;
    const off = at && (at.behind || at.x < m || at.y < m || at.x > innerWidth - m || at.y > innerHeight - m);
    el.arrow.hidden = !off || dist(goal, player) < 200;
    if (off) {
      const cx = innerWidth / 2;
      const cy = innerHeight / 2;
      const a = Math.atan2(at.y - cy, at.x - cx);
      const s = Math.min((cx - m) / Math.abs(Math.cos(a) || 1e-6), (cy - m) / Math.abs(Math.sin(a) || 1e-6), Math.min(cx, cy) * 0.8);
      el.arrow.style.left = `${cx + Math.cos(a) * s}px`;
      el.arrow.style.top = `${cy + Math.sin(a) * s}px`;
      el.arrow.style.transform = `rotate(${a}rad)`;
      el.arrow.style.borderLeftColor = echo ? '#38e1ff' : sim.exitOpen ? '#5dffa0' : '#ffd166';
    }
    flash = Math.max(0, flash - dt * 1.6);
    el.flash.style.opacity = flash;
  }
  return { attach, update, call, show: (on) => { el.hud.hidden = !on; if (!on) el.flash.style.opacity = 0; } };
}
