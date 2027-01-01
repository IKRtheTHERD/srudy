import * as THREE from 'three'
import { dims } from './plan'
import mats from '../../tools/blender/mats.json'

/**
 * Lighting model
 *  - static geometry: Cycles lightmaps (sky + bounced sun, and lamps), sampled from TEXCOORD_1
 *  - people, furniture, small parts: an irradiance volume of ambient cubes baked from the same light
 *  - the sun itself is the only direct light in real time (with shadows), so nothing is counted twice
 */
export type MatName = keyof typeof mats | 'sign' | 'glass'
type Spec = { c: number[]; r?: number; m?: number; t?: string; s?: number; gray?: number; e?: number }
export const base = (p: string) => new URL(`3d/${p}`, document.baseURI).href
export const SUN = new THREE.Vector3(-0.5, 0.6, 0.62).normalize()
export const SUN_COLOR = new THREE.Color().setRGB(1, 0.91, 0.78), SUN_POWER = 4.2

/** Global light weights driven by the timeline. day 1 → 0, lamps rise towards the evening */
export const light = { uDay: { value: 1 }, uLamp: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: 1 }, uSky: { value: new THREE.Color(1, 1, 1) } }

const manager = new THREE.LoadingManager()
export const progress = { done: 0, total: 1 }
manager.onProgress = (_, d, t) => { progress.done = d; progress.total = t }
export const loading = manager
const texLoader = new THREE.TextureLoader(manager), cache = new Map<string, THREE.Texture>()
export function tex(url: string, o: { srgb?: boolean; repeat?: boolean; aniso?: number } = {}) {
  let t = cache.get(url)
  if (!t) {
    t = texLoader.load(base(url)); t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = o.aniso ?? 8
    if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
    cache.set(url, t)
  }
  return t
}

export type Zone = {
  i: number; lmDay: { value: THREE.Texture | null }; lmLamp: { value: THREE.Texture | null }; sDay: { value: number }; sLamp: { value: number }
  vDay: { value: THREE.Data3DTexture | null }; vLamp: { value: THREE.Data3DTexture | null }; lo: { value: THREE.Vector3 }; size: { value: THREE.Vector3 }; nz: { value: number }
  env: { value: THREE.Texture | null }; loaded: boolean; mats: Map<string, THREE.Material>; y: number
}
const blank = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t })()
const blank3 = (() => { const t = new THREE.Data3DTexture(new Uint8Array([90, 90, 90, 255]), 1, 1, 1); t.needsUpdate = true; return t })()
const mk = (i: number): Zone => ({ i, lmDay: { value: blank }, lmLamp: { value: blank }, sDay: { value: 0 }, sLamp: { value: 0 }, vDay: { value: blank3 }, vLamp: { value: blank3 }, lo: { value: new THREE.Vector3(0, i < 0 ? -50 : i * dims.FH, 0) }, size: { value: new THREE.Vector3(1, 1, 1) }, nz: { value: 1 }, env: { value: null }, loaded: false, mats: new Map(), y: Math.max(0, i) * dims.FH })
/** 0-3 the floors, 4 the building shell and its surroundings */
export const zones: Zone[] = [0, 1, 2, 3, 4].map((i) => mk(i === 4 ? -1 : i))

export async function loadLight(z: number, hi: boolean) {
  const n = z === 4 ? 'ext' : String(z), zone = zones[z]; if (zone.loaded) return; zone.loaded = true
  const [meta, buf] = await Promise.all([fetch(base(`light/${n}_gi.json`)).then((r) => r.json()), fetch(base(`light/${n}_vol.bin`)).then((r) => r.arrayBuffer())])
  const [nx, ny, nz] = meta.n, half = new Uint16Array(buf), N = nx * ny * nz * 6, one = THREE.DataUtils.toHalfFloat(1)
  const vol = (off: number) => {
    const d = new Uint16Array(N * 4)
    // file order is z,y,x,dir,rgb; the texture stacks the six directions along z
    for (let c = 0; c < nz; c++) for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) for (let k = 0; k < 6; k++) {
      const s = off + (((c * ny + b) * nx + a) * 6 + k) * 3, t = (((k * nz + c) * ny + b) * nx + a) * 4
      d[t] = half[s]; d[t + 1] = half[s + 1]; d[t + 2] = half[s + 2]; d[t + 3] = one
    }
    const t = new THREE.Data3DTexture(d, nx, ny, nz * 6); t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t
  }
  zone.vDay.value = vol(0); zone.vLamp.value = vol(N * 3); zone.nz.value = nz
  zone.lo.value.fromArray(meta.lo).y += zone.y; zone.size.value.fromArray(meta.hi).sub(new THREE.Vector3().fromArray(meta.lo))
  const lm = (k: string) => { const t = tex(`light/${n}_${k}${hi ? '' : '_s'}.webp`, { aniso: 4 }); t.channel = 1; t.flipY = false; return t }
  if (meta.day) { zone.lmDay.value = lm('day'); zone.sDay.value = meta.day }
  if (meta.lamp) { zone.lmLamp.value = lm('lamp'); zone.sLamp.value = meta.lamp }
}

