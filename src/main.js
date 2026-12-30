// Game flow: shelf -> rip -> reveal -> summary -> shelf.
import * as G from './game.js';
import { S } from './game.js';
import * as W from './scene.js';
import * as A from './audio.js';
import { sfx } from './audio.js';
import * as UI from './ui.js';
import { $, chips, toast, fmt, reward, hud } from './ui.js';
import { SETS, TIERS, RARITIES, FINISHES, SET_BY_ID } from './data.js';
import { ART, loadArt } from './art.js';

const { PI, min, max, random } = Math;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = (a, b) => a + (b - a) * random();
const HOLO = ['#8fe6ff', '#ffb9ee', '#fff0b0', '#b9ffd8', '#c3b4ff', '#ffffff'];
const hypeColor = t => t === 7 ? HOLO[Math.floor(random() * 6)] : t === 6 ? '#ffe9a0' : RARITIES[t].color;

let state = 'boot', pack = null, packs = [], drag = null, result = null, cards = [], hero = null, inspected = null, hovered = null;
let lucky = random() < 1 / 14;

// ---- input as promises -----------------------------------------------------
let tapWait = null, lastTap = 0;
function tap() { const n = performance.now(); if (n - lastTap < 90) return; lastTap = n; if (tapWait) { const t = tapWait; tapWait = null; t(); } }
const waitTap = (auto = 0) => new Promise(r => { let id; const done = () => { clearTimeout(id); if (tapWait === done) tapWait = null; r(); }; tapWait = done; if (auto) id = setTimeout(done, auto); });

const flash = (o = 0.9, ms = 420, c = '#fff') => { const f = $('#flash'); if (S.opt.calm) o *= 0.18; f.style.background = `color-mix(in srgb, ${c} 58%, #fff)`; f.animate([{ opacity: o }, { opacity: 0 }], { duration: ms, easing: 'ease-out' }); };
const shake = a => W.shake(S.opt.calm ? a * 0.2 : a);
const busy = on => document.body.classList.toggle('busy', on);
function lights(off, color) { W.mood.dark = off ? 1 : 0; document.body.classList.toggle('dark', off); if (color) W.setRay(color); }
function shout(text, sub, color, t) { const e = $('#shout'); e.className = ''; void e.offsetWidth; e.style.setProperty('--c', color); e.innerHTML = text + (sub ? `<small>${sub}</small>` : ''); e.className = 'on' + (t === 7 ? ' r7t' : ''); }
const hush = () => { const e = $('#shout'); if (e.className) e.className = 'off'; };
const caption = html => { const c = $('#caption'); if (html == null) c.className = ''; else { c.innerHTML = html; c.className = 'on'; } };

