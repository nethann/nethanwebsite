import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { pointer } from '../core/stage.js';
import { along, entrance, FLOOR, home, large, place, walls } from './layout';
import type { Photo } from './photos';
import { frame, gallery, get, select, set, useView } from './state';
import { load, paper, release } from './textures';
import { tier } from '../home/quality';

/** Layer 1 is drawn after the room has been blurred, so the selected print stays sharp. */
export const FRONT = 1;
const vert = 'varying vec2 q; varying vec3 n, v; void main(){ q = uv; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';
/** Color is the photograph's own. Light only ever takes brightness away, and is even once selected. */
const frag = `uniform sampler2D map; uniform float uLight, uFocus, uHover; varying vec2 q; varying vec3 n, v;
  void main(){ vec3 c = texture2D(map, q).rgb; float pool = mix(.86 + .14 * smoothstep(1.15, .1, distance(q, vec2(.5, .74))), 1., uFocus);
    float sheen = pow(1. - abs(dot(normalize(n), normalize(v))), 3.) * .22;
    c = c * pool * uLight + vec3(1., .86, .7) * sheen * uLight * (1. - step(.999, abs(n.z)) );
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`;
const e = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), C = new THREE.Quaternion(), T = new THREE.Vector3();
const TURN = Math.PI * 2, mix = THREE.MathUtils.lerp, step01 = THREE.MathUtils.smoothstep;

