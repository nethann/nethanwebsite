import * as THREE from 'three';
import { Stage, fontReady, scroll, reduced, lightTent, canvasTexture, letters, show, asset, $, $$ } from '../core/stage.js';
import { seg, hold, track, lerp, clamp, inOut } from '../core/math.js';
import { pluck, audio, OPEN } from '../core/pluck.js';
import { makeGuitar, makeElectric, fretY } from '../models/guitar.js';
import { makeMic, makePedals, makeKeys, makeRoom } from '../models/studio.js';
import { std, metal, tube, cyl, mesh } from '../models/parts.js';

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
const back = new THREE.PointLight(0xffa062, 70, 18); back.position.set(6.5, 2.5, -4.4);
const wash = new THREE.PointLight(0xffa25c, 46, 16); wash.position.set(-7.5, 3.6, -4.2);
const fill = new THREE.HemisphereLight(0xffd9b8, 0x5a2c1a, 0);
scene.add(lampLight, lampLight.target, back, wash, fill);

/* ---------- the studio ------------------------------------------------------ */
const acoustic = makeGuitar(), electric = makeElectric(), mic = makeMic(), pedals = makePedals(), keys = makeKeys(), room = makeRoom();
const FLOOR = -4.1;
room.position.y = FLOOR + 5;
electric.position.set(4.9, -0.72, -1.4); electric.rotation.set(-0.1, -0.24, -0.03);
keys.position.set(-7.4, -1.5, -1.2); keys.rotation.y = 0.42;
mic.position.set(-2.9, 2.1, 3.2); mic.rotation.set(0.16, -0.5, 0); mic.scale.setScalar(0.62);
pedals.position.set(3.6, FLOOR, 4.2); pedals.scale.setScalar(0.72); pedals.rotation.y = -0.16;
const iron = std(0x17120f, 0.45, 0.8), props = new THREE.Group();
for (const [x, z, s] of [[0, -0.55, 1], [4.9, -1.75, 0.8]]) for (const k of [-1, 1]) props.add(
  tube([[x + k * 0.6, -3.62, z + 0.9], [x + k * 0.62, -3.68, z], [x + k * 0.5, -3.5, z - 0.5], [x, -1.4 * s, z - 1.1]], 0.045, iron),
  tube([[x + k * 0.5, -3.5, z - 0.5], [x + k * 1.1, FLOOR + 0.04, z + 0.9]], 0.045, iron), tube([[x, -1.4 * s, z - 1.1], [x + k * 0.4, FLOOR + 0.04, z - 1.9]], 0.045, iron));
for (const k of [-1, 1]) props.add(tube([[-7.4 + k * 1.8, -1.55, -1.2 - k * 0.8], [-7.4 - k * 1.8, FLOOR, -1.2 + k * 0.8]], 0.07, iron));
const globe = mesh(new THREE.SphereGeometry(0.62, 40, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.98, 0.56) }), -4.1, 3.9, -5.2); globe.castShadow = false;
const cord = cyl(0.015, 6, iron, -4.1, 7.5, -5.2, { axis: 'y' }); props.add(globe, cord);
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 18, 128, 128, 128); r.addColorStop(0, 'rgba(255,190,120,.85)'); r.addColorStop(0.25, 'rgba(255,140,70,.3)'); r.addColorStop(1, 'rgba(255,110,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
halo.position.set(-4.1, 3.9, -5); halo.scale.setScalar(8); props.add(halo);
scene.add(acoustic, electric, mic, pedals, keys, room, props);
const ACO = acoustic.userData.strings, ELE = electric.userData.strings;
const roomOnly = [electric, mic, pedals, keys, room, props];

/* ---------- strumming --------------------------------------------------------
   The strings are found by projecting them to the screen and watching for the
   pointer to cross one. They always move; they only sound once you ask. */
let sound = false;
const btn = $('#sound'), pad = $('#strum');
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
  const x = (e.clientX / scroll.vw) * 2 - 1, y = 1 - (e.clientY / scroll.vh) * 2;
  const now = ACO.map((_, i) => side(x, y, i));
  if (was) now.forEach((v, i) => { if (v !== was[i]) play(i, clamp(0.16 + Math.hypot(e.movementX, e.movementY) * 0.012, 0.16, 0.6)); });
  was = now;
}, { passive: true });
pad.addEventListener('pointerleave', () => { was = null; });

