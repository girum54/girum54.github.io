import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glimpse } from './glimpses.js';

const $ = (q, el = document) => el.querySelector(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 760px)');
const stage = $('#stage'), body = document.body;
const rand = (a, b) => a + Math.random() * (b - a);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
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
function stone(color, moving) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = ' + (moving ? 'transformed;' : '(modelMatrix * vec4(transformed, 1.)).xyz;'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW;
      float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= .82 + .16 * n3(vW * .7) + .12 * n3(vW * 5.) + .1 * n3(vec3(vW.x * .25, vW.y * 5., vW.z * .25));`);
  };
  m.customProgramCacheKey = () => 'stone' + !!moving; m.userData.color = color;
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

/* ---------- Trees: each project is alive, and has to be looked after ---------- */
const v3 = new THREE.Vector3(), places = {}, UP = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z);
const time = { value: 0 }, bark = stone('#d3d9a6'), oldBark = stone('#a9b27c');
const gold = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb400', emissiveIntensity: .25, roughness: .45 });
function bake(from, to) {   // join the still pieces so they draw quickly
  from.updateMatrixWorld(true); const by = new Map();
  from.traverse(o => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); g.deleteAttribute('uv'); by.set(o.material, [...by.get(o.material) ?? [], g]); });
  for (const [mat, gs] of by) mesh(to, mergeGeometries(gs), mat, 0, 0, 0);
}
const cyl = (r0, r1, h, n) => new THREE.CylinderGeometry(r0, r1, h, n);
function foliage(color, wilt, flutter) {   // leaves move in the wind, and turn brown and hang when the tree is dry
  const m = new THREE.MeshStandardMaterial({ color, roughness: .9, flatShading: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uT = time; s.uniforms.uW = wilt;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uW;');
    if (flutter) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].y * 2.3 + instanceMatrix[3].z; transformed.xz += (vec2(sin(uT * 2.1 + ph), cos(uT * 1.6 + ph)) * .16) * position.y; transformed *= 1. - uW * .3;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uW;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .27, .09) * (.5 + diffuseColor.g), uW);'); };
  m.customProgramCacheKey = () => 'leaf' + !!flutter; return m;
}
const leafShape = new THREE.BufferGeometry(); leafShape.setAttribute('position', new THREE.Float32BufferAttribute([0,0,0, .27,.45,.07, 0,.5,-.05, 0,0,0, 0,.5,-.05, -.27,.45,.07, .27,.45,.07, 0,1,0, 0,.5,-.05, 0,.5,-.05, 0,1,0, -.27,.45,.07], 3)); leafShape.computeVertexNormals();
const fruitShape = new THREE.SphereGeometry(.21, 10, 8), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S3 = new THREE.Vector3();
function limb(b, a, c, r0, r1, mat = bark) { const d = c.clone().sub(a), m = mesh(b, cyl(r1, r0, d.length(), 7), mat, 0, 0, 0); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; }
function bough(b, pts, r0, r1, mat) { for (let i = 0; i < pts.length - 1; i++) { const f = k => r0 + (r1 - r0) * k / (pts.length - 1); limb(b, V(...pts[i]), V(...pts[i + 1]), f(i), f(i + 1), mat); } }

function tree(id, name, x, y, z, { top, bed = 1.7, tones, size = .5, fruit = 12, grow }) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.userData.id = id; scene.add(g);
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(.55), ember); beacon.visible = false; g.add(beacon);
  const dry = { value: 0 }, crown = new THREE.Group(); g.add(crown);
  const big = id === 'word' ? 1 : 1.15, p = places[id] = { id, name, g, beacon, top: top * big, k: big, crown, dry, lift: 0, pick: -1, home: g.position.clone(), ok: true, hits: 0, shake: 0, t: rand(0, 20), rush: 0 };
  // A round bed that holds water at the roots
  const base = new THREE.Group(); mesh(base, cyl(bed, bed + .12, .34, 26), S.a, 0, .17, 0); mesh(base, cyl(bed - .75, bed - .75, .1, 18), S.dark, 0, .4, 0); bake(base, g);
  const w = mesh(g, cyl(bed - .22, bed - .22, .04, 26), water, 0, .35, 0); w.castShadow = false;
  const wood = new THREE.Group(), mass = new THREE.Group(), leaves = [], spots = [], inner = foliage(tones[0], dry, false);
  const leaf = (at, dir, k = 1) => leaves.push([at, dir.clone().normalize(), size * k * rand(.75, 1.25)]);
  const puff = (cx, cy, cz, rx, ry, rz, n, hang = 2) => {   // one cloud of leaves
    const m = mesh(mass, new THREE.IcosahedronGeometry(1, 1), inner, cx, cy, cz); m.scale.set(rx * .86, ry * .86, rz * .86);
    for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - u * u), d = V(Math.cos(a) * r, u, Math.sin(a) * r); leaf(V(cx + d.x * rx * .84, cy + d.y * ry * .84, cz + d.z * rz * .84), d.add(V(rand(-.7, .7), rand(-.3, .8), rand(-.7, .7)))); }
    for (let i = 0; i < hang; i++) { const a = .5 + (i + rand(.2, .8)) / hang * 2.2; spots.push(V(cx + Math.cos(a) * rx * 1.02, cy - ry * rand(.05, .5), cz + Math.sin(a) * rz * 1.02)); }
  };
  grow({ wood, puff, leaf, spots }); bake(wood, g); bake(mass, crown);
  const cloud = new THREE.InstancedMesh(leafShape, foliage('#ffffff', dry, true), leaves.length), c = new THREE.Color(), c0 = new THREE.Color(tones[1]), c1 = new THREE.Color(tones[2]);
  leaves.forEach(([at, dir, k], i) => { Q4.setFromUnitVectors(UP, dir).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rand(0, 6.28))); cloud.setMatrixAt(i, M4.compose(at, Q4, S3.setScalar(k))); cloud.setColorAt(i, c.copy(c0).lerp(c1, rand(0, 1))); });
  cloud.castShadow = cloud.receiveShadow = true; cloud.raycast = () => {}; crown.add(cloud);
  // Fruit swells, ripens, drops and grows again
  const hung = new THREE.InstancedMesh(fruitShape, gold, spots.length); hung.castShadow = true; hung.frustumCulled = false; hung.raycast = () => {}; crown.add(hung);
  p.move = () => {
    spots.forEach((q, i) => { const u = (p.t * .05 + i * .618) % 1, chosen = p.pick >= 0 && i % p.kinds === p.pick; let k = Math.min(1, u * 2.4), y = q.y - .12;
      if (u > .93 && !chosen) { const f = (u - .93) / .07; y = Math.max(.5, y - 14 * f * f); k = f > .85 ? (1 - f) / .15 : 1; }
      k = k * (1 + p.lift * .3) * (1 - p.dry.value * .65); if (chosen) k = 1.75 + Math.sin(p.t * 5) * .15; else if (p.pick >= 0) k *= .6;
      hung.setMatrixAt(i, M4.compose(V(q.x, y, q.z), Q4.identity(), S3.setScalar(k + .001))); });
    hung.instanceMatrix.needsUpdate = true;
  };
  return p;
}
const roots = (b, r, n = 6, mat) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + .3; limb(b, V(Math.cos(a) * r * .5, .9, Math.sin(a) * r * .5), V(Math.cos(a) * r * 1.9, .25, Math.sin(a) * r * 1.9), r * .5, r * .16, mat); } };

// Sales: a wide flat acacia, reaching out as far as it can
tree('sales', 'Sales', -12.6, H[1], -3.9, { top: 5.7, bed: 1.8, tones: ['#4f8f3f', '#7fc04f', '#c9ec7a'], size: .46,
  grow({ wood, puff }) {
    roots(wood, .4); bough(wood, [[0, .3, 0], [.15, 1.5, 0], [0, 2.4, .1]], .42, .3);
    for (const [x, z, y] of [[-2.7, .2, 4.3], [-1.2, -1, 4.8], [.2, .8, 4.6], [1.5, -.8, 4.9], [2.9, .3, 4.4]]) { bough(wood, [[0, 2.3, .1], [x * .45, 3.3, z * .5], [x, y, z]], .24, .08); puff(x, y + .15, z, 1.65, .5, 1.3, 95, 3); }
  } });
// Underwriting: two equal boughs, like a pair of scales
tree('under', 'Underwriting', -2.9, H[1], -3.9, { top: 6.5, tones: ['#2f7350', '#4aa06a', '#93d68c'], size: .46,
  grow({ wood, puff }) {
    roots(wood, .42); bough(wood, [[0, .3, 0], [0, 2.4, 0], [0, 4.6, 0]], .44, .18);
    for (const s of [-1, 1]) { bough(wood, [[0, 2, 0], [s * 1.2, 2.5, .1], [s * 2.2, 3.1, .2]], .26, .1); puff(s * 2.2, 3.5, .2, 1.3, 1.05, 1.2, 130, 5); }
    puff(0, 5.2, 0, 1.35, 1.05, 1.2, 130, 4);
  } });
// Claims: a broad fig with a heavy trunk, where people bring their troubles
tree('claims', 'Claims', 6.4, H[1], -3.9, { top: 6.3, bed: 1.9, tones: ['#3b7d3c', '#63ab4d', '#a9dc66'], size: .52,
  grow({ wood, puff }) {
    roots(wood, .62, 8); bough(wood, [[0, .2, 0], [0, 1.5, 0], [.1, 2.6, 0]], .68, .46);
    for (const [x, y, z, r] of [[-1.8, 3.6, .3, 1.3], [1.8, 3.7, .2, 1.3], [0, 3.6, 1, 1.2], [-.9, 4.7, -.3, 1.3], [1, 4.7, -.4, 1.25], [0, 4, -1.2, 1.3]]) { bough(wood, [[0, 2.4, 0], [x * .6, 3, z * .6], [x, y, z]], .26, .1); puff(x, y, z, r, r * .84, r, 95, z < -1 ? 0 : 3); }
  } });
// Queenie: a palm that wears a crown
tree('queenie', 'Queenie', -13.4, H[2], 4.5, { top: 6.6, tones: ['#3f8a55', '#58b271', '#b9ee9a'], size: .8,
  grow({ wood, leaf, spots }) {
    bough(wood, [[0, .3, 0], [.12, 1.4, 0], [.05, 2.6, 0], [0, 3.9, 0]], .42, .26); for (let i = 0; i < 8; i++) mesh(wood, cyl(.42 - i * .015, .34 - i * .015, .16, 9), S.a, .08, .7 + i * .42, 0);
    for (let i = 0; i < 15; i++) { const a = i * 2.39996, high = i % 3 === 0 ? 1.5 : i % 3 === 1 ? .75 : .15, c = Math.cos(a), n = Math.sin(a), at = u => V(c * u * 2.5, 3.9 + high * Math.sin(u * 2.2) * 1.15 - u * u * (1.5 - high * .5), n * u * 2.5); let q = at(0);
      for (let k = 1; k <= 9; k++) { const e = at(k / 9); limb(wood, q, e, .06, .045, S.b); const d = e.clone().sub(q).normalize(); for (const s of [-1, 1]) leaf(e, V(-n * s, -.25, c * s).addScaledVector(d, .9), 1.15 - k * .06); q = e; } leaf(q, V(c, -.6, n), 1); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; spots.push(V(Math.cos(a) * (.5 + i % 2 * .22), 3.55 - (i % 3) * .3, Math.sin(a) * (.5 + i % 2 * .22) + .1)); }
  } });
// Clinic: a small pomegranate in the shape of a heart
tree('clinic', 'Clinic', -5, H[2], 4.5, { top: 5, bed: 1.5, tones: ['#4c9455', '#79c273', '#d2f3a3'], size: .4,
  grow({ wood, puff, spots }) {
    roots(wood, .28, 5); bough(wood, [[0, .3, 0], [0, 1.8, 0]], .3, .22); for (const s of [-1, 1]) bough(wood, [[0, 1.6, 0], [s * .5, 2.5, 0], [s * .8, 3.5, 0]], .18, .07);
    puff(-.82, 3.55, 0, 1.05, .98, .85, 120, 3); puff(.82, 3.55, 0, 1.05, .98, .85, 120, 3); puff(0, 2.75, .05, 1.05, .8, .8, 90, 3); puff(0, 2.15, .05, .55, .5, .5, 40, 0); spots.push(V(0, 3.4, .95));
  } });
// Event scheduler: a clipped round tree with twelve fruits, set like a clock
tree('events', 'Event scheduler', 3.4, H[2], 4.5, { top: 5, bed: 1.5, tones: ['#377a4c', '#56a562', '#a4de7c'], size: .36,
  grow({ wood, puff, spots }) {
    roots(wood, .26, 5); bough(wood, [[0, .3, 0], [0, 2, 0]], .28, .22); puff(0, 3.2, 0, 1.6, 1.6, 1.5, 420, 0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; spots.push(V(Math.sin(a) * 1.12, 3.5 + Math.cos(a) * 1.05, 1.32 - Math.cos(a) * .25)); }
  } });
// Jabbok: a willow leaning over the river it is named after
tree('jabbok', 'Jabbok', 10.5, H[2], 4.5, { top: 5.4, bed: 1.5, tones: ['#5a9a5a', '#86c987', '#d8f7b0'], size: .42,
  grow({ wood, puff, leaf, spots }) {
    roots(wood, .34, 5); bough(wood, [[0, .3, 0], [-.1, 1.5, 0], [.25, 2.7, 0], [.5, 3.9, 0]], .36, .16); puff(.45, 4, 0, 1.45, .75, 1.3, 110, 0);
    for (let i = 0; i < 34; i++) { const a = i * 2.39996, r = 1.1 + (i % 4) * .22, x = .45 + Math.cos(a) * r * 1.12, z = Math.sin(a) * r, len = rand(1.5, 2.8); if (i % 4 === 0) limb(wood, V(.4, 3.6, 0), V(x, 4.1, z), .07, .03); for (let k = 0; k < len; k += .2) leaf(V(x + Math.cos(a) * k * .1, 4.1 - k, z + Math.sin(a) * k * .1), V(rand(-.5, .5), -1, rand(-.5, .5)), 1 - k * .12); if (i % 3 === 0 && z > -.3) spots.push(V(x, 4 - len * .75, z + .1)); }
  } });
{ // Scripture: the oldest tree, planted by the water below everything else. Psalm 1
  const p = tree('word', 'Scripture bots', -3, pit.y, 13.8, { top: 10, bed: 2.4, tones: ['#3d8246', '#6fb559', '#c4ea84'], size: .54,
    grow({ wood, puff }) {
      roots(wood, .85, 9, oldBark); bough(wood, [[0, .2, 0], [-.2, 2, 0], [.1, 4, 0]], .95, .6, oldBark); bough(wood, [[.5, .2, .3], [.45, 2, .4], [.1, 4, .1]], .45, .3, oldBark); bough(wood, [[-.6, .2, -.2], [-.6, 2.2, -.1], [0, 4, 0]], .45, .3, oldBark);
      for (const [x, y, z, r] of [[-2.5, 5.6, .5, 1.5], [2.5, 5.8, .4, 1.5], [0, 5.7, 1.5, 1.45], [-1.3, 7.3, -.2, 1.55], [1.4, 7.4, -.3, 1.5], [0, 6.2, -1.6, 1.5], [0, 8.4, 0, 1.15]]) { bough(wood, [[0, 3.7, 0], [x * .6, 4.8, z * .6], [x, y, z]], .38, .12, oldBark); puff(x, y, z, r, r * .78, r, 110, z < -1 ? 0 : 3); }
    } });
  const fade = document.createElement('canvas'); fade.width = 4; fade.height = 128; const fx = fade.getContext('2d'), fg = fx.createLinearGradient(0, 0, 0, 128);
  fg.addColorStop(0, '#000'); fg.addColorStop(1, '#fff'); fx.fillStyle = fg; fx.fillRect(0, 0, 4, 128);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.6, 24, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#f1ffb8', alphaMap: new THREE.CanvasTexture(fade), transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 16; p.g.add(beam); p.beam = beam;
  p.lamp = new THREE.PointLight('#eaff9a', 0, 9, 1.2); p.lamp.position.set(-2.2, pit.y + 3, 16.4); scene.add(p.lamp);   // never hidden: a light that comes and goes makes every material rebuild
}

/* ---------- Channels carry the river to every root ---------- */
function channel(x0, x1, y, z, w = .5) {
  const L = x1 - x0, g = new THREE.PlaneGeometry(w, L), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2.8, uv.getY(i) * L / 7);
  const m = new THREE.Mesh(g.rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), water); m.position.set((x0 + x1) / 2, y + .13, z); m.receiveShadow = true; land.add(m);
  for (const s of [-1, 1]) box(land, S.a, L, .2, .14, (x0 + x1) / 2, y, z + s * (w / 2 + .07));
}
function spur(x, y, z0, z1, w = .4) { sheet(w, z1 - z0, x, y + .13, (z0 + z1) / 2); for (const s of [-1, 1]) box(land, S.a, .12, .2, z1 - z0, x + s * (w / 2 + .06), y, (z0 + z1) / 2); }
channel(-12.8, 13.3, H[1], -6.4); for (const [id, r] of [['sales', 1.7], ['under', 1.6], ['claims', 1.8]]) spur(places[id].home.x, H[1], -6.15, -3.9 - r);
channel(-13.6, 13.3, H[2], 1.75); for (const [id, r] of [['queenie', 1.6], ['clinic', 1.4], ['events', 1.4], ['jabbok', 1.4]]) spur(places[id].home.x, H[2], 2, 4.5 - r);
channel(pit.x1, 4.95, 0, 14.4); channel(-.7, pit.x1, pit.y, 14.4);
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, -pit.y), water); m.position.set(pit.x1 - .06, pit.y / 2 + .1, 14.4); m.rotation.y = -Math.PI / 2; land.add(m); }

/* ---------- Drones and sensors: the technology that looks after them ---------- */
const list = Object.values(places), rotor = new THREE.MeshBasicMaterial({ color: '#f6ffd8', transparent: true, opacity: .45, side: THREE.DoubleSide });
const okLight = new THREE.MeshBasicMaterial({ color: '#d9ff6b' });
for (const p of list) { const g = new THREE.Group(), r = p.id === 'word' ? 2.9 : 2.15; g.position.set(p.home.x + r * .8, p.home.y, p.home.z + r * .55); scene.add(g); box(g, S.dark, .12, 1.1, .12, 0, 0, 0); box(g, S.pale, .5, .34, .12, 0, 1, 0); p.light = box(g, okLight, .3, .16, .05, 0, 1.09, .08); p.light.castShadow = false; }
const drones = [0, 3, 6].map(i => { const g = new THREE.Group(); scene.add(g); const k = new THREE.Group(); g.add(k); k.scale.setScalar(1.25);
  box(k, S.pale, .62, .24, .62, 0, 0, 0); box(k, S.dark, .34, .2, .34, 0, -.2, 0); box(k, okLight, .2, .07, .04, 0, .08, .32); for (const a of [1, -1]) { const m = box(k, S.dark, 1.5, .07, .1, 0, .16, 0); m.rotation.y = a * Math.PI / 4; }
  for (const x of [-.53, .53]) for (const z of [-.53, .53]) { const m = new THREE.Mesh(new THREE.CircleGeometry(.36, 16), rotor); m.rotation.x = -Math.PI / 2; m.position.set(x, .3, z); k.add(m); }
  g.position.copy(list[i].home).setY(list[i].home.y + 14); return { g, to: list[i], stay: 0, i }; });
const drops = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.1), new THREE.MeshBasicMaterial({ color: '#b9fff0' }), 150), rain = Array.from({ length: 150 }, () => ({ p: V(0, -99, 0), v: 0, end: 0 })); drops.frustumCulled = false; drops.raycast = () => {}; scene.add(drops); let nextDrop = 0;
function runDrones(dt, now) {
  drones.forEach(d => {
    const p = d.to, goal = v3.copy(p.home); goal.y += p.top + 1.5 + Math.sin(now * .002 + d.i) * .15; goal.x += Math.sin(now * .0011 + d.i) * .9; goal.z += .4 + Math.cos(now * .0009 + d.i) * .5;
    const far = d.g.position.distanceTo(goal), step = d.g.position.clone(); d.g.position.lerp(goal, Math.min(1, dt * (d.called > 0 ? 5 : 1.5))); step.sub(d.g.position); d.g.rotation.set(-step.z * 1.2, 0, step.x * 1.2);
    d.called = Math.max(0, (d.called ?? 0) - dt);
    if (far < 1.6 && (p.ok || d.called > 0)) { d.stay += dt; for (let i = 0; i < (d.called > 0 ? 4 : 1); i++) if (Math.random() < dt * 30) { const q = rain[nextDrop++ % rain.length]; q.p.copy(d.g.position).add(V(rand(-1.1, 1.1), -.4, rand(-1.1, 1.1))); q.v = 0; q.end = p.home.y + p.top * .55; } }
    if (d.stay > 4 && !(d.called > 0) || !p.ok && !(d.called > 0)) { const free = list.filter(q => q.ok && !drones.some(e => e.to === q)); if (free.length) d.to = free[Math.floor(rand(0, free.length))]; d.stay = 0; }
  });
  rain.forEach((q, i) => { if (q.p.y > -90) { q.v += 14 * dt; q.p.y -= q.v * dt; if (q.p.y < q.end) q.p.y = -99; } drops.setMatrixAt(i, M4.makeTranslation(q.p.x, q.p.y, q.p.z)); }); drops.instanceMatrix.needsUpdate = true;
}
function callDrone(p) { const d = drones.reduce((a, b) => a.g.position.distanceTo(p.home) < b.g.position.distanceTo(p.home) ? a : b); d.to = p; d.called = 2.2; d.stay = 0; }

/* ---------- The fruit of the three insurance trees feeds a company ---------- */
box(land, S.dark, 30.2, .08, 1.5, -4.6, H[1], -.7);
for (const z of [-1.55, .15]) box(land, S.a, 30.2, .28, .25, -4.6, H[1], z);
const lit = new THREE.MeshStandardMaterial({ color: '#5b5a24', emissive: '#ffd75a', emissiveIntensity: 0, roughness: .6 }); let fed = 1;
{ const g = new THREE.Group(), b = new THREE.Group(); g.position.set(11.4, H[1], -2.6); scene.add(g);
  box(b, S.a, 2.5, 3.6, 2.3, 0, 0, -.6); box(b, S.b, 2.8, .25, 2.6, 0, 3.6, -.6); box(b, S.pale, 1.5, .8, 1.3, 0, 3.85, -.6); box(b, S.b, 1.7, .16, 1.5, 0, 4.65, -.6); box(b, S.dark, .9, 1.05, .12, 0, .1, .56);
  for (const x of [-.78, 0, .78]) for (const y of [1.5, 2.5]) { box(b, lit, .44, .62, .1, x, y, .56); } for (const y of [.6, 1.5, 2.5]) for (const z of [-1.2, -.3]) box(b, lit, .1, .6, .42, -1.26, y, z); bake(b, g); box(g, S.dark, 1.2, .1, 1.1, 0, .1, 1.2); }
const gates = [['sales', -12.6], ['under', -2.9], ['claims', 6.4]];
const gatePosts = gates.map(([id, x]) => ({ id, x }));
const crates = Array.from({ length: 13 }, (_, i) => { const m = new THREE.Group(); scene.add(m); box(m, S.pale, .95, .4, .95, 0, 0, 0); const f = [[-.2, .18], [.22, .1], [0, -.24]].map(([a, b]) => { const q = mesh(m, fruitShape, gold, a, .5, b); q.scale.setScalar(1.15); return q; }); return { m, f, x: 11 - i * 2.35 }; });
function runFruit(dt) {
  crates.sort((a, b) => b.x - a.x); let ahead = Infinity;
  for (const q of crates) { let limit = ahead - 1.15; for (const g of gatePosts) if (!places[g.id].ok && q.x <= g.x - .5) limit = Math.min(limit, g.x - .6); q.x = Math.max(q.x, Math.min(q.x + dt * 1.7, limit)); ahead = q.x; }
  const first = crates[0], end = crates[crates.length - 1]; if (first.x > 11.4) { first.x = Math.min(-19.6, end.x - 2.35); fed = 1; } fed = Math.max(0, fed - dt * .28);
  for (const q of crates) { const s = q.x < -19.4 ? .001 : Math.min(1, (q.x + 19.6) * 1.2, (11.5 - q.x) * 1.5) + .001; q.m.scale.setScalar(s); q.m.position.set(q.x, H[1] + .1, -.7); q.f.forEach((f, i) => f.scale.setScalar(Math.max(.001, Math.min(1, (q.x - gates[i][1]) * 2)) * 1.15)); }
}

// Join all the still rock into a few pieces, which is much quicker to draw
{ const still = land.children.filter(o => o.isMesh && Object.values(S).includes(o.material)), pile = new THREE.Group(); still.forEach(o => pile.add(o)); bake(pile, land); }

/* ---------- People ---------- */
const folk = Array.from({ length: 20 }, (_, i) => {
  const g = new THREE.Group(); scene.add(g);
  mesh(g, new THREE.ConeGeometry(.3, .95, 8), cloth, 0, .48, 0); mesh(g, new THREE.SphereGeometry(.17, 10, 8), skin, 0, 1.02, 0);
  if (i % 3 === 0) { const f = mesh(g, fruitShape, gold, 0, 1.36, 0); f.scale.setScalar(1.1); }
  const lane = [[H[0], -7.8], [H[1], .62], [H[2], 7.7], [0, 9.2], [0, 18.3]][i % 5];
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

/* ---------- Splashes when you water something ---------- */
const okWater = new THREE.MeshBasicMaterial({ color: '#b9fff0' });
const chips = Array.from({ length: 48 }, () => { const m = box(scene, okWater, .2, .2, .2, 0, -99, 0); return { m, v: new THREE.Vector3(), life: 0 }; });
let nextChip = 0;
function burst(p, n) {
  for (let i = 0; i < n; i++) { const c = chips[nextChip++ % chips.length]; c.life = rand(.6, 1.2); c.m.scale.setScalar(rand(.12, .42)); c.m.position.copy(p.home).add(new THREE.Vector3(rand(-2, 2), rand(1, p.top - 1), 1.6)); c.v.set(rand(-5, 5), rand(3, 9), rand(1, 6)); }
}
let audio;
function knock(f) { // a short drop of water, only ever in reply to a visitor
  try { audio ??= new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + .1); g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(audio.destination); o.start(); o.stop(t + .17); } catch {}
}

/* ---------- Trees run dry, visitors water them ---------- */
let fixed = 0, wait = 9, open = null;
const stops = { sales: 'Sales is running dry', under: 'Underwriting is running dry', claims: 'Claims is running dry', queenie: 'Queenie is running dry', clinic: 'The clinic is running dry', events: 'The scheduler is running dry', jabbok: 'The river has stopped', word: 'The old tree is running dry' };
const jams = { sales: 1, under: 1, claims: 1 };
function say() {
  const bad = list.find(p => !p.ok); body.classList.toggle('trouble', !!bad);
  $('#state').textContent = bad ? stops[bad.id] : 'Everything is growing';
  const left = bad ? 3 - bad.hits : 0;
  $('#hint').textContent = bad ? (bad.hits ? '' : jams[bad.id] ? 'No fruit is reaching the company. ' : bad.id === 'jabbok' ? 'The garden is drying out. ' : '') + `Water it ${left === 3 ? 'three times' : left === 2 ? 'twice more' : 'once more'}.`
    : fixed ? `You’ve revived ${fixed === 1 ? 'one tree' : fixed + ' trees'}. Thanks for sustaining them.` : 'Drag to look around. Open any tree.';
}
function fail(id) { const p = places[id]; p.ok = false; p.hits = 0; p.shake = 1; p.beacon.visible = true; p.sign.classList.add('broken'); say(); }
function hit(p) {
  p.hits++; p.shake = 1; burst(p, 9); knock(320 + p.hits * 120); callDrone(p);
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
  if (places[open]) places[open].pick = -1;
  if (!open) back = glide ? { target: glide.d.clone(), pos: glide.b.clone() } : { target: controls.target.clone(), pos: camera.position.clone() };
  focusBack = document.activeElement; open = id;
  $('#text').innerHTML = $('#p-' + id).innerHTML; glimpse($('#text'), () => { const q = places[id]; if (q) { q.rush = 1.6; burst(q, 5); } }, (n, of) => { const q = places[id]; if (q) { q.pick = n; q.kinds = of; } }); body.classList.add('reading'); $('#panel').scrollTop = 0;
  const p = places[id];
  if (p) { const t = p.home.clone().add(new THREE.Vector3(0, p.top * .5, 0)); fly({ target: t, pos: t.clone().add(new THREE.Vector3().setFromSphericalCoords((small.matches ? 38 : 27) * (id === 'word' ? 1.25 : 1), id === 'word' ? 1.02 : 1.2, .3)) }); }
  else if (id === 'about') { const t = new THREE.Vector3(-3, H[0] + 4, -12); fly({ target: t, pos: t.clone().add(new THREE.Vector3().setFromSphericalCoords(small.matches ? 62 : 40, 1.15, .3)) }); }
  else fly(homeView());
  $('#panel').focus({ preventScroll: true });
}
function hide() { if (!open) return; if (places[open]) places[open].pick = -1; open = null; body.classList.remove('reading'); fly(back, 1.2); wait = Math.max(wait, 5); focusBack?.focus?.({ preventScroll: true }); }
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
let seen = 0, over = null;
canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || performance.now() - seen < 60) return; seen = performance.now(); over = under(e); canvas.classList.toggle('over', !!over); });
canvas.addEventListener('pointerleave', () => over = null);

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
const pace = calm ? .3 : 1;
let last = 0, clock = calm ? 9 : 0, slow = 0, frames = 0, name3d;
function frame(now) {
  requestAnimationFrame(frame);
  if (body.classList.contains('plain')) { last = now; return; }
  const real = last ? (now - last) / 1000 : .016, dt = Math.min(real, .25); last = now; clock += dt;
  // Ease off on slower machines
  frames++; if (frames > 20 && frames < 400) { slow = slow * .95 + real * .05; if (slow > .045 && ratio > 1) { ratio = 1; slow = 0; renderer.setPixelRatio(1); renderer.setSize(stage.clientWidth, stage.clientHeight); } }

  if (!open && !document.hidden && clock > 4 && list.every(p => p.ok) && (wait -= dt) < 0) fail(fixed ? list.filter(p => p.id !== frame.was)[Math.floor(rand(0, list.length - 1))].id : 'under');
  frame.was = list.find(p => !p.ok)?.id ?? frame.was;

  dusk += ((night ? 1 : 0) - dusk) * Math.min(1, dt * 2.5);
  sky.intensity = 1.7 - dusk * 1.15; sun.intensity = 2.7 - dusk * 1.75; sun.color.set('#fff6d6').lerp(v3c, dusk);
  paper.emissiveIntensity = .25 + dusk * .7; water.emissiveIntensity = .12 + dusk * .3;
  stream += ((places.jabbok.ok ? 1 : 0) - stream) * dt * 3; flow.offset.y += dt * .55 * stream * pace; water.color.setScalar(.45 + .55 * stream);
  thirst += (stream - thirst) * dt * .5; runWater(dt * pace, clock);

  time.value += dt * pace; gold.emissiveIntensity = .22 + dusk * .95;
  list.forEach((p, i) => {
    p.rush = Math.max(0, p.rush - dt); if (p.ok) p.t += dt * pace * (p.rush ? 3 : 1); p.move();
    p.lift += ((open === p.id || over === p.id ? 1 : 0) - p.lift) * Math.min(1, dt * 4);
    p.dry.value += ((p.ok ? 0 : 1 - p.hits * .3) - p.dry.value) * Math.min(1, dt * 2.2); p.light.material = p.ok ? okLight : ember;
    p.shake = Math.max(0, p.shake - dt * 2.2);
    const up = rise((clock - .5 - i * .16) / 2), s = calm ? 0 : p.shake * .1;
    p.g.scale.setScalar(Math.max(.001, up) * p.k); p.g.position.set(p.home.x + Math.sin(now * .05) * s, p.home.y, p.home.z);
    p.crown.rotation.z = Math.sin(time.value * .8 + i * 1.7) * .012 * pace; p.crown.scale.y = 1 - p.dry.value * .07 + p.lift * .015;
    if (!p.ok) { p.beacon.position.y = p.top / p.k + .9 + Math.sin(now * .005) * .3; p.beacon.rotation.y = now * .003; }
  });
  runDrones(dt * pace, now); lit.emissiveIntensity += (Math.min(1, fed * 1.6) * (.35 + dusk * 1.1) - lit.emissiveIntensity) * Math.min(1, dt * 3);
  const w = places.word; w.beam.material.opacity += ((w.ok ? .07 + dusk * .07 : 0) - w.beam.material.opacity) * dt * 4; w.lamp.intensity += ((w.ok ? dusk * 26 : 0) - w.lamp.intensity) * dt * 4;
  runFruit(dt * pace);
  if (name3d) name3d.scale.y = Math.max(.001, rise((clock - .2) / 1.8));
  for (const f of folk) { f.g.position.x += f.v * dt * pace; if (f.g.position.x > 7.2) f.v = -Math.abs(f.v); if (f.g.position.x < -18.6) f.v = Math.abs(f.v); f.g.position.y = f.y + Math.abs(Math.sin(now * .007 + f.k)) * .1 * pace; }
  for (const c of chips) if (c.life > 0) { c.life -= dt; c.v.y -= 22 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += dt * 8; c.m.rotation.y += dt * 6; if (c.life <= 0) c.m.position.y = -99; }

  if (glide) { glide.u = Math.min(1, glide.u + dt / glide.time); const e = ease(glide.u); camera.position.lerpVectors(glide.a, glide.b, e); controls.target.lerpVectors(glide.c, glide.d, e); if (glide.u >= 1) glide = null; }
  controls.update();
  shift += ((open ? 1 : 0) - shift) * Math.min(1, dt * 5);
  const cw = stage.clientWidth, ch = stage.clientHeight;
  if (small.matches) camera.setViewOffset(cw, ch, 0, shift * ch * .27 + (1 - shift) * ch * .04, cw, ch); else camera.setViewOffset(cw, ch, shift * Math.min(464, cw) / 2 - (1 - shift) * cw * .07, 0, cw, ch);
  renderer.shadowMap.needsUpdate = frames % 3 === 0;   // shadows can lag a frame or two, which is much cheaper
  renderer.render(scene, camera);

  for (const p of list) {
    v3.copy(p.home); v3.y += p.top + (p.ok ? .1 : 1.9); v3.project(camera);
    p.sign.style.transform = `translate(${((v3.x + 1) / 2 * cw).toFixed(1)}px, ${((1 - v3.y) / 2 * ch).toFixed(1)}px) translate(-50%, -100%)`;
    p.sign.classList.toggle('off', !!open || clock < 2.6);
  }
}
const v3c = new THREE.Color('#9fd8c0');
body.classList.remove('plain'); size(); say();
if (!calm) { const v = homeView(); camera.position.sub(HOME).multiplyScalar(1.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), -.55).add(HOME); controls.maxDistance = 1e4; fly(v, 3); }
letters().then(g => name3d = g);
glimpse($('#plain'));
// Get everything ready once, before the first frame, so nothing stalls while it grows
const ready = async () => { for (const p of list) p.beacon.visible = true; try { await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 4000))]); } catch {} for (const p of list) p.beacon.visible = false; };
ready().then(() => requestAnimationFrame(frame));
