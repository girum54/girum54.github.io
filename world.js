import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glimpse } from './glimpses.js';

const $ = (q, el = document) => el.querySelector(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width: 760px)');
const stage = $('#stage'), body = document.body, rand = (a, b) => a + Math.random() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z), pace = calm ? .3 : 1;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
stage.prepend(renderer.domElement); const canvas = renderer.domElement;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, 600);
const sky = new THREE.HemisphereLight('#ffffff', '#9db8f5', 2.1), sun = new THREE.DirectionalLight('#fff8ee', 2.4);
sun.position.set(-18, 36, 24); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 5, far: 90 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04;
scene.add(sky, sun);

/* ---------- Two colours, white and a little ink. Yellow only ever means "needs me" ---------- */
const flat = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...more });
const RED = '#d80e0e', BLUE = '#2563eb', S = { blue: flat(BLUE), deep: flat('#1743b0'), navy: flat('#12265e'), red: flat(RED), wine: flat('#b80f22'), white: flat('#ffffff'), pale: flat('#dbe6ff'), mid: flat('#9dbbfa') };
const amber = new THREE.MeshBasicMaterial({ color: '#ffc72c' }), glow = flat('#c9d8ff', { emissive: '#ffe9b0', emissiveIntensity: 0 });
const unit = new THREE.BoxGeometry(1, 1, 1), cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
function mesh(to, geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; }
function box(to, mat, w, h, d, x, y, z) { const m = mesh(to, unit, mat, x, y + h / 2, z); m.scale.set(w, h, d); return m; }   // y is the bottom
function bake(from, to) {   // join the still pieces so they draw quickly
  from.updateMatrixWorld(true); const by = new Map();
  from.traverse(o => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); g.deleteAttribute('uv'); by.set(o.material, [...by.get(o.material) ?? [], g]); });
  for (const [mat, gs] of by) mesh(to, mergeGeometries(gs), mat, 0, 0, 0);
}
function sheet(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; draw?.(c.getContext('2d'), w, h); return { c, x: c.getContext('2d'), t }; }

/* ---------- The ground, the street and the shell of the office ---------- */
const still = new THREE.Group(), world = new THREE.Group(); scene.add(world);
box(still, S.blue, 43, 1.3, 28.2, 0, -1.36, 2.55); box(still, S.deep, 41, 1.6, 26.2, 0, -2.96, 2.55);
box(still, S.pale, 42.4, .06, 27.6, 0, -.06, 2.55);
box(still, S.navy, 42.4, .03, 2.7, 0, 0, 10.6); for (let x = -19.5; x < 21; x += 2.6) box(still, S.white, 1.2, .02, .14, x, .03, 10.6);
box(still, S.blue, 30.3, 4.2, .5, 0, 0, -9.3); box(still, S.white, 30.6, .2, .8, 0, 4.2, -9.3);           // the back wall
const low = (x0, x1, z0, z1, mat = S.blue) => { box(still, mat, x1 - x0, 1, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2); box(still, S.white, x1 - x0 + .1, .1, z1 - z0 + .1, (x0 + x1) / 2, 1, (z0 + z1) / 2); };
const across = (z, ...xs) => { for (let i = 0; i < xs.length; i += 2) low(xs[i], xs[i + 1], z - .12, z + .12); }, along = (x, ...zs) => { for (let i = 0; i < zs.length; i += 2) low(x - .12, x + .12, zs[i], zs[i + 1]); };
across(-1, -15, -6.9, -5.1, -3.8, -2.2, 5.1, 6.9, 15); across(7, -15, -11.4, -8.6, -2.2, 2.2, 15);
along(-15, -9, -3.6, -1.6, 7); along(15, -9, -3.6, -1.6, 7); along(-5, -9, -3.2, -1.6, 4.2, 5.8, 7); along(5, -9, -3.2, -1.6, 4.2, 5.8, 7);

