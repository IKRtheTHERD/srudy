'use client'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { acts, Person, smooth, type Act } from '../Person'
import { audio } from '@/lib/audio'
import { useTick } from '../Parts'
import { Bit, Contact, tube } from './shared'

const { sin, cos, PI, abs } = Math
const ringG = new THREE.TorusGeometry(0.11, 0.014, 14, 40), strap = (() => { const g = new THREE.BoxGeometry(0.028, 1, 0.004); g.translate(0, 0.5, 0); return g })()
function Rings() {
  const g = useRef<THREE.Group>(null), TOP = 3.1, L = 0.72
  const act: Act = (r, t) => {
    // pike up to an L-hold, lower slowly, small swing
    const c = (t * 0.11) % 1, k = smooth((c - 0.12) / 0.16) * (1 - smooth((c - 0.62) / 0.2)), y = TOP - L - 0.13; r.pelvis.position.set(0, y - 1.02 + k * 0.05, k * -0.16); r.pelvis.rotation.x = -k * 0.28; r.torso.x = k * 0.22 - 0.03; r.look.x = 0.1 - k * 0.1
    for (const i of [0, 1]) { const s = i ? -1 : 1; r.hand(i, [s * 0.25, y - 0.05, 0], [0, 0.2, 1], [s, 0.1, -0.4]); r.grip[i] = 1.1; r.leg(i, k * 1.52 + 0.12 * (1 - k), 0.01, 0.02 + 1.35 * (1 - k)); r.legs[i].pitch = null }
  }
  useTick((t) => { if (g.current) g.current.rotation.x = sin(t * 1.95) * 0.055 })
  return (
    <group position={[-4.6, TOP, -14.6]}><group ref={g}><group position-y={-TOP}>
      <Person who="aram" id="rings" mark tint={{ 1: '#1f3f7a', 2: '#e6e2d8' }} act={act} />
      {[-1, 1].map((s) => <group key={s} position={[s * 0.25, TOP - L, 0]}><Bit m="cream" geo={strap} scale={[1, L, 1]} /><Bit m="oak" geo={ringG} position={[0, -0.11, 0]} rotation={[0, PI / 2, 0]} /></group>)}
    </group></group></group>
  )
}
function Beam() {
  const g = useRef<THREE.Group>(null), st = useRef({ z: -1.6, d: 1, turn: 0 }), walk = useMemo(() => acts.walk(0.42, false), [])
  useTick((_, dt) => { const s = st.current, o = g.current!; if (s.turn > 0) { s.turn = Math.max(0, s.turn - dt / 2.6); if (s.turn === 0) s.d *= -1 } else { s.z += s.d * 0.42 * dt; if (abs(s.z) > 1.75) { s.z = Math.sign(s.z) * 1.75; s.turn = 1 } } o.position.z = -2.4 + s.z; const base = s.d > 0 ? 0 : PI; o.rotation.y = base + (s.turn > 0 ? smooth((1 - s.turn - 0.35) / 0.45) * PI : 0) })
  const act: Act = (r, t, dt) => {
    const s = st.current, k = r.k
    if (s.turn > 0) { const u = sin((1 - s.turn) * PI); acts.stand(r, t, dt); r.pelvis.position.x = 0; r.foot(0, [0.02, r.ankle + u * 0.02, 0.1 * k], u * 0.3); r.foot(1, [-0.02, r.ankle + u * 0.36 * k, -0.12 * k - u * 0.1], 0.6 * u, [-0.9, 0.2, 0.6]); r.look.y = 0 } else { walk(r, t, dt); for (const i of [0, 1]) r.legs[i].p.x = (i ? -1 : 1) * 0.022 }
    for (const i of [0, 1]) r.arm(i, 0.12, 1.42 + sin(t * 1.7 + i * 2) * 0.09, 0.14); r.grip = [0.08, 0.08]; r.torso.z = sin(t * 1.7) * 0.03; r.look.x = 0.16
  }
  return <group ref={g} position={[5.2, 1.25, -2.4]}><Person who="coach" id="beam" mark tint={{ 1: '#b9452e', 2: '#23262e' }} act={act} /></group>
}
/** Cartwheels across the spring floor and back */
function Wheel() {
  const g = useRef<THREE.Group>(null), ph = useRef(0), was = useRef(0), sh = useRef<THREE.Mesh>(null)
  const act: Act = (r, t, dt) => {
    ph.current = (ph.current + dt / 9) % 1; const c = ph.current, dir = c < 0.5 ? 1 : -1, u = (c * 2) % 1, go = smooth(u / 0.16) * 0.0 + Math.min(1, Math.max(0, (u - 0.18) / 0.3)), k = r.k, H = r.H
    const a = go < 1 && go > 0 ? go : 0, ang = a * PI * 2, up = (go > 0 && go < 1) ? 1 : smooth((u - 0.06) / 0.1) * (1 - smooth((u - 0.5) / 0.12))
    acts.stand(r, t, dt); const star = up; r.face.smile = 0.9
    for (const i of [0, 1]) { r.arm(i, 0.05, 0.2 + star * 2.55, 0.1); if (star > 0.02) { r.leg(i, 0, star * 0.52, 0) } } r.legs.forEach((l) => { l.pitch = star > 0.02 ? null : 0 })
    if (was.current > 0 && a === 0) audio.at('land', 2, [-3.6 + dir * 1.5, 0, -3.2], 0.9); was.current = a
    const inv = (1 - cos(ang)) / 2, drop = star * 0.11 * k; r.pelvis.position.y = r.hipY - 0.01 - drop
    const hip = r.hipY - drop; r.root.rotation.z = -dir * ang; const lift = hip + inv * (H * 0.60 - hip); r.root.position.set(-sin(-dir * ang) * -hip * 1, lift - cos(ang) * hip, 0); r.root.position.x = sin(-dir * ang) * hip
    const x = -1 * dir * 1.5 + dir * (go * 3.0); if (g.current) g.current.position.x = -3.6 + x; if (sh.current) sh.current.scale.setScalar(1)
  }
  return <group ref={g} position={[-3.6, 0.085, -3.2]}><Person who="girlB" id="flipper" mark act={act} /><Contact size={[0.8, 0.5]} /></group>
}
function Stretch() {
  const act: Act = (r, t) => {
    const k = r.k, s = sin(t * 0.55), f = smooth(0.5 + s * 0.9), side = sin(t * 0.275) > 0 ? 1 : -1; r.pelvis.position.set(0, 0.115 * k, 0); r.pelvis.rotation.x = 0.1 + f * 0.3; r.torso.x = 0.15 + f * 0.55; r.torso.y = side * f * 0.35; r.look.x = -0.15
    for (const i of [0, 1]) { const q = i ? -1 : 1; r.foot(i, [q * 0.42 * k, 0.085 * k, 0.72 * k], -1.25, [q * 0.3, 1, 0.1], q * 0.5); r.hand(i, [q * 0.1 * k + side * f * 0.22 * k, (0.16 + 0.05 * (1 - f)) * k, (0.38 + f * 0.3) * k], [0, -1, 0]) } r.grip = [0.1, 0.1]
  }
  return <group position={[-5.9, 0.085, 1.0]} rotation-y={0.7}><Person who="boyA" id="stretch" act={act} /><Contact size={[1.1, 1.1]} at={[0, 0.3]} /></group>
}
function LowBeam() {
  const act: Act = (r, t, dt) => {
    acts.stand(r, t, dt); const k = r.k, u = smooth(0.5 + sin(t * 0.7) * 0.9), w = sin(t * 2.3) * 0.02; r.pelvis.position.x = 0.0; r.pelvis.rotation.x = u * 0.22; r.torso.x = 0.02 - u * 0.02; r.torso.z = w
    r.foot(0, [0, r.ankle, 0.02]); r.foot(1, [-0.02, r.ankle + u * 0.36 * k, -0.1 * k - u * 0.42 * k], u * 1.1, [-0.2, -0.2, 1]); for (const i of [0, 1]) r.arm(i, 0.1, 1.45 + w * 3 * (i ? -1 : 1), 0.1); r.grip = [0.05, 0.05]; r.look.y = 0
  }
  return <group position={[3.55, 0.28, -2.2]} rotation-y={PI}><Person who="girlA" act={act} /></group>
}
function Bars() {
  const act: Act = (r, t) => {
    const s = sin(t * 2.1), y = 1.5; r.pelvis.position.set(0, y + 0.10, -s * 0.12); r.pelvis.rotation.x = -s * 0.28; r.torso.x = s * 0.22; for (const i of [0, 1]) { const q = i ? -1 : 1; r.hand(i, [q * 0.25, y - 0.01, 0.02], [0, -1, 0], [q * 0.3, 0, -1]); r.grip[i] = 0.9; r.leg(i, s * 0.42, 0.01, 0.03) }
  }
  return <group position={[3.6, 0, -17.4]}><Person who="dilan" tint={{ 1: '#e0ddd4', 2: '#1f3f7a' }} act={act} /></group>
}
export default function Gymnastic() {
  return (
    <>
      <Rings /><Beam /><Wheel /><Stretch /><LowBeam /><Bars />
      <group position={[2.45, 0.085, -1.9]} rotation-y={1.75}><Person who="shilan" id="coach" mark act={acts.clap} talk={0.8} tint={{ 1: '#2e5c86' }} /><Contact /></group>
      <group position={[-2.6, 0, -12.1]} rotation-y={-2.4}><Person who="karwan" act={acts.explain} talk={1} tint={{ 1: '#23345c', 2: '#1c1f27' }} /><Contact /></group>
    </>
  )
}
void tube; void THREE
