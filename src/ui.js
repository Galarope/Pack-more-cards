// HTML layer: HUD, panels, toasts.
import * as G from './game.js';
import { S } from './game.js';
import { SETS, TIERS, RARITIES, FINISHES, UPGRADES, GOALS, CARD_BY_ID, SET_BY_ID, BULK } from './data.js';
import { ART, loadArt, cardThumb, markSvg, packMini, paintingChip } from './art.js';
import { sfx } from './audio.js';

export const $ = q => document.querySelector(q);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const fmt = n => n < 100000 ? Math.round(n).toLocaleString('en-US') : n < 1e6 ? (n / 1e3).toFixed(0) + 'K' : n < 1e9 ? (n / 1e6).toFixed(n < 1e7 ? 2 : 1) + 'M' : (n / 1e9).toFixed(2) + 'B';
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const hooks = {}; // filled in by main.js
export const hud = { pending: 0, shown: 0 };

/** One line of facts about a pull: rarity mark and name, finish, then whatever the caller adds. */
export function chips(p, extra = '') {
  const r = RARITIES[p.card.rarity], f = FINISHES[p.finish];
  return `<div class="facts"><span><span style="color:${p.card.rarity === 7 ? '#fff' : r.color}">${markSvg(p.card.rarity, 10)}</span>${r.name}</span>${p.finish ? `<span>${f.name}</span>` : ''}${extra}</div>`;
}

// ---- HUD -------------------------------------------------------------------
export function tickHud(dt) { const goal = S.glint - hud.pending; if (Math.abs(goal - hud.shown) > 0.5) { hud.shown += (goal - hud.shown) * (1 - Math.exp(-dt * 10)); if (Math.abs(goal - hud.shown) < 1) hud.shown = goal; $('#glintN').textContent = fmt(hud.shown); document.querySelectorAll('.glintN').forEach(e => e.textContent = fmt(goal)); } }
const chipCache = {}; let place = '';
export function refresh() {
  const set = SET_BY_ID[S.set], root = document.documentElement.style; root.setProperty('--deep', set.deep); root.setProperty('--lit', set.lit);
  if (place !== set.id && ART[set.id]) { place = set.id; TIERS.forEach((_, i) => root.setProperty('--w' + i, `url(${packMini(set, i)})`)); root.setProperty('--shard', `url(${ART.core.shard.src})`); }
  $('#lvl').textContent = S.level; $('#xp').style.transform = `scaleX(${Math.min(1, S.xp / G.xpNeed(S.level))})`;
  const ups = UPGRADES.filter(u => S.up[u.id] < u.max && G.upgradeCost(u) <= S.glint).length, gs = GOALS.filter(G.goalReady).length;
  $('#dotU').textContent = ups || ''; $('#dotG').textContent = gs || '';

  const box = $('#setinfo'), n = G.foundIn(set); box.innerHTML = `<h1>${set.name}</h1><p class="tag">${set.tag}</p><p class="count">${n} of 24 cards found</p><div class="bar"><u style="width:${n / 24 * 100}%"></u></div>`;
  const row = el('div', 'sets'); for (const s of SETS) { const ok = G.setUnlocked(s), b = el('button', (s === set ? 'on ' : '') + (ok ? '' : 'locked')); b.title = ok ? s.name : `${s.name}, unlocks at level ${s.level}`; b.setAttribute('aria-label', b.title); b.style.background = s.deep; if (ART[s.id]) { const c = chipCache[s.id] ||= paintingChip(s); b.append(c); } if (ok) { b.onclick = () => hooks.pickSet(s.id); b.onmouseenter = sfx.hover; } else { b.append(el('span', '', 'Lv ' + s.level)); b.onclick = () => { sfx.deny(); toast(`<span class="k">${s.name}</span> unlocks at level ${s.level}`); }; } row.append(b); }
  box.append(row);

  const t = $('#tiers'), T = TIERS[S.tier], left = G.heatMax() - S.heat - 1; t.innerHTML = `<h2>${T.name} pack</h2><p>${T.note}</p>`;
  const rail = el('div', 'rail'); TIERS.forEach((T, i) => { const ok = G.tierUnlocked(T), st = S.stash[i], b = el('button', `tier ${i === S.tier ? 'on' : ''} ${ok ? '' : 'locked'} ${ok && G.costOf(i, S.bulk) > S.glint ? 'poor' : ''}`); b.innerHTML = `<span class="wrap w${i}"></span><small>${!ok ? 'Lv ' + T.level : st ? `${st} free` : T.cost ? `<s></s>${fmt(T.cost)}` : 'Free'}</small>`; b.title = T.name + ' pack'; b.setAttribute('aria-label', b.title); b.onclick = () => ok ? hooks.pickTier(i) : (sfx.deny(), toast(`<span class="k">${T.name} packs</span> unlock at level ${T.level}`)); b.onmouseenter = sfx.hover; rail.append(b); }); t.append(rail);
  const l = el('div', 'links'); l.append(el('span', left ? '' : 'hot', left ? `One grade better in ${plural(left, 'pack')}` : 'This one is a grade better')); const o = el('button', '', 'Odds'); o.onclick = () => openSheet('odds'); l.append(o);
  if (G.bulkMax() > 1) for (const b of BULK.filter(b => b <= G.bulkMax())) { const q = el('button', S.bulk === b ? 'on' : '', 'x' + b); q.title = `Open ${b} at once`; q.onclick = () => hooks.pickBulk(b); l.append(q); }
  t.append(l);
}