/* ---------- Six rooms, one for each part of the ERP ---------- */
const places = {}, CORE = V(0, 0, 1.4), shown = [];
function room(id, name, x, z, { fix, wire, screen, desks }) {
  const p = places[id] = { id, name, x, z, ok: true, hits: 0, shake: 0, rush: 0, lift: 0, home: V(x, 0, z), top: 4.4, desks, fix: fix.map(q => V(q[0], 0, q[1])) };
  p.floor = flat('#f6f8ff'); const f = mesh(world, new THREE.PlaneGeometry(9.8, 7.8).rotateX(-Math.PI / 2), p.floor, x, .015, z); f.castShadow = false;
  p.mon = flat('#bcd2ff', { emissive: '#6f9dff', emissiveIntensity: .5 }); p.line = new THREE.MeshBasicMaterial({ color: BLUE });
  // Its line to the system in the middle
  const w = new THREE.Group(), pts = [[CORE.x, CORE.z], ...wire]; p.wire = pts.map(q => V(q[0], .06, q[1])); p.len = [0];
  for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i]; box(w, p.line, Math.abs(c - a) + .16, .04, Math.abs(d - b) + .16, (a + c) / 2, .02, (b + d) / 2); p.len.push(p.len[i - 1] + Math.hypot(c - a, d - b)); }
  bake(w, world); world.children.at(-1).castShadow = false;
  // Its screen, drawn live
  const [sx, sy, sz, sw] = screen, sh = sw * .5; p.sc = sheet(384, 192); p.tag = V(sx, sy + sh + .25, sz); p.t = rand(0, 9); shown.push(p);
  if (sy < 1.5) { box(still, S.navy, .16, sy + .2, .16, sx - sw * .35, 0, sz - .1); box(still, S.navy, .16, sy + .2, .16, sx + sw * .35, 0, sz - .1); }
  box(still, S.navy, sw + .24, sh + .24, .14, sx, sy - .12, sz - .09); p.face = mesh(world, new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: p.sc.t, toneMapped: false }), sx, sy + sh / 2, sz); p.face.castShadow = false;
  // Desks with a computer on each
  const g = new THREE.Group();
  for (const [dx, dz] of desks) { box(still, S.white, 1.9, .1, 1, dx, .78, dz); for (const s of [-.85, .85]) box(still, S.mid, .1, .78, .8, dx + s, 0, dz); box(still, S.blue, 1.7, .5, .06, dx, .26, dz + .42);
    box(still, S.navy, .95, .6, .07, dx + .3, .98, dz + .12); box(still, S.navy, .12, .14, .12, dx + .3, .86, dz + .12); box(g, p.mon, .85, .5, .03, dx + .3, 1.03, dz + .07); box(g, p.mon, .16, .16, .03, dx + .3, 1.2, dz + .17); box(still, S.pale, .6, .04, .22, dx + .25, .88, dz - .25);
    box(still, S.navy, .6, .1, .6, dx, .42, dz - .95); box(still, S.navy, .6, .7, .1, dx, .5, dz - 1.27); }
  bake(g, world);
  p.beacon = new THREE.Group(); box(p.beacon, amber, .3, 1.1, .3, 0, .5, 0); box(p.beacon, amber, .3, .3, .3, 0, 0, 0); p.beacon.position.set(x, 3, z); p.beacon.visible = false; scene.add(p.beacon);
}
room('sales', 'Sales', -10, 3, { desks: [[-13, 2.7], [-10.4, 2.7], [-7.8, 2.7]], screen: [-11, 1.3, -.7, 4.4], wire: [[-10.4, 1.4]], fix: [[0, 5], [-6, 5], [-6.2, 3]] });
room('under', 'Underwriting', -10, -5, { desks: [[-13, -5.3], [-10.4, -5.3], [-7.8, -5.3]], screen: [-10, 1.3, -8.95, 5], wire: [[-3, 1.4], [-3, -6.6], [-10.4, -6.6]], fix: [[-3, 2.6], [-3, -2.4], [-6.4, -2.4]] });
room('policies', 'Policies', 0, -5, { desks: [[-2.4, -5.3], [2.4, -5.3]], screen: [0, 1.3, -8.95, 5], wire: [[0, -6.6]], fix: [[-3, 2.6], [-3, -2.4], [0, -3]] });
room('claims', 'Claims', 10, -5, { desks: [[8.6, -5.3], [12, -5.3]], screen: [10, 1.3, -8.95, 5], wire: [[3, 1.4], [3, -6.6], [10.4, -6.6]], fix: [[-3, 2.6], [-3, -2.4], [6.4, -2.4]] });
room('finance', 'Finance', 10, 3, { desks: [[8.6, 2.7], [12, 2.7]], screen: [9.6, 1.3, -.7, 4.4], wire: [[10.4, 1.4]], fix: [[0, 5], [6, 5], [6.2, 3]] });
room('access', 'Access', 0, 3, { desks: [[3.2, 3.6]], screen: [2.9, 1.3, -.7, 3.4], wire: [[2.6, 1.4]], fix: [[1, 4.8]] });
const list = Object.values(places);

/* ---------- The system in the middle that every room runs on ---------- */
box(still, S.white, 2.6, .25, 2.6, CORE.x, 0, CORE.z); box(still, S.navy, 1.7, 3.3, 1.7, CORE.x, .25, CORE.z); box(still, S.red, 1.9, .22, 1.9, CORE.x, 3.55, CORE.z); box(still, S.white, 1.9, .12, 1.9, CORE.x, 1.9, CORE.z);
const lamps = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial(), 48), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S3 = V(1, 1, 1), C = new THREE.Color(); scene.add(lamps);
for (let i = 0; i < 48; i++) { const row = i % 8, col = (i >> 3) % 3, side = i >= 24; const a = -.5 + col * .5, y = .6 + row * .19 + (row > 5 ? .3 : 0) + (row > 3 ? .1 : 0); lamps.setMatrixAt(i, M4.compose(side ? V(CORE.x + .86, y, CORE.z + a) : V(CORE.x + a, y, CORE.z + .86), Q4.identity(), side ? S3.set(.04, .09, .34) : S3.set(.34, .09, .04))); lamps.setColorAt(i, C.set('#ffffff')); }
const beads = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 36); beads.frustumCulled = false; scene.add(beads);

/* ---------- What makes each room itself ---------- */
const plant = (x, z) => { mesh(still, cyl(.28, .2, .5, 8), S.red, x, .25, z); for (let i = 0; i < 5; i++) { const m = mesh(still, new THREE.ConeGeometry(.13, 1, 4), S.deep, x + Math.cos(i * 1.26) * .14, .9, z + Math.sin(i * 1.26) * .14); m.rotation.set(Math.sin(i * 1.26) * .45, 0, -Math.cos(i * 1.26) * .45); } };
plant(-14.3, 6.3); plant(-14.3, -8.3); plant(14.3, -8.3); plant(4.3, 6.3); plant(-4.3, 6.3); plant(5.8, 6.3);
const shelf = x => { box(still, S.white, 1.5, 2.6, .5, x, 0, -8.7); for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) box(still, [S.red, S.blue, S.mid, S.navy][(i * 3 + r * 2) % 4], .15, rand(.5, .62), .34, x - .56 + i * .187, .22 + r * .8, -8.5); };
shelf(-3.6); shelf(3.6);                                                                                 // policies on file
box(still, S.navy, 1.4, 1.6, 1.2, 13.9, 0, .2); box(still, S.mid, 1.1, 1.3, .06, 13.9, .15, .82); { const m = mesh(still, new THREE.TorusGeometry(.24, .06, 6, 16), S.white, 13.9, .8, .9); }   // the safe
for (const [x, n] of [[7.7, 4], [8.05, 7], [11.1, 5]]) for (let i = 0; i < n; i++) mesh(still, cyl(.14, .14, .06, 10), S.red, x, .92 + i * .07, 2.95);
for (const x of [-1.5, 0, 1.5]) { box(still, S.navy, .3, 1.05, 1, x, 0, 6.6); } for (const x of [-.75, .75]) box(still, S.red, 1, .1, .1, x, .75, 6.6);   // the gates
for (const [x, z] of [[-13, 4.4], [-10.4, 4.4], [-7.8, 4.4], [8.6, -3.6], [12, -3.6]]) { box(still, S.red, .62, .1, .62, x, .42, z); box(still, S.red, .62, .7, .1, x, .5, z + .32); box(still, S.navy, .1, .42, .1, x, 0, z); }