// ---- shelf -----------------------------------------------------------------
const shelfTier = () => S.heat + 1 >= G.heatMax() ? min(4, S.tier + 1) : S.tier;
function packHome() { return W.view.narrow ? { x: 0, y: 0.12 * W.view.vh * 0.1, s: min(1, W.view.vh * 0.42 / 4.5) } : { x: 0, y: 0, s: 1 }; }
function newPack(from = 'top') {
  if (pack && !pack.dead) { const old = pack; old.go(from === 'left' ? { x: W.view.vw, ry: 1.2 } : from === 'right' ? { x: -W.view.vw, ry: -1.2 } : { y: -W.view.vh * 1.2 }, 60, 11); setTimeout(() => { old.dispose(); packs = packs.filter(p => p !== old); }, 500); }
  const t = shelfTier(); pack = new W.Pack3D(SET_BY_ID[S.set], t, lucky, TIERS[t].cards + S.up.fat); packs.push(pack);
  const h = packHome(); pack.put(from === 'top' ? { x: 0, y: W.view.vh, rz: rnd(-0.5, 0.5), s: h.s } : { x: from === 'left' ? -W.view.vw : W.view.vw, y: h.y, ry: from === 'left' ? -1.4 : 1.4, s: h.s });
  pack.go({ ...h, rz: 0, ry: 0 }); pack.hot = S.heat + 1 >= G.heatMax() ? 1 : 0;
  if (from === 'top') setTimeout(() => { if (state === 'shelf' && pack && !pack.dead) { pack.squish = 1; sfx.land(); } }, 230);
  state = 'shelf'; busy(false); UI.refresh(); hintText();
  if (lucky) setTimeout(() => { if (state === 'shelf') { sfx.lucky(); W.sparks(40, '#ffe28a', { r: 1.6, speed: 2, x: 0, y: 0 }); } }, 420);
}
function hintText() {
  const c = G.costOf(S.tier, S.bulk), poor = c > S.glint;
  $('#hint').textContent = poor ? `You need ${fmt(c - S.glint)} more shards. Paper packs are free.` : lucky ? 'A lucky pack: three times the luck' : S.packs < 3 ? W.view.narrow ? 'Swipe across the top to tear it open' : 'Drag across the top to tear it open, or press Space' : S.bulk > 1 ? `Opens ${S.bulk} packs at once` : '';
}
UI.hooks.pickSet = async id => { if (state !== 'shelf' || id === S.set) return; if (!ART[id]) { await loadArt(id); if (state !== 'shelf') return; } const i = SETS.findIndex(s => s.id === id), j = SETS.findIndex(s => s.id === S.set); S.set = id; G.save(); W.setPlace(SET_BY_ID[id]); sfx.swap(); newPack(i > j ? 'right' : 'left'); };
UI.hooks.pickTier = i => { if (state !== 'shelf') return; if (i === S.tier) { sfx.crinkle(); pack.jit = 0.4; return; } const d = i > S.tier; S.tier = i; G.save(); sfx.swap(); newPack(d ? 'right' : 'left'); W.sparks(26, ['#ffffff', '#dfe8ff', '#ffd98a', '#ffd0f2', '#c0a8ff'][i], { r: 1.2, speed: 4 }); };
UI.hooks.pickBulk = b => { if (state !== 'shelf') return; S.bulk = b; G.save(); sfx.click(); UI.refresh(); hintText(); };
UI.hooks.wasReset = () => { hud.pending = 0; lucky = false; W.setPlace(SET_BY_ID[S.set]); newPack('top'); };
UI.hooks.sheetClosed = () => { if (state === 'shelf') hintText(); };
const cycleSet = d => { const open = SETS.filter(G.setUnlocked), i = open.findIndex(s => s.id === S.set); UI.hooks.pickSet(open[(i + d + open.length) % open.length].id); };

// ---- ripping ---------------------------------------------------------------
function commit(dir) {
  const r = G.openPack(S.set, S.tier, S.bulk, lucky);
  if (!r) { sfx.deny(); pack.jit = 0.8; hintText(); $('#hint').animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], 300); return false; }
  lucky = random() < 1 / 14; result = r; hud.pending = r.total; state = 'ripping'; busy(true); pack.dir = dir; pack.tear = 0.001;
  const best = G.hype(r.pulls.at(-1)); // the leak may undersell what is inside, never oversell it
  const told = r.god ? best : max(0, best - Math.floor(random() * 2.6)); result.told = told; pack.hint(told >= 3 ? hypeColor(told) : '#fff6dc'); pack.leakMax = told >= 3 ? 1.5 : 0.7;
  if (r.god) { lights(true, '#ffd35c'); W.mood.burst = 0.8; A.hush(); sfx.god(); shout('God pack', 'Every card is Epic or better', '#ffd35c'); shake(0.6); pack.hint('#ffd35c'); pack.leakMax = 2; }
  if (r.hot) sfx.hot();
  return true;
}
let tickAt = 0;
function setTear(t) {
  t = min(1, max(pack.tear, t)); const x = (pack.dir > 0 ? t - 0.5 : 0.5 - t) * W.packSize.w * pack.st.s, y = pack.st.y + 0.405 * W.packSize.h * pack.st.s;
  if (t - pack.tear > 0.004) { W.confetti(1 + Math.round((t - pack.tear) * 60), [SET_BY_ID[S.set].lit, '#f2f0ec', '#c9ced6'], { x, y, speed: 3.2, up: 2.4, size: 0.55, life: 0.7 }); shake(0.03 + (t - pack.tear) * 0.5); if (t > tickAt) { sfx.tearTick(); tickAt = t + 0.13; } }
  pack.tear = t; pack.leak = pack.leakMax * (0.3 + t); W.aura.x = 0; W.aura.y = y; W.aura.amt = t * 0.45 * (result.told >= 3 ? 1.6 : 0.5); W.setAura(result.told >= 3 ? hypeColor(result.told) : '#fff1c9');
}
async function finishTear() {
  if (state !== 'ripping' || pack.done) return; pack.done = true; drag = null;
  const from = pack.tear, t0 = performance.now(), d = 330 * (1 - from);
  while (true) { const k = d ? min(1, (performance.now() - t0) / d) : 1; setTear(from + (1 - from) * k * k * (3 - 2 * k)); if (k >= 1) break; await sleep(12); }
  sfx.tear(); pack.flyStrip(); pack.squish = 1.2; shake(0.22); W.punch(0.4); const c = result.told >= 3 ? hypeColor(result.told) : '#ffffff'; flash(0.3, 260, c === '#ffffff' ? SET_BY_ID[S.set].lit : c); W.ring(c, 8, 0.6, 0, 1.8); W.confetti(46, [SET_BY_ID[S.set].deep, SET_BY_ID[S.set].lit, '#f2f0ec', '#c9ced6'], { y: 1.9, speed: 7, up: 5 }); tickAt = 0;
  await reveal();
}

