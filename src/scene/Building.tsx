'use client'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { floors } from '@/lib/config'
import { useApp } from '@/lib/store'
import { FH, isOpen, world } from '@/lib/world'
import type { Kit } from './kit'
import { floorSign, GOLD, logoSign } from './materials'
import { FloorCtx, Made } from './Parts'
import { night } from './Sky'

const SLATE = '#4d545f', STONE = '#cfd0d0', CREAM = '#efe6d4', DARK = '#1c2128', GLASS = '#5d7896'
type Build = (k: Kit) => void

/** The walls that fold down into the floor when a storey opens, cut into strips. Modelled from photos of the real facade. */
function strips(f: number): Build[] {
  const out: Build[] = []
  const pane = (k: Kit, w: number, y: number, h: number, n: number) => {
    k.box([w, h, 0.06], [0, y, -0.28], GLASS, { mat: 'glass', r: 0 })
    for (let i = 0; i < n; i++) k.box([0.07, h, 0.14], [-w / 2 + (i * w) / n, y, -0.24], DARK, { r: 0 })
    k.box([w, 0.09, 0.14], [0, y + h - 0.09, -0.24], DARK, { r: 0 })
  }
  const strip = (w: number, ground: 'glass' | 'wall'): Build => (k) => {
    if (f) { k.box([w, 1.45, 0.3], [0, 0, -0.15], STONE, { mat: 'stone', r: 0 }); pane(k, w, 1.45, 2.3, 2) }
    else if (ground === 'glass') { k.box([w, 0.3, 0.3], [0, 0, -0.3], '#8b8c90', { mat: 'stone', r: 0 }); pane(k, w, 0.3, 3.4, 2) }
    else k.box([w, 3.7, 0.3], [0, 0, -0.4], CREAM, { mat: 'plaster', r: 0 })
  }
  for (let i = 0; i < 8; i++) out.push((k) => k.at([-7.6 + i * 2, 0, 6.5], 0, strip(2, i < 6 ? 'glass' : 'wall')))
  for (let i = 0; i < 5; i++) out.push((k) => k.at([-10, 0, 3.9 - i * 2.14], -Math.PI / 2, strip(2.14, i > 0 && i < 4 ? 'glass' : 'wall')))
  out.push((k) => {
    if (f) { k.box([1.4, 4, 1.55], [-9.3, -0.3, 5.725], SLATE, { mat: 'slate', r: 0 }); k.box([0.12, 4, 0.05], [-8.72, -0.3, 6.5], '#15181d', { r: 0 }) }
    else { k.box([1.25, 3.7, 1.2], [-9.1, 0, 5.6], SLATE, { mat: 'slate', r: 0 }) }
    k.box([0.3, 4, 0.75], [-9.85, -0.3, -6.12], f ? SLATE : CREAM, { mat: f ? 'slate' : 'plaster', r: 0 })
  })
  return out
}

function solid(f: number): Build {
  return (k) => {
    k.box([20, 0.3, 13], [0, -0.3, 0], '#cfcac2', { mat: 'stone', r: 0 })
    k.box([20, 3.7, 0.3], [0, 0, -6.35], CREAM, { mat: 'plaster', r: 0 })
    const x = 9.85
    if (f === 3) {
      k.box([0.3, 1.2, 11.7], [x, 0, -0.65], CREAM, { mat: 'plaster', r: 0 }); k.box([0.3, 0.45, 11.7], [x, 3.25, -0.65], CREAM, { mat: 'plaster', r: 0 })
      for (let i = 0; i < 6; i++) k.box([0.3, 2.1, 0.5], [x, 1.2, -6.25 + i * 2.24], CREAM, { mat: 'plaster', r: 0 })
      for (let i = 0; i < 5; i++) { k.box([0.05, 2.05, 1.74], [x, 1.2, -5.13 + i * 2.24], '#9fc3dd', { mat: 'glass', r: 0 }); k.box([0.1, 2.05, 0.06], [x, 1.2, -5.13 + i * 2.24], '#e8e8e8', { r: 0 }) }
    } else {
      k.box([0.3, 3.7, 11.7], [x, 0, -0.65], CREAM, { mat: 'plaster', r: 0 })
      for (let i = 0; i < 4; i++) k.box([0.06, 0.24, 0.45], [10.01, 2.9, 2.4 - i * 2.2], '#5c554b', { r: 0 })
    }
    k.box([0.05, 0.05, 11.7], [10.01, 3.64, -0.65], '#8f8675', { r: 0 })
    // Sign tower
    const h = f ? 4 : 2.9
    k.box([2.6, h, 1.4], [8.7, f ? -0.3 : 0.8, 5.8], SLATE, { mat: 'slate', r: 0 })
    if (!f) k.box([2.3, 0.8, 1.1], [8.75, 0, 5.75], CREAM, { mat: 'plaster', r: 0 })
    for (let i = 0; i < 6; i++) k.box([0.07, h, 0.1], [8.05 + i * 0.26, f ? -0.3 : 0.8, 6.54], '#23272e', { r: 0 })
    k.box([1.86, 2.32, 0.16], [8.7, 1.02, 6.66], '#1a202d', { r: 0.02 })
    k.bar([10.06, -0.3, 4.95], [10.06, 3.7, 4.95], 0.05, '#c7c2b8')
  }
}