/** One print: a thin sheet with a front, a back and edges, hanging in the dark. */
export function FloatingPhotograph({ photo, index }: { photo: Photo; index: number }) {
  const { size, camera, invalidate } = useThree();
  const aspect = size.width / size.height, own = useMemo(() => place(photo.id, aspect), [photo.id, aspect]), first = useMemo(() => entrance(photo.id, aspect), [photo.id, aspect]), w = own.h * photo.ratio;
  const body = useRef<THREE.Group>(null!), sheet = useRef<THREE.Mesh>(null!), ghost = useRef<THREE.Mesh>(null!), pool = useRef<THREE.Mesh>(null!), wall = useRef<THREE.Mesh>(null);
  const selected = useView((s) => s.selected === photo.id);
  const live = useMemo(() => ({ yaw: 0, hover: 0, light: 0, near: false, big: false, dir: 1, was: false }), []);
  const blank = useMemo(() => { const t = new THREE.DataTexture(new Uint8Array([14, 13, 12, 255]), 1, 1); t.needsUpdate = true; return t; }, []);
  const u = useMemo(() => ({ map: { value: blank as THREE.Texture }, uLight: { value: 0 }, uFocus: { value: 0 }, uHover: { value: 0 } }), [blank]);
  // All in the transparent pass, so the light on the walls can be drawn first and never veil a print.
  const mats = useMemo(() => {
    const edge = new THREE.MeshBasicMaterial({ color: '#8d857a', transparent: true }), front = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true });
    const back = new THREE.MeshBasicMaterial({ color: '#8f8880', transparent: true });
    return { list: [edge, edge, edge, edge, front, back], edge, back };
  }, [u]);

  // Small file at once, sharper ones as they are needed.
  const show = useMemo(() => { let rank = 0; return { put: (t: THREE.Texture | null, r: number) => { if (r < rank) return; if (t) { rank = r; u.map.value = t; } else if (!rank) u.map.value = paper(photo, true); invalidate(); }, drop: (r: number) => { rank = r; } }; }, [u, photo, invalidate]);
  useEffect(() => { load(photo, 'thumbnail').then((t) => show.put(t, 1)); }, [photo, show]);
  useEffect(() => {
    if (!selected) return;
    let on = true;
    if (!mats.back.map) { mats.back.map = paper(photo); mats.back.needsUpdate = true; }
    load(photo, 'medium').then((t) => on && show.put(t, 2)); load(photo, 'src').then((t) => on && show.put(t, 3));
    return () => { on = false; if (live.big) return; load(photo, 'medium').then((t) => { if (t) { show.drop(2); u.map.value = t; } release(photo, 'src'); }); };
  }, [selected, photo, show, mats, live, u]);

  useFrame(({ clock }, dt) => {
    const b = body.current, cam = camera as THREE.PerspectiveCamera, time = clock.elapsedTime, k = 1 - Math.exp(-Math.min(dt, 0.1) * 5);
    const s = along(gallery.t), arrived = home(first, s), at = arrived ? own : first!, size1 = at.h / own.h; // the opening's photographs hang at the entrance first
    const d = cam.position.z - at.z; // how far ahead it is
    const f = selected ? gallery.focus : 0, v = get();
    const near = d > -3 && d < 30;
    if (near !== live.near) { live.near = near; if (near) load(photo, 'medium').then((t) => show.put(t, 2)); else if (tier === 'low' && !selected) { load(photo, 'thumbnail').then((t) => { if (t && !live.near) { show.drop(1); u.map.value = t; release(photo, 'medium'); } }); } }
    if (tier === 'high' && large.has(photo.id)) { const big = d > -2 && d < 20; if (big !== live.big) { live.big = big; if (big) load(photo, 'src').then((t) => show.put(t, 3)); } }
    b.visible = selected || (d > -2.5 && d < 46);
    ghost.current.visible = pool.current.visible = b.visible && !selected; if (wall.current) wall.current.visible = arrived > 0 && d > -4 && d < 46;
    if (!b.visible) return;

    // Hanging: a slow drift, and a slight turn toward whoever is passing.
    const hover = v.hover === photo.id && !v.selected ? 1 : 0; live.hover += (hover - live.hover) * k;
    const toward = Math.atan2(cam.position.x - at.x, Math.max(2.5, d)), sway = selected && f > 0.98 ? 0 : 1;
    const want = at.turn + THREE.MathUtils.clamp(toward - at.turn, -0.7, 0.7) * (0.3 + 0.45 * live.hover);
    live.yaw += (want - live.yaw) * (live.was ? k * 0.7 : 1); live.was = true;
    const drift = Math.sin(time * 0.32 + index * 1.7) * 0.045 * sway;
    P.set(at.x, at.y + drift, at.z + live.hover * 0.25); e.set(Math.sin(time * 0.27 + index) * 0.012, live.yaw + Math.sin(time * 0.21 + index * 2.3) * 0.018, 0); Q.setFromEuler(e);
    let scale = size1 * (1 + live.hover * 0.035);

    if (f > 0 || (selected && gallery.flip)) {
      // The flight, worked out in the visitor's own space so it always grows and never cuts a corner.
      const r = frame(size.width, size.height, photo.ratio), tan = Math.tan((cam.fov * Math.PI) / 360);
      T.copy(P).applyMatrix4(cam.matrixWorldInverse); const z0 = Math.max(1.2, -T.z), z1 = 4.2, s0 = (own.h * scale) / z0, s1 = ((r.h / size.height) * 2 * tan);
      const z = mix(z0, z1, f), sx = T.x / z0, sy = T.y / z0;
      const ex = (((r.x + r.w / 2) / size.width) * 2 - 1) * tan * cam.aspect, ey = (1 - ((r.y + r.h / 2) / size.height) * 2) * tan;
      const arc = Math.sin(f * Math.PI);
      if (f < 0.02) live.dir = sx > ex ? -1 : 1;
      P.set((mix(sx, ex, f) + arc * live.dir * -0.03) * z, (mix(sy, ey, f) + arc * 0.035) * z, -z).applyMatrix4(cam.matrixWorld);
      scale = (Math.exp(mix(Math.log(s0), Math.log(s1), f)) * z) / own.h;
      C.copy(cam.quaternion).invert().multiply(Q); e.setFromQuaternion(C, 'YXZ');
      e.set(e.x * (1 - f) + arc * 0.09, mix(e.y, live.dir * TURN, f) + gallery.flip * Math.PI / 2, e.z * (1 - f) + arc * live.dir * 0.05, 'YXZ');
      Q.setFromEuler(e).premultiply(cam.quaternion);
    }
    b.position.copy(P); b.quaternion.copy(Q); b.scale.setScalar(scale);
    sheet.current.layers.set(selected ? FRONT : 0);

    // Light: up on entering, nearest first, and falling away into the distance.
    const wake = step01(gallery.awake * 3.4 - Math.min(2.3, Math.max(0, d) * 0.075) - (index % 3) * 0.12, 0, 1);
    const fresh = arrived || 1, far = 1 - step01(d, 15, 44), light = fresh * (0.06 + 0.94 * wake) * (0.08 + 0.92 * far) * (0.86 + 0.14 * live.hover);
    live.light += (light - live.light) * k; if (fresh < 1) live.light = Math.min(live.light, light); const l = mix(live.light, 1, f);
    u.uLight.value = l; u.uFocus.value = f; mats.edge.color.setScalar(0.24 * l); mats.back.color.setScalar(l);
    const g = ghost.current; g.scale.set(size1, -size1, 1); g.position.set(at.x, 2 * FLOOR - at.y - drift, at.z); pool.current.position.set(at.x, FLOOR + 0.01, at.z + 0.4); pool.current.scale.setScalar(size1); g.rotation.y = live.yaw; (g.material as THREE.ShaderMaterial).uniforms.uLight.value = live.light;
    (pool.current.material as THREE.ShaderMaterial).uniforms.uLight.value = live.light; if (wall.current) { const wu = (wall.current.material as THREE.ShaderMaterial).uniforms; wu.uLight.value = live.light * (selected ? 1 - f * 0.6 : 1); wu.uNear.value = step01(d, 0.5, 5); }
  });

  // Links and buttons of the page lie over the 3D and come first.
  const usable = (x: { nativeEvent: Event }) => !get().selected && !get().sheet && live.light > 0.18 && !(x.nativeEvent.target as Element).closest?.('a, button, .sheet');
  const side = Math.sign(own.x || 1), ww = w + 4.6 * (1 - 0.4 * (own.h < 4 ? 1 : 0)), wh = 9.6;
  return (
    <>
      <group ref={body}>
        <mesh ref={sheet} renderOrder={1} material={mats.list}
          onPointerOver={(x) => { if (!usable(x) || !pointer.fine || x.pointerType === 'touch') return; x.stopPropagation(); set({ hover: photo.id }); document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { if (get().hover === photo.id) set({ hover: null }); document.body.style.cursor = ''; }}
          onPointerDown={(x) => { if (usable(x)) load(photo, 'src'); }}
          onClick={(x) => { if (x.delta > 8 || !usable(x)) return; x.stopPropagation(); document.body.style.cursor = ''; select(photo.id); }}>
          <boxGeometry args={[w, own.h, 0.03]} />
        </mesh>
      </group>
      {/* Its reflection in the polished floor, and the light that falls below it. */}
      <mesh ref={ghost} scale-y={-1} renderOrder={0} raycast={() => null}>
        <planeGeometry args={[w, own.h]} />
        <shaderMaterial transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} uniforms={{ map: u.map, uLight: { value: 0 }, uH: { value: own.h } }}
          vertexShader="varying vec2 q; varying float y; void main(){ q = uv; vec4 m = modelMatrix * vec4(position, 1.); y = m.y; gl_Position = projectionMatrix * viewMatrix * m; }"
          fragmentShader={`uniform sampler2D map; uniform float uLight; varying vec2 q; varying float y;
            void main(){ float deep = ${FLOOR.toFixed(2)} - y; if (deep < 0.) discard; vec3 c = vec3(0.); float b = .006 + deep * .01;
              for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) c += textureLod(map, clamp(q + vec2(float(i), float(j) * 1.8) * b, .002, .998), 3.5).rgb;
              vec2 e = smoothstep(vec2(0.), vec2(.1), q) * smoothstep(vec2(0.), vec2(.1), 1. - q);
              gl_FragColor = vec4(c / 25. * uLight * .2 * e.x * e.y * exp(-deep * .32), 1.); }`} />
      </mesh>
      <mesh ref={pool} position={[own.x, FLOOR + 0.01, own.z + 0.4]} rotation-x={-Math.PI / 2} renderOrder={0} raycast={() => null}>
        <planeGeometry args={[w * 2.6 + 2, w * 1.7 + 2.6]} />
        <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={{ uLight: { value: 0 } }}
          vertexShader="varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
          fragmentShader="uniform float uLight; varying vec2 q; void main(){ float r = length(q); gl_FragColor = vec4(vec3(1., .72, .46) * .05 * uLight * pow(max(0., 1. - r), 1.8), 1.); }" />
      </mesh>
      {walls.has(photo.id) && (
        <mesh ref={wall} position={[own.x + side * 0.75 * (aspect < 1 ? 0.3 : 1), FLOOR + wh / 2, own.z - 1.5]} rotation-y={own.turn * 0.35} renderOrder={-1} raycast={() => null}>
          <planeGeometry args={[ww, wh]} />
          <shaderMaterial transparent depthWrite={false} uniforms={{ uLight: { value: 0 }, uNear: { value: 1 }, uS: { value: new THREE.Vector2(ww / 2, wh / 2) }, uP: { value: new THREE.Vector4(-side * 0.75 * (aspect < 1 ? 0.3 : 1), own.y - FLOOR - wh / 2, w / 2, own.h / 2) } }}
            vertexShader="varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
            fragmentShader={`uniform float uLight, uNear; uniform vec2 uS; uniform vec4 uP; varying vec3 p;
              float hash(vec2 x){ return fract(sin(dot(x, vec2(127.1, 311.7))) * 43758.5453); }
              float noise(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
              // Soft shadow of a rectangle, lit from above and in front.
              float box(vec2 a, vec2 h, float s){ vec2 q = smoothstep(-h - s, -h + s, a) * smoothstep(-h - s, -h + s, -a); return q.x * q.y; }
              void main(){ float tex = .86 + .16 * noise(p.xy * 2.3) + .1 * noise(p.xy * 9.) + .05 * noise(p.xy * 40.);
                vec2 a = p.xy - uP.xy; float r = length((a - vec2(0., uP.w * .55)) / vec2(uP.z * 1.9 + .8, uP.w * 1.75 + .8));
                float lamp = pow(max(0., 1. - r * .82), 1.7), shade = 1. - .9 * box(a + vec2(0., .55), uP.zw, .5);
                vec3 c = vec3(.105, .098, .092) * tex * (.035 + lamp * shade * 1.35 * uLight) * vec3(1., .86, .72);
                vec2 k = smoothstep(vec2(0.), vec2(1.7, 2.6), uS - abs(p.xy)); gl_FragColor = vec4(c, k.x * k.y * uNear);
                #include <colorspace_fragment>
              }`} />
        </mesh>
      )}
    </>
  );
}