// ---- reveal ----------------------------------------------------------------
const spots = () => W.view.narrow
  ? { hero: { x: 0, y: 0.25, z: 1.4, s: 0.98 }, deck: { x: W.view.vw * 0.3, y: -W.view.vh * 0.25, s: 0.34 }, pile: { x: -W.view.vw * 0.22, y: W.view.vh * 0.29, s: 0.32, fan: 0.16 } }
  : { hero: { x: 0, y: 0.28, z: 1.5, s: 1.08 }, deck: { x: W.view.vw * 0.3, y: 0, s: 0.72 }, pile: { x: -W.view.vw * 0.31, y: 0, s: 0.56, fan: 0.3 } };
async function reveal() {
  state = 'reveal'; const P = spots(), all = result.pulls; let list = all, minor = [];
  if (all.length > 16) { const keep = new Set([...all].sort((a, b) => (b.newCard - a.newCard) * 2 + G.hype(b) - G.hype(a) || G.cardValue(b) - G.cardValue(a)).slice(0, 20)); list = all.filter(p => keep.has(p)); minor = all.filter(p => !keep.has(p)); }
  cards = []; const h = packHome().s;
  for (let i = 0; i < list.length; i++) { const c = new W.Card3D(list[i].card, list[i].finish); c.pull = list[i]; c.set({ x: 0, y: -0.15 * h, z: -i * 0.004, s: 0.92 * h, ry: PI }); cards.push(c); if (i % 3 === 2) await new Promise(requestAnimationFrame); }
  sfx.rise(); cards.forEach((c, i) => c.go({ y: 2.1 * h + i * 0.03 }, 70, 13)); pack.go({ y: -0.9 }, 70, 12); await sleep(230);
  const old = pack; old.go({ y: -W.view.vh * 1.25, rz: rnd(-0.4, 0.4) }, 34, 7); setTimeout(() => { old.dispose(); packs = packs.filter(p => p !== old); }, 900); W.aura.amt = 0;
  await sleep(110); cards.forEach((c, i) => c.go({ ...P.deck, y: P.deck.y - i * 0.014, x: P.deck.x + i * 0.02, z: -0.2 - i * 0.03, ry: PI + 0.28, rz: -0.05 }, 90, 15));
  if (minor.length) { await sleep(320); const g = minor.reduce((a, p) => a + p.glint, 0); caption(`<h2>${minor.length} cards you already have</h2><div class="facts"><span><s></s>+${fmt(g)}</span></div>`); hud.pending -= g; $('#glint').classList.add('pop'); for (let i = 0; i < 6; i++) setTimeout(sfx.deal, i * 70); sfx.total(); await waitTap(900); }
  else await sleep(200);
  if (result.god) { hush(); }
  let shown = 0;
  for (const c of cards) {
    const t = G.hype(c.pull), fast = t < 3;
    if (shown) await waitTap(); // the first card turns over by itself
    toPile(P, shown); hush();
    hero = c; if (fast) { if (W.mood.dark && !result.god) lights(false); flip(c, P, shown); await sleep(130); } else await ceremony(c, t, P);
    shown++;
  }
  await waitTap(); hush(); summary(P, minor.length);
}
function toPile(P, n) {
  if (!hero) return; const c = hero, k = n - 1, m = cards.length; c.tilt = 0; c.wob = 0; const span = min(P.pile.fan * m, W.view.narrow ? W.view.vw * 0.62 : W.view.vh * 0.5), f = m > 1 ? k / (m - 1) - 0.5 : 0;
  c.go(W.view.narrow ? { x: f * span * 1.3, y: P.pile.y, z: k * 0.03, s: P.pile.s, rz: -f * 0.2, ry: 0, rx: 0, lit: 1 } : { x: P.pile.x + rnd(-0.05, 0.05), y: P.pile.y - f * span * 1.15, z: k * 0.03, s: P.pile.s, rz: rnd(-0.07, 0.07), ry: 0, rx: 0, lit: 1 }, 100, 15); hero = null; caption(null); W.aura.amt = W.aura.rays = 0;
}
function award(p) { hud.pending = max(0, hud.pending - p.glint); const g = $('#glint'); g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop'); }
const label = p => caption(chips(p, `${p.newCard ? '<span class="new">New card</span>' : p.isNew ? '<span class="new">New finish</span>' : ''}<span><s></s>+${fmt(p.glint)}</span>`));
function flip(c, P, i) {
  const p = c.pull, t = G.hype(p), col = RARITIES[p.card.rarity].color; c.st.ry = random() < 0.5 ? PI : -PI; cards.forEach(q => { q.to.lit = 1; }); c.go({ ...P.hero, ry: 0, rz: 0, rx: 0 }, 105, 13); c.tilt = 1; c.wob = 1; sfx.flip(i);
  if (p.finish) { sfx.shine(); W.sparks(26, FINISHES[p.finish].color, { r: 1.3, speed: 3.4 }); }
  if (t >= 1) setTimeout(() => { W.ring(col, 5 + t * 1.6, 0.5, P.hero.x, P.hero.y); if (t >= 2) { W.sparks(34, col, { r: 1.2, speed: 5 }); shake(0.05); } }, 120);
  setTimeout(() => { if (hero === c) label(p); award(p); }, 150);
}

/** Epic and up: lights out, then every tap cracks the back a little more. Each tap may be the last or a promotion. */
async function ceremony(c, t, P) {
  const H = P.hero; lights(true, hypeColor(2)); W.mood.burst = 0; A.hush(); sfx.hush(); cards.forEach(q => { if (q !== c) q.to.lit = 0.22; });
  c.tilt = 0.4; c.wob = 0.5; c.hint(hypeColor(2)); c.go({ x: H.x, y: H.y, z: H.z, s: H.s * 0.98, ry: PI, rz: 0, glow: 0.35, lit: 1 }, 60, 13); W.aura.x = H.x; W.aura.y = H.y; W.setAura(hypeColor(2)); W.aura.amt = 0.35; caption('<div class="facts"><span>Tap to crack it open</span></div>');
  await sleep(420);
  for (let k = 3; k <= t; k++) {
    await waitTap(1500); caption(null); const q = hypeColor(k), n = k - 2; c.hint(q); W.setRay(q); W.setAura(q); W.aura.amt = 0.45 + n * 0.14; W.mood.burst = 0.1 + n * 0.1; c.to.glow = 0.5 + n * 0.12; c.to.crack = 0.25 + n * 0.17;
    c.jit = 0.8 + n * 0.45; c.v.s = 2.4 + n * 0.5; sfx.crack(n); shake(0.07 + n * 0.06); W.ring(q, 5 + n * 1.5, 0.55, H.x, H.y); W.sparks(24 + n * 14, q, { r: 1.5, speed: 4 + n, x: H.x, y: H.y }); flash(0.1 + n * 0.05, 200, q); if (k === 7) { let i = 0; const id = setInterval(() => { if (hero !== c || c.opened) return clearInterval(id); const z = HOLO[i++ % 6]; c.hint(z); W.setRay(z); W.setAura(z); }, 110); }
    await sleep(170);
  }
  await waitTap(1600); caption(null); c.opened = true; const p = c.pull, q = hypeColor(t);
  W.sparks(90, q, { r: 4.5, speed: 7, pull: true, life: 0.5 }); c.go({ s: H.s * 0.8 }, 240, 22); c.jit = 2.6; await sleep(230 + t * 30);
  // burst
  sfx.burst(t); flash(0.85, 460 + t * 50, q); shake(0.3 + (t - 3) * 0.16); W.punch(1.1); c.jit = 0; c.st.glow = c.to.glow = 0; c.st.crack = c.to.crack = 0; c.st.ry = -PI * (t >= 5 ? 5 : 3); c.go({ ry: 0, s: H.s * 1.06 }, 36, 8.6); c.tilt = 1; c.wob = 1; c.v.s = 6;
  const pal = t === 7 ? HOLO : t === 6 ? ['#fff0b8', '#ffdc8a', '#ffffff'] : [q, '#ffffff', q]; W.mood.burst = min(1.5, 0.55 + (t - 3) * 0.2); W.aura.amt = 0.8; W.aura.rays = 0.45 + (t - 3) * 0.14; W.setAura(q); W.setRay(t === 7 ? '#9fdcf0' : q);
  for (let i = 0; i < t - 1; i++) setTimeout(() => W.ring(pal[i % pal.length], 9 + i * 2, 0.8, H.x, H.y), i * 90);
  W.confetti(26 + (t - 3) * 30, pal, { speed: 12, up: 4, x: H.x, y: H.y, size: 0.6 }); W.sparks(120, q, { r: 0.8, speed: 9 });
  if (t >= 5) for (let i = 1; i < t - 2; i++) setTimeout(() => { if (hero === c) { W.sparks(50, pal[i % pal.length], { x: rnd(-3, 3), y: rnd(-1, 2), speed: 6 }); } }, i * 420);
  const F = FINISHES[p.finish], byFinish = F.tier > p.card.rarity; shout(byFinish ? F.name : RARITIES[p.card.rarity].name, byFinish ? RARITIES[p.card.rarity].name : p.finish ? F.name : '', byFinish ? F.color : p.card.rarity === 5 ? '#ff4d6d' : hypeColor(p.card.rarity), byFinish ? 0 : p.card.rarity);
  await sleep(480 + t * 40); hush(); label(p); award(p); sfx.glint(); A.unhush(); await sleep(300 + (t - 3) * 160);
  waitTap().then(() => {}); tapWait = null; // clear impatient taps made during the burst
  W.mood.burst *= 0.6;
}

// ---- summary ---------------------------------------------------------------
function layout(n) {
  const v = W.view, w = v.vw * 0.94, h = v.vh * (v.narrow ? 0.6 : 0.68); let best = null; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = min(w / (c * (W.CW + 0.28)), h / (r * (W.CH + 0.3)), 0.86); if (!best || s > best.s + 1e-6) best = { c, r, s }; }
  return Array.from({ length: n }, (_, i) => { const r = Math.floor(i / best.c), inRow = min(best.c, n - r * best.c); return { x: (i % best.c - (inRow - 1) / 2) * (W.CW + 0.28) * best.s, y: ((best.r - 1) / 2 - r) * (W.CH + 0.3) * best.s + v.vh * 0.02, z: 0, s: best.s }; });
}
function summary(P, minor) {
  state = 'summary'; hero = null; W.aura.amt = W.aura.rays = 0; lights(false); W.mood.burst = 0; A.unhush(); caption(null); sfx.deal(); hud.pending = 0;
  const L = layout(cards.length), order = [...cards].reverse(); // best card first
  $('#tags').innerHTML = '';
  order.forEach((c, i) => setTimeout(() => { if (state !== 'summary') return; c.home = L[i]; c.tilt = 0.22; c.wob = 0.35; c.go({ ...L[i], z: 0.02 * (order.length - i), ry: 0, rx: 0, rz: 0, lit: 1 }, 85, 14); if (i % 2 === 0) sfx.deal(); if (c.pull.isNew) { const t = document.createElement('span'); t.textContent = 'New'; t.c = c; $('#tags').append(t); } }, i * 35));
  const a = $('#after'); a.innerHTML = `<span class="total"><s></s>+${fmt(result.total)}</span><button class="big" id="again">${lucky ? 'A lucky pack is next' : 'Next pack'}</button>`; a.className = 'on'; $('#again').onclick = e => { e.stopPropagation(); next(); };
  let d = 350; for (const e of result.events) { setTimeout(() => { if (e.type === 'level') { (e.sets.length ? sfx.unlock : sfx.level)(); toast(`<span class="k">Level ${e.level}</span>${reward(e.tier, 1)}`); for (const s of e.sets) toast(`<span class="k">New set</span>${s.name}`); for (const t of e.tiers) toast(`<span class="k">New wrapper</span>${t.name} packs`); } else { sfx.reward(); toast(`<span class="k">${e.set.name} ${e.at}/24</span>${reward(e.tier, e.n)}`); } UI.refresh(); }, d); d += 650; }
  UI.refresh();
}
function next() {
  if (state !== 'summary') return; state = 'leaving'; $('#after').className = ''; $('#tags').innerHTML = ''; caption(null); hovered = null; const old = cards; cards = []; sfx.swap();
  old.forEach((c, i) => { c.tilt = 0; setTimeout(() => c.go({ y: -W.view.vh, rz: rnd(-0.8, 0.8) }, 50, 11), i * 14); }); setTimeout(() => old.forEach(c => c.dispose()), 800);
  if (S.tier && G.costOf(S.tier, S.bulk) > S.glint) { if (S.bulk > 1 && G.costOf(S.tier, 1) <= S.glint) S.bulk = 1; else { S.tier = 0; toast('Out of shards, so here is a free Paper pack'); } }
  if (!G.tierUnlocked(TIERS[S.tier])) S.tier = 0;
  setTimeout(() => newPack('top'), 140);
}