const PARS = /* glsl */ `
uniform vec3 uLamp; uniform float uDay, sDay, sLamp, vNz; uniform sampler2D lmDay, lmLamp; uniform sampler3D vDay, vLamp; uniform vec3 vLo, vSize; varying vec3 vGi;
#ifdef GI_LM
varying vec2 vLm;
#endif
vec3 cubeAt(sampler3D t, vec3 p, float k){ p.z = (k*vNz + clamp(p.z*vNz, .5, vNz-.5))/(6.*vNz); return texture(t, p).rgb; }
vec3 ambientCube(sampler3D t, vec3 p, vec3 n){ vec3 q = n*n; vec3 a = cubeAt(t,p,0.), b = cubeAt(t,p,1.), c = cubeAt(t,p,2.), d = cubeAt(t,p,3.), e = cubeAt(t,p,4.), f = cubeAt(t,p,5.);
  return mix(q.x*(n.x>0.?a:b) + q.y*(n.y>0.?c:d) + q.z*(n.z>0.?e:f), (a+b+c+d+e+f)/6., .35); } // part of the light wraps round: soft cloth, skin and small parts scatter it
`
const patched = new WeakSet<THREE.Material>()
/** Replaces the diffuse part of image based light with the baked light; reflections stay, dimmed where the bake is dark */
export function bakeLit<T extends THREE.MeshStandardMaterial>(m: T, z: number, lm: boolean, extra?: (s: THREE.WebGLProgramParametersWithUniforms) => void): T {
  if (patched.has(m)) return m
  patched.add(m); const zone = zones[z]
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDay: light.uDay, uLamp: light.uLamp, lmDay: zone.lmDay, lmLamp: zone.lmLamp, sDay: zone.sDay, sLamp: zone.sLamp, vDay: zone.vDay, vLamp: zone.vLamp, vLo: zone.lo, vSize: zone.size, vNz: zone.nz })
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vGi;${lm ? '\n#define GI_LM\nvarying vec2 vLm; attribute vec2 uv1;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n vec4 giP = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n giP = instanceMatrix*giP;\n#endif\n vGi = (modelMatrix*giP).xyz;${lm ? ' vLm = uv1;' : ''}`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${lm ? '#define GI_LM' : ''}\n${PARS}`)
      .replace('#include <lights_fragment_maps>', /* glsl */ `
        vec3 giE;
        #ifdef GI_LM
          vec3 ga = texture2D(lmDay, vLm).rgb, gb = texture2D(lmLamp, vLm).rgb; giE = ga*ga*sDay*uDay + gb*gb*sLamp*uLamp;
        #else
          vec3 gp = clamp((vGi - vLo)/vSize, 0., 1.), gn = inverseTransformDirection(geometryNormal, viewMatrix); giE = ambientCube(vDay, gp, gn)*uDay + ambientCube(vLamp, gp, gn)*uLamp;
        #endif
        irradiance += giE*PI;
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp(dot(giE, vec3(.333))*1.6, .06, 1.);
          #ifdef USE_CLEARCOAT
            clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
          #endif
        #endif`)
    extra?.(s)
  }
  m.customProgramCacheKey = () => `gi${lm ? 1 : 0}${m.userData.key ?? ''}`
  return m
}

/** Packed detail map: normal in RG, roughness in B */
const NR = (s: THREE.WebGLProgramParametersWithUniforms) => {
  s.fragmentShader = s.fragmentShader
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness*(.45 + texture2D(normalMap, vNormalMapUv).b*1.1), .05, 1.);')
    .replace('#include <normal_fragment_maps>', 'vec2 nxy = (texture2D(normalMap, vNormalMapUv).rg*2.-1.); vec3 mapN = vec3(nxy*normalScale, sqrt(max(0.,1.-dot(nxy,nxy)))); normal = normalize( tbn * mapN );')
}
/** Material by name for a zone. lm = has its own lightmap coordinates */
export function mat(name: string, z: number, lm = false): THREE.Material {
  const zone = zones[z], key = name + (lm ? '+' : ''); let m = zone.mats.get(key); if (m) return m
  const d = (mats as unknown as Record<string, Spec>)[name] ?? { c: [0.5, 0.5, 0.5], r: 0.6 }
  if (d.e) { const b = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(d.c[0] * d.e * 0.3, d.c[1] * d.e * 0.3, d.c[2] * d.e * 0.3) }); b.name = name; zone.mats.set(key, b); return b }
  const s = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(d.c[0], d.c[1], d.c[2]), roughness: d.r ?? 0.6, metalness: d.m ?? 0, side: name === 'net' ? THREE.DoubleSide : THREE.FrontSide })
  s.name = name; s.envMapIntensity = 1
  if (d.t) {
    const k = 1 / (d.s ?? 1), q = (t: THREE.Texture) => { const c = t.clone(); c.repeat.setScalar(k); return c }
    s.map = rep(`tex/${d.t}_${d.gray ? 'g' : 'c'}.webp`, true, k); s.normalMap = rep(`tex/${d.t}_n.webp`, false, k); s.color.multiplyScalar(2.5); s.normalScale.setScalar(name === 'marble' ? 0.15 : 0.8); s.userData.key = 'nr'; void q
  }
  bakeLit(s, z, lm, d.t ? NR : undefined); zone.mats.set(key, s); return s
}
/** Same image, different tiling: a light texture object sharing one upload */
function rep(url: string, srgb: boolean, k: number) {
  const key = `${url}@${k}`; let t = cache.get(key)
  if (!t) { const b = tex(url, { srgb, repeat: true }); t = b.clone(); t.source = b.source; t.repeat.setScalar(k); cache.set(key, t); texLoader.manager.itemStart(key); let n = 0; const wait = () => { if (b.image || ++n > 150) { if (b.image) t!.needsUpdate = true; texLoader.manager.itemEnd(key) } else setTimeout(wait, 60) }; wait() }
  return t
}
