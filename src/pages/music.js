import * as THREE from 'three';
import { Stage, fontReady, scroll, reduced, lightTent, canvasTexture, texture, letters, asset, $, $$ } from '../core/stage.js';
import { seg, hold, track, lerp, clamp } from '../core/math.js';
import { pluck, audio, OPEN } from '../core/pluck.js';
import { makeGuitar, makeElectric } from '../models/guitar.js';
import { makeMic, makePedals, makeMonitor, makeRoom } from '../models/studio.js';
import { std, metal, tube, cyl, box, mesh } from '../models/parts.js';

await fontReady('italic 500 40px "Bodoni Moda Variable"');

const S = new Stage({ fov: 34, shadows: true, exposure: 1.0 });
const { scene } = S;
scene.environment = lightTent(S.renderer, [
  ['#ffb878', 8, [6, 2.4], [-3, 8, 4]], ['#ff9a5a', 5, [2, 9], [-9, 1, 2]], ['#ffd9b4', 3.5, [1.6, 8], [9, 2, 3]],
  ['#ffcf9f', 0.6, [9, 5], [1, 2, 12]], ['#ff7a3a', 2, [9, 1.2], [0, -7, 5]],
], 0x1d0e09);
const lampLight = new THREE.SpotLight(0xffc48c, 420, 40, 0.62, 0.7, 2);
lampLight.position.set(-5.5, 9, 9); lampLight.target.position.set(0, -0.5, 0);
lampLight.castShadow = true; lampLight.shadow.mapSize.set(2048, 2048); lampLight.shadow.bias = -0.0004; lampLight.shadow.normalBias = 0.014; lampLight.shadow.radius = 5;
Object.assign(lampLight.shadow.camera, { near: 4, far: 26 });
/** Everything is timed in screens of scrolling. The page is one screen longer than the last stop. */
const STOPS = { introduction: 0, y2017: 0.8, y2020: 1.6, channels: 2.65, performances: 3.7 };
$('[data-scene]').style.height = `${(STOPS.performances + 1) * 100}vh`;

const back = new THREE.PointLight(0xffa062, 70, 18); back.position.set(6.5, 2.5, -4.4);
const wash = new THREE.PointLight(0xffa25c, 46, 16); wash.position.set(-7.5, 3.6, -4.2);
const fill = new THREE.HemisphereLight(0xffd9b8, 0x5a2c1a, 0);
scene.add(lampLight, lampLight.target, back, wash, fill);

/* ---------- the studio --------------------------------------------------------
   The guitar on its stand is the story. Behind it the two channels hang as lit prints, and
   to the left is the corner where the recordings are played. */
const acoustic = makeGuitar(), electric = makeElectric(), mic = makeMic(), pedals = makePedals(), room = makeRoom();
const FLOOR = -4.1;
room.position.y = FLOOR + 5;
electric.position.set(3.1, -0.72, -1.9); electric.rotation.set(-0.1, -0.24, -0.03);
mic.position.set(-10.6, 1.7, 0.6); mic.rotation.set(0.12, 0.62, 0); mic.scale.setScalar(0.62);
pedals.position.set(1.5, FLOOR, 2.6); pedals.scale.setScalar(0.6); pedals.rotation.y = -0.12;
const iron = std(0x17120f, 0.45, 0.8), studio = new THREE.Group();
for (const [x, z, s] of [[0, -0.55, 1], [electric.position.x, -2.25, 0.8]]) for (const k of [-1, 1]) studio.add(
  tube([[x + k * 0.6, -3.62, z + 0.9], [x + k * 0.62, -3.68, z], [x + k * 0.5, -3.5, z - 0.5], [x, -1.4 * s, z - 1.1]], 0.045, iron),
  tube([[x + k * 0.5, -3.5, z - 0.5], [x + k * 1.1, FLOOR + 0.04, z + 0.9]], 0.045, iron), tube([[x, -1.4 * s, z - 1.1], [x + k * 0.4, FLOOR + 0.04, z - 1.9]], 0.045, iron));