// ---- inspect a card from the binder ----------------------------------------
let before = null;
UI.hooks.inspect = (card, finish) => { if (inspected) return; before = state; state = 'inspect'; UI.hideSheet(true); sfx.flip(3); busy(true); if (pack) pack.o.visible = false; lights(true, RARITIES[card.rarity].color); W.mood.burst = 0.15 + card.rarity * 0.12; showInspect(card, finish); };
function showInspect(card, finish) {
  const old = inspected; const c = inspected = new W.Card3D(card, finish), n = W.view.narrow; c.set({ x: 0, y: old ? 0 : -W.view.vh, z: 0.5, s: n ? 0.95 : 1.42, ry: old ? -PI * 0.9 : -PI }); if (old) old.dispose(); c.go({ x: n ? 0 : -W.view.vw * 0.1, y: n ? W.view.vh * 0.12 : 0, ry: 0 }, 60, 11); c.tilt = 1.5; c.wob = 1;
  const o = S.own[card.id] || []; const i = $('#info'); i.innerHTML = `<button class="x">Back to binder</button><div class="side"><h2>${card.name}</h2><p class="fl">${card.type}, ${SET_BY_ID[card.set].name} ${card.n}/24</p>${chips({ card, finish })}<div class="fins"></div></div>`; i.className = 'on'; i.querySelector('.x').onclick = closeInspect;
  FINISHES.forEach((F, k) => { const b = document.createElement('button'); b.style.setProperty('--c', F.color); b.className = k === finish ? 'on' : ''; b.disabled = !o[k]; b.innerHTML = `<i></i>${F.name}${o[k] ? ` x${o[k]}` : ''}`; b.onclick = () => { if (k !== inspected.finish) { sfx.flip(k * 2); if (k) sfx.shine(); W.sparks(30, F.color, { r: 1.6, speed: 4, y: 0 }); showInspect(card, k); } }; i.querySelector('.fins').append(b); });
}
function closeInspect() { if (!inspected) return; inspected.dispose(); inspected = null; $('#info').className = ''; state = before; busy(state !== 'shelf'); lights(false); W.mood.burst = 0; if (pack) pack.o.visible = true; UI.hideSheet(false); sfx.close(); }

