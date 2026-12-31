'use client'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Kit } from '../kit'
import { GOLD, GREEN, rng } from '../materials'
import { Made, Tap, useTick } from '../Parts'
import { acts, Person, type Act } from '../Person'
import { chair, cup, ease, Neon, plant, room, track } from './shared'

const WOOD = '#c98f5a', OAK = '#e0b57f', FOREST = '#2f5d47', CREAMY = '#f7ead4', TERRA = '#d9774f'
function base(k: Kit) {
  room(k, { floor: '#e3b27c', fm: 'wood', wall: '#f6e6cb', side: '#f0dcbc', band: FOREST, skirt: '#28503d' })
  // Slatted feature wall behind the bar
  k.box([9.6, 2.5, 0.05], [4.4, 1.17, -6.1], '#3a2a20', { r: 0 })
  for (let i = 0; i < 48; i++) k.box([0.11, 2.45, 0.07], [-0.3 + i * 0.2, 1.18, -6.06], WOOD, { r: 0.012 })
  // Shelves with bottles, cups and plants
  const r = rng(8)
  for (const y of [1.55, 2.2]) for (const [x, w] of [[1.1, 2.6], [7.3, 2.8]]) {
    k.box([w, 0.06, 0.36], [x, y, -5.86], OAK, { r: 0.012 })
    for (let i = 0; i < w / 0.24 - 1; i++) { const X = x - w / 2 + 0.2 + i * 0.24, q = r(); if (q < 0.45) { k.cyl(0.055, 0.06, 0.2, [X, y + 0.06, -5.86], ['#8a4b2a', '#2f6d50', GOLD, '#b7472f'][i % 4], { mat: 'gloss', seg: 10 }); k.cyl(0.022, 0.05, 0.12, [X, y + 0.26, -5.86], '#e9e2d4', { seg: 8 }) } else if (q < 0.85) for (let j = 0; j < 3; j++) k.cyl(0.07, 0.05, 0.075, [X, y + 0.06 + j * 0.06, -5.86], '#fff', { seg: 12, mat: 'gloss' }); else k.ball(0.12, [X, y + 0.18, -5.86], '#4f9a48', { seg: 8 }) }
  }
  // Back bar and front counter
  k.box([8.6, 0.92, 0.62], [4.4, 0, -5.72], '#28503d', { r: 0.02 }); k.box([8.7, 0.07, 0.72], [4.4, 0.92, -5.7], '#f3efe8', { mat: 'gloss', r: 0.02 })
  k.box([7.4, 1.02, 0.7], [3.9, 0, -3.3], CREAMY, { r: 0.05 })
  for (let i = 0; i < 37; i++) k.cyl(0.085, 0.085, 0.86, [0.32 + i * 0.2, 0.08, -2.93], i % 2 ? TERRA : '#e28a60', { seg: 10 })
  k.box([7.7, 0.09, 0.95], [3.9, 1.02, -3.28], '#fbf8f2', { mat: 'gloss', r: 0.035 }); k.box([7.4, 0.08, 0.75], [3.9, 0, -3.25], '#2a2420', { r: 0 })
  // Pastry case
  k.box([1.9, 0.05, 0.62], [1.5, 1.11, -3.3], OAK, { r: 0.01 }); k.box([1.9, 0.03, 0.55], [1.5, 1.4, -3.3], '#e8eef2', { mat: 'gloss', r: 0 }); k.box([1.94, 0.05, 0.64], [1.5, 1.68, -3.3], '#2a2420', { r: 0.01 })
  for (const x of [0.55, 2.45]) for (const z of [-3.58, -3.02]) k.box([0.035, 0.55, 0.035], [x, 1.14, z], '#2a2420', { r: 0 })
  for (let i = 0; i < 7; i++) { const x = 0.74 + i * 0.25; k.torus(0.07, 0.036, [x, 1.2, -3.2], ['#c97b3d', '#f29cb2', '#7a4627'][i % 3], { rot: [Math.PI / 2, 0, 0], seg: 16 }); k.ball(0.085, [x, 1.21, -3.42], '#dba055', { scale: [1.2, 0.65, 0.8], seg: 10 }); k.cyl(0.075, 0.055, 0.08, [x, 1.43, -3.3], '#a9623a', { seg: 10 }); k.ball(0.078, [x, 1.53, -3.3], ['#fff3df', '#f7b3c2', '#8cc97f'][i % 3], { scale: [1, 0.8, 1], seg: 10 }) }
  // Till, jars, cups on the counter
  k.box([0.42, 0.3, 0.05], [3.25, 1.2, -3.35], '#232830', { rot: [-0.35, 0, 0], r: 0.02 }); k.cyl(0.1, 0.12, 0.09, [3.25, 1.11, -3.4], '#232830')
  for (let i = 0; i < 3; i++) { k.cyl(0.11, 0.11, 0.24, [6.75 + i * 0.27, 1.11, -3.42], ['#7a4a2b', '#e7c37f', '#b5603a'][i], { mat: 'gloss' }); k.cyl(0.115, 0.115, 0.04, [6.75 + i * 0.27, 1.35, -3.42], OAK) }
  cup(k, [3.95, 1.12, -3.05]); cup(k, [4.2, 1.12, -3.12])
  // Grinder and sink on the back bar
  k.box([0.26, 0.42, 0.34], [2.6, 0.99, -5.7], '#2a2f36', { r: 0.04, mat: 'gloss' }); k.cyl(0.17, 0.08, 0.28, [2.6, 1.41, -5.7], '#b98a5e', { mat: 'gloss' })
  k.tube([[6.4, 0.98, -5.85], [6.4, 1.35, -5.85], [6.4, 1.42, -5.7], [6.4, 1.28, -5.6]], 0.022, '#d5d9dd', { mat: 'metal' })
  // Rails carrying the lamps
  k.box([8.4, 0.05, 0.05], [3.9, 3.35, -3.1], '#201c19', { r: 0 }); for (const x of [0, 7.8]) k.bar([x, 3.38, -3.1], [x, 3.38, -6.1], 0.024, '#201c19')
  // Left wall art and window-side shelf
  k.box([1.5, 1.7, 0.06], [-7.7, 1.45, -6.1], '#2b2622', { r: 0.02 }); k.box([1.36, 1.56, 0.02], [-7.7, 1.52, -6.06], '#fbf3e3', { r: 0 }); k.ball(0.42, [-7.7, 2.45, -6.05], GOLD, { scale: [1, 1, 0.03] }); k.box([1.36, 0.6, 0.02], [-7.7, 1.52, -6.045], '#6aa05a', { r: 0 }); k.ball(0.6, [-7.9, 2.05, -6.045], '#4c8a4b', { scale: [1, 0.35, 0.02] })
  for (let i = 0; i < 2; i++) { k.box([0.75, 0.95, 0.06], [-5.9 + i * 0.95, 1.8, -6.1], OAK, { r: 0.02 }); k.box([0.62, 0.82, 0.02], [-5.9 + i * 0.95, 1.865, -6.06], i ? '#dfeee2' : '#fbe2d3', { r: 0 }); k.torus(0.17, 0.035, [-5.9 + i * 0.95, 2.28, -6.045], i ? GREEN : TERRA, { scale: [1, 1, 0.3] }) }
  // Two-seat round tables
  const table = (x: number, z: number, a: number, c: string) => k.at([x, 0, z], a, (k) => {
    k.cyl(0.52, 0.52, 0.05, [0, 0.74, 0], '#fbf6ec', { seg: 32, mat: 'gloss' }); k.torus(0.52, 0.026, [0, 0.765, 0], OAK, { rot: [Math.PI / 2, 0, 0] }); k.cyl(0.04, 0.05, 0.72, [0, 0.03, 0], '#2a2420'); k.cyl(0.27, 0.3, 0.04, [0, 0.03, 0], '#2a2420')
    k.at([0, 0, 0.88], Math.PI, (k) => chair(k, c)); k.at([0, 0, -0.88], 0, (k) => chair(k, c))
    cup(k, [0.12, 0.79, 0.22]); cup(k, [-0.12, 0.79, -0.24]); k.cyl(0.045, 0.05, 0.11, [0.23, 0.79, -0.1], '#d8efe0', { mat: 'gloss', seg: 10 }); k.ball(0.065, [0.23, 0.95, -0.1], '#f59bb0', { seg: 8 })
  })
  table(-6.6, -3.3, 1.2, TERRA); table(-2.9, -1.6, 0.3, FOREST); table(-6.7, 1.1, -0.5, GOLD); table(-2.2, 2.9, 1.35, TERRA)
  // Lounge
  k.cyl(2.5, 2.5, 0.025, [5.5, 0.04, 1.4], '#f3dfc0', { seg: 48 }); k.torus(2.2, 0.03, [5.5, 0.066, 1.4], TERRA, { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.3], seg: 60 })
  k.at([8.55, 0, 1.2], -Math.PI / 2, (k) => { k.box([3.4, 0.42, 1], [0, 0.1, 0], '#3d7a5e', { r: 0.12, seg: 4 }); k.box([3.4, 0.62, 0.3], [0, 0.42, -0.42], '#3d7a5e', { r: 0.13, seg: 4 }); for (const x of [-1.62, 1.62]) k.box([0.3, 0.66, 1], [x, 0.1, 0], '#35694f', { r: 0.12, seg: 4 }); for (const x of [-0.78, 0.78]) k.box([1.44, 0.18, 0.78], [x, 0.44, 0.08], '#488a6b', { r: 0.08, seg: 4 }); k.box([0.46, 0.42, 0.16], [-1.2, 0.62, -0.16], GOLD, { r: 0.08, rot: [-0.3, 0.2, 0.1] }); k.box([0.44, 0.4, 0.16], [1.15, 0.62, -0.16], '#f7ead4', { r: 0.08, rot: [-0.3, -0.2, -0.1] }) })
  k.at([4.4, 0, 3.55], Math.PI * 0.86, (k) => { k.box([0.95, 0.4, 0.9], [0, 0.12, 0], TERRA, { r: 0.13, seg: 4 }); k.box([0.95, 0.66, 0.26], [0, 0.4, -0.38], TERRA, { r: 0.12, seg: 4 }); for (const x of [-0.42, 0.42]) k.box([0.22, 0.5, 0.86], [x, 0.18, 0.02], '#c4653f', { r: 0.1, seg: 4 }) })
  k.cyl(0.68, 0.68, 0.07, [5.6, 0.38, 1.4], WOOD, { seg: 36, mat: 'wood' }); for (let i = 0; i < 3; i++) k.bar([5.6 + Math.cos(i * 2.1) * 0.5, 0.05, 1.4 + Math.sin(i * 2.1) * 0.5], [5.6 + Math.cos(i * 2.1) * 0.36, 0.4, 1.4 + Math.sin(i * 2.1) * 0.36], 0.025, '#2a2420'); cup(k, [5.75, 0.46, 1.15]); k.box([0.36, 0.04, 0.26], [5.4, 0.45, 1.6], GREEN, { rot: [0, 0.4, 0], r: 0.01 }); k.box([0.33, 0.04, 0.24], [5.4, 0.49, 1.6], CREAMY, { rot: [0, 0.1, 0], r: 0.01 })
  plant(k, [9, 0, -1.4], 1.15); plant(k, [8.9, 0, 3.7], 1.05, TERRA); plant(k, [-9, 0, -5.4], 1.35, GOLD); plant(k, [-1.3, 0, -5.5], 1.2); plant(k, [-8.9, 0, 4.9], 0.95, TERRA); plant(k, [1.3, 0, 5.1], 0.9)
  // Bookcase on the side wall
  k.box([0.4, 2.3, 2], [9.4, 0, -3.6], WOOD, { r: 0.03 }); for (let s = 0; s < 4; s++) { k.box([0.06, 0.46, 1.84], [9.2, 0.12 + s * 0.54, -3.6], '#6f4528', { r: 0 }); for (let i = 0; i < 11; i++) { const h = 0.27 + r() * 0.14; if (r() > 0.15) k.box([0.2, h, 0.1 + r() * 0.03], [9.13, 0.14 + s * 0.54, -4.42 + i * 0.16], [TERRA, FOREST, GOLD, '#f7ead4', '#4d79a5', '#8b3f3f'][r() * 6 | 0], { r: 0.008 }) } }
}
function machine(k: Kit) {
  k.box([1.15, 0.36, 0.55], [0, 0.22, 0], '#e8ebee', { mat: 'gloss', r: 0.07, seg: 4 }); k.box([1.17, 0.1, 0.57], [0, 0.5, 0], TERRA, { mat: 'gloss', r: 0.04 }); k.box([1.12, 0.07, 0.6], [0, 0.03, 0], '#2a2f36', { mat: 'metal', r: 0.02 }); for (const x of [-0.5, 0.5]) k.box([0.08, 0.26, 0.4], [x, 0.06, -0.05], '#2a2f36', { r: 0.02 })
  for (const x of [-0.25, 0.25]) { k.cyl(0.06, 0.06, 0.09, [x, 0.17, -0.2], '#2a2f36', { mat: 'metal' }); k.bar([x, 0.19, -0.22], [x, 0.17, -0.42], 0.018, '#2a2420'); k.cyl(0.045, 0.035, 0.07, [x, 0.1, -0.2], '#fff', { mat: 'gloss', seg: 12 }) }
  for (let i = 0; i < 5; i++) cup(k, [-0.4 + i * 0.2, 0.61, 0.05]); k.box([0.5, 0.05, 0.01], [0, 0.38, 0.283], '#46c23c', { mat: 'glow', to: 1.3, r: 0 })
}
function pendant(k: Kit) { k.cyl(0.008, 0.008, 1, [0, 0.16, 0], '#201c19', { seg: 5 }); k.cyl(0.05, 0.26, 0.22, [0, -0.05, 0], FOREST, { mat: 'gloss' }); k.ball(0.1, [0, -0.06, 0], '#ffd894', { mat: 'glow', to: 1.9 }) }
const tray = (k: Kit) => { k.cyl(0.23, 0.23, 0.025, [0, 0, 0], '#2a2420', { seg: 24 }); cup(k, [0.08, 0.03, 0.05]); cup(k, [-0.09, 0.03, -0.04]) }
const laptop = (k: Kit) => { k.box([0.4, 0.02, 0.28], [0, 0, 0], '#cfd4da', { mat: 'metal', r: 0.008 }); k.box([0.4, 0.27, 0.015], [0, 0.01, 0.15], '#cfd4da', { mat: 'metal', r: 0.008, rot: [0.25, 0, 0] }) }
const jug = (k: Kit) => { k.cyl(0.05, 0.065, 0.12, [0, -0.05, 0], '#dfe3e7', { mat: 'metal' }); k.torus(0.04, 0.01, [0.07, 0.01, 0], '#dfe3e7', { mat: 'metal', seg: 12 }) }

