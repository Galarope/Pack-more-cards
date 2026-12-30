// Rules, odds, economy and saving. No rendering in here, so tools/sim.mjs can run it in Node.
import { RARITIES, FINISHES, TIERS, SETS, UPGRADES, BULK, GOALS, SET_MILESTONES, SET_BY_ID } from './data.js';

const KEY = 'crinkle.save.v2';
const fresh = () => ({
  glint: 0, xp: 0, level: 1, heat: 0, packs: 0, gods: 0, earned: 0,
  own: {},                                   // cardId -> [count per finish]
  up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])),
  stash: [0, 0, 0, 0, 0],                    // free packs by tier
  r: Array(8).fill(0), f: Array(6).fill(0),  // lifetime pulls
  goals: {}, miles: {}, best: [], set: 'grn', tier: 0, bulk: 1,
  opt: { music: 0.45, sfx: 0.8, calm: false }, seenIntro: false,
});

export let S = fresh();
export const rng = { next: Math.random };
const store = typeof localStorage === 'undefined' ? null : localStorage;

export function load() {
  try {
    const d = JSON.parse(store?.getItem(KEY) || 'null');
    if (d) { const b = fresh(); S = { ...b, ...d, up: { ...b.up, ...d.up }, opt: { ...b.opt, ...d.opt } }; }
  } catch { /* unreadable save: start fresh */ }
  return S;
}
export function save() { try { store?.setItem(KEY, JSON.stringify(S)); } catch { /* storage unavailable */ } }
export function reset() { const opt = S.opt; S = fresh(); S.opt = opt; save(); }

export const xpNeed = lvl => Math.round(60 * Math.pow(lvl, 1.85));
export const upgradeCost = u => Math.round(u.base * Math.pow(u.grow, S.up[u.id]));
export const heatMax = () => 10 - S.up.heat;
export const bulkMax = () => BULK[S.up.bulk];
export const setUnlocked = s => S.level >= s.level;
export const tierUnlocked = t => S.level >= t.level || S.stash[TIERS.indexOf(t)] > 0;
export const foundIn = s => s.cards.filter(c => S.own[c.id]).length;
export const bestFinish = id => { const o = S.own[id]; if (!o) return -1; for (let i = 5; i >= 0; i--) if (o[i]) return i; return -1; };
export const hype = p => Math.max(p.card.rarity, FINISHES[p.finish].tier);
export const cardValue = p => RARITIES[p.card.rarity].value * FINISHES[p.finish].mult;

export function stat(k) {
  if (k === 'found') return Object.keys(S.own).length;
  if (k === 'prints') return Object.values(S.own).reduce((a, o) => a + o.filter(Boolean).length, 0);
  if (/^r\d$/.test(k)) return S.r[+k[1]];
  if (/^f\d$/.test(k)) return S.f[+k[1]];
  return S[k];
}

export function rarityWeights(tier, lucky = 1, floor = 0) {
  // The guaranteed slot leans on luck far less, or top packs would print Impossibles.
  const luck = Math.pow(TIERS[tier].luck * (1 + S.up.luck * 0.03) * lucky, floor ? 0.4 : 1);
  return RARITIES.map((r, i) => i < floor ? 0 : r.weight * Math.pow(luck, i * 0.42));
}
export function finishChances(tier, lucky = 1) {
  const m = TIERS[tier].shine * (1 + S.up.shine * 0.08) * lucky;
  // Rarest first, each capped so matte never disappears completely.
  const c = FINISHES.map((f, i) => i ? Math.min(f.chance * m, 0.34 / i) : 0);
  c[0] = Math.max(0, 1 - c.reduce((a, b) => a + b, 0));
  return c;
}
const roll = w => { let t = rng.next() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((t -= w[i]) < 0) return i; return 0; };
const pickOf = a => a[Math.floor(rng.next() * a.length)];

export function costOf(tier, bulk = 1) {
  return Math.max(0, bulk - S.stash[tier]) * TIERS[tier].cost;
}

