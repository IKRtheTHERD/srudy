'use client'
import { useMemo, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import type { Sfx } from '@/lib/audio'
import { Kit } from './kit'
import { materials } from './materials'
import { Tap, useTick } from './Parts'

export type Hair = 'short' | 'bun' | 'pony' | 'curly' | 'hijab' | 'cap' | 'long' | 'none'
export type Look = { skin?: string; hair?: string; style?: Hair; top?: string; legs?: string; shoes?: string; apron?: string; beard?: boolean; stripe?: string; shorts?: boolean; kid?: boolean }
type P3 = [number, number, number]

const HIP = 0.8, L1 = 0.38, L2 = 0.36, A1 = 0.27, A2 = 0.26, SH_Y = 0.42, SH_X = 0.225, HX = 0.1
const t3 = new THREE.Vector3(), pole = new THREE.Vector3(), u = new THREE.Vector3(), l = new THREE.Vector3(), h = new THREE.Vector3(), z = new THREE.Vector3(), y = new THREE.Vector3()
const m = new THREE.Matrix4(), inv = new THREE.Matrix4(), q = new THREE.Quaternion()

/** A jointed figure. Poses are plain functions of time; hands and feet can be pinned with two-bone IK. */
export class Rig {
  root = new THREE.Group(); pelvis = new THREE.Group(); torso = new THREE.Group(); head = new THREE.Group()
  ua = [new THREE.Group(), new THREE.Group()]; fa = [new THREE.Group(), new THREE.Group()]
  th = [new THREE.Group(), new THREE.Group()]; sh = [new THREE.Group(), new THREE.Group()]
  constructor() {
    this.root.add(this.pelvis); this.pelvis.add(this.torso); this.torso.add(this.head)
    ;[1, -1].forEach((s, i) => {
      this.torso.add(this.ua[i]); this.ua[i].position.set(s * SH_X, SH_Y, 0); this.ua[i].add(this.fa[i]); this.fa[i].position.y = -A1
      this.pelvis.add(this.th[i]); this.th[i].position.set(s * HX, 0, 0); this.th[i].add(this.sh[i]); this.sh[i].position.y = -L1
    })
    this.head.position.y = 0.55
    this.rest()
  }
  rest() {
    this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0)
    this.pelvis.position.set(0, HIP, 0); this.pelvis.rotation.set(0, 0, 0)
    this.torso.rotation.set(0, 0, 0); this.head.rotation.set(0, 0, 0)
    for (const i of [0, 1]) { this.arm(i, 0.05, 0.13, 0.25); this.leg(i, 0, 0.02, 0) }
  }
  /** side 0 = left (+x), 1 = right. fwd/out in radians. */
  arm(i: number, fwd: number, out: number, elbow: number) { this.ua[i].rotation.set(-fwd, 0, (i ? -1 : 1) * out); this.fa[i].rotation.set(-elbow, 0, 0) }
  leg(i: number, fwd: number, out: number, knee: number) { this.th[i].rotation.set(-fwd, 0, (i ? -1 : 1) * out); this.sh[i].rotation.set(knee, 0, 0) }
  private ik(up: THREE.Group, lo: THREE.Group, target: THREE.Vector3, a: number, b: number) {
    const d = THREE.MathUtils.clamp(target.length(), 0.05, a + b - 0.002)
    target.setLength(d)
    const cos = (a * a + d * d - b * b) / (2 * a * d), sin = Math.sqrt(Math.max(0, 1 - cos * cos))
    z.copy(target).normalize(); pole.addScaledVector(z, -pole.dot(z)).normalize()
    u.copy(z).multiplyScalar(cos).addScaledVector(pole, sin)
    l.copy(target).addScaledVector(u, -a).normalize()
    h.crossVectors(pole, z).normalize()
    y.copy(u).negate(); m.makeBasis(h, y, z.crossVectors(h, y)); up.quaternion.setFromRotationMatrix(m)
    y.copy(l).negate(); m.makeBasis(h, y, z.crossVectors(h, y)); q.setFromRotationMatrix(m)
    lo.quaternion.copy(up.quaternion).invert().multiply(q)
  }
  /** Pin a hand to a point given in the figure's own space */
  hand(i: number, p: P3, bend: P3 = [i ? -0.6 : 0.6, -1, -0.4]) {
    this.pelvis.updateMatrix(); this.torso.updateMatrix()
    inv.multiplyMatrices(this.pelvis.matrix, this.torso.matrix).invert()
    t3.set(...p).applyMatrix4(inv).sub(this.ua[i].position); pole.set(...bend).transformDirection(inv)
    this.ik(this.ua[i], this.fa[i], t3, A1, A2)
  }
  foot(i: number, p: P3, bend: P3 = [i ? -0.15 : 0.15, 0.2, 1]) {
    this.pelvis.updateMatrix(); inv.copy(this.pelvis.matrix).invert()
    t3.set(...p).applyMatrix4(inv).sub(this.th[i].position); pole.set(...bend).transformDirection(inv)
    this.ik(this.th[i], this.sh[i], t3, L1, L2)
  }
}