/* ---------- the two recordings -------------------------------------------------- */
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const decks = $$('[data-track]').map((el) => {
  const d = { el, v: $('video', el), c: $('canvas', el), t: $('time', el), b: $('.play', el), name: $('h2', el).textContent, hover: -1, bands: new Float32Array(6), spec: null };
  d.peaks = new Array(360).fill(0.3); // until the real waveform arrives
  fetch(asset(`film/${el.dataset.track}.json`)).then((r) => r.json()).then((peaks) => { d.peaks = peaks; }).catch(() => {});
  d.g = d.c.getContext('2d');
  const toggle = () => {
    if (!d.v.paused) return d.v.pause();
    decks.forEach((o) => o !== d && o.v.pause());
    if (!d.an && self.origin !== 'null') { // route the film through an analyser, on the first press (a sandboxed page would only hear silence)
      const { ctx } = audio(); d.an = ctx.createAnalyser(); d.an.fftSize = 2048; d.an.smoothingTimeConstant = 0.72;
      ctx.createMediaElementSource(d.v).connect(d.an).connect(ctx.destination); d.spec = new Uint8Array(d.an.frequencyBinCount);
    }
    audio(); d.v.play();
  };
  d.b.addEventListener('click', toggle); d.v.addEventListener('click', toggle);
  const state = () => { const on = !d.v.paused; el.classList.toggle('playing', on); d.b.setAttribute('aria-label', `${on ? 'Pause' : 'Play'} ${d.name}`); };
  d.v.addEventListener('play', state); d.v.addEventListener('pause', state); d.v.addEventListener('ended', state);
  const seek = (f) => { if (d.v.duration) d.v.currentTime = clamp(f) * d.v.duration; };
  const at = (e) => { const r = d.c.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
  d.c.addEventListener('pointerdown', (e) => { d.drag = true; d.c.setPointerCapture(e.pointerId); seek(at(e)); });
  d.c.addEventListener('pointermove', (e) => { d.hover = at(e); if (d.drag) seek(d.hover); });
  for (const n of ['pointerup', 'pointercancel']) d.c.addEventListener(n, () => { d.drag = false; });
  d.c.addEventListener('pointerleave', () => { d.hover = -1; });
  d.c.addEventListener('keydown', (e) => { const k = { ArrowRight: 5, ArrowLeft: -5, ArrowUp: 5, ArrowDown: -5 }[e.key]; if (k) { e.preventDefault(); d.v.currentTime = clamp(d.v.currentTime + k, 0, d.v.duration || 0); } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
  return d;
});
const EDGES = [70, 130, 230, 400, 720, 1400, 3600];
function listen(d) {
  if (d.an && !d.v.paused) {
    d.an.getByteFrequencyData(d.spec); const hz = d.an.context.sampleRate / d.an.fftSize;
    for (let i = 0; i < 6; i++) { let m = 0; for (let k = Math.floor(EDGES[i] / hz); k <= EDGES[i + 1] / hz; k++) m = Math.max(m, d.spec[k]); d.bands[i] = Math.max(0, m / 255 - 0.32) / 0.68; }
  } else d.bands = d.bands.map((b) => b * 0.94);
}
/** Bars from the actual recording. They lean with whatever is sounding near the playhead. */
function wave(d, t, grow) {
  const r = d.c.getBoundingClientRect(); if (!r.width) return;
  const k = Math.min(2, devicePixelRatio), w = Math.round(r.width * k), h = Math.round(r.height * k);
  if (d.c.width !== w || d.c.height !== h) { d.c.width = w; d.c.height = h; }
  const g = d.g, n = Math.floor(r.width / 5), f = d.v.duration ? d.v.currentTime / d.v.duration : 0, loud = (d.bands[1] + d.bands[2] + d.bands[3]) / 3;
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const x = i / n, near = Math.exp(-(((x - f) * 15) ** 2)), hov = d.hover >= 0 ? Math.exp(-(((x - d.hover) * 22) ** 2)) : 0;
    const p = d.peaks[Math.floor(x * d.peaks.length)], a = clamp(grow * 1.6 - x * 0.6);
    const v = (0.05 + p * 0.72 * a) * (1 + near * loud * 1.1 + hov * 0.35);
    g.fillStyle = x <= f ? '#ffb273' : `rgba(248,233,214,${0.34 + hov * 0.5})`;
    const bh = Math.min(h, v * h), bw = (w / n) * 0.56; g.beginPath(); g.roundRect(x * w, (h - bh) / 2, bw, bh, bw / 2); g.fill();
  }
  const sec = d.hover >= 0 && d.v.duration ? d.hover * d.v.duration : d.v.currentTime; const s = fmt(clamp(sec, 0, d.v.duration || 0)); if (d.t.textContent !== s) d.t.textContent = s;
  d.c.setAttribute('aria-valuemax', Math.round(d.v.duration || 0)); d.c.setAttribute('aria-valuenow', Math.round(d.v.currentTime)); d.c.setAttribute('aria-valuetext', fmt(d.v.currentTime));
}

/* ---------- Random Key -------------------------------------------------------------- */
const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
let lastKey = -1;
$('#key').addEventListener('click', () => {
  let n; do n = Math.floor(Math.random() * 24); while (n === lastKey); lastKey = n;
  const rootN = n % 12, minor = n > 11, el = $('#note');
  el.innerHTML = `${NOTES[rootN]}<br>${minor ? 'minor' : 'major'}`;
  if (!reduced) el.animate([{ transform: 'rotate(-9deg) scale(.86)' }, { transform: 'rotate(3deg) scale(1.04)' }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
  const base = 98 * 2 ** (((rootN - 7 + 12) % 12) / 12);
  [0, 7, 12, minor ? 15 : 16, 19, 24].forEach((s, i) => pluck(base * 2 ** (s / 12), 0.34, i * 0.045, (i - 2.5) * 0.15));
});

/* ---------- camera ------------------------------------------------------------------- */
const camA = track([ // along the strings: bridge, sound hole, up the neck
  [0, [1.5, -2.5, 1.5, 0.12, -0.42, 0.0, -0.95]], [0.2, [1.0, -1.5, 1.5, 0.05, 0.25, 0.05, -0.7]], [0.42, [-0.75, 0.55, 1.15, 0.12, 2.0, 0.06, 0.35]],
  [0.62, [-0.95, 1.7, 1.0, 0.1, 3.0, 0.08, 0.5]], [0.8, [0.85, 3.5, 1.05, -0.12, 4.6, 0.05, -0.5]], [1, [0.7, 4.7, 1.6, -0.1, 5.6, 0, -0.25]],
]);
const camB = track([ // back out into the room, then to each instrument
  [0, [0.7, 4.7, 1.6, -0.1, 5.6, 0, -0.25]], [0.1, [1.5, 2.4, 17, 0.2, 0.2, 0, 0]], [0.17, [0.2, 1.4, 17.4, 0.0, 0.1, 0, 0]],
  [0.25, [-1.6, -0.3, 8.0, -1.3, -0.5, 0, 0]], [0.33, [-2.2, -1.2, 6.9, -1.2, -0.6, 0, -0.06]],
  [0.42, [6.0, -0.6, 5.2, 3.7 + 2.2, -0.75, -1.4, 0.05]], [0.5, [7.0, -1.0, 4.4, 6.2, -0.9, -1.4, 0.1]],
  [0.585, [2.6, -0.8, 9.3, 2.4, -4.0, 4.3, 0]], [0.655, [4.2, -1.0, 8.6, 2.9, -4.05, 4.2, -0.04]],
  [0.74, [-5.4, 1.9, 4.6, -5.6, -1.35, -1.2, 0]], [0.815, [-7.0, 1.7, 4.2, -6.0, -1.35, -1.2, 0.05]],
  [0.9, [-3.0, 2.25, 6.3, -3.5, 1.72, 2.6, 0]], [1, [-3.4, 2.3, 5.6, -3.45, 1.8, 2.6, 0]],
]);
const glow = track([[0, [122, 48, 22]], [0.3, [104, 38, 18]], [0.55, [92, 34, 18]], [0.72, [60, 22, 14]], [0.9, [84, 34, 20]], [1, [34, 24, 22]]]);

const title = letters($('.title')), kits = $$('.kit').map((el, i) => ({ el, l: letters($('h3', el)), a: [0.205, 0.37, 0.535, 0.695, 0.855][i], z: [0.33, 0.5, 0.655, 0.815, 1.2][i] }));
const Y = [$('.y1'), $('.y2')].map((el) => ({ el, l: letters($('b', el)) })), enter = $('.enter');
const tl = decks.map((d) => letters($('h2', d.el)));
const me = { el: $('.me'), img: $('.me img'), words: $('.me div') };
let lastPluck = 0;

S.add((t, dt) => {
  const idle = reduced ? 0 : t, p = scroll.p('strings'), q = scroll.p('room'), n = scroll.p('next');
  const mid = (id) => scroll.near(id, -0.5);
  const at = mid('next') ? 'next' : mid('t2') ? 't2' : mid('t1') ? 't1' : scroll.through('t2') >= 1 ? 'off' : q > 0 ? 'room' : 'strings';
  S.hidden = at === 'off'; S.canvas.style.opacity = S.hidden ? 0 : '';
  document.documentElement.style.setProperty('--glow', `rgb(${glow(clamp(scroll.y / (document.body.scrollHeight - scroll.vh))).map(Math.round)})`);

  roomOnly.forEach((o) => { o.visible = at === 'room'; });
  keys.visible = at === 'room' && q < 0.84; fill.intensity = at === 'room' ? 1.5 : 0;
  electric.visible = at === 'room' || at === 't1'; acoustic.visible = at !== 't1';
  room.visible = at === 'room' || (at === 'strings' && p > 0.92);
  electric.position.set(at === 't1' ? 0 : 4.9, at === 't1' ? 0 : -0.72, at === 't1' ? 0 : -1.4);
  if (at === 't1') electric.rotation.set(0, 0, 0); else electric.rotation.set(-0.1, -0.24, -0.03);

  if (at === 'strings') {
    const c = camA(p); S.shoot([c[0], c[1], c[2]], [c[3], c[4], c[5]], { roll: c[6], fit: 0.35, drift: 0.05 });
    if (Math.abs(scroll.speed) > 0.14 && t - lastPluck > 0.12) { lastPluck = t; ACO[Math.floor(t * 9.1) % 6].hit(clamp(Math.abs(scroll.speed) * 0.02, 0.006, 0.02)); }
  } else if (at === 'room') {
    const c = camB(q); S.shoot([c[0], c[1], c[2]], [c[3], c[4], c[5]], { roll: c[6], fit: 0.75, drift: 0.035 });
    pedals.userData.leds.forEach((m, i) => { m.emissiveIntensity = 1.2 + 2.2 * (Math.floor(idle * 2 + q * 30) % 6 === i); });
    lampLight.target.position.set(clamp(S.target.x, -6, 5), clamp(S.target.y, -2, 1), 0);
  } else if (at === 't1' || at === 't2') {
    // The recording plays the real strings: each one answers its own band of sound.
    const i = at === 't1' ? 0 : 1, d = decks[i], k = scroll.through(at), str = i ? ACO : ELE;
    listen(d); str.forEach((s, j) => { s.amp = Math.max(s.amp, d.bands[j] * 0.034); });
    S.shoot(i ? [lerp(0.9, -0.6, k), lerp(-1.6, 0.3, k), 2.3] : [lerp(-0.7, 0.7, k), lerp(1.5, 2.7, k), 1.75], [0, i ? lerp(-0.7, 0.8, k) : lerp(2.2, 3.5, k), 0], { roll: i ? -1.25 : 1.3, fit: 0.2, drift: 0.04 });
  } else if (at === 'next') {
    const k = seg(n, 0, 0.8, inOut); S.shoot([0, 0, lerp(6.4, -0.35, k)], [0, 0, -1], { roll: lerp(0.5, 0, k), fit: 0.6 * (1 - k), drift: 0.02 });
  }
  scene.environmentIntensity = at === 't1' || at === 't2' ? 0.34 : at === 'strings' ? lerp(0.42, 1, seg(p, 0.05, 0.3)) : 1; lampLight.intensity = at === 't1' || at === 't2' ? 120 + (decks[at === 't1' ? 0 : 1].bands[2] || 0) * 260 : 420 * (at === 'strings' ? lerp(0.4, 1, seg(p, 0.05, 0.3)) : at === 'next' ? 1 - seg(n, 0.4, 0.9) * 0.8 : 1);
  acoustic.userData.tick(t, dt); electric.userData.tick(t, dt);

  // The word swings like a string that has just been let go.
  const leave = seg(p, 0.08, 0.26, (x) => x * x);
  title.forEach((l, i) => { const w = Math.sin(p * 120 - i * 1.1) * seg(p, 0.005, 0.05) * (1 - leave) * 0.09 + Math.sin(idle * 1.3 - i * 0.9) * 0.008 + ACO[i].amp * 2; l.style.transform = `translate(${leave * (i - 1) * 24}vw, ${w - leave * (0.4 + i * 0.3)}em) rotate(${w * 30 + leave * (i - 2) * 9}deg)`; });
  show(title[0].closest('h1'), p < 0.27 ? 1 : 0, null);
  const gone = 1 - seg(p, 0.03, 0.09); show($('.lead'), gone, null); show(btn, 1 - seg(p, 0.9, 0.95), null);
  // Years arrive digit by digit, as if fretted one after another.
  [[0.3, 0.38, 0.52, 0.58], [0.62, 0.7, 0.86, 0.92]].forEach((k, i) => {
    const { el, l } = Y[i]; show(el, p > k[0] && p < k[3] ? 1 : 0, null);
    l.forEach((s, j) => { const a = seg(p, k[0] + j * 0.012, k[1] + j * 0.012), z = seg(p, k[2] + j * 0.008, k[3]); s.style.transform = `translateY(${(1 - a) * -90 + z * 110}vh)`; });
    const b = $('p', el); b.style.opacity = hold(p, k[1], k[1] + 0.03, k[2], k[2] + 0.02); b.style.transform = `translateX(${(1 - seg(p, k[1], k[1] + 0.04)) * (i ? 40 : -40)}px)`;
  });
  show(enter, hold(q, 0.07, 0.1, 0.165, 0.19), `translateY(${(0.13 - q) * 40}vh)`);
  kits.forEach(({ el, l, a, z }) => {
    show(el, q > a && q < z + 0.03 ? 1 : 0, null);
    l.forEach((s, j) => { const x = seg(q, a + j * 0.0011, a + 0.035 + j * 0.0011), o = seg(q, z + j * 0.0004, z + 0.026); s.style.transform = `translateY(${(1 - x) * Math.sin(j * 1.3 + 1) * 2.2 + o * Math.sin(j * 2.1) * 2.6}em)`; s.style.opacity = x * (1 - o); });
    const b = $('p', el); b.style.opacity = seg(q, a + 0.03, a + 0.05) * (1 - seg(q, z, z + 0.015));
  });
  decks.forEach((d, i) => {
    const id = i ? 't2' : 't1'; if (!scroll.near(id, 0.1)) { if (!d.v.paused && !scroll.near(id, 0.6)) d.v.pause(); return; }
    const k = scroll.p(id), r = d.el.getBoundingClientRect(), inn = reduced ? 1 : clamp(1 - r.top / scroll.vh);
    d.v.style.transform = `perspective(1500px) rotateY(${(1 - smoothstep(inn)) * (i ? -42 : 42) + (0.5 - k) * (i ? -8 : 8)}deg)`;
    wave(d, t, smoothstep(clamp(inn * 1.5 - 0.5)));
    tl[i].forEach((s, j) => { const b = d.bands[j % 6]; s.style.transform = `translateY(${(1 - smoothstep(clamp(inn * 1.8 - 0.5 - j * 0.02))) * (j % 2 ? 1.1 : -1.1) - b * 0.05}em)`; });
  });
  // Out of the sound hole comes the player: the picture opens as the same circle.
  const z = seg(n, 0.5, 0.8, inOut), w = seg(n, 0.72, 0.88); show(me.el, z > 0 ? 1 : 0, null);
  me.img.style.clipPath = `circle(${z * 82}% at 50% 46%)`; me.img.style.transform = `scale(${lerp(0.8, 1, z)})`;
  me.words.style.opacity = w; me.words.style.transform = `translateX(${(1 - w) * -50}px)`;
});
const smoothstep = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

S.start();
