'use client'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { world } from '@/lib/world'
import { Kit } from './kit'
import { GOLD, materials, rng } from './materials'
import { Made, Tap } from './Parts'
import { haze, night } from './Sky'

function ground(k: Kit) {
  k.box([200, 0.1, 9], [0, -0.45, 17], '#6d6f75', { mat: 'asphalt', r: 0 }); k.box([8, 0.1, 90], [-24, -0.44, -32], '#6d6f75', { mat: 'asphalt', r: 0 })
  for (let i = -12; i < 13; i++) k.box([2.2, 0.02, 0.16], [i * 5, -0.35, 17], '#e9e4d6', { r: 0 })
  k.box([90, 0.26, 4.1], [25, -0.42, 10.3], '#c3bfb8', { mat: 'paver', r: 0 }); k.box([90, 0.3, 0.3], [25, -0.42, 12.45], '#a9a59c', { r: 0.05 })
  k.box([3.6, 0.26, 21], [-18, -0.42, 2], '#c3bfb8', { mat: 'paver', r: 0 })
  k.box([32, 0.06, 26], [28, -0.42, -5], '#a59f96', { mat: 'asphalt', r: 0 })
  // Entrance steps on the side, as in the photo
  for (let i = 0; i < 4; i++) k.box([2.6 - i * 0.6, 0.12, 7.4], [-10 - (2.6 - i * 0.6) / 2, -0.42 + i * 0.12, -0.4], '#b9bbbf', { mat: 'stone', r: 0.015 })
}
function garden(k: Kit) {
  const r = rng(3)
  k.box([20.4, 0.3, 1.5], [0, -0.35, 7.35], '#5d9a45', { mat: 'grass', r: 0.05 })
  k.box([21, 0.42, 0.28], [0.2, -0.42, 8.2], '#d2cdc4', { mat: 'stone', r: 0.02 })
  for (let i = 0; i < 46; i++) { const x = -9.6 + i * 0.43 + r() * 0.2; k.ball(0.24 + r() * 0.17, [x, 0.12 + r() * 0.1, 7.2 + r() * 0.5], ['#3f7d35', '#4f9440', '#68a64c'][r() * 3 | 0], { seg: 9 }) }
  for (let i = 0; i < 12; i++) k.ball(0.07, [-9 + r() * 18, 0.42 + r() * 0.1, 7.5 + r() * 0.2], ['#ffd34d', '#ff8d6b', '#ffffff'][i % 3], { seg: 8 })
  for (let i = 0; i < 58; i++) { const x = -10 + i * 0.355; k.box([0.035, 0.72, 0.035], [x, 0, 8.2], '#23272e', { r: 0 }); k.add(new THREE.ConeGeometry(0.045, 0.13, 6), [x, 0.78, 8.2], GOLD, { mat: 'gloss' }) }
  for (const y of [0.12, 0.62]) k.box([20.4, 0.045, 0.05], [0.1, y, 8.2], '#23272e', { r: 0 })
  // Slim cypresses by the corner
  for (const x of [5.4, 6.7]) k.add(new THREE.ConeGeometry(0.36, 2.5, 10), [x, 1.2, 7.2], '#3a6b3c')
}
const palm = (k: Kit) => {
  const r = rng(11), H = 4.3
  for (let i = 0; i < 16; i++) k.cyl(0.21 - i * 0.004, 0.27 - i * 0.005, 0.3, [Math.sin(i * 0.12) * 0.12, i * 0.265, 0], i % 2 ? '#8b5f41' : '#7a5238', { seg: 9 })
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, e = 1.25 - (i / 26) * 2.05, L = 0.95 + r() * 0.25
    const d = new THREE.Vector3(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)), s = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), B = new THREE.Vector3(0.1, H, 0), S = B.clone().addScaledVector(d, L)
    const col = i > 21 ? '#b59a55' : ['#5b9a45', '#4a8a3d', '#75ad52'][i % 3]
    k.bar([B.x, B.y, B.z], [S.x, S.y, S.z], 0.018, '#7da356', { seg: 5 })
    for (let j = -6; j <= 6; j++) { const p = j * 0.2, v = d.clone().multiplyScalar(Math.cos(p)).addScaledVector(s, Math.sin(p)); v.y -= 0.2 + Math.abs(j) * 0.03; const T = S.clone().addScaledVector(v, 1.02 - Math.abs(j) * 0.045); k.spike([S.x, S.y, S.z], [T.x, T.y, T.z], 0.06, col, 0.25) }
  }
}
function far(k: Kit) {
  const r = rng(21)
  const spots: [number, number][] = [[42, -14], [52, 4], [60, -26], [46, -44], [22, -50], [-4, -56], [-42, -30], [-48, -6], [-62, -44], [78, -8]]
  spots.forEach(([x, z], i) => {
    const w = 8 + r() * 6, h = 5 + r() * 6, d = 7 + r() * 4, c = ['#ecd59c', '#e8c987', '#efe2c4'][i % 3]
    k.box([w, h, d], [x, -0.4, z], c, { mat: 'plaster', r: 0 })
    k.add(new THREE.ConeGeometry(Math.hypot(w, d) * 0.56, 1.8, 4), [x, h + 0.5, z], '#c96f45', { rot: [0, Math.PI / 4, 0] })
    for (let a = 0; a < 4; a++) for (let b = 0; b < Math.floor(h / 2.2); b++) for (const s of [1, -1]) { k.box([0.9, 1.1, 0.06], [x - w / 2 + 1.4 + a * (w - 2.8) / 3, 0.7 + b * 2.1, z + s * d / 2], '#56697d', { r: 0 }); k.box([0.06, 1.1, 0.9], [x + s * w / 2, 0.7 + b * 2.1, z - d / 2 + 1.4 + a * (d - 2.8) / 3], '#56697d', { r: 0 }) }
  })
  for (let i = 0; i < 34; i++) { const a = r() * 6.28, R = 27 + r() * 45, x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.abs(z - 17) < 7 || (z > 8 && x > -26) || Math.abs(x + 24) < 6) continue; const s = 0.8 + r() * 0.7; k.cyl(0.13, 0.18, 1.5 * s, [x, -0.4, z], '#7d5b43', { seg: 7 }); k.ball(1.25 * s, [x, 2 * s, z], ['#6d9f4e', '#5b8f48', '#88ad55'][i % 3], { seg: 10 }); k.ball(0.85 * s, [x + 0.6 * s, 2.7 * s, z + 0.2], '#7dab55', { seg: 9 }) }
}
function truck(k: Kit) {
  const w = '#f3f4f3'
  k.box([4.5, 0.62, 1.75], [0, 0.42, 0], w, { r: 0.14, mat: 'gloss', seg: 4 }); k.box([1.95, 0.72, 1.6], [0.15, 0.98, 0], w, { r: 0.2, mat: 'gloss', seg: 4 })
  k.box([1.99, 0.42, 1.44], [0.15, 1.1, 0], '#27323d', { r: 0.1, mat: 'gloss' }); k.box([1.7, 0.42, 1.64], [0.15, 1.1, 0], '#27323d', { r: 0.1, mat: 'gloss' }); k.box([0.09, 0.5, 1.66], [0.15, 1.06, 0], w, { r: 0 })
  k.box([1.45, 0.06, 1.5], [-1.45, 1.03, 0], '#39404a', { r: 0.01 })
  for (const s of [1, -1]) { k.box([2.3, 0.05, 0.02], [-0.2, 0.74, s * 0.885], GOLD, { r: 0, rot: [0, 0, 0.05] }); k.box([1.7, 0.04, 0.02], [0, 0.66, s * 0.885], '#46c23c', { r: 0, rot: [0, 0, 0.05] }); k.box([0.05, 0.16, 0.34], [2.25, 0.74, s * 0.6], '#fff6d6', { mat: 'glow', r: 0.02 }) }
  k.box([0.08, 0.2, 0.7], [2.24, 0.68, 0], '#2a3036', { r: 0.02 }); k.box([0.16, 0.16, 1.7], [2.24, 0.42, 0], '#adb3ba', { mat: 'metal', r: 0.05 })
  for (const x of [-1.4, 1.4]) for (const s of [1, -1]) { k.cyl(0.41, 0.41, 0.26, [x, 0.41, s * 0.8 - 0.13], '#22252a', { rot: [Math.PI / 2, 0, 0], seg: 22 }) ; k.cyl(0.22, 0.22, 0.29, [x, 0.41, s * 0.8 - 0.145], '#c4c9cf', { rot: [Math.PI / 2, 0, 0], mat: 'metal' }) }
}
function cloud(k: Kit) { [[0, 0, 0, 2.4], [2.3, -0.3, 0.3, 1.7], [-2.4, -0.4, 0, 1.8], [0.9, 0.9, -0.5, 1.7], [4, -0.8, 0, 1], [-4.1, -0.8, 0.2, 1.1]].forEach(([x, y, z, r]) => k.ball(r, [x, y, z], '#ffffff', { scale: [1.15, 0.8, 1], to: 1.7 })) }
function lamps(k: Kit) { for (const x of [-13, 12.8, 30]) { k.cyl(0.05, 0.09, 5.4, [x, -0.2, 12], '#2a2f37'); k.bar([x, 5.1, 12], [x, 5.35, 13.1], 0.04, '#2a2f37'); k.box([0.2, 0.09, 0.6], [x, 5.28, 13.2], '#fff0c4', { mat: 'glow', to: 1.6 }) } }