/** Opens packs and applies every reward straight away, so closing the tab mid-reveal never loses a card. */
export function openPack(setId, tier, bulk, lucky) {
  const cost = costOf(tier, bulk);
  if (cost > S.glint) return null;
  const free = Math.min(bulk, S.stash[tier]);
  if (TIERS[tier].cost) S.stash[tier] -= free;
  S.glint -= cost;

  const set = SET_BY_ID[setId];
  const luckMult = lucky ? 3 : 1;
  const pulls = []; let god = false, hot = false, shownTier = tier;
  for (let k = 0; k < bulk; k++) {
    let t = tier;
    S.heat++;
    if (S.heat >= heatMax()) { S.heat = 0; hot = true; t = Math.min(4, tier + 1); shownTier = Math.max(shownTier, t); }
    const T = TIERS[t], isGod = rng.next() < (1 / 400) * (1 + S.up.god * 0.5) * (t ? 1.5 : 1);
    if (isGod) { god = true; S.gods++; }
    const n = T.cards + S.up.fat;
    for (let i = 0; i < n; i++) {
      const floor = isGod ? 3 : i === n - 1 ? T.floor : 0;
      const rarity = roll(rarityWeights(t, luckMult, floor));
      const finish = roll(finishChances(t, luckMult * (isGod ? 3 : 1)));
      pulls.push({ card: pickOf(set.cards.filter(c => c.rarity === rarity)), finish });
    }
    S.packs++;
  }

  let total = 0, xp = 0;
  for (const p of pulls) {
    const o = S.own[p.card.id] ||= [0, 0, 0, 0, 0, 0];
    p.newCard = o.every(x => !x); p.isNew = !o[p.finish]; o[p.finish]++;
    p.glint = Math.round(cardValue(p) * (1 + S.up.glint * 0.05) * (p.isNew ? 2 : 1));
    total += p.glint;
    xp += (4 + p.card.rarity * 4 + p.finish * 5) * (p.newCard ? 3 : p.isNew ? 2 : 1);
    S.r[p.card.rarity]++; S.f[p.finish]++;
    if (hype(p) >= 3) S.best.push({ id: p.card.id, f: p.finish, v: cardValue(p) });
  }
  S.best = S.best.sort((a, b) => b.v - a.v).filter((b, i, a) => a.findIndex(x => x.id === b.id && x.f === b.f) === i).slice(0, 8);
  S.glint += total; S.earned += total;

  const events = addXp(xp);
  for (const m of SET_MILESTONES) {
    const k = setId + m.at;
    if (!S.miles[k] && foundIn(set) >= m.at) { S.miles[k] = 1; S.stash[m.tier] += m.n; events.push({ type: 'mile', set, at: m.at, tier: m.tier, n: m.n }); }
  }
  save();
  pulls.sort((a, b) => hype(a) - hype(b) || cardValue(a) - cardValue(b));
  return { pulls, god, hot, lucky, tier: shownTier, total, events };
}

function addXp(xp) {
  const ev = []; S.xp += xp;
  while (S.xp >= xpNeed(S.level)) {
    S.xp -= xpNeed(S.level); S.level++;
    const tier = S.level % 10 === 0 ? 3 : S.level % 5 === 0 ? 2 : 1;
    S.stash[tier]++;
    ev.push({ type: 'level', level: S.level, tier, sets: SETS.filter(s => s.level === S.level), tiers: TIERS.filter(t => t.level === S.level) });
  }
  return ev;
}

export const goalReady = g => !S.goals[g.id] && stat(g.stat) >= g.need;
export function claimGoal(g) { if (!goalReady(g)) return false; S.goals[g.id] = 1; S.stash[g.tier] += g.n; save(); return true; }
export function buyUpgrade(u) {
  const c = upgradeCost(u);
  if (S.up[u.id] >= u.max || S.glint < c) return false;
  S.glint -= c; S.up[u.id]++;
  if (u.id === 'bulk') S.bulk = bulkMax();
  save(); return true;
}
