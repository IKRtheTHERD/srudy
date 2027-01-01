'use client'
import { useGLTF } from '@react-three/drei'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { floors } from '@/lib/config'
import { useApp } from '@/lib/store'
import { leaf, shows, world } from '@/lib/world'
import mats from '../../tools/blender/mats.json'
import { bakeLit, base, light, loading, loadLight, mat, tex, zones } from './gi'
import { floorSign, logoSign } from './materials'
import { FloorCtx } from './Parts'
import { BAY, dims, FH, opening } from './plan'
import { atmos, SKY_GLSL } from './Sky'
import { callCast } from './Person'

type Inst = { inst: Record<string, number[]> }
class Json extends THREE.Loader<Inst> { load(u: string, ok: (d: Inst) => void, _?: unknown, bad?: (e: unknown) => void) { loading.itemStart(u); fetch(base(u)).then((r) => r.json()).then(ok, bad).finally(() => loading.itemEnd(u)) } }
const known = mats as Record<string, unknown>
const under = (o: THREE.Object3D | null, n: string): boolean => !!o && (o.name === n || under(o.parent, n))
const THIN = new Set(['net', 'palm', 'leaf'])

/** Foliage keeps its cut-out texture and lets some light through */
function foliage(z: number) {
  const key = '#leaf', have = zones[z].mats.get(key); if (have) return have
  const m = new THREE.MeshStandardMaterial({ map: tex('tex/leaf.webp', { srgb: true }), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75, color: '#c4b795' }); m.userData.key = 'leaf'; bakeLit(m, z, false); zones[z].mats.set(key, m); return m
}
/** Scanned props come with their own textures: keep those, swap the lighting */
const adopted = new Map<string, THREE.Material>()
function adopt(src: THREE.Material, z: number) {
  if (src.name === 'leaf') return foliage(z)
  if (known[src.name]) { const m = mat(src.name, z) as THREE.MeshStandardMaterial; if (THIN.has(src.name)) m.side = THREE.DoubleSide; return m }
  const key = `${src.name}@${z}`; let m = adopted.get(key) as THREE.MeshStandardMaterial | undefined
  if (!m) { m = (src as THREE.MeshStandardMaterial).clone(); m.metalness = Math.min(m.metalness, 1); if (m.transparent || m.alphaTest) { m.transparent = false; m.alphaTest = 0.4; m.side = THREE.DoubleSide } m.userData.key = 'scan'; bakeLit(m, z, false); zones[z].mats.set('#' + key, m); adopted.set(key, m) }
  return m
}
/** All copies of every prop on a floor, one draw call per material */
export function Props({ file, z, skip }: { file: string; z: number; skip?: string[] }) {
  const { inst } = useLoader(Json, file) as Inst, { scene } = useGLTF(base('props.glb'), false, true)
  const list = useMemo(() => {
    scene.updateMatrixWorld(true); const out: THREE.InstancedMesh[] = [], a = new THREE.Matrix4(), b = new THREE.Matrix4()
    for (const [n, v] of Object.entries(inst)) {
      if (skip?.includes(n)) continue
      const o = scene.getObjectByName(n); if (!o) continue
      o.traverse((c) => { const s = c as THREE.Mesh; if (!s.isMesh) return; const im = new THREE.InstancedMesh(s.geometry, adopt(s.material as THREE.Material, z), v.length / 16); for (let i = 0; i < im.count; i++) im.setMatrixAt(i, a.fromArray(v, i * 16).multiply(b.copy(s.matrixWorld))); im.castShadow = !/^(pb|foam|book|plate)/.test(n); im.receiveShadow = true; im.computeBoundingSphere(); out.push(im) })
    }
    return out
  }, [inst, scene, z, skip])
  return <>{list.map((m, i) => <primitive key={i} object={m} />)}</>
}
const blocked = new Set(['glass', 'sign'])
/** Turns a raw export into lit meshes: group L carries lightmap coordinates, group D is lit from the irradiance volume */
function useStatic(file: string, z: number) {
  const { scene } = useGLTF(base(file), false, true)
  return useMemo(() => {
    const mirrors: THREE.Mesh[] = []
    scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const n = (m.material as THREE.Material).name; if (n === 'mirror') mirrors.push(m); if (blocked.has(n) || m.userData.done) return; m.userData.done = true; const lm = under(m, 'L'); m.material = mat(n, z, lm && !!m.geometry.attributes.uv1); if (THIN.has(n)) m.material.side = THREE.DoubleSide; m.castShadow = n !== 'led' && n !== 'ledcool' && n !== 'bulb'; m.receiveShadow = true; })
    return { scene, mirrors }
  }, [scene, z])
}

