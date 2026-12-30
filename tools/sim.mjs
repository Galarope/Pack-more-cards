// Plays the economy with a simple greedy player and prints the pacing. Run: npm test
import * as G from '../src/game.js';
import { SETS, TIERS, UPGRADES, GOALS, CARDS, COUNTS } from '../src/data.js';
const bad = SETS.filter(s => s.cards.length !== COUNTS.reduce((a, b) => a + b));
if (bad.length || new Set(CARDS.map(c => c.id)).size !== 144) throw Error('card list is wrong: ' + bad.map(s => s.id + s.cards.length));
let s = 7; G.rng.next = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (let t = 0; t < 5; t++) { const w = G.rarityWeights(t), sum = w.reduce((a, b) => a + b); console.log(TIERS[t].name.padEnd(6), w.map(x => (100 * x / sum).toFixed(2).padStart(6)).join(' '), '| finishes', G.finishChances(t).map(x => (100 * x).toFixed(1)).join(' ')); }
{ const n = Array(8).fill(0), N = 40000; for (let i = 0; i < N; i++) { G.reset(); for (const p of G.openPack('grn', 0, 1, false).pulls) n[p.card.rarity]++; } console.log('paper pack, cards per 1000 packs:', n.map(x => (x / N * 1000).toFixed(1)).join(' ')); G.reset(); }
const S = G.S, marks = new Set([1, 5, 10, 25, 50, 100, 200, 400, 800, 1500, 3000]);
let opens = 0;
while (opens < 3000) {
  opens++;
  for (const g of GOALS) G.claimGoal(g);
  const up = UPGRADES.filter(u => u.id !== 'bulk' && S.up[u.id] < u.max).sort((a, b) => G.upgradeCost(a) - G.upgradeCost(b))[0];
  if (up) G.buyUpgrade(up);
  const open = SETS.filter(x => G.setUnlocked(x)).sort((a, b) => G.foundIn(a) - G.foundIn(b))[0];
  let tier = 0; for (let t = 4; t > 0; t--) if (S.stash[t] || (S.level >= TIERS[t].level && S.glint > TIERS[t].cost * 2)) { tier = t; break; }
  const before = S.glint; const r = G.openPack(open.id, tier, 1, G.rng.next() < 1 / 14);
  if (!r || S.glint < 0 || Number.isNaN(S.glint)) throw Error('economy broke');
  if (marks.has(opens)) console.log(`#${opens} lvl ${S.level} glint ${S.glint} earned ${S.earned} found ${G.stat('found')}/144 prints ${G.stat('prints')}/864 up ${Object.values(S.up).join('/')} L${S.r[4]} M${S.r[5]} D${S.r[6]} I${S.r[7]} stash ${S.stash}`);
}
for (const maxed of [0, 1]) { const ev = TIERS.map((T, t) => { let e = 0; for (let i = 0; i < 4000; i++) { G.reset(); G.S.glint = 1e9; if (maxed) for (const u of UPGRADES) if (!['bulk', 'heat'].includes(u.id)) G.S.up[u.id] = u.max; for (const c of CARDS) G.S.own[c.id] = [1, 1, 1, 1, 1, 1]; e += G.openPack('grn', t, 1, false).total; } return `${T.name} ${Math.round(e / 4000)}/${T.cost}`; }); console.log(maxed ? 'EV vs cost, all upgrades:' : 'EV vs cost, no upgrades:', ev.join('  ')); }
