import * as THREE from 'three';
import { asset } from '../core/stage.js';
import { also, pictures } from './config';
import { settings } from './quality';

/**
 * The studio's material library. The model file only carries material names, so any surface,
 * screen or photograph can be changed here without opening Blender.
 */
const loader = new THREE.TextureLoader();
let aniso = 4;
export const setAniso = (n: number) => { aniso = n; };
/** A missing picture must not stop the studio: the surface just keeps its plain color. */
export function picture(path: string, opt: { data?: boolean; repeat?: [number, number]; flip?: boolean } = {}) {
  const t = loader.load(asset(path), undefined, undefined, () => console.warn('missing texture', path));
  if (!opt.data) t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = opt.flip ?? false; // glTF convention
  t.anisotropy = aniso;
  if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opt.repeat); }
  return t;
}
const tex = (n: string, o = {}) => picture(`studio/tex/${n}.webp`, o);
type P = THREE.MeshPhysicalMaterialParameters;
const M = (color: number | string, roughness = 0.5, metalness = 0, extra: P = {}) => () => {
  const { clearcoat, sheen } = extra;
  const K = clearcoat || sheen ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  return new K({ color, roughness, metalness, ...extra } as P);
};
/** A lit screen or lamp: its light does not depend on the room. */
const glow = (color: number | string, power: number, extra: P = {}) => () => new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.25, emissive: color, emissiveIntensity: power, ...extra });
const screenOf = (n: string, power: number) => () => new THREE.MeshStandardMaterial({ color: 0x040404, roughness: 0.22, emissive: 0xffffff, emissiveIntensity: power, emissiveMap: tex(n) });
const drawn = (n: string, roughness = 0.55, metalness = 0, extra: P = {}) => () => new THREE.MeshStandardMaterial({ map: tex(n), roughness, metalness, ...extra });
const photo = (n: string) => () => new THREE.MeshPhysicalMaterial({ map: picture(`photos/${n}-m.jpg`), roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.16 });
const wood = (color: number, r: number) => () => new THREE.MeshStandardMaterial({ color, map: tex('walnut', { repeat: [1, 1] }), roughnessMap: tex('walnut_r', { data: true, repeat: [1, 1] }), roughness: r });