// Hanging lamps: one behind the guitars, one over the listening corner.
const glowMap = canvasTexture(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 18, 128, 128, 128); r.addColorStop(0, 'rgba(255,190,120,.85)'); r.addColorStop(0.25, 'rgba(255,140,70,.3)'); r.addColorStop(1, 'rgba(255,110,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
const bulb = new THREE.MeshBasicMaterial({ color: 0 }), halo = new THREE.SpriteMaterial({ map: glowMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const lamps = [];
for (const [x, y, z] of [[1.55, 2.5, -5.2], [-14.6, 3.7, -4.6]]) {
  const lamp = new THREE.Group(), globe = mesh(new THREE.SphereGeometry(0.62, 40, 28), bulb, x, y, z), sprite = new THREE.Sprite(halo); globe.castShadow = false;
  sprite.position.set(x, y, z + 0.2); sprite.scale.setScalar(8); studio.add(lamp); lamps.push(lamp); lamp.add(globe, sprite, cyl(0.015, 6, iron, x, y + 3.6, z, { axis: 'y' }));
}
for (const [x, z, r] of [[-17.2, -4.2, 0.5], [-9.4, -4.6, -0.1]]) { const m = makeMonitor(); m.position.set(x, FLOOR, z); m.rotation.y = r; studio.add(m); }
studio.add(electric, mic, pedals, room);
scene.add(acoustic, studio);
const ACO = acoustic.userData.strings;

/* The channels. Each print hangs in the room and takes its place from the empty picture frame in
   the page's own layout, so the words always sit right beside it on any screen. */
const HANG = { wide: -3.2, tall: 1.6 };
const prints = $$('.channel').map((el, i) => {
  const g = new THREE.Group(), map = texture(el.querySelector('img').src.replace(/^.*?(?=channels\/)/, ''));
  const picture = mesh(new THREE.PlaneGeometry(1, 1), std(0xffffff, 0.62, 0, { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0 }), 0, 0, 0.032); picture.castShadow = false;
  const wood = std(0x5a3018, 0.5, 0), frame = [box(1.05, 0.026, 0.07, wood, 0, 0.513, 0), box(1.05, 0.026, 0.07, wood, 0, -0.513, 0), box(0.026, 1, 0.07, wood, -0.513, 0, 0), box(0.026, 1, 0.07, wood, 0.513, 0, 0), box(1, 1, 0.03, std(0x120805, 0.9), 0, 0, 0)];
  const wires = [-0.42, 0.42].map((x) => cyl(0.0022, 4, iron, x, 2.52, 0, { axis: 'y', seg: 6 }));
  g.add(picture, ...frame, ...wires); studio.add(g);
  const spot = new THREE.SpotLight(0xffc890, 0, 16, 0.42, 0.85, 1.6); studio.add(spot, spot.target);
  const p = { el, g, picture, spot, img: el.querySelector('img'), hover: 0, want: 0, x: 0, y: 0, z: 0, tx: 0, ty: 0 };
  const on = () => { p.want = 1; }, off = () => { p.want = 0; p.tx = p.ty = 0; };
  el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off); el.addEventListener('focus', on); el.addEventListener('blur', off);
  el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); p.tx = (e.clientX - r.left) / r.width - 0.5; p.ty = (e.clientY - r.top) / r.height - 0.5; }, { passive: true });
  return p;
});

/* ---------- strumming --------------------------------------------------------
   The strings are found by projecting them to the screen and watching for the
   pointer to cross one. They always move; they only sound once you ask. */
let sound = false;
const btn = $('#sound'), pad = $('.pin');
const setSound = (v) => { sound = v; btn.setAttribute('aria-pressed', v); btn.lastElementChild.textContent = v ? 'Strings on' : 'Hear the strings'; };
const play = (i, g = 0.42) => { ACO[i].hit(0.03); if (sound) pluck(OPEN[i], g, 0, (i - 2.5) * 0.16); };
btn.addEventListener('click', () => { setSound(!sound); if (sound) { audio(); [0, 1, 2, 3, 4, 5].forEach((i) => { pluck(OPEN[i], 0.34, i * 0.07, (i - 2.5) * 0.16); setTimeout(() => ACO[i].hit(0.035), i * 70); }); } });
const a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
let was = null;
const side = (x, y, i) => {
  const s = ACO[i];
  a3.set(s.x0, -1.39, 0.17).applyMatrix4(acoustic.matrixWorld).project(S.camera); b3.set(s.x1, 5, 0.12).applyMatrix4(acoustic.matrixWorld).project(S.camera);
  if (a3.z > 1 || b3.z > 1) { // an end is behind the lens: use the stretch in front of it
    const f = S.target.y; a3.set(lerp(s.x0, s.x1, (f + 1.39) / 6.4), f, 0.16).project(S.camera); b3.set(lerp(s.x0, s.x1, (f + 1.79) / 6.4), f + 0.4, 0.155).project(S.camera);
  }
  const r = scroll.vw / scroll.vh;
  return Math.sign((b3.x - a3.x) * r * (y - a3.y) - (b3.y - a3.y) * (x - a3.x) * r);
};
pad.addEventListener('pointermove', (e) => {
  if (scroll.y > scroll.vh * 1.9) { was = null; return; }
  const x = (e.clientX / scroll.vw) * 2 - 1, y = 1 - (e.clientY / scroll.vh) * 2;
  const now = ACO.map((_, i) => side(x, y, i));
  if (was) now.forEach((v, i) => { if (v !== was[i]) play(i, clamp(0.16 + Math.hypot(e.movementX, e.movementY) * 0.012, 0.16, 0.6)); });
  was = now;
}, { passive: true });
pad.addEventListener('pointerleave', () => { was = null; });

