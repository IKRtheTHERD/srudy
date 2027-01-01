'use client'
import { Html } from '@react-three/drei'
import { useFrame, useLoader } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { world } from '@/lib/world'
import { base, bakeLit, loading, tex } from './gi'
import { atmos, SKY_GLSL } from './Sky'

/** Relief around the site in the building's own axes: Sentinel-2 imagery draped over measured elevation (metres, 0 = the plot) */
const NEAR = 16000, FAR = 44000, N = 256, SPAN = 3200
const file = (n: string) => { loading.itemStart(n); return fetch(base(n)).then((r) => r.arrayBuffer()).finally(() => loading.itemEnd(n)) }
class Bin extends THREE.Loader<ArrayBuffer> { load(u: string, ok: (d: ArrayBuffer) => void, _?: unknown, bad?: (e: unknown) => void) { file(u).then(ok, bad) } }
class Json extends THREE.Loader<unknown> { load(u: string, ok: (d: unknown) => void, _?: unknown, bad?: (e: unknown) => void) { file(u).then((b) => ok(JSON.parse(new TextDecoder().decode(b))), bad) } }
let H: Int16Array | null = null
const flat = (r: number) => THREE.MathUtils.smoothstep(r, 210, 620)
/** Ground height anywhere near the site */
export function groundAt(x: number, z: number) {
  const r = Math.hypot(x, z), k = flat(r); if (k === 0 || !H) return -1.1
  const u = THREE.MathUtils.clamp((x / NEAR + 0.5) * N - 0.5, 0, N - 1.001), v = THREE.MathUtils.clamp((z / NEAR + 0.5) * N - 0.5, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, h = (c: number, d: number) => H![d * N + c] / 10
  return -1.1 + k * ((h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b + 1.1)
}
const north = new THREE.Vector2(-0.859, 0.511), up = new THREE.Vector2(0.511, 0.859)
const GEO = /* glsl */ `
uniform sampler2D tNear, tFar, tMap; uniform float uMap; uniform vec3 uHaze;
vec3 imagery(vec2 p){ float r = max(abs(p.x),abs(p.y)); vec3 f = texture2D(tFar, p/${FAR}.+.5).rgb; if(r>${NEAR / 2}.) return f; return mix(texture2D(tNear, p/${NEAR}.+.5).rgb, f, smoothstep(${NEAR / 2 - 1500}.,${NEAR / 2}.,r)); }
// the drawn map has north up: rotate site axes back to east/north
vec3 withMap(vec3 c, vec2 p){ if(uMap<.003) return c; vec2 m = vec2(dot(p,vec2(-.859,.511)), dot(p,vec2(.511,.859))), q = m/${SPAN}.+.5; float e = max(abs(q.x-.5),abs(q.y-.5)); vec3 g = mix(vec3(dot(c,vec3(.33))), vec3(.82,.78,.69), .72); vec3 k = mix(texture2D(tMap, q).rgb, g, smoothstep(.43,.495,e))*1.12; return mix(c, k, uMap); }
vec3 haze(vec3 c, vec3 wp, vec3 cam){ vec3 v = wp-cam; float d = length(v), hh = max(cam.y+wp.y,0.)*.5; float f = 1.-exp(-pow(d*3.1e-5*exp(-hh*1.1e-4),1.25)*1.4); return mix(c, uHaze, f*(1.-uMap)); }`
const geoUniforms = () => ({ tNear: { value: tex('geo/near.webp', { srgb: true, aniso: 16 }) }, tFar: { value: tex('geo/far.webp', { srgb: true }) }, tMap: { value: tex('geo/map.webp', { srgb: true, aniso: 16 }) }, ...atmos })
function relief(data: ArrayBuffer, size: number, hole: boolean) {
  const h = new Int16Array(data), g = new THREE.PlaneGeometry(size, size, N - 1, N - 1).rotateX(-Math.PI / 2), p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); let y = h[i] / 10; if (hole) { const m = Math.max(Math.abs(x), Math.abs(z)); y -= 220 * (1 - THREE.MathUtils.smoothstep(m, NEAR / 2 - 900, NEAR / 2 + 200)) } else y = -1.1 + flat(r) * (y + 1.1); p.setY(i, y) }
  g.computeVertexNormals(); return g
}
const WORLD_V = 'varying vec3 vW, vN; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normal; gl_Position = projectionMatrix*viewMatrix*w; }'

