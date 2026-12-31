'use client'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Kit } from '../kit'
import { GOLD, GREEN } from '../materials'
import { Made, useTick } from '../Parts'
import { acts, Person, type Act } from '../Person'
import { ease, Neon, room, TAU, track } from './shared'

const BLUE = '#3f7fe0', NAVY = '#24407c', SKY = '#8cc4f5', OAK = '#e2b983', STEEL = '#cfd5dc', CORAL = '#ff7f6a'
const RING = [4.9, 2.55, -3.2] as const
function base(k: Kit) {
  room(k, { floor: '#e6c79c', fm: 'wood', wall: '#eaf2fb', side: '#dfeaf7', band: '#bcd8f6', skirt: '#ffffff' })
  // Sprung floor
  k.box([8.6, 0.14, 8.6], [-4.6, 0.03, 0.9], '#ffffff', { r: 0.05 }); k.box([8, 0.02, 8], [-4.6, 0.17, 0.9], BLUE, { r: 0 }); k.box([7.1, 0.022, 7.1], [-4.6, 0.171, 0.9], '#4e8dea', { r: 0 })
  k.add(new THREE.RingGeometry(1.35, 1.5, 48), [-4.6, 0.2, 0.9], '#ffffff', { rot: [-Math.PI / 2, 0, 0] })
  // Wall bars
  for (let j = 0; j < 3; j++) k.at([-7.2 + j * 1.15, 0, -5.98], 0, (k) => { for (const x of [-0.52, 0.52]) k.box([0.08, 2.9, 0.16], [x, 0.04, 0], OAK, { r: 0.015 }); for (let i = 0; i < 13; i++) k.bar([-0.5, 0.3 + i * 0.2, 0.05], [0.5, 0.3 + i * 0.2, 0.05], 0.022, '#c98f55', { seg: 8 }) })
  // Painted ribbon on the wall
  k.tube([[-3.6, 1.6, -6.12], [-2, 2.7, -6.12], [-0.2, 1.75, -6.12], [1.4, 2.9, -6.12], [2.6, 2.2, -6.12]], 0.06, GREEN, { scale: [1, 1, 1] }); k.tube([[-3.4, 1.4, -6.12], [-1.9, 2.3, -6.12], [-0.1, 1.5, -6.12], [1.5, 2.55, -6.12], [2.7, 1.9, -6.12]], 0.035, GOLD)
  // Rings frame
  const [x, , z] = RING
  for (const s of [-1.35, 1.35]) { k.bar([x + s, 0.05, z], [x + s, 3.5, z], 0.05, STEEL, { mat: 'metal' }); k.bar([x + s, 0.06, z - 0.85], [x + s, 0.06, z + 0.85], 0.05, NAVY); k.bar([x + s, 1.6, z], [x + s, 0.08, z - 0.8], 0.03, STEEL, { mat: 'metal' }); k.bar([x + s, 1.6, z], [x + s, 0.08, z + 0.8], 0.03, STEEL, { mat: 'metal' }) }
  k.bar([x - 1.35, 3.5, z], [x + 1.35, 3.5, z], 0.055, STEEL, { mat: 'metal' }); k.box([2.4, 0.2, 3.4], [x, 0.04, z], NAVY, { r: 0.07 }); k.box([2.3, 0.02, 3.3], [x, 0.235, z], '#33579f', { r: 0 })
  // Balance beam
  k.at([4.4, 0, 0.6], 0, (k) => { k.box([4.8, 0.14, 0.15], [0, 1, 0], OAK, { r: 0.03 }); k.box([4.8, 0.05, 0.155], [0, 1.06, 0], '#f0d3a8', { r: 0.02 }); for (const x of [-1.8, 1.8]) { k.bar([x, 1, 0], [x, 0.08, 0.5], 0.04, NAVY); k.bar([x, 1, 0], [x, 0.08, -0.5], 0.04, NAVY); k.bar([x, 0.08, -0.6], [x, 0.08, 0.6], 0.04, NAVY) } k.box([5.4, 0.14, 1.6], [0, 0.04, 0], CORAL, { r: 0.05 }) })
  // Parallel bars
  k.at([0.8, 0, -4.3], 0, (k) => { k.box([1.8, 0.16, 3], [0, 0.04, 0], GREEN, { r: 0.06 }); for (const x of [-0.3, 0.3]) { k.bar([x, 1.62, -1.3], [x, 1.62, 1.3], 0.032, OAK); for (const z of [-0.85, 0.85]) k.bar([x, 0.15, z], [x, 1.62, z], 0.035, STEEL, { mat: 'metal' }) } for (const z of [-0.85, 0.85]) k.bar([-0.5, 0.2, z], [0.5, 0.2, z], 0.045, NAVY) })
  // Pommel horse and vault
  k.at([8, 0, -1.4], 0.2, (k) => { k.box([0.46, 0.42, 1.6], [0, 0.72, 0], '#b5713f', { r: 0.17, seg: 5, mat: 'gloss' }); for (const z of [-0.24, 0.24]) k.torus(0.13, 0.024, [0, 1.13, z], STEEL, { arc: Math.PI, mat: 'metal' }); for (const z of [-0.5, 0.5]) { k.bar([0, 0.8, z], [0.3, 0.05, z * 1.3], 0.04, NAVY); k.bar([0, 0.8, z], [-0.3, 0.05, z * 1.3], 0.04, NAVY) } })
  // Trampoline
  k.at([6.2, 0, 4], 0, (k) => { k.cyl(1.4, 1.4, 0.06, [0, 0.5, 0], '#1f2632', { seg: 40 }); k.torus(1.52, 0.13, [0, 0.55, 0], GREEN, { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.55], seg: 48 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.bar([Math.cos(a) * 1.5, 0.04, Math.sin(a) * 1.5], [Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5], 0.04, STEEL, { mat: 'metal' }) } })
  // Stacked mats, wedge, hoops, clubs
  ;[CORAL, GOLD, GREEN, BLUE, CORAL].forEach((c, i) => k.box([1.7, 0.17, 1.1], [-8.4 + (i % 2) * 0.05, 0.04 + i * 0.175, -4.7], c, { r: 0.05 }))
  const w = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.7, 0), new THREE.Vector2(0, 0.7)]); k.add(new THREE.ExtrudeGeometry(w, { depth: 1.1, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), [-2.7, 0.06, -5.6], '#a07be0')
  ;[CORAL, GOLD, GREEN].forEach((c, i) => k.torus(0.42 - i * 0.03, 0.02, [9.52, 1.9, 1.6 + i * 0.75], c, { rot: [0, Math.PI / 2, 0] }))
  k.box([0.45, 0.42, 2.4], [9.25, 0.04, 2.4], OAK, { mat: 'wood', r: 0.03 }); for (let i = 0; i < 3; i++) k.ball(0.17, [9.2, 0.62, 1.6 + i * 0.6], [CORAL, GOLD, '#a07be0'][i], { mat: 'gloss' })
  // Little flags across the room
  for (let i = 0; i < 40; i++) { const u = i / 39, X = -9.5 + u * 19, y = 3.45 - Math.sin(u * Math.PI * 4) ** 2 * 0.32; k.add(new THREE.ConeGeometry(0.13, 0.26, 3), [X, y - 0.14, -5.95], [CORAL, GOLD, GREEN, BLUE][i % 4], { rot: [Math.PI, 0, 0], scale: [1, 1, 0.12] }) }
}
const rope = (k: Kit) => { for (const s of [-0.27, 0.27]) { k.bar([s, 0.16, 0], [s, 0.95, 0], 0.012, '#f4f4f4', { seg: 6 }); k.torus(0.11, 0.019, [s, 0.05, 0], OAK, { rot: [0, Math.PI / 2, 0], seg: 24 }) } }
const { sin, cos, PI, abs, max } = Math

