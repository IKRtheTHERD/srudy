'use client'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Kit } from '../kit'
import { GOLD, GREEN } from '../materials'
import { Made, Tap, useTick } from '../Parts'
import { acts, Person, type Act } from '../Person'
import { ease, Neon, plant, room } from './shared'

const BLK = '#20242b', GREY = '#3b424d', STEEL = '#c3c9d1'
const PLATE = ['#e2503f', '#3f7fd0', GOLD, GREEN]
function base(k: Kit) {
  room(k, { floor: '#7b8590', fm: 'asphalt', wall: '#41525c', side: '#4b606a', skirt: '#1d2329' })
  // Rubber lanes and a wood lifting platform
  k.box([5.2, 0.05, 4], [-5.4, 0.01, -2.4], '#c99762', { mat: 'wood', r: 0 }); for (const x of [-7.4, -3.4]) k.box([1.2, 0.06, 4], [x, 0.01, -2.4], '#4a525d', { mat: 'asphalt', r: 0 })
  k.box([6.6, 0.05, 3.2], [-5.2, 0.01, 3.7], '#3f8f4b', { mat: 'grass', r: 0 }); for (let i = 0; i < 6; i++) k.box([0.06, 0.055, 3.2], [-8 + i * 1.12, 0.01, 3.7], '#e8f3e6', { r: 0 })
  // Mirror wall with a green light line
  for (let i = 0; i < 5; i++) k.box([1.76, 2.1, 0.04], [-8 + i * 1.8, 0.75, -6.1], '#b9cbd6', { mat: 'metal', r: 0.01 })
  k.box([19, 0.05, 0.04], [0, 3.1, -6.1], '#5dff62', { mat: 'glow', to: 1.5, r: 0 }); k.box([0.04, 0.05, 10.8], [9.6, 3.1, -0.6], '#5dff62', { mat: 'glow', to: 1.5, r: 0 })
  for (let i = 0; i < 3; i++) k.box([0.03, 0.32, 3], [9.62, 1.5, -4.2 + i * 1.2], i === 1 ? GOLD : '#41525b', { r: 0, rot: [0.7, 0, 0] })
  // Dumbbell rack
  for (const y of [0.32, 0.72, 1.1]) { k.box([5.4, 0.06, 0.4], [-6, y, -5.72], BLK, { r: 0.01, rot: [0.2, 0, 0] }); for (let i = 0; i < 11; i++) { const x = -8.5 + i * 0.5, s = 0.075 + ((10 - i) / 10) * 0.045; k.bar([x, y + 0.14, -5.86], [x, y + 0.14, -5.56], 0.018, STEEL, { mat: 'metal', seg: 8 }); for (const z of [-5.87, -5.55]) k.cyl(s, s, 0.12, [x, y + 0.08, z], PLATE[(i + (y * 10 | 0)) % 4], { rot: [Math.PI / 2, 0, 0], seg: 6 }) } }
  for (const x of [-8.72, -3.28]) k.box([0.08, 1.3, 0.5], [x, 0.02, -5.75], GREY, { r: 0.02 })
  // Power rack
  k.at([-5.4, 0.05, -2.9], 0, (k) => { for (const x of [-0.72, 0.72]) for (const z of [-0.6, 0.35]) k.box([0.09, 2.5, 0.09], [x, 0, z], GOLD, { r: 0.012, mat: 'gloss' }); for (const z of [-0.6, 0.35]) k.box([1.53, 0.09, 0.09], [0, 2.42, z], GOLD, { r: 0.012, mat: 'gloss' }); for (const x of [-0.72, 0.72]) { k.box([0.09, 0.09, 1.04], [x, 2.42, -0.12], GOLD, { r: 0.012, mat: 'gloss' }); k.box([0.09, 0.09, 1.04], [x, 0, -0.12], BLK, { r: 0.01 }); k.box([0.06, 0.06, 0.95], [x, 0.62, -0.12], STEEL, { mat: 'metal' }) } })
  // Plate tree, kettlebells, plyo boxes
  k.at([-2.6, 0.04, -4.8], 0.3, (k) => { k.box([0.7, 0.07, 0.6], [0, 0, 0], BLK); k.box([0.09, 1.3, 0.09], [0, 0, 0], BLK); [[0.32, 0.3], [0.3, 0.72], [0.25, 1.08]].forEach(([r, y], i) => { for (const z of [-0.16, 0.08]) k.cyl(r, r, 0.08, [0, y - 0.04, z], PLATE[i], { rot: [Math.PI / 2, 0, 0], seg: 26 }) }) })
  for (let i = 0; i < 6; i++) k.at([-0.9 + i * 0.44, 0.04, -5.6], 0, (k) => { k.ball(0.13, [0, 0.13, 0], PLATE[i % 4], { mat: 'gloss', seg: 14 }); k.torus(0.075, 0.02, [0, 0.29, 0], STEEL, { mat: 'metal', seg: 16 }) }, 0.9 + i * 0.07)
  k.box([0.95, 0.75, 0.75], [0.6, 0.04, 2.6], '#d3a46d', { mat: 'wood', r: 0.02 }); k.box([0.7, 0.45, 0.65], [1.6, 0.04, 2.9], '#d3a46d', { mat: 'wood', r: 0.02, rot: [0, 0.3, 0] })
  // Bench press
  k.at([-0.7, 0.04, -2.3], 0, (k) => { k.box([0.34, 0.1, 1.35], [0, 0.4, 0.1], BLK, { r: 0.045 }); k.box([0.32, 0.03, 1.3], [0, 0.49, 0.1], GREEN, { r: 0.012 }); for (const z of [-0.35, 0.55]) k.box([0.5, 0.42, 0.08], [0, 0, z], GREY); for (const x of [-0.52, 0.52]) { k.box([0.08, 1.12, 0.08], [x, 0, -0.62], GREY, { r: 0.01 }); k.box([0.1, 0.05, 0.16], [x, 1.02, -0.56], GOLD) } k.box([1.1, 0.08, 0.08], [0, 0.04, -0.62], GREY) })
  // Boxing frame
  k.at([3, 0.04, -4], 0, (k) => { for (const x of [-1.1, 1.1]) { k.box([0.12, 3, 0.12], [x, 0, -0.9], GREY, { r: 0.02 }); k.box([0.12, 0.09, 1.7], [x, 0, -0.3], GREY, { r: 0.02 }) } k.box([2.32, 0.12, 0.12], [0, 2.95, -0.9], GREY, { r: 0.02 }); k.box([0.12, 0.12, 1], [0, 2.95, -0.45], GREY, { r: 0.02 }) ; k.cyl(1.2, 1.2, 0.03, [0, 0.01, 0.4], '#963a33', { seg: 40 }) })
  // Treadmills face the windows
  for (const z of [-3.9, -1.9, 0.1]) k.at([7.2, 0.04, z], -Math.PI / 2, (k) => { k.box([0.92, 0.2, 2.1], [0, 0, 0], GREY, { r: 0.06 }); k.box([0.6, 0.03, 1.85], [0, 0.195, 0], '#15181c', { r: 0 }); for (const x of [-0.41, 0.41]) { k.bar([x, 0.2, 0.85], [x, 1.22, 1.02], 0.035, STEEL, { mat: 'metal' }); k.bar([x, 1.08, 0.98], [x, 1.02, 0.35], 0.03, BLK); k.box([0.05, 0.03, 1.9], [x, 0.2, 0], GREEN, { r: 0 }) } k.box([0.86, 0.42, 0.07], [0, 1.15, 1.04], BLK, { rot: [0.35, 0, 0], r: 0.03 }); k.box([0.6, 0.24, 0.015], [0, 1.26, 0.985], '#6bffa0', { mat: 'glow', to: 0.9, rot: [0.35, 0, 0], r: 0 }) })
  // Exercise bikes
  for (const z of [2.2, 3.9]) k.at([5.2, 0.04, z], -Math.PI / 2, (k) => { k.box([0.55, 0.06, 0.09], [0, 0, -0.5], BLK); k.box([0.55, 0.06, 0.09], [0, 0, 0.62], BLK); k.bar([0, 0.05, -0.5], [0, 0.05, 0.62], 0.04, GREY); k.bar([0, 0.05, -0.25], [0, 0.83, -0.32], 0.04, GOLD); k.bar([0, 0.38, 0], [0, 0.6, -0.28], 0.05, GOLD); k.bar([0, 0.05, 0.5], [0, 1.1, 0.36], 0.042, GOLD); k.bar([0, 0.38, 0], [0, 0.62, 0.42], 0.05, GOLD); k.cyl(0.27, 0.27, 0.07, [0, 0.33, 0.52], '#565e69', { rot: [Math.PI / 2, 0, Math.PI / 2], mat: 'metal', seg: 28 }); k.box([0.22, 0.08, 0.3], [0, 0.82, -0.32], BLK, { r: 0.04 }); k.bar([-0.24, 1.1, 0.42], [0.24, 1.1, 0.42], 0.024, BLK); for (const x of [-0.24, 0.24]) k.bar([x, 1.1, 0.42], [x, 1.14, 0.62], 0.024, BLK); k.box([0.2, 0.15, 0.03], [0, 1.18, 0.5], '#6bffa0', { mat: 'glow', to: 0.7, r: 0, rot: [0.4, 0, 0] }) })
  // Mats, swiss ball, water station
  k.box([0.75, 0.05, 1.8], [-7.3, 0.05, 3.7], GOLD, { r: 0.02 }); k.box([0.75, 0.05, 1.8], [-5.6, 0.05, 3.8], '#6f86e0', { r: 0.02 }); k.ball(0.42, [-2.7, 0.46, 4.8], GREEN, { mat: 'gloss' }); k.ball(0.34, [-3.5, 0.38, 5.2], GOLD, { mat: 'gloss' })
  k.box([0.55, 1.05, 0.5], [9.2, 0.04, 2.6], '#e9edf0', { r: 0.05 }); k.cyl(0.19, 0.19, 0.46, [9.2, 1.1, 2.6], '#8fd0f2', { mat: 'gloss' }); k.box([0.5, 0.42, 2], [8.9, 0.04, 4.2], '#d3a46d', { mat: 'wood', r: 0.02 }); plant(k, [-9.1, 0, -5.3], 1.1, GOLD); plant(k, [5.6, 0, -5.5], 1.1, GREEN)
}
const bar = (k: Kit) => { k.bar([-1, 0, 0], [1, 0, 0], 0.022, STEEL, { mat: 'metal' }); for (const s of [1, -1]) { k.cyl(0.26, 0.26, 0.06, [s * 0.76, -0.03, 0], PLATE[0], { rot: [0, 0, Math.PI / 2], seg: 28 }); k.cyl(0.21, 0.21, 0.05, [s * 0.83, -0.025, 0], PLATE[1], { rot: [0, 0, Math.PI / 2], seg: 28 }) ; k.cyl(0.05, 0.05, 0.05, [s * 0.89, -0.025, 0], BLK, { rot: [0, 0, Math.PI / 2] }) } }
const bag = (k: Kit) => { k.bar([0, 0, 0], [0, -0.55, 0], 0.012, STEEL, { mat: 'metal', seg: 6 }); k.cap(0.24, 0.95, [0, -1.25, 0], '#c23f36', { mat: 'gloss' }); k.cyl(0.246, 0.246, 0.1, [0, -1, 0], '#fff'); k.cyl(0.246, 0.246, 0.1, [0, -1.6, 0], BLK) }
const bell = (k: Kit) => { k.bar([-0.11, 0, 0], [0.11, 0, 0], 0.017, STEEL, { mat: 'metal' }); for (const s of [1, -1]) k.cyl(0.085, 0.085, 0.1, [s * 0.13, -0.05, 0], GREEN, { rot: [0, 0, Math.PI / 2], seg: 6 }) }
const glove = (k: Kit) => k.ball(0.115, [0, 0, 0], '#e2503f', { mat: 'gloss', seg: 14 })
const { sin, cos, PI, max } = Math