/* ---------- Around it: insurers on the left, companies over the street ---------- */
const mark = (text, w, x, y, z, bg = '#ffffff', ink = '#12265e') => { const s = sheet(256, 96, (c, a, b) => { c.fillStyle = bg; c.fillRect(0, 0, a, b); c.fillStyle = ink; c.font = '800 54px "Alegreya Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, a / 2, b / 2 + 4); }); const m = mesh(world, new THREE.PlaneGeometry(w, w * .375), new THREE.MeshBasicMaterial({ map: s.t }), x, y, z); m.castShadow = false; return m; };
const windows = (x, z, w, d, h, y0 = .7) => { for (let y = y0; y < h - .5; y += .9) { for (let i = -1; i < 2; i++) box(still, glow, w * .2, .45, .05, x + i * w * .29, y, z + d / 2); for (let i = -1; i < 2; i++) box(still, glow, .05, .45, d * .2, x + w / 2, y, z + i * d * .29); } };
const INS = [['A', -8.6, 5.6, S.red], ['B', -5, 4.4, S.white], ['C', -1.4, 6.4, S.navy]];
for (const [n, z, h, mat] of INS) { box(still, mat, 2.4, h, 2.4, -18.9, 0, z); box(still, mat === S.white ? S.red : S.white, 2.6, .2, 2.6, -18.9, h, z); windows(-18.9, z, 2.4, 2.4, h - 1); mark('Insurer ' + n, 2, -18.9, h - .55, z + 1.23); }
const TOWN = [['Bakery', -17], ['Hotel', -10.4], ['Factory', -3.8], ['Clinic', 2.8], ['Garage', 9.4], ['Farm', 16]];
TOWN.forEach((q, i) => { const [n, x] = q, h = [1.5, 2.6, 1.7, 1.9, 1.5, 1.4][i], w = [2.8, 2.6, 3.6, 3, 3, 3][i], z = 14.2; box(still, i % 2 ? S.white : S.mid, w, h, 2, x, 0, z); windows(x, z, w, 2, h + .4, .35);
  if (i === 2) { for (const k of [-1.1, 0, 1.1]) { const m = mesh(still, cyl(.02, .62, .7, 4), S.red, x + k, h + .35, z); m.rotation.y = Math.PI / 4; m.scale.z = 1.8; } box(still, S.navy, .4, 1.6, .4, x + 1.4, h, z - .7); }
  else if (i === 5) { const m = mesh(still, cyl(.02, .75, 1, 4), S.red, x, h + .5, z); m.rotation.y = Math.PI / 4; const o = new THREE.Group(); still.add(o); o.position.set(x, 0, z); o.scale.set(2.9, 1, 2); m.position.set(0, h + .5, 0); o.add(m); }
  else { box(still, S.red, w + .2, .16, 2.2, x, h, z); box(still, S.red, w, .1, .6, x, h * .62, z - 1.2); } if (i === 3) { box(still, S.red, .9, .26, .1, x, h + .55, z); box(still, S.red, .26, .9, .1, x, h + .23, z); }
  q.pin = new THREE.Group(); mesh(q.pin, new THREE.ConeGeometry(.42, 1, 4), S.red, 0, 0, 0).rotation.x = Math.PI; mesh(q.pin, new THREE.SphereGeometry(.42, 12, 8), S.red, 0, .6, 0); q.pin.position.set(x, h + 1.8, z); q.pin.scale.setScalar(.001); scene.add(q.pin); q.h = h; q.on = 0; });
function motor(mat, long) { const g = new THREE.Group(), b = new THREE.Group(); box(b, mat, long ? 3 : 2.6, long ? 1.3 : .55, 1.2, 0, .3, 0); if (long) box(b, S.white, .9, .8, 1.16, 1.75, .3, 0); else box(b, S.navy, 1.4, .5, 1.05, -.1, .85, 0); for (const x of [-.85, .95]) for (const z of [-.6, .6]) { const m = mesh(b, cyl(.3, .3, .16, 12), S.navy, x, .3, z); m.rotation.x = Math.PI / 2; } bake(b, g); scene.add(g); return g; }
const truck = motor(S.red, true), car = motor(S.white); 
{ const g = motor(S.blue); g.position.set(18.6, 0, -6.6); g.rotation.y = 1.25; const b = new THREE.Group(); const hood = box(b, S.blue, .8, .08, 1.1, 1.05, .95, 0); hood.rotation.z = .7; box(b, S.wine, .5, .3, .9, 1.4, .3, .1).rotation.y = .5; b.position.copy(g.position); b.rotation.copy(g.rotation); still.add(b); }   // the reason for one of the claims
bake(still, world);

/* ---------- People ---------- */
const part = (g, y) => g.translate(0, y, 0), LIMIT = 40, dark = ['#2a1a12', '#1b1210', '#3a2418'];
const parts = [[part(cyl(.2, .27, .68), .34), 0], [new THREE.SphereGeometry(.21, 12, 10), 0], [new THREE.SphereGeometry(.235, 12, 8, 0, 6.3, 0, 1.7), 0], [part(new THREE.BoxGeometry(.17, .8, .2), -.4), 0], [part(new THREE.BoxGeometry(.17, .8, .2), -.4), 0], [part(new THREE.BoxGeometry(.12, .6, .14), -.27), 0], [part(new THREE.BoxGeometry(.12, .6, .14), -.27), 0], [new THREE.BoxGeometry(.5, .62, .1), 0]]
  .map(([g]) => { const m = new THREE.InstancedMesh(g, flat('#ffffff'), LIMIT); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; });
const crowd = [], P4 = new THREE.Matrix4(), E = new THREE.Euler(), o3 = V(0, 0, 0);
function person(at, { top = BLUE, legs = '#12265e', skin = ['#6b4128', '#8a5a3a', '#4d2e1c'][crowd.length % 3], hair = dark[crowd.length % 3], ...more }) {
  const f = { p: at.clone(), ry: 0, sit: 0, go: 0, type: 0, item: null, k: rand(0, 6), ...more }, i = crowd.push(f) - 1; f.i = i;
  [top, skin, hair, legs, legs, top, top, '#ffffff'].forEach((c, n) => parts[n].setColorAt(i, C.set(c))); return f;
}
function pose(f, t) {
  const s = f.go ? Math.sin(t * 9 * (f.fast ? 1.5 : 1) + f.k) : 0, y = f.sit ? -.28 : Math.abs(s) * .05, lean = f.fast && f.go ? .16 : 0;
  P4.makeRotationFromEuler(E.set(0, f.ry, 0)).setPosition(f.p.x, f.p.y + y, f.p.z);
  const put = (n, x, yy, z, a, k = 1) => parts[n].setMatrixAt(f.i, M4.compose(o3.set(x, yy, z), Q4.setFromEuler(E.set(a, 0, 0)), S3.setScalar(k)).premultiply(P4));
  const tap = f.type ? Math.sin(t * 13 + f.k) * .07 * f.type : 0, hold = f.item ? -1.1 : 0;
  put(0, 0, .8, 0, lean); put(1, 0, 1.69, .03 + lean, f.sit && f.type ? .15 : 0); put(2, 0, 1.73, lean, -.25);
  put(3, -.12, .82, 0, f.sit ? -1.5 : s * .6, f.sit ? .8 : 1); put(4, .12, .82, 0, f.sit ? -1.5 : -s * .6, f.sit ? .8 : 1);
  put(5, -.28, 1.43, 0, f.type ? -1.05 + tap : hold || -s * .6); put(6, .28, 1.43, 0, f.type ? -1.05 - tap : hold || s * .6);
  put(7, 0, 1.12, .46, .25, f.item ? 1 : .001); if (f.item !== f.was) { f.was = f.item; if (f.item) { parts[7].setColorAt(f.i, C.set(f.item)); parts[7].instanceColor.needsUpdate = true; } }
}
// Everyone at a desk
for (const p of list) p.staff = p.desks.map(([x, z], i) => person(V(x, 0, z - .9), { top: i % 2 ? '#ffffff' : BLUE, sit: 1, type: 1, room: p }));

/* An errand is a list of stops. [x, z, { wait, room, seat, take, sit, face }] */
const taken = new Map();
function errand(stops, look, at = 0) { const f = person(V(stops[at][0], 0, stops[at][1]), look); Object.assign(f, { stops, n: at, wait: rand(0, 3), v: look.v ?? rand(2, 2.5), side: rand(-.25, .25) }); return f; }
function runErrand(f, dt) {
  const s = f.stops[f.n], o = s[2] ?? {};
  if (f.wait > 0) { f.go = 0; if (!o.room || places[o.room].ok) f.wait -= dt; return; }
  const n = (f.n + 1) % f.stops.length, to = f.stops[n], q = to[2] ?? {};
  if (q.seat && taken.has(q.seat) && taken.get(q.seat) !== f) { f.go = 0; f.ry = turn(f.ry, Math.PI, dt * 6); return; }   // the chair is taken, so wait in line
  if (q.seat) taken.set(q.seat, f); if (f.sit) f.sit = 0;
  const side = q.seat || q.room ? 0 : f.side, dx = to[0] + side - f.p.x, dz = to[1] + side - f.p.z, d = Math.hypot(dx, dz), step = f.v * dt;
  if (d > step) { f.go = 1; f.p.x += dx / d * step; f.p.z += dz / d * step; f.ry = turn(f.ry, Math.atan2(dx, dz), dt * 9); return; }
  if (o.seat && o.seat !== q.seat) taken.delete(o.seat);
  f.p.x = to[0] + side; f.p.z = to[1] + side; f.n = n; f.wait = q.wait ?? 0; if (q.sit) f.sit = 1; if (q.face !== undefined) f.ry = q.face; if ('take' in q) f.item = q.take; if (q.does) q.does(f);
}
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
let found = 'Bakery';
// Clients: found by sales, come in, sit down, leave with a policy
const cover = [0, 1, 2, 3, 4, 5].map(i => { const [name, x] = TOWN[i], sx = [-13, -10.4, -7.8][i % 3], seat = 's' + i % 3, q = TOWN[i];
  return errand([[x, 12.4, { wait: 2.5, take: null, room: 'sales', does: () => { found = name; q.on = 3.4; } }], [x, 8.3], [-10, 8.3], [-10, 6.2], [sx, 5.6], [sx, 4.35, { wait: 6, room: 'sales', seat, sit: 1, face: Math.PI }], [sx, 5.5, { take: RED }], [-10, 6.1], [-10, 8.3], [x, 8.3]], { top: ['#ffffff', '#9dbbfa', '#f3b5ae'][i % 3], legs: i % 2 ? '#7f1220' : '#3a4a78' }, [0, 3, 9, 8, 0, 4][i]); });
// The same clients' colleagues, back with a claim, and away with the payment
[[-3.8, 8.6, 0], [9.4, 12, 1], [16, 8.6, 4], [-10.4, 12, 9]].forEach(([x, sx, at], i) => errand([[x, 12.4, { wait: 3, take: '#ffffff' }], [x, 8.3], [17, 8.3], [17, -2.5], [14, -2.5], [sx, -2.5], [sx, -3.65, { wait: 6, room: 'claims', seat: 'c' + sx, sit: 1, face: Math.PI }], [sx, -2.5, { take: BLUE }], [14, -2.5], [17, -2.5], [17, 8.3], [x, 8.3]], { top: ['#f3b5ae', '#ffffff', '#9dbbfa', '#ffffff'][i], legs: '#3a4a78' }, at));
// Insurers bring their offers to underwriting
INS.forEach(([n, z], i) => { const sx = [-13, -10.4, -7.8][i]; errand([[-17.2, z, { wait: 2 + i, take: RED }], [-16.4, -2.4], [-14, -2.4], [sx, -2.8], [sx, -4.1, { wait: 4.5, room: 'under', face: Math.PI }], [sx, -2.8, { take: null }], [-14, -2.4], [-16.4, -2.4]], { top: ['#b80f22', '#ffffff', '#12265e'][i], legs: ['#12265e', '#b80f22', '#5b76c4'][i] }, i * 2); });
// Colleagues carry each case from room to room
for (const at of [0, 5]) errand([[-6, 1.2, { wait: 2, room: 'sales', take: BLUE }], [-6, -2.4, { wait: 2.5, room: 'under' }], [-1, -2.4, { wait: 2.5, room: 'policies', take: RED }], [6, -2.4, { wait: 1, room: 'claims' }], [6, 1.2, { wait: 2.5, room: 'finance', take: null }], [6, 5], [0, 5, { wait: 1, room: 'access' }], [-6, 5]], { top: BLUE }, at);
// Me
const me = person(V(1.7, 0, 3), { top: RED, legs: '#12265e', fast: 1, item: null }); me.s = 0; me.path = [V(1.7, 0, 3)]; me.sum = [0];
const hat = new THREE.Group(); { const m = flat('#ffc72c', { emissive: '#ffc72c', emissiveIntensity: .25 }); mesh(hat, new THREE.SphereGeometry(.29, 14, 8, 0, 6.3, 0, 1.55), m, 0, 0, 0); mesh(hat, cyl(.38, .38, .05, 16), m, 0, 0, .05); scene.add(hat); }
function send(p) { me.path = [V(1.7, 0, 3), ...p.fix]; me.sum = [0]; for (let i = 1; i < me.path.length; i++) me.sum.push(me.sum[i - 1] + me.path[i].distanceTo(me.path[i - 1])); me.s = 0; me.job = p; }
function runMe(dt, t) {
  const end = me.sum.at(-1), goal = me.job ? end : 0, was = me.s; me.s += Math.sign(goal - me.s) * Math.min(Math.abs(goal - me.s), dt * (me.job ? 11 : 4)); me.go = me.s !== was ? 1 : 0;
  let k = 1; while (k < me.sum.length - 1 && me.sum[k] < me.s) k++; if (me.sum.length > 1) { const u = (me.s - me.sum[k - 1]) / (me.sum[k] - me.sum[k - 1]); me.p.lerpVectors(me.path[k - 1], me.path[k], u); if (me.go) { const d = me.path[k].clone().sub(me.path[k - 1]).multiplyScalar(me.job ? 1 : -1); me.ry = turn(me.ry, Math.atan2(d.x, d.z), dt * 14); } }
  me.type = me.go ? 0 : 1; if (!me.go) me.ry = turn(me.ry, me.job ? Math.PI : -2.3, dt * 6); hat.position.set(me.p.x, me.p.y + 1.79, me.p.z); hat.rotation.y = me.ry;
}
for (const m of parts) m.count = crowd.length;

/* ---------- The screens: each part of the ERP, being used (all made up) ---------- */
const INK = '#12265e', cycle = (t, n) => Math.floor(t) % n;
const say2 = (c, s, x, y, size = 21, color = INK, w = 500, al = 'left') => { c.font = `${w} ${size}px "Alegreya Sans", sans-serif`; c.fillStyle = color; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); };
const bar = (c, x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
const DRAW = {
  sales(c, t) { say2(c, 'Find a company', 20, 60, 19); bar(c, 20, 74, 344, 30, '#dbe6ff'); say2(c, found.slice(0, 1 + cycle(t * 5, 12)) + (cycle(t * 3, 2) ? '|' : ''), 30, 90, 21, INK, 800);
    TOWN.slice(0, 6).forEach(([n], i) => { const x = 20 + i % 2 * 176, y = 114 + (i >> 1) * 25, on = n === found; if (on) bar(c, x, y, 168, 23, RED); say2(c, n, x + 8, y + 12, 18, on ? '#fff' : INK, on ? 800 : 500); if (on) say2(c, 'Calling', x + 160, y + 12, 16, '#fff', 500, 'right'); }); },
  under(c, t) { const k = Math.min(1, (t % 9) / 4), v = [.82, .6, .74], done = t % 9 > 5; say2(c, 'Three offers, side by side', 20, 60, 19); ['Insurer A', 'Insurer B', 'Insurer C'].forEach((n, i) => { const y = 78 + i * 37, best = done && i === 1; say2(c, n, 20, y + 14, 19, INK, best ? 800 : 500); bar(c, 108, y, 190 * v[i] * Math.min(1, k * (1.6 - i * .25)), 27, best ? RED : '#9dbbfa'); if (best) say2(c, 'Best fit', 364, y + 14, 19, RED, 800, 'right'); }); },
  policies(c, t) { const n = cycle(t * 1.2, 7); say2(c, 'Covered by this policy', 20, 60, 19); ['Staff', 'Families', 'Building', 'Vehicles'].forEach((q, i) => { const y = 74 + i * 28; bar(c, 20, y, 22, 22, i < n ? BLUE : '#dbe6ff'); if (i < n) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(25, y + 11); c.lineTo(30, y + 16); c.lineTo(38, y + 6); c.stroke(); } say2(c, q, 54, y + 12, 20); }); if (n > 4) { bar(c, 218, 96, 146, 54, RED); say2(c, 'Active', 291, 124, 30, '#fff', 800, 'center'); } },
  claims(c, t) { const u = t % 7, n = 12 + Math.floor(t / 7) % 40, ok = Math.floor(t / 7) % 3 !== 2; say2(c, 'Claim ' + n, 20, 60, 19); say2(c, 'Within the limit', 20, 92); say2(c, 'Papers complete', 20, 124); if (u > 1.5) say2(c, 'Yes', 210, 92, 21, BLUE, 800); if (u > 3) say2(c, ok ? 'Yes' : 'No', 210, 124, 21, ok ? BLUE : RED, 800); if (u > 4.4) { bar(c, 20, 144, 344, 36, ok ? BLUE : RED); say2(c, ok ? 'Approved' : 'Sent back for papers', 192, 163, 22, '#fff', 800, 'center'); } },
  finance(c, t) { const u = t % 8, two = u > 5; say2(c, 'Payments this week', 20, 60, 19); [.4, .62, .5, .8, .95].forEach((v, i) => { const h = 100 * v * Math.min(1, u * .8); bar(c, 20 + i * 28, 180 - h, 21, h, i === 4 ? RED : BLUE); }); say2(c, 'Prepared', 178, 100, 19); say2(c, 'Yes', 366, 100, 19, BLUE, 800, 'right'); say2(c, 'Second check', 178, 134, 19); say2(c, two ? 'Yes' : 'Waiting', 366, 134, 19, two ? BLUE : RED, 800, 'right'); },
  access(c, t) { const r = cycle(t / 3, 3), row = [['Sales rep', 1, 0, 0], ['Claims officer', 0, 1, 0], ['Manager', 1, 1, 1]][r]; say2(c, row[0] + ' can see', 20, 62, 21, INK, 800); ['Clients', 'Claims', 'Payments'].forEach((n, i) => { const y = 82 + i * 34; bar(c, 20, y, 344, 29, row[i + 1] ? BLUE : '#dbe6ff'); say2(c, n, 32, y + 15, 21, row[i + 1] ? '#fff' : '#5a6b9c', 800); say2(c, row[i + 1] ? 'Open' : 'Closed', 352, y + 15, 19, row[i + 1] ? '#fff' : '#5a6b9c', 500, 'right'); }); },
};
function paint(p) {
  const { x: c, t } = p.sc; if (p.ok) { bar(c, 0, 0, 384, 192, '#fff'); bar(c, 0, 0, 384, 40, BLUE); say2(c, p.name, 20, 21, 25, '#fff', 800); DRAW[p.id](c, p.t); }
  else { bar(c, 0, 0, 384, 192, '#ffc72c'); say2(c, p.hits ? 'Fixing it' : 'Not responding', 192, 78, 38, INK, 800, 'center'); bar(c, 72, 116, 240, 22, '#fff'); bar(c, 72, 116, 80 * p.hits, 22, INK); }
  t.needsUpdate = true;
}
let nextPaint = 0, paintAt = 0;

/* ---------- Sparks when something is fixed ---------- */
const spark = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial({ color: '#ffc72c' }), 60), sparks = Array.from({ length: 60 }, () => ({ p: V(0, -99, 0), v: V(0, 0, 0), life: 0 })); spark.frustumCulled = false; scene.add(spark); let nextSpark = 0;
function burst(p, n) { for (let i = 0; i < n; i++) { const q = sparks[nextSpark++ % 60]; q.life = rand(.5, 1); q.p.set(p.x + rand(-2, 2), rand(1, 2), p.z + rand(-1.5, 1.5)); q.v.set(rand(-4, 4), rand(4, 9), rand(-3, 4)); } }
let audio;
function knock(f) { // a short tap, only ever in reply to a visitor
  try { audio ??= new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + .08); g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g).connect(audio.destination); o.start(); o.stop(t + .16); } catch {}
}