export function Terrain() {
  const [near, far] = useLoader(Bin, ['geo/near.bin', 'geo/far.bin'])
  const { gn, gf, m } = useMemo(() => {
    H = new Int16Array(near)
    const m = new THREE.ShaderMaterial({ uniforms: geoUniforms(), vertexShader: WORLD_V, fragmentShader: `varying vec3 vW, vN; ${SKY_GLSL} ${GEO}
      float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 c = imagery(vW.xz); float lum = dot(c,vec3(.33)); float dn = max(dot(normalize(vN),uSun),0.); vec3 lit = c*(vec3(.50,.58,.70)+vec3(1.32,1.16,.94)*mix(dn, .6, .25))*mix(.62,.9,smoothstep(300.,5000.,cameraPosition.y)); lit = mix(vec3(dot(lit,vec3(.3,.59,.11))), lit, 1.22);
        vec3 nt = c*vec3(.030,.038,.07); float urban = smoothstep(.30,.52,lum)*(1.-smoothstep(.10,.28,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))); vec2 g = vW.xz/38.; vec2 i = floor(g); float s = h1(i); nt += urban*step(.45,s)*vec3(1.2,.66,.27)*smoothstep(.42,.0,length(fract(g)-.5))*(.4+s)*1.3; nt += urban*vec3(.05,.027,.012);
        lit = mix(lit, nt, uNight); lit = withMap(lit, vW.xz); gl_FragColor = vec4(haze(lit, vW, cameraPosition), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }` })
    return { gn: relief(near, NEAR, false), gf: relief(far, FAR, true), m }
  }, [near, far])
  return <><mesh geometry={gf} material={m} /><mesh geometry={gn} material={m} frustumCulled={false} /></>
}

