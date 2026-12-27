import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { pointer } from '../core/stage.js';
import { along, eye } from './layout';
import { FRONT } from './FloatingPhotograph';
import { gallery } from './state';

/** The visitor: walks the path with the scroll bar and stands still while a photograph is selected. */
export function Visitor({ still }: { still: boolean }) {
  const v = useMemo(() => ({ x: 0, y: 0, at: new THREE.Vector3() }), []);
  useFrame(({ camera, size }, dt) => {
    const c = camera as THREE.PerspectiveCamera, a = size.width / size.height, f = eye(along(gallery.t), a), calm = still ? 0 : 1 - gallery.focus;
    if (calm > 0.99) { const k = 1 - Math.exp(-dt * 2.2); v.x += (pointer.x - v.x) * k; v.y += (pointer.y - v.y) * k; }
    const arrive = (1 - gallery.awake) * 1.6; // a last step into the room as the lights come up
    c.position.set(f.pos[0] + v.x * 0.28, f.pos[1] + v.y * 0.16, f.pos[2] + arrive); v.at.set(f.at[0] + v.x * 0.1, f.at[1], f.at[2]);
    c.fov = f.fov; c.aspect = a; c.lookAt(v.at); c.updateProjectionMatrix(); c.updateMatrixWorld();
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
        float soft(float d){ return max(max(smoothstep(4.6, 1.4, d) * .5, smoothstep(17., 42., d) * .16), uV); }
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
  useFrame(({ scene, camera, clock }) => {
    const c = camera as THREE.PerspectiveCamera, u = kit.m.uniforms;
    u.uNF.value.set(c.near, c.far); u.uV.value = gallery.veil; u.uT.value = clock.elapsedTime;
    gl.autoClear = true; c.layers.set(0); gl.setRenderTarget(kit.rt); gl.render(scene, c);
    gl.setRenderTarget(null); gl.render(kit.s, kit.cam);
    if (gallery.focus > 0 || gallery.flip) { gl.autoClear = false; gl.clearDepth(); c.layers.set(FRONT); gl.render(scene, c); c.layers.set(0); gl.autoClear = true; }
  }, 1);
  return null;
}
