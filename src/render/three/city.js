import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import { UNIT } from './scale.js';

function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function groundTexture(world) {
  const { width: W, height: H, nodes, edges, solids, roadWidth, district } = world;
  const k = Math.min(1, 4096 / Math.max(W, H));
  return paint(Math.round(W * k), Math.round(H * k), (g) => {
    g.scale(k, k);
    g.fillStyle = '#2b2442'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { // worn asphalt
      g.fillStyle = i % 2 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.09)';
      g.fillRect((i * 997.3) % W, (i * 613.7) % H, 14 + (i % 40), 4 + (i % 9));
    }
    g.strokeStyle = '#e8b04f'; g.lineWidth = 4; g.setLineDash([30, 30]);
    g.beginPath();
    for (const [a, b] of edges) {
      const [p, q] = [nodes[a], nodes[b]];
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      const [ux, uy] = [(q.x - p.x) / d, (q.y - p.y) / d];
      const cut = roadWidth * 0.62;
      g.moveTo(p.x + ux * cut, p.y + uy * cut);
      g.lineTo(q.x - ux * cut, q.y - uy * cut);
    }
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = 'rgba(240,232,255,.42)'; // crossings
    for (const [a, b] of edges) {
      for (const [p, q] of [[nodes[a], nodes[b]], [nodes[b], nodes[a]]]) {
        const horizontal = p.y === q.y;
        const s = Math.sign(horizontal ? q.x - p.x : q.y - p.y);
        for (let o = -roadWidth / 2 + 14; o < roadWidth / 2 - 8; o += 24) {
          if (horizontal) g.fillRect(p.x + s * (roadWidth / 2 + 14) - 11, p.y + o, 22, 11);
          else g.fillRect(p.x + o, p.y + s * (roadWidth / 2 + 14) - 11, 11, 22);
        }
      }
    }
    g.strokeStyle = district.accent; g.lineWidth = 5; g.globalAlpha = 0.85;
    for (const s of solids) g.strokeRect(s.x + 2, s.y + 2, s.w - 4, s.h - 4);
  });
}

const facade = (seed, tint, neon) => paint(128, 256, (g, w, h) => {
  const rng = createRng(seed);
  g.fillStyle = '#0b0716'; g.fillRect(0, 0, w, h);
  for (let y = 6; y < h - 6; y += 16) {
    for (let x = 6; x < w - 6; x += 15) {
      const r = rng.next();
      if (r > 0.42) continue;
      g.fillStyle = r < 0.06 ? tint : r < 0.25 ? '#ffcf8a' : '#8a6a9c';
      g.globalAlpha = 0.35 + rng.next() * 0.55;
      g.fillRect(x, y, 9, 9);
    }
  }
  if (neon) { g.globalAlpha = 1; g.strokeStyle = tint; g.lineWidth = 5; g.strokeRect(2, 2, w - 4, h - 4); }
});

/** Ribbed container side with a dark frame. */
const corrugated = () => paint(128, 64, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, 0, 3, h); }
  g.strokeStyle = '#2a2030'; g.lineWidth = 4; g.strokeRect(0, 0, w, h);
});