const library: Record<string, () => THREE.MeshStandardMaterial> = {
  walnut: wood(0x9c8a80, 0.78), slat: wood(0x8d7a70, 0.95), walnut_small: M(0x3a2216, 0.5),
  plaster: () => new THREE.MeshStandardMaterial({ map: tex('plaster', { repeat: [1, 1] }), color: 0xd8d2cc, roughness: 0.95 }), floor: M(0x1d1b1a, 0.7),
  graphite: M(0x26272a, 0.46, 0.25), rubber: M(0x141416, 0.8), blackplastic: M(0x17181a, 0.5), chip: M(0x111215, 0.45), key: M(0x1a1b1e, 0.6), keywell: M(0x0d0e10, 0.7), bezel: M(0x060607, 0.2), blackgloss: M(0x08090a, 0.12), connector: M(0x1c1d20, 0.5), capbody: M(0x17181d, 0.35), cone: M(0x1b1b1e, 0.6),
  copper: M(0xc27a52, 0.27, 1), copper_cloth: M(0x7a3f26, 0.75), gold: M(0xd9a95e, 0.25, 1), alu: M(0xa9abb0, 0.34, 1), alutrack: M(0x9a9ca1, 0.28, 1), steel: M(0xc4c5c8, 0.24, 1), steel_dark: M(0x5b5c61, 0.32, 1), can: M(0xc0c1c4, 0.32, 1),
  lampinner: () => new THREE.MeshStandardMaterial({ color: 0xf0e2cc, roughness: 0.5, emissive: 0xffb068, emissiveIntensity: 0 }), bulb: glow(0xffc888, 0),
  pcb_edge: M(0x20382c, 0.6), smd: M(0xa58c68, 0.5), smdr: M(0x15161a, 0.4), kapton: M(0xb06f1c, 0.35), battery: M(0xc2c4c8, 0.36, 0.9), wire_red: M(0xa32a1a, 0.5), print: M(0x2c2e32, 0.62), print_copper: M(0xa7532f, 0.6), fil_copper: M(0xa7532f, 0.42), fil_dark: M(0x17181b, 0.35),
  sponge: M(0xb98a3c, 0.95), paper_plain: M(0xdcd5c6, 0.85), paperedge: M(0xd6cdba, 0.85), mat_board: M(0xddd8ce, 0.95), white: M(0xe9e7e2, 0.6), ceramic: M(0x2b2c30, 0.3, 0, { clearcoat: 0.6, clearcoatRoughness: 0.2 }), coffee: M(0x140a05, 0.08), leather: M(0x3a261b, 0.55, 0, { sheen: 0.4, sheenRoughness: 0.5 }), cloth: M(0x1c1c1f, 0.95), cloth_ink: M(0x1d2027, 0.95), cloth_rust: M(0x6f3520, 0.95), cloth_grey: M(0x3a3b3f, 0.95), cloth_sand: M(0x8c7a62, 0.95), frame: M(0x161617, 0.4),
  camshell: M(0x18191b, 0.52), camgrip: M(0x101113, 0.86), sensor: M(0x20263a, 0.12, 0.6), lensglass: M(0x0a0d14, 0.05, 0.4, { clearcoat: 1, clearcoatRoughness: 0.03 }),
  grille: () => new THREE.MeshStandardMaterial({ map: tex('grille', { repeat: [6, 4] }), roughness: 0.35, metalness: 0.9 }),
  led_amber: glow(0xff9a3c, 2.2), led_green: glow(0x7dd68a, 1.2), led_red: glow(0xb3261a, 0.6), led_dim: M(0x33251c, 0.3),
  screen_code: screenOf('screen_code', 0.62), screen_solder: screenOf('screen_solder', 1.1), screen_caliper: drawn('screen_caliper', 0.25), paper_sketch: drawn('paper_sketch', 0.85),
  tex_board: drawn('tex_board', 0.66, 0, { envMapIntensity: 0.6 }), tex_boardback: drawn('tex_boardback', 0.45), tex_esp32: drawn('tex_esp32', 0.42), tex_pi: drawn('tex_pi', 0.42), tex_can: drawn('tex_can', 0.35, 0.85), tex_battery: drawn('tex_battery', 0.38, 0.5), tex_canon: drawn('tex_canon', 0.5), tex_r7: drawn('tex_r7', 0.5),
  // The monitor: the second picture of Nethan, with editing panels that can be faded over it.
  screen_photo: () => {
    const m = new THREE.MeshStandardMaterial({ color: 0, roughness: 0.3, envMapIntensity: 0.3, emissive: 0xffffff, emissiveIntensity: 0.9, emissiveMap: picture(`${also.film}-${settings.size}.jpg`, { flip: true }) });
    const ui = { value: tex('screen_ui') }, uUi = { value: 1 };
    m.userData.ui = uUi;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { tUi: ui, uUi });
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tUi; uniform float uUi;')
        // Crop the picture to the 16:9 screen, then lay the panels over it.
        .replace('#include <emissivemap_fragment>', `vec2 q = vEmissiveMapUv; vec2 c = vec2(q.x, (.5 - q.y) * ${((also.ratio * 9) / 16).toFixed(5)} + ${(1 - also.eyes).toFixed(5)});
          vec3 pic = texture2D(emissiveMap, c).rgb; vec4 panel = texture2D(tUi, q); totalEmissiveRadiance *= mix(pic, panel.rgb, panel.a * uUi);`);
    };
    return m;
  },
};
for (const [k, v] of Object.entries({ ...pictures.prints, ...pictures.frames })) library[k] = photo(v);
// The looper and pedals: color, roughness, metalness, glow.
const pedals: [string, number, number, number?][] = [['#222328', 0.55, 0.6], ['#282a30', 0.45, 0.6], ['#ffffff', 0.3, 0, 0.8], ['#050506', 0.8, 0], ['#d8d9db', 0.4, 0], ['#e6e8ea', 0.14, 1], ['#d64a2e', 0.4, 0, 0.5], ['#4faf62', 0.4, 0, 0.35], ['#17181a', 0.5, 0], ['#c9c9c9', 0.5, 0], ['#17181a', 0.5, 0.5], ['#0d0d0f', 0.9, 0], ['#a8402a', 0.38, 0.35], ['#d64a2e', 0.3, 0, 0.9], ['#3a5f58', 0.38, 0.35], ['#eab54a', 0.3, 0, 0.9], ['#c7a677', 0.38, 0.35], ['#0c0c0d', 0.7, 0]];
pedals.forEach(([c, r, m, e], i) => { library[`pedal_${i}`] = e ? glow(c, e) : M(c, r, m); });

export function makeMaterial(name: string) {
  const make = library[name];
  if (!make) console.warn('no material for', name);
  const m = (make ?? M(0x222225, 0.5))();
  m.name = name;
  return m;
}
