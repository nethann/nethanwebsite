import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { floorAt, frame } from './compose';
import type { Photo } from './photos';
import { gallery, get, useView, walls } from './state';
import { load, paper, release } from './textures';

/** Layer 1 is drawn after the room has been blurred, so the selected print stays sharp. */
export const FRONT = 1;
const vert = 'varying vec2 q; varying vec3 n, v; void main(){ q = uv; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';
/** Color is the photograph's own. Light only ever takes brightness away, and is even once selected. */
const frag = `uniform sampler2D map; uniform float uLight, uFocus, uAlpha; varying vec2 q; varying vec3 n, v;
  void main(){ vec3 c = texture2D(map, q).rgb; float pool = mix(.86 + .14 * smoothstep(1.15, .1, distance(q, vec2(.5, .74))), 1., uFocus);
    float sheen = pow(1. - abs(dot(normalize(n), normalize(v))), 3.) * .22;
    c = c * pool * uLight + vec3(1., .86, .7) * sheen * uLight * (1. - step(.999, abs(n.z)) );
    gl_FragColor = vec4(c, uAlpha);
    #include <colorspace_fragment>
  }`;
const e = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), C = new THREE.Quaternion(), T = new THREE.Vector3();
const TURN = Math.PI * 2, mix = THREE.MathUtils.lerp, step01 = THREE.MathUtils.smoothstep;