type B = [string, number, ...number[]]
/** Real footprints around the site, extruded; storey counts are estimates where the map has none */
export function Neighbours() {
  const data = useLoader(Json, 'geo/buildings.json') as B[], roads = useLoader(Json, 'geo/roads.json') as number[][], g = useRef<THREE.Group>(null!)
  const { walls, roofs, streets, m, r, s } = useMemo(() => {
    const P: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], RP: number[] = [], RC: number[] = [], RI: number[] = []
    const pal = [[0.66, 0.58, 0.45], [0.72, 0.67, 0.58], [0.6, 0.56, 0.5], [0.74, 0.6, 0.36], [0.55, 0.5, 0.44], [0.76, 0.73, 0.68], [0.5, 0.43, 0.36]]
    data.forEach((b, n) => {
      const pts: THREE.Vector2[] = []; for (let i = 2; i < b.length; i += 2) pts.push(new THREE.Vector2(b[i] as number, b[i + 1] as number))
      if (THREE.ShapeUtils.isClockWise(pts)) pts.reverse()
      const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cz = pts.reduce((a, p) => a + p.y, 0) / pts.length, near = Math.hypot(cx, cz) < 190, y0 = near ? -0.5 : groundAt(cx, cz) - 1, h = b[1] + 0.6, villa = b[1] < 8 && pts.length < 9 && (cx > 40 || n % 4 === 0)
      const rnd = Math.abs(Math.sin(n * 91.7)), c = villa ? pal[3] : pal[Math.floor(rnd * 6.99)], t = 0.88 + rnd * 0.2; let run = 0
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], L = p.distanceTo(q), k = P.length / 3; P.push(p.x, y0, p.y, q.x, y0, q.y, q.x, y0 + h, q.y, p.x, y0 + h, p.y); const a = Math.round(run / 3.2) * 3.2, w = Math.max(1, Math.round(L / 3.2)) * 3.2; U.push(a, 0, a + w, 0, a + w, h, a, h); for (let e = 0; e < 4; e++) C.push(c[0] * t, c[1] * t, c[2] * t, L > 2.4 ? 1 + n : 0); I.push(k, k + 2, k + 1, k, k + 3, k + 2); run += L })
      const tri = THREE.ShapeUtils.triangulateShape(pts, []), k = RP.length / 3, rc = villa ? [0.44, 0.17, 0.09] : [0.52 * t, 0.49 * t, 0.44 * t]
      if (villa) { const e = 0.5, top = Math.min(2.4, 0.16 * Math.sqrt(Math.abs(THREE.ShapeUtils.area(pts)))); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], o = RP.length / 3, gr = (v: THREE.Vector2) => { const d = Math.hypot(v.x - cx, v.y - cz); return [cx + (v.x - cx) * (1 + e / d), cz + (v.y - cz) * (1 + e / d)] }, [ax, az] = gr(p), [bx, bz] = gr(q); RP.push(ax, y0 + h - 0.1, az, bx, y0 + h - 0.1, bz, cx, y0 + h + top, cz); for (let v = 0; v < 3; v++) RC.push(...rc); RI.push(o, o + 2, o + 1) }) }
      else { for (const p of pts) { RP.push(p.x, y0 + h - 0.55, p.y); RC.push(...rc) } for (const f of tri) RI.push(k + f[0], k + f[2], k + f[1]) }
    })
    const walls = new THREE.BufferGeometry(); walls.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); walls.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); walls.setAttribute('tint', new THREE.Float32BufferAttribute(C, 4)); walls.setIndex(I); walls.computeVertexNormals()
    const roofs = new THREE.BufferGeometry(); roofs.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); roofs.setAttribute('color', new THREE.Float32BufferAttribute(RC, 3)); roofs.setIndex(RI); roofs.computeVertexNormals()
    // Streets beyond the detailed plot
    const SP: number[] = [], SI: number[] = []
    for (const q of roads) for (let i = 1; i < q.length - 3; i += 2) { const x0 = q[i], z0 = q[i + 1], x1 = q[i + 2], z1 = q[i + 3], L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.5) continue; const n = Math.ceil(L / 30), px = (-(z1 - z0) / L) * q[0] / 2, pz = ((x1 - x0) / L) * q[0] / 2; for (let j = 0; j <= n; j++) { const x = x0 + ((x1 - x0) * j) / n, z = z0 + ((z1 - z0) * j) / n, k = SP.length / 3; SP.push(x + px, groundAt(x, z) + 0.35, z + pz, x - px, groundAt(x, z) + 0.35, z - pz); if (j && Math.hypot(x, z) > 175) SI.push(k - 2, k - 1, k, k - 1, k + 1, k) } }
    const streets = new THREE.BufferGeometry(); streets.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); streets.setIndex(SI); streets.computeVertexNormals()
    const u = atmos, hz = (s: THREE.WebGLProgramParametersWithUniforms) => { s.uniforms.uHaze = u.uHaze; s.uniforms.uNight = u.uNight; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHaze; uniform float uNight;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uHaze, 1.-exp(-length(vGi-cameraPosition)*2.6e-4));\n#include <opaque_fragment>') }
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.FrontSide }); m.userData.key = 'town'
    bakeLit(m, 4, false, (s) => { hz(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tint; varying vec4 vT; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = tint; vQ = uv;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT; varying vec2 vQ; float wn; float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453); }')
        .replace('#include <map_fragment>', `vec2 cell = vec2(vQ.x/3.2, (vQ.y-.5)/3.3), id = floor(cell), f = fract(cell); float rnd = h2(id+floor(vT.a+.5)*3.7), aa = fwidth(cell.x)*1.2+.002, ab = fwidth(cell.y)*1.2+.002; vec2 hw = vec2(.20+.10*h2(vec2(floor(vT.a+.5),2.)), .22+.06*h2(vec2(floor(vT.a+.5),5.)));
          vec2 dd = abs(f-vec2(.5,.52)); float win = (1.-smoothstep(hw.x-aa,hw.x+aa,dd.x))*(1.-smoothstep(hw.y-ab,hw.y+ab,dd.y)); float fr = (1.-smoothstep(hw.x+.035-aa,hw.x+.035+aa,dd.x))*(1.-smoothstep(hw.y+.035-ab,hw.y+.035+ab,dd.y)); float on = step(.5,vT.a)*step(0.,id.y)*step(rnd,.86); win *= on; fr *= on; wn = win*step(.55,h2(id*1.7+floor(vT.a+.5)));
          float mull = smoothstep(.012+aa,.012,dd.x)*win; float slab = smoothstep(.06,.03,abs(f.y-.02))*step(.5,vT.a); vec3 wall = vT.rgb*.8*(.93+.1*h2(floor(vQ*3.))*.5)*(1.-.10*slab); diffuseColor.rgb = mix(mix(wall, wall*1.16, fr), mix(vec3(.05,.07,.09), vec3(.25), mull), win);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.92,.14,win);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += wn*vec3(1.,.62,.28)*uNight*.75*(.5+rnd);') })
    const r = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }); r.userData.key = 'roof'; bakeLit(r, 4, false, hz)
    const s = new THREE.MeshStandardMaterial({ color: '#4a4947', roughness: 0.95, side: THREE.DoubleSide }); s.userData.key = 'roof'; bakeLit(s, 4, false, hz)
    return { walls, roofs, streets, m, r, s }
  }, [data, roads])
  useFrame(() => { const k = world.grow; g.current.visible = k > 0.002 && (world.inside < 0.99 || world.night > 0); g.current.scale.y = Math.max(0.002, k) })
  return <group ref={g}><mesh geometry={walls} material={m} castShadow receiveShadow /><mesh geometry={roofs} material={r} castShadow receiveShadow /><mesh geometry={streets} material={s} /></group>
}

/** The plot and its streets: scanned asphalt, paving, gravel and grass, placed with the surveyed road layout */
export function Ground() {
  const m = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, transparent: false }); m.userData.key = 'ground'; const t = (n: string, c = true) => ({ value: tex(`tex/${n}_${c ? 'c' : 'n'}.webp`, { srgb: c, repeat: true }) })
    const g = (n: string) => ({ value: tex(`tex/${n}_g.webp`, { srgb: true, repeat: true }) })
    bakeLit(m, 4, false, (s) => {
      Object.assign(s.uniforms, { ...geoUniforms(), tMask: { value: tex('geo/ground.webp', { aniso: 16 }) }, tA: g('asphalt_04'), tP: g('concrete_pavers_02'), tG: t('gravel_floor_02'), tG2: t('gravel_ground_01'), tL: t('leafy_grass'), nA: t('asphalt_04', false), nP: t('concrete_pavers_02', false), nG: t('gravel_floor_02', false) })
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GEO} uniform sampler2D tMask,tA,tP,tG,tG2,tL,nA,nP,nG; uniform float uNight; float gR; vec3 gN;`)
        .replace('#include <map_fragment>', `vec2 w = vGi.xz; vec3 k = texture2D(tMask, w/400.+.5).rgb; float big = texture2D(tG2, w/47.).g*1.0;
          vec3 cg = mix(texture2D(tG, w/3.1).rgb, texture2D(tG2, w/4.3).rgb, smoothstep(.35,.5,big))*vec3(.84,.70,.54); vec3 ca = texture2D(tA, w/3.4).rgb*.17*mix(.85,1.1,big*2.); vec3 cp = texture2D(tP, w/2.).rgb*vec3(.62,.56,.49); vec3 cl = texture2D(tL, w/2.6).rgb*vec3(.45,.62,.3);
          diffuseColor.rgb = mix(mix(mix(cg, cp, k.g), ca, k.r), cl, k.b); vec3 na = texture2D(nA,w/3.4).rgb, np = texture2D(nP,w/2.).rgb, ng = texture2D(nG,w/3.1).rgb; gN = mix(mix(ng,np,k.g),na,k.r); gR = .95;
          float e = smoothstep(120.,196., max(abs(w.x),abs(w.y))); diffuseColor.rgb = mix(diffuseColor.rgb, imagery(w)*.5, e);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(.55+gN.b*.9,.5,1.);')
        .replace('#include <normal_fragment_maps>', 'vec2 q2 = (gN.rg*2.-1.)*(1.-smoothstep(20.,120.,length(vViewPosition))); normal = normalize(normal + (viewMatrix*vec4(q2.x,0.,-q2.y,0.)).xyz*.7);')
        .replace('#include <opaque_fragment>', 'outgoingLight = withMap(outgoingLight, vGi.xz);\n#include <opaque_fragment>')
    })
    return m
  }, [])
  const g = useRef<THREE.Mesh>(null!)
  useFrame(() => { g.current.visible = world.t > 12 })
  return <mesh ref={g} material={m} position-y={-0.47} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[400, 400]} /></mesh>
}

/** Map pin in the shape of the sign: navy drop, gold ring, green leaf */
export function Marker({ label, place }: { label: string; place: string }) {
  const g = useRef<THREE.Group>(null!), ring = useRef<THREE.Mesh>(null!), a = useRef<HTMLDivElement>(null), b = useRef<HTMLDivElement>(null)
  const { pin } = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.12, 0.45, 0.52, 0.7, 0.52, 1.14); s.absarc(0, 1.14, 0.52, 0, Math.PI, false); s.bezierCurveTo(-0.52, 0.7, -0.12, 0.45, 0, 0); return { pin: new THREE.ShapeGeometry(s, 24) } }, [])
  useFrame((st) => {
    const t = world.t, on = THREE.MathUtils.smoothstep(t, 3, 6) * (1 - THREE.MathUtils.smoothstep(t, 15.6, 17)), d = st.camera.position.length(), k = d * 0.05
    g.current.visible = on > 0.01; g.current.scale.setScalar(Math.max(0.001, k * on)); g.current.quaternion.copy(st.camera.quaternion); ring.current.visible = on > 0.01
    const p = (st.clock.elapsedTime * 0.45) % 1; ring.current.scale.setScalar(k * (0.3 + p * 1.1)); (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.8 * on
    if (a.current) a.current.style.opacity = String(THREE.MathUtils.smoothstep(t, 7.5, 9.5) * (1 - THREE.MathUtils.smoothstep(t, 15, 16))); if (b.current) b.current.style.opacity = String(1 - THREE.MathUtils.smoothstep(t, 5.5, 7.5))
  })
  return (
    <>
      <group ref={g} renderOrder={20}>
        <mesh geometry={pin} renderOrder={20} scale={1.13} position-y={-0.06}><meshBasicMaterial color="#ffffff" depthTest={false} toneMapped={false} transparent /></mesh>
        <mesh geometry={pin} renderOrder={21}><meshBasicMaterial color="#232a3a" depthTest={false} toneMapped={false} transparent /></mesh>
        <mesh position-y={1.14} renderOrder={22}><ringGeometry args={[0.2, 0.32, 40]} /><meshBasicMaterial color="#f5a81c" depthTest={false} toneMapped={false} transparent /></mesh>
      </group>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={3} renderOrder={19}><ringGeometry args={[0.86, 1, 64]} /><meshBasicMaterial color="#f5a81c" transparent depthTest={false} toneMapped={false} /></mesh>
      <Html position={[0, 3, 0]} style={{ pointerEvents: 'none' }} zIndexRange={[6, 0]}><div ref={a} className="map-tag" style={{ opacity: 0 }} dir="ltr">{label}</div></Html>
      <Html position={[-180, 250, 3000]} center style={{ pointerEvents: 'none' }} zIndexRange={[6, 0]}><div ref={b} className="city-tag">{place}</div></Html>
    </>
  )
}
void north; void up
