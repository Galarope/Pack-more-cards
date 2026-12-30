// Three.js world: backdrop, wrapper, cards and particles. No game rules in here.
import * as THREE from 'three';
import * as SH from './shaders.js';
import { cardLayers, cardBack, packLabel } from './art.js';
import { ART, fullArt } from './art.js';
import { RARITIES, SET_BY_ID } from './data.js';

export const clock = { t: 0 };
const { exp, sin, cos, PI, max, min, random } = Math;
const rnd = (a, b) => a + (b - a) * random();
export const col = h => { const c = new THREE.Color(); c.setRGB(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), THREE.LinearSRGBColorSpace); return c; };
const cv = h => { const c = col(h); return new THREE.Vector3(c.r, c.g, c.b); };

// ---- renderer --------------------------------------------------------------
THREE.ColorManagement.enabled = false;
export const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor(0, 0); renderer.setPixelRatio(min(devicePixelRatio, 2));
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
export const view = { w: 0, h: 0, vw: 0, vh: 0, z: 11, narrow: false };
const cam = { shake: 0, x: 0, y: 0, punch: 0 };
export function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h); const asp = w / h; camera.aspect = asp;
  view.z = max(11, 4.15 / (2 * Math.tan(16 * PI / 180) * asp)); camera.updateProjectionMatrix();
  view.w = w; view.h = h; view.vh = 2 * view.z * Math.tan(16 * PI / 180); view.vw = view.vh * asp; view.narrow = asp < 0.95;
  bgMat.uniforms.uAsp.value = asp; bgMat.uniforms.uSide.value = view.narrow ? 0 : 1; sparkMat.uniforms.uPx.value = h * renderer.getPixelRatio() * 0.9;
}
export const shake = a => { cam.shake = max(cam.shake, a); };
export const punch = a => { cam.punch = a; };

const mat = (sh, uniforms, extra = {}) => new THREE.ShaderMaterial({ ...sh, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])), ...extra });
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };

// ---- backdrop --------------------------------------------------------------
const blank = new THREE.DataTexture(new Uint8Array([20, 20, 24, 255]), 1, 1); blank.needsUpdate = true;
const bgMat = mat(SH.backdrop, { tA: blank, tB: blank, uDeep: cv('#141418'), uDeep2: cv('#141418'), uPar: new THREE.Vector2(), uRay: cv('#4f9be0'), uMix: 0, uDark: 0, uBurst: 0, uTime: 0, uAsp: 1, uSide: 1 }, { depthTest: false, depthWrite: false });
const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);
export const mood = { dark: 0, burst: 0, ray: cv('#4f9be0'), wipe: 0, mote: null }; const paints = new Map();
/** Fades the backdrop to a set's painting. */
export function setPlace(s, instant) {
  const u = bgMat.uniforms; if (!paints.has(s.id)) { const t = tex(ART[s.id].land[0]); renderer.initTexture(t); paints.set(s.id, t); } const t = paints.get(s.id); mood.mote = s.mote;
  if (u.uMix.value > 0) { u.tA.value = u.tB.value; u.uDeep.value.copy(u.uDeep2.value); }
  if (instant) { u.tA.value = t; u.uDeep.value.copy(cv(s.deep)); u.uMix.value = 0; mood.wipe = 0; } else { u.tB.value = t; u.uDeep2.value.copy(cv(s.deep)); u.uMix.value = 0.0001; mood.wipe = 1; }
}
export const setRay = h => mood.ray.copy(cv(h));

