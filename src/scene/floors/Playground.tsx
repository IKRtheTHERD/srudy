'use client'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Kit } from '../kit'
import { GOLD, GREEN, rng } from '../materials'
import { Made, Tap, useTick } from '../Parts'
import { acts, Person, type Act } from '../Person'
import { ease, Neon, room, TAU, track } from './shared'

const PINK = '#ff8fa8', LILAC = '#b18cf0', AQUA = '#5cc8e8', LEMON = '#ffd65c', CORAL = '#ff7a5c', MINT = '#7fd8a4'
const ALL = [PINK, LILAC, AQUA, LEMON, CORAL, MINT, GREEN]
const PIT = { x: 3.6, z: 2.6, w: 4.6, d: 3.2 }
function base(k: Kit) {
  room(k, { floor: '#ffe9c9', wall: '#bfe6f7', side: '#cdeefa', skirt: '#ffffff' })
  // Painted hills, sun and soft islands on the floor
  k.ball(1, [-8.2, 2.9, -6.13], LEMON, { scale: [0.55, 0.55, 0.02] })
  ;[[-7, 2.6, MINT], [-2.6, 3.1, '#93dd9a'], [2.6, 2.6, MINT], [7.2, 3, '#93dd9a']].forEach(([x, r, c], i) => k.add(new THREE.CircleGeometry(r as number, 40, 0, Math.PI), [x as number, 0.05, -6.13 + i * 0.006], c as string, { scale: [1.15, 0.6, 1] }))
  ;[[-5.6, 1, 3.4, '#ffd3dc'], [-1, 3.8, 2.2, '#d9ccfa'], [4.4, 0.4, 4.4, '#c9efd6'], [-6, -4, 2, '#cdeefa']].forEach(([x, z, r, c]) => k.cyl(r as number, r as number, 0.02, [x as number, 0.04, z as number], c as string, { seg: 48 }))
  // Rainbow
  ;[CORAL, LEMON, GREEN, AQUA, LILAC].forEach((c, i) => k.torus(1.75 - i * 0.2, 0.1, [-1.1, 0.04, -5.2], c, { arc: Math.PI, seg: 40, mat: 'gloss' })); for (const x of [-2.4, 0.2]) k.at([x, 0.15, -5], 0, (k) => { k.ball(0.34, [0, 0.1, 0], '#fff'); k.ball(0.25, [0.3, 0.04, 0], '#fff'); k.ball(0.25, [-0.3, 0.04, 0], '#fff') })
  // Climbing wall
  k.box([4.6, 3, 0.2], [-6.6, 0.04, -5.95], '#f5a86c', { r: 0.05 }); const r = rng(77); for (let i = 0; i < 44; i++) k.ball(0.075 + r() * 0.06, [-8.7 + r() * 4.2, 0.35 + r() * 2.5, -5.82], ALL[i % 7], { scale: [1.2, 0.8, 0.7], seg: 9, mat: 'gloss' }); k.box([4.6, 0.22, 1.1], [-6.6, 0.04, -5.25], AQUA, { r: 0.08 })
  // Castle, as on the sign
  k.at([4.6, 0, -3.7], 0, (k) => {
    k.box([2.4, 2, 2.1], [0, 0.02, 0], '#f6e4ff', { r: 0.05 }); k.box([2.7, 0.14, 2.4], [0, 2, 0], LILAC, { r: 0.05 })
    k.add(new THREE.CircleGeometry(0.46, 24, 0, Math.PI), [0, 0.7, 1.062], '#7b57c4'); k.box([0.92, 0.68, 0.02], [0, 0.03, 1.055], '#7b57c4', { r: 0 })
    for (let i = 0; i < 9; i++) for (const y of [0.4, 1.1, 1.6]) if ((i + y * 10) % 3 < 1.2) k.box([0.3, 0.14, 0.02], [-1 + i * 0.25, y, 1.055], '#e3c8f7', { r: 0.005 })
    for (const [x, z] of [[-1.2, -1.05], [1.2, -1.05], [1.2, 1.05], [-1.2, 1.05]]) k.cyl(0.07, 0.07, 1, [x, 2.1, z], '#fff')
    for (const z of [-1.05, 1.05]) if (z < 0) k.box([2.4, 0.1, 0.07], [0, 2.75, z], GOLD, { r: 0.03 })
    k.box([0.07, 0.1, 2.1], [1.2, 2.75, 0], GOLD, { r: 0.03 })
    // round tower
    k.cyl(0.8, 0.85, 3.1, [1.75, 0.02, -1.1], PINK, { seg: 32 }); k.cyl(0.95, 0.85, 0.25, [1.75, 3.1, -1.1], '#fff', { seg: 32 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.box([0.24, 0.24, 0.16], [1.75 + Math.cos(a) * 0.86, 3.34, -1.1 + Math.sin(a) * 0.86], '#fff', { rot: [0, -a + Math.PI / 2, 0], r: 0.03 }) } k.add(new THREE.ConeGeometry(0.76, 1.25, 28), [1.75, 3.95, -1.1], LILAC, { mat: 'gloss' }); k.bar([1.75, 4.5, -1.1], [1.75, 5, -1.1], 0.02, '#fff'); k.box([0.4, 0.22, 0.02], [1.96, 4.76, -1.1], GOLD, { r: 0.005 }); for (const y of [1.2, 2.2]) k.torus(0.17, 0.05, [1.45, y, -0.33], '#fff', { rot: [0, -0.35, 0] }), k.ball(0.17, [1.45, y, -0.33], '#6d4bb5', { scale: [1, 1, 0.2], rot: [0, -0.35, 0] })
    // steps up on the left
    for (let i = 0; i < 7; i++) k.box([0.36, 0.28 * (i + 1), 1.2], [-3.55 + i * 0.36, 0.03, -0.3], i % 2 ? LEMON : '#ffe38f', { r: 0.03 })
    // slide
    const pts: [number, number, number][] = [[0, 2.14, 1.1], [0, 2.02, 1.5], [0, 1.4, 2.4], [0, 0.85, 3.2], [0, 0.62, 3.9], [0, 0.6, 4.4]]
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = 22
    for (let i = 0; i < n; i++) { const a = c.getPoint(i / n), b = c.getPoint((i + 1) / n), m = a.clone().add(b).multiplyScalar(0.5), d = b.clone().sub(a), an = Math.atan2(-d.y, d.z); k.add(new THREE.BoxGeometry(0.86, 0.07, d.length() * 1.12), [m.x, m.y, m.z], GREEN, { mat: 'gloss', rot: [an, 0, 0] }); for (const s of [-0.46, 0.46]) k.add(new THREE.BoxGeometry(0.09, 0.3, d.length() * 1.12), [s, m.y + 0.1, m.z], '#36a62f', { mat: 'gloss', rot: [an, 0, 0] }) }
    k.bar([0, 0.05, 2.7], [0, 1.15, 2.7], 0.07, '#fff')
  })
  // Ball pit walls
  k.at([PIT.x, 0.03, PIT.z], 0, (k) => { const { w, d } = PIT; k.box([w + 0.5, 0.62, 0.3], [0, 0, d / 2 + 0.1], AQUA, { r: 0.13, seg: 4 }); k.box([w + 0.5, 0.46, 0.3], [0, 0, -d / 2 - 0.1], AQUA, { r: 0.13, seg: 4 }); for (const s of [-1, 1]) k.box([0.3, 0.62, d + 0.4], [s * (w / 2 + 0.1), 0, 0], s > 0 ? PINK : LEMON, { r: 0.13, seg: 4 }); k.box([w, 0.05, d], [0, 0, 0], '#4aa9c7', { r: 0 }) })
  // Swing frame
  k.at([-6.2, 0, -1.6], 0, (k) => { for (const x of [-1.7, 1.7]) for (const z of [-0.9, 0.9]) k.bar([x * 1.08, 0.03, z], [x, 2.7, 0], 0.06, CORAL, { mat: 'gloss' }); k.bar([-1.85, 2.7, 0], [1.85, 2.7, 0], 0.065, LEMON, { mat: 'gloss' }) })
  // Seesaw base, blocks, mushrooms
  k.add(new THREE.ConeGeometry(0.4, 0.62, 4), [-6.4, 0.33, 3.4], LILAC, { rot: [0, Math.PI / 4, 0] })
  ;[[-1.6, 0, 3.6, CORAL], [-1.05, 0, 3.7, AQUA], [-1.35, 0.46, 3.65, LEMON], [-0.4, 0, 4.4, GREEN], [0.2, 0, 3.5, LILAC], [-2.3, 0, 4.7, PINK]].forEach(([x, y, z, c], i) => k.box([0.46, 0.46, 0.46], [x as number, 0.05 + (y as number), z as number], c as string, { r: 0.07, seg: 4, rot: [0, i * 0.7, 0] })); k.cyl(0.24, 0.24, 0.46, [-0.42, 0.51, 4.4], '#ffffff', { seg: 24 }); k.add(new THREE.ConeGeometry(0.32, 0.42, 4), [-1.35, 1.18, 3.65], CORAL, { rot: [0, 0.8, 0] })
  for (const [x, z, s, c] of [[8.6, 0.6, 1.1, CORAL], [8.2, 1.5, 0.75, LILAC], [-9, 1.4, 0.9, PINK]] as [number, number, number, string][]) k.at([x, 0.03, z], 0, (k) => { k.cyl(0.17, 0.24, 0.5, [0, 0, 0], '#fff6e8'); k.add(new THREE.SphereGeometry(0.52, 26, 12, 0, TAU, 0, Math.PI / 2), [0, 0.45, 0], c, { scale: [1, 0.75, 1], mat: 'gloss' }); for (let i = 0; i < 6; i++) k.ball(0.075, [Math.cos(i * 1.05) * 0.36, 0.72, Math.sin(i * 1.05) * 0.36], '#fff', { scale: [1, 0.5, 1] }) }, s)
  // Tunnel
  k.at([-2.7, 0.04, -3], 0.35, (k) => { for (let i = 0; i < 6; i++) k.torus(0.5, 0.13, [0, 0.5, -0.9 + i * 0.36], [LEMON, CORAL, PINK, LILAC, AQUA, GREEN][i], { mat: 'gloss', seg: 30 }) })
}
const swingSeat = (k: Kit) => { for (const x of [-0.24, 0.24]) k.bar([x, 0, 0], [x, -2.06, 0], 0.014, '#f7f7f7', { seg: 6 }); k.box([0.56, 0.06, 0.28], [0, -2.1, 0], GREEN, { r: 0.028 }) }
const plank = (k: Kit) => { k.box([3.4, 0.1, 0.34], [0, 0, 0], LEMON, { r: 0.045 }); for (const s of [-1, 1]) { k.bar([s * 1.12, 0.05, 0], [s * 1.12, 0.36, 0], 0.03, CORAL); k.bar([s * 1.12, 0.36, -0.18], [s * 1.12, 0.36, 0.18], 0.03, CORAL) } }
const cloudy = (k: Kit) => { k.ball(0.32, [0, 0, 0], '#fff'); k.ball(0.25, [0.32, -0.04, 0], '#fff'); k.ball(0.25, [-0.32, -0.04, 0.04], '#fff'); k.ball(0.22, [0.1, 0.17, -0.05], '#fff') }
const { sin, cos, PI, max } = Math

function Balls({ kick }: { kick: React.RefObject<{ x: number; z: number; f: number }> }) {
  const n = 620, mesh = useRef<THREE.InstancedMesh>(null!), M = useMemo(() => new THREE.Matrix4(), [])
  const d = useMemo(() => { const r = rng(9), a = new Float32Array(n * 7); for (let i = 0; i < n; i++) { const layer = i < 320 ? 0 : 1; a[i * 7] = (r() - 0.5) * (PIT.w - 0.25); a[i * 7 + 1] = 0.22 + layer * 0.16 + r() * 0.07; a[i * 7 + 2] = (r() - 0.5) * (PIT.d - 0.25); a[i * 7 + 3] = a[i * 7 + 1] } return a }, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.32 }), [])
  useLayoutEffect(() => { const c = new THREE.Color(); for (let i = 0; i < n; i++) { mesh.current.setColorAt(i, c.set(ALL[i % 7])); mesh.current.setMatrixAt(i, M.makeTranslation(d[i * 7], d[i * 7 + 3], d[i * 7 + 2])) } mesh.current.instanceMatrix.needsUpdate = true; mesh.current.computeBoundingSphere() }, [d, M])
  const live = useRef(0)
  useTick((_, dt) => {
    const k = kick.current
    if (k.f > 0) { for (let i = 0; i < n; i++) { const o = i * 7, dx = d[o] - k.x, dz = d[o + 2] - k.z, r = Math.hypot(dx, dz), p = max(0, 1.5 - r) * k.f; if (p > 0) { d[o + 4] += p * (2.2 + ((i * 37) % 10) * 0.16); d[o + 5] += (dx / (r + 0.2)) * p * 0.7; d[o + 6] += (dz / (r + 0.2)) * p * 0.7 } } k.f = 0; live.current = 3 }
    if (live.current <= 0) return
    live.current -= dt
    for (let i = 0; i < n; i++) {
      const o = i * 7; if (d[o + 4] === 0 && d[o + 3] <= d[o + 1]) continue
      d[o + 4] -= 9.8 * dt; d[o + 3] += d[o + 4] * dt; d[o] = THREE.MathUtils.clamp(d[o] + d[o + 5] * dt, -PIT.w / 2 + 0.12, PIT.w / 2 - 0.12); d[o + 2] = THREE.MathUtils.clamp(d[o + 2] + d[o + 6] * dt, -PIT.d / 2 + 0.12, PIT.d / 2 - 0.12)
      if (d[o + 3] < d[o + 1]) { d[o + 3] = d[o + 1]; d[o + 4] = d[o + 4] < -1.2 ? -d[o + 4] * 0.35 : 0; d[o + 5] *= 0.5; d[o + 6] *= 0.5 }
      mesh.current.setMatrixAt(i, M.makeTranslation(d[o], d[o + 3], d[o + 2]))
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={mesh} args={[undefined, mat, n]} castShadow receiveShadow frustumCulled={false}><sphereGeometry args={[0.13, 12, 9]} /></instancedMesh>
}

export default function Playground() {
  const kick = useRef({ x: 0, z: 0, f: 0 }), slider = useRef<THREE.Group>(null), sw = [useRef<THREE.Group>(null!), useRef<THREE.Group>(null!)], push = useRef(0), saw = useRef<THREE.Group>(null!), clouds = useRef<THREE.Group>(null!), chase = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)], loons = useRef<THREE.Group>(null!)
  useTick((t, dt) => {
    push.current = max(0, push.current - dt * 0.12)
    sw.forEach((s, i) => { s.current.rotation.x = sin(t * 2.15 + i * 1.3) * (0.5 + (i ? 0 : push.current * 0.4)) })
    saw.current.rotation.z = sin(t * 1.9) * 0.22
    clouds.current.children.forEach((c, i) => { c.position.y = 3.3 + sin(t * 0.8 + i * 2) * 0.1 }); loons.current.children.forEach((c, i) => { c.rotation.z = sin(t * 0.9 + i) * 0.08; c.rotation.x = cos(t * 0.7 + i * 2) * 0.08 })
  })
  const A = useMemo(() => {
    let was = 0, yaw = 0
    // up the castle steps, down the slide, into the balls, out and round again
    const path = [[0, 0.4, 0.05, -4], [1, 0.9, 0.05, -4], [3.6, 3.5, 2.12, -4], [4.4, 4.6, 2.16, -3.5], [5, 4.6, 2.2, -2.7], [5.2, 4.6, 2.12, -2.2], [6.1, 4.6, 0.72, 0.1], [6.5, 4.6, 0.7, 0.75], [6.75, 4.55, 0.5, 1.5], [7.2, 4.4, 0.02, 2.3], [8.8, 3, 0.05, 2.7], [10, 1.6, 0.05, 2.4], [10.4, 0.9, 0.62, 2], [10.7, 0.5, 0.05, 1.6], [12.4, 0.4, 0.05, -4]]
    const slide: Act = (r, t, dt) => {
      const T = t % 12.4, [x, y, z] = track(path, t), [x2, , z2] = track(path, t + 0.1)
      slider.current!.position.set(x, y, z)
      if (Math.hypot(x2 - x, z2 - z) > 0.01) { const w = Math.atan2(x2 - x, z2 - z); yaw += Math.atan2(sin(w - yaw), cos(w - yaw)) * Math.min(1, dt * 8) } slider.current!.rotation.y = yaw
      if (T > 4.9 && T < 6.8) { r.pelvis.position.set(0, 0.2, 0); r.torso.rotation.x = -0.2; for (const i of [0, 1]) { r.leg(i, 1.45, 0.12, 0.1); r.arm(i, 2.7, 0.35, 0.1) } }
      else if (T > 6.8 && T < 8.6) { for (const i of [0, 1]) { r.arm(i, 1.4 + sin(t * 10 + i * 2) * 0.6, 0.8, 0.2); r.leg(i, 0.5, 0.2, 0.6) } }
      else acts.run(0.75)(r, t, dt)
      if (T > 6.9 && was < 6.9) { kick.current.x = 4.5 - PIT.x; kick.current.z = 1.9 - PIT.z; kick.current.f = 0.95 } was = T
    }
    const swing = (i: number): Act => (r, t) => { const s = sin(t * 2.15 + i * 1.3), v = cos(t * 2.15 + i * 1.3); r.pelvis.position.set(0, 0.1, 0); r.torso.rotation.x = -0.15 - v * 0.3; for (const q of [0, 1]) { r.leg(q, 1.4, 0.06, 0.8 - v * 0.75); r.hand(q, [q ? -0.35 : 0.35, 0.92, 0.05], [q ? -1 : 1, -0.5, -0.4]) } r.head.rotation.x = -s * 0.1 }
    const saw: Act = (r, t) => { r.pelvis.position.set(0, 0.13, 0); r.leg(0, 1, 0.5, 1.2); r.leg(1, 1, 0.5, 1.2); r.hand(0, [0.15, 0.5, 0.42]); r.hand(1, [-0.15, 0.5, 0.42]); r.head.rotation.z = sin(t * 3) * 0.12 }
    const circle = (i: number): Act => (r, t, dt) => { const a = t * 1.35 - i * 0.75, R = 1.55, g = chase[i].current!; g.position.set(-1.1 + cos(a) * R * 1.15, 0.05, 0.6 + sin(a) * R); g.rotation.y = Math.atan2(-sin(a) * 1.15, cos(a)); acts.run(1.1)(r, t + i, dt); if (i) { r.arm(0, 1.5, 0.05, 0.1 + sin(t * 8) * 0.15); r.arm(1, 1.5, 0.05, 0.1 - sin(t * 8) * 0.15) } }
    const swim: Act = (r, t) => { r.pelvis.position.y = 0.42 + sin(t * 2.4) * 0.05; for (const i of [0, 1]) { r.arm(i, 1.7 + sin(t * 6 + i * 3) * 0.7, 0.7, 0.2); r.leg(i, 0.8, 0.2, 0.9) } r.torso.rotation.y = sin(t * 1.6) * 0.5 }
    const climb: Act = (r, t) => { const p = t * 1.7, h = 0.55 + (sin(t * 0.35) + 1) * 0.55; r.root.position.y = h; for (const i of [0, 1]) { const s = sin(p + i * PI); r.hand(i, [i ? -0.3 : 0.3, 1.52 + s * 0.2, 0.26], [i ? -1 : 1, -0.4, -0.6]); r.foot(i, [i ? -0.24 : 0.24, 0.3 - s * 0.18, 0.2], [i ? -1 : 1, 0.3, 0.4]) } r.head.rotation.x = -0.35 }
    const build: Act = (r, t) => { r.pelvis.position.set(0, 0.32, 0); r.torso.rotation.x = 0.25; r.foot(0, [0.14, 0.06, 0.12], [0.3, 0.2, 1]); r.foot(1, [-0.14, 0.08, -0.4], [0, -0.5, 1]); const k = ease((sin(t * 1.4) + 1) / 2); r.hand(0, [0.17, 0.65 + k * 0.5, 0.5]); r.hand(1, [-0.17, 0.65 + k * 0.5, 0.5]) }
    return { slide, swing0: swing(0), swing1: swing(1), saw, c0: circle(0), c1: circle(1), swim, climb, build }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const burst = (x: number, z: number) => () => { kick.current = { x: x - PIT.x, z: z - PIT.z, f: 1.7 } }
  return (
    <>
      <Made build={base} />
      <Neon id="playground" pos={[8.1, 2.4, -6.05]} size={1.5} power={1.05} />
      <Tap id="balls" sfx="splash" at={[PIT.x + 0.9, 0, PIT.z]} y={1.3} mark={1.05} hop={false} onTap={burst(PIT.x - 0.9, PIT.z)}><group position={[PIT.x, 0.03, PIT.z]}><Balls kick={kick} /></group></Tap>
      <Person id="slider" mark sfx="giggle" holder={slider} look={{ kid: true, top: CORAL, legs: '#3f6fb5', style: 'curly', skin: '#d99b70' }} act={A.slide} />
      <Person id="pit" sfx="splash" onTap={burst(2.4, 3.2)} pos={[2.4, 0, 3.2]} rot={-0.6} look={{ kid: true, top: LEMON, legs: LILAC, style: 'pony', hair: '#6b3f22' }} act={A.swim} />
      {sw.map((s, i) => <group key={i} ref={s} position={[-7.05 + i * 1.7, 2.7, -1.6]}><Made build={swingSeat} /><Person id={i ? undefined : 'swing'} mark={!i} sfx="giggle" onTap={() => { push.current = 1 }} pos={[0, -2.02, 0]} look={i ? { kid: true, top: AQUA, legs: '#3b424d', style: 'short' } : { kid: true, top: PINK, legs: '#7a5bb5', style: 'pony', hair: '#2b1c14' }} act={i ? A.swing1 : A.swing0} /></group>)}
      <group ref={saw} position={[-6.4, 0.62, 3.4]}><Made build={plank} />
        <Person id="seesaw" mark sfx="boing" pos={[-1.45, 0.06, 0]} rot={PI / 2} look={{ kid: true, top: GREEN, legs: '#2b3040', style: 'cap', hair: CORAL }} act={A.saw} /><Person pos={[1.45, 0.06, 0]} rot={-PI / 2} look={{ kid: true, top: '#ffffff', stripe: PINK, legs: PINK, style: 'bun', hair: '#8a5a30' }} act={A.saw} /></group>
      <Person holder={chase[0]} id="chase" mark sfx="giggle" look={{ kid: true, top: GOLD, legs: '#3f6fb5', style: 'short', skin: '#c98a60' }} act={A.c0} /><Person holder={chase[1]} look={{ kid: true, top: LILAC, legs: '#ffffff', style: 'long', hair: '#3a2417' }} act={A.c1} />
      <Person pos={[-6.2, 0.2, -5.42]} rot={PI} look={{ kid: true, top: GREEN, legs: '#e2503f', style: 'short' }} act={A.climb} />
      <Person id="builder" mark pos={[-1.75, 0.05, 4.4]} rot={2.7} look={{ kid: true, top: AQUA, legs: CORAL, style: 'curly', hair: '#5a3520' }} act={A.build} />
      <Person pos={[-3.6, 0.04, 2.2]} rot={-0.7} look={{ top: '#20242b', stripe: GREEN, legs: '#3b424d', style: 'hijab', hair: '#46a53c' }} act={acts.wave} />
      <Person pos={[-8.5, 0.04, -3.1]} rot={0.5} look={{ top: '#8fa9c4', legs: '#4a4038', beard: true, style: 'short' }} act={acts.clap} />
      <group ref={clouds}>{[[-4, 3.3, -3], [0.8, 3.3, -4.4], [7.6, 3.3, -0.6]].map((p, i) => <group key={i} position={p as [number, number, number]} scale={1 + i * 0.15}><Made build={cloudy} shadow={false} /></group>)}</group>
      <group ref={loons}>{[[8.9, 0, 3.2, CORAL], [9.1, 0, 3.6, LEMON], [8.7, 0, 3.7, AQUA], [-9.2, 0, -0.5, PINK], [-9, 0, 0, GREEN]].map(([x, y, z, c], i) => <group key={i} position={[x as number, y as number, z as number]}><mesh position={[0, 0.85, 0]}><cylinderGeometry args={[0.006, 0.006, 1.6, 4]} /><meshBasicMaterial color="#ffffff" /></mesh><mesh position={[0, 1.9 + (i % 3) * 0.12, 0]} scale={[1, 1.18, 1]} castShadow><sphereGeometry args={[0.27, 20, 14]} /><meshStandardMaterial color={c as string} roughness={0.25} /></mesh></group>)}</group>
    </>
  )
}
