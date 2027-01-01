'use client'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { acts, Person, smooth, type Act } from '../Person'
import { audio } from '@/lib/audio'
import { Tap, useTick } from '../Parts'
import { Bit, Contact, inHand, tube } from './shared'

const { sin, cos, PI, max, exp } = Math
const disc = (r: number, w: number) => new THREE.LatheGeometry([[0.026, -w / 2], [r * 0.35, -w / 2], [r * 0.4, -w * 0.3], [r * 0.78, -w * 0.3], [r * 0.82, -w / 2], [r - 0.006, -w / 2], [r, -w * 0.35], [r, w * 0.35], [r - 0.006, w / 2], [r * 0.82, w / 2], [r * 0.78, w * 0.3], [r * 0.4, w * 0.3], [r * 0.35, w / 2], [0.026, w / 2]].map(([x, y]) => new THREE.Vector2(x, y)), 44).rotateZ(PI / 2)
const big = disc(0.225, 0.05), small = disc(0.17, 0.035), bar = new THREE.CylinderGeometry(0.014, 0.014, 1.5, 14).rotateZ(PI / 2), sleeve = new THREE.CylinderGeometry(0.025, 0.025, 0.36, 16).rotateZ(PI / 2)
function Barbell({ r, load = 1 }: { r?: React.Ref<THREE.Group>; load?: number }) {
  return <group ref={r}><Bit m="steel" geo={bar} />{[1, -1].map((s) => <group key={s}><Bit m="steel" geo={sleeve} position={[s * 0.92, 0, 0]} /><Bit m="rubber" geo={big} position={[s * 0.79, 0, 0]} /><Bit m={load > 1 ? 'rubber' : 'gold'} geo={load > 1 ? big : small} position={[s * 0.845, 0, 0]} /><Bit m="steel" position={[s * 0.89, 0, 0]} rotation={[0, 0, PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.03, 16]} /></Bit></group>)}</group>
}
/** Down in two seconds, up in one, breathe at the top */
const rep = (t: number, d: number) => { const c = (t / d) % 1; return c < 0.42 ? smooth(c / 0.42) : c < 0.5 ? 1 : c < 0.72 ? 1 - smooth((c - 0.5) / 0.22) : 0 }
function Bench() {
  const b = useRef<THREE.Group>(null), top = useRef(-1)
  const act: Act = (r, t) => {
    const k = rep(t, 4.2), pz = -0.1, n = Math.floor(t / 4.2 - 0.72); if (n !== top.current) { top.current = n; audio.at('clank', 1, [4.3, 1.2, -1.1], 0.4) } r.pelvis.position.set(0, 0.49 + 0.115, pz); r.pelvis.rotation.x = -PI / 2; r.torso.x = -0.06; r.look.x = 0.12
    const y = 1.19 - k * 0.36, z = pz - 0.49 + k * 0.1; for (const i of [0, 1]) { const s = i ? -1 : 1; r.hand(i, [s * 0.37, y - 0.02, z + 0.07], [0, 0.35, 1], [s, -0.35, 0.5]); r.foot(i, [s * 0.25, r.ankle, 0.42], 0, [s * 0.25, 1, 0.35]); r.grip[i] = 0.95 } r.face.smile = 0.05 + (1 - k) * 0.2
    b.current?.position.set(0, y + 0.03, z + 0.0)
  }
  return <group position={[4.3, 0, -1.6]} rotation-y={PI}><Person who="aram" id="bench" mark act={act} sfx="clank" /><Barbell r={b} /></group>
}
function Squat() {
  const b = useRef<THREE.Group>(null)
  const act: Act = (r, t) => {
    const k = rep(t, 4.8), h = r.hipY; r.pelvis.position.set(0, h - 0.02 - k * 0.40, -k * 0.26); r.pelvis.rotation.x = k * 0.55; r.torso.x = 0.12 + k * 0.1; r.look.x = -0.2 - k * 0.4
    for (const i of [0, 1]) { const s = i ? -1 : 1; r.foot(i, [s * 0.21, r.ankle, 0.0], 0, [s * 0.35, 0.1, 1], s * 0.3) } const lean = r.pelvis.rotation.x + r.torso.x * 0.9, y = r.pelvis.position.y + cos(lean) * 0.55, z = r.pelvis.position.z + sin(lean) * 0.55 - 0.1
    for (const i of [0, 1]) { const s = i ? -1 : 1; r.hand(i, [s * 0.40, y + 0.0, z + 0.02], [0, 0.2, 1], [s * 0.5, -1, -0.6]); r.grip[i] = 0.9 } b.current?.position.set(0, y + 0.02, z - 0.03)
  }
  return <group position={[4.4, 0, -17.7]}><Person who="dilan" id="squat" tint={{ 1: '#26406e' }} act={act} /><Barbell r={b} load={2} /><Contact /></group>
}
const hit = { t: -9 }
function Boxer() {
  const gl = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)]
  const act: Act = (r, t) => {
    const c = (t * 0.62) % 1, j = (a: number, w = 0.07) => exp(-(((c - a) / w) ** 2)), L = j(0.14) + j(0.30) * 0.9, R = j(0.42) + j(0.78), k = r.k, bob = sin(t * 7.8) * 0.012; if (L + R > 0.93) hit.t = t
    r.pelvis.position.set(sin(t * 1.9) * 0.03, r.hipY - 0.07 + bob, 0); r.pelvis.rotation.y = -0.45 + R * 0.5; r.torso.y = -0.15 + R * 0.5 - L * 0.25; r.torso.x = 0.17; r.look.y = 0.5 - R * 0.4; r.look.x = 0.02
    r.foot(0, [0.10 * k, r.ankle, 0.22]); r.foot(1, [-0.14 * k, r.ankle + 0.03 + R * 0.03, -0.22], 0.28 + R * 0.25, [-0.3, 0.1, 1], -0.55)
    r.hand(0, [0.10, (1.33 + L * 0.02) * k, 0.33 + L * 0.27], [-1, -0.6 * L, 0], [0.5, -1, -0.1]); r.hand(1, [-0.11, (1.33 + R * 0.01) * k, 0.24 + R * 0.38], [1, -0.6 * R, 0], [-0.6, -1, -0.1]); r.grip = [1.25, 1.25]; r.face.smile = 0.1
    r.solve(); gl.forEach((g, i) => inHand(r, i, g.current))
  }
  return <group position={[-5.9, 0, -13.28]} rotation-y={PI}><Person who="shilan" id="boxer" mark sfx="thud" act={act} />{gl.map((g, i) => <Bit key={i} r={g} m="matcoral" scale={[0.92, 1, 1.2]}><sphereGeometry args={[0.082, 22, 16]} /></Bit>)}<Contact /></group>
}
const bagG = new THREE.LatheGeometry([[0, -0.6], [0.13, -0.6], [0.172, -0.57], [0.18, -0.5], [0.18, 0.5], [0.172, 0.57], [0.13, 0.6], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 36)
function Bag() {
  const g = useRef<THREE.Group>(null), s = useRef({ a: 0, v: 0, b: 0, w: 0, last: -9 })
  useTick((t, dt) => { const q = s.current; if (hit.t !== q.last && t - q.last > 0.22) { q.last = hit.t; q.v += 0.55; audio.at('thud', 1, [-5.9, 1.4, -14.2], 0.9) } q.v += (-9.5 * q.a - 1.7 * q.v) * dt; q.a += q.v * dt; q.w += (-9 * q.b - 1.4 * q.w) * dt; q.b += q.w * dt; if (g.current) { g.current.rotation.x = q.a * 0.5; g.current.rotation.z = q.b } })
  return (
    <Tap id="bag" sfx="thud" y={-1.1} mark={-1.25} at={[-5.9, 3.0, -14.2]} hop={false} onTap={() => { s.current.w += 1.1 }}>
      <group ref={g} position={[-5.9, 3.38, -14.2]}><Bit m="blackleather" geo={bagG} position={[0, -1.78, 0]} /><Bit m="gold" position={[0, -1.35, 0]}><cylinderGeometry args={[0.182, 0.182, 0.06, 36]} /></Bit>{[0, 1, 2, 3].map((i) => <Bit key={i} m="steel" geo={chain[i]} />)}<Bit m="steel" geo={rope} /></group>
    </Tap>
  )
}
const chain = [0, 1, 2, 3].map((i) => tube([[cos(i * PI / 2) * 0.15, -1.19, sin(i * PI / 2) * 0.15], [0, -0.72, 0]], 0.007, false, 6, 6)), rope = tube([[0, -0.72, 0], [0, 0, 0]], 0.009, false, 4, 6)
function Cyclist() {
  const ped = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)]
  const act: Act = (r, t) => {
    const a = t * 7.2; r.pelvis.position.set(0, 1.0, -0.03); r.pelvis.rotation.x = 0.42; r.torso.x = 0.36; r.look.x = -0.42; r.torso.z = sin(a) * 0.03
    for (const i of [0, 1]) { const s = i ? -1 : 1, p = a + i * PI, y = 0.33 + cos(p) * 0.16, z = 0.30 + sin(p) * 0.16; r.foot(i, [s * 0.11, y + 0.085, z - 0.07], 0.22 + cos(p) * 0.18, [s * 0.12, 0.6, 1]); r.hand(i, [s * 0.21, 1.1, 0.72], [-s * 0.5, -1, 0], [s * 0.5, -1, -0.2]); r.grip[i] = 0.9; ped[i].current?.position.set(s * 0.11, y, z) }
  }
  return <group position={[-7.62, 0, -4.75]} rotation-y={-PI / 2}><Person who="karwan" id="cyclist" act={act} tint={{ 1: '#2c5a3a', 2: '#1d2026' }} />{ped.map((p, i) => <group key={i} ref={p}><Bit m="plastic"><boxGeometry args={[0.1, 0.02, 0.09]} /></Bit></group>)}</group>
}
const belt = (() => { const a = acts.run(2.7); return ((r, t, dt) => { a(r, t, dt); r.look.y = 0 }) as Act })()
export default function Gym() {
  const talk = useMemo<Act>(() => (r, t, dt) => { acts.explain(r, t, dt); r.look.x = 0.28; r.look.y *= 0.4 }, [])
  return (
    <>
      <Bench /><Squat /><Boxer /><Bag /><Cyclist />
      <group position={[-7.52, 0.245, 1.75]} rotation-y={-PI / 2}><Person who="dilan" id="runner" mark act={belt} /></group>
      <group position={[5.55, 0, -2.15]} rotation-y={-1.9}><Person who="coach" id="trainer" act={talk} talk={1} /><Contact /></group>
      <group position={[3.1, 0, -9.6]} rotation-y={2.5}><Person who="aram" act={acts.stand} tint={{ 1: '#8a8f97' }} talk={0.5} /><Contact /></group>
    </>
  )
}
void max