/** One print: a thin sheet with a front, a back and edges, hanging in the dark. */
export function FloatingPhotograph({ photo, index }: { photo: Photo; index: number }) {
  const { size, camera, invalidate } = useThree(), FLOOR = floorAt(size.width, size.height), ratio = photo.ratio;
  const body = useRef<THREE.Group>(null!), sheet = useRef<THREE.Mesh>(null!), ghost = useRef<THREE.Mesh>(null!), pool = useRef<THREE.Mesh>(null!), wall = useRef<THREE.Mesh>(null);
  const selected = useView((s) => s.selected === photo.id);
  // Where it is now: the middle, the printed height, the turn, and how present it is.
  const live = useMemo(() => ({ x: 0, y: 0, z: -9, h: 3, yaw: 0, on: 0, dim: 1, hover: 0, dir: 1, held: false, out: 0 }), []);
  const blank = useMemo(() => { const t = new THREE.DataTexture(new Uint8Array([14, 13, 12, 255]), 1, 1); t.needsUpdate = true; return t; }, []);
  const u = useMemo(() => ({ map: { value: blank as THREE.Texture }, uLight: { value: 0 }, uFocus: { value: 0 }, uAlpha: { value: 0 } }), [blank]);
  // All in the transparent pass, so the light on the walls can be drawn first and never veil a print.
  const mats = useMemo(() => {
    const edge = new THREE.MeshBasicMaterial({ color: '#8d857a', transparent: true }), front = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true });
    const back = new THREE.MeshBasicMaterial({ color: '#8f8880', transparent: true });
    return { list: [edge, edge, edge, edge, front, back], edge, back };
  }, [u]);

  // Nothing is loaded until the print is about to hang. Then the small file, and a sharper one after it.
  const show = useMemo(() => { let rank = 0; return { rank: () => rank, put: (t: THREE.Texture | null, r: number) => { if (r < rank) return; if (t) { rank = r; u.map.value = t; } else if (!rank) u.map.value = paper(photo, true); invalidate(); }, drop: (r: number) => { rank = r; } }; }, [u, photo, invalidate]);
  const hold = () => { if (live.held) return; live.held = true; load(photo, 'thumbnail').then((t) => show.put(t, 1)); load(photo, 'medium').then((t) => { if (live.held) show.put(t, 2); }); };
  const letGo = () => { live.held = false; load(photo, 'thumbnail').then((t) => { if (!t || live.held) return; show.drop(1); u.map.value = t; release(photo, 'medium'); }); };
  useEffect(() => {
    if (!selected) return;
    let on = true; hold();
    if (!mats.back.map) { mats.back.map = paper(photo); mats.back.needsUpdate = true; }
    load(photo, 'src').then((t) => on && show.put(t, 3));
    return () => { on = false; load(photo, 'medium').then((t) => { if (t) { show.drop(2); u.map.value = t; } release(photo, 'src'); }); };
  }, [selected, photo, show, mats, live, u]); // eslint-disable-line

  useFrame(({ clock }, raw) => {
    const b = body.current, cam = camera as THREE.PerspectiveCamera, time = clock.elapsedTime, dt = Math.min(raw, 0.1), v = get();
    const f = selected ? gallery.focus : 0, from = walls.opening.get(photo.id), to = walls.room.get(photo.id), k = gallery.k, m = step01(k, 0, 1);
    // Its place: at the opening, in the room, or on the way from one to the other.
    const goal = from && to ? 1 : from ? 1 - step01(k, 0, 0.55) : to ? step01(k, 0.35, 0.95) : 0, a = from ?? to, c = to ?? from;
    const late = performance.now() - walls.at < (a?.wait ?? 0) * 1000 && !selected, want = selected ? 1 : late ? 0 : goal;
    if (want > 0.01) { live.out = 0; hold(); } else if (live.held && live.on < 0.01 && (live.out += dt) > 4) letGo(); // kept a little longer, for visitors who go back and forth
    const snap = walls.snap.get(photo.id);
    if (snap) { walls.snap.delete(photo.id); Object.assign(live, { x: snap.x, y: snap.y, z: snap.z, h: snap.h, yaw: snap.turn, on: 1, dim: 1 }); }
    const quick = 1 - Math.exp(-dt * 4.6);
    if (a && c && (want > 0 || !live.on)) {
      const x = mix(a.x, c.x, m), y = mix(a.y, c.y, m), z = mix(a.z, c.z, m) - Math.sin(m * Math.PI) * (from && to ? 1.2 : 0), h = mix(a.h, c.h, m), yaw = mix(a.turn, c.turn, m);
      if (live.on < 0.01 && !selected) Object.assign(live, { x: x + gallery.dir * (k > 0.5 ? 1.5 : 0), y, z: z - 2.4, h, yaw: yaw - gallery.dir * 0.35, dim: c.dim }); // steps forward out of the dark
      const s = selected && f > 0 ? 1 : quick;
      live.x += (x - live.x) * s; live.y += (y - live.y) * s; live.z += (z - live.z) * s; live.h += (h - live.h) * s; live.yaw += (yaw - live.yaw) * s; live.dim += (mix(a.dim, c.dim, m) - live.dim) * quick;
    } else if (live.on > 0) { live.x -= gallery.dir * dt * 2.2 * (1 - live.on * 0.5); live.z += dt * 1.6; } // passes by on the other side
    const pace = want < live.on ? 7 : 4.2; live.on += (want - live.on) * (1 - Math.exp(-dt * pace)); if (want < 0.01 && live.on < 0.012) live.on = 0; if (selected) live.on = Math.max(live.on, 1);
    b.visible = live.on > 0; const room = b.visible && !selected && v.look === 'gallery'; ghost.current.visible = pool.current.visible = room; if (wall.current) wall.current.visible = b.visible && v.look === 'gallery';
    if (!b.visible) return;

    // Hanging: a slow drift, and a slight step toward whoever points at it.
    const hover = v.hover === photo.id && !v.selected ? 1 : 0, still = v.look === 'sheet' ? 0 : 1; live.hover += (hover - live.hover) * quick;
    const drift = Math.sin(time * 0.32 + index * 1.7) * 0.03 * still, H = live.h;
    P.set(live.x, live.y + drift, live.z); e.set(Math.sin(time * 0.27 + index) * 0.01 * still, live.yaw * (1 - live.hover * 0.8) + Math.sin(time * 0.21 + index * 2.3) * 0.014 * still, 0); Q.setFromEuler(e);
    let scale = 1 + live.hover * 0.03;

    if (f > 0 || (selected && gallery.flip)) {
      // The flight, worked out in the visitor's own space so it always grows and never cuts a corner.
      const r = frame(v.w || size.width, v.h || size.height, ratio), tan = Math.tan((cam.fov * Math.PI) / 360);
      T.copy(P).applyMatrix4(cam.matrixWorldInverse); const z0 = Math.max(1.2, -T.z), z1 = 4.2, s0 = (H * scale) / z0, s1 = ((r.h / size.height) * 2 * tan);
      const z = mix(z0, z1, f), sx = T.x / z0, sy = T.y / z0;
      const ex = (((r.x + r.w / 2) / size.width) * 2 - 1) * tan * cam.aspect, ey = (1 - ((r.y + r.h / 2) / size.height) * 2) * tan;
      const arc = Math.sin(f * Math.PI);
      if (f < 0.02) live.dir = sx > ex ? -1 : 1;
      P.set((mix(sx, ex, f) + arc * live.dir * -0.03) * z, (mix(sy, ey, f) + arc * 0.035) * z, -z).applyMatrix4(cam.matrixWorld);
      scale = (Math.exp(mix(Math.log(s0), Math.log(s1), f)) * z) / H;
      C.copy(cam.quaternion).invert().multiply(Q); e.setFromQuaternion(C, 'YXZ');
      e.set(e.x * (1 - f) + arc * 0.09, mix(e.y, live.dir * TURN, f) + gallery.flip * Math.PI / 2, e.z * (1 - f) + arc * live.dir * 0.05, 'YXZ');
      Q.setFromEuler(e).premultiply(cam.quaternion);
    }
    b.position.copy(P); b.quaternion.copy(Q); b.scale.set(H * ratio * scale, H * scale, 1);
    sheet.current.layers.set(selected ? FRONT : 0);

    // Light: up on entering, one print after another, and a little lower behind the title.
    const wake = step01(gallery.awake * 2.2 - (from?.wait ?? 0) * 3.4, 0, 1), light = (0.05 + 0.95 * wake) * live.dim * (0.9 + 0.1 * live.hover), l = mix(light, 1, f), on = selected ? 1 : live.on;
    u.uLight.value = l; u.uFocus.value = f; u.uAlpha.value = on; mats.edge.color.setScalar(0.24 * l); mats.back.color.setScalar(l); mats.edge.opacity = mats.back.opacity = on; for (const x of mats.list) x.depthWrite = on > 0.98;
    const g = ghost.current; g.position.set(live.x, 2 * FLOOR - live.y - drift, live.z); g.rotation.y = live.yaw; g.scale.set(H * ratio, -H, 1); (g.material as THREE.ShaderMaterial).uniforms.uLight.value = light * on;
    pool.current.position.set(live.x, FLOOR + 0.01, live.z + 0.4); pool.current.scale.set(H * ratio * 2.6 + 2, H * ratio * 1.7 + 2.6, 1); (pool.current.material as THREE.ShaderMaterial).uniforms.uLight.value = light * on;
    if (wall.current) {
      const wu = (wall.current.material as THREE.ShaderMaterial).uniforms, ww = H * ratio + 3.4, wh = H + 3.6; wall.current.position.set(live.x, live.y, live.z - 1.5); wall.current.scale.set(ww, wh, 1); wall.current.rotation.y = live.yaw * 0.35;
      wu.uLight.value = light * (selected ? 1 - f * 0.6 : 1); wu.uNear.value = on * live.dim; wu.uS.value.set(ww / 2, wh / 2); wu.uP.value.set(0, 0, (H * ratio) / 2, H / 2);
    }
  });

  return (
    <>
      <group ref={body}>
        <mesh ref={sheet} renderOrder={1} material={mats.list} raycast={() => null}><boxGeometry args={[1, 1, 0.03]} /></mesh>
      </group>
      {/* Its reflection in the polished floor, and the light that falls below it. */}
      <mesh ref={ghost} renderOrder={0} raycast={() => null}>
        <planeGeometry />
        <shaderMaterial transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} uniforms={{ map: u.map, uLight: { value: 0 }, uFloor: { value: FLOOR } }}
          vertexShader="varying vec2 q; varying float y; void main(){ q = uv; vec4 m = modelMatrix * vec4(position, 1.); y = m.y; gl_Position = projectionMatrix * viewMatrix * m; }"
          fragmentShader={`uniform sampler2D map; uniform float uLight, uFloor; varying vec2 q; varying float y;
            void main(){ float deep = uFloor - y; if (deep < 0.) discard; vec3 c = vec3(0.); float b = .006 + deep * .01;
              for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) c += textureLod(map, clamp(q + vec2(float(i), float(j) * 1.8) * b, .002, .998), 3.5).rgb;
              vec2 e = smoothstep(vec2(0.), vec2(.1), q) * smoothstep(vec2(0.), vec2(.1), 1. - q);
              gl_FragColor = vec4(c / 25. * uLight * .2 * e.x * e.y * exp(-deep * .32), 1.); }`} />
      </mesh>
      <mesh ref={pool} rotation-x={-Math.PI / 2} renderOrder={0} raycast={() => null}>
        <planeGeometry />
        <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={{ uLight: { value: 0 } }}
          vertexShader="varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
          fragmentShader="uniform float uLight; varying vec2 q; void main(){ float r = length(q); gl_FragColor = vec4(vec3(1., .72, .46) * .05 * uLight * pow(max(0., 1. - r), 1.8), 1.); }" />
      </mesh>
      {index % 2 === 0 && (
        <mesh ref={wall} renderOrder={-1} raycast={() => null}>
          <planeGeometry />
          <shaderMaterial transparent depthWrite={false} uniforms={{ uLight: { value: 0 }, uNear: { value: 1 }, uS: { value: new THREE.Vector2(1, 1) }, uP: { value: new THREE.Vector4() } }}
            vertexShader="uniform vec2 uS; varying vec3 p; void main(){ p = position * vec3(uS * 2., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }"
            fragmentShader={`uniform float uLight, uNear; uniform vec2 uS; uniform vec4 uP; varying vec3 p;
              float hash(vec2 x){ return fract(sin(dot(x, vec2(127.1, 311.7))) * 43758.5453); }
              float noise(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
              // Soft shadow of a rectangle, lit from above and in front.
              float box(vec2 a, vec2 h, float s){ vec2 q = smoothstep(-h - s, -h + s, a) * smoothstep(-h - s, -h + s, -a); return q.x * q.y; }
              void main(){ float tex = .86 + .16 * noise(p.xy * 2.3) + .1 * noise(p.xy * 9.) + .05 * noise(p.xy * 40.);
                vec2 a = p.xy - uP.xy; float r = length((a - vec2(0., uP.w * .55)) / vec2(uP.z * 1.9 + .8, uP.w * 1.75 + .8));
                float lamp = pow(max(0., 1. - r * .82), 1.7), shade = 1. - .9 * box(a + vec2(0., .55), uP.zw, .5);
                vec3 c = vec3(.105, .098, .092) * tex * (.035 + lamp * shade * 1.35 * uLight) * vec3(1., .86, .72);
                vec2 k = smoothstep(vec2(0.), vec2(1.5, 1.7), uS - abs(p.xy)); gl_FragColor = vec4(c, k.x * k.y * uNear);
                #include <colorspace_fragment>
              }`} />
        </mesh>
      )}
    </>
  );
}
