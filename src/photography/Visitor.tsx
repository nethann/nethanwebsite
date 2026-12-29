import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { pointer } from '../core/stage.js';
import { fov } from './compose';
import { FRONT } from './FloatingPhotograph';
import { gallery, get, walls } from './state';

/** The visitor stands in one place, leans a little with the pointer, and is still while a photograph is selected. */
export function Visitor({ still }: { still: boolean }) {
  const v = useMemo(() => ({ x: 0, y: 0, at: new THREE.Vector3() }), []);
  useFrame(({ camera, size }, dt) => {
    const c = camera as THREE.PerspectiveCamera, a = size.width / size.height, calm = still || get().look === 'sheet' ? 0 : 1 - gallery.focus;
    if (calm > 0.99 || get().look === 'sheet') { const k = 1 - Math.exp(-dt * 2.2), on = calm > 0.99 && pointer.fine ? 1 : 0; v.x += (pointer.x * on - v.x) * k; v.y += (pointer.y * on - v.y) * k; }
    const arrive = (1 - gallery.awake) * 1.6; // a last step into the room as the lights come up
    c.position.set(v.x * 0.34, v.y * 0.2, arrive); v.at.set(0, 0, -9.4);
    c.fov = fov(size.width, size.height); c.aspect = a; c.lookAt(v.at); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }, -2);
  return null;
}

/**
 * Draws each frame in three steps: the room, the room again through a lens that can lose focus,
 * and the selected photograph on top, untouched by either.
 */
export function Lens({ taps }: { taps: number }) {
  const { gl, size } = useThree(), dpr = useThree((s) => s.viewport.dpr);
  const kit = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    const m = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, defines: { TAPS: taps },
      uniforms: { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, uRes: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2() }, uV: { value: 0 }, uT: { value: 0 } },
      vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
        uniform sampler2D tC; uniform highp sampler2D tD; uniform vec2 uRes, uNF; uniform float uV, uT; varying vec2 q;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float dep(vec2 p){ float d = texture2D(tD, p).x * 2. - 1.; return 2. * uNF.x * uNF.y / (uNF.y + uNF.x - d * (uNF.y - uNF.x)); }
        // In the gallery only what is very close or far away softens. With a photograph selected, everything does.
        float soft(float d){ return max(max(smoothstep(4.6, 1.4, d) * .5, smoothstep(19., 42., d) * .16), uV); }
        void main(){
          float d0 = dep(q), r0 = soft(d0); vec3 sum = vec3(0.); float w = 0.;
          if (r0 < .012 && uV < .01) { sum = texture2D(tC, q).rgb; w = 1.; }
          else { float R = uRes.y * .034 * r0, a = 0.; float lod = max(0., log2(R / sqrt(float(TAPS)) * 1.9));
            for (int i = 0; i < TAPS; i++) { float r = sqrt((float(i) + .5) / float(TAPS)); a += 2.39996; vec2 p = q + vec2(cos(a), sin(a)) * r * R / uRes;
              float k = mix(d0 < 4.6 ? 1. : step(d0 - 3., dep(p)), 1., uV); sum += textureLod(tC, p, lod).rgb * (k + .001); w += k + .001; } }
          vec3 c = sum / w; vec2 v = q - .5; c *= (1. - .42 * smoothstep(.2, .85, dot(v, v) * 2.1)) * (1. - .62 * uV);
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
          gl_FragColor.rgb += (hash(gl_FragCoord.xy + fract(uT) * 91.) - .5) * .014;
        }`,
    });
    const s = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false; s.add(quad);
    return { rt, m, s, cam: new THREE.Camera() };
  }, [taps]);
  useEffect(() => { const w = Math.round(size.width * dpr), h = Math.round(size.height * dpr); kit.rt.setSize(w, h); kit.m.uniforms.uRes.value.set(w, h); }, [kit, size, dpr]);
  useEffect(() => () => kit.rt.dispose(), [kit]);
  const rest = useMemo(() => ({ n: 0 }), []);
  useFrame(({ scene, camera, clock }) => {
    const c = camera as THREE.PerspectiveCamera, u = kit.m.uniforms, v = get();
    // Over the contact sheet only the selected print is drawn; the page itself is behind it.
    if (v.look === 'sheet' && v.selected) { rest.n = 0; gl.setRenderTarget(null); gl.autoClear = true; gl.setClearAlpha(0); c.layers.set(FRONT); gl.render(scene, c); c.layers.set(0); gl.setClearAlpha(1); return; }
    // Nothing is drawn while the prints are out of sight.
    const away = !v.selected && (v.past || (v.look === 'sheet' && v.laid && !walls.room.size)); rest.n = away ? rest.n + 1 : 0; if (rest.n > 60) return;
    u.uNF.value.set(c.near, c.far); u.uV.value = gallery.veil; u.uT.value = clock.elapsedTime;
    gl.autoClear = true; c.layers.set(0); gl.setRenderTarget(kit.rt); gl.render(scene, c);
    gl.setRenderTarget(null); gl.render(kit.s, kit.cam);
    if (gallery.focus > 0 || gallery.flip) { gl.autoClear = false; gl.clearDepth(); c.layers.set(FRONT); gl.render(scene, c); c.layers.set(0); gl.autoClear = true; }
  }, 1);
  return null;
}