/* ---------- the player ------------------------------------------------------------------------
   One dialog for every recording. The film grows out of its picture in the strip; Escape, the
   button or a press outside sends it back and stops the sound. Nothing is loaded before that. */
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const box3 = $('#player'), P = { v: $('video', box3), c: $('.wave', box3), t: $('.ctl time', box3), b: $('.play', box3), screen: $('.screen', box3), deck: $('.deck', box3), peaks: [], bands: new Float32Array(6), hover: -1, from: null, at: 0 };
P.g = P.c.getContext('2d');
const say = $('.trouble', box3), EASE = 'cubic-bezier(.22,.8,.2,1)';
const toggle = () => {
  if (!P.v.paused) return P.v.pause();
  if (!P.an && self.origin !== 'null') { // route the film through an analyser, on the first press (a sandboxed page would only hear silence)
    const { ctx } = audio(); P.an = ctx.createAnalyser(); P.an.fftSize = 2048; P.an.smoothingTimeConstant = 0.72;
    ctx.createMediaElementSource(P.v).connect(P.an).connect(ctx.destination); P.spec = new Uint8Array(P.an.frequencyBinCount);
  }
  audio(); P.v.play().catch((e) => { if (e.name !== 'AbortError') state(); });
};
const state = () => { const on = !P.v.paused; box3.classList.toggle('playing', on); P.b.setAttribute('aria-label', `${on ? 'Pause' : 'Play'} ${$('#pt').textContent}`); };
for (const n of ['play', 'pause', 'ended']) P.v.addEventListener(n, state);
P.v.addEventListener('error', () => { if (box3.open && P.v.getAttribute('src')) say.textContent = 'This recording could not be loaded. Please try again later.'; });
P.b.addEventListener('click', toggle); P.v.addEventListener('click', toggle);
/** Moves the film from its picture in the strip to the middle of the screen. */
const flight = () => {
  const a = $('.still', P.from).getBoundingClientRect(), b = P.screen.getBoundingClientRect();
  return `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width}, ${a.height / b.height})`;
};
function open(a) {
  const name = a.dataset.film; P.from = a; P.at = performance.now(); P.peaks = new Array(360).fill(0.3); say.textContent = '';
  $('#pt').textContent = $('h3', a).textContent; $('#pd').textContent = $('p', a).textContent; P.c.setAttribute('aria-label', `Position in ${$('#pt').textContent}`);
  P.v.poster = $('img', a).currentSrc || $('img', a).src; P.v.src = asset(`film/${name}.mp4`); P.v.setAttribute('aria-label', $('img', a).alt);
  fetch(asset(`film/${name}.json`)).then((r) => r.json()).then((peaks) => { if (P.from === a) P.peaks = peaks; }).catch(() => {});
  box3.showModal(); a.classList.add('away');
  if (!reduced) P.screen.animate([{ transform: flight() }, { transform: 'none' }], { duration: 640, easing: EASE });
  setTimeout(() => { S.paused = box3.open; }, reduced ? 0 : 700); // the room behind is blurred now, so it can rest
  toggle();
}
let closing = false;
async function shut() {
  if (!box3.open || closing) return; closing = true; P.v.pause(); S.paused = false; box3.classList.add('closing');
  if (!reduced) await P.screen.animate([{ transform: 'none' }, { transform: flight() }], { duration: 420, easing: EASE, fill: 'forwards' }).finished.then((x) => { box3.close(); x.cancel(); }).catch(() => {});
  if (box3.open) box3.close();
  P.from.classList.remove('away'); box3.classList.remove('closing', 'playing'); P.v.removeAttribute('src'); P.v.load(); closing = false; P.from.focus({ preventScroll: true });
}
for (const a of $$('[data-film]')) a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || !box3.showModal) return; e.preventDefault(); open(a); });
box3.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
box3.addEventListener('click', (e) => { if (e.target === box3) shut(); });
box3.addEventListener('close', () => { P.v.pause(); S.paused = false; });
$('.close', box3).addEventListener('click', shut);
for (const n of ['wheel', 'touchmove']) box3.addEventListener(n, (e) => e.preventDefault(), { passive: false });
const seek = (f) => { if (P.v.duration) P.v.currentTime = clamp(f) * P.v.duration; };
const along = (e) => { const r = P.c.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
P.c.addEventListener('pointerdown', (e) => { P.drag = true; P.c.setPointerCapture(e.pointerId); seek(along(e)); });
P.c.addEventListener('pointermove', (e) => { P.hover = along(e); if (P.drag) seek(P.hover); });
for (const n of ['pointerup', 'pointercancel']) P.c.addEventListener(n, () => { P.drag = false; });
P.c.addEventListener('pointerleave', () => { P.hover = -1; });
P.c.addEventListener('keydown', (e) => { const k = { ArrowRight: 5, ArrowLeft: -5, ArrowUp: 5, ArrowDown: -5 }[e.key]; if (k) { e.preventDefault(); P.v.currentTime = clamp(P.v.currentTime + k, 0, P.v.duration || 0); } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
const EDGES = [70, 130, 230, 400, 720, 1400, 3600];
/** Bars from the actual recording. They lean with whatever is sounding near the playhead. */
function tickPlayer() {
  if (!box3.open) return;
  if (P.an && !P.v.paused) {
    P.an.getByteFrequencyData(P.spec); const hz = P.an.context.sampleRate / P.an.fftSize;
    for (let i = 0; i < 6; i++) { let m = 0; for (let k = Math.floor(EDGES[i] / hz); k <= EDGES[i + 1] / hz; k++) m = Math.max(m, P.spec[k]); P.bands[i] = Math.max(0, m / 255 - 0.32) / 0.68; }
  } else P.bands = P.bands.map((b) => b * 0.94);
  const r = P.c.getBoundingClientRect(); if (!r.width) return;
  const k = Math.min(2, devicePixelRatio), w = Math.round(r.width * k), h = Math.round(r.height * k), grow = reduced ? 1 : clamp((performance.now() - P.at - 250) / 900);
  if (P.c.width !== w || P.c.height !== h) { P.c.width = w; P.c.height = h; }
  const g = P.g, n = Math.floor(r.width / 5), f = P.v.duration ? P.v.currentTime / P.v.duration : 0, loud = (P.bands[1] + P.bands[2] + P.bands[3]) / 3;
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const x = i / n, near = Math.exp(-(((x - f) * 15) ** 2)), hov = P.hover >= 0 ? Math.exp(-(((x - P.hover) * 22) ** 2)) : 0;
    const v = (0.05 + P.peaks[Math.floor(x * P.peaks.length)] * 0.72 * clamp(grow * 1.6 - x * 0.6)) * (1 + near * loud * 1.1 + hov * 0.35);
    g.fillStyle = x <= f ? '#ffb273' : `rgba(248,233,214,${0.34 + hov * 0.5})`;
    const bh = Math.min(h, v * h), bw = (w / n) * 0.56; g.beginPath(); g.roundRect(x * w, (h - bh) / 2, bw, bh, bw / 2); g.fill();
  }
  const s = fmt(clamp(P.hover >= 0 && P.v.duration ? P.hover * P.v.duration : P.v.currentTime, 0, P.v.duration || 0)); if (P.t.textContent !== s) P.t.textContent = s;
  P.c.setAttribute('aria-valuemax', Math.round(P.v.duration || 0)); P.c.setAttribute('aria-valuenow', Math.round(P.v.currentTime)); P.c.setAttribute('aria-valuetext', fmt(P.v.currentTime));
}
/* The strip scrolls sideways once there are more recordings than fit. */
const strip = $('.strip'), reel = $('.reel');
const ends = () => { const more = (strip.lastElementChild.offsetLeft - strip.firstElementChild.offsetLeft + strip.lastElementChild.offsetWidth + 20) > strip.clientWidth; reel.hidden = !more; const [a, b] = reel.children; a.disabled = strip.scrollLeft < 4; b.disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 4; };
reel.addEventListener('click', (e) => { const d = +e.target.dataset.step; if (d) strip.scrollBy({ left: d * strip.clientWidth * 0.7, behavior: reduced ? 'instant' : 'smooth' }); });
strip.addEventListener('scroll', ends, { passive: true }); new ResizeObserver(ends).observe(strip);

/* ---------- camera ---------------------------------------------------------------------
   [scroll, [position, aim, roll, room to spare on tall screens, answer to the pointer]] */
const VIEW = { x: 1.35, y: 0.35, d: 15.5, fit: 0.42 }; // straight at the wall, so the prints stay square
const path = track([
  [0, [1.5, -2.5, 1.5, 0.12, -0.42, 0.0, -0.95, 0.35, 0.05]],
  [0.3, [1.06, -1.6, 1.52, 0.05, 0.2, 0.05, -0.74, 0.35, 0.05]],
  [0.62, [-0.72, 0.5, 1.16, 0.12, 1.96, 0.06, 0.33, 0.35, 0.04]],
  [1.02, [-0.86, 0.95, 1.1, 0.12, 2.35, 0.07, 0.4, 0.35, 0.04]],
  [1.4, [0.8, 3.3, 1.06, -0.1, 4.4, 0.05, -0.45, 0.35, 0.04]],
  [1.82, [0.86, 3.62, 1.12, -0.12, 4.68, 0.05, -0.5, 0.35, 0.04]],
  [2.06, [1.1, 3.4, 4.2, 0.2, 3.6, 0, -0.28, 0.4, 0.03]],
  [2.46, [VIEW.x, VIEW.y, VIEW.d, VIEW.x, VIEW.y, 0, 0, VIEW.fit, 0.008]],
  [2.9, [VIEW.x, VIEW.y, VIEW.d - 0.3, VIEW.x, VIEW.y, 0, 0, VIEW.fit, 0.008]],
  [3.4, [-6.6, 0.7, 11.2, -9.9, 0.5, -1.6, 0, 0.3, 0.02]],
  [3.7, [-6.9, 0.7, 10.7, -10.1, 0.5, -1.6, 0, 0.3, 0.02]],
]);
const glow = track([[0, [122, 48, 22]], [0.8, [104, 38, 18]], [1.6, [92, 34, 18]], [1.95, [44, 15, 9]], [2.4, [30, 10, 6]], [3.7, [30, 10, 6]]]);
/** Hang the prints where the layout has kept room for them, as seen from the channels' stop. */
function hang() {
  const tan = Math.tan((S.fov * Math.PI) / 360), aspect = scroll.vw / scroll.vh, pin = $('.pin').getBoundingClientRect();
  const d = VIEW.d * (1 + (Math.max(1, 1.35 / aspect) - 1) * VIEW.fit * 0.8);
  lamps[0].position.y = aspect < 0.8 ? 4 : 0; lamps[1].position.y = aspect < 0.8 ? 3.4 : 0; // above the names on a phone, below the heading elsewhere
  for (const p of prints) {
    const r = p.img.getBoundingClientRect(), z = aspect < 0.8 ? HANG.tall : HANG.wide, half = tan * (d - z), unit = (2 * half) / scroll.vh;
    p.x = VIEW.x + (r.left - pin.left + r.width / 2 - scroll.vw / 2) * unit; p.y = VIEW.y - (r.top - pin.top + r.height / 2 - scroll.vh / 2) * unit; p.z = z;
    p.g.scale.setScalar(r.width * unit);
    p.spot.position.set(p.x * 0.8, p.y + 5.2, z + 6); p.spot.target.position.set(p.x, p.y - 0.2, z);
  }
}
S.onResize = hang;

/* ---------- chapters ---------------------------------------------------------------------- */
const goTo = (id, how = reduced ? 'instant' : 'smooth') => scrollTo({ top: STOPS[id] * scroll.vh, behavior: how });
const stopOf = (id) => ({ journey: 'y2017' })[id] ?? (id in STOPS ? id : null);
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]'), id = a && stopOf(a.hash.slice(1)); if (!id || e.metaKey || e.ctrlKey) return;
  e.preventDefault(); goTo(id); history.replaceState(null, '', a.hash);
});
addEventListener('hashchange', () => { const id = stopOf(location.hash.slice(1)); if (id) goTo(id); });
// Everything stays within reach of the Tab key; the film moves to whatever is focused.
const home = [['.intro', 'introduction'], ['.y1', 'y2017'], ['.y2', 'y2020'], ['.channels', 'channels'], ['.performances', 'performances']];
$('.pin').addEventListener('focusin', (e) => { if (!e.target.matches(':focus-visible')) return; const h = home.find(([q]) => e.target.closest(q)); if (h && Math.abs(scroll.y / scroll.vh - STOPS[h[1]]) > 0.35) goTo(h[1]); });
const chapters = $$('.chapters a'), marks = [0, 0.42, 2.2, 3.2];
let chapter = -1;