/** Builds the static scenery for a district. */
export function buildCity(world) {
  const group = new THREE.Group();
  const blocks = []; // tall pieces that shrink when they hide the player
  const { district } = world;
  const rng = createRng(7 + district.map.length * 31 + world.width);
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const edgeBox = new THREE.EdgesGeometry(unitBox);
  const S = 1 / UNIT;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(world.width * S, world.height * S), new THREE.MeshStandardMaterial({ map: groundTexture(world), roughness: 0.75, metalness: 0.1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(world.width * S / 2, 0, world.height * S / 2);
  group.add(ground);

  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ color: 0x17265a, roughness: 0.25, metalness: 0.6 }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(ground.position.x, -0.6, ground.position.z);
  group.add(sea);

  const accents = [district.accent, '#ff3fb4', '#38e1ff', '#ffb347'];
  const roof = new THREE.MeshStandardMaterial({ color: 0x241a3b, roughness: 0.9 });
  const railLine = new THREE.LineBasicMaterial({ color: new THREE.Color(district.accent).multiplyScalar(1.6) });
  let skins = [];
  if (district.solid === 'building') {
    skins = [false, true].flatMap((neon) => accents.map((c, i) => {
      const wall = new THREE.MeshStandardMaterial({ color: 0x4a3a6e, emissive: 0xffffff, emissiveMap: facade(i + 3, c, neon), emissiveIntensity: 0.9, roughness: 0.8 });
      return [wall, wall, roof, roof, wall, wall];
    }));
  } else if (district.solid === 'container') {
    const map = corrugated();
    skins = [0xc4574a, 0x3c929a, 0xd29a42, 0x6c5a9e].map((color) => new THREE.MeshStandardMaterial({ color, map, roughness: 0.7, metalness: 0.2 }));
  }
  const piece = (x, y, w, h, tall, skin) => blocks.push({ tall, now: tall, x, y, w, h, skin });

  for (const s of world.solids) {
    if (district.solid === 'water') {
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(s.w * S, s.h * S), sea.material);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set((s.x + s.w / 2) * S, 0.03, (s.y + s.h / 2) * S);
      group.add(pool);
      const rail = new THREE.LineSegments(edgeBox, railLine);
      rail.scale.set(s.w * S, 1.1, s.h * S);
      rail.position.set((s.x + s.w / 2) * S, 0, (s.y + s.h / 2) * S);
      group.add(rail);
      continue;
    }
    const container = district.solid === 'container';
    const step = container ? 62 : 118;
    const nx = Math.max(1, Math.round(s.w / step));
    const ny = Math.max(1, Math.round(s.h / (container ? 120 : step)));
    const [cw, ch] = [s.w / nx, s.h / ny];
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        const x = s.x + i * cw + 3;
        const y = s.y + j * ch + 3;
        if (container) piece(x, y, cw - 6, ch - 6, 2.6 * (1 + rng.int(3)), rng.int(skins.length));
        else {
          piece(x, y, cw - 6, ch - 6, 6 + rng.next() ** 2 * 20, rng.int(accents.length) + (rng.next() < 0.45 ? accents.length : 0));
        }
      }
    }
  }

  // One batch per skin, instead of one draw call per building.
  const o = new THREE.Object3D();
  const place = (b) => {
    o.position.set((b.x + b.w / 2) * S, 0, (b.y + b.h / 2) * S);
    o.rotation.set(0, 0, 0);
    o.scale.set(b.w * S, b.now, b.h * S);
    o.updateMatrix();
    b.batch.setMatrixAt(b.index, o.matrix);
  };
  skins.forEach((skin, k) => {
    const mine = blocks.filter((b) => b.skin === k);
    if (!mine.length) return;
    const batch = new THREE.InstancedMesh(unitBox, skin, mine.length);
    mine.forEach((b, index) => { Object.assign(b, { batch, index }); place(b); });
    batch.computeBoundingSphere();
    group.add(batch);
  });
  /** Changes a building's drawn height. */
  function setHeight(b, tall) {
    if (Math.abs(tall - b.now) < 0.01) return;
    b.now = tall;
    place(b);
    b.batch.instanceMatrix.needsUpdate = true;
  }

  // Palms line the outer kerb of open districts.
  if (district.id === 'strip' || district.id === 'causeway') {
    const trunk = new THREE.CylinderGeometry(0.16, 0.28, 7, 6).translate(0, 3.5, 0);
    const leaf = new THREE.ConeGeometry(0.5, 3.6, 4).rotateZ(-Math.PI / 2 - 0.35).translate(1.6, 6.6, 0);
    const bark = new THREE.MeshStandardMaterial({ color: 0x5b3b46 });
    const green = new THREE.MeshStandardMaterial({ color: 0x1f8f72, emissive: 0x0c4a3e, emissiveIntensity: 0.6 });
    const spots = [];
    for (let x = 60; x < world.width; x += 210) spots.push([x, -14], [x, world.height + 14]);
    const trunks = new THREE.InstancedMesh(trunk, bark, spots.length);
    const leaves = new THREE.InstancedMesh(leaf, green, spots.length * 6);
    o.scale.set(1, 1, 1);
    spots.forEach(([x, y], i) => {
      o.position.set(x * S, 0, y * S);
      o.rotation.y = 0; o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
      for (let l = 0; l < 6; l++) { o.rotation.y = l * Math.PI / 3 + i; o.updateMatrix(); leaves.setMatrixAt(i * 6 + l, o.matrix); }
    });
    group.add(trunks, leaves);
  }
  return { group, blocks, setHeight };
}

/** Sunset dome with a banded sun. */
export function buildSky() {
  const map = paint(1024, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h * 0.52);
    [[0, '#0d0720'], [0.55, '#35124f'], [0.8, '#8f2566'], [0.94, '#ff6f61'], [1, '#ffb36b']].forEach(([s, c]) => grad.addColorStop(s, c));
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd98a';
    g.beginPath(); g.arc(w / 2, h * 0.47, 34, 0, 7); g.fill();
    g.fillStyle = '#e0526a';
    for (let i = 0; i < 4; i++) g.fillRect(w / 2 - 40, h * 0.465 + i * 8, 80, 2 + i);
    g.fillStyle = '#fff';
    for (let i = 0; i < 160; i++) { g.globalAlpha = (i % 7) / 12; g.fillRect((i * 733) % w, (i * 389) % (h * 0.3), 1.5, 1.5); }
  });
  return new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }));
}