/* ---------- A room gets stuck, visitors send me in ---------- */
let fixed = 0, wait = 11, open = null, step = -1;
const stops = { sales: ['Sales is stuck', 'Nobody can look up a company.'], under: ['Underwriting is stuck', 'Nobody can compare the offers.'], policies: ['Policies is stuck', 'Nobody can see who’s covered.'], claims: ['Claims is stuck', 'Clients are waiting for an answer.'], finance: ['Finance is stuck', 'Payments have stopped.'], access: ['Access is stuck', 'Nobody can sign in.'] };
function say() {
  const bad = list.find(p => !p.ok); body.classList.toggle('trouble', !!bad); $('#state').textContent = bad ? stops[bad.id][0] : 'Everyone can work';
  $('#hint').textContent = bad ? (bad.hits ? `${bad.hits === 1 ? 'Twice' : 'Once'} more and it’s fixed.` : `${stops[bad.id][1]} Click it three times and I’ll fix it.`)
    : fixed ? `We’ve fixed ${fixed === 1 ? 'one room' : fixed + ' rooms'} together. Thank you.` : 'Drag to look around. Open any room.';
}
function fail(id) { const p = places[id]; p.ok = false; p.hits = 0; p.shake = 1; p.beacon.visible = true; p.sign.classList.add('broken'); paint(p); say(); }
function hit(p) {
  if (me.job !== p) send(p); p.hits++; p.shake = 1; burst(p, 8); knock(300 + p.hits * 130);
  if (p.hits >= 3) { p.ok = true; p.beacon.visible = false; p.sign.classList.remove('broken'); burst(p, 20); fixed++; wait = rand(18, 28); setTimeout(() => { if (me.job === p) me.job = null; }, 1800); }
  paint(p); say();
}