function roof(k: Kit) {
  k.box([20, 0.3, 13], [0, -0.3, 0], '#bdb8b0', { mat: 'stone', r: 0 })
  k.box([20, 1.7, 0.35], [0, 0, 6.325], SLATE, { mat: 'slate', r: 0 }); k.box([0.35, 1.7, 12.65], [-9.825, 0, 0], SLATE, { mat: 'slate', r: 0 })
  k.box([0.4, 1.25, 11.6], [9.8, 0, -0.7], '#8e9298', { mat: 'metal', r: 0 }); k.box([20, 0.5, 0.3], [0, 0, -6.35], CREAM, { mat: 'plaster', r: 0 })
  k.box([2.6, 1.7, 1.4], [8.7, 0, 5.8], SLATE, { mat: 'slate', r: 0 })
  for (let i = 0; i < 6; i++) k.box([0.07, 2.15, 0.1], [8.05 + i * 0.26, -0.3, 6.54], '#23272e', { r: 0 })
  const s = new THREE.Shape([new THREE.Vector2(-7.5, 0), new THREE.Vector2(7.5, 0), new THREE.Vector2(0, 2.3)])
  k.add(new THREE.ExtrudeGeometry(s, { depth: 11.5, bevelEnabled: false }), [-0.6, 0.35, -6.3], '#c9c6bf', { mat: 'plaster' })
  for (let i = 0; i < 3; i++) k.box([1, 0.7, 0.8], [-7 + i * 1.6, 0, 4.4], '#e4e4e2', { r: 0.05 })
}

function Sign({ i }: { i: number }) {
  const m = useMemo(() => { const t = floorSign(floors[i]); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', roughness: 0.5 }) }, [i])
  const lit = useRef(0)
  useFrame((_, dt) => {
    const here = useApp.getState().section === i + 1 ? 1 : 0
    lit.current += (here - lit.current) * Math.min(1, dt * 4)
    m.emissiveIntensity = 0.5 + lit.current * 0.9 + night.v ** 2 * 1.5
  })
  return <mesh position={[8.7, 2.18, 6.75]} material={m}><planeGeometry args={[1.8, 2.25]} /></mesh>
}
function Logo() {
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: logoSign(), transparent: true, toneMapped: false, alphaTest: 0.05 }), [])
  useFrame(() => { m.color.setScalar(0.95 + night.v ** 2 * 0.8) })
  return <mesh position={[8.62, 0.72, 6.66]} material={m}><planeGeometry args={[2.72, 1.81]} /></mesh>
}

const solids = [0, 1, 2, 3].map(solid)
const cut = [0, 1, 2, 3].map(strips)
const whole = cut.map((s): Build => (k) => s.forEach((b) => b(k)))

export function Storey({ i, children }: { i: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null!), closed = useRef<THREE.Group>(null!), moving = useRef<THREE.Group>(null!), inner = useRef<THREE.Group>(null!)
  useFrame(() => {
    const lift = world.lift[i], o = world.open[i]
    g.current.visible = lift < 26; g.current.position.y = i * FH + lift
    closed.current.visible = o < 0.002; moving.current.visible = o >= 0.002 && o < 0.998; inner.current.visible = isOpen(i)
    if (moving.current.visible) moving.current.children.forEach((c, n) => {
      const d = n < 8 ? (7 - n) * 0.05 : n < 13 ? (n - 8) * 0.06 : 0.1
      const k = THREE.MathUtils.smootherstep(o, d, d + 0.6); c.scale.y = Math.max(0.0001, 1 - k); c.visible = k < 0.999
    })
  })
  return (
    <FloorCtx.Provider value={i}>
      <group ref={g}>
        <Made build={solids[i]} /><Sign i={i} />
        <group ref={closed}><Made build={whole[i]} /></group>
        <group ref={moving}>{cut[i].map((b, n) => <group key={n}><Made build={b} /></group>)}</group>
        <group ref={inner}>{children}</group>
      </group>
    </FloorCtx.Provider>
  )
}
export function Roof() {
  const g = useRef<THREE.Group>(null!)
  useFrame(() => { g.current.visible = world.lift[4] < 26; g.current.position.y = 16 + world.lift[4] })
  return <group ref={g}><Made build={roof} /><Logo /></group>
}
export { GOLD }
