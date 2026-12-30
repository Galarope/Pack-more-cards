// Sound effects come from assets/sfx.js (base64 MP3) and music from three OGG tracks. Works from file://.
import { S } from './game.js';

let ctx, out; const buf = {};
const TRACKS = ['assets/music/05 - Funk Background.ogg', 'assets/music/01 - Dance Nu Disco.ogg', 'assets/music/07 - Disco Boogie.ogg'];
let music, track = 0, duck = 1, duckTo = 1, rate = 1, rateTo = 1;

/** Decodes every clip in the background while the shelf is showing, a few milliseconds at a time. */
export async function preload() {
  prepare();
  const off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
  for (const [k, b64] of Object.entries(window.CRINKLE_SFX || {})) {
    try {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const b = await off.decodeAudioData(u.buffer), d = b.getChannelData(0);
      let s = 0; while (s < d.length && Math.abs(d[s]) < 0.012) s++; // skip encoder delay so taps feel instant
      buf[k] = [b, Math.max(0, s / b.sampleRate - 0.003)];
    } catch { /* one bad clip should not silence the rest */ }
    await new Promise(r => setTimeout(r));
  }
}
/** Opening the audio device takes about 50 ms, so it happens while loading. It stays silent until start(). */
function prepare() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.release.value = 0.18;
  out = ctx.createGain(); out.connect(comp); comp.connect(ctx.destination);
}
let started = false;
/** Browsers only allow sound after a first click or key press. */
export function start() {
  prepare(); if (ctx.state === 'suspended') ctx.resume();
  if (!started) { started = true; playTrack(); }
}

export function play(name, vol = 1, speed = 1, delay = 0) {
  if (!ctx || !S.opt.sfx) return;
  if (Array.isArray(name)) name = name[Math.floor(Math.random() * name.length)];
  const b = buf[name]; if (!b) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b[0]; s.playbackRate.value = speed; g.gain.value = vol * S.opt.sfx; s.connect(g); g.connect(out);
  s.start(ctx.currentTime + delay, b[1]); return { stop: (t = 0.08) => { g.gain.setTargetAtTime(0, ctx.currentTime, t / 3); s.stop(ctx.currentTime + t * 2); } };
}
const many = (n, k) => Array.from({ length: k }, (_, i) => n + (i + 1));
export const sfx = {
  hover: () => play(['ui_hover_01', 'ui_hover_02', 'ui_hover_03'], 0.22, 0.95 + Math.random() * 0.15),
  click: () => play(['ui_click_01', 'ui_click_02', 'ui_click_03'], 0.55),
  open: () => play('ui_panel_open_01', 0.5), close: () => play('ui_panel_close_01', 0.45),
  deny: () => play('synth_error', 0.4, 1.2), buy: () => { play('coin_collect', 0.5); play('pop_2', 0.5); }, on: () => play('toggle_on', 0.5), off: () => play('toggle_off', 0.5),
  swap: () => { play(['whoosh_1', 'whoosh_2'], 0.3, 1.1); play(['paper_move', 'clothing_1'], 0.4, 1.2, 0.04); },
  land: () => { play('impact_1', 0.22, 1.6); play('paper_scrunch', 0.3, 1.3); },
  crinkle: () => play(['paper_scrunch', 'grind_chips_01', 'clothing_1'], 0.3, 1.1 + Math.random() * 0.3),
  tearTick: () => play(['paper_tear_1', 'paper_tear_2', 'cardboard_tear'], 0.28, 1.2 + Math.random() * 0.4),
  tear: () => { play(['paper_tear_1', 'paper_tear_2'], 0.85, 1.05); play('cardboard_tear', 0.45, 1.3); play('grind_chips_01', 0.35, 1.4); },
  rise: () => { play(['card_fan', 'card_fan_2'], 0.7); play('card_shuffle_01', 0.5, 1.1, 0.06); },
  deal: () => play([...many('card_draw_', 3), 'card_pickup_01', 'card_pickup_04', 'card_pickup_07'], 0.5, 0.95 + Math.random() * 0.15),
  flip: i => { play(['card_play_01', 'card_play_02', 'card_play_03', 'card_play_04'], 0.6, 1.1); play('match_xylophone_' + Math.min(10, i + 1), 0.34); },
  shine: () => play('magic_snap_0' + (Math.random() < 0.5 ? 1 : 2), 0.35, 1.15),
  hush: () => { play('record_scratch', 0.35, 0.8); play('impact_2', 0.5, 0.8); },
  crack: k => { play('match_synth_' + Math.min(10, k * 2), 0.6); play(['glass_smash_01', 'glass_smash_03'], 0.16 + k * 0.05, 1.35 - k * 0.05); play('impact_' + (1 + k % 4), 0.35 + k * 0.08, 1.15); },
  burst: t => {
    play('impact_3', 0.95, 0.9); play('impact_4', 0.7, 0.7); play('glass_smash_01', 0.4, 0.9); play('match_synth_10', 0.5, 1, 0.05);
    if (t === 3) play('magic_link_01', 0.6, 1, 0.1);
    if (t === 4) { play('brass_positive_long', 0.55, 1, 0.15); play('magic_chain_01', 0.5, 1, 0.1); }
    if (t === 5) { play('brass_level_complete', 0.55, 1, 0.2); play('magic_gain_01', 0.6, 1, 0.1); }
    if (t === 6) { play('harpsichord_level_complete', 0.6, 1, 0.25); play('magic_gain_03', 0.7, 1, 0.1); play('applause', 0.4, 1, 0.6); }
    if (t === 7) { play('vibraphone_level_complete', 0.6, 1, 0.3); play('brass_level_complete', 0.35, 1, 0.3); play('magic_gain_01', 0.7, 0.8, 0.1); play('applause', 0.6, 1, 0.5); play('impact_1', 0.9, 0.5, 0.4); }
  },
  glint: () => play(['coins_gather_quick', 'chips_gather'], 0.35, 1.1), total: () => play('coins_gather_medium', 0.5),
  level: () => { play('steel_drums_positive_long', 0.55); play('power_up_2', 0.25, 1, 0.1); }, unlock: () => play('steel_drums_level_complete', 0.55), reward: () => { play('gem_collect', 0.5); play('chips_stack_2', 0.4, 1, 0.1); },
  hot: () => { play('light_match', 0.7); play('fire_lighting', 0.6, 0.9, 0.35); }, god: () => { play('music_box_chime_positive', 0.6); play('buff_gain_01', 0.6, 1, 0.2); play('applause', 0.35, 1, 0.5); }, lucky: () => play('buff_gain_01', 0.35, 1.2),
};

function playTrack() {
  music = new Audio(TRACKS[track]); music.preservesPitch = false; music.volume = 0; music.addEventListener('ended', () => { track = (track + 1) % TRACKS.length; playTrack(); });
  music.play().catch(() => {});
}
/** Record-player stop for big moments; the pitch drops with the speed. */
export function hush() { duckTo = 0; rateTo = 0.2; }
export function unhush() { duckTo = 1; rateTo = 1; if (music?.paused) music.play().catch(() => {}); }
export function tick(dt) {
  if (!music) return;
  const k = 1 - Math.exp(-dt * (rateTo < 1 ? 5 : 3.2)); duck += (duckTo - duck) * k; rate += (rateTo - rate) * k;
  music.volume = Math.max(0, Math.min(1, duck * S.opt.music * 0.7)); music.playbackRate = Math.max(0.1, rate);
}
export function pauseAll(p) { if (!ctx) return; if (p) { music?.pause(); ctx.suspend(); } else { ctx.resume(); music?.play().catch(() => {}); } }
