import * as THREE from 'three';

const box = new THREE.BoxGeometry(1, 1, 1);
const mats = new Map();
const flat = (color, glow = 0) => {
  const key = `${color}:${glow}`;
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.35, emissive: color, emissiveIntensity: glow }));
  return mats.get(key);
};
const beam = new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const beamShape = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([2, 0, -0.7, 2, 0, 0.7, 17, 0, 4.4, 2, 0, -0.7, 17, 0, 4.4, 17, 0, -4.4], 3));

/** Builds a low-poly car from boxes. The nose points along +x. */
export function buildCar(kind) {
  const car = new THREE.Group();
  const add = (mat, w, h, d, x, y, z) => {
    const m = new THREE.Mesh(box, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    car.add(m);
    return m;
  };
  const paint = { player: 0xff2f9f, police: 0xf2f5ff, traffic: [0x7d6fb0, 0x4f8a8b, 0xb0745a][Math.floor(Math.random() * 3)] }[kind];
  const body = flat(paint, kind === 'player' ? 0.28 : 0.08);
  const glass = flat(0x0c1024);
  add(body, 4.4, 0.75, 2.1, 0, 0.75, 0);
  if (kind === 'player') {
    add(body, 1.5, 0.3, 1.9, 1.2, 1.2, 0);
    add(glass, 1.9, 0.62, 1.75, -0.35, 1.4, 0);
    add(body, 0.35, 0.12, 2.3, -2.0, 1.75, 0);
    add(body, 0.15, 0.5, 0.15, -2.0, 1.4, 0.8);
    add(body, 0.15, 0.5, 0.15, -2.0, 1.4, -0.8);
  } else {
    add(glass, 2.3, 0.7, 1.85, -0.2, 1.45, 0);
    add(body, 1.7, 0.12, 1.75, -0.25, 1.85, 0);
  }
  if (kind === 'police') {
    add(flat(0x18214d), 1.6, 0.5, 2.14, -0.1, 0.78, 0);
    car.userData.red = add(new THREE.MeshBasicMaterial({ color: 0xff2244 }), 0.45, 0.28, 0.8, -0.2, 2.05, -0.45);
    car.userData.blue = add(new THREE.MeshBasicMaterial({ color: 0x2f7bff }), 0.45, 0.28, 0.8, -0.2, 2.05, 0.45);
  }
  for (const z of [-0.7, 0.7]) {
    add(flat(0xfff1cc, 1.6), 0.12, 0.25, 0.45, 2.2, 0.85, z);
    add(flat(0xff2036, 1.5), 0.12, 0.25, 0.5, -2.2, 0.85, z);
    for (const x of [-1.35, 1.35]) add(flat(0x0a0812), 0.85, 0.8, 0.35, x, 0.4, z * 1.45);
  }
  const light = new THREE.Mesh(beamShape, beam);
  light.position.y = 0.3;
  car.add(light);
  return car;
}