export default function Gymnastic() {
  const spin = useRef(0), big = useRef(0)
  useTick((_, dt) => { spin.current = max(0, spin.current - dt * 0.42); big.current = max(0, big.current - dt * 0.3) })
  const A = useMemo(() => {
    const rings: Act = (r, t) => {
      const h = 1.72, th = sin(t * 2.1) * 0.72 + ease(1 - spin.current) * (spin.current > 0 ? TAU * 2 : 0)
      r.root.rotation.x = th; r.root.position.set(0, -h * cos(th), -h * sin(th))
      for (const i of [0, 1]) { r.arm(i, PI, -0.09, 0); r.leg(i, 0.25 * sin(t * 2.1 + 0.9) + 0.1, 0, 0.05) } r.head.rotation.x = -0.25
    }
    const beam: Act = (r, t) => {
      const T = t % 14, back = T > 7, k = back ? 1 - (T - 7) / 7 : T / 7, e = ease(k * 1.1 - 0.05)
      r.root.position.set((e - 0.5) * 3.9, 0, 0); const d = back ? -1 : 1, turn = ease((T - 6.7) / 0.6) - ease((T - 13.6) / 0.4)
      r.root.rotation.y = PI / 2 + turn * PI; const p = t * 3.1
      for (const i of [0, 1]) { const s = sin(p + i * PI); r.foot(i, [i ? -0.03 : 0.03, 0.06 + max(0, cos(p + i * PI)) * 0.16, s * 0.2]) }
      r.arm(0, 0.1, 1.45 + sin(t * 2.3) * 0.18, 0.05); r.arm(1, 0.1, 1.45 - sin(t * 2.3) * 0.18, 0.05); r.torso.rotation.z = sin(t * 2.3) * 0.08 * d; r.head.rotation.x = 0.15
    }
    const wheel: Act = (r, t) => {
      const T = t % 9, half = T >= 4.5 ? 1 : 0, u = T - half * 4.5, k = ease((u - 0.7) / 2.3), ph = k * TAU * 2, dir = half ? -1 : 1, h = 0.9
      const x = (half ? 1 - k : k) * 6.4 - 3.2, a = -ph * dir
      r.root.rotation.z = a; const lift = abs(sin(a)) * -0.12
      r.root.position.set(x + h * sin(a), h + lift - h * cos(a), 0)
      const busy = u > 0.55 && u < 3.05
      for (const i of [0, 1]) { r.arm(i, 0.05, 2.75, 0); r.leg(i, 0, busy ? 0.62 : 0.1, 0) }
      if (!busy) { const w = u > 3 ? sin((u - 3) * 4) * 0.1 : 0; for (const i of [0, 1]) r.arm(i, 0.1, 2.5 + w, 0.05) }
    }
    const bars: Act = (r, t) => {
      const th = sin(t * 2.4) * 0.95, py = 2.13; r.root.rotation.x = -th; r.root.position.set(0, py - 1.22 * cos(th), 1.22 * sin(th))
      const c = cos(th), s = sin(th); for (const i of [0, 1]) { r.hand(i, [i ? -0.3 : 0.3, 1.22 - 0.5 * c, -0.5 * s], [i ? -1 : 1, 0, -0.5]); r.leg(i, 0.1, 0.01, 0) } r.head.rotation.x = -0.2
    }
    const bounce: Act = (r, t) => {
      const T = t * 0.85, n = Math.floor(T), u = T - n, H = 0.95 + big.current * 1.1, y = 4 * u * (1 - u) * H, flip = n % 3 === 2 || big.current > 0.2 ? ease((u - 0.12) / 0.76) * -TAU : 0, h = 0.9, tuck = flip ? sin(ease((u - 0.1) / 0.8) * PI) : 0
      r.root.rotation.x = flip; r.root.position.set(0, y + h - h * cos(flip), -h * sin(flip))
      for (const i of [0, 1]) { r.arm(i, tuck ? 1 : 1.6 * (1 - u) + 0.6, 0.5 - tuck * 0.4, tuck * 1.3); r.leg(i, tuck * 1.9, 0.1 + (1 - tuck) * y * 0.25, tuck * 2.1) }
    }
    const split: Act = (r, t) => { const k = ease((sin(t * 0.9) + 1) / 2); r.pelvis.position.set(0, 0.12, 0); r.leg(0, 1.5, 1.05, 0); r.leg(1, 1.5, 1.05, 0); r.th[0].rotation.set(-PI / 2, 0, 0); r.th[1].rotation.set(-PI / 2, 0, 0); r.th[0].rotation.order = r.th[1].rotation.order = 'YXZ'; r.th[0].rotation.y = 1.15; r.th[1].rotation.y = -1.15; r.torso.rotation.set(0.15 + k * 0.85, 0, sin(t * 0.45) * 0.3); r.arm(0, 1.8 + k * 0.6, 0.15, 0.1); r.arm(1, 1.8 + k * 0.6, 0.15, 0.1); r.head.rotation.x = -k * 0.35 }
    const bridge: Act = (r, t) => { const k = ease((t % 6) / 1.4) - ease(((t % 6) - 4) / 1.4); r.root.rotation.x = 0; r.pelvis.position.y = 0.8; r.torso.rotation.x = k * 1.5; r.head.rotation.x = k * 0.4; r.arm(0, 3 - k * 0.2, 0.1, 0); r.arm(1, 3 - k * 0.2, 0.1, 0); r.foot(0, [0.08, 0.06, 0]); r.foot(1, [-0.08, 0.06, 0]) }
    return { rings, beam, wheel, bars, bounce, split, bridge }
  }, [])
  return (
    <>
      <Made build={base} />
      <Neon id="gymnastic" pos={[6.6, 2.35, -6.05]} size={1.7} power={1.1} />
      <pointLight position={[-4, 3.3, 1]} color="#fff3dc" intensity={8} distance={9} />
      <group position={[...RING]}><group position={[0, 0, 0]}><Made build={rope} /></group>
        <Person id="rings" mark sfx="whoosh" onTap={() => { spin.current = 1 }} look={{ top: '#ffffff', legs: NAVY, stripe: GREEN, skin: '#c98a60' }} act={A.rings} /></group>
      <Person id="beam" mark pos={[4.4, 1.12, 0.6]} look={{ top: '#a07be0', legs: '#a07be0', style: 'bun', shoes: '#e2ab82' }} act={A.beam} />
      <group position={[-4.6, 0.19, 0.4]} rotation-y={-0.5}><Person id="flipper" mark sfx="whoosh" size={0.86} look={{ top: CORAL, legs: '#ffffff', style: 'pony', hair: '#5a3520', shoes: '#e2ab82' }} act={A.wheel} /></group>
      <Person pos={[0.8, 0, -4.3]} look={{ top: GREEN, legs: '#ffffff', style: 'short' }} act={A.bars} />
      <Person id="trampoline" mark sfx="boing" onTap={() => { big.current = 1 }} pos={[6.2, 0.55, 4]} rot={-0.5} size={0.85} look={{ top: GOLD, legs: NAVY, style: 'curly', skin: '#b87a50' }} act={A.bounce} />
      <Person id="stretch" mark pos={[-7, 0.19, 3.7]} rot={-0.3} look={{ top: '#ff9fb4', legs: '#5a4a86', style: 'bun', hair: '#7a4a2b', shoes: '#e2ab82' }} act={A.split} />
      <Person pos={[-2.4, 0.19, 3.6]} rot={-0.5} size={0.85} look={{ top: SKY, legs: NAVY, style: 'hijab', hair: '#ffffff' }} act={A.bridge} />
      <Person id="coach" mark pos={[-7.6, 0.19, -2.2]} rot={0.6} look={{ top: '#20242b', stripe: GOLD, legs: '#3b424d', style: 'cap', hair: GREEN, beard: false }} act={acts.clap} />
      <Person pos={[2.6, 0.04, -1.5]} rot={0.9} look={{ top: '#ffffff', stripe: CORAL, legs: '#3b424d', style: 'long', hair: '#2b1c14' }} act={acts.wave} />
      <Person pos={[9.1, 0.02, 3.3]} rot={-PI / 2} size={0.85} look={{ top: GREEN, legs: NAVY, style: 'short' }} act={(r, t) => { const T = track([[0, 0], [4, 0], [4.5, 1], [6, 1], [6.5, 0]], t)[0]; acts.sit(0.52, 1)(r, t, 0); if (T > 0) { r.arm(0, 0.2, 2.6 * T, 0.2); r.arm(1, 0.2, 2.6 * T, 0.2) } }} />
    </>
  )
}
