import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PAINT = { player: 0xff2f9f, police: 0xf2f5ff, tiger: 0xff7a12, echo: 0x1fc8e8 };
const TRAFFIC = [0x7d6fb0, 0x4f8a8b, 0xb0745a];

// Every car shares these two materials; colours live in the vertices.
const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.3 });
solid.onBeforeCompile = (s) => { // a little self-light so cars read at night
  s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * 0.16;');
};
const lit = new THREE.MeshBasicMaterial({ vertexColors: true });
const beam = new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true });
const beamShape = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([2, 0.3, -0.7, 2, 0.3, 0.7, 17, 0.3, 4.4, 2, 0.3, -0.7, 17, 0.3, 4.4, 17, 0.3, -4.4], 3));

function box(color, w, h, d, x, y, z, boost = 1) {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const c = new THREE.Color(color).multiplyScalar(boost);
  const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
}

/** Merges all boxes of one car type into two geometries. */
function shape(kind, paint) {
  const glass = 0x0c1024;
  const body = [box(paint, 4.4, 0.75, 2.1, 0, 0.75, 0)];
  const lights = [];
  const add = (...a) => body.push(box(...a));
  if (kind === 'player' || kind === 'echo') { // Echo is a copy of the player's car
    add(paint, 1.5, 0.3, 1.9, 1.2, 1.2, 0);
    add(glass, 1.9, 0.62, 1.75, -0.35, 1.4, 0);
    add(paint, 0.35, 0.12, 2.3, -2.0, 1.75, 0);
    for (const z of [-0.8, 0.8]) add(paint, 0.15, 0.5, 0.15, -2.0, 1.4, z);
  } else {
    add(glass, 2.3, 0.7, 1.85, -0.2, 1.45, 0);
    add(paint, 1.7, 0.12, 1.75, -0.25, 1.85, 0);
  }
  if (kind === 'police') add(0x18214d, 1.6, 0.5, 2.14, -0.1, 0.78, 0);
  if (kind === 'tiger') for (const x of [-1.7, -0.9, 0.9, 1.6]) add(0x120a10, 0.28, 0.78, 2.14, x, 0.77, 0);
  for (const z of [-0.7, 0.7]) {
    lights.push(box(0xfff1cc, 0.12, 0.25, 0.45, 2.2, 0.85, z, 1.5), box(0xff2036, 0.12, 0.25, 0.5, -2.2, 0.85, z, 1.4));
    for (const x of [-1.35, 1.35]) add(0x0a0812, 0.85, 0.8, 0.35, x, 0.4, z * 1.45);
  }
  return { body: mergeGeometries(body), lights: mergeGeometries(lights) };
}

const shapes = new Map();
const once = (key, make) => {
  if (!shapes.has(key)) shapes.set(key, make());
  return shapes.get(key);
};

/** A low-poly car with its nose along +x. Geometry is shared between cars. */
export function buildCar(kind) {
  const paint = PAINT[kind] ?? TRAFFIC[Math.floor(Math.random() * TRAFFIC.length)];
  const { body, lights } = once(`${kind}:${paint}`, () => shape(kind, paint));
  const car = new THREE.Group();
  car.add(new THREE.Mesh(body, solid), new THREE.Mesh(lights, lit), new THREE.Mesh(beamShape, beam));
  const extra = (name, ...a) => {
    const m = new THREE.Mesh(once(name, () => box(...a)), lit);
    car.userData[name] = m;
    car.add(m);
  };
  if (kind === 'police') {
    extra('red', 0xff2244, 0.45, 0.28, 0.8, -0.2, 2.05, -0.45, 1.4);
    extra('blue', 0x2f7bff, 0.45, 0.28, 0.8, -0.2, 2.05, 0.45, 1.4);
  }
  if (kind === 'tiger') extra('bag', 0xffd166, 1.1, 0.7, 1.1, -0.3, 2.3, 0, 1.3);
  return car;
}