/* ---------- Looking around and opening a room ---------- */
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: .06, enablePan: false, minPolarAngle: .35, maxPolarAngle: 1.3, minAzimuthAngle: -1.1, maxAzimuthAngle: 1.2, rotateSpeed: .6 });
const HOME = V(0, .8, 2), TILT = .92, SIDE = .36; let glide = null, shift = 0, back = null;
const EDGES = [[-21.5, 0, 16.6], [21.5, 0, 16.6], [-21.5, -3, 16.6], [21.5, -3, 16.6], [-20.2, 6, -9.8], [21.5, 0, -11.5], [-15, 5, -9.3], [15, 5, -9.3]].map(p => V(...p));
let reachKey = '', reachNow = 90;
function reachOf() {
  const key = camera.aspect.toFixed(3) + small.matches; if (key === reachKey) return reachNow; reachKey = key;
  const c = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 1, 900), q = V(0, 0, 0), [mx, my] = small.matches ? [1.06, .7] : [.8, .86];
  for (let d = 40; d < 400; d += 2) { c.position.copy(HOME).add(V(0, 0, 0).setFromSphericalCoords(d, TILT, SIDE)); c.lookAt(HOME); c.updateMatrixWorld(); if (EDGES.every(e => { q.copy(e).project(c); return Math.abs(q.x) < mx && Math.abs(q.y) < my; })) { reachNow = d; break; } }
  return reachNow;
}
const view = (t, d, a, b) => ({ target: t.clone(), pos: t.clone().add(V(0, 0, 0).setFromSphericalCoords(d, a, b)) }), homeView = () => view(HOME, reachOf(), TILT, SIDE);
function fly(v, time = 1.5) { glide = { a: camera.position.clone(), b: v.pos, c: controls.target.clone(), d: v.target, u: calm ? 1 : 0, time }; }
let focusBack = null;
function show(id) {
  if (step >= 0) { endLap(true); back = homeView(); } else if (!open) back = glide ? { target: glide.d.clone(), pos: glide.b.clone() } : { target: controls.target.clone(), pos: camera.position.clone() };
  if (!$('#panel').contains(document.activeElement)) focusBack = document.activeElement; open = id; const p = places[id], beat = () => { if (p) { p.rush = 1.6; burst(p, 4); } };
  $('#text').innerHTML = $('#p-' + id).innerHTML; glimpse($('#text'), beat, n => { if (n >= 0) beat(); }); body.classList.add('reading'); $('#panel').scrollTop = 0;
  if (p) fly(view(V(p.x, 1.1, p.z), small.matches ? 38 : 27, .9, .22)); else if (id === 'about') fly(view(V(1, 1.4, 2), small.matches ? 32 : 22, .98, .2)); else fly(homeView());
  $('#panel').focus({ preventScroll: true });
}
function hide() { if (!open) return; open = null; body.classList.remove('reading'); fly(back, 1.2); wait = Math.max(wait, 5); focusBack?.focus?.({ preventScroll: true }); }
function act(id) { const p = places[id]; if (p && !p.ok) hit(p); else show(id); }
for (const p of list) {
  p.sign = Object.assign(document.createElement('button'), { className: 'sign', textContent: p.name }); $('#signs').append(p.sign);
  const b = Object.assign(document.createElement('button'), { textContent: p.name }); $('#places').append(b); p.sign.onclick = b.onclick = () => act(p.id);
}
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => show(b.dataset.open));
$('#panel .close').onclick = hide;
$('#text').addEventListener('click', e => { const a = e.target.closest('[data-story]'); if (!a) return; e.preventDefault(); show(a.dataset.story); $('#text .story')?.scrollIntoView(); });
addEventListener('keydown', e => { if (e.key === 'Escape') step >= 0 ? endLap() : hide(); });
let night = false, dusk = 0;
$('#night').onclick = e => { night = !night; body.classList.toggle('night', night); e.target.textContent = night ? 'Day' : 'Night'; e.target.setAttribute('aria-pressed', night); };
$('[data-plain]').onclick = () => { hide(); endLap(true); body.classList.add('plain'); scrollTo(0, 0); };
$('#enter').onclick = () => { body.classList.remove('plain'); size(); }; $('#enter').hidden = false;

