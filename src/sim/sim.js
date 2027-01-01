import { clamp, dist } from '../core/math.js';
import { createRng } from '../core/rng.js';
import { createBus } from '../core/events.js';
import { idle } from '../input/controls.js';
import { buildWorld } from './world.js';
import { createCar, stepCar, speedOf, PLAYER_SPEC } from './car.js';
import { resolveWalls, separate } from './collisions.js';
import { dispatch } from '../ai/dispatcher.js';
import { driveUnit } from '../ai/driver.js';
import { assignTigers, driveTiger } from '../ai/tigers.js';
import { turnAt } from '../ai/playerModel.js';

const DISPATCH_EVERY = 0.4;
const ESCAPE_RANGE = 620;
const ESCAPE_TIME = 7;
const RAM_SPEED = 300;

/** One run through one district. No graphics, sound or DOM in here. */
export function createSim({ district, model, upgrades = {}, effect = {}, seed = 1 }) {
  const world = buildWorld(district);
  const rng = createRng(seed);
  const bus = createBus();
  const { speed = 0, armor = 0, nitro = 0 } = upgrades;

  const s = world.nodes[world.startNode];
  const first = world.nodes[s.links[0]];
  const player = Object.assign(
    createCar(s.x, s.y, Math.atan2(first.y - s.y, first.x - s.x), {
      ...PLAYER_SPEC,
      maxSpeed: PLAYER_SPEC.maxSpeed + speed * 22,
      nitroSpeed: PLAYER_SPEC.nitroSpeed + speed * 22
    }),
    { hp: 100 + armor * 30, maxHp: 100 + armor * 30, nitro: 100 + nitro * 35, maxNitro: 100 + nitro * 35, nitroOn: false, safe: 1.5 }
  );

  const sim = {
    world, bus, rng, player, model,
    police: [], tigers: [], tigersHere: false, traffic: [], loot: null,
    cash: 0, drops: 0, takedowns: 0, heat: district.startHeat,
    exitOpen: false, running: true, outcome: null, time: 0,
    escape: 0, plan: { head: null, routes: [], reach: new Map() },
    track: { from: null, node: null, edge: null, lastTurn: null, ctx: null }
  };
  let nextId = 1;
  let spawnWait = 2;
  let dispatchWait = 0;
  let tigerWait = 0;
  let tigerPlan = 0;
  let brawlWait = 0;
  const policeLimit = () => Math.max(1, district.police.units + (sim.heat - 1) * district.police.perHeat + (effect.police ?? 0));
  const tigerLimit = district.tigers ? Math.max(1, district.tigers.units + (effect.tigers ?? 0)) : 0;
  let announced = '';

  // ---- setup ----
  function placeLoot() {
    const far = world.nodes.filter((n) => n.id !== world.exitNode && dist(n, player) > 480 && dist(n, player) < 1700);
    const n = rng.pick(far.length ? far : world.nodes);
    sim.loot = { x: n.x, y: n.y, node: n.id, value: 1500 + sim.heat * 400 };
  }

  function spawnPoint() {
    const spots = world.nodes.filter((n) => dist(n, player) > 700 && dist(n, player) < 1500);
    return rng.pick(spots.length ? spots : world.nodes.filter((m) => dist(m, player) > 450));
  }

  function spawnTiger() {
    const n = spawnPoint();
    if (!n) return;
    const car = createCar(n.x, n.y, Math.atan2(player.y - n.y, player.x - n.x), {
      maxSpeed: 395, accel: 560, nitroSpeed: 395, nitroAccel: 560, turn: 3.6, grip: 7
    });
    sim.tigers.push(Object.assign(car, { id: nextId++, gang: 'tigers', stun: 0, job: 'swarm', path: [], carrying: 0 }));
    tigerPlan = 0;
  }

  function spawnUnit() {
    const n = spawnPoint();
    if (!n) return;
    const pace = 385 + sim.heat * 14;
    const unit = createCar(n.x, n.y, Math.atan2(player.y - n.y, player.x - n.x), {
      maxSpeed: pace, accel: 540, nitroSpeed: pace, nitroAccel: 540, turn: 3.6, grip: 8
    });
    sim.police.push(Object.assign(unit, {
      id: nextId++, gang: 'police', stun: 0, holding: false, order: { type: 'chase', node: null, path: [], p: 0, lead: 0 }
    }));
    dispatchWait = 0;
  }

  for (let i = 0; i < district.traffic; i++) {
    const [from, to] = rng.pick(world.edges);
    const a = world.nodes[from];
    if (dist(a, player) < 300) continue;
    const car = createCar(a.x, a.y, 0, PLAYER_SPEC);
    sim.traffic.push(Object.assign(car, { id: i, from, to, stop: 0, pace: 105 + rng.int(40) }));
  }
  placeLoot();

  // ---- what the police are allowed to know ----
  function context() {
    let threat = null;
    let gap = Infinity;
    for (const u of [...sim.police, ...sim.tigers]) {
      const d = dist(u, player);
      if (u.stun <= 0 && d < gap) { gap = d; threat = { x: u.x, y: u.y }; }
    }
    const g = sim.exitOpen ? world.nodes[world.exitNode] : sim.loot;
    return { goal: g && { x: g.x, y: g.y }, threat, pressure: gap < 420, lastTurn: sim.track.lastTurn };
  }
  const observe = () => ({
    player: { x: player.x, y: player.y, vx: player.vx, vy: player.vy, angle: player.angle },
    track: { from: sim.track.from },
    ctx: sim.track.node !== null && sim.track.ctx ? sim.track.ctx : context(),
    heat: sim.heat,
    units: sim.police.map((u) => ({ id: u.id, x: u.x, y: u.y, maxSpeed: u.spec.maxSpeed, stunned: u.stun > 0 }))
  });

  /** Watches junctions and teaches the model each time the player picks an exit. */
  function trackRoute() {
    const loc = world.locate(player.x, player.y);
    const t = sim.track;
    if (!loc) return;
    if (loc.node !== null) {
      if (t.node === loc.node) return;
      t.from = t.edge?.includes(loc.node) ? t.edge.find((n) => n !== loc.node) : null;
      t.node = loc.node;
      t.edge = null;
      t.ctx = context();
      return;
    }
    if (t.node !== null && t.from !== null && loc.edge.includes(t.node)) {
      const to = loc.edge.find((n) => n !== t.node);
      const seen = model.observe(world, { from: t.from, node: t.node, to, ctx: t.ctx });
      t.lastTurn = turnAt(world, t.from, t.node, to);
      if (seen && !seen.forced) bus.emit('decision', { ...seen, node: t.node, to });
    }
    t.edge = loc.edge;
    t.node = null;
  }

  // ---- outcomes ----
  function finish(outcome, reason) {
    if (!sim.running) return;
    sim.running = false;
    sim.outcome = outcome;
    bus.emit(outcome, { reason, x: player.x, y: player.y });
  }
  function hurt(amount, reason, x, y) {
    if (player.safe > 0) return;
    player.hp = Math.max(0, player.hp - amount);
    player.safe = 0.9; // time to escape before the next hit counts
    bus.emit('damage', { amount, x, y });
    if (player.hp <= 0) finish('wrecked', reason);
  }
  function earn(amount) {
    sim.cash += amount;
    if (sim.exitOpen || sim.cash < district.target) return;
    sim.exitOpen = true;
    sim.loot = null;
    bus.emit('exitOpen', world.nodes[world.exitNode]);
  }
  function setHeat(h) {
    const next = clamp(h, district.startHeat, 5);
    if (next === sim.heat) return;
    bus.emit('heat', { heat: next, up: next > sim.heat });
    sim.heat = next;
  }

  // ---- per-step updates ----
  function updatePlayer(controls, dt) {
    player.safe -= dt;
    const wants = controls.nitro && controls.throttle > 0;
    player.nitroOn = wants && player.nitro > (player.nitroOn ? 0 : 8);
    player.nitro = clamp(player.nitro + (player.nitroOn ? -34 : 11) * dt, 0, player.maxNitro);
    stepCar(player, { ...controls, nitro: player.nitroOn }, dt);
    const impact = resolveWalls(player, world);
    if (impact > 90) bus.emit('impact', { impact, x: player.x, y: player.y });
    if (impact > 300) hurt(clamp((impact - 260) * 0.035, 2, 12), 'wall', player.x, player.y);
    trackRoute();

    if (sim.loot && dist(player, sim.loot) < 52) {
      const { value, x, y } = sim.loot;
      sim.drops++;
      player.nitro = Math.min(player.maxNitro, player.nitro + 30);
      player.hp = Math.min(player.maxHp, player.hp + 8);
      sim.loot = null;
      bus.emit('loot', { value, x, y });
      earn(value);
      if (sim.drops % 2 === 0) setHeat(sim.heat + 1);
      if (!sim.exitOpen) placeLoot();
    }
    if (sim.exitOpen && dist(player, world.nodes[world.exitNode]) < 75) finish('cleared');
  }

  function updatePolice(dt) {
    const rules = district.police;
    spawnWait -= dt;
    if (sim.police.length < policeLimit() && spawnWait <= 0) {
      spawnUnit();
      spawnWait = 2.4;
    }
    // Units left far behind are replaced by new ones closer in.
    sim.police = sim.police.filter((u) => dist(u, player) < 1900);

    const seen = observe();
    dispatchWait -= dt;
    if (dispatchWait <= 0) {
      dispatchWait = DISPATCH_EVERY;
      const before = new Map(sim.police.map((u) => [u.id, u.order]));
      const { orders, prediction } = dispatch(world, model, seen, rules, before);
      sim.plan = prediction;
      for (const u of sim.police) u.order = orders.get(u.id);
      const lead = sim.police.filter((u) => u.order.type !== 'chase').sort((a, b) => b.order.p - a.order.p)[0];
      const key = lead ? `${lead.id}:${lead.order.node}` : '';
      if (lead && key !== announced) bus.emit('intercept', { unit: lead.id, node: lead.order.node, p: lead.order.p, type: lead.order.type });
      announced = key;
    }

    for (const u of sim.police) moveChaser(u, () => driveUnit(world, u, seen, rules, dt), dt);
    coolDown(dt);
  }

  /** Steps one chaser, or spins it out if it has been rammed. */
  function moveChaser(u, drive, dt) {
    if (u.stun > 0) {
      u.stun -= dt;
      u.prev = { x: u.x, y: u.y, angle: u.angle };
      u.vx *= Math.exp(-3.5 * dt);
      u.vy *= Math.exp(-3.5 * dt);
      u.angle += clamp(u.stun, 0, 1) * 5 * dt;
      u.x += u.vx * dt;
      u.y += u.vy * dt;
    } else {
      stepCar(u, drive(), dt);
    }
    resolveWalls(u, world);
  }

  function updateTigers(dt) {
    const gang = district.tigers;
    if (!gang) return;
    if (!sim.tigersHere) {
      if (sim.drops < gang.afterDrops || sim.time < 4) return;
      sim.tigersHere = true;
      bus.emit('tigersArrive');
    }
    tigerWait -= dt;
    if (sim.tigers.length < tigerLimit && tigerWait <= 0) { spawnTiger(); tigerWait = 3; }
    sim.tigers = sim.tigers.filter((t) => t.carrying || dist(t, player) < 1900);
    tigerPlan -= dt;
    if (tigerPlan <= 0) { tigerPlan = 0.5; assignTigers(world, sim.tigers, player, sim.loot); }
    for (const t of sim.tigers) {
      t.spec.maxSpeed = t.carrying ? 330 : 395; // a loaded car can be caught
      moveChaser(t, () => driveTiger(world, t, player, sim.loot, dt), dt);
      if (sim.loot && t.stun <= 0 && !t.carrying && dist(t, sim.loot) < 45) {
        t.carrying = sim.loot.value;
        bus.emit('stolen', { value: t.carrying, x: t.x, y: t.y });
        placeLoot();
        tigerPlan = 0;
      }
    }
  }

  /** Cars hitting cars: chasers against each other, then against the player. */
  function updateContacts(dt) {
    brawlWait -= dt;
    const chasers = [...sim.police, ...sim.tigers];
    for (let i = 0; i < chasers.length; i++) {
      for (let j = i + 1; j < chasers.length; j++) {
        const [a, b] = [chasers[i], chasers[j]];
        const hit = separate(a, b);
        if (!hit || a.gang === b.gang || a.stun > 0 || b.stun > 0 || hit.closing < 110) continue;
        // Police and Tigers are not friends: the slower car comes off worse.
        const loser = speedOf(a) < speedOf(b) ? a : b;
        loser.stun = 2.2;
        if (brawlWait <= 0) { brawlWait = 2; bus.emit('brawl', { x: hit.x, y: hit.y }); }
      }
    }
    for (const u of chasers) {
      const hit = separate(player, u);
      if (!hit || u.stun > 0) continue;
      const { nx, ny } = hit;
      if (player.nitroOn && speedOf(player) > RAM_SPEED && hit.closing > 80) {
        u.stun = 3;
        u.vx = -nx * 380; u.vy = -ny * 380;
        sim.takedowns++;
        bus.emit('takedown', { unit: u.id, gang: u.gang, x: hit.x, y: hit.y, value: 500 });
        const back = u.carrying ?? 0;
        if (back) { u.carrying = 0; bus.emit('recovered', { value: back, x: hit.x, y: hit.y }); }
        earn(500 + back);
      } else {
        const kick = 90 + clamp(hit.closing, 0, 300) * 0.35;
        player.vx += nx * kick; player.vy += ny * kick;
        u.vx -= nx * kick; u.vy -= ny * kick;
        hurt(clamp(4 + hit.closing * 0.025, 4, 14), u.gang, hit.x, hit.y);
      }
    }
  }

  function coolDown(dt) {

    // Losing every unit for a while cools the heat down.
    const spotted = sim.police.some((u) => u.stun <= 0 && dist(u, player) < ESCAPE_RANGE);
    sim.escape = spotted || !sim.police.length || sim.heat <= district.startHeat ? 0 : sim.escape + dt;
    if (sim.escape > ESCAPE_TIME) { sim.escape = 0; setHeat(sim.heat - 1); }
    if (sim.police.length > policeLimit()) {
      const far = [...sim.police].sort((a, b) => dist(b, player) - dist(a, player))[0];
      if (dist(far, player) > 900) sim.police.splice(sim.police.indexOf(far), 1);
    }
  }

  function updateTraffic(dt) {
    for (const t of sim.traffic) {
      t.prev = { x: t.x, y: t.y, angle: t.angle };
      const a = world.nodes[t.from];
      const b = world.nodes[t.to];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const lane = world.roadWidth * 0.24;
      const goal = { x: b.x - Math.sin(ang) * lane, y: b.y + Math.cos(ang) * lane }; // drive on the right
      if (t.stop > 0) {
        t.stop -= dt;
        t.vx *= Math.exp(-4 * dt); t.vy *= Math.exp(-4 * dt);
      } else {
        const d = dist(t, goal) || 1;
        const want = Math.atan2(goal.y - t.y, goal.x - t.x);
        t.angle += Math.atan2(Math.sin(want - t.angle), Math.cos(want - t.angle)) * Math.min(1, 7 * dt);
        t.vx = ((goal.x - t.x) / d) * t.pace; t.vy = ((goal.y - t.y) / d) * t.pace;
        if (d < 14) {
          const onward = b.links.filter((n) => n !== t.from);
          t.from = t.to;
          t.to = onward.length ? rng.pick(onward) : a.id;
        }
      }
      t.x += t.vx * dt; t.y += t.vy * dt;
      resolveWalls(t, world);
      for (const u of [...sim.police, ...sim.tigers]) if (separate(u, t)) t.stop = 0.8;
      const hit = separate(player, t);
      if (hit) {
        t.stop = 2.5;
        t.vx = -hit.nx * 200; t.vy = -hit.ny * 200;
        if (hit.closing > 60) {
          player.vx += hit.nx * hit.closing * 0.5; player.vy += hit.ny * hit.closing * 0.5;
          bus.emit('impact', { impact: hit.closing, x: hit.x, y: hit.y });
          hurt(clamp(hit.closing * 0.015, 1, 7), 'traffic', hit.x, hit.y);
        }
      }
    }
  }

  sim.step = (controls, dt) => {
    if (!sim.running) return;
    sim.time += dt;
    updatePlayer(controls ?? idle(), dt);
    if (sim.running) updatePolice(dt);
    if (sim.running) updateTigers(dt);
    if (sim.running) updateContacts(dt);
    if (sim.running) updateTraffic(dt);
  };
  return sim;
}