/** Glazing as a dielectric: almost clear face-on, a mirror of the sky at grazing angles */
export const glassFade = { value: 1 }
let glassMat: THREE.ShaderMaterial | null = null
const glass = () => glassMat ??= new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...atmos, uFade: glassFade },
  vertexShader: 'varying vec3 vW, vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `varying vec3 vW, vN; uniform float uFade; ${SKY_GLSL}
    void main(){ vec3 v=normalize(vW-cameraPosition), n=normalize(vN); float c=abs(dot(v,n)); if(dot(v,n)>0.) n=-n; vec3 r=reflect(v,n); float f=.05+.95*pow(1.-c,5.); f=clamp(f*1.7+.035,0.,1.);
      // the street and the houses opposite, mirrored
      vec2 h=vec2(atan(r.x,r.z)*14., r.y); float id=floor(h.x), t=.10+.10*fract(sin(id*12.9898)*43758.5); vec3 sky=skyColor(normalize(vec3(r.x,abs(r.y)+.01,r.z))); vec3 town=mix(vec3(.30,.30,.30)*(.75+.5*fract(sin(id*7.7)*971.)), vec3(.035,.03,.035), uNight); vec3 gr=mix(vec3(.15,.155,.16),vec3(.03),uNight);
      vec3 c2=r.y<-.02?gr:mix(town,sky,smoothstep(t,t+.02,r.y)); vec3 tint=mix(vec3(.05,.10,.16),vec3(.02,.022,.03),uNight); float body=mix(.12,mix(.55,.14,uNight),uFade), a=mix(body,1.,f); gl_FragColor=vec4((c2*f+tint*body*(1.-f))/max(mix(body,1.,f),.001), a*smoothstep(.25,1.6,length(vW-cameraPosition)));
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
})
function Sign({ node, map }: { node: THREE.Object3D; map: THREE.Texture }) {
  const m = useMemo(() => { map.flipY = false; map.needsUpdate = true; const m = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#fff', roughness: 0.45, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); m.userData.key = 'sign'; return bakeLit(m, 4, false) }, [map])
  useFrame(() => { m.emissiveIntensity = 0.16 + world.night * 2.3 })
  useEffect(() => { node.traverse((o) => { if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).material = m; o.castShadow = o.receiveShadow = false } }) }, [node, m])
  return null
}
const LEAF = opening(1), GLEAF = opening(0)
export function Shell() {
  const { scene } = useStatic('ext.glb', 4), doors = useRef<THREE.Group[]>([])
  const signs = useMemo(() => [...[3, 2, 1, 0].map((f) => floorSign(floors[f])), logoSign()], [])
  const moving = useMemo(() => {
    scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && ((m.material as THREE.Material).name === 'glass' || m.material === glassMat || (!(m.material as THREE.Material).name && /^(glass|g?leaf)/.test(m.name) && !/sign/.test(m.name)))) { m.material = glass(); m.renderOrder = 4; m.castShadow = false } })
    const take = (n: string) => scene.getObjectByName(n)!, out: { o: THREE.Object3D; i: number; s: number }[] = []
    for (const s of ['L', 'R']) { const d = s === 'L' ? -1 : 1; const g = take('gleaf' + s), u = take('leaf' + s); g.visible = u.visible = false; const c = (o: THREE.Object3D) => { const k = o.clone(); k.visible = true; return k }; out.push({ o: c(g), i: 0, s: d }); for (const i of [1, 2, 3]) out.push({ o: c(u), i, s: d }) }
    return out
  }, [scene])
  useEffect(() => { void loadLight(4, useApp.getState().quality === 'high') }, [])
  useFrame(() => { moving.forEach(({ i, s }, n) => { const g = doors.current[n]; if (g) { const w = i ? (LEAF[1] - LEAF[0]) / 2 : (GLEAF[1] - GLEAF[0]) / 2; g.position.set(s * leaf(i) * (w - (i ? 0.1 : 0.06)), i ? i * FH : 0, leaf(i) > 0 ? -0.07 * Math.min(1, leaf(i) * 8) : 0) } }); glassFade.value = 1 - world.inside })
  return (
    <group>
      <primitive object={scene} /><Props file="ext.json" z={4} />
      {moving.map((m, n) => <group key={n} ref={(g) => { if (g) doors.current[n] = g }}><primitive object={m.o} /></group>)}
      {signs.map((t, i) => <Sign key={i} node={scene.getObjectByName(i < 4 ? `sign${i}` : 'signmain')!} map={t} />)}
    </group>
  )
}