/* ---------- Follow one client through the whole company ---------- */
const lap = [[[-9.5, .8, 5.5], 30, .9, .3], [[-12.5, 1.4, -4.5], 30, .92, .3], [[0, 1.2, -5], 25, .92, .2], [[11, 1, -4.5], 29, .9, .35], [[10, 1, 2.6], 24, .92, .25], [[1.6, 1.2, 2.8], 23, .95, .2], [[0, 1.5, 0], 52, .9, .3]];
const words = [...document.querySelectorAll('#p-story li')];
function walk(n) {
  if (n >= lap.length) return endLap(); if (open) hide(); step = n; body.classList.add('touring'); $('#tour-text').innerHTML = words[n].innerHTML; $('#tour-at').textContent = `${n + 1} of ${lap.length}`; $('#tour-next').textContent = n === lap.length - 1 ? 'Finish' : 'Next';
  const [t, d, a, b] = lap[n]; fly(view(V(...t), d * (small.matches ? 1.5 : 1), a, b), 1.8);
}
function endLap(quiet) { if (step < 0) return; step = -1; body.classList.remove('touring'); wait = Math.max(wait, 6); if (!quiet) { fly(homeView(), 1.8); $('#follow').focus({ preventScroll: true }); } }
$('#follow').onclick = () => { walk(0); $('#tour-next').focus({ preventScroll: true }); }; $('#tour-next').onclick = () => walk(step + 1); $('#tour-end').onclick = () => endLap();

