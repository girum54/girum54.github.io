import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = (q, el = document) => el.querySelector(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 760px)');
const stage = $('#stage'), body = document.body;
const rand = (a, b) => a + Math.random() * (b - a);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.prepend(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, 1, 600);
const sky = new THREE.HemisphereLight('#f6ffe6', '#2c5f40', 1.7);
const sun = new THREE.DirectionalLight('#fff6d6', 2.7);
sun.position.set(-26, 40, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 30, bottom: -30, near: 5, far: 110 });
sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
scene.add(sky, sun);

/* ---------- Materials: everything is cut from one green rock ---------- */
function stone(color) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW;
      float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= .82 + .16 * n3(vW * .7) + .12 * n3(vW * 5.) + .1 * n3(vec3(vW.x * .25, vW.y * 5., vW.z * .25));`);
  };
  return m;
}
const S = { t0: stone('#9ccb7c'), t1: stone('#78b266'), t2: stone('#58995c'), t3: stone('#3f8050'), deep: stone('#235a3d'),
  a: stone('#b6da93'), b: stone('#8fc47a'), c: stone('#6aa865'), dark: stone('#1b4a32'), pale: stone('#e9f5cf') };
const paper = new THREE.MeshStandardMaterial({ color: '#fdffe9', emissive: '#e8ffb0', emissiveIntensity: .25, roughness: .7 });
const ember = new THREE.MeshBasicMaterial({ color: '#ff7a2f' });
const cloth = new THREE.MeshStandardMaterial({ color: '#fbfff0', roughness: 1 });
const skin = new THREE.MeshStandardMaterial({ color: '#4a2f1f', roughness: 1 });

const unit = new THREE.BoxGeometry(1, 1, 1);
function box(parent, mat, w, h, d, x, y, z) {   // y is the bottom of the box
  const m = new THREE.Mesh(unit, mat);
  m.scale.set(w, h, d); m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function mesh(parent, geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

/* ---------- The rock ---------- */
const land = new THREE.Group(); scene.add(land);
const H = [7, 4.4, 2.1, 0], BASE = -7;
const slab = (mat, x0, x1, z0, z1, top) => box(land, mat, x1 - x0, top - BASE, z1 - z0, (x0 + x1) / 2, BASE, (z0 + z1) / 2);
slab(S.t0, -20, 19, -15, -7, H[0]);
slab(S.t1, -20, 19, -7, 1, H[1]);
slab(S.t2, -20, 19, 1, 8.5, H[2]);
const pit = { x0: -9, x1: 3, z0: 10, z1: 17.6, y: -4.4 };
slab(S.t3, -20, 19, 8.5, pit.z0, 0); slab(S.t3, -20, pit.x0, pit.z0, pit.z1, 0);
slab(S.t3, pit.x1, 19, pit.z0, pit.z1, 0); slab(S.t3, -20, 19, pit.z1, 19, 0);
slab(S.deep, pit.x0, pit.x1, pit.z0, pit.z1, pit.y);
for (let i = 0; i < 5; i++) box(land, S.t2, 1.1, 1, 1, pit.x1 - .55 - i * 1.1, -1.05 - i * .85, pit.z0 + .5).castShadow = false; // steps down
// Rough edges, so the block looks quarried
for (let i = 0; i < 46; i++) {
  const side = i % 3, t = rand(0, 1), w = rand(1, 3.6), h = rand(1, 5), y = rand(BASE - 2, -4);
  if (side === 0) box(land, S.t3, w, h, rand(.5, 1.6), -20 + t * 39, y, 19);
  else box(land, side === 1 ? S.t3 : S.deep, rand(.5, 1.6), h, w, side === 1 ? 19 : -20, y, -15 + t * 34);
}
for (let i = 0; i < 26; i++) box(land, S.deep, rand(3, 9), rand(1, 4.5), rand(3, 8), rand(-14, 13), BASE - rand(2, 4), rand(-9, 13));
// Stairs between the levels
for (const [x, z, top, low] of [[-17, 1, H[1], H[2]], [8.6, 8.5, H[2], 0], [-16, -7, H[0], H[1]]])
  for (let i = 0; i < 5; i++) box(land, S.a, 2, (top - low) * (1 - (i + 1) / 6), .5, x, low, z + .25 + i * .5);

/* ---------- The river ---------- */
let stream = 1, thirst = 1;
const flow = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#7fd3bd'; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 46; i++) { x.fillStyle = i % 3 ? '#a8ead4' : '#e4fff2'; x.fillRect(rand(0, 60), rand(0, 256), rand(1, 4), rand(14, 60)); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
})();
const water = new THREE.MeshStandardMaterial({ map: flow, roughness: .35, emissive: '#3fae94', emissiveIntensity: .12 });
const RX = 15;
function reach(len, x, y, z, fall) {
  const g = new THREE.PlaneGeometry(2.8, len); const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / 7);
  const m = new THREE.Mesh(g, water); m.position.set(x, y, z); if (!fall) m.rotation.x = -Math.PI / 2; m.receiveShadow = true; land.add(m);
}
[[-15, -7, 0], [-7, 1, 1], [1, 8.5, 2], [8.5, 14.4, 3]].forEach(([a, b, i]) => {
  reach(b - a, RX, H[i] + .07, (a + b) / 2);
  if (i < 3) reach(H[i] - H[i + 1], RX, (H[i] + H[i + 1]) / 2 + .05, b + .07, true);
  for (const s of [-1.65, 1.65]) box(land, S.a, .5, .35, b - a, RX + s, H[i], (a + b) / 2);
});

/* No water leaves: pool -> garden and lift -> back to the spring */
function sheet(w, d, x, y, z) {
  const g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2.8, uv.getY(i) * d / 7);
  const m = new THREE.Mesh(g, water); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; land.add(m);
}
sheet(5.4, 3.8, 15.8, .12, 16.3);                                   // the pool
box(land, S.a, 6, .5, .4, 15.8, 0, 18.3); for (const x of [12.9, 18.7]) box(land, S.a, .4, .5, 4.2, x, 0, 16.3);
box(land, S.a, .7, .5, .4, 13.2, 0, 14.4); box(land, S.a, 1.9, .5, .4, 17.7, 0, 14.4);
box(land, S.dark, 7.6, .1, 5, 8.7, 0, 14.9);                         // the garden
sheet(.6, 5, 12.2, .16, 14.9);
const leaf = [new THREE.MeshStandardMaterial({ color: '#c6ec7a', roughness: 1, flatShading: true }), new THREE.MeshStandardMaterial({ color: '#8ed05f', roughness: 1, flatShading: true })];
const plants = [];
for (let row = 0; row < 5; row++) {
  const z = 12.9 + row; sheet(6.7, .22, 8.6, .16, z + .5);
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.position.set(5.5 + i * .76, .1, z); land.add(g); mesh(g, new THREE.ConeGeometry(.24, rand(.7, 1.15), 5), leaf[(i + row) % 2], 0, .45, 0); plants.push({ g, k: rand(0, 6) }); }
}
const wheel = new THREE.Group(); wheel.position.set(RX, 1.55, 10.3); land.add(wheel);   // turned by the last waterfall
for (const x of [-1, 1]) { const t = mesh(wheel, new THREE.TorusGeometry(1.5, .13, 6, 24), S.dark, x, 0, 0); t.rotation.y = Math.PI / 2; }
for (let i = 0; i < 10; i++) { const a = new THREE.Group(); a.rotation.x = i / 10 * Math.PI * 2; wheel.add(a); box(a, S.pale, 2.1, .5, .12, 0, 1.1, 0); if (i < 5) for (const x of [-1, 1]) box(a, S.dark, .12, 2.9, .12, x, -1.45, 0); }
const axle = mesh(wheel, new THREE.CylinderGeometry(.16, .16, 4, 8), S.dark, 1, 0, 0); axle.rotation.z = Math.PI / 2;
for (const x of [-1.65, 1.65]) box(land, S.a, .45, 1.7, .7, RX + x, 0, 10.3);
const liftA = new THREE.Vector3(18, .5, 16.6), liftB = new THREE.Vector3(18, 9.7, -13.4), liftDir = liftB.clone().sub(liftA);
const rail = new THREE.Group(); rail.position.copy(liftA).lerp(liftB, .5); rail.rotation.x = Math.atan2(liftDir.y, -liftDir.z); land.add(rail);
for (const x of [-.55, .55]) box(rail, S.dark, .14, .2, liftDir.length(), x, -.35, 0);
for (const [z, y] of [[13, 0], [9.5, 0], [5, H[2]], [2, H[2]], [-3, H[1]], [-6, H[1]], [-10, H[0]], [-13, H[0]]]) { const top = liftA.y + (16.6 - z) / 30 * liftDir.y - .3; for (const x of [-.55, .55]) box(land, S.b, .22, Math.max(.1, top - y), .22, 18 + x, y, z); }
const buckets = Array.from({ length: 15 }, (_, i) => { const g = new THREE.Group(); land.add(g); box(g, S.pale, .95, .6, .85, 0, 0, 0); const w = box(g, water, .75, .08, .65, 0, .57, 0); w.castShadow = false; return { g, u: i / 15 }; });
box(land, S.a, 4.6, .3, 1.5, 16.3, 9.1, -14); for (const z of [-14.7, -13.3]) box(land, S.a, 4.6, .35, .15, 16.3, 9.4, z); // trough at the top
box(land, S.b, .6, 2.1, 1.2, 17.9, H[0], -14.3); sheet(4.6, 1.3, 16.3, 9.45, -14);
{ const g = new THREE.PlaneGeometry(1.3, 2.3), m = new THREE.Mesh(g, water); m.position.set(13.95, 8.3, -14); m.rotation.y = -Math.PI / 2; m.material.side = THREE.DoubleSide; land.add(m); }
{ const g = new THREE.PlaneGeometry(2.8, 2.3), m = new THREE.Mesh(g, water); m.position.set(15.2, 8.3, -13.2); land.add(m); }
function runWater(dt, t) {
  wheel.rotation.x += dt * 1.5 * stream;
  for (const b of buckets) {
    b.u = (b.u + dt * .05 * stream) % 1; b.g.position.copy(liftA).addScaledVector(liftDir, b.u);
    b.g.rotation.x = b.u > .97 ? -(b.u - .97) * 30 : 0; b.g.scale.setScalar(Math.min(1, b.u * 25, (1 - b.u) * 60) + .001);
  }
  for (const q of plants) { q.g.scale.y = .45 + .55 * thirst; q.g.rotation.z = Math.sin(t * 1.4 + q.k) * .08 + (1 - thirst) * .75; }
  leaf[0].color.set('#c9b765').lerp(green0, thirst); leaf[1].color.set('#a8944c').lerp(green1, thirst);
}
const green0 = new THREE.Color('#c6ec7a'), green1 = new THREE.Color('#8ed05f');

/* ---------- Buildings ---------- */
const places = {};
function place(id, name, x, y, z, top) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.userData.id = id; scene.add(g);
  const glass = new THREE.MeshStandardMaterial({ color: '#17412c', emissive: '#f4ff9e', emissiveIntensity: .1, roughness: .5 });
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(.55), ember); beacon.visible = false; g.add(beacon);
  return places[id] = { id, name, g, glass, beacon, top, home: g.position.clone(), ok: true, hits: 0, shake: 0, t: 0, move() {} };
}
const win = (p, x, y, z, w = .5, h = .9) => { const m = box(p.g, p.glass, w, h, .12, x, y, z); m.castShadow = false; return m; };
function arch(p, x, y, z, w, h) {
  win(p, x, y, z, w, h - w / 2);
  const c = mesh(p.g, new THREE.CylinderGeometry(w / 2, w / 2, .12, 18), p.glass, x, y + h - w / 2, z); c.rotation.x = Math.PI / 2; c.castShadow = false;
}

{ // Sales: a hall whose roof is a living bar chart
  const p = place('sales', 'Sales', -12.5, H[1], -3.6, 5.2);
  box(p.g, S.b, 6, 2.6, 4, 0, 0, 0); box(p.g, S.a, 6.5, .4, 4.5, 0, 2.6, 0);
  for (const x of [-1.9, 0, 1.9]) arch(p, x, 0, 2.02, 1, 1.9);
  const bars = [-2, -1, 0, 1, 2].map(x => box(p.g, S.pale, .65, 1, .9, x, 3, 0));
  p.move = t => bars.forEach((b, i) => { const h = 1 + .75 * Math.sin(t * 1.1 + i * 1.3) + i * .12; b.scale.y = h; b.position.y = 3 + h / 2; });
}
{ // Underwriting: a stepped tower with a scale weighing bids
  const p = place('under', 'Underwriting', -2.5, H[1], -3.6, 8);
  box(p.g, S.c, 6.4, 1.8, 4.6, 0, 0, 0); box(p.g, S.b, 4.8, 1.7, 3.5, 0, 1.8, 0); box(p.g, S.a, 3.2, 1.5, 2.4, 0, 3.5, 0);
  for (const x of [-2.2, 2.2]) arch(p, x, 0, 2.32, .8, 1.4);
  for (const x of [-1.5, -.5, .5, 1.5]) win(p, x, 2.2, 1.77, .45, .8);
  for (const x of [-.6, .6]) win(p, x, 3.9, 1.22, .45, .7);
  box(p.g, S.dark, .25, 1.6, .25, 0, 5, 0);
  const beam = new THREE.Group(); beam.position.y = 6.6; p.g.add(beam); box(beam, S.pale, 4, .18, .25, 0, -.09, 0);
  const pans = [-1.8, 1.8].map(x => { const c = new THREE.Group(); c.position.x = x; beam.add(c); box(c, S.dark, .07, .8, .07, 0, -.8, 0); mesh(c, new THREE.CylinderGeometry(.65, .4, .22, 14), S.pale, 0, -.9, 0); return c; });
  p.move = t => { const a = Math.sin(t * .9) * .24; beam.rotation.z = a; pans.forEach(c => c.rotation.z = -a); };
}
{ // Claims: a press that stamps each claim
  const p = place('claims', 'Claims', 7.6, H[1], -3.6, 6.4);
  box(p.g, S.b, 5.4, 2.4, 4, 0, 0, 0); for (const x of [-2.2, 2.2]) box(p.g, S.a, .9, 2.6, 1.4, x, 2.4, 0);
  box(p.g, S.a, 5.3, .6, 1.6, 0, 5, 0);
  for (const x of [-1.7, 1.7]) win(p, x, .7, 2.02, .6, 1.1); arch(p, 0, 0, 2.02, 1.2, 1.9);
  const press = box(p.g, S.dark, 2.1, 1, 1.3, 0, 3.4, 0);
  p.move = t => { const u = (t * .55) % 1; press.position.y = u < .14 ? 4.4 - 1.4 * (u / .14) ** 2 : u < .3 ? 3 : 3 + 1.4 * Math.min(1, (u - .3) / .55); };
}
{ // Queenie: a crowned tower with a board of moving tasks
  const p = place('queenie', 'Queenie', -13.5, H[2], 4.6, 6.4);
  box(p.g, S.b, 2.6, 4.2, 2.6, -1.4, 0, 0); for (const y of [.6, 2, 3.1]) win(p, -1.4, y, 1.32, .5, .7);
  mesh(p.g, new THREE.CylinderGeometry(1.35, 1.15, .7, 8), S.pale, -1.4, 4.55, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; mesh(p.g, new THREE.ConeGeometry(.28, .9, 4), S.pale, -1.4 + Math.cos(a) * 1.1, 5.3, Math.sin(a) * 1.1); }
  box(p.g, S.dark, 3.6, 2.8, .3, 1.9, .3, .5);
  const cards = Array.from({ length: 7 }, (_, i) => { const m = box(p.g, i % 3 ? S.a : paper, .8, .5, .15, 0, 0, .75); m.castShadow = false; return m; });
  p.move = t => cards.forEach((m, i) => { const u = (t * .16 + i / 7) % 1 * 3, c = Math.floor(u), f = Math.min(1, Math.max(0, (u - c - .7) / .3)); m.position.x = .8 + Math.min(2, c + f) * 1.1; m.position.y = 1 + (i % 3) * .72; m.scale.x = .8 * (c === 2 ? 1 - f : 1) + .001; });
}
{ // Clinic: a courtyard with a pulse
  const p = place('clinic', 'Clinic', -4.6, H[2], 4.4, 3.8);
  box(p.g, S.a, 5.4, 2.2, 1.6, 0, 0, -1.6); box(p.g, S.b, 1.5, 1.6, 2.8, -2, 0, .5); box(p.g, S.b, 1.5, 1.6, 2.8, 2, 0, .5);
  for (const x of [-.7, .7]) win(p, x, .5, -.78, .5, 1); for (const x of [-2, 2]) win(p, x, .4, 1.92, .6, .8);
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 32), new THREE.MeshBasicMaterial({ color: '#f6ffd8', transparent: true })); m.rotation.x = -Math.PI / 2; m.position.set(0, .06, .8); p.g.add(m); return m; });
  const heart = mesh(p.g, new THREE.IcosahedronGeometry(.42), paper, 0, .6, .8);
  p.move = t => { heart.scale.setScalar(1 + .22 * Math.max(0, Math.sin(t * 4)) ** 4); rings.forEach((r, i) => { const u = (t * .45 + i / 3) % 1; r.scale.setScalar(.3 + u * .95); r.material.opacity = 1 - u; }); };
}
{ // Event scheduler: a stone clock with awkward hands
  const p = place('events', 'Event scheduler', 3.9, H[2], 4.2, 5.6);
  box(p.g, S.c, 4, .8, 2.4, 0, 0, 0);
  const d = mesh(p.g, new THREE.CylinderGeometry(2.1, 2.1, .8, 30), S.a, 0, 2.8, 0); d.rotation.x = Math.PI / 2;
  const f = mesh(p.g, new THREE.CylinderGeometry(1.75, 1.75, .1, 30), p.glass, 0, 2.8, .42); f.rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, m = box(p.g, S.pale, .16, .34, .1, 0, 0, .5); m.position.set(Math.sin(a) * 1.45, 2.8 + Math.cos(a) * 1.45, .5); m.rotation.z = -a; }
  const hand = (l, w) => { const g = new THREE.Group(); g.position.set(0, 2.8, .58); p.g.add(g); box(g, paper, w, l, .08, 0, 0, 0); return g; };
  const long = hand(1.35, .13), short = hand(.9, .2);
  p.move = t => { const s = Math.floor(t), k = Math.min(1, (t - s) * 5); long.rotation.z = -(s + k) * Math.PI / 6; short.rotation.z = -(s + k) * Math.PI / 72 - 1; };
}
{ // Jabbok: a round house and a bridge over the river it is named after
  const p = place('jabbok', 'Jabbok', 10.9, H[2], 4.4, 4.4);
  mesh(p.g, new THREE.CylinderGeometry(1.45, 1.55, 1.9, 14), S.a, 0, .95, 0);
  mesh(p.g, new THREE.ConeGeometry(2.15, 1.9, 14), S.c, 0, 2.8, 0); arch(p, 0, 0, 1.52, .8, 1.4);
  for (let i = 0; i < 9; i++) { const u = i / 8; box(p.g, S.pale, .62, .3, 1.5, 2 + u * 4.4, .35 + Math.sin(u * Math.PI) * .9, 1.6); }
}
{ // Scripture: a house cut whole from the rock, below everything else
  const p = place('word', 'Scripture bots', -3, pit.y, 13.9, 6);
  box(p.g, S.t2, 5.4, .5, 4.4, 0, 0, 0); box(p.g, S.b, 4.4, 3.5, 3.4, 0, .5, 0); box(p.g, S.a, 4.8, .35, 3.8, 0, 4, 0); box(p.g, S.a, 3, .25, 2.2, 0, 4.35, 0);
  arch(p, 0, .5, 1.72, 1, 2); for (const x of [-1.4, 1.4]) arch(p, x, 1.4, 1.72, .5, 1.2);
  for (const z of [-.8, .8]) { const m = win(p, 2.22, 1.4, z, .5, 1.1); m.rotation.y = Math.PI / 2; }
  const fade = document.createElement('canvas'); fade.width = 4; fade.height = 128; const fx = fade.getContext('2d'), fg = fx.createLinearGradient(0, 0, 0, 128);
  fg.addColorStop(0, '#000'); fg.addColorStop(1, '#fff'); fx.fillStyle = fg; fx.fillRect(0, 0, 4, 128);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.1, 22, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#f1ffb8', alphaMap: new THREE.CanvasTexture(fade), transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 15.4; p.g.add(beam); p.beam = beam;
  p.lamp = new THREE.PointLight('#eaff9a', 0, 7, 1.3); p.lamp.position.set(.8, 3, 2.5); p.g.add(p.lamp);
  const notes = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.5, .04, .36), paper); p.g.add(m); return { m, a: i * 2.4 }; });
  p.move = t => notes.forEach(({ m, a }, i) => { const u = (t * .06 + i / 9) % 1, r = u * u * 13; m.position.set(Math.cos(a + u) * r, 4.6 + u * 14, Math.sin(a + u) * r * .6); m.rotation.set(Math.sin(t * 2 + i) * .5, t * .6 + i, .3); m.scale.setScalar(Math.min(1, u * 8, (1 - u) * 6) + .001); });
}

/* ---------- Policies travel through the three insurance buildings ---------- */
box(land, S.dark, 31.5, .08, 1.5, -4, H[1], -.7);
for (const z of [-1.55, .15]) box(land, S.a, 31.5, .28, .25, -4, H[1], z);
const gates = [['sales', -15], ['under', -5.2], ['claims', 5.3]];
const gatePosts = gates.map(([id, x]) => { const g = new THREE.Group(); g.position.set(x, H[1], -.7); scene.add(g); box(g, S.pale, .35, 1.7, .35, 0, 0, -.95); box(g, S.pale, .35, 1.7, .35, 0, 0, .95); const bar = box(g, ember, .22, .3, 1.7, 0, .7, 0); bar.visible = false; return { id, x, bar }; });
const policies = Array.from({ length: 13 }, (_, i) => { const m = box(scene, paper, .75, .55, .9, 0, 0, 0); return { m, x: 11 - i * 2.35 }; });
function runPolicies(dt) {
  policies.sort((a, b) => b.x - a.x);
  let ahead = Infinity;
  for (const q of policies) {
    let limit = ahead - .95;
    for (const g of gatePosts) if (!places[g.id].ok && q.x <= g.x - .5) limit = Math.min(limit, g.x - .6);
    q.x = Math.max(q.x, Math.min(q.x + dt * 1.7, limit)); ahead = q.x;
  }
  const first = policies[0], last = policies[policies.length - 1];
  if (first.x > 11.6) first.x = Math.min(-19.6, last.x - 2.35);
  for (const q of policies) {
    const s = q.x < -19.4 ? .001 : Math.min(1, (q.x + 19.6) * 1.2, (11.7 - q.x) * 1.5) + .001;
    q.m.scale.set(.75 * s, .55 * s, .9 * s); q.m.position.set(q.x, H[1] + .1 + .28 * s, -.7);
  }
}

/* ---------- People ---------- */
const folk = Array.from({ length: 20 }, (_, i) => {
  const g = new THREE.Group(); scene.add(g);
  mesh(g, new THREE.ConeGeometry(.3, .95, 8), cloth, 0, .48, 0); mesh(g, new THREE.SphereGeometry(.17, 10, 8), skin, 0, 1.02, 0);
  const lane = [[H[0], -7.8], [H[1], .65], [H[2], 7.7], [0, 9.2], [0, 18.3]][i % 5];
  g.position.set(rand(-18, 7), lane[0], lane[1] + rand(-.12, .12));
  return { g, y: lane[0], v: rand(.5, 1.1) * (i % 2 ? 1 : -1), k: rand(0, 9) };
});

/* ---------- ግሩም, traced from the font and cut in stone ---------- */
async function letters() {
  try { await document.fonts.load('900 200px "Noto Sans Ethiopic"', 'ግሩም'); } catch {}
  const W = 860, T = 300, c = document.createElement('canvas'); c.width = W; c.height = T;
  const x = c.getContext('2d', { willReadFrequently: true }); x.font = '900 230px "Noto Sans Ethiopic", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ግሩም', W / 2, T / 2);
  const px = x.getImageData(0, 0, W, T).data, A = (i, j) => px[(j * W + i) * 4 + 3] / 255;
  const next = new Map(), at = (i, j, k, l) => { const a = A(i, j), b = A(k, l), t = (.5 - a) / (b - a); return [i + (k - i) * t, j + (l - j) * t]; };
  const table = { 1: 'LT', 2: 'TR', 4: 'RB', 8: 'BL', 3: 'LR', 6: 'TB', 12: 'RL', 9: 'BT', 7: 'LB', 11: 'BR', 13: 'RT', 14: 'TL', 5: 'LTRB', 10: 'TRBL' };
  for (let j = 0; j < T - 1; j++) for (let i = 0; i < W - 1; i++) {
    const s = table[(A(i, j) > .5) | (A(i + 1, j) > .5) << 1 | (A(i + 1, j + 1) > .5) << 2 | (A(i, j + 1) > .5) << 3]; if (!s) continue;
    const E = { T: ['h' + i + ',' + j, i, j, i + 1, j], B: ['h' + i + ',' + (j + 1), i, j + 1, i + 1, j + 1], L: ['v' + i + ',' + j, i, j, i, j + 1], R: ['v' + (i + 1) + ',' + j, i + 1, j, i + 1, j + 1] };
    for (let k = 0; k < s.length; k += 2) { const a = E[s[k]]; next.set(a[0], { to: E[s[k + 1]][0], p: at(...a.slice(1)) }); }
  }
  const slim = (p, e) => { if (p.length < 3) return p; const [a, b] = [p[0], p[p.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let m = 0, k = 0;
    for (let i = 1; i < p.length - 1; i++) { const d = L < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (d > m) { m = d; k = i; } }
    return m > e ? [...slim(p.slice(0, k + 1), e).slice(0, -1), ...slim(p.slice(k), e)] : [a, b]; };
  const loops = [];
  while (next.size) { let k = next.keys().next().value; const p = []; while (next.has(k)) { const n = next.get(k); next.delete(k); p.push(n.p); k = n.to; }
    if (p.length < 12) continue; const h = p.length >> 1, q = [...slim(p.slice(0, h + 1), .3), ...slim(p.slice(h), .3).slice(1)];
    loops.push({ q, area: q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) }); }
  if (!loops.length) return;
  const sign = Math.sign(loops.reduce((m, l) => Math.abs(l.area) > Math.abs(m.area) ? l : m).area);
  const inside = ([x, y], q) => q.reduce((r, a, i) => { const b = q[(i + 1) % q.length]; return (a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] ? !r : r; }, false);
  const all = loops.flatMap(l => l.q), low = Math.max(...all.map(p => p[1])), high = Math.min(...all.map(p => p[1])), l = Math.min(...all.map(p => p[0])), r = Math.max(...all.map(p => p[0]));
  const k = 10 / (low - high), v = ([x, y]) => new THREE.Vector2((x - (l + r) / 2) * k, (low - y) * k);
  const g = new THREE.Group(); g.position.set(-3, H[0], -13); g.userData.id = 'about'; scene.add(g);
  for (const o of loops.filter(l => Math.sign(l.area) === sign)) {
    const s = new THREE.Shape(o.q.map(v)); s.holes = loops.filter(l => Math.sign(l.area) !== sign && inside(l.q[0], o.q)).map(l => new THREE.Path(l.q.map(v)));
    mesh(g, new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false }), S.a, 0, 0, 0);
  }
  return g;
}

/* ---------- Chips of stone when you repair something ---------- */
const chips = Array.from({ length: 48 }, () => { const m = box(scene, S.pale, .2, .2, .2, 0, -99, 0); return { m, v: new THREE.Vector3(), life: 0 }; });
let nextChip = 0;
function burst(p, n) {
  for (let i = 0; i < n; i++) { const c = chips[nextChip++ % chips.length]; c.life = rand(.6, 1.2); c.m.scale.setScalar(rand(.12, .42)); c.m.position.copy(p.home).add(new THREE.Vector3(rand(-2, 2), rand(1, p.top - 1), 2)); c.v.set(rand(-5, 5), rand(3, 9), rand(1, 6)); }
}
let audio;
function knock(f) { // a short stone tap, only ever in reply to a visitor's hit
  try { audio ??= new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 3, t + .12); g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(audio.destination); o.start(); o.stop(t + .17); } catch {}
}

/* ---------- Things break, visitors fix them ---------- */
let fixed = 0, wait = 9, open = null;
const stops = { sales: 'Sales has stopped', under: 'Underwriting has stopped', claims: 'Claims has stopped', queenie: 'Queenie has stopped', clinic: 'The clinic has stopped', events: 'The clock has stopped', jabbok: 'The river has stopped', word: 'The light has gone out' };
const jams = { sales: 1, under: 1, claims: 1 };
const list = Object.values(places);
function say() {
  const bad = list.find(p => !p.ok); body.classList.toggle('trouble', !!bad);
  $('#state').textContent = bad ? stops[bad.id] : 'Everything is running';
  const left = bad ? 3 - bad.hits : 0;
  $('#hint').textContent = bad ? (bad.hits ? '' : jams[bad.id] ? 'Policies are piling up. ' : bad.id === 'jabbok' ? 'The garden is drying out. ' : '') + `Hit it ${left === 3 ? 'three times' : left === 2 ? 'twice more' : 'once more'} to fix it.`
    : fixed ? `You’ve fixed ${fixed === 1 ? 'one thing' : fixed + ' things'}. Thanks for sustaining it.` : 'Drag to look around. Open any building.';
}
function fail(id) { const p = places[id]; p.ok = false; p.hits = 0; p.shake = 1; p.beacon.visible = true; p.sign.classList.add('broken'); say(); }
function hit(p) {
  p.hits++; p.shake = 1; burst(p, 9); knock(180 + p.hits * 90);
  if (p.hits >= 3) { p.ok = true; p.beacon.visible = false; p.sign.classList.remove('broken'); burst(p, 18); fixed++; wait = rand(16, 26); }
  say();
}

/* ---------- Opening a building ---------- */
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: .06, enablePan: false, minPolarAngle: .45, maxPolarAngle: 1.38, minAzimuthAngle: -1.1, maxAzimuthAngle: 1.3, rotateSpeed: .6 });
const HOME = new THREE.Vector3(-.5, 2.8, 2);
let glide = null, shift = 0, back = null;
// Stand just far enough back for the whole rock and the name to fit
const EDGES = [[-20, 0, 19], [19, 0, 19], [-20, -8, 19], [19, -8, 19], [-20, 7, -15], [19, 7, -15], [13.4, 17, -11], [-19.4, 17, -11], [18.6, 10.5, -14]].map(p => new THREE.Vector3(...p));
let reachKey = '', reachNow = 90;
function reachOf() {
  const key = camera.aspect.toFixed(3) + small.matches; if (key === reachKey) return reachNow; reachKey = key;
  const c = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 1, 900), q = new THREE.Vector3(), [mx, my] = small.matches ? [1.02, .7] : [.86, .88];
  for (let d = 40; d < 400; d += 2) {
    c.position.copy(HOME).add(new THREE.Vector3().setFromSphericalCoords(d, 1.02, .42)); c.lookAt(HOME); c.updateMatrixWorld();
    if (EDGES.every(e => { q.copy(e).project(c); return Math.abs(q.x) < mx && Math.abs(q.y) < my; })) { reachNow = d; break; }
  }
  return reachNow;
}
const homeView = () => ({ target: HOME.clone(), pos: HOME.clone().add(new THREE.Vector3().setFromSphericalCoords(reachOf(), 1.02, .42)) });
function fly(view, time = 1.5) { glide = { a: camera.position.clone(), b: view.pos, c: controls.target.clone(), d: view.target, u: calm ? 1 : 0, time }; }
let focusBack = null;
function show(id) {
  if (!open) back = { target: controls.target.clone(), pos: camera.position.clone() };
  focusBack = document.activeElement; open = id;
  $('#text').innerHTML = $('#p-' + id).innerHTML; body.classList.add('reading'); $('#panel').scrollTop = 0;
  const p = places[id];
  if (p) { const t = p.home.clone().add(new THREE.Vector3(0, p.top * .42, 0)); fly({ target: t, pos: t.clone().add(new THREE.Vector3().setFromSphericalCoords(small.matches ? 46 : 30, id === 'word' ? .8 : 1.02, .3)) }); }
  $('#panel').focus({ preventScroll: true });
}
function hide() { if (!open) return; open = null; body.classList.remove('reading'); fly(back, 1.2); wait = Math.max(wait, 5); focusBack?.focus?.({ preventScroll: true }); }
function act(id) { const p = places[id]; if (p && !p.ok) hit(p); else show(id); }

for (const p of list) {
  p.sign = Object.assign(document.createElement('button'), { className: 'sign', textContent: p.name }); $('#signs').append(p.sign);
  const b = Object.assign(document.createElement('button'), { textContent: p.name }); $('#places').append(b);
  p.sign.onclick = b.onclick = () => act(p.id);
}
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => show(b.dataset.open));
$('#panel .close').onclick = hide;
addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
let night = false, dusk = 0;
$('#night').onclick = e => { night = !night; body.classList.toggle('night', night); e.target.textContent = night ? 'Day' : 'Night'; e.target.setAttribute('aria-pressed', night); };
$('[data-plain]').onclick = () => { hide(); body.classList.add('plain'); scrollTo(0, 0); };
$('#enter').onclick = () => { body.classList.remove('plain'); size(); };
$('#enter').hidden = false;

const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let down = null;
function under(e) {
  const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(mouse, camera); let o = ray.intersectObjects(scene.children, true).find(h => h.object.material?.opacity === 1)?.object;
  while (o && !o.userData.id) o = o.parent; return o?.userData.id;
}
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; if (!open) glide = null; });
canvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const id = under(e); if (id) act(id); else if (open) hide(); });
let seen = 0;
canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || performance.now() - seen < 60) return; seen = performance.now(); canvas.classList.toggle('over', !!under(e)); });

/* ---------- Run it ---------- */
let ratio = Math.min(devicePixelRatio || 1, 1.75), started = false;
function size() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  controls.minDistance = 14; controls.maxDistance = reachOf() * 1.25;
  if (!open) { const v = homeView(); camera.position.copy(v.pos); controls.target.copy(v.target); glide = null; }
}
addEventListener('resize', size);

const ease = u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, rise = u => { u = Math.min(1, Math.max(0, u)); return 1 - (1 - u) ** 4; };
const v3 = new THREE.Vector3(), pace = calm ? .3 : 1;
let last = 0, clock = calm ? 9 : 0, slow = 0, frames = 0, name3d;
function frame(now) {
  requestAnimationFrame(frame);
  if (body.classList.contains('plain')) { last = now; return; }
  const real = last ? (now - last) / 1000 : .016, dt = Math.min(real, .25); last = now; clock += dt;
  // Ease off on slower machines
  if (frames++ > 20 && frames < 400) { slow = slow * .95 + real * .05; if (slow > .045 && ratio > 1) { ratio = 1; slow = 0; renderer.setPixelRatio(1); renderer.setSize(stage.clientWidth, stage.clientHeight); } }

  if (!open && !document.hidden && clock > 4 && list.every(p => p.ok) && (wait -= dt) < 0) fail(fixed ? list.filter(p => p.id !== frame.was)[Math.floor(rand(0, list.length - 1))].id : 'under');
  frame.was = list.find(p => !p.ok)?.id ?? frame.was;

  dusk += ((night ? 1 : 0) - dusk) * Math.min(1, dt * 2.5);
  sky.intensity = 1.7 - dusk * 1.15; sun.intensity = 2.7 - dusk * 1.75; sun.color.set('#fff6d6').lerp(v3c, dusk);
  paper.emissiveIntensity = .25 + dusk * .7; water.emissiveIntensity = .12 + dusk * .3;
  stream += ((places.jabbok.ok ? 1 : 0) - stream) * dt * 3; flow.offset.y += dt * .55 * stream * pace; water.color.setScalar(.45 + .55 * stream);
  thirst += (stream - thirst) * dt * .5; runWater(dt * pace, clock);

  list.forEach((p, i) => {
    if (p.ok) { p.t += dt * pace; p.move(p.t); }
    p.shake = Math.max(0, p.shake - dt * 2.2);
    const up = rise((clock - .5 - i * .16) / 1.3), s = calm ? 0 : p.shake * .16;
    p.g.visible = up > .01; p.g.scale.set(1, Math.max(.001, up), 1); p.g.position.set(p.home.x + Math.sin(now * .07) * s, p.home.y, p.home.z);
    p.g.rotation.z += ((p.ok ? 0 : .035) - p.g.rotation.z) * dt * 6;
    p.glass.emissiveIntensity += ((p.ok ? .015 + dusk * 1.6 : 0) - p.glass.emissiveIntensity) * dt * 5;
    if (!p.ok) { p.beacon.position.y = p.top + .9 + Math.sin(now * .005) * .3; p.beacon.rotation.y = now * .003; }
  });
  const w = places.word; w.beam.material.opacity += ((w.ok ? .1 + dusk * .2 : 0) - w.beam.material.opacity) * dt * 4; w.lamp.intensity += ((w.ok ? dusk * 26 : 0) - w.lamp.intensity) * dt * 4;
  gatePosts.forEach(g => g.bar.visible = !places[g.id].ok);
  runPolicies(dt * pace);
  if (name3d) name3d.scale.y = Math.max(.001, rise((clock - .2) / 1.8));
  for (const f of folk) { f.g.position.x += f.v * dt * pace; if (f.g.position.x > 7.2) f.v = -Math.abs(f.v); if (f.g.position.x < -18.6) f.v = Math.abs(f.v); f.g.position.y = f.y + Math.abs(Math.sin(now * .007 + f.k)) * .1 * pace; }
  for (const c of chips) if (c.life > 0) { c.life -= dt; c.v.y -= 22 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += dt * 8; c.m.rotation.y += dt * 6; if (c.life <= 0) c.m.position.y = -99; }

  if (glide) { glide.u = Math.min(1, glide.u + dt / glide.time); const e = ease(glide.u); camera.position.lerpVectors(glide.a, glide.b, e); controls.target.lerpVectors(glide.c, glide.d, e); if (glide.u >= 1) glide = null; }
  controls.update();
  shift += ((open ? 1 : 0) - shift) * Math.min(1, dt * 5);
  const cw = stage.clientWidth, ch = stage.clientHeight;
  if (small.matches) camera.setViewOffset(cw, ch, 0, shift * ch * .27 + (1 - shift) * ch * .04, cw, ch); else camera.setViewOffset(cw, ch, shift * Math.min(464, cw) / 2 - (1 - shift) * cw * .07, 0, cw, ch);
  renderer.render(scene, camera);

  for (const p of list) {
    v3.copy(p.home); v3.y += p.top + (p.ok ? .2 : 1.9); v3.project(camera);
    p.sign.style.transform = `translate(${((v3.x + 1) / 2 * cw).toFixed(1)}px, ${((1 - v3.y) / 2 * ch).toFixed(1)}px) translate(-50%, -100%)`;
    p.sign.classList.toggle('off', !!open || clock < 2.6);
  }
}
const v3c = new THREE.Color('#9fd8c0');
body.classList.remove('plain'); size(); say();
if (!calm) { const v = homeView(); camera.position.sub(HOME).multiplyScalar(1.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), -.55).add(HOME); controls.maxDistance = 1e4; fly(v, 3); }
letters().then(g => name3d = g);
requestAnimationFrame(frame);