/** Reflections indoors are captured once in the finished, lit room */
function useRoomReflections(i: number, root: React.RefObject<THREE.Group | null>, people: React.RefObject<THREE.Group | null>) {
  const { gl, scene } = useThree(), wait = useRef(0)
  useFrame(() => {
    const z = zones[i]; if (z.env.value || !root.current?.visible || !z.sLamp.value || (z.lmLamp.value?.image as HTMLImageElement | undefined)?.width === undefined || ++wait.current < 20) return
    const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(0.2, 60, rt); cam.position.set(0, i * FH + 1.7, -6); cam.updateMatrixWorld()
    const p = people.current, was = p?.visible, tm = gl.toneMapping; if (p) p.visible = false; gl.toneMapping = THREE.NoToneMapping; cam.update(gl, scene); gl.toneMapping = tm; if (p) p.visible = was!
    const pm = new THREE.PMREMGenerator(gl), e = pm.fromCubemap(rt.texture).texture; z.env.value = e; pm.dispose(); rt.dispose()
    z.mats.forEach((m) => { const s = m as THREE.MeshStandardMaterial; if (s.isMeshStandardMaterial) { s.envMap = e; s.needsUpdate = true } })
  })
}
function Mirrors({ list, i }: { list: THREE.Mesh[]; i: number }) {
  const ref = useRef<THREE.Group>(null)
  const r = useMemo(() => {
    if (!list.length) return null
    const box = new THREE.Box3(); list.forEach((m) => { m.updateWorldMatrix(true, false); box.union(new THREE.Box3().setFromObject(m)) })
    const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()); c.y = ((c.y % FH) + FH) % FH
    const o = new Reflector(new THREE.PlaneGeometry(s.z, s.y), { textureWidth: 1024, textureHeight: 512, clipBias: 0.002, color: 0xa9b0b3, multisample: 2 }); o.position.set(box.min.x - 0.004, c.y, c.z); o.rotation.y = -Math.PI / 2; list.forEach((m) => { m.visible = false }); return o
  }, [list])
  useEffect(() => () => { list.forEach((m) => { m.visible = true }); r?.dispose() }, [list, r])
  useFrame(() => { if (ref.current) ref.current.visible = world.floor === i && world.inside > 0 })
  return r ? <group ref={ref}><primitive object={r} /></group> : null
}
function Room({ i, people }: { i: number; people: React.RefObject<THREE.Group | null> }) {
  const g = useRef<THREE.Group>(null), { scene, mirrors } = useStatic(`${i}.glb`, i), high = useApp((s) => s.quality === 'high')
  useEffect(() => { void loadLight(i, high) }, [i, high])
  useFrame(() => {
    if (!world.lit[i]) { const z = zones[i], ok = (t: THREE.Texture | null) => !!t && !!(t.image as HTMLImageElement | undefined)?.width; world.lit[i] = z.sLamp.value > 0 && ok(z.lmLamp.value) && ok(z.lmDay.value) }
    if (g.current) g.current.visible = world.lit[i] && shows(i)
  })
  useRoomReflections(i, g, people)
  return <group ref={g}><primitive object={scene} /><Props file={`${i}.json`} z={i} />{high && <Mirrors list={mirrors} i={i} />}</group>
}
export function Storey({ i, children }: { i: number; children: ReactNode }) {
  const people = useRef<THREE.Group>(null), [near, setNear] = useState(false)
  useMemo(() => { useLoader.preload(Json, `${i}.json`); callCast(i, useApp.getState().quality === 'high') }, [i])
  useFrame(() => { if (people.current) people.current.visible = world.lit[i] && world.floor === i; if (!near && zones[i].loaded) setNear(true) })
  return <FloorCtx.Provider value={i}><group position-y={i * FH}><Room i={i} people={people} />{near && <group ref={people}>{children}</group>}</group></FloorCtx.Provider>
}
/** Kerbs, paving, palms, street trees, lamps and parked vehicles */
const cars: [string, number, number, number, string][] = [['pickup', 22.5, 9.4, Math.PI / 2, '#e9e8e4'], ['car', 31, 9.6, Math.PI / 2, '#5d6670'], ['car', -11.5, 12.7, -Math.PI / 2, '#c9c6bf'], ['pickup', 6, 26.8, Math.PI / 2, '#39424e'], ['car', -24.5, -11, Math.PI, '#7c2f28'], ['car', 41.5, -12, 0.05, '#dedcd6']]
export function Street() {
  const { scene } = useStatic('street.glb', 4), { scene: lib } = useGLTF(base('props.glb'), false, true), g = useRef<THREE.Group>(null)
  const fleet = useMemo(() => cars.map(([n, x, z, r, c]) => { const o = lib.getObjectByName(n)!.clone(); o.traverse((k) => { const m = k as THREE.Mesh; if (!m.isMesh) return; const s = m.material as THREE.Material; if (s.name === 'paint') { const p = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06 }); p.userData.key = 'paint'; m.material = bakeLit(p, 4, false) } else m.material = adopt(s, 4); m.castShadow = m.receiveShadow = true }); const w = new THREE.Group(); w.add(o); w.position.set(x, -0.47, z); w.rotation.y = r; return w }), [lib])
  const glow = useMemo(() => zones[4].mats.get('lampglow') ?? mat('lampglow', 4), [])
  useFrame(() => { if (g.current) g.current.visible = world.t > 15; const m = glow as THREE.MeshStandardMaterial; if (m.emissive) { m.emissive.set('#ffd9a0'); m.emissiveIntensity = world.night * 7 } })
  return <group ref={g}><primitive object={scene} /><Props file="street.json" z={4} />{fleet.map((o, i) => <primitive key={i} object={o} />)}<NightLights /></group>
}
/** After dark: warm pools under the street lamps and light spilling from each storey */
function NightLights() {
  const l = useRef<(THREE.PointLight | THREE.SpotLight)[]>([]), pts: [number, number, number, number][] = [[-11, 5.9, 12.4, 60], [-6, 5.9, 12.4, 60], [14, 5.9, 12.4, 60], [-2.2, 3.2, 8.6, 26], [7.9, 9, 10.5, 24]]
  const high = useApp((s) => s.quality === 'high'), list = high ? pts : pts.slice(1, 4)
  useFrame(() => { l.current.forEach((p, i) => { if (p && list[i]) { p.intensity = list[i][3] * Math.max(0, world.night - 0.2) * 1.25; p.visible = world.night > 0.2 } }) })
  return <>{list.map(([x, y, z], i) => <pointLight key={i} ref={(o) => { if (o) l.current[i] = o }} position={[x, y, z]} color={i < 3 ? '#ffc98a' : '#ffd6a0'} distance={22} decay={2} intensity={0} visible={false} />)}</>
}
void BAY; void dims; void light