const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), ground = new THREE.Plane(V(0, 1, 0), -.6), spot = V(0, 0, 0); let down = null;
function under(e) {
  const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera);
  const face = ray.intersectObjects(list.map(p => p.face))[0]; if (face) return list.find(p => p.face === face.object).id;
  if (ray.ray.intersectPlane(ground, spot)) { const p = list.find(p => Math.abs(spot.x - p.x) < 5 && Math.abs(spot.z - p.z) < 4); if (p) return p.id; }
}
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; if (!open && step < 0) glide = null; });
canvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const id = under(e); if (id) act(id); else if (open) hide(); });
let seen = 0, over = null;
canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || performance.now() - seen < 60) return; seen = performance.now(); over = under(e); canvas.classList.toggle('over', !!over); });
canvas.addEventListener('pointerleave', () => over = null);

/* ---------- Run it ---------- */
let ratio = Math.min(devicePixelRatio || 1, 1.75);
let lift = .04; // on phones: how far up the scene sits, to centre it between the header and the headline
function size() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); controls.minDistance = 12; controls.maxDistance = reachOf() * 1.25;
  if (small.matches) { const mid = ($('.top').getBoundingClientRect().bottom + $('.bottom').getBoundingClientRect().top) / 2; lift = Math.max(.04, .5 - mid / h); }
  if (!open && step < 0) { const v = homeView(); camera.position.copy(v.pos); controls.target.copy(v.target); glide = null; }
}
addEventListener('resize', size); document.fonts.ready.then(size);
const ease = u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2, v3 = V(0, 0, 0);
const dayTone = new THREE.Color('#fff8ee'), nightTone = new THREE.Color('#8fb0ff'), plain0 = new THREE.Color('#f6f8ff'), warm = new THREE.Color('#ffdcd6'), stuck = new THREE.Color('#ffe08a'), dim = new THREE.Color('#8d99bb'), blue = new THREE.Color(BLUE);
let last = 0, clock = calm ? 9 : 0, slow = 0, frames = 0, walked = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (body.classList.contains('plain')) { last = now; return; }
  const real = last ? (now - last) / 1000 : .016, dt = Math.min(real, .25), go = dt * pace; last = now; clock += dt; walked += go;
  frames++; if (frames > 20 && frames < 400) { slow = slow * .95 + real * .05; if (slow > .045 && ratio > 1) { ratio = 1; slow = 0; renderer.setPixelRatio(1); renderer.setSize(stage.clientWidth, stage.clientHeight); } }   // ease off on slower machines
  if (!open && step < 0 && !document.hidden && clock > 5 && list.every(p => p.ok) && (wait -= dt) < 0) fail(fixed ? list.filter(p => p.id !== frame.was)[Math.floor(rand(0, list.length - 1))].id : 'under');
  frame.was = list.find(p => !p.ok)?.id ?? frame.was;

  dusk += ((night ? 1 : 0) - dusk) * Math.min(1, dt * 2.5); sky.intensity = 2.1 - dusk * 1.6; sun.intensity = 2.4 - dusk * 1.95; sun.color.copy(dayTone).lerp(nightTone, dusk); glow.emissiveIntensity = dusk * 1.1;
  let b = 0;
  list.forEach((p, i) => {
    p.rush = Math.max(0, p.rush - dt); if (p.ok) p.t += go * (p.rush ? 2.5 : 1); p.shake = Math.max(0, p.shake - dt * 2.2); p.lift += ((open === p.id || over === p.id ? 1 : 0) - p.lift) * Math.min(1, dt * 6);
    p.floor.color.copy(plain0).lerp(warm, p.lift * .8); if (!p.ok) p.floor.color.lerp(stuck, .75 + Math.sin(now * .006) * .2);
    p.mon.emissiveIntensity = p.ok ? .5 + dusk * .6 : 0; p.line.color.copy(p.ok ? blue : dim);
    if (p.beacon.visible) { p.beacon.position.y = 3 + Math.sin(now * .005) * .25; p.beacon.rotation.y = now * .002; }
    for (const f of p.staff) f.type = p.ok ? (p.rush ? 1.6 : 1) : 0;
    const all = p.len.at(-1); for (let j = 0; j < 6; j++, b++) { const d = (p.t * 2.4 + j * all / 6) % all; let k = 1; while (k < p.len.length - 1 && p.len[k] < d) k++; v3.lerpVectors(p.wire[k - 1], p.wire[k], (d - p.len[k - 1]) / (p.len[k] - p.len[k - 1])); beads.setMatrixAt(b, M4.compose(v3, Q4.identity(), S3.set(.26, .09, .26).multiplyScalar(p.ok ? 1 : .001))); }
  });
  beads.instanceMatrix.needsUpdate = true;
  if ((paintAt += dt) > .09) { paintAt = 0; paint(shown[nextPaint++ % shown.length]); if (dusk < .99) for (let i = 0; i < 48; i++) lamps.setColorAt(i, C.set(Math.sin(i * 7.3 + Math.floor(clock * 3 + i * .37)) > -.35 ? '#ffffff' : '#5c84f0')); lamps.instanceColor.needsUpdate = true; }
  runMe(dt, now); for (const f of crowd) { if (f.stops) runErrand(f, go); pose(f, walked); } for (const m of parts) m.instanceMatrix.needsUpdate = true;
  for (const q of TOWN) { q.on = Math.max(0, q.on - dt); q.pin.scale.setScalar(Math.max(.001, Math.min(1, q.on * 3, (3.4 - q.on) * 5))); q.pin.position.y = q.h + 1.5 + Math.abs(Math.sin(now * .005)) * .4; q.pin.visible = true; }
  { const u = walked * 3.4 % 60; truck.position.set(-24 + u, 0, 11.3); truck.scale.setScalar(Math.max(.001, Math.min(1, (u - 3.5) * 1.2, (45 - u) * 1.2))); const w = (walked * 4.3 + 20) % 66; car.position.set(24 - w, 0, 9.9); car.rotation.y = Math.PI; car.scale.setScalar(Math.max(.001, Math.min(1, (w - 3.5) * 1.2, (45 - w) * 1.2))); }
  sparks.forEach((q, i) => { if (q.life > 0) { q.life -= dt; q.v.y -= 20 * dt; q.p.addScaledVector(q.v, dt); } spark.setMatrixAt(i, M4.compose(q.p, Q4.identity(), S3.setScalar(q.life > 0 ? .16 : .001))); }); spark.instanceMatrix.needsUpdate = true;

  if (glide) { glide.u = Math.min(1, glide.u + dt / glide.time); const e = ease(glide.u); camera.position.lerpVectors(glide.a, glide.b, e); controls.target.lerpVectors(glide.c, glide.d, e); if (glide.u >= 1) glide = null; }
  controls.update(); shift += ((open ? 1 : 0) - shift) * Math.min(1, dt * 5);
  const cw = stage.clientWidth, ch = stage.clientHeight;
  if (small.matches) camera.setViewOffset(cw, ch, 0, shift * ch * .27 + (1 - shift) * ch * (step >= 0 ? .13 : lift), cw, ch); else camera.setViewOffset(cw, ch, shift * Math.min(464, cw) / 2 - (1 - shift) * (step >= 0 ? .1 : .035) * cw, (1 - shift) * (step >= 0 ? 0 : .035) * ch, cw, ch);
  renderer.shadowMap.needsUpdate = frames % 3 === 0; renderer.render(scene, camera);
  for (const p of list) {
    v3.copy(p.tag).project(camera); const s = calm ? 0 : Math.sin(now * .06) * p.shake * 4;
    p.sign.style.transform = `translate(${((v3.x + 1) / 2 * cw + s).toFixed(1)}px, ${((1 - v3.y) / 2 * ch).toFixed(1)}px) translate(-50%, -100%)`; p.sign.classList.toggle('off', !!open || step >= 0 || clock < 2);
  }
}
body.classList.remove('plain'); size(); say(); for (const p of list) paint(p);
if (!calm) { const v = homeView(); camera.position.sub(HOME).multiplyScalar(1.3).applyAxisAngle(V(0, 1, 0), -.5).add(HOME); controls.maxDistance = 1e4; fly(v, 2.6); }
glimpse($('#plain'));
// Get everything ready once, before the first frame, so nothing stalls
const ready = async () => { for (const p of list) p.beacon.visible = true; try { await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 4000))]); } catch {} for (const p of list) p.beacon.visible = false; };
ready().then(() => requestAnimationFrame(frame));
