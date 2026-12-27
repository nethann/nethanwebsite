import * as THREE from 'three';

/**
 * The room's light was rendered once in Blender (studio/build.py) as three separate groups:
 * the desk lamp, the amber lamps around the guitar and the daylight over the camera. Each is one
 * color channel of the light textures, so the page can dim and tint them independently at no cost.
 * Reflections work the same way: one capture of the room with a channel for each group.
 */
export const TINT = [new THREE.Color(1, 0.6, 0.3), new THREE.Color(1, 0.5, 0.2), new THREE.Color(0.86, 0.93, 1)];
export const tint = { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] };
const mono = { value: 0 };
export const setCapture = (on: boolean) => {
  mono.value = on ? 1 : 0;
  if (on) tint.value.forEach((v, i) => v.set(+(i === 0), +(i === 1), +(i === 2)));
};
export const setLight = (w: number[]) => tint.value.forEach((v, i) => v.set(TINT[i].r, TINT[i].g, TINT[i].b).multiplyScalar(w[i]));

const envPars = THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('return envMapColor.rgb * envMapIntensity;', 'return mixLight(envMapColor.rgb) * envMapIntensity;').replaceAll('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * mixLight(envMapColor.rgb) * envMapIntensity;');
const maps = THREE.ShaderChunk.lights_fragment_maps
  .replace('vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;', 'vec3 baked = lightMapTexel.rgb * lightMapTexel.rgb * uScale; vec3 lightMapIrradiance = PI * mixLight(baked); vec3 seen = uTint[0] * lightMapTexel.r + uTint[1] * lightMapTexel.g + uTint[2] * lightMapTexel.b; float open = clamp(dot(seen, vec3(.7)) / (dot(uTint[0] + uTint[1] + uTint[2], vec3(.3)) + .02), .12, 1.);')
  .replace('irradiance += getIBLIrradiance( geometryNormal );', '#ifndef USE_LIGHTMAP\n irradiance += getIBLIrradiance( geometryNormal );\n#endif')
  .replace('radiance += iblRadiance;', '#ifdef USE_LIGHTMAP\n iblRadiance *= open;\n#endif\n radiance += iblRadiance;');

type Mat = THREE.MeshStandardMaterial;
/** Teach a standard material to read the three light groups. With `map`, its diffuse light is the baked one. */
export function lit<T extends Mat>(m: T, map?: THREE.Texture, scale: number[] = [1, 1, 1]): T {
  if (m.userData.lit) return m;
  m.userData.lit = true;
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m)();
  if (map) m.lightMap = map;
  const uScale = { value: new THREE.Vector3(...scale) };
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    Object.assign(s.uniforms, { uTint: tint, uMono: mono, uScale });
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uTint[3]; uniform vec3 uScale; uniform float uMono;\nvec3 mixLight(vec3 c){ return uTint[0]*c.r + uTint[1]*c.g + uTint[2]*c.b; }')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.2126,.7152,.0722))), uMono);')
      .replace('#include <envmap_physical_pars_fragment>', envPars)
      .replace('#include <lights_fragment_maps>', maps)
      .replace('#include <aomap_fragment>', map ? '#include <aomap_fragment>\n reflectedLight.directDiffuse = vec3(0.); reflectedLight.directSpecular *= smoothstep(.12, .6, open) * .4;' : '#include <aomap_fragment>');
  };
  m.customProgramCacheKey = () => `${key}|${map ? 'baked' : 'live'}`;
  return m;
}
export const litAll = (o: THREE.Object3D) => {
  o.traverse((n) => { const m = (n as THREE.Mesh).material as Mat | undefined; if (m && (m as Mat).isMeshStandardMaterial) lit(m); });
  return o;
};

/** Photograph the room for its reflections, with the lamps themselves in it. */
export function captureRoom(gl: THREE.WebGLRenderer, scene: THREE.Scene, hide: THREE.Object3D[]) {
  const lamps = new THREE.Group();
  const card = (c: number[], w: number, h: number, pos: number[], at = [0, 2, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...(c as [number, number, number])), side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(...(pos as [number, number, number])); m.lookAt(...(at as [number, number, number])); lamps.add(m);
  };
  card([26, 0, 0], 1.6, 1.6, [-5.07, 5.5, -3.2], [-5.3, 0, 0]);
  card([0, 9, 0], 5, 2.6, [0.9, 15, -1]); card([0, 12, 0], 1.6, 4, [9, 11, 9]); card([0, 4, 0], 0.7, 4, [-3.7, 4.4, -5.4]); card([0, 4, 0], 0.7, 4, [5.6, 4.4, -5.4]);
  card([0, 0, 11], 5, 7, [14, 11, 8]); card([0, 0, 8], 5, 1.6, [9.5, 14, -1.5]); card([0, 0, 3.2], 12, 5, [-7, 14, 14]);
  scene.add(lamps);
  const was = hide.map((o) => o.visible); hide.forEach((o) => (o.visible = false));
  const fog = scene.environment; scene.environment = null;
  setCapture(true);
  const p = new THREE.PMREMGenerator(gl);
  const rt = p.fromScene(scene, 0, 0.1, 80, { size: 256, position: new THREE.Vector3(-1.4, 3.6, 1.9) });
  p.dispose();
  setCapture(false);
  hide.forEach((o, i) => (o.visible = was[i]));
  scene.environment = fog; scene.remove(lamps);
  return rt.texture;
}