// ---- events ----------------------------------------------------------------
const cv = W.renderer.domElement; $('#stage').append(cv);
function press() { // Space, Enter
  if (state === 'shelf') { if (commit(1)) finishTear(); } else if (state === 'reveal') tap(); else if (state === 'summary') next();
}
cv.addEventListener('pointerdown', e => {
  A.start(); if (state === 'reveal') return tap();
  if (state === 'shelf') { const hit = W.pick(e, W.packMeshes(pack)); if (hit) { const w = W.toWorld(e.clientX, e.clientY); drag = { x: w.x, dir: w.x < pack.st.x + 0.35 ? 1 : -1, ok: null }; cv.setPointerCapture(e.pointerId); pack.squish = 0.6; sfx.crinkle(); } }
});
addEventListener('pointermove', e => {
  W.ptr.tx = e.clientX / W.view.w * 2 - 1; W.ptr.ty = -(e.clientY / W.view.h) * 2 + 1;
  if (drag) { const w = W.toWorld(e.clientX, e.clientY), p = (w.x - drag.x) / (W.packSize.w * pack.st.s * 0.72); if (drag.ok == null && Math.abs(p) > 0.05) { drag.dir = p > 0 ? 1 : -1; drag.ok = commit(drag.dir); if (!drag.ok) { drag = null; return; } } if (drag.ok) { setTear(p * drag.dir); if (pack.tear >= 0.97) finishTear(); } }
  else if (state === 'shelf' && e.target === cv) cv.style.cursor = W.pick(e, W.packMeshes(pack)) ? 'grab' : '';
  else if (state === 'summary' && e.target === cv) hoverCard(W.pick(e, cards.flatMap(c => c.meshes))?.object.userData.card);
});
addEventListener('pointerup', () => { if (!drag) return; const d = drag; if (d.ok) finishTear(); else if (d.ok == null && commit(d.dir)) finishTear(); drag = null; });
addEventListener('pointercancel', () => { if (drag?.ok) finishTear(); drag = null; });
function hoverCard(c) {
  if (c === hovered) return; if (hovered?.home) { hovered.tilt = 0.22; hovered.go({ ...hovered.home, z: 0 }, 120, 16); } hovered = c || null; cv.style.cursor = '';
  if (c?.home) { sfx.hover(); c.tilt = 1.5; c.go({ z: 1.6, s: c.home.s * 1.22 }, 150, 17); label(c.pull); $('#after').style.visibility = 'hidden'; } else { caption(null); $('#after').style.visibility = ''; }
}
addEventListener('wheel', e => { if (state === 'shelf' && !UI.sheetOpen() && Math.abs(e.deltaY) > 20 && performance.now() - lastTap > 350) { lastTap = performance.now(); cycleSet(e.deltaY > 0 ? 1 : -1); } }, { passive: true });
addEventListener('keydown', e => {
  A.start(); if (e.target.matches?.('input')) return;
  if (e.key === 'Escape') { if (inspected) closeInspect(); else UI.closeSheet(); return; }
  if (UI.sheetOpen()) return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); document.activeElement?.blur?.(); press(); }
  if (state !== 'shelf') return;
  if (e.key === 'ArrowLeft') cycleSet(-1); if (e.key === 'ArrowRight') cycleSet(1);
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const d = e.key === 'ArrowUp' ? -1 : 1; for (let i = S.tier + d; i >= 0 && i < 5; i += d) if (G.tierUnlocked(TIERS[i])) { UI.hooks.pickTier(i); break; } }
  const k = { b: 'binder', u: 'upgrades', g: 'goals', o: 'odds' }[e.key.toLowerCase()]; if (k) UI.openSheet(k);
});
document.querySelectorAll('[data-open]').forEach(b => { b.onclick = () => { A.start(); UI.openSheet(b.dataset.open); }; b.onmouseenter = sfx.hover; });
addEventListener('resize', () => { W.resize(); if (state === 'shelf') pack.go(packHome()); if (state === 'summary') layout(cards.length).forEach((h, i) => { const c = [...cards].reverse()[i]; c.home = h; c.go(h); }); });
document.addEventListener('visibilitychange', () => A.pauseAll(document.hidden));

