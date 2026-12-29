import { PerformanceMonitor } from '@react-three/drei';
import { advance, Canvas, useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { settings, tier } from '../home/quality';
import { FloatingPhotograph } from './FloatingPhotograph';
import { Hall } from './Hall';
import { along, entrance, home, place } from './layout';
import { opening } from './opening';
import { byId, photos } from './photos';
import { gallery, get, useView } from './state';
import { load, useRenderer } from './textures';
import { Lens, Visitor } from './Visitor';

/** The name of the print under the pointer, set just below its lower left corner. */
function HoverLabel() {
  const { size, camera } = useThree();
  useFrame(() => {
    const el = document.getElementById('hovername'); if (!el) return;
    const id = get().hover, on = id && !get().selected;
    el.classList.toggle('on', !!on);
    if (!on) return;
    const p = byId[id], k = size.width / size.height, first = entrance(id, k), a = home(first, along(gallery.t)) ? place(id, k) : first!, v = new THREE.Vector3(-(a.h * p.ratio) / 2, -a.h / 2, 0).applyEuler(new THREE.Euler(0, a.turn * 0.4, 0)).add(new THREE.Vector3(a.x, a.y, a.z)).project(camera);
    if (el.textContent !== p.title) el.textContent = p.title;
    const x = Math.min(size.width - el.offsetWidth - 20, Math.max(20, (v.x * 0.5 + 0.5) * size.width)), y = Math.min(size.height - 96, (0.5 - v.y * 0.5) * size.height + 12);
    el.style.transform = `translate(${x}px, ${y}px)`;
  });
  return null;
}

function Enter({ still, onReady }: { still: boolean; onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    useRenderer(gl);
    // Wait briefly for the first prints, then bring the lights up.
    let on = true;
    Promise.race([Promise.all(opening().map((id) => load(byId[id], 'thumbnail'))), new Promise((r) => setTimeout(r, 3500))]).then(() => {
      if (!on) return;
      onReady();
      if (still) { gallery.awake = 1; let k = 1; Object.assign(window, { __draw: (n = 1, dt = 0.033) => { for (let i = 0; i < n; i++) advance((k += dt)); } }); return; }
      gsap.to(gallery, { awake: 1, duration: 3.6, ease: 'sine.inOut', delay: 0.15 });
    });
    return () => { on = false; };
  }, [gl, still, onReady]);
  return null;
}

export function Gallery({ still, onReady, onFail }: { still: boolean; onReady: () => void; onFail: (why: string) => void }) {
  const [dpr, setDpr] = useState(Math.min(devicePixelRatio, settings.dpr));
  // The room rests while the quick browse view covers it.
  const sheet = useView((v) => v.sheet), [rest, setRest] = useState(false);
  useEffect(() => { if (!sheet) { setRest(false); return; } const t = setTimeout(() => setRest(true), 700); return () => clearTimeout(t); }, [sheet]);
  return (
    <Canvas flat dpr={dpr} frameloop={still ? 'never' : rest ? 'demand' : 'always'} eventSource={document.getElementById('root')!} eventPrefix="client"
      camera={{ fov: 38, near: 0.3, far: 90 }}
      gl={(p) => {
        let r: THREE.WebGLRenderer | null = null;
        for (const o of [{ antialias: true, powerPreference: 'high-performance' as const }, { antialias: false, powerPreference: 'low-power' as const }]) { try { r = new THREE.WebGLRenderer({ canvas: p.canvas as HTMLCanvasElement, alpha: false, ...o }); break; } catch { /* ask for less */ } }
        if (!r) { onFail('no 3D graphics'); throw new Error('no WebGL'); }
        r.toneMapping = THREE.NoToneMapping; // photographs keep their own color
        r.setClearColor('#0b0b0c', 1);
        return r;
      }}>
      <Visitor still={still} />
      <Hall dust={tier === 'low' ? 60 : 150} />
      {photos.map((p, i) => <FloatingPhotograph key={p.id} photo={p} index={i} />)}
      <HoverLabel />
      <Lens taps={tier === 'high' ? 40 : 24} />
      <Enter still={still} onReady={onReady} />
      {!still && <PerformanceMonitor ms={400} iterations={6} bounds={() => [42, 200]} flipflops={6} onDecline={() => setDpr((d) => Math.max(0.75, d * 0.82))} />}
    </Canvas>
  );
}