function dress(rig: Rig, o: Look) {
  const { skin = '#e2ab82', hair = '#2b1c14', style = 'short', top = '#46c23c', legs = '#2b3040', shoes = '#ffffff', kid } = o
  const mats = materials()
  const put = (g: THREE.Group, fn: (k: Kit) => void) => { const k = new Kit(); fn(k); for (const p of k.build()) { const me = new THREE.Mesh(p.geo, mats[p.mat]); me.castShadow = me.receiveShadow = true; g.add(me) } }
  put(rig.torso, (k) => {
    const pts = [[0, -0.1], [0.13, -0.09], [0.168, -0.02], [0.162, 0.1], [0.172, 0.26], [0.192, 0.38], [0.165, 0.46], [0.09, 0.51], [0, 0.52]].map(([a, b]) => new THREE.Vector2(a, b))
    k.add(new THREE.LatheGeometry(pts, 24), [0, 0, 0], top, { scale: [1.12, 1, 0.8] })
    k.cyl(0.07, 0.08, 0.12, [0, 0.47, 0], style === 'hijab' ? hair : skin)
    if (o.stripe) k.add(new THREE.CylinderGeometry(0.192, 0.178, 0.07, 24, 1, true), [0, 0.27, 0], o.stripe, { scale: [1.12, 1, 0.82] })
    if (o.apron) { k.add(new THREE.CylinderGeometry(0.2, 0.215, 0.46, 20, 1, true, -1.05, 2.1), [0, 0.1, 0.004], o.apron, { scale: [1.08, 1, 0.84] }); k.ball(0.022, [0.07, 0.22, 0.165], GOLD_) }
  })
  put(rig.pelvis, (k) => k.add(new THREE.SphereGeometry(0.17, 18, 12), [0, -0.02, 0], legs, { scale: [1.12, 0.72, 0.85] }))
  for (const i of [0, 1]) {
    put(rig.ua[i], (k) => { k.cap(0.066, A1 - 0.02, [0, -A1 / 2, 0], skin); k.cap(0.079, 0.1, [0, -0.07, 0], top) })
    put(rig.fa[i], (k) => { k.cap(0.056, A2 - 0.08, [0, -A2 / 2 + 0.02, 0], style === 'hijab' ? top : skin); k.ball(0.07, [0, -A2, 0], skin) })
    put(rig.th[i], (k) => k.cap(0.092, L1 - 0.06, [0, -L1 / 2, 0], legs))
    put(rig.sh[i], (k) => { k.cap(0.074, L2 - 0.1, [0, -L2 / 2 + 0.02, 0], o.shorts ? skin : legs); k.ball(0.09, [0, -L2 + 0.01, 0.045], shoes, { scale: [0.85, 0.72, 1.5] }); k.box([0.14, 0.03, 0.26], [0, -L2 - 0.06, 0.045], '#dfe3ea', { r: 0.014 }) })
  }
  put(rig.head, (k) => {
    const s = kid ? 1.28 : 1
    k.at([0, 0, 0], 0, (k) => {
      k.ball(0.235, [0, 0.21, 0], skin, { scale: [0.98, 1.03, 0.96], seg: 28 })
      for (const s of [1, -1]) {
        k.ball(0.028, [s * 0.082, 0.225, 0.212], '#1d1512', { scale: [0.9, 1.35, 0.5], mat: 'gloss' }); k.ball(0.009, [s * 0.082 + 0.009, 0.24, 0.226], '#fff')
        k.ball(0.036, [s * 0.135, 0.155, 0.178], '#ef8f7e', { scale: [1, 0.7, 0.35] })
        k.box([0.07, 0.014, 0.012], [s * 0.084, 0.285, 0.206], style === 'hijab' || style === 'none' ? '#3a261b' : hair, { rot: [0, s * 0.35, -s * 0.12] })
        if (style !== 'hijab') k.ball(0.045, [s * 0.232, 0.2, 0], skin, { scale: [0.55, 1, 0.8] })
      }
      k.ball(0.026, [0, 0.185, 0.232], skin)
      k.torus(0.05, 0.0105, [0, 0.148, 0.213], '#8c3b32', { arc: Math.PI * 0.8, rot: [0.25, 0, Math.PI * 1.1], seg: 14 })
      const dome = (a: number, r = 0.252) => k.add(new THREE.SphereGeometry(r, 26, 14, 0, Math.PI * 2, 0, a), [0, 0.215, -0.012], hair, { rot: [-0.36, 0, 0] })
      if (o.beard) k.add(new THREE.SphereGeometry(0.243, 24, 12, 0.35, Math.PI - 0.7, 1.85, 0.9), [0, 0.21, 0.004], hair)
      if (style === 'short') { dome(1.5); k.ball(0.12, [0.05, 0.42, 0.09], hair, { scale: [1.2, 0.5, 0.9] }) }
      if (style === 'bun') { dome(1.6); k.ball(0.105, [0, 0.49, -0.07], hair) }
      if (style === 'pony') { dome(1.6); k.ball(0.06, [0, 0.36, -0.24], '#f5a81c'); k.cap(0.07, 0.2, [0, 0.21, -0.31], hair, { rot: [0.35, 0, 0] }) }
      if (style === 'long') { dome(1.6); k.box([0.44, 0.42, 0.15], [0, -0.06, -0.15], hair, { r: 0.07 }) }
      if (style === 'curly') { dome(1.45); for (let i = 0; i < 17; i++) { const a = i * 2.4, r = Math.sqrt(i / 17) * 0.24; k.ball(0.078, [Math.cos(a) * r, 0.44 - r * r * 3, Math.sin(a) * r - 0.05], hair, { seg: 10 }) } }
      if (style === 'cap') { dome(1.45, 0.258); k.cyl(0.17, 0.18, 0.02, [0, 0.31, 0.19], hair, { scale: [1, 1, 0.9], rot: [0.12, 0, 0] }) }
      if (style === 'hijab') { k.add(new THREE.SphereGeometry(0.27, 28, 20, 0, Math.PI * 2, 0, 2.28), [0, 0.215, -0.03], hair, { rot: [-1.5, 0, 0] }); k.torus(0.2, 0.036, [0, 0.2, 0.14], hair, { rot: [-0.06, 0, 0], scale: [1, 1.08, 1] }); k.add(new THREE.ConeGeometry(0.25, 0.3, 22, 1, true), [0, -0.02, -0.01], hair, { scale: [1, 1, 0.85] }) }
    }, s)
  })
}
const GOLD_ = '#f5a81c'

