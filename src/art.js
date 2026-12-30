// Card faces, card backs and wrapper prints, laid out from the paintings and creatures in assets/art.
import { RARITIES, TIERS, SET_BY_ID } from './data.js';

export const W = 500, H = 700;
const { min, max, PI, round, floor, cos, sin } = Math;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const alpha = (h, a) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`;
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const seeded = str => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };

// ---- loading ---------------------------------------------------------------
export const ART = {}; const loading = {};
const decode = async b => { const i = new Image(); i.src = 'data:image/webp;base64,' + b; await i.decode(); return i; };
/** Pictures arrive as script files, because a page opened straight from disk may not read image files into WebGL. */
export function loadArt(id) {
  return loading[id] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = `assets/art/${id}.js`; s.onload = ok; s.onerror = no; document.head.append(s); }).then(async () => {
    const raw = window.CRINKLE_ART[id], o = {}; for (const k in raw) o[k] = await (Array.isArray(raw[k]) ? Promise.all(raw[k].map(decode)) : decode(raw[k])); delete window.CRINKLE_ART[id]; ART[id] = o; return o;
  });
}

// ---- small drawing helpers -------------------------------------------------
/** Draws `img` so that it covers the box. fx, fy pick which part stays visible (0 to 1). */
function cover(g, img, x, y, w, h, fx = 0.5, fy = 0.5, zoom = 1, flip = false) {
  const k = max(w / img.width, h / img.height) * zoom, sw = w / k, sh = h / k; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (flip) { g.translate(2 * x + w, 0); g.scale(-1, 1); } g.drawImage(img, (img.width - sw) * fx, (img.height - sh) * fy, sw, sh, x, y, w, h); g.restore();
}
export function fitText(g, text, maxW, size, font = 'Sovngarde') { do { g.font = `${size}px ${font}`; size -= 1; } while (g.measureText(text).width > maxW && size > 8); return size + 1; }
function wrap(g, text, w) { const out = ['']; for (const word of text.split(' ')) { const t = out.at(-1) ? out.at(-1) + ' ' + word : word; if (g.measureText(t).width > w && out.at(-1)) out.push(word); else out[out.length - 1] = t; } return out; }

// Rarity marks, as printed on the card: disc, lozenge, then one to five stars, then an eclipse.
const starD = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + (x + cos(a) * q).toFixed(2) + ' ' + (y + sin(a) * q).toFixed(2); } return d + 'Z'; };
const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
function markPath(R, r) {
  if (R === 0) return [disc(r, r, r * 0.62), 2 * r]; if (R === 1) return [`M${r} ${r * 0.1}L${r * 1.8} ${r}L${r} ${r * 1.9}L${r * 0.2} ${r}Z`, 2 * r];
  if (R === 7) return [disc(r * 1.1, r, r) + disc(r * 1.4, r * 0.9, r * 0.66), 2.2 * r];
  let d = ''; for (let i = 0; i < R - 1; i++) d += starD(r + i * r * 2.05, r, r); return [d, 2 * r + (R - 2) * r * 2.05];
}
export const markSvg = (R, r = 8) => { const [d, w] = markPath(R, r); return `<svg class="mark" width="${w}" height="${2 * r}" viewBox="0 0 ${w} ${2 * r}" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>`; };
/** ax: 0 left, 0.5 centre, 1 right. */
function marks(g, R, x, y, r, col, ax = 0) { const [d, w] = markPath(R, r); g.save(); g.translate(x - w * ax, y - r); g.fillStyle = col; g.fill(new Path2D(d), 'evenodd'); g.restore(); return w; }
const markCol = R => R === 7 ? '#ffffff' : RARITIES[R].color;

// ---- cards -----------------------------------------------------------------
export const fullArt = card => card.rarity >= 3;
const PANEL = 470; // top of the text panel on framed cards
function scene(g, card) {
  const r = seeded(card.id), art = ART[card.set], full = fullArt(card), img = art.land[full && card.rarity > 4 ? card.n % 2 : floor(r() * art.land.length)], h = full ? H : PANEL + 30, fx = 0.12 + r() * 0.76, flip = r() < 0.5;
  cover(g, img, 0, 0, W, H, fx, 0.5); cover(g, img, 0, 0, W, h, fx, 0.55, full ? 1.02 : 1.12, flip);
  const q = g.createRadialGradient(250, h * 0.5, 20, 250, h * 0.5, 330); q.addColorStop(0, 'rgba(255,250,235,.5)'); q.addColorStop(1, 'rgba(255,250,235,0)'); g.globalCompositeOperation = 'soft-light'; g.fillStyle = q; g.fillRect(0, 0, W, H); // light around the creature
  g.globalCompositeOperation = 'multiply'; const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(60,60,80,.28)'); v.addColorStop(0.35, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(90,85,95,.22)'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
}
function creature(g, card) {
  const img = ART[card.set].mon[card.n - 1], R = card.rarity, full = fullArt(card), [bw, bh, cap, base] = full ? (R > 3 ? [600, 500, 1.75, 562] : [520, 455, 1.65, 545]) : [456, 412, 2, 466];
  const k = min(bw / img.width, bh / img.height, cap), w = img.width * k, h = img.height * k; g.imageSmoothingQuality = 'high'; g.drawImage(img, 250 - w / 2, base - h - max(0, (base - 60 - h) * 0.22), w, h);
}
function print(g, card) {
  const R = card.rarity, set = SET_BY_ID[card.set], col = markCol(R), full = fullArt(card), foot = (y, c, x) => { g.font = '15px SovngardeLight'; g.fillStyle = c; g.textAlign = 'left'; g.fillText('Illus. Aekashics, Ombremonde', x, y); g.textAlign = 'right'; g.fillText(`${set.name}  ${card.n}/24`, W - x, y); };
  g.textBaseline = 'alphabetic';
  if (!full) { // printed on pale stock, tinted by the set
    const pale = mix(set.lit, '#ffffff', 0.66), dark = mix(set.deep, '#000000', 0.15), rc = mix(col, set.deep, 0.22);
    g.beginPath(); g.rect(0, 0, W, H); g.roundRect(17, 17, 466, PANEL - 17, [13, 13, 0, 0]); g.fillStyle = pale; g.fill('evenodd');
    g.fillStyle = rc; g.fillRect(17, PANEL, 466, 5);
    g.fillStyle = dark; g.textAlign = 'left'; const s = fitText(g, card.name, 436, 52); g.fillText(card.name, 32, 508 + s * 0.32);
    g.font = '24px SovngardeLight'; g.fillStyle = alpha(dark, 0.75); g.fillText(card.type, 32, 556); marks(g, R, 468, 548, 13, rc, 1);
    g.font = '29px SovngardeLight'; g.fillStyle = dark; wrap(g, card.flavor, 436).forEach((l, i) => g.fillText(l, 32, 601 + i * 32)); foot(682, alpha(dark, 0.6), 32);
    return;
  }
  const q = g.createLinearGradient(0, 400, 0, H); q.addColorStop(0, alpha(set.deep, 0)); q.addColorStop(0.45, alpha(set.deep, 0.78)); q.addColorStop(1, alpha(set.deep, 0.97)); g.fillStyle = q; g.fillRect(0, 400, W, 300);
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = alpha(set.deep, 0.9); g.shadowBlur = 14; const s = fitText(g, card.name, 420, R > 3 ? 54 : 48); g.fillText(card.name, 250, 560); g.shadowBlur = 0;
  g.font = '21px SovngardeLight'; const tw = g.measureText(card.type).width; marks(g, R, 250 - tw / 2 - 12, 583, 10, col, 1); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(card.type, 250, 590);
  g.font = '23px SovngardeLight'; g.fillStyle = '#fff'; wrap(g, card.flavor, 420).forEach((l, i) => g.fillText(l, 250, 623 + i * 25)); foot(678, 'rgba(255,255,255,.62)', 34);
}
/** The three layers of a card, each `w` pixels wide. Needs loadArt(card.set) first. */
export function cardLayers(card, w = 500) {
  const k = w / W, out = {}; for (const [name, fn] of [['bg', scene], ['sub', creature], ['print', print]]) { const cv = canvas(w, round(H * k)), g = cv.getContext('2d'); g.scale(k, k); fn(g, card); out[name] = cv; } return out;
}
/** Flattened card for the binder. `unknown` only shows the outline of the creature. */
export function cardThumb(card, w = 220, unknown = false) {
  const h = round(w * 1.4), cv = canvas(w, h), g = cv.getContext('2d'), set = SET_BY_ID[card.set]; g.beginPath(); g.roundRect(0, 0, w, h, w * 0.055); g.clip(); g.save(); g.scale(w / W, w / W);
  if (unknown) {
    g.fillStyle = 'rgba(0,0,0,.26)'; g.fillRect(0, 0, W, H); const s = canvas(W, H), q = s.getContext('2d'); creature(q, card); q.globalCompositeOperation = 'source-in'; q.fillStyle = alpha(set.lit, 0.13); q.fillRect(0, 0, W, H); g.drawImage(s, 0, 40);
    marks(g, card.rarity, 250, 610, 17, alpha(markCol(card.rarity), 0.85), 0.5); g.restore(); return cv;
  }
  scene(g, card); if (fullArt(card)) { creature(g, card); print(g, card); g.strokeStyle = card.rarity === 7 ? '#cfeef5' : markCol(card.rarity); g.lineWidth = 22; g.beginPath(); g.roundRect(0, 0, W, H, 27); g.stroke(); } else { print(g, card); creature(g, card); }
  g.restore(); return cv;
}
export function cardBack(set, w = 500) {
  const cv = canvas(w, round(w * 1.4)), g = cv.getContext('2d'), art = ART[set.id], m = ART.core.medal; g.scale(w / W, w / W); cover(g, art.land[0], 0, 0, W, H, 0.5, 0.5);
  g.globalCompositeOperation = 'color'; g.fillStyle = set.deep; g.globalAlpha = 0.65; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.fillStyle = '#8d8d96'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  g.lineWidth = 34; g.strokeStyle = set.deep; g.strokeRect(0, 0, W, H); g.lineWidth = 2; g.strokeStyle = alpha(set.lit, 0.75); g.beginPath(); g.roundRect(28, 28, 444, 644, 12); g.stroke();
  const k = 500 / m.height; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 20; g.drawImage(m, 250 - m.width * k / 2, 48, m.width * k, 500); g.shadowBlur = 0;
  g.textAlign = 'center'; g.fillStyle = set.lit; g.font = '70px Sovngarde'; g.fillText('Crinkle', 250, 604); g.font = '23px SovngardeLight'; g.globalAlpha = 0.8; g.fillText(set.name, 250, 636);
  return cv;
}

// ---- wrappers --------------------------------------------------------------
const FEATURE = [17, 18, 19, 21, 23]; // which card's creature is printed on each wrapper
const RAMP = { 2: [[46, 20, 2], [214, 138, 28], [255, 236, 170]], 4: [[8, 5, 16], [44, 30, 74], [190, 160, 235]] };
/** Wrapper print. Alpha is a mask: bare foil shows through wherever the print is thin. */
export function packLabel(set, tier, cards, w = 600) {
  const h = round(w * 1.5), cv = canvas(w, h), g = cv.getContext('2d'), k = w / 600, art = ART[set.id], img = art.mon[FEATURE[tier]];
  cover(g, art.land[0], 0, 0, w, h, 0.5, 0.5);
  if (tier) {
    const d = g.getImageData(0, 0, w, h), p = d.data, ramp = RAMP[tier], thin = [0, 0.75, 0.6, 0.8, 0.7][tier];
    for (let i = 0; i < p.length; i += 4) {
      const l = (p[i] * 0.3 + p[i + 1] * 0.55 + p[i + 2] * 0.15) / 255, q = min(1, max(0, (l - 0.28) / 0.5));
      if (ramp) { const t = min(1, l * 1.35), a = t < 0.5 ? 0 : 1, f = t * 2 - a; for (let j = 0; j < 3; j++) p[i + j] = ramp[a][j] + (ramp[a + 1][j] - ramp[a][j]) * f; }
      p[i + 3] = 255 * (1 - thin * q);
    }
    g.putImageData(d, 0, 0);
  }
  g.scale(k, k); let q = g.createLinearGradient(0, 60, 0, 330); q.addColorStop(0, alpha(set.deep, 0.86)); q.addColorStop(1, alpha(set.deep, 0)); g.fillStyle = q; g.fillRect(0, 0, 600, 330);
  q = g.createLinearGradient(0, 640, 0, 840); q.addColorStop(0, alpha(set.deep, 0)); q.addColorStop(1, alpha(set.deep, 0.92)); g.fillStyle = q; g.fillRect(0, 640, 600, 260);
  const s = min(620 / img.width, 500 / img.height, 1.9), iw = img.width * s, ih = img.height * s; g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 26 * k; g.shadowOffsetY = 12 * k; g.drawImage(img, 300 - iw / 2, 760 - ih - max(0, (470 - ih) * 0.4), iw, ih); g.restore();
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '27px SovngardeLight'; g.globalAlpha = 0.85; g.fillText('Crinkle', 300, 128); g.globalAlpha = 1; g.shadowColor = alpha(set.deep, 0.9); g.shadowBlur = 16 * k; const fs = fitText(g, set.name, 500, 92); g.fillText(set.name, 300, 140 + fs * 0.82); g.shadowBlur = 0;
  g.font = '40px Sovngarde'; g.textAlign = 'left'; g.fillText(TIERS[tier].name, 52, 806); g.font = '25px SovngardeLight'; g.textAlign = 'right'; g.fillText(`${cards} cards`, 548, 804);
  g.clearRect(0, 0, 600, 66); g.clearRect(0, 834, 600, 66); // bare crimps
  return cv;
}
const METAL = [['#f2f0ec', '#cfccc6'], ['#f4f7fb', '#8d99ab'], ['#ffe9a6', '#b9761a'], ['#ffd9f3', '#9fd8ff'], ['#3a2a5c', '#0c0716']];
const minis = new Map();
/** Small flat picture of a wrapper, for the shelf and for rewards. */
export function packMini(set, tier) {
  const key = set.id + tier; if (minis.has(key)) return minis.get(key);
  const w = 168, h = 252, cv = canvas(w, h), g = cv.getContext('2d'), q = g.createLinearGradient(0, 0, w, h * 0.6); METAL[tier].concat(METAL[tier]).forEach((c, i) => q.addColorStop(i / 3, c));
  g.beginPath(); for (let i = 0; i <= 24; i++) g.lineTo(i / 24 * w, i % 2 ? 0 : 4); for (let i = 24; i >= 0; i--) g.lineTo(i / 24 * w, i % 2 ? h : h - 4); g.clip(); g.fillStyle = q; g.fillRect(0, 0, w, h); g.drawImage(packLabel(set, tier, TIERS[tier].cards, 336), 0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,.16)'; for (let x = 0; x < w; x += 4) { g.fillRect(x, 0, 1.5, 18); g.fillRect(x, h - 18, 1.5, 18); }
  const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, 'rgba(0,0,0,.3)'); l.addColorStop(0.12, 'rgba(255,255,255,.2)'); l.addColorStop(0.3, 'rgba(255,255,255,0)'); l.addColorStop(0.85, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  const url = cv.toDataURL('image/webp', 0.85); minis.set(key, url); return url;
}
export function paintingChip(set, w = 132, h = 88) { const cv = canvas(w, h); cover(cv.getContext('2d'), ART[set.id].land[0], 0, 0, w, h, 0.5, 0.6); return cv; }
