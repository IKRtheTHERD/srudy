'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import type { FloorId } from '@/lib/config'
import type { Kit, Mat } from '../kit'
import { neon } from '../materials'

type V3 = [number, number, number]
export const TAU = Math.PI * 2
/** Floor finish plus the two inside walls that stay standing */
export function room(k: Kit, o: { floor: string; fm?: Mat; wall: string; side?: string; skirt?: string; band?: string }) {
  k.box([19.4, 0.04, 12.4], [0, 0, 0], o.floor, { mat: o.fm ?? 'matte', r: 0 })
  k.box([19.4, 3.66, 0.06], [0, 0.02, -6.17], o.wall, { mat: 'plaster', r: 0 })
  k.box([0.06, 3.66, 11.2], [9.67, 0.02, -0.6], o.side ?? o.wall, { mat: 'plaster', r: 0 })
  if (o.band) { k.box([19.4, 1.15, 0.05], [0, 0.02, -6.12], o.band, { r: 0 }); k.box([0.05, 1.15, 11.2], [9.62, 0.02, -0.6], o.band, { r: 0 }) }
  k.box([19.4, 0.16, 0.05], [0, 0.03, -6.09], o.skirt ?? '#ffffff', { r: 0.01 }); k.box([0.05, 0.16, 11.2], [9.59, 0.03, -0.6], o.skirt ?? '#ffffff', { r: 0.01 })
}
export function chair(k: Kit, c: string, leg = '#c08a55') {
  k.box([0.5, 0.08, 0.5], [0, 0.44, 0], c, { r: 0.035 }); k.box([0.48, 0.4, 0.07], [0, 0.62, -0.24], c, { r: 0.035, rot: [-0.12, 0, 0] })
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) k.bar([x * 1.15, 0, z * 1.15], [x, 0.46, z], 0.022, leg, { seg: 7 })
}
export function cup(k: Kit, p: V3, c = '#ffffff') { k.cyl(0.06, 0.045, 0.09, p, c, { mat: 'gloss', seg: 14 }); k.cyl(0.052, 0.052, 0.004, [p[0], p[1] + 0.087, p[2]], '#5b3420', { seg: 14 }); k.torus(0.03, 0.009, [p[0] + 0.07, p[1] + 0.045, p[2]], c, { seg: 12 }); k.cyl(0.09, 0.07, 0.012, [p[0], p[1] - 0.002, p[2]], c, { seg: 16, mat: 'gloss' }) }
export function plant(k: Kit, p: V3, s = 1, pot = '#e8e0d2') {
  k.at(p, p[0] * 3, (k) => {
    k.cyl(0.3, 0.22, 0.48, [0, 0, 0], pot, { mat: 'gloss' }); k.cyl(0.27, 0.27, 0.02, [0, 0.46, 0], '#4a3324')
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, e = 1.35 - i * 0.062, L = 0.75 + (i % 4) * 0.14, d: V3 = [Math.cos(a) * Math.cos(e) * L, 0.48 + Math.sin(e) * L, Math.sin(a) * Math.cos(e) * L]
      k.bar([0, 0.46, 0], d, 0.012, '#4c7f3a', { seg: 5 })
      k.ball(0.17, d, ['#3f8a3d', '#57a24a', '#2f7238'][i % 3], { scale: [1.25, 0.16, 0.8], rot: [0.4 * Math.sin(a), -a, -0.45], seg: 10 })
    }
  }, s)
}
export function Neon({ id, pos, size = 1.8, power = 1.9, rot = 0 }: { id: FloorId; pos: V3; size?: number; power?: number; rot?: number }) {
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: neon(id), transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(power, power, power) }), [id, power])
  return <mesh position={pos} rotation-y={rot} material={m}><planeGeometry args={[size, size]} /></mesh>
}
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const ease = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** Walk through timed waypoints: [time, ...values] */
export function track(rows: number[][], t: number) {
  const end = rows[rows.length - 1][0], T = ((t % end) + end) % end
  let i = 0; while (i < rows.length - 2 && T >= rows[i + 1][0]) i++
  const a = rows[i], b = rows[i + 1], k = (T - a[0]) / (b[0] - a[0])
  return a.slice(1).map((v, n) => lerp(v, b[n + 1], k))
}