// ---- glows, rings ----------------------------------------------------------
const quad = new THREE.PlaneGeometry(1, 1);
const addMat = (kind, c = '#ffffff') => mat(SH.glow, { uCol: cv(c), uAmt: 0, uTime: 0, uKind: kind }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const glow = new THREE.Mesh(quad, addMat(0)), rays = new THREE.Mesh(quad, addMat(1)); glow.scale.setScalar(9); rays.scale.setScalar(15); glow.position.z = rays.position.z = -1.2; scene.add(glow, rays);
export const aura = { amt: 0, rays: 0, x: 0, y: 0 };
export const setAura = h => { glow.material.uniforms.uCol.value.copy(cv(h)); rays.material.uniforms.uCol.value.copy(cv(h)); };
const rings = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(quad, addMat(2)); m.visible = false; m.position.z = 1; scene.add(m); return { m, t: 1, d: 1, s: 1 }; });
export function ring(c, size = 9, d = 0.7, x = 0, y = 0) { const r = rings.find(q => q.t >= 1) || rings[0]; r.t = 0; r.d = d; r.s = size; r.m.position.set(x, y, 1.2); r.m.material.uniforms.uCol.value.copy(cv(c)); r.m.visible = true; }

// ---- confetti and sparks ---------------------------------------------------
const NC = 700, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.17), new THREE.ShaderMaterial({ ...SH.confetti, side: THREE.DoubleSide }), NC);
conf.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NC * 3), 3); conf.frustumCulled = false; scene.add(conf);
const cp = Array.from({ length: NC }, () => ({ life: 0 })); let ci = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
export function confetti(n, colors, o = {}) {
  for (let i = 0; i < n; i++) {
    const p = cp[ci], a = rnd(0, PI * 2), s = rnd(0.25, 1) * (o.speed ?? 9), c = col(colors[i % colors.length]);
    Object.assign(p, { life: rnd(1.2, 2.8) * (o.life ?? 1), x: o.x ?? 0, y: o.y ?? 0, z: o.z ?? 0.5, vx: cos(a) * s * (o.spreadX ?? 1) + (o.vx ?? 0), vy: sin(a) * s + (o.up ?? 3), vz: rnd(-1, 3.5) * (o.depth ?? 1), rx: rnd(0, 6), ry: rnd(0, 6), rz: rnd(0, 6), sx: rnd(-9, 9), sy: rnd(-9, 9), k: rnd(0.5, 1.35) * (o.size ?? 1) });
    conf.instanceColor.setXYZ(ci, c.r, c.g, c.b); ci = (ci + 1) % NC;
  }
  conf.instanceColor.needsUpdate = true;
}
const NS = 400, sg = new THREE.BufferGeometry(), sPos = new Float32Array(NS * 3), sC = new Float32Array(NS * 3), sS = new Float32Array(NS);
sg.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sg.setAttribute('aC', new THREE.BufferAttribute(sC, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(sS, 1));
const sparkMat = mat(SH.spark, { uPx: 800 }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const pts = new THREE.Points(sg, sparkMat); pts.frustumCulled = false; scene.add(pts); const sp = Array.from({ length: NS }, () => ({ life: 0 })); let si = 0;
export function sparks(n, h, o = {}) {
  const c = col(h);
  for (let i = 0; i < n; i++) { const p = sp[si], a = rnd(0, PI * 2), s = rnd(0.1, 1) * (o.speed ?? 5), r = o.r ?? 0; const L = rnd(0.4, 1.3) * (o.life ?? 1); Object.assign(p, { life: L, L, x: (o.x ?? 0) + cos(a) * r, y: (o.y ?? 0) + sin(a) * r, z: o.z ?? 0.6, vx: cos(a) * s * (o.pull ? -1 : 1), vy: sin(a) * s * (o.pull ? -1 : 1) + (o.up ?? 0), size: rnd(0.1, 0.42) * (o.size ?? 1), c, mote: 0 }); si = (si + 1) % NS; }
}

let moteAt = 0;
function motes(dt) { const m = mood.mote; if (!m || (moteAt -= dt) > 0) return; moteAt = 0.16; const L = rnd(5, 9), p = sp[si]; if (p.life > 0 && !p.mote) return; Object.assign(p, { life: L, L, x: rnd(-0.6, 0.6) * view.vw, y: rnd(-0.55, 0.55) * view.vh, z: rnd(-2.4, 1.6), vx: rnd(-0.12, 0.12), vy: m.vy * rnd(0.6, 1.4), size: rnd(0.06, 0.17) * m.size * 1.6, c: col(m.color), mote: rnd(0.5, 6) }); si = (si + 1) % NS; }

// ---- cards -----------------------------------------------------------------
export const CW = 2.5, CH = 3.5;
const shapeOf = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
const TH = 0.024, faceG = new THREE.PlaneGeometry(CW, CH), edgeG = new THREE.ExtrudeGeometry(shapeOf(CW * 0.997, CH * 0.998, 0.137), { depth: TH, bevelEnabled: false, curveSegments: 6 }); edgeG.translate(0, 0, -TH / 2);
const hidden = new THREE.MeshBasicMaterial({ visible: false });
const backs = new Map(), texCache = new Map();
function layersFor(card) {
  let e = texCache.get(card.id);
  if (e) { texCache.delete(card.id); texCache.set(card.id, e); return e; }
  const L = cardLayers(card, view.narrow ? 420 : 560); e = { bg: tex(L.bg), sub: tex(L.sub), print: tex(L.print) }; texCache.set(card.id, e);
  if (texCache.size > 48) { const [k, o] = texCache.entries().next().value; texCache.delete(k); for (const t of Object.values(o)) t.dispose(); } // re-uploads by itself if still shown
  return e;
}
const backOf = id => { if (!backs.has(id)) backs.set(id, tex(cardBack(SET_BY_ID[id], 560))); return backs.get(id); };
export const live = new Set();
export class Card3D {
  constructor(card, finish) {
    this.card = card; this.finish = finish; const L = layersFor(card), rar = RARITIES[card.rarity];
    this.front = mat(SH.cardFront, { tBg: L.bg, tSub: L.sub, tPrint: L.print, uFinish: finish, uRar: card.rarity, uTime: 0, uSeed: card.n * 1.7, uLit: 1, uFull: fullArt(card) ? 1 : 0, uCol: cv(rar.color) }, { alphaToCoverage: true });
    this.back = mat(SH.cardBackS, { tMap: backOf(card.set), uTime: 0, uGlow: 0, uCrack: 0, uLit: 1, uHint: cv('#ffffff') }, { alphaToCoverage: true });
    this.edge = mat(SH.edge, { uCol: cv(finish === 3 ? '#d9a137' : '#e9e6e0'), uLit: 1 });
    this.o = new THREE.Group(); const f = new THREE.Mesh(faceG, this.front), b = new THREE.Mesh(faceG, this.back); f.position.z = TH / 2 + 0.001; b.position.z = -TH / 2 - 0.001; b.rotation.y = PI;
    f.userData.card = b.userData.card = this; this.meshes = [f, b]; this.o.add(f, b, new THREE.Mesh(edgeG, [hidden, this.edge]));
    this.to = { x: 0, y: 0, z: 0, rx: 0, ry: PI, rz: 0, s: 1, lit: 1, glow: 0, crack: 0 }; this.v = {}; this.st = { ...this.to }; this.k = 90; this.damp = 14; this.tilt = 0; this.wob = 0; this.seed = random() * 9; this.jit = 0;
    scene.add(this.o); live.add(this); this.apply();
  }
  set(p) { Object.assign(this.to, p); Object.assign(this.st, p); for (const k in p) this.v[k] = 0; this.apply(); return this; }
  go(p, k = 90, damp = 14) { Object.assign(this.to, p); this.k = k; this.damp = damp; return this; }
  hint(h) { this.back.uniforms.uHint.value.copy(cv(h)); }
  update(dt, ptr) {
    const s = this.st, h = min(dt, 1 / 40);
    for (const k in this.to) { const v = this.v[k] || 0, a = (this.to[k] - s[k]) * this.k - v * this.damp; this.v[k] = v + a * h; s[k] += this.v[k] * h; }
    this.jit *= exp(-dt * 6); this.apply(ptr);
  }
  apply(ptr) {
    const s = this.st, o = this.o, t = clock.t + this.seed, j = this.jit;
    o.position.set(s.x + (j ? rnd(-j, j) * 0.09 : 0), s.y + sin(t * 1.3) * 0.045 * this.wob + (j ? rnd(-j, j) * 0.09 : 0), s.z); o.scale.setScalar(max(0.001, s.s));
    let tx = 0, ty = 0; if (this.tilt && ptr) { tx = -(ptr.y * view.vh / 2 - s.y) * 0.13 * this.tilt; ty = (ptr.x * view.vw / 2 - s.x) * 0.13 * this.tilt; tx = max(-0.5, min(0.5, tx)); ty = max(-0.55, min(0.55, ty)); }
    o.rotation.set(s.rx + tx + sin(t * 0.9) * 0.07 * this.wob, s.ry + ty + cos(t * 0.75) * 0.13 * this.wob, s.rz + (j ? rnd(-j, j) * 0.03 : 0));
    const time = clock.t; for (const m of [this.front, this.back]) { m.uniforms.uTime.value = time; m.uniforms.uLit.value = s.lit; } this.edge.uniforms.uLit.value = s.lit; this.back.uniforms.uGlow.value = max(0, s.glow); this.back.uniforms.uCrack.value = max(0, s.crack);
  }
  dispose() { scene.remove(this.o); live.delete(this); this.front.dispose(); this.back.dispose(); this.edge.dispose(); }
}

// ---- wrapper ---------------------------------------------------------------
const PW = 3.0, PH = 4.5;
function packGeo(front) {
  const g = new THREE.PlaneGeometry(PW, PH, 60, 90), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = u.getX(i), y = u.getY(i), yy = min(1, max(0, (y - 0.07) / 0.86)); const z = 0.30 * Math.pow(max(0, sin(PI * x)), 0.62) * Math.pow(max(0, sin(PI * yy)), 0.55) + 0.006; p.setZ(i, front ? z : -z); p.setX(i, p.getX(i) * (1 - 0.035 * sin(PI * yy))); }
  return g;
}
const gF = packGeo(true), gB = packGeo(false), labels = new Map();
export class Pack3D {
  constructor(set, tier, lucky, count) {
    this.set = set; this.tier = tier; this.lucky = lucky; const key = set.id + tier + '-' + count; let L = labels.get(key);
    if (!L) { L = tex(packLabel(set, tier, count)); labels.set(key, L); if (labels.size > 16) { const k = labels.keys().next().value; labels.get(k).dispose(); labels.delete(k); } }
    this.u = { tMap: L, uTier: tier, uTear: 0, uDir: 1, uTime: 0, uLucky: lucky ? 1 : 0, uSeed: random() * 40, uLeak: 0, uLit: 1, uHot: 0, uHint: cv('#ffffff'), uBulge: 1 };
    this.o = new THREE.Group(); this.mats = []; const mk = (g, part, side) => { const m = mat(SH.pack, { ...this.u, uPart: part, uSide: side }, { side: side > 0 ? THREE.FrontSide : THREE.BackSide }); this.mats.push(m); const q = new THREE.Mesh(g, m); q.userData.pack = this; return q; };
    this.body = new THREE.Group(); this.body.add(mk(gF, 0, 1), mk(gB, 0, -1)); this.strip = new THREE.Group(); this.strip.add(mk(gF, 1, 1), mk(gB, 1, -1)); this.o.add(this.body, this.strip); scene.add(this.o);
    this.to = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 }; this.st = { ...this.to }; this.v = {}; this.k = 110; this.damp = 13; this.tear = 0; this.dir = 1; this.leak = 0; this.hot = 0; this.jit = 0; this.squish = 0; this.fly = null; this.dead = false; this.hover = 0;
  }
  hint(h) { for (const m of this.mats) m.uniforms.uHint.value.copy(cv(h)); }
  put(p) { Object.assign(this.to, p); Object.assign(this.st, p); this.v = {}; }
  go(p, k = 110, damp = 13) { Object.assign(this.to, p); this.k = k; this.damp = damp; }
  update(dt, ptr) {
    const h = min(dt, 1 / 40), s = this.st, t = clock.t; for (const k in this.to) { const v = this.v[k] || 0; this.v[k] = v + ((this.to[k] - s[k]) * this.k - v * this.damp) * h; s[k] += this.v[k] * h; }
    this.jit *= exp(-dt * 5); this.squish *= exp(-dt * 9); const j = this.jit, idle = this.tear ? 0.25 : 1;
    this.o.position.set(s.x + rnd(-j, j) * 0.1, s.y + sin(t * 1.4) * 0.05 * idle + rnd(-j, j) * 0.1, s.z); this.o.scale.set(s.s * (1 + this.squish * 0.06), s.s * (1 - this.squish * 0.07), s.s);
    const px = ptr ? ptr.x : 0, py = ptr ? ptr.y : 0; this.o.rotation.set(s.rx - py * 0.22 * idle, s.ry + px * 0.42 * idle + sin(t * 0.8) * 0.1 * idle, s.rz + rnd(-j, j) * 0.05);
    for (const m of this.mats) { const u = m.uniforms; u.uTime.value = t; u.uTear.value = this.tear; u.uDir.value = this.dir; u.uLeak.value = this.leak; u.uHot.value = this.hot; u.uBulge.value = 1 - this.squish * 0.2; }
    if (this.fly) { const f = this.fly; f.vy -= 16 * dt; this.strip.position.x += f.vx * dt; this.strip.position.y += f.vy * dt; this.strip.position.z += 3 * dt; this.strip.rotation.z += f.r * dt; this.strip.rotation.x += f.r * 0.8 * dt; }
  }
  flyStrip() { this.fly = { vx: this.dir * rnd(3, 5), vy: rnd(5, 7), r: -this.dir * rnd(3, 6) }; }
  dispose() { scene.remove(this.o); this.mats.forEach(m => m.dispose()); this.dead = true; }
}

