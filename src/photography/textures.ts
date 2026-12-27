import * as THREE from 'three';
import { asset } from './asset';
import type { Photo } from './photos';

/** Image loading in three steps: small for everything, medium when near, large only when needed. */
export type Size = 'thumbnail' | 'medium' | 'src';
const loader = new THREE.TextureLoader();
let gl: THREE.WebGLRenderer | null = null;
export const useRenderer = (r: THREE.WebGLRenderer) => { gl = r; };
const kept = new Map<string, Promise<THREE.Texture | null>>();

export function load(p: Photo, size: Size) {
  const url = asset(p[size]);
  let t = kept.get(url);
  if (!t) {
    t = loader.loadAsync(url).then(async (x) => {
      x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = Math.min(8, gl?.capabilities.getMaxAnisotropy() ?? 1);
      await (x.image as HTMLImageElement).decode?.().catch(() => {});
      gl?.initTexture(x); // upload now, not in the middle of a movement
      return x;
    }).catch(() => { console.warn('photograph did not load:', url); kept.delete(url); return null; });
    kept.set(url, t);
  }
  return t;
}
export function release(p: Photo, size: Size) {
  const url = asset(p[size]), t = kept.get(url);
  if (t) { kept.delete(url); t.then((x) => x?.dispose()); }
}

/** The back of a print, with its title. Also stands in for a picture that failed to load. */
export function paper(p: Photo, front = false) {
  const c = document.createElement('canvas'), w = 512, h = Math.round(512 / p.ratio); c.width = w; c.height = h;
  const g = c.getContext('2d')!; g.fillStyle = front ? '#1b1a19' : '#2b2725'; g.fillRect(0, 0, w, h);
  if (!front) { const r = g.createLinearGradient(0, 0, w, h); r.addColorStop(0, 'rgba(255,225,190,.16)'); r.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
  g.fillStyle = front ? '#b9b1a5' : '#c9beae'; g.font = 'italic 500 34px "Bodoni Moda Variable", Didot, Georgia, serif'; g.fillText(p.title, 40, h - 78);
  g.font = '500 17px "Archivo Variable", Arial, sans-serif'; g.fillText(front ? 'This photograph could not be loaded' : 'Nethan Nagendran', 41, h - 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