/** Open ground that melts into the colour of each floor's sky, so the open rooms seem to float in light */
function Land() {
  const m = useRef<THREE.MeshStandardMaterial>(null!), c = useMemo(() => new THREE.Color('#cdbb9b'), [])
  useFrame(() => { m.current.color.lerpColors(c, haze.c, haze.inside * 0.8) })
  return <mesh position-y={-0.44} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[320, 48]} /><meshStandardMaterial ref={m} roughness={1} /></mesh>
}
function Mountains() {
  const geos = useMemo(() => [[150, 15, 1], [185, 27, 5]].map(([R, H, s]) => {
    const n = 160, p: number[] = [], ix: number[] = []
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, h = H * (0.45 + 0.3 * Math.sin(a * 5 + s) + 0.16 * Math.sin(a * 13 + s * 2) + 0.07 * Math.sin(a * 41 + s) + 0.03 * Math.sin(a * 77)); p.push(Math.cos(a) * R, -3, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g
  }), [])
  const a = useRef<THREE.MeshBasicMaterial>(null!), b = useRef<THREE.MeshBasicMaterial>(null!), D = useMemo(() => [new THREE.Color('#8d8fa3'), new THREE.Color('#1a2143'), new THREE.Color('#a9b3c9'), new THREE.Color('#262e58')], [])
  useFrame(() => { a.current.color.lerpColors(D[0], D[1], night.v); b.current.color.lerpColors(D[2], D[3], night.v) })
  return <><mesh geometry={geos[1]}><meshBasicMaterial ref={b} side={THREE.DoubleSide} /></mesh><mesh geometry={geos[0]}><meshBasicMaterial ref={a} side={THREE.DoubleSide} /></mesh></>
}

export function Street() {
  const palmGeo = useMemo(() => { const k = new Kit(); palm(k); return k.build()[0].geo }, [])
  const palms = useRef<THREE.Group>(null!), clouds = useRef<THREE.Group>(null!), shake = useRef<THREE.Group>(null!), honk = useRef(0)
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime
    palms.current.children.forEach((p, i) => {
      p.rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.018; p.rotation.x = Math.cos(t * 0.65 + i) * 0.014
      // Palms in front of the glass step aside while the cafe is open
      const k = i < 4 ? 1 - THREE.MathUtils.smoothstep(world.open[0], 0.05, 0.6) : 1
      p.visible = k > 0.01; p.scale.setScalar(Math.max(0.01, k) * (0.95 + (i % 3) * 0.08))
    })
    clouds.current.children.forEach((c, i) => { c.position.x += dt * (0.25 + i * 0.04); if (c.position.x > 110) c.position.x = -110 })
    clouds.current.visible = night.v < 0.7
    honk.current = Math.max(0, honk.current - dt * 1.6); shake.current.position.y = -0.35 + Math.abs(Math.sin(honk.current * 14)) * 0.12 * honk.current
  })
  return (
    <>
      <Land /><Made build={ground} /><Made build={garden} /><Made build={far} shadow={false} /><Made build={lamps} /><Mountains />
      <group ref={palms}>{[[-13, 10], [-6.8, 10], [-0.4, 10], [5, 10], [12.6, 9.6], [19, 10], [26, 10], [-18, -6], [34, 10]].map(([x, z], i) => <group key={i} position={[x, -0.25, z]} rotation-y={i * 1.9}><mesh geometry={palmGeo} material={materials().matte} castShadow receiveShadow /></group>)}</group>
      <group ref={clouds}>{[[-60, 34, -80, 2.2], [20, 44, -110, 3], [70, 30, -70, 1.8], [-20, 28, -95, 1.7], [-90, 40, -60, 2.6], [50, 52, -120, 3]].map(([x, y, z, s], i) => <group key={i} position={[x, y, z]} scale={s}><Made build={cloud} shadow={false} /></group>)}</group>
      <Tap id="truck" sfx="horn" at={[-3.5, 0, 14.1]} y={2.6} hop={false} onTap={() => { honk.current = 1 }}><group position={[-3.5, 0, 14.1]}><group ref={shake}><Made build={truck} /></group></group></Tap>
    </>
  )
}