// One message at a time, up in the header, so nothing ever covers the cards.
const queue = []; let showing = false;
export function toast(html, ms = 2000) { if (queue.length > 7) queue.shift(); queue.push([html, ms]); if (!showing) nextToast(); }
function nextToast() { const q = queue.shift(); showing = !!q; if (!q) return; const e = el('div', 'toast', q[0]); $('#toasts').append(e); setTimeout(() => { e.classList.add('bye'); setTimeout(() => { e.remove(); nextToast(); }, 160); }, queue.length ? Math.min(q[1], 1300) : q[1]); }
export const reward = (tier, n) => `<span class="wrap w${tier}"></span><b>${plural(n, 'free ' + TIERS[tier].name + ' pack')}</b>`;

// ---- panels ----------------------------------------------------------------
let current = null, binderSet = null; const thumbs = new Map();
export const sheetOpen = () => !!current;
export function closeSheet() { if (!current) return; current = null; $('#sheet').className = ''; sfx.close(); refresh(); hooks.sheetClosed?.(); }
export function hideSheet(h) { $('#sheet').style.visibility = h ? 'hidden' : ''; }
export function openSheet(name) { current = name; const s = $('#sheet'); s.className = 'on'; sfx.open(); draw(); s.querySelector('.x')?.focus({ preventScroll: true }); }
function frame(title, showGlint) { const s = $('#sheet'); s.innerHTML = ''; const top = el('div', 'top', `<h2>${title}</h2>`), set = SET_BY_ID[title === 'Binder' && binderSet || S.set]; s.style.setProperty('--deep', set.deep); s.style.setProperty('--lit', set.lit); if (ART[set.id]) { const i = el('img', 'paint'); i.src = ART[set.id].land[0].src; i.alt = ''; s.append(i); } top.append(el('div', 'glint', `<s></s><span class="glintN">${fmt(S.glint)}</span>`)); if (!showGlint) top.lastChild.style.visibility = 'hidden'; const x = el('button', 'x', 'Back to packs'); x.onclick = closeSheet; top.append(x); const body = el('div', 'body'); s.append(top, body); return body; }
function thumb(card, un) { const k = card.id + (un ? '?' : ''); if (!thumbs.has(k)) thumbs.set(k, cardThumb(card, 260, un)); const src = thumbs.get(k), c = el('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; }
function slot(card, finish) { const b = el(finish < 0 ? 'div' : 'button', `slot f${finish} ${finish < 0 ? 'un' : ''}`); b.append(thumb(card, finish < 0), el('i', 'sheen')); if (finish >= 0) { b.title = card.name; b.setAttribute('aria-label', card.name); b.onmouseenter = sfx.hover; } else b.title = RARITIES[card.rarity].name + ', not found yet'; return b; }

const PANELS = {
  binder() {
    const s = SET_BY_ID[binderSet || S.set]; if (!ART[s.id]) { loadArt(s.id).then(() => current === 'binder' && draw()); } const body = frame('Binder'); const tabs = el('div', 'tabs');
    for (const q of SETS) { const ok = G.setUnlocked(q), b = el('button', (q === s ? 'on ' : '') + (ok ? '' : 'locked'), `${q.name}<small>${ok ? G.foundIn(q) + '/24' : 'Level ' + q.level}</small>`); b.onclick = () => { binderSet = q.id; sfx.click(); draw(); }; tabs.append(b); }
    body.before(tabs); const g = el('div', 'grid'); body.append(g); if (!ART[s.id]) return; let i = 0; const run = ++drawRun;
    const step = () => { if (run !== drawRun) return; const t = performance.now(); while (i < 24 && performance.now() - t < 12) { const c = s.cards[i++], f = G.bestFinish(c.id), w = el('div'), b = slot(c, f); if (f >= 0) b.onclick = () => hooks.inspect(c, f); w.append(b); w.append(el('div', 'dots', FINISHES.map((F, k) => `<i title="${F.name}${S.own[c.id]?.[k] ? ' x' + S.own[c.id][k] : ''}" style="${S.own[c.id]?.[k] ? 'background:' + F.color : ''}"></i>`).join(''))); g.append(w); } if (i < 24) requestAnimationFrame(step); }; step();
  },
  upgrades() {
    const body = frame('Upgrades', true), rows = el('div', 'rows'); body.append(rows);
    for (const u of UPGRADES) { const l = S.up[u.id], full = l >= u.max, c = G.upgradeCost(u), r = el('div', 'row', `<div><h3>${u.name}</h3><p><span class="now">${u.text(l)}</span>${full ? '' : '. Next: ' + u.next}</p><div class="pipsr">${Array.from({ length: u.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div>`), b = el('button', 'buy', full ? 'Maxed' : `<s></s>${fmt(c)}`); b.disabled = full || c > S.glint; b.onclick = () => { if (G.buyUpgrade(u)) { sfx.buy(); const y = body.scrollTop; draw(); $('#sheet .body').scrollTop = y; refresh(); } }; r.append(b); rows.append(r); }
  },
  goals() {
    const body = frame('Goals'), g = el('div', 'goals'); body.append(g);
    const order = [...GOALS].sort((a, b) => (S.goals[a.id] ? 2 : G.goalReady(a) ? 0 : 1) - (S.goals[b.id] ? 2 : G.goalReady(b) ? 0 : 1));
    for (const q of order) { const have = Math.min(q.need, G.stat(q.stat)), done = S.goals[q.id], c = el('div', 'goal ' + (done ? 'done' : ''), `<h3>${q.name}</h3><span>${q.text}</span><div class="bar"><u style="width:${have / q.need * 100}%"></u></div>`), ft = el('div', 'ft', `<span class="rw"><span class="wrap w${q.tier}"></span>${plural(q.n, TIERS[q.tier].name + ' pack')}</span>`); if (done) ft.append('Claimed'); else if (G.goalReady(q)) { const b = el('button', 'buy', 'Claim'); b.onclick = () => { G.claimGoal(q); sfx.reward(); toast(reward(q.tier, q.n)); draw(); refresh(); }; ft.append(b); } else ft.append(`${fmt(have)} / ${fmt(q.need)}`); c.append(ft); g.append(c); }
    if (S.best.length) { body.append(el('h3', 'sec', 'Best pulls')); const b = el('div', 'best'); const miss = [...new Set(S.best.map(x => CARD_BY_ID[x.id].set))].filter(id => !ART[id]);
      if (miss.length) Promise.all(miss.map(loadArt)).then(() => current === 'goals' && draw(), () => {}); // right after launch, some sets are still loading
      for (const x of S.best) { const c = CARD_BY_ID[x.id]; if (!ART[c.set]) continue; const q = slot(c, x.f); q.onclick = () => hooks.inspect(c, x.f); b.append(q); } body.append(b); }
  },
  odds() {
    const body = frame('Odds'), pc = x => x === 0 ? '0' : x >= 0.1 ? (x * 100).toFixed(0) + '%' : x >= 0.001 ? (x * 100).toFixed(1) + '%' : '1 in ' + fmt(Math.round(1 / x));
    const R = TIERS.map((_, i) => { const w = G.rarityWeights(i), s = w.reduce((a, b) => a + b); return w.map(x => x / s); }), F = TIERS.map((_, i) => G.finishChances(i)); const tb = (list, d) => `<div class="scroll"><table><thead><tr><th></th>${TIERS.map(t => `<th>${t.name}</th>`).join('')}</tr></thead><tbody>${list.map((r, i) => `<tr><td style="color:${r.id === 'impossible' ? '#fff' : r.color}">${d === R ? markSvg(i, 7) : ''}${r.name}</td>${TIERS.map((_, t) => `<td>${pc(d[t][i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    body.innerHTML = `<h3 class="sec" style="margin-top:0">Rarity, per card</h3>${tb(RARITIES, R)}<h3 class="sec">Finish, per card</h3>${tb(FINISHES, F)}<p style="margin-top:20px;color:var(--dim);max-width:760px">Your upgrades are included. The last card of each pack also has a guaranteed minimum rarity. Lucky packs triple your luck and show up about once every 14 packs.</p>`;
  },
  settings() {
    const body = frame('Settings'); const sl = (label, k) => { const r = el('label', 'set-row', `<span>${label}</span><input type="range" min="0" max="1" step="0.05" value="${S.opt[k]}"><span>${Math.round(S.opt[k] * 100)}%</span>`); r.children[1].oninput = e => { S.opt[k] = +e.target.value; r.children[2].textContent = Math.round(S.opt[k] * 100) + '%'; G.save(); if (k === 'sfx') sfx.click(); }; body.append(r); };
    sl('Music', 'music'); sl('Sounds', 'sfx'); const c = el('label', 'set-row', `<span>Gentle effects</span><span><input type="checkbox" ${S.opt.calm ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--lit);vertical-align:middle"> Less flashing and shaking</span>`); c.querySelector('input').onchange = e => { S.opt.calm = e.target.checked; G.save(); }; body.append(c);
    const d = el('div', 'set-row', '<span>Save</span>'), b = el('button', 'x', 'Erase everything'); let armed = false; b.onclick = () => { if (!armed) { armed = true; b.textContent = 'Press again to erase all cards'; setTimeout(() => { armed = false; b.textContent = 'Erase everything'; }, 3500); } else { G.reset(); thumbs.clear(); closeSheet(); hooks.wasReset(); } }; b.style.justifySelf = 'start'; d.append(b); body.append(d);
    body.append(el('h3', 'sec', 'Credits'), el('div', 'credits', `<span>Creatures: Aekashics Librarium by Aekashics, aekashics.itch.io. Free with credit.</span><span>Paintings: Landscape Illustrations by Ombremonde, ombremonde.itch.io. CC0.</span><span>Font: Sovngarde by mjorka, mjorka.itch.io. SIL OFL 1.1.</span><span>Music: Funk &amp; Disco Music Pack by Janevo, janevo.itch.io. Free licence.</span><span>Card, interface and magic sounds: Alchemy &amp; Card Game SFX by Margaritana, margaritana964.itch.io. Free licence.</span><span>Chimes, tears, jingles and foley: 400+ Sounds Pack by Chequered Ink, ci.itch.io. CC0.</span><span>Bass hits: Deep and Bassy Hits by ROHHSA, rohhsa.itch.io. Royalty free.</span><span>Card layout, foils and light effects made for this game. Rendered with three.js (MIT).</span>`));
  },
};
let drawRun = 0;
function draw() { drawRun++; PANELS[current]?.(); }
export const redrawSheet = () => current && draw();