export default function Gym() {
  const squatBar = useRef<THREE.Group>(null!), benchBar = useRef<THREE.Group>(null!), bagRef = useRef<THREE.Group>(null!), bells = useRef<THREE.Group>(null!), gloves = useRef<THREE.Group>(null!), hit = useRef(0), sprint = useRef(0)
  const phase = useRef(0)
  useTick((t, dt) => { hit.current *= 1 - dt * 1.1; bagRef.current.rotation.x = sin(t * 5.2) * (0.05 + hit.current * 0.55); bagRef.current.rotation.z = sin(t * 3.7) * hit.current * 0.2; sprint.current = max(0, sprint.current - dt); phase.current += dt * (sprint.current > 0 ? 1.75 : 1) })
  const A = useMemo(() => {
    const squat: Act = (r, t) => { const k = ease((sin(t * 1.7) + 1) / 2); r.pelvis.position.set(0, 0.8 - k * 0.36, -k * 0.2); r.torso.rotation.x = 0.1 + k * 0.42; r.head.rotation.x = -0.05 - k * 0.25; r.foot(0, [0.2, 0.06, 0.02], [0.5, 0, 1]); r.foot(1, [-0.2, 0.06, 0.02], [-0.5, 0, 1]); const a = r.torso.rotation.x, by = r.pelvis.position.y + cos(a) * 0.49 + sin(a) * 0.13, bz = r.pelvis.position.z + sin(a) * 0.49 - cos(a) * 0.13; r.hand(0, [0.4, by - 0.01, bz], [0.5, -1, -0.6]); r.hand(1, [-0.4, by - 0.01, bz], [-0.5, -1, -0.6]); squatBar.current.position.set(0, by, bz) }
    const bench: Act = (r, t) => { const k = ease((sin(t * 1.9) + 1) / 2); r.pelvis.position.set(0, 0.62, 0.34); r.torso.rotation.x = -PI / 2; r.head.rotation.x = 0.15; r.foot(0, [0.3, 0.06, 0.72], [0.3, 1, 0.4]); r.foot(1, [-0.3, 0.06, 0.72], [-0.3, 1, 0.4]); const y = 0.86 + k * 0.29, z = -0.1; r.hand(0, [0.38, y, z], [1, -0.6, 0.3]); r.hand(1, [-0.38, y, z], [-1, -0.6, 0.3]); benchBar.current.position.set(0, y, z) }
    const run: Act = (r) => { acts.run(1.05)(r, phase.current, 0) }
    const box: Act = (r, t) => { const p = (t * 1.5) % 2, L = p < 1 ? sin(ease(p * 2) * PI) : 0, R = p >= 1 ? sin(ease((p - 1) * 2) * PI) : 0; r.pelvis.position.y = 0.74 + Math.abs(sin(t * 6)) * 0.03; r.foot(0, [0.16, 0.06, 0.18]); r.foot(1, [-0.16, 0.06, -0.18]); r.torso.rotation.set(0.12, 0.35 - L * 0.5 + R * 0.45 - 0.2, 0); const lh: [number, number, number] = [0.12 - L * 0.06, 1.34, 0.3 + L * 0.24], rh: [number, number, number] = [-0.12 + R * 0.06, 1.34, 0.26 + R * 0.3]; r.hand(0, lh); r.hand(1, rh); r.fa.forEach((f, i) => { const g = gloves.current.children[i]; f.updateWorldMatrix(true, false); g.position.set(0, -0.26, 0).applyMatrix4(f.matrixWorld); gloves.current.worldToLocal(g.position) }); if (L + R > 0.95) hit.current = max(hit.current, 0.12) }
    const curl: Act = (r, t) => { acts.stand(r, t, 0); [0, 1].forEach((i) => { const k = ease((sin(t * 2.2 + i * PI) + 1) / 2); r.arm(i, 0.1, 0.12, 0.15 + k * 2.1) }); r.fa.forEach((f, i) => { const g = bells.current.children[i]; f.updateWorldMatrix(true, false); g.position.set(0, -0.27, 0.02).applyMatrix4(f.matrixWorld); bells.current.worldToLocal(g.position) }) }
    const ride: Act = (r, t) => { r.pelvis.position.set(0, 0.98, -0.3); r.torso.rotation.x = 0.42; r.head.rotation.x = -0.3; [0, 1].forEach((i) => { const p = t * 7 + i * PI; r.foot(i, [i ? -0.13 : 0.13, 0.42 + sin(p) * 0.17, 0.02 + cos(p) * 0.17]) }); r.hand(0, [0.24, 1.17, 0.5]); r.hand(1, [-0.24, 1.17, 0.5]) }
    const coach: Act = (r, t) => { acts.stand(r, t, 0); r.hand(0, [0.12, 1.12, 0.3]); const k = ease(sin(t * 0.9) * 2); r.arm(1, 0.3 + k * 0.9, 0.15, 1.3 - k * 0.9) }
    const plank: Act = (r, t) => { const k = ease((sin(t * 2) + 1) / 2); r.pelvis.position.set(0, 0.34 + k * 0.17, 0); r.torso.rotation.x = 1.42 - k * 0.12; r.head.rotation.x = -0.5; r.foot(0, [0.1, 0.1, -0.7], [0, -1, 0.1]); r.foot(1, [-0.1, 0.1, -0.7], [0, -1, 0.1]); r.hand(0, [0.3, 0.09, 0.44], [1, 0.6, -0.4]); r.hand(1, [-0.3, 0.09, 0.44], [-1, 0.6, -0.4]) }
    const twist: Act = (r, t) => { r.pelvis.position.set(0, 0.21, 0); r.torso.rotation.set(-0.35, sin(t * 2.4) * 0.6, 0); r.foot(0, [0.12, 0.28, 0.62], [0, 1, 0.3]); r.foot(1, [-0.12, 0.28, 0.62], [0, 1, 0.3]); const x = sin(t * 2.4) * 0.3; r.hand(0, [x + 0.05, 0.52, 0.25]); r.hand(1, [x - 0.05, 0.52, 0.25]) }
    const jump: Act = (r, t) => { const T = (t % 3.2) / 3.2, air = T > 0.2 && T < 0.4 ? sin((T - 0.2) / 0.2 * PI) : 0, up = T < 0.2 ? 0 : T < 0.4 ? ease((T - 0.2) / 0.2) : T < 0.75 ? 1 : 1 - ease((T - 0.75) / 0.12), dip = T < 0.2 ? sin((T / 0.2) * PI) : T > 0.38 && T < 0.52 ? sin((T - 0.38) / 0.14 * PI) : 0; r.root.position.set(0, up * 0.75 + air * 0.35, up * 0.95); r.pelvis.position.y = 0.8 - dip * 0.26; r.foot(0, [0.13, 0.06 + air * 0.2, 0]); r.foot(1, [-0.13, 0.06 + air * 0.2, 0]); r.torso.rotation.x = dip * 0.5; r.arm(0, air * 1.8 - dip * 0.8, 0.2, 0.4); r.arm(1, air * 1.8 - dip * 0.8, 0.2, 0.4) }
    return { squat, bench, run, box, curl, ride, coach, plank, twist, jump }
  }, [])
  return (
    <>
      <Made build={base} />
      <Neon id="gym" pos={[3, 2.45, -6]} size={1.5} />
      <pointLight position={[-5, 3, -1]} color="#ffd9a0" intensity={14} distance={9} /><pointLight position={[7, 3, -1]} color="#7dffa0" intensity={10} distance={8} /><pointLight position={[1, 3, 3]} color="#ffe2b8" intensity={10} distance={9} />
      <group position={[-5.4, 0.06, -2.7]}>
        <Person id="squat" mark sfx="clank" look={{ top: '#f5a81c', legs: '#20242b', beard: true, skin: '#d99b70', shoes: '#46c23c' }} act={A.squat} /><group ref={squatBar}><Made build={bar} /></group>
      </group>
      <group position={[-0.7, 0.04, -2.3]}><Person id="bench" sfx="clank" look={{ top: '#e2503f', legs: '#20242b', shorts: true, skin: '#c98a60' }} act={A.bench} /><group ref={benchBar}><Made build={bar} /></group></group>
      <Person id="runner" mark sfx="pop" onTap={() => { sprint.current = 3 }} pos={[7.2, 0.26, -1.9]} rot={-PI / 2} look={{ top: '#46c23c', style: 'pony', hair: '#5a3520', legs: '#20242b', shoes: '#f5a81c' }} act={A.run} />
      <Person pos={[7.2, 0.26, 0.1]} rot={-PI / 2} look={{ top: '#6f86e0', style: 'hijab', hair: '#2b3040', legs: '#2b3040' }} act={(r, t) => acts.walk(1.1)(r, t, 0)} />
      <group position={[3, 3, -4]}><Tap id="bag" sfx="thud" y={-0.2} mark={-0.25} hop={false} onTap={() => { hit.current = 1 }}><group ref={bagRef}><Made build={bag} /></group></Tap></group>
      <Person id="boxer" sfx="thud" onTap={() => { hit.current = 0.8 }} pos={[3, 0.07, -3.22]} rot={PI} look={{ top: '#ffffff', legs: '#e2503f', shorts: true, style: 'short', stripe: GREEN }} act={A.box} /><group ref={gloves}><group><Made build={glove} /></group><group><Made build={glove} /></group></group>
      <Person pos={[-7.7, 0.04, -4.6]} rot={-0.5} look={{ top: '#8b6bb1', style: 'bun', legs: '#3b424d' }} act={A.curl} /><group ref={bells}><group><Made build={bell} /></group><group><Made build={bell} /></group></group>
      <Person id="cyclist" mark pos={[5.2, 0.04, 2.2]} rot={-PI / 2} look={{ top: '#3f7fd0', style: 'cap', hair: '#f5a81c', legs: '#20242b', shorts: true }} act={A.ride} />
      <Person pos={[5.2, 0.04, 3.9]} rot={-PI / 2} look={{ top: '#e98a9a', style: 'pony', legs: '#3b424d' }} act={(r, t) => A.ride(r, t * 0.8, 0)} />
      <Person id="trainer" mark pos={[-3.1, 0.04, -0.4]} rot={-2.4} look={{ top: '#20242b', stripe: GREEN, legs: '#3b424d', style: 'short', hair: '#8a8580' }} act={A.coach} />
      <Person pos={[-7.3, 0.1, 3.9]} rot={PI} look={{ top: '#46c23c', legs: '#20242b', style: 'short' }} act={A.plank} />
      <Person pos={[-5.6, 0.1, 3.7]} look={{ top: '#f5a81c', style: 'hijab', hair: '#8b6bb1', legs: '#3b424d' }} act={A.twist} />
      <Person pos={[0.6, 0.04, 1.65]} look={{ top: '#e2503f', style: 'curly', legs: '#20242b', shorts: true, skin: '#b87a50' }} act={A.jump} />
    </>
  )
}