// ---- pointer ---------------------------------------------------------------
export const ptr = { x: 0, y: 0, tx: 0, ty: 0 }; const rc = new THREE.Raycaster();
export function pick(e, objs) { const p = new THREE.Vector2(e.clientX / view.w * 2 - 1, -(e.clientY / view.h) * 2 + 1); rc.setFromCamera(p, camera); return rc.intersectObjects(objs, false)[0]; }
export const toWorld = (cx, cy) => ({ x: (cx / view.w - 0.5) * view.vw, y: -(cy / view.h - 0.5) * view.vh });
export const toScreen = (x, y, z) => { V.set(x, y, z).project(camera); return { x: (V.x * 0.5 + 0.5) * view.w, y: (-V.y * 0.5 + 0.5) * view.h }; };

// ---- frame -----------------------------------------------------------------
export function update(dt, packs) {
  clock.t += dt; const t = clock.t, u = bgMat.uniforms; ptr.x += (ptr.tx - ptr.x) * (1 - exp(-dt * 9)); ptr.y += (ptr.ty - ptr.y) * (1 - exp(-dt * 9));
  if (mood.wipe) { u.uMix.value += dt * 1.5; if (u.uMix.value >= 1) { u.tA.value = u.tB.value; u.uDeep.value.copy(u.uDeep2.value); u.uMix.value = 0; mood.wipe = 0; } }
  u.uTime.value = t; u.uPar.value.set(ptr.x, ptr.y); motes(dt); u.uDark.value += (mood.dark - u.uDark.value) * (1 - exp(-dt * 7)); u.uBurst.value += (mood.burst - u.uBurst.value) * (1 - exp(-dt * 6)); u.uRay.value.lerp(mood.ray, 1 - exp(-dt * 10));
  for (const p of packs) p.update(dt, ptr); for (const c of live) c.update(dt, ptr);
  for (const [m, a] of [[glow, aura.amt], [rays, aura.rays]]) { const q = m.material.uniforms; q.uAmt.value += (a - q.uAmt.value) * (1 - exp(-dt * 8)); q.uTime.value = t; m.visible = q.uAmt.value > 0.01; m.position.x = aura.x; m.position.y = aura.y; }
  for (const r of rings) if (r.t < 1) { r.t += dt / r.d; const e = 1 - Math.pow(1 - min(1, r.t), 3); r.m.scale.setScalar(max(0.01, r.s * e)); r.m.material.uniforms.uAmt.value = (1 - min(1, r.t)) * 1.3; if (r.t >= 1) r.m.visible = false; }
  let any = false;
  for (let i = 0; i < NC; i++) { const p = cp[i]; if (p.life <= 0) { if (!p.off) { M.makeScale(0, 0, 0); conf.setMatrixAt(i, M); p.off = true; any = true; } continue; } p.off = false; any = true; p.life -= dt; const dr = exp(-dt * 2.6); p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr - 6.5 * dt; p.x += (p.vx + sin(t * 3 + i) * 0.5) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.sx * dt; p.ry += p.sy * dt; const k = p.k * min(1, p.life * 3); M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.rx, p.ry, p.rz)), Sc.set(k, k, k)); conf.setMatrixAt(i, M); }
  if (any) conf.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < NS; i++) { const p = sp[i]; if (p.life <= 0) { sS[i] = 0; continue; } p.life -= dt; if (!p.mote) { const dr = exp(-dt * 1.8); p.vx *= dr; p.vy *= dr; } else p.x += sin(t * 0.7 + p.mote) * 0.15 * dt; p.x += p.vx * dt; p.y += p.vy * dt; sPos.set([p.x, p.y, p.z], i * 3); const f = p.life / p.L, k = max(0, p.mote ? min(1, f * 4, (1 - f) * 4) * 0.55 * (0.7 + 0.3 * sin(t * 2 + p.mote)) * (1 - u.uDark.value) : f); sC.set([p.c.r * k, p.c.g * k, p.c.b * k], i * 3); sS[i] = p.size; }
  sg.attributes.position.needsUpdate = sg.attributes.aC.needsUpdate = sg.attributes.aS.needsUpdate = true;
  cam.shake *= exp(-dt * 5.5); cam.punch *= exp(-dt * 6); const k = cam.shake; camera.position.set(ptr.x * 0.16 + rnd(-k, k) * 0.2, ptr.y * 0.1 + rnd(-k, k) * 0.2, view.z - cam.punch); camera.lookAt(ptr.x * 0.05, ptr.y * 0.03, 0); camera.rotation.z = rnd(-k, k) * 0.012;
  renderer.render(scene, camera);
}
/** Compiles every shader before play starts, so the first rip does not stutter. The spare card stays in memory to keep its programs alive. */
export async function warmUp(card, set) {
  const c = new Card3D(card, 0), p = new Pack3D(set, 0, false, 5); c.set({ x: -1.4, ry: 0.2 }); p.put({ x: 1.8 }); p.update(0); const hid = [glow, rays, ...rings.map(r => r.m)], was = hid.map(m => m.visible); hid.forEach(m => { m.visible = true; });
  await renderer.compileAsync(scene, camera);
  // Graphics drivers finish optimizing a shader only once it has drawn real pixels, so draw each look once and wait for it.
  const gl = renderer.getContext(), px = new Uint8Array(4), u = c.front.uniforms;
  for (const [f, r] of [[0, 0], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [0, 7], [0, 5]]) { u.uFinish.value = f; u.uRar.value = r; c.set({ ry: f % 2 ? 0.2 : r === 5 ? PI : 0.2 }); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  hid.forEach((m, i) => { m.visible = was[i]; }); scene.remove(c.o); live.delete(c); scene.remove(p.o); warmUp.keep = [c, p]; renderer.render(scene, camera);
}
/** The browser also compiles its own programs the first time a kind of 2D drawing appears. Drawing one card per rarity gets that done early. */
export async function warmArt(cards) {
  const gl = renderer.getContext(), px = new Uint8Array(4);
  for (const card of cards) { for (const t of Object.values(layersFor(card))) renderer.initTexture(t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); await new Promise(r => requestAnimationFrame(r)); }
}
export const packMeshes = p => [...p.body.children, ...p.strip.children];
export const packSize = { w: PW, h: PH };
