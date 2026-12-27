import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { focus } from './CameraRig';
import { settings } from './quality';

/** The last step of each frame: depth of field, a faint halo, vignette and grain in one pass. */
export function Post() {
  const { gl, size } = useThree();
  const kit = useMemo(() => {
    if (!settings.post) return null;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    const m = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, uRes: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2() }, uF: { value: 5 }, uB: { value: 1 }, uT: { value: 0 } },
      vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
        uniform sampler2D tC; uniform highp sampler2D tD; uniform vec2 uRes, uNF; uniform float uF, uB, uT; varying vec2 q;
        float dep(vec2 p){ float d = texture2D(tD, p).x * 2. - 1.; return 2. * uNF.x * uNF.y / (uNF.y + uNF.x - d * (uNF.y - uNF.x)); }
        float coc(float d){ return clamp((d - uF) / d * 1.5, -1., 1.) * uB; } // thin lens, as a share of the largest blur
        vec3 grab(vec2 p){ vec3 c = min(texture2D(tC, p).rgb, vec3(14.)); return c / (1. + max(c.r, max(c.g, c.b))); } // averaging compressed values keeps small highlights from sparkling
        float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){
          float maxR = uRes.y * .0125, d0 = dep(q), c0 = abs(coc(d0)); vec3 base = grab(q), sum = base; float w = 1.;
          float a = ign(gl_FragCoord.xy) * 6.2832;
          if (uB > .01) for (int i = 1; i < 42; i++) {
            float r = sqrt(float(i) / 42.); a += 2.39996; vec2 o = vec2(cos(a), sin(a)) * r * maxR / uRes;
            float d = dep(q + o), c = abs(coc(d)); if (d > d0) c = min(c, c0 * 1.6); // sharp edges in front stay sharp
            float k = smoothstep(r - .1, r + .1, c) * smoothstep(0., .05, max(c, c0)); sum += grab(q + o) * k; w += k;
          }
          vec3 col = sum / w; col /= max(.02, 1. - max(col.r, max(col.g, col.b)));
          vec2 v = (q - .5) * vec2(1., .92); col *= 1. - 1.05 * smoothstep(.16, .95, dot(v, v) * 1.9);
          col = max(vec3(0.), mix(vec3(dot(col, vec3(.2126, .7152, .0722))), col, 1.22)); // AgX softens color, this gives some back
          gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (hash(gl_FragCoord.xy + fract(uT) * 91.) - .5) * .022;
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false;
    const s = new THREE.Scene(); s.add(quad);
    return { rt, m, s, cam: new THREE.Camera() };
  }, []);
  const dpr = useThree((s) => s.viewport.dpr);
  useEffect(() => { if (kit) { const w = Math.round(size.width * dpr), h = Math.round(size.height * dpr); kit.rt.setSize(w, h); kit.m.uniforms.uRes.value.set(w, h); } }, [kit, size, dpr]);
  useEffect(() => () => kit?.rt.dispose(), [kit]);
  useFrame(({ scene, camera, clock }) => {
    const c = camera as THREE.PerspectiveCamera;
    if (!kit) { gl.setRenderTarget(null); gl.render(scene, c); return; }
    const u = kit.m.uniforms; u.uNF.value.set(c.near, c.far); u.uF.value = focus.distance; u.uB.value = focus.blur; u.uT.value = clock.elapsedTime;
    gl.setRenderTarget(kit.rt); gl.render(scene, c); gl.setRenderTarget(null); gl.render(kit.s, kit.cam);
  }, 1);
  return null;
}
