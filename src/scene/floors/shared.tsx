'use client'
import { useContext, useMemo, useRef, type ReactNode, type Ref } from 'react'
import * as THREE from 'three'
import { mat } from '../gi'
import { FloorCtx, useTick } from '../Parts'
import type { Rig } from '../rig'

export const Z = new THREE.Vector3(0, 0, 1)
/** Mesh with one of the shared materials, lit by the floor it stands on */
export function Bit({ m, geo, children, ...p }: { m: string; geo?: THREE.BufferGeometry; children?: ReactNode; position?: [number, number, number]; rotation?: [number, number, number]; scale?: number | [number, number, number]; r?: Ref<THREE.Mesh> }) {
  const i = useContext(FloorCtx), { r, ...rest } = p
  return <mesh ref={r} geometry={geo} material={mat(m, i < 0 ? 4 : i)} castShadow receiveShadow {...rest}>{children}</mesh>
}
/** Soft round-edged tube along points */
export const tube = (pts: [number, number, number][], r: number, closed = false, seg = 24, rad = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, rad, closed)
/** Walks a group along way points and turns it smoothly; the step length always matches the ground covered */
export function useRoute(pts: [number, number][], speed: number, loop = true, pause = 0, from = 0) {
  const g = useRef<THREE.Group>(null), P = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), loop, 'centripetal'); c.arcLengthDivisions = 400; return { c, L: c.getLength() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const s = useRef({ d: from, v: 1 }), a = useMemo(() => new THREE.Vector3(), []), b = useMemo(() => new THREE.Vector3(), [])
  useTick((_, dt) => {
    s.current.d = (s.current.d + dt * speed) % (P.L + pause * speed); const u = Math.min(0.9999, s.current.d / P.L); if (!g.current) return
    P.c.getPointAt(u, a); P.c.getTangentAt(u, b); g.current.position.x = a.x; g.current.position.z = a.z; const r = Math.atan2(b.x, b.z), cur = g.current.rotation; cur.y += Math.atan2(Math.sin(r - cur.y), Math.cos(r - cur.y)) * (1 - Math.exp(-dt * 7))
  })
  return g
}
/** Puts an object in a hand: position from the palm, orientation from the caller */
export const inHand = (r: Rig, i: number, o: THREE.Object3D | null) => { if (o) { r.palmAt(i, o.position) } }
const blob = (() => { let t: THREE.Texture | null = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(0.45, 'rgba(0,0,0,.30)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return (t = new THREE.CanvasTexture(c)) } })()
const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
/** Soft shadow under people from the many ceiling lamps, which cast no real-time shadows of their own */
export function Contact({ size = [0.9, 0.7], y = 0.012, at = [0, 0], r }: { size?: [number, number]; y?: number; at?: [number, number]; r?: Ref<THREE.Mesh> }) {
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, toneMapped: false, color: 0 }), [])
  return <mesh ref={r} geometry={plane} material={m} position={[at[0], y, at[1]]} scale={[size[0], 1, size[1]]} renderOrder={1} />
}
