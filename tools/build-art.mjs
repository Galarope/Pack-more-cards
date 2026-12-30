// Packs the itch.io artwork used by the cards into assets/art/*.js, so the game also works from file://.
// Usage: node tools/build-art.mjs <folder with the Frontview battlers> <folder with the landscape jpgs>
import sharp from 'sharp'; import fs from 'fs'; import path from 'path'; import { SETS } from '../src/data.js';
const [mon, land] = process.argv.slice(2), out = 'assets/art'; fs.mkdirSync(out, { recursive: true });
const b64 = b => b.toString('base64');

/** The battlers stand on a solid black ellipse. Thick black areas near the feet become a see-through shadow; thin black outlines stay. */
const KEEP = new Set(['Undead Wolf']), LOW = new Set(['Secondary Elementals Time Elemental']); // black bodies: leave alone, or only fade the very bottom
async function sprite(name, side = 620) {
  const { data, info } = await sharp(path.join(mon, name + '.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info, black = new Uint8Array(w * h), r = 3; let y0 = Math.floor(h * 0.62);
  if (LOW.has(name)) { let b = h - 1; while (b && !data.subarray(b * w * 4, (b + 1) * w * 4).some((v, i) => i % 4 === 3 && v > 200)) b--; y0 = b - Math.floor(h * 0.06); }
  for (let i = 0; i < w * h; i++) black[i] = data[i * 4 + 3] > 200 && data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2] < 6 ? 1 : 0;
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 1 : black[y * w + x], core = new Uint8Array(w * h);
  for (let y = y0; y < h; y++) for (let x = 0; x < w; x++) { let ok = black[y * w + x]; for (let dy = -r; ok && dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!at(x + dx, y + dy)) { ok = 0; break; } core[y * w + x] = ok; }
  // Follow each row of solid black outwards from those areas, so the thin tips of the ellipse fade too.
  if (!KEEP.has(name)) {
    const sh = new Uint8Array(core), row = (y, from) => { let grew = false; for (let x = 0; x < w;) { if (!black[y * w + x]) { x++; continue; } let e = x, hit = 0, todo = 0; while (e < w && black[y * w + e]) { hit += sh[from * w + e]; todo += !sh[y * w + e]; e++; } if (todo && hit > (e - x) * 0.12 && e - x > 6) { sh.fill(1, y * w + x, y * w + e); grew = true; } x = e; } return grew; };
    for (let k = 0; k < 6; k++) { for (let y = y0; y < h; y++) row(y, y); for (let y = y0 + 1; y < h; y++) row(y, y - 1); for (let y = h - 2; y >= y0; y--) row(y, y + 1); }
    const near = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && sh[Y * w + X]) return true; } return false; };
    for (let y = y0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (data[i + 3] && data[i] + data[i + 1] + data[i + 2] < 24 && near(x, y)) data[i + 3] = Math.round(data[i + 3] * 0.42); }
  }
  return b64(await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).resize({ width: side, height: side, fit: 'inside', withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 90 }).toBuffer());
}
const paint = (name, main) => sharp(path.join(land, name + '.jpg')).resize(main ? { width: 1600 } : { height: 860, withoutEnlargement: true }).webp({ quality: main ? 80 : 76 }).toBuffer().then(b64);

let total = 0; const write = (f, o) => { const s = `(window.CRINKLE_ART||={}).${f}=${JSON.stringify(o)};`; total += s.length; fs.writeFileSync(`${out}/${f}.js`, s); console.log(f, (s.length / 1e6).toFixed(2) + ' MB'); };
for (const s of SETS) write(s.id, { land: await Promise.all(s.land.map((n, i) => paint(n, !i))), mon: await Promise.all(s.cards.map(c => sprite(c.art))) });
write('core', { medal: await sprite('Light Creatures Throne'), shard: b64(await sharp(await sharp(path.join(mon, 'Arcane Crystal.png')).extract({ left: 0, top: 0, width: 214, height: 236 }).png().toBuffer()).trim({ threshold: 60 }).resize({ height: 160 }).webp({ quality: 90 }).toBuffer()) });
console.log('total', (total / 1e6).toFixed(1) + ' MB');
