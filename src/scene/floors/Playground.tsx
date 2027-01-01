'use client'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { acts, Person, smooth, type Act } from '../Person'
import { audio } from '@/lib/audio'
import { Tap, useTick } from '../Parts'
import { Bit, Contact, tube, useRoute } from './shared'

const { sin, cos, PI, abs, max, min } = Math
const seatG = (() => { const g = new THREE.BoxGeometry(0.44, 0.035, 0.2, 10, 1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getX(i) / 0.22) ** 2 * 0.035); g.computeVertexNormals(); return g })()
const TOP = 2.56, LEN = 2.1
function Swing({ x, kid }: { x: number; kid?: boolean }) {
  const g = useRef<THREE.Group>(null), push = useRef(0), ang = useRef(0)
  const ropes = useMemo(() => [-1, 1].map((s) => tube([[s * 0.21, -LEN + 0.04, 0], [s * 0.2, -1, 0], [s * 0.2, 0, 0]], 0.011, false, 10, 8)), [])
  const n = useRef(0)
  useTick((t, dt) => { const h = Math.floor(t * 2.15 / Math.PI); if (kid && h !== n.current) { n.current = h; audio.at('creak', 3, [x, 2.4, -6.2], 0.7) } push.current *= Math.exp(-dt * 0.35); ang.current = sin(t * 2.15) * (kid ? 0.42 + push.current * 0.22 : 0.03); if (g.current) g.current.rotation.x = -ang.current })
  const act: Act = (r, t) => {
    const v = cos(t * 2.15), k = r.k; r.pelvis.position.set(0, TOP - LEN + 0.02 + 0.095 * k, 0.0); r.pelvis.rotation.x = -0.1 - v * 0.16; r.torso.x = 0.06 - v * 0.14; r.look.x = 0.05 + v * 0.1; r.face.smile = 0.95
    for (const i of [0, 1]) { const s = i ? -1 : 1; r.hand(i, [s * 0.2, TOP - LEN + 0.62 * k, 0.03], [-s, 0, 0.1], [s * 0.7, -1, -0.5]); r.grip[i] = 1.05; r.leg(i, 1.45, 0.06, 0.85 - v * 0.75); r.legs[i].pitch = null }
  }
  const body = <group ref={g} position={[x, TOP, -6.2]}>{ropes.map((q, i) => <Bit key={i} m="steel" geo={q} />)}<Bit m="matcoral" geo={seatG} position={[0, -LEN, 0]} />{kid && <group position-y={-TOP}><Person who="girlA" id="swing" mark act={act} onTap={() => { push.current = 1 }} /></group>}</group>
  return <>{body}<Contact size={[0.7, 0.9]} y={0.078} at={[x, -6.2]} /></>
}
function Parent() {
  const act: Act = (r, t, dt) => {
    acts.stand(r, t, dt); const s = sin(t * 2.15), k = max(0, -s), rch = smooth(k * 1.3); r.torso.x = 0.1 + rch * 0.1; r.foot(0, [0.1, r.ankle, 0.17]); r.foot(1, [-0.1, r.ankle, -0.17]); r.pelvis.position.z = rch * 0.06; r.look.y = 0; r.look.x = 0.12
    for (const i of [0, 1]) r.hand(i, [(i ? -1 : 1) * 0.15, 1.08 + rch * 0.05, 0.28 + rch * 0.14], [0, 0.1, 1]); r.grip = [0.1, 0.1]; r.face.smile = 0.8
  }
  return <group position={[4.95, 0.07, -7.85]}><Person who="baba" act={act} /><Contact /></group>
}
/** Slide profile, matched to the moulded slide */
const S0 = 1.34, SL = 3.2, slideY = (u: number) => S0 * (1 - smooth(u) * 0.96) + 0.06
function Slider() {
  const g = useRef<THREE.Group>(null), ph = useRef(0.02), boost = useRef(0), dir = useRef({ y: 0, p: 0, turn: 0, u: 0, c: 0 })
  useTick((_, dt) => {
    ph.current = (ph.current + dt / (boost.current > 0 ? 9 : 12.5)) % 1; boost.current -= dt; const c = ph.current, q = dir.current; q.c = c; let u: number, ry = 0
    if (c < 0.12) u = 0.06; else if (c < 0.27) u = 0.06 + 0.9 * ((c - 0.12) / 0.15) ** 1.6; else if (c < 0.36) { u = 0.96 + smooth((c - 0.27) / 0.09) * 0.17 } else if (c < 0.46) { u = 1.13; ry = smooth((c - 0.38) / 0.07) * PI } else if (c < 0.88) { u = 1.13 - ((c - 0.46) / 0.42) * 1.10; ry = PI } else { u = 0.03 + smooth((c - 0.88) / 0.1) * 0.03; ry = PI + smooth((c - 0.88) / 0.1) * PI }
    q.u = u; const y = u < 1 ? slideY(u) : 0, e = 0.02; q.p = u < 1 ? Math.atan2(slideY(max(0, u - e)) - slideY(min(1, u + e)), SL * 2 * e) : 0; g.current?.position.set(-2.85, y, -12.75 + u * SL); if (g.current) g.current.rotation.y = ry; q.y = y
  })
  const climb = useMemo(() => acts.walk(0.72, false), []), act: Act = (r, t, dt) => {
    const { c, p } = dir.current, k = r.k; r.face.smile = 0.9
    if (c > 0.3 && c < 0.46) { acts.stand(r, t, dt); const j = smooth((c - 0.3) / 0.03) * (1 - smooth((c - 0.37) / 0.03)); for (const i of [0, 1]) r.arm(i, 0.2, 0.2 + j * 2.4, 0.3); return }
    if (c >= 0.46 && c < 0.88) { climb(r, t, dt); const lean = min(0.5, p * 0.7); r.torso.x = lean; for (const i of [0, 1]) { const l = r.legs[i].p; l.y += l.z * Math.tan(p) * 1; r.legs[i].pitch = (r.legs[i].pitch ?? 0) - p * 0.7; r.hand(i, [(i ? -1 : 1) * 0.3 * k, (0.5 + lean * 0.2) * k + sin(t * 4 + i * PI) * 0.03, 0.26 * k], [0, -1, 0]) } return }
    // seated, leaning back with the slope
    const fast = c > 0.12 && c < 0.27 ? 1 : 0; r.pelvis.position.set(0, 0.105 * k, 0); r.pelvis.rotation.x = p - 0.18 * fast; r.torso.x = 0.14; r.look.x = -p * 0.5
    for (const i of [0, 1]) { const s = i ? -1 : 1; r.leg(i, 1.42, 0.1, 0.32 - fast * 0.15); r.legs[i].pitch = null; if (fast) r.arm(i, 0.5, 1.9, 0.3); else r.hand(i, [s * 0.27 * k, 0.14 * k, 0.1 * k], [0, -1, 0]) }
  }
  return <group ref={g}><Person who="girlB" id="slider" mark act={act} onTap={() => { boost.current = 9 }} /></group>
}
function Jumper() {
  const g = useRef<THREE.Group>(null), n = useRef(-1), act: Act = (r, t) => {
    const c = (t * 0.92) % 1, m = Math.floor(t * 0.92 + 0.28); if (m !== n.current) { n.current = m; audio.at('boing', 3, [6.2, 0.4, -12.6], 0.8) } const air = c < 0.72 ? c / 0.72 : 0, h = c < 0.72 ? 4 * air * (1 - air) * 0.48 : 0, sq = c >= 0.72 ? sin(((c - 0.72) / 0.28) * PI) : 0, k = r.k; if (g.current) g.current.position.y = 0.44 + h - sq * 0.11
    r.pelvis.position.y -= sq * 0.13 * k; r.torso.x = sq * 0.2; const tuck = sin(min(1, air) * PI) * (c < 0.72 ? 1 : 0); for (const i of [0, 1]) { const s = i ? -1 : 1; if (c < 0.72) { r.leg(i, tuck * 0.5, 0.12 + tuck * 0.15, tuck * 0.7); r.legs[i].pitch = null } else r.foot(i, [s * 0.1 * k, r.ankle, 0]); r.arm(i, 0.2, 0.5 + tuck * 1.5, 0.4) } r.face.smile = 1; r.face.talk = tuck * 0.5
  }
  return <group ref={g} position={[6.2, 0.44, -12.6]} rotation-y={-0.5}><Person who="boyA" id="trampoline" mark sfx="boing" act={act} /></group>
}
const balls = ['#d2563a', '#e8a33a', '#3f86b5', '#5a9a45'].map((c) => c)
/** Up to the waist in the ball pit, throwing them in the air */
function Pit() {
  const im = useRef<THREE.InstancedMesh>(null), splash = useRef(-9), toss = useRef(0), N = 26, geo = useMemo(() => new THREE.SphereGeometry(0.038, 14, 10), []), m = useMemo(() => new THREE.Matrix4(), [])
  const seed = useMemo(() => Array.from({ length: N }, (_, i) => ({ a: i * 2.4, v: 1.6 + ((i * 37) % 10) / 9, r: 0.35 + ((i * 53) % 10) / 20, d: ((i * 17) % 10) / 45 })), [])
  useTick((t) => { if (splash.current === -1) splash.current = t; const w = Math.floor(t * 0.38 + 0.13); if (w !== toss.current) { toss.current = w; audio.at('splash', 3, [-5.5, 0.4, -6], 0.6) } seed.forEach((s, i) => { const big = t - splash.current < 1.6, e = big ? t - splash.current - s.d : ((t * 0.38 + 0.5) % 1) * 2.6 - 0.95 - s.d, on = big || i < 7, y = on && e > 0 ? 0.42 + (big ? s.v * 1.5 : s.v) * e - 4.9 * e * e : 0; const rr = s.r * (big ? 1.5 : 0.8) * max(0, e); m.makeTranslation(-5.5 + cos(s.a) * rr, y > 0.3 ? y : -3, -5.95 + sin(s.a) * rr); im.current?.setMatrixAt(i, m) }); if (im.current) im.current.instanceMatrix.needsUpdate = true })
  const act: Act = (r, t, dt) => {
    acts.stand(r, t, dt); const e = ((t * 0.38 + 0.5) % 1) * 2.6 - 0.95, k = r.k, up = smooth((e + 0.25) / 0.25) * (1 - smooth((e - 0.5) / 0.5)), low = 1 - smooth((e + 0.95) / 0.3) + smooth((e - 1) / 0.5); r.torso.x = 0.18 * (1 - up) - up * 0.06; r.look.x = 0.15 - up * 0.45; r.face.smile = 1; void low
    for (const i of [0, 1]) { const s = i ? -1 : 1; r.hand(i, [s * (0.1 + up * 0.14) * k, (0.5 + up * 0.72) * k, (0.34 - up * 0.1) * k], [0, 1, 0.2]) }
  }
  return (
    <>
      <group position={[-5.7, 0.03, -6.3]} rotation-y={0.75}><Person who="boyB" id="pit" mark act={act} sfx="splash" onTap={() => { splash.current = -1 }} /></group>
      <Tap id="balls" sfx="splash" y={0.6} mark={0.5} at={[-4.4, 0.45, -6.6]} hop={false} onTap={() => { splash.current = -1 }}><mesh position={[-4.5, 0.35, -6.6]} visible={false}><boxGeometry args={[1.4, 0.4, 2.4]} /></mesh></Tap>
      <instancedMesh ref={(o) => { im.current = o; if (o && !o.userData.c) { o.userData.c = 1; const c = new THREE.Color(); for (let i = 0; i < N; i++) o.setColorAt(i, c.set(balls[i % 4])) } }} args={[geo, undefined, N]} frustumCulled={false} castShadow><meshStandardMaterial roughness={0.35} /></instancedMesh>
    </>
  )
}
function Chase() {
  const g = useRoute([[0.2, -0.8], [1.2, -4.6], [0.6, -8.6], [-1.4, -9.6], [-2.6, -7.4], [-2.2, -3.2], [-1.2, -0.6]], 1.75), act = useMemo(() => acts.run(1.75), [])
  return <group ref={g}><Person who="girlC" id="chase" act={(r, t, dt) => { act(r, t, dt); r.face.smile = 1 }} /><Contact size={[0.7, 0.5]} /></group>
}
function Builder() {
  const act: Act = useMemo(() => { const s = acts.sit(0.37, 'rest'); return (r, t, dt) => { s(r, t, dt); r.torso.x = 0.3; r.look.x = 0.26; r.look.y *= 0.3; const u = smooth(0.5 + sin(t * 1.1) * 0.8); r.hand(0, [0.12, 0.60, 0.42], [-0.3, -1, 0]); r.hand(1, [-0.1 + u * 0.06, 0.62 + u * 0.16, 0.44], [0.3, -1, 0]); r.grip = [0.3, 0.7] } }, []), a = 0.5 + PI * 1.5, x = -2.6 + cos(a) * 0.86, z = 2.3 + sin(a) * 0.86
  return (
    <>
      <group position={[x, 0, z]} rotation-y={Math.atan2(-2.6 - x, 2.3 - z)}><Person who="girlC" id="builder" tint={{ 1: '#c9573c' }} act={act} /><Contact size={[0.7, 0.8]} at={[0, 0.15]} /></group>
      {[[0, 0, 'matgold'], [0.1, 0, 'matsky'], [0.05, 1, 'matcoral'], [-0.2, 0, 'matgreen'], [0.2, 0, 'matcream'], [0.05, 2, 'matgreen']].map(([dx, l, m], i) => <Bit key={i} m={m as string} position={[-2.62 + (dx as number), 0.573 + (l as number) * 0.092, 2.12 + (i % 2) * 0.01]} rotation={[0, i * 0.3, 0]}><boxGeometry args={[0.09, 0.09, 0.09]} /></Bit>)}
    </>
  )
}
export default function Playground() {
  const talk = useMemo(() => acts.sit(0.53, 'rest'), [])
  return (
    <>
      <Swing x={5.0} kid /><Swing x={6.45} /><Parent /><Slider /><Jumper /><Pit /><Chase /><Builder />
      <group position={[8.42, 0, 2.15]} rotation-y={-PI / 2 - 0.15}><Person who="mona" act={talk} talk={1} /><Contact size={[0.8, 0.9]} at={[0, 0.2]} /></group>
      <group position={[8.42, 0, 3.1]} rotation-y={-PI / 2 + 0.2}><Person who="lana" act={talk} talk={0.9} tint={{ 1: '#3c5c4a' }} /><Contact size={[0.8, 0.9]} at={[0, 0.2]} /></group>
    </>
  )
}
void abs
