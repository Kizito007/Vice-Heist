import { clamp, dist } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { createBus } from '../core/events.js';
import { idle } from '../input/controls.js';
import { buildWorld } from './world.js';
import { createCar, stepCar, PLAYER_SPEC } from './car.js';
import { resolveWalls, separate } from './collisions.js';
import { dispatch } from '../ai/dispatcher.js';
import { driveUnit } from '../ai/driver.js';
import { driveEcho } from '../ai/echo.js';

const DISPATCH_EVERY = 0.4;

/**
 * The police chapter: the player is the hunter, and the car that flees takes its
 * turns from the player's own model. Same shape as createSim(), so the views, the
 * HUD and the sound can show either one. It reads the model but never trains it.
 */
export function createHunt({ district, model, seed = 1 }) {
  const world = buildWorld(district);
  const rng = createRng(seed);
  const bus = createBus();
  const rules = district.hunt;
  const s = world.nodes[world.startNode];
  const first = world.nodes[s.links[0]];
  const player = Object.assign(createCar(s.x, s.y, Math.atan2(first.y - s.y, first.x - s.x), { ...PLAYER_SPEC }), {
    hp: 100, maxHp: 100, nitro: 100, maxNitro: 100, nitroOn: false
  });

  function spot(min, max, from = player) {
    const near = world.nodes.filter((n) => dist(n, from) > min && dist(n, from) < max);
    return rng.pick(near.length ? near : world.nodes.filter((n) => n.id !== world.startNode));
  }
  const e = spot(700, 1100);
  const firstExit = rng.pick(e.links);
  const echo = Object.assign(createCar(e.x, e.y, Math.atan2(world.nodes[firstExit].y - e.y, world.nodes[firstExit].x - e.x), {
    ...PLAYER_SPEC, maxSpeed: rules.echoSpeed, nitroSpeed: rules.echoSpeed + 130
  }), { hp: 100, maxHp: 100, safe: 0, boost: 0, pinned: 0, from: e.id, path: [firstExit], lastTurn: null });

  const sim = {
    mode: 'hunt', world, bus, rng, player, model, echo,
    police: [], tigers: [], traffic: [], loot: null,
    cash: 0, drops: 0, takedowns: 0, heat: 5, hits: 0,
    exitOpen: false, running: true, outcome: null, time: 0, left: rules.time,
    plan: { head: null, routes: [], reach: new Map() }
  };
  for (let i = 0; i < rules.units; i++) {
    const n = spot(500, 1500, echo);
    const unit = createCar(n.x, n.y, 0, { maxSpeed: 400, accel: 540, nitroSpeed: 400, nitroAccel: 540, turn: 3.6, grip: 8 });
    sim.police.push(Object.assign(unit, { id: i + 1, gang: 'police', stun: 0, holding: false, order: { type: 'chase', node: null, path: [], p: 0, lead: 0 } }));
  }
  let dispatchWait = 0;
  let hurried = false;

  function placeLoot() {
    const n = spot(450, 1500, echo);
    sim.loot = { x: n.x, y: n.y, node: n.id };
  }
  placeLoot();

  function finish(outcome) {
    sim.running = false;
    sim.outcome = outcome;
    bus.emit(outcome, { x: echo.x, y: echo.y });
  }
  function context() {
    let threat = player;
    for (const u of sim.police) if (dist(u, echo) < dist(threat, echo)) threat = u;
    return { goal: sim.loot, threat, pressure: dist(threat, echo) < 420, lastTurn: echo.lastTurn };
  }

  function updatePlayer(controls, dt) {
    const wants = controls.nitro && controls.throttle > 0;
    player.nitroOn = wants && player.nitro > (player.nitroOn ? 0 : 8);
    player.nitro = clamp(player.nitro + (player.nitroOn ? -34 : 11) * dt, 0, player.maxNitro);
    stepCar(player, { ...controls, nitro: player.nitroOn }, dt);
    const impact = resolveWalls(player, world);
    if (impact > 90) bus.emit('impact', { impact, x: player.x, y: player.y });
  }

  function updateEcho(ctx, dt) {
    echo.safe -= dt;
    echo.boost -= dt;
    stepCar(echo, driveEcho(world, echo, model, rng, ctx, dt), dt);
    resolveWalls(echo, world);
    if (dist(echo, sim.loot) > 60) return;
    const { x, y } = sim.loot;
    sim.drops++;
    sim.left -= rules.dropCost;
    bus.emit('echoLoot', { x, y, seconds: rules.dropCost });
    placeLoot();
  }

  function updateUnits(ctx, dt) {
    const seen = {
      player: echo, track: { from: echo.from }, ctx, heat: sim.heat,
      units: sim.police.map((u) => ({ id: u.id, x: u.x, y: u.y, maxSpeed: u.spec.maxSpeed, stunned: false }))
    };
    dispatchWait -= dt;
    if (dispatchWait <= 0) {
      dispatchWait = DISPATCH_EVERY;
      const { orders, prediction } = dispatch(world, model, seen, district.police, new Map(sim.police.map((u) => [u.id, u.order])));
      sim.plan = prediction;
      for (const u of sim.police) u.order = orders.get(u.id);
    }
    for (const u of sim.police) {
      stepCar(u, driveUnit(world, u, seen, district.police, dt), dt);
      resolveWalls(u, world);
    }
  }

  /** The other units only get in Echo's way. Stopping it is the player's job. */
  function updateContacts() {
    const { police } = sim;
    police.forEach((u, i) => {
      for (const other of police.slice(i + 1)) separate(u, other);
      separate(u, player);
      separate(u, echo);
    });
    const hit = separate(player, echo);
    if (!hit || echo.safe > 0 || hit.closing < 30) return;
    // Damage follows impact speed: cutting Echo off beats bumping it from behind.
    const amount = clamp(hit.closing * rules.damage, 4, 45);
    echo.hp = Math.max(0, echo.hp - amount);
    echo.safe = 1.1; // one crash is one hit
    echo.boost = 1.3;
    const kick = 110 + clamp(hit.closing, 0, 400) * 0.4;
    echo.vx -= hit.nx * kick; echo.vy -= hit.ny * kick;
    player.vx += hit.nx * kick * 0.5; player.vy += hit.ny * kick * 0.5;
    sim.hits++;
    bus.emit('echoHit', { amount, left: echo.hp, x: hit.x, y: hit.y });
    if (echo.hp <= 0) finish('caught');
  }

  sim.step = (controls, dt) => {
    if (!sim.running) return;
    sim.time += dt;
    sim.left -= dt;
    const ctx = context();
    updatePlayer(controls ?? idle(), dt);
    updateEcho(ctx, dt);
    updateUnits(ctx, dt);
    updateContacts();
    if (!sim.running) return;
    if (!hurried && sim.left < 25) { hurried = true; bus.emit('hurry'); }
    if (sim.left <= 0) { sim.left = 0; finish('escaped'); }
  };
  return sim;
}