export type Act = (r: Rig, t: number, dt: number) => void
export function Person({ look, act, pos = [0, 0, 0], rot = 0, id, sfx, mark, size = 1, onTap, holder }: { look: Look; act: Act; pos?: P3; rot?: number; id?: string; sfx?: Sfx; mark?: boolean; size?: number; onTap?: () => void; holder?: RefObject<THREE.Group | null> }) {
  const rig = useMemo(() => { const r = new Rig(); dress(r, look); return r }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const own = useRef<THREE.Group>(null)
  const seed = useMemo(() => (Math.abs(Math.sin(pos[0] * 12.9 + pos[2] * 78.2)) * 10), []) // eslint-disable-line react-hooks/exhaustive-deps
  useTick((t, dt) => { rig.rest(); act(rig, t + (look.kid ? 0 : seed), dt) })
  const s = size * (look.kid ? 0.66 : 1)
  const fig = <group scale={s}><primitive object={rig.root} /></group>
  return (
    <group ref={holder ?? own} position={pos} rotation-y={rot}>
      {id ? <Tap id={id} sfx={sfx} y={0.8 * s} mark={mark ? 0.72 * s : undefined} follow={rig.head} onTap={onTap}>{fig}</Tap> : fig}
    </group>
  )
}

const { sin, cos, PI, max } = Math
/** Everyday poses shared by several floors */
export const acts = {
  stand: ((r, t) => { r.torso.rotation.y = sin(t * 0.7) * 0.1; r.head.rotation.y = sin(t * 0.5) * 0.35; r.pelvis.position.y += sin(t * 2) * 0.006; r.foot(0, [0.12, 0.06, 0]); r.foot(1, [-0.12, 0.06, 0.05]) }) as Act,
  wave: ((r, t) => { acts.stand(r, t, 0); r.arm(1, 0.2, 2.5 + sin(t * 7) * 0.22, 0.3) }) as Act,
  clap: ((r, t) => { acts.stand(r, t, 0); const w = 0.05 + max(0, sin(t * 9)) * 0.13; r.hand(0, [w, 1.24, 0.34]); r.hand(1, [-w, 1.24, 0.34]) }) as Act,
  walk: (speed = 1): Act => (r, t) => {
    const p = t * 6.2 * speed
    for (const i of [0, 1]) { const s = sin(p + i * PI); r.leg(i, s * 0.5, 0.02, max(0, cos(p + i * PI)) * 0.8 + 0.08); r.arm(i, -s * 0.45, 0.12, 0.35) }
    r.pelvis.position.y += Math.abs(cos(p)) * 0.03 - 0.03; r.torso.rotation.y = sin(p) * 0.1
  },
  run: (speed = 1): Act => (r, t) => {
    const p = t * 9.5 * speed
    for (const i of [0, 1]) { const s = sin(p + i * PI); r.leg(i, s * 0.85 + 0.15, 0.02, max(0, cos(p + i * PI + 0.4)) * 1.7 + 0.15); r.arm(i, -s * 0.85, 0.16, 1.5) }
    r.pelvis.position.y += Math.abs(sin(p + 0.6)) * 0.09 - 0.03; r.torso.rotation.x = 0.14; r.torso.rotation.y = sin(p) * 0.16; r.head.rotation.x = -0.1
  },
  sit: (seat = 0.46, talk = 1): Act => (r, t) => {
    r.pelvis.position.set(0, seat + 0.13, 0); r.foot(0, [0.13, 0.06, 0.42]); r.foot(1, [-0.13, 0.06, 0.38])
    r.torso.rotation.x = 0.05 + sin(t * 0.9) * 0.03; r.head.rotation.set(sin(t * 1.7) * 0.06 * talk, sin(t * 0.6) * 0.3, sin(t * 1.1) * 0.05)
    r.hand(0, [0.16, 0.82 + max(0, sin(t * 1.3)) * 0.26 * talk, 0.34 + sin(t * 2.6) * 0.04 * talk]); r.hand(1, [-0.16, 0.8, 0.36])
  },
}