let last = performance.now();
function loop(now) {
  const dt = min(0.05, (now - last) / 1000); last = now; W.update(dt, packs); A.tick(dt); UI.tickHud(dt);
  for (const t of $('#tags').children) { const s = t.c.st, p = W.toScreen(s.x - W.CW / 2 * s.s, s.y + W.CH / 2 * s.s, s.z); t.style.transform = `translate(${p.x - 8}px,${p.y - 9}px)`; }
  requestAnimationFrame(loop);
}
/** Plays the big lettering once at 1% opacity while loading, so its first real appearance is smooth. */
async function rehearse() {
  busy(true); // fades the interface out once; newPack() fades it back in
  const box = document.createElement('div'); box.style.cssText = 'opacity:.01;pointer-events:none'; box.setAttribute('aria-hidden', 'true'); document.body.append(box);
  for (const r of [0, 1, 2, 4, 7]) {
    box.innerHTML = `<div id="shout" class="on" style="--c:${RARITIES[r].color}">${RARITIES[r].name}<small>Cosmic</small></div>
      <div id="caption" class="on"><h2>Crinkle</h2>${chips({ card: { rarity: r }, finish: 1 }, '<span class="new">New card</span><span><s></s>+1</span>')}</div>
      <div id="tags"><span style="transform:translate(300px,300px)">New</span></div><div id="flash" style="opacity:.5;background:#fff"></div>
      <div id="after" class="on"><span class="total"><s></s>+1</span><button class="big" tabindex="-1">Next pack</button></div>
      <div id="toasts"><div class="toast"><span class="wrap w3"></span><span class="k">Crinkle</span></div></div>`;
    await new Promise(f => setTimeout(f, r < 4 ? 110 : 300));
  }
  box.remove();
}
(async () => {
  G.load(); if (!G.setUnlocked(SET_BY_ID[S.set])) S.set = 'grn'; S.bulk = min(S.bulk, G.bulkMax()); const set = SET_BY_ID[S.set]; document.body.style.background = set.deep;
  await Promise.all([loadArt('core'), loadArt(S.set), ...['40px Sovngarde', '16px SovngardeLight'].map(f => document.fonts.load(f).catch(() => {}))]);
  W.resize(); W.setPlace(set, true); hud.shown = -1; UI.refresh(); document.body.classList.add('ready'); await W.warmUp(set.cards[0], set).catch(() => {});
  await Promise.all([W.warmArt(RARITIES.map((_, r) => set.cards.find(c => c.rarity === r)).filter(Boolean)), rehearse()]).catch(() => {});
  newPack('top'); requestAnimationFrame(loop); await A.preload();
  for (const q of SETS) if (!ART[q.id]) { await loadArt(q.id).catch(() => {}); if (state === 'shelf') UI.refresh(); await sleep(60); }
})();
if (location.hostname === '127.0.0.1') window.dbg = { byId: id => SET_BY_ID[id.split('-')[0]].cards[id.split('-')[1] - 1], card: n => SETS[0].cards[n - 1], fin: n => G.bestFinish('grn-' + n), G, W, UI, get state() { return state; }, press, get cards() { return cards; }, refill: () => newPack('top') };