/** Curling steam; `burst` boosts it for a moment */
function Steam({ at, n = 5, burst }: { at: [number, number, number]; n?: number; burst?: React.RefObject<number> }) {
  const g = useRef<THREE.Group>(null!)
  const mat = useMemo(() => Array.from({ length: n }, () => new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })), [n])
  useTick((t) => g.current.children.forEach((c, i) => { const b = burst?.current ?? 0, k = (t * (0.35 + b * 0.5) + i / n) % 1; c.position.set(Math.sin(t * 2 + i * 2) * 0.05 * (1 + k * 2), k * (0.45 + b * 0.8), Math.cos(t * 1.6 + i) * 0.03); c.scale.setScalar((0.03 + k * 0.08) * (1 + b * 2.4)); mat[i].opacity = Math.sin(k * Math.PI) * (0.3 + b * 0.3) }))
  return <group ref={g} position={at}>{mat.map((m, i) => <mesh key={i} material={m}><sphereGeometry args={[1, 10, 8]} /></mesh>)}</group>
}

export default function Cafe() {
  const burst = useRef(0), lamps = useRef<THREE.Group>(null!), jugRef = useRef<THREE.Group>(null!), waiter = useRef<THREE.Group>(null), trayRef = useRef<THREE.Group>(null!)
  useTick((t, dt) => { burst.current = Math.max(0, burst.current - dt * 0.7); lamps.current.children.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.9 + i) * 0.03 }) })
  const pour: Act = useMemo(() => (r, t) => {
    acts.stand(r, t, 0); r.torso.rotation.set(0.2, Math.sin(t * 0.5) * 0.08, 0); r.head.rotation.set(0.25, 0, 0)
    const p = (Math.sin(t * 1.5) + 1) / 2, a: [number, number, number] = [0.02, 1.36 + p * 0.09, 0.42]
    r.hand(1, a); r.hand(0, [0.12, 1.2, 0.44]); jugRef.current.position.set(a[0], a[1], a[2] + 0.04); jugRef.current.rotation.set(0.3, 0, 0.7 + p * 0.4)
  }, [])
  const make: Act = (r, t) => { acts.stand(r, t, 0); r.torso.rotation.x = 0.12; r.hand(0, [0.22, 1.28 + Math.sin(t * 2) * 0.03, 0.42]); r.hand(1, [-0.2, 1.24, 0.42 + Math.sin(t * 3) * 0.03]); r.head.rotation.x = 0.12 }
  const order: Act = (r, t) => { acts.stand(r, t, 0); r.hand(1, [-0.22, 1.18, 0.36]); r.arm(0, 0.5 + Math.sin(t * 2.2) * 0.25, 0.2, 1.2); r.head.rotation.set(-0.05, Math.sin(t) * 0.25, 0) }
  const carry: Act = useMemo(() => {
    const path = [[0, -0.4, -0.3, 0], [3.5, -4.7, -0.5, 0], [6.5, -4.6, 2.8, 0], [8.4, -4.6, 2.8, 1], [11.8, -0.3, 1.6, 0], [15, 2.4, -1.5, 0], [17, 2.4, -1.5, 1], [19.4, -0.4, -0.3, 0]]
    let yaw = 0
    return (r, t, dt) => {
      const [x, z] = track(path, t), [x2, z2] = track(path, t + 0.12), sp = Math.hypot(x2 - x, z2 - z)
      if (sp > 0.02) acts.walk(0.9)(r, t, dt); else acts.stand(r, t, dt)
      if (sp > 0.02) { const want = Math.atan2(x2 - x, z2 - z); yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * Math.min(1, dt * 6) }
      waiter.current!.position.set(x, 0, z); waiter.current!.rotation.y = yaw
      r.hand(1, [-0.3, 1.42, 0.24], [-1, -1, -0.2]); trayRef.current.position.set(-0.3, 1.5 + r.pelvis.position.y - 0.8, 0.26)
    }
  }, [])
  const sip: Act = (r, t) => { acts.sit(0.46, 0)(r, t, 0); const k = ease(Math.sin(t * 0.8) * 1.6 - 0.3); r.hand(1, [-0.1 + k * 0.05, 0.86 + k * 0.5, 0.38 - k * 0.14]); r.head.rotation.x = 0.1 - k * 0.15 }
  const type: Act = (r, t) => { acts.sit(0.5, 0)(r, t, 0); r.hand(0, [0.12, 0.84 + Math.sin(t * 13) * 0.014, 0.42]); r.hand(1, [-0.12, 0.84 + Math.cos(t * 11) * 0.014, 0.42]); r.head.rotation.x = 0.25 }
  const read: Act = (r, t) => { acts.sit(0.44, 0)(r, t, 0); r.hand(0, [0.13, 1.02, 0.36]); r.hand(1, [-0.13, 1.02, 0.36]); r.head.rotation.set(0.32, Math.sin(t * 0.7) * 0.12, 0) }
  const seat = (x: number, z: number, a: number, front: 1 | -1): { pos: [number, number, number]; rot: number } => ({ pos: [x + Math.sin(a) * 0.88 * front, 0, z + Math.cos(a) * 0.88 * front], rot: a + (front > 0 ? Math.PI : 0) })
  return (
    <>
      <Made build={base} />
      <Neon id="cafe" pos={[4.2, 2.62, -5.98]} size={1.9} />
      <group ref={lamps}>{[0.6, 2.2, 3.8, 5.4, 7].map((x) => <group key={x} position={[x, 2.2, -3.1]}><Made build={pendant} shadow={false} /></group>)}</group>
      <pointLight position={[3.8, 2.3, -2.4]} color="#ffc37a" intensity={9} distance={8} /><pointLight position={[6.5, 2.2, 1.5]} color="#ffc37a" intensity={5} distance={6} />
      <Tap id="machine" sfx="hiss" at={[5.5, 0, -3.3]} y={2.35} mark={2.2} hop={false} onTap={() => { burst.current = 1 }}>
        <group position={[5.5, 1.11, -3.3]}><Made build={machine} /><Steam at={[0, 0.65, 0]} burst={burst} n={6} /></group>
      </Tap>
      <Person id="barista" mark pos={[4.05, 0, -4.05]} look={{ top: '#ffffff', apron: '#2f5d47', hair: '#3a2417', style: 'bun', legs: '#33302e' }} act={pour} />
      <group position={[4.05, 0, -4.05]}><group ref={jugRef}><Made build={jug} /></group></group>
      <Person pos={[5.5, 0, -4.15]} look={{ top: '#2b2622', apron: '#d9774f', hair: '#1c1410', beard: true, legs: '#33302e', skin: '#d99b70' }} act={make} />
      <Person pos={[3.3, 0, -2.15]} rot={Math.PI} look={{ top: '#f0b23c', style: 'curly', legs: '#3f5b86' }} act={order} />
      <Person id="friends" mark {...seat(-6.6, -3.3, 1.2, -1)} look={{ top: '#e98a9a', style: 'hijab', hair: '#f3e3d5', legs: '#7b5a78', skin: '#eab98f' }} act={acts.sit(0.46, 1)} />
      <Person {...seat(-6.6, -3.3, 1.2, 1)} look={{ top: '#4d79a5', style: 'long', hair: '#5a3520', legs: '#39404f' }} act={acts.sit(0.46, 0.8)} />
      <Person {...seat(-2.9, -1.6, 0.3, -1)} look={{ top: '#6aa05a', beard: true, hair: '#2a1b12', legs: '#4a4038', skin: '#d99b70' }} act={sip} />
      <Person {...seat(-6.7, 1.1, -0.5, -1)} look={{ top: '#f7ead4', style: 'cap', hair: '#c4573a', legs: '#47597a' }} act={sip} />
      <Person {...seat(-6.7, 1.1, -0.5, 1)} look={{ top: '#c4573a', style: 'pony', hair: '#2b1c14', legs: '#2b3040' }} act={acts.sit(0.46, 1)} />
      <Person {...seat(-2.2, 2.9, 1.35, -1)} look={{ top: '#8b6bb1', style: 'short', hair: '#8a8580', legs: '#4a4038' }} act={sip} />
      <Person pos={[8.35, 0, 0.5]} rot={-Math.PI / 2} look={{ top: '#f5a81c', style: 'long', hair: '#1c1410', legs: '#47597a' }} act={type} /><group position={[7.93, 0.79, 0.5]} rotation-y={-Math.PI / 2}><Made build={laptop} /></group>
      <Person id="reader" mark pos={[4.45, 0, 3.4]} rot={Math.PI * 0.86} look={{ top: '#dfe8ef', hair: '#b9b4ae', style: 'short', beard: true, legs: '#6b5a48' }} act={read} />
      <Person id="waiter" mark holder={waiter} look={{ top: '#ffffff', apron: '#2f5d47', style: 'short', legs: '#33302e', skin: '#c98a60' }} act={carry} />
      <WaiterTray holder={waiter} tray={trayRef} />
      <Steam at={[5.75, 0.55, 1.15]} n={4} /><Steam at={[-2.85, 0.88, -1.4]} n={4} /><Steam at={[-6.6, 0.88, 1.3]} n={4} />
    </>
  )
}
/** follows the waiter without being part of the clickable figure */
function WaiterTray({ holder, tray: ref }: { holder: React.RefObject<THREE.Group | null>; tray: React.RefObject<THREE.Group> }) {
  const g = useRef<THREE.Group>(null!)
  useTick(() => { if (holder.current) { g.current.position.copy(holder.current.position); g.current.rotation.copy(holder.current.rotation) } })
  return <group ref={g}><group ref={ref}><Made build={tray} /></group></group>
}
