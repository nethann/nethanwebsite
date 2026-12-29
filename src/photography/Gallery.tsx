import { PerformanceMonitor } from '@react-three/drei';
import { advance, Canvas, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { settings, tier } from '../home/quality';
import { FloatingPhotograph } from './FloatingPhotograph';
import { Hall } from './Hall';
import { opening } from './opening';
import { byId, photos } from './photos';
import { arrange, gallery, set } from './state';
import { load, useRenderer } from './textures';
import { Lens, Visitor } from './Visitor';

/** Tells the page how large the canvas is, so both use the same measure. */
function Measure() {
  const h = useThree((s) => s.size.height);
  useEffect(() => { set({ canvas: h }); arrange(); }, [h]);
  return null;
}

function Enter({ still, onReady }: { still: boolean; onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    useRenderer(gl);
    // Wait briefly for the first prints, then bring the lights up.
    let on = true;
    Promise.race([Promise.all(opening().map((id) => load(byId[id], 'medium'))), new Promise((r) => setTimeout(r, 3500))]).then(() => {
      if (!on) return;
      onReady();
      if (still) { gallery.awake = 1; let k = 1; Object.assign(window, { __draw: (n = 1, dt = 0.033) => { for (let i = 0; i < n; i++) advance((k += dt)); } }); return; }
      gsap.to(gallery, { awake: 1, duration: 2.8, ease: 'sine.inOut', delay: 0.1 });
    });
    return () => { on = false; };
  }, [gl, still, onReady]);
  return null;
}

export function Gallery({ still, onReady, onFail }: { still: boolean; onReady: () => void; onFail: (why: string) => void }) {
  const [dpr, setDpr] = useState(Math.min(devicePixelRatio, settings.dpr));
  return (
    <Canvas flat dpr={dpr} frameloop={still ? 'never' : 'always'}
      camera={{ fov: 38, near: 0.3, far: 90 }}
      gl={(p) => {
        let r: THREE.WebGLRenderer | null = null;
        for (const o of [{ antialias: true, powerPreference: 'high-performance' as const }, { antialias: false, powerPreference: 'low-power' as const }]) { try { r = new THREE.WebGLRenderer({ canvas: p.canvas as HTMLCanvasElement, alpha: true, ...o }); break; } catch { /* ask for less */ } }
        if (!r) { onFail('no 3D graphics'); throw new Error('no WebGL'); }
        r.toneMapping = THREE.NoToneMapping; // photographs keep their own color
        r.setClearColor('#0b0b0c', 1);
        return r;
      }}>
      <Measure />
      <Visitor still={still} />
      <Hall dust={tier === 'low' ? 60 : 150} />
      {photos.map((p, i) => <FloatingPhotograph key={p.id} photo={p} index={i} />)}
      <Lens taps={tier === 'high' ? 40 : 24} />
      <Enter still={still} onReady={onReady} />
      {!still && <PerformanceMonitor ms={400} iterations={6} bounds={() => [42, 200]} flipflops={6} onDecline={() => setDpr((d) => Math.max(0.75, d * 0.82))} />}
    </Canvas>
  );
}
