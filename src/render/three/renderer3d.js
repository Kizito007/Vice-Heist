import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, lerp, lerpAngle, wrapAngle } from '../../core/math.js';
import { speedOf } from '../../sim/car.js';
import { buildCar } from './cars.js';
import { buildCity, buildSky } from './city.js';
import { createGovernor } from './quality.js';
import { UNIT } from './scale.js';

const S = 1 / UNIT;
const SPARKS = 260;
const SKIDS = 320;

/** Draws the simulation in 3D. Reads from the sim, never writes to it. */
export function createRenderer3D(canvas) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: !matchMedia('(pointer: coarse)').matches, powerPreference: 'high-performance' });
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.15;
  const camera = new THREE.PerspectiveCamera(58, 1, 0.5, 1500);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x9a3f68, 110, 430);
  const sky = buildSky();
  scene.add(sky, new THREE.HemisphereLight(0xc9a4ff, 0x40204a, 1.7));
  const sun = new THREE.DirectionalLight(0xff9a76, 1.6);
  sun.position.set(-60, 50, 20);
  scene.add(sun);

  const composer = new EffectComposer(gl);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.5, 0.72);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---- pooled objects ----
  const flatQuad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  const ribbons = Array.from({ length: 48 }, () => new THREE.Mesh(flatQuad, glow(0xff3fb4, 0.5)));
  const ringShape = new THREE.RingGeometry(4, 5, 32).rotateX(-Math.PI / 2);
  const rings = Array.from({ length: 8 }, () => new THREE.Mesh(ringShape, glow(0x4aa3ff, 0.9)));
  const column = new THREE.CylinderGeometry(1, 1, 40, 20, 1, true).translate(0, 20, 0);
  const lootBeam = new THREE.Mesh(column, glow(0xffd166, 0.22));
  lootBeam.scale.set(2, 1, 2);
  const cash = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.6), new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffb020, emissiveIntensity: 0.9 }));
  const exitBeam = new THREE.Mesh(column, glow(0x5dffa0, 0.3));
  exitBeam.scale.set(7, 1.6, 7);
  const echoBeam = new THREE.Mesh(column, glow(0x38e1ff, 0.25));
  echoBeam.scale.set(0.8, 1, 0.8);
  echoBeam.visible = false;
  scene.add(echoBeam, ...ribbons, ...rings, lootBeam, cash, exitBeam);

  const sparkPos = new Float32Array(SPARKS * 3).fill(-99);
  const sparkCol = new Float32Array(SPARKS * 3);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMesh = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.7, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparkMesh.frustumCulled = false;
  scene.add(sparkMesh);
  const sparks = Array.from({ length: SPARKS }, () => ({ life: 0, v: new THREE.Vector3() }));
  let sparkAt = 0;
  const skids = new THREE.InstancedMesh(flatQuad, new THREE.MeshBasicMaterial({ color: 0x0b0714, transparent: true, opacity: 0.6, depthWrite: false }), SKIDS);
  skids.frustumCulled = false;
  scene.add(skids);
  let skidAt = 0;
  const helper = new THREE.Object3D();
  const tint = new THREE.Color();

  let sim = null;
  let city = null;
  let cars = new Map();
  let upright = false; // phone held vertically: widen the view
  let shake = 0;
  let clock = 0;
  let heading = 0;
  const phone = matchMedia('(pointer: coarse)').matches;
  const governor = createGovernor(phone ? 2 : 3);
  const at = new THREE.Vector3();
  const look = new THREE.Vector3();

  function burst(x, y, color, n, height = 1) {
    tint.set(color);
    for (let i = 0; i < n; i++) {
      const k = sparkAt++ % SPARKS;
      sparks[k].life = 0.35 + Math.random() * 0.4;
      const a = Math.random() * 7;
      const v = 6 + Math.random() * 20;
      sparks[k].v.set(Math.cos(a) * v, 4 + Math.random() * 14, Math.sin(a) * v);
      sparkPos.set([x * S, height, y * S], k * 3);
      sparkCol.set([tint.r, tint.g, tint.b], k * 3);
    }
  }

  function dispose(root) {
    root.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }
    });
  }

  function load(next) {
    if (city) { scene.remove(city.group); dispose(city.group); }
    for (const c of cars.values()) scene.remove(c);
    cars = new Map();
    sim = next;
    city = buildCity(sim.world);
    scene.add(city.group);
    helper.scale.set(0, 0, 0); helper.updateMatrix();
    for (let i = 0; i < SKIDS; i++) skids.setMatrixAt(i, helper.matrix);
    skids.instanceMatrix.needsUpdate = true;
    sparks.forEach((s, i) => { s.life = 0; sparkPos[i * 3 + 1] = -99; });
    const { player } = sim;
    heading = player.angle;
    at.set((player.x - Math.cos(heading) * 190) * S, 17, (player.y - Math.sin(heading) * 190) * S);
    look.set(player.x * S, 1, player.y * S);
    shake = 0;
    sim.bus.on('loot', (e) => burst(e.x, e.y, '#ffd166', 40));
    sim.bus.on('takedown', (e) => { burst(e.x, e.y, '#7fe9ff', 60); shake = 1.3; });
    sim.bus.on('echoHit', (e) => { burst(e.x, e.y, '#7fe9ff', 50); shake = 1; });
    sim.bus.on('caught', (e) => { burst(e.x, e.y, '#38e1ff', 120); shake = 1.8; });
    sim.bus.on('impact', (e) => { burst(e.x, e.y, '#ffb347', 10); shake = Math.max(shake, clamp(e.impact / 500, 0, 0.8)); });
    sim.bus.on('damage', () => { shake = Math.max(shake, 0.8); });
    sim.bus.on('wrecked', (e) => { burst(e.x, e.y, '#ff5a3c', 120); shake = 2; });
  }

  function placeCar(key, kind, c, alpha, live) {
    live.add(key);
    let mesh = cars.get(key);
    if (!mesh) { mesh = buildCar(kind); cars.set(key, mesh); scene.add(mesh); }
    mesh.position.set(lerp(c.prev.x, c.x, alpha) * S, 0, lerp(c.prev.y, c.y, alpha) * S);
    mesh.rotation.set(0, -lerpAngle(c.prev.angle, c.angle, alpha), 0);
    mesh.children[0].rotation.x = (c.steer ?? 0) * clamp(speedOf(c) / 500, 0, 1) * 0.12; // body roll
    return mesh;
  }

  function drawBrain(on) {
    let used = 0;
    let ring = 0;
    if (on) {
      const { nodes } = sim.world;
      const drawn = new Set();
      for (const r of sim.plan.routes) {
        for (let i = 1; i < r.nodes.length && used < ribbons.length; i++) {
          const key = `${r.nodes[i - 1]}>${r.nodes[i]}`;
          if (drawn.has(key)) continue;
          drawn.add(key);
          const a = nodes[r.nodes[i - 1]];
          const b = nodes[r.nodes[i]];
          const m = ribbons[used++];
          m.visible = true;
          m.position.set((a.x + b.x) / 2 * S, 0.12, (a.y + b.y) / 2 * S);
          m.scale.set(a.y === b.y ? Math.abs(a.x - b.x) * S : 1.6, 1, a.y === b.y ? 1.6 : Math.abs(a.y - b.y) * S);
          m.material.opacity = clamp(sim.plan.reach.get(r.nodes[i])?.p ?? 0, 0.05, 1) * 0.75;
        }
      }
      for (const u of sim.police) {
        if (u.order.node === null || u.stun > 0 || ring >= rings.length) continue;
        const m = rings[ring++];
        m.visible = true;
        const size = 1 + Math.sin(clock * 6) * 0.08;
        m.position.set(nodes[u.order.node].x * S, 0.2, nodes[u.order.node].y * S);
        m.scale.set(size, 1, size);
      }
    }
    for (; used < ribbons.length; used++) ribbons[used].visible = false;
    for (; ring < rings.length; ring++) rings[ring].visible = false;
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, [0.55, 0.85, 1, 1.5][governor.level]);
    const size = gl.getSize(new THREE.Vector2());
    if (size.x === innerWidth && size.y === innerHeight && gl.getPixelRatio() === ratio) return;
    gl.setPixelRatio(ratio);
    gl.setSize(innerWidth, innerHeight, false);
    composer.setPixelRatio(ratio);
    composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    upright = camera.aspect < 1;
    camera.updateProjectionMatrix();
  }

  function render(alpha, dt, { showBrain, menu }) {
    clock += dt;
    governor.frame(dt);
    resize();
    if (!sim) return;
    const { player, world } = sim;
    const live = new Set();
    const hunting = sim.mode === 'hunt';
    const me = placeCar('player', hunting ? 'police' : 'player', player, alpha, live);
    for (const u of hunting ? [player, ...sim.police] : sim.police) {
      const m = u === player ? me : placeCar(`p${u.id}`, 'police', u, alpha, live);
      const flash = Math.floor(clock * 7 + (u.id ?? 0)) % 2 === 0;
      m.userData.red.visible = !(u.stun > 0) && flash;
      m.userData.blue.visible = !(u.stun > 0) && !flash;
    }
    for (const c of sim.tigers) placeCar(`g${c.id}`, 'tiger', c, alpha, live).userData.bag.visible = Boolean(c.carrying);
    echoBeam.visible = Boolean(sim.echo) && sim.running;
    if (sim.echo) echoBeam.position.copy(placeCar('echo', 'echo', sim.echo, alpha, live).position);
    for (const c of sim.traffic) placeCar(`t${c.id}`, 'traffic', c, alpha, live);
    for (const [key, m] of cars) if (!live.has(key)) { scene.remove(m); cars.delete(key); }

    // Chase camera: trails the car's heading, pulls back and widens with speed.
    const speed = speedOf(player);
    const fast = clamp(speed / 660, 0, 1);
    heading += wrapAngle(player.angle - heading) * (1 - Math.exp(-4.2 * dt));
    const hx = Math.cos(heading);
    const hz = Math.sin(heading);
    const px = me.position.x;
    const pz = me.position.z;
    if (menu) {
      const a = clock * 0.12;
      at.set(px + Math.cos(a) * 34, 15, pz + Math.sin(a) * 34);
      look.set(px, 4, pz);
    } else {
      const back = 17 + fast * 5;
      at.set(px - hx * back, 14.5 + fast * 3.5, pz - hz * back);
      look.set(px + hx * (9 + fast * 7), 0.5, pz + hz * (9 + fast * 7));
    }
    shake = Math.max(0, shake - dt * 3);
    camera.position.set(at.x + (Math.random() - 0.5) * shake, at.y + (Math.random() - 0.5) * shake, at.z + (Math.random() - 0.5) * shake);
    camera.lookAt(look);
    const fov = (upright ? 74 : 56) + fast * 9 + (player.nitroOn ? 6 : 0);
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = lerp(camera.fov, fov, 1 - Math.exp(-5 * dt)); camera.updateProjectionMatrix(); }
    sky.position.set(px, 0, pz);

    // Anything between the camera and the car sinks out of the way.
    for (const b of city.blocks) {
      let hidden = false;
      for (let k = 0; k <= 5 && !hidden; k++) {
        const x = lerp(px, camera.position.x, k / 5) * UNIT;
        const y = lerp(pz, camera.position.z, k / 5) * UNIT;
        hidden = x > b.x - 16 && x < b.x + b.w + 16 && y > b.y - 16 && y < b.y + b.h + 16;
      }
      city.setHeight(b, lerp(b.now, hidden ? Math.min(1.2, b.tall) : b.tall, 1 - Math.exp(-9 * dt)));
    }

    lootBeam.visible = cash.visible = Boolean(sim.loot);
    if (sim.loot) {
      lootBeam.position.set(sim.loot.x * S, 0, sim.loot.y * S);
      cash.position.set(sim.loot.x * S, 2 + Math.sin(clock * 3) * 0.4, sim.loot.y * S);
      cash.rotation.y = clock * 2;
    }
    const exit = world.nodes[world.exitNode];
    exitBeam.visible = sim.exitOpen;
    exitBeam.position.set(exit.x * S, 0, exit.y * S);
    drawBrain(showBrain && sim.running && !menu);

    if (sim.running && !menu && dt > 0) {
      if (player.nitroOn) burst(player.x - Math.cos(player.angle) * 24, player.y - Math.sin(player.angle) * 24, Math.random() < 0.5 ? '#38e1ff' : '#ff3fb4', 2, 0.7);
      if (player.drifting) for (const side of [-8, 8]) {
        helper.position.set((player.x - Math.cos(player.angle) * 14 - Math.sin(player.angle) * side) * S, 0.06 + (skidAt % 10) * 0.001, (player.y - Math.sin(player.angle) * 14 + Math.cos(player.angle) * side) * S);
        helper.rotation.set(0, -Math.atan2(player.vy, player.vx), 0);
        helper.scale.set(Math.max(0.6, speed * dt * S * 1.3), 1, 0.4);
        helper.updateMatrix();
        skids.setMatrixAt(skidAt++ % SKIDS, helper.matrix);
        skids.instanceMatrix.needsUpdate = true;
      }
    }
    sparks.forEach((s, i) => {
      if (s.life <= 0) return;
      s.life -= dt;
      s.v.y -= 40 * dt;
      sparkPos[i * 3] += s.v.x * dt;
      sparkPos[i * 3 + 1] = s.life > 0 ? Math.max(0.1, sparkPos[i * 3 + 1] + s.v.y * dt) : -99;
      sparkPos[i * 3 + 2] += s.v.z * dt;
    });
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.color.needsUpdate = true;

    if (governor.level > 1) composer.render(dt);
    else gl.render(scene, camera);
  }

  const v = new THREE.Vector3();
  function project(x, y) {
    v.set(x * S, 1, y * S).applyMatrix4(camera.matrixWorldInverse);
    const behind = v.z > 0;
    if (behind) return { x: innerWidth / 2 + v.x * 1000, y: innerHeight * 4, behind };
    v.applyMatrix4(camera.projectionMatrix);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, behind };
  }
  return { canvas, load, render, project, get drawCalls() { return gl.info.render.calls; }, get quality() { return governor.level; } };
}