/* ---------- the acts ----------------------------------------------------------------------- */
const title = letters($('.title')), acts = Object.fromEntries(['intro', 'journey', 'channels', 'performances'].map((n) => [n, $(`.${n}`)]));
const Y = [$('.y1'), $('.y2')].map((el, i) => ({ el, l: letters($('h3', el)), p: $('p', el), t: [[0.44, 0.62, 1.04, 1.2], [1.24, 1.42, 1.86, 2.02]][i] }));
const years = $('.years'), line = $('.years i'), yearLinks = $$('.years a'), start = $('.start'), channelTitle = $('.channels h2'), corner = $('.room'), stills = $$('.strip li');
/** Fades with opacity alone, so hidden parts can still be tabbed to. */
const lay = (el, o, move = '') => { el.style.opacity = o; el.style.transform = move; el.classList.toggle('on', o > 0.5); };
let lastPluck = 0, posters = false;

S.add((t, dt) => {
  // With reduced motion the film is a set of still frames, one for each stop.
  let y = scroll.y / scroll.vh; if (reduced) y = Object.values(STOPS).reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
  const idle = reduced ? 0 : t, c = path(y), inRoom = y > 1.9, up = seg(y, 1.95, 2.45), corn = seg(y, 2.95, 3.4), ease = 1 - Math.exp(-dt * 7);
  document.documentElement.style.setProperty('--glow', `rgb(${glow(y).map(Math.round)})`);
  studio.visible = inRoom;
  const sway = reduced ? 0 : 1 - seg(y, 0.1, 0.5); // the opening breathes a little by itself
  S.shoot([c[0] + Math.sin(idle * 0.23) * 0.07 * sway, c[1] + Math.sin(idle * 0.17 + 1) * 0.05 * sway, c[2]], [c[3], c[4], c[5]], { roll: c[6], fit: c[7], drift: c[8] });
  if (y < 1.9 && Math.abs(scroll.speed) > 0.14 && t - lastPluck > 0.12) { lastPluck = t; ACO[Math.floor(t * 9.1) % 6].hit(clamp(Math.abs(scroll.speed) * 0.02, 0.006, 0.02)); }

  // The lamps come up as the camera leaves the neck.
  const warm = lerp(0.42, 1, seg(y, 0.1, 0.55));
  scene.environmentIntensity = lerp(warm, 0.62, up); lampLight.intensity = lerp(420 * warm, 300, up);
  lampLight.position.x = lerp(-5.5, -4.2, up) - corn * 8; lampLight.target.position.set(lerp(0, 1.2, up) - corn * 11.5, -0.5, 0);
  fill.intensity = up * 0.5; back.intensity = lerp(70, 46, up); wash.intensity = 46 * (inRoom ? up : 1);
  back.position.x = lerp(6.5, 1.35, up); back.position.y = lerp(2.5, 3.4, up); wash.position.set(lerp(-7.5, -14.2, up), 3, -3.6);
  bulb.color.setRGB(1.5 * up, 0.98 * up, 0.56 * up); halo.opacity = up;
  acoustic.userData.tick(t, dt); if (inRoom) { electric.userData.tick(t, dt); pedals.userData.leds.forEach((m, i) => { m.emissiveIntensity = 1.2 + 2.2 * (Math.floor(idle * 2) % 6 === i); }); }

  // Act 1. The word swings like a string that has just been let go.
  const leave = seg(y, 0.14, 0.5, (x) => x * x);
  title.forEach((l, i) => { const w = Math.sin(y * 34 - i * 1.1) * seg(y, 0.01, 0.1) * (1 - leave) * 0.07 + Math.sin(idle * 1.3 - i * 0.9) * 0.008 + ACO[i].amp * 2; l.style.transform = `translate(${leave * (i - 1) * 24}vw, ${w - leave * (0.5 + i * 0.35)}em) rotate(${w * 30 + leave * (i - 2) * 9}deg)`; });
  acts.intro.classList.toggle('on', y < 0.3); title[0].closest('h1').style.opacity = 1 - seg(y, 0.42, 0.52); lay(start, 1 - seg(y, 0.1, 0.26));
  btn.style.opacity = 1 - seg(y, 1.85, 2); btn.style.pointerEvents = y < 1.9 ? '' : 'none';

  // Act 2. Years arrive digit by digit, as if fretted one after another.
  acts.journey.classList.toggle('on', y > 0.42 && y < 1.95);
  Y.forEach(({ el, l, p, t: k }, i) => {
    el.style.opacity = y > k[0] && y < k[3] ? 1 : 0;
    l.forEach((s, j) => { const a = seg(y, k[0] + j * 0.02, k[1] - 0.03 + j * 0.01), z = seg(y, k[2] + j * 0.02, k[3] - 0.02); s.style.transform = `translateY(${(1 - a) * -90 + z * 110}vh)`; });
    p.style.opacity = hold(y, k[1] - 0.1, k[1], k[2], k[2] + 0.1); p.style.transform = `translateX(${(1 - seg(y, k[1] - 0.12, k[1] + 0.02)) * (i ? 30 : -30)}px)`;
  });
  lay(years, hold(y, 0.4, 0.55, 1.86, 1.98)); line.style.setProperty('--at', seg(y, STOPS.y2017, STOPS.y2020));
  yearLinks.forEach((a, i) => { const now = (y > 1.2) === !!i; if (now !== a.hasAttribute('aria-current')) now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });

  // Act 3. The prints light up one after the other, and are hoisted away on their wires at the end; the one you point at gets the lamp.
  const some = Math.max(...prints.map((p) => p.hover));
  acts.channels.classList.toggle('on', y > 2.36 && y < 3.02); lay(channelTitle, hold(y, 2.3, 2.46, 2.92, 3.06));
  prints.forEach((p, i) => {
    p.hover = reduced ? p.want : lerp(p.hover, p.want, ease); p.rx = lerp(p.rx ?? 0, p.ty * 0.12, ease); p.ry = lerp(p.ry ?? 0, p.tx * 0.16, ease);
    const lit = seg(y, 2.16 + i * 0.1, 2.42 + i * 0.06), level = lit * (1 + p.hover * 0.9 - (some - p.hover) * 0.45);
    p.g.position.set(p.x, p.y + seg(y, 2.98, 3.4) * 12, p.z + p.hover * 0.45); p.g.rotation.set(p.rx * p.hover, p.ry * p.hover, 0);
    p.spot.intensity = 95 * level; p.picture.material.emissiveIntensity = 0.16 * level;
    const o = hold(y, 2.34 + i * 0.05, 2.48 + i * 0.05, 2.92, 3.06); p.el.style.opacity = o * (1 - (some - p.hover) * 0.35); p.el.style.setProperty('--rise', `${(1 - seg(y, 2.32 + i * 0.05, 2.5 + i * 0.05)) * 40}px`);
  });

  // Act 4. The recordings come in along the strip.
  acts.performances.classList.toggle('on', y > 3.3); if (y > 0.4 && !posters) { posters = true; for (const i of $$('img', strip)) i.loading = 'eager'; }
  lay(corner, seg(y, 3.2, 3.42), `translateX(${(1 - seg(y, 3.15, 3.45)) * -50}px)`);
  stills.forEach((el, i) => { const k = seg(y, 3.12 + Math.min(i, 4) * 0.05, 3.44 + Math.min(i, 4) * 0.05); el.style.opacity = k; el.style.transform = `translateX(${(1 - k) * 22}vw)`; });

  const now = marks.findLastIndex((m) => y >= m); if (now !== chapter) { chapter = now; chapters.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }
  tickPlayer(t);
});

const first = stopOf(location.hash.slice(1));
if (first) { history.scrollRestoration = 'manual'; goTo(first, 'instant'); }
S.start();
