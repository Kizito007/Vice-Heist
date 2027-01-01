import { lerp, lerpAngle, clamp } from '../../core/math.js';
import { speedOf } from '../../sim/car.js';

/** Flat fallback view. Same interface as the 3D renderer. */
export function createRenderer2D(canvas) {
  const g = canvas.getContext('2d');
  let sim = null;
  let sparks = [];
  let zoom = 1;
  let cam = { x: 0, y: 0 };
  let clock = 0;

  const burst = (x, y, color, n) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 7;
      const v = 60 + Math.random() * 260;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, color });
    }
  };
  function load(next) {
    sim = next;
    sparks = [];
    cam = { x: sim.player.x, y: sim.player.y };
    sim.bus.on('loot', (e) => burst(e.x, e.y, '#ffd166', 24));
    sim.bus.on('takedown', (e) => burst(e.x, e.y, '#38e1ff', 30));
    sim.bus.on('echoHit', (e) => burst(e.x, e.y, '#38e1ff', 30));
    sim.bus.on('impact', (e) => burst(e.x, e.y, '#ffb347', 8));
  }
  function car(c, alpha, body, roof, flash) {
    g.save();
    g.translate(lerp(c.prev.x, c.x, alpha), lerp(c.prev.y, c.y, alpha));
    g.rotate(lerpAngle(c.prev.angle, c.angle, alpha));
    g.fillStyle = 'rgba(255,240,200,.13)';
    g.beginPath(); g.moveTo(18, 0); g.lineTo(150, -42); g.lineTo(150, 42); g.fill();
    g.fillStyle = body; g.fillRect(-22, -11, 44, 22);
    g.fillStyle = roof; g.fillRect(-11, -8, 20, 16);
    if (flash) { g.fillStyle = Math.floor(clock * 8 + (c.id ?? 0)) % 2 ? '#ff2a4d' : '#3f8cff'; g.fillRect(-3, -9, 5, 18); }
    g.restore();
  }
  function render(alpha, dt, { showBrain }) {
    clock += dt;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const w = Math.floor(innerWidth * ratio);
    const h = Math.floor(innerHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = '#120a22';
    g.fillRect(0, 0, innerWidth, innerHeight);
    if (!sim) return;
    const { player, world } = sim;
    const ease = 1 - Math.exp(-6 * dt);
    cam.x = lerp(cam.x, player.x + player.vx * 0.45, ease);
    cam.y = lerp(cam.y, player.y + player.vy * 0.45, ease);
    zoom = lerp(zoom, 1 - clamp(speedOf(player) / 660, 0, 1) * 0.3, 1 - Math.exp(-2 * dt));
    g.save();
    g.translate(innerWidth / 2, innerHeight / 2);
    g.scale(zoom, zoom);
    g.translate(-cam.x, -cam.y);
    g.fillStyle = '#2a2140'; g.fillRect(0, 0, world.width, world.height);
    g.setLineDash([24, 26]); g.strokeStyle = 'rgba(255,209,102,.4)'; g.lineWidth = 3;
    g.beginPath();
    for (const [a, b] of world.edges) { g.moveTo(world.nodes[a].x, world.nodes[a].y); g.lineTo(world.nodes[b].x, world.nodes[b].y); }
    g.stroke(); g.setLineDash([]);
    g.fillStyle = world.district.solid === 'water' ? '#10304f' : '#160d2b';
    g.strokeStyle = world.district.accent; g.lineWidth = 3;
    for (const s of world.solids) { g.fillRect(s.x, s.y, s.w, s.h); g.strokeRect(s.x + 2, s.y + 2, s.w - 4, s.h - 4); }
    if (showBrain) {
      for (const r of sim.plan.routes) {
        g.globalAlpha = clamp(r.p, 0.08, 0.8); g.strokeStyle = '#ff3fb4'; g.lineWidth = 14;
        g.beginPath(); r.nodes.forEach((n, i) => g[i ? 'lineTo' : 'moveTo'](world.nodes[n].x, world.nodes[n].y)); g.stroke();
      }
      g.globalAlpha = 0.9; g.strokeStyle = '#4aa3ff'; g.lineWidth = 5;
      for (const u of sim.police) if (u.order.node !== null) {
        const n = world.nodes[u.order.node];
        g.beginPath(); g.arc(n.x, n.y, 46, 0, 7); g.stroke();
      }
      g.globalAlpha = 1;
    }
    const mark = (p, color, r) => { g.fillStyle = color; g.beginPath(); g.arc(p.x, p.y, r + Math.sin(clock * 5) * 4, 0, 7); g.fill(); };
    if (sim.loot) mark(sim.loot, '#ffd166', 24);
    if (sim.exitOpen) mark(world.nodes[world.exitNode], '#5dffa0', 50);
    for (const c of sim.traffic) car(c, alpha, '#8d7fae', '#3a2f55');
    for (const c of sim.police) car(c, alpha, '#e8eefc', '#17204a', c.stun <= 0);
    for (const c of sim.tigers) car(c, alpha, '#ff7a12', c.carrying ? '#ffd166' : '#120a10');
    if (sim.echo) car(sim.echo, alpha, '#38e1ff', '#0b2c3a');
    if (sim.mode === 'hunt') car(player, alpha, '#ffffff', '#17204a', true);
    else car(player, alpha, '#ff3fb4', '#2b0f3a');
    if (player.nitroOn) burst(player.x - Math.cos(player.angle) * 24, player.y - Math.sin(player.angle) * 24, '#38e1ff', 1);
    sparks = sparks.filter((s) => (s.life -= dt) > 0);
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; g.globalAlpha = s.life * 2; g.fillStyle = s.color; g.fillRect(s.x - 3, s.y - 3, 6, 6); }
    g.globalAlpha = 1;
    g.restore();
  }
  const project = (x, y) => ({ x: innerWidth / 2 + (x - cam.x) * zoom, y: innerHeight / 2 + (y - cam.y) * zoom, behind: false });
  return { canvas, load, render, project };
}
