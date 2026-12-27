import { advance, Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { CameraLens } from './CameraLens';
import { CameraRig, focus } from './CameraRig';
import { Enclosure } from './Enclosure';
import { Environment, Equipment, useStudio } from './Environment';
import { Portrait } from './Portrait';
import { Guitar } from './Guitar';
import { captureRoom } from './light';
import { Lighting } from './Lighting';
import { setAniso } from './materials';
import { Post } from './Post';
import { settings } from './quality';
import { Ties } from './Ties';
import { Waves } from './Waves';

/** Runs once everything has loaded: takes the reflections, warms the shaders and lights the lamp. */
function Ready({ on, room, onReady }: { on: { value: number }; room: React.RefObject<THREE.Group | null>; onReady: () => void }) {
  const { gl, scene, camera, invalidate } = useThree();
  useStudio();
  useEffect(() => {
    let alive = true;
    const go = () => {
      if (!alive) return;
      const hide: THREE.Object3D[] = [];
      scene.traverse((o) => { if (o.userData.noReflect) hide.push(o); });
      scene.environment = captureRoom(gl, scene, hide);
      gl.compile(scene, camera);
      onReady(); invalidate();
    };
    // Give the light textures a moment so the reflections show the finished room.
    const m = THREE.DefaultLoadingManager;
    const old = m.onLoad; let done = false;
    const once = () => { if (!done) { done = true; m.onLoad = old; go(); } };
    m.onLoad = once; const id = setTimeout(once, 6000);
    m.itemStart('studio'); m.itemEnd('studio');
    return () => { alive = false; clearTimeout(id); };
  }, [gl, scene, camera, invalidate, onReady, on, room]);
  return null;
}

export function Studio({ still, onReady, onFail }: { still: boolean; onReady: () => void; onFail: (why: string) => void }) {
  const on = useMemo(() => ({ value: 0 }), []);
  const room = useRef<THREE.Group>(null);
  const [dpr, setDpr] = useState(Math.min(devicePixelRatio, settings.dpr));
  // Slower machines trade resolution first, then depth of field, for smoothness.
  const ease = () => setDpr((d) => { if (d <= 1) focus.off = true; return Math.max(0.7, d * 0.8); });
  const ready = useMemo(() => () => {
    onReady();
    if (still) { on.value = 1; let k = 1; Object.assign(window, { __draw: () => { for (let i = 0; i < 2; i++) advance((k += 0.033)); } }); return; }
    const t0 = performance.now();
    const warm = () => { const s = (performance.now() - t0) / 1000; on.value = Math.min(1, Math.max(0, s - 0.2) ** 2 / 5.8); if (on.value < 1) requestAnimationFrame(warm); };
    warm();
  }, [on, onReady, still]);
  return (
    <Canvas
      dpr={dpr}
      frameloop={still ? 'never' : 'always'}
      shadows={settings.shadows ? { type: THREE.PCFShadowMap } : false}
      camera={{ fov: 36, near: 0.04, far: 90, position: [-1, 6.6, 19.5] }}
      gl={(p) => {
        const canvas = p.canvas as HTMLCanvasElement;
        let r: THREE.WebGLRenderer | null = null;
        for (const o of [{ antialias: !settings.post, powerPreference: 'high-performance' as const }, { antialias: true }, { antialias: false, powerPreference: 'low-power' as const }]) {
          try { r = new THREE.WebGLRenderer({ canvas, alpha: false, ...o }); break; } catch { /* ask for less */ }
        }
        if (!r) { onFail('no 3D graphics'); throw new Error('no WebGL'); }
        r.toneMapping = THREE.AgXToneMapping;
        r.toneMappingExposure = 1.45;
        setAniso(Math.min(8, r.capabilities.getMaxAnisotropy()));
        return r;
      }}
    >
      <color attach="background" args={['#050505']} />
      <Suspense fallback={null}>
        <group ref={room} name="room">
          <Environment />
          <Equipment />
          <Enclosure />
          <Guitar />
          <CameraLens />
          <Waves />
        </group>
        <Portrait />
        <Ready on={on} room={room} onReady={ready} />
      </Suspense>
      <Lighting on={on} />
      <CameraRig room={room} still={still} />
      <Suspense fallback={null}><Ties /></Suspense>
      <Post />
      {!still && <PerformanceMonitor ms={400} iterations={6} bounds={() => [42, 200]} flipflops={6} onDecline={ease} />}
    </Canvas>
  );
}
