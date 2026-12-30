// Packs the chosen sound effects into assets/sfx.js (base64 MP3) so the game runs from a double-clicked index.html.
// Usage: node tools/build-audio.mjs <folder holding the unpacked itch.io packs: alch/ ci/ imp/>
import fs from 'fs'; import path from 'path';
import { Mp3Encoder } from '@breezystack/lamejs';
const root = process.argv[2];
const pick = {
  ci: `card_draw_1 card_draw_2 card_draw_3 card_fan card_fan_2 chips_gather chips_gather_2 chips_stack_2 coins_gather_quick coins_gather_medium
   coin_collect gem_collect match_synth_1 match_synth_2 match_synth_3 match_synth_4 match_synth_5 match_synth_6 match_synth_7 match_synth_8 match_synth_9 match_synth_10_MAX
   match_xylophone_1 match_xylophone_2 match_xylophone_3 match_xylophone_4 match_xylophone_5 match_xylophone_6 match_xylophone_7 match_xylophone_8 match_xylophone_9 match_xylophone_10_MAX
   cardboard_tear paper_scrunch paper_tear_1 paper_tear_2 clothing_1 paper_move glass_ping_big brass_chime_positive brass_positive_long brass_level_complete
   steel_drums_positive_long steel_drums_level_complete vibraphone_level_complete harpsichord_level_complete music_box_chime_positive applause light_match fire_lighting record_scratch
   whoosh_1 whoosh_2 pop_1 pop_2 pop_3 synth_error power_up_2 toggle_on toggle_off`,
  alch: `ui_click_01 ui_click_02 ui_click_03 ui_hover_01 ui_hover_02 ui_hover_03 ui_panel_open_01 ui_panel_close_01 grind_chips_01 card_play_01 card_play_02 card_play_03 card_play_04
   card_pickup_01 card_pickup_04 card_pickup_07 card_shuffle_01 glass_smash_01 glass_smash_03 magic_snap_01 magic_snap_02 magic_link_01 magic_link_02 magic_chain_01 magic_gain_01 magic_gain_03 buff_gain_01`,
};
const cut = { applause: 6, grind_chips_01: 1.6 };
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const out = {};
function encode(file, maxSec) {
  const b = fs.readFileSync(file); let i = 12, ch, sr, bits, off, len;
  while (i < b.length - 8) {
    const id = b.toString('latin1', i, i + 4), n = b.readUInt32LE(i + 4);
    if (id === 'fmt ') { ch = b.readUInt16LE(i + 10); sr = b.readUInt32LE(i + 12); bits = b.readUInt16LE(i + 22); }
    if (id === 'data') { off = i + 8; len = Math.min(n, b.length - off); break; }
    i += 8 + n + (n & 1);
  }
  const bs = bits / 8; let N = Math.floor(len / (bs * ch));
  const c = Array.from({ length: ch }, () => new Float32Array(N)); let peak = 0;
  for (let k = 0; k < N; k++) for (let j = 0; j < ch; j++) {
    const v = b.readIntLE(off + (k * ch + j) * bs, bs) / 2 ** (bits - 1); c[j][k] = v; peak = Math.max(peak, Math.abs(v));
  }
  if (maxSec) N = Math.min(N, Math.floor(maxSec * sr));
  const pcm = c.map(x => Int16Array.from(x.subarray(0, N), (v, k) => v / peak * 0.85 * 32767 * (maxSec ? Math.min(1, (N - k) / (sr * 0.8)) : 1)));
  const enc = new Mp3Encoder(ch, sr, ch === 2 ? 112 : 72), parts = [];
  for (let k = 0; k < N; k += 1152) parts.push(Buffer.from(enc.encodeBuffer(...pcm.map(p => p.subarray(k, k + 1152)))));
  parts.push(Buffer.from(enc.flush()));
  return Buffer.concat(parts);
}
for (const pack in pick) {
  const files = Object.fromEntries(walk(path.join(root, pack)).map(f => [path.basename(f, '.wav'), f]));
  for (const n of pick[pack].split(/\s+/)) { if (!files[n]) throw Error('missing ' + n); out[n.replace('_MAX', '')] = encode(files[n], cut[n]).toString('base64'); }
}
// The impact pack preview uses hashed names, so take four mid-length hits.
const imp = fs.readdirSync(path.join(root, 'imp')).filter(f => f.endsWith('.mp3')).map(f => [f, fs.statSync(path.join(root, 'imp', f)).size]).filter(x => x[1] > 55e3 && x[1] < 130e3).sort((a, b) => a[1] - b[1]);
for (let k = 0; k < 4; k++) { const f = imp[Math.floor((k + 0.5) * imp.length / 4)]; out['impact_' + (k + 1)] = fs.readFileSync(path.join(root, 'imp', f[0])).toString('base64'); console.log('impact', k + 1, f); }
fs.writeFileSync('assets/sfx.js', 'window.CRINKLE_SFX=' + JSON.stringify(out) + ';');
console.log(Object.keys(out).length, 'sounds', (fs.statSync('assets/sfx.js').size / 1e6).toFixed(2) + ' MB');
