import * as THREE from 'three'

export type P3 = [number, number, number]
const V = THREE.Vector3, Q = THREE.Quaternion, M = THREE.Matrix4
type Limb = { ik: boolean; fwd: number; out: number; bend: number; p: THREE.Vector3; pole: THREE.Vector3; palm: THREE.Vector3 | null; roll: number; pitch: number | null; yaw: number }
const limb = (): Limb => ({ ik: false, fwd: 0, out: 0, bend: 0, p: new V(), pole: new V(), palm: null, roll: 0, pitch: null, yaw: 0 })
const a = new V(), b = new V(), c = new V(), e1 = new V(), e2 = new V(), e3 = new V(), q1 = new Q(), q2 = new Q(), q3 = new Q(), m1 = new M(), eu = new THREE.Euler()
const DOWN = new V(0, -1, 0), SIDE = ['l', 'r'] as const
const FING = ['index', 'middle', 'ring', 'pinky', 'thumb']

/**
 * Drives a real skinned skeleton from simple pose functions.
 * An act sets pelvis, torso, head and limb targets in metres in the figure's own space; solve() turns that into bone rotations with two-bone IK.
 */
export class Rig {
  root: THREE.Object3D; B: Record<string, THREE.Bone> = {}; head: THREE.Object3D
  /** standing height, and the ratio to a 1.75 m adult */
  H: number; k: number; hipY: number
  pelvis = { position: new V(), rotation: new THREE.Euler() }; torso = new THREE.Euler(); look = new THREE.Euler()
  arms = [limb(), limb()]; legs = [limb(), limb()]; grip = [0.25, 0.25]; face = { smile: 0.35, talk: 0, blink: 0 }
  private rest: Record<string, { q: THREE.Quaternion; w: THREE.Quaternion; p: THREE.Vector3; lp: THREE.Vector3 }> = {}
  private al: Record<string, THREE.Quaternion> = {}; private len: Record<string, number> = {}; private curl: Record<string, THREE.Vector3> = {}; private palmN: THREE.Vector3[] = []
  private w: Record<string, THREE.Quaternion> = {}; private p: Record<string, THREE.Vector3> = {}
  morphs: THREE.SkinnedMesh[] = []
  constructor(root: THREE.Object3D, H: number) {
    this.root = root; this.H = H; this.k = H / 1.75; root.updateMatrixWorld(true)
    root.traverse((o) => { if ((o as THREE.Bone).isBone) this.B[o.name] = o as THREE.Bone; const s = o as THREE.SkinnedMesh; if (s.isSkinnedMesh) { s.frustumCulled = false; if (s.morphTargetDictionary) this.morphs.push(s) } })
    const inv = root.matrixWorld.clone().invert()
    for (const [n, o] of Object.entries(this.B)) { const p = new V(), q = new Q(), s = new V(); m1.multiplyMatrices(inv, o.matrixWorld).decompose(p, q, s); this.rest[n] = { q: o.quaternion.clone(), w: q, p, lp: o.position.clone() }; this.w[n] = new Q(); this.p[n] = new V() }
    this.head = this.B.head; this.hipY = this.rest.pelvis.p.y
    for (const s of SIDE) {
      const R = this.rest, dir = (x: string, y: string) => R[y].p.clone().sub(R[x].p)
      // alignment from the modelled A-pose to "limb hanging straight down, bending plane facing forward"
      const fix = (n: string, d: THREE.Vector3) => { this.al[n] = new Q().setFromUnitVectors(d.normalize(), DOWN) }
      this.len['ua' + s] = dir('upperarm_' + s, 'lowerarm_' + s).length(); this.len['fa' + s] = dir('lowerarm_' + s, 'hand_' + s).length(); this.len['th' + s] = dir('thigh_' + s, 'calf_' + s).length(); this.len['sh' + s] = dir('calf_' + s, 'foot_' + s).length()
      fix('upperarm_' + s, dir('upperarm_' + s, 'lowerarm_' + s)); fix('lowerarm_' + s, dir('lowerarm_' + s, 'hand_' + s)); fix('thigh_' + s, dir('thigh_' + s, 'calf_' + s)); fix('calf_' + s, dir('calf_' + s, 'foot_' + s))
      const ax = dir('index_01_' + s, 'pinky_01_' + s).normalize(), fd = dir('middle_01_' + s, 'middle_02_' + s).normalize(), n = new V().crossVectors(ax, fd).normalize()
      // the palm looks at the body / forwards in the A-pose; choose the sign that way
      if (n.x * (s === 'l' ? 1 : -1) > 0) n.negate()
      const bendAx = new V().crossVectors(fd, n).normalize()
      this.palmN.push(n)
      for (const f of FING) for (const j of ['01', '02', '03']) { const nm = `${f}_${j}_${s}`; if (!R[nm]) continue; this.curl[nm] = (f === 'thumb' ? bendAx.clone().multiplyScalar(0.55).addScaledVector(fd, s === 'l' ? 0.3 : -0.3).normalize() : bendAx.clone()).applyQuaternion(R[nm].w.clone().invert()) }
    }
    this.reset()
  }
  reset() {
    this.pelvis.position.set(0, this.hipY, 0); this.pelvis.rotation.set(0, 0, 0); this.torso.set(0, 0, 0); this.look.set(0, 0, 0)
    for (const i of [0, 1]) { this.arm(i, 0.04, 0.12, 0.22); this.leg(i, 0, 0.02, 0); this.arms[i].palm = null; this.grip[i] = 0.3; this.legs[i].pitch = null; this.legs[i].yaw = 0 }
    this.face.talk = 0; this.face.smile = 0.3; this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0)
  }
  /** side 0 = left (+x), 1 = right */
  arm(i: number, fwd: number, out: number, bend: number) { const l = this.arms[i]; l.ik = false; l.fwd = fwd; l.out = out; l.bend = bend }
  leg(i: number, fwd: number, out: number, bend: number) { const l = this.legs[i]; l.ik = false; l.fwd = fwd; l.out = out; l.bend = bend }
  hand(i: number, p: P3 | THREE.Vector3, palm?: P3, bend: P3 = [i ? -0.55 : 0.55, -1, -0.55]) { const l = this.arms[i]; l.ik = true; Array.isArray(p) ? l.p.set(...p) : l.p.copy(p); l.pole.set(...bend); l.palm = palm ? (l.palm ?? new V()).set(...palm).normalize() : null }
  /** p is the ankle */
  foot(i: number, p: P3 | THREE.Vector3, pitch: number | null = 0, bend: P3 = [i ? -0.12 : 0.12, 0.1, 1], yaw = i ? -0.12 : 0.12) { const l = this.legs[i]; l.ik = true; Array.isArray(p) ? l.p.set(...p) : l.p.copy(p); l.pole.set(...bend); l.pitch = pitch; l.yaw = yaw }
  get ankle() { return this.rest.foot_l.p.y }
  private put(n: string, parent: string, w: THREE.Quaternion) { this.w[n].copy(w); this.B[n].quaternion.copy(q3.copy(this.w[parent]).invert()).multiply(w) }
  private carry(n: string, parent: string) { const r = this.rest[n]; this.w[n].copy(this.w[parent]).multiply(r.q); this.p[n].copy(r.lp).applyQuaternion(this.w[parent]).add(this.p[parent]) }
  private limbSolve(up: string, lo: string, end: string, l: Limb, A: number, Bn: number, base: THREE.Quaternion, s: number, leg: boolean) {
    const origin = this.p[up]; let uq: THREE.Quaternion, lq: THREE.Quaternion
    if (!l.ik) {
      uq = new Q().copy(base).multiply(q1.setFromEuler(eu.set(-l.fwd, 0, s * l.out))); lq = uq.clone().multiply(q1.setFromEuler(eu.set(leg ? l.bend : -l.bend, 0, 0)))
    } else {
      a.copy(l.p).sub(origin); const d = THREE.MathUtils.clamp(a.length(), Math.abs(A - Bn) + 0.02, A + Bn - 0.003); a.normalize()
      const cs = (A * A + d * d - Bn * Bn) / (2 * A * d), sn = Math.sqrt(Math.max(0, 1 - cs * cs)); b.copy(l.pole).addScaledVector(a, -l.pole.dot(a)).normalize()
      e1.copy(a).multiplyScalar(cs).addScaledVector(b, sn); c.copy(a).multiplyScalar(d).addScaledVector(e1, -A).normalize(); e3.crossVectors(b, a).normalize()
      // x = hinge axis. For a leg the knee pole is in front, for an arm the elbow pole is behind
      const fr = (y: THREE.Vector3) => { const yy = y.clone().negate(), x = e3.clone().multiplyScalar(leg ? 1 : -1), z = new V().crossVectors(x, yy).normalize(); return new Q().setFromRotationMatrix(m1.makeBasis(x, yy, z)) }
      uq = fr(e1); lq = fr(c)
    }
    this.put(up, this.par(up), q2.copy(uq).multiply(this.al[up]).multiply(this.rest[up].w)); this.p[lo].copy(this.rest[lo].lp).applyQuaternion(this.w[up]).add(origin)
    this.put(lo, up, q2.copy(lq).multiply(this.al[lo]).multiply(this.rest[lo].w)); this.p[end].copy(this.rest[end].lp).applyQuaternion(this.w[lo]).add(this.p[lo]); return lq
  }
  private par(n: string) { return n.startsWith('upperarm') ? 'clavicle_' + n.slice(-1) : 'pelvis' }
  solve() {
    const R = this.rest, pq = new Q().setFromEuler(this.pelvis.rotation)
    this.p.pelvis.copy(this.pelvis.position); const pr = this.B.pelvis.parent!; this.w.pelvis.copy(pq).multiply(R.pelvis.w)
    // the pelvis bone hangs under a static root bone
    const rw = this.rest.Root ? this.rest.Root.w : new Q(), rp = this.rest.Root ? this.rest.Root.p : new V(); this.B.pelvis.quaternion.copy(q1.copy(rw).invert()).multiply(this.w.pelvis); this.B.pelvis.position.copy(this.p.pelvis).sub(rp).applyQuaternion(q1); void pr
    const tq = new Q().setFromEuler(eu.set(this.torso.x / 3, this.torso.y / 3, this.torso.z / 3)); let acc = pq.clone(), prev = 'pelvis'
    for (const n of ['spine_01', 'spine_02', 'spine_03']) { this.carry(n, prev); acc.multiply(tq); this.put(n, prev, q2.copy(acc).multiply(R[n].w)); prev = n }
    const chest = acc.clone(); this.carry('neck_01', 'spine_03'); const hq = new Q().setFromEuler(eu.set(this.look.x / 2, this.look.y / 2, this.look.z / 2)); acc.multiply(hq); this.put('neck_01', 'spine_03', q2.copy(acc).multiply(R.neck_01.w)); this.carry('head', 'neck_01'); acc.multiply(hq); this.put('head', 'neck_01', q2.copy(acc).multiply(R.head.w))
    for (const i of [0, 1]) {
      const s = SIDE[i], sg = i ? -1 : 1, l = this.arms[i], g = this.legs[i]
      this.carry('clavicle_' + s, 'spine_03'); const raise = l.ik ? THREE.MathUtils.clamp((l.p.y - this.p['clavicle_' + s].y) * 0.55, -0.05, 0.38) : THREE.MathUtils.clamp((Math.max(l.out, l.fwd) - 1.3) * 0.28, 0, 0.38)
      this.put('clavicle_' + s, 'spine_03', q2.copy(chest).multiply(q1.setFromEuler(eu.set(0, 0, sg * raise))).multiply(R['clavicle_' + s].w)); this.carry('upperarm_' + s, 'clavicle_' + s)
      const fq = this.limbSolve('upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, l, this.len['ua' + s], this.len['fa' + s], chest, sg, false)
      // hand: follows the forearm, rolled so the palm faces the requested way; half of the roll is taken by the forearm
      const H = 'hand_' + s, L = 'lowerarm_' + s; q2.copy(fq).multiply(this.al[L]).multiply(R[H].w)
      if (l.palm) {
        a.set(0, -1, 0).applyQuaternion(fq); b.copy(this.palmN[i]).applyQuaternion(this.al[L]).applyQuaternion(fq); b.addScaledVector(a, -b.dot(a)).normalize(); c.copy(l.palm).addScaledVector(a, -l.palm.dot(a))
        if (c.lengthSq() > 1e-4) { c.normalize(); let an = b.angleTo(c); if (e1.crossVectors(b, c).dot(a) < 0) an = -an; const half = new Q().setFromAxisAngle(a, an * 0.5); this.put(L, 'upperarm_' + s, new Q().copy(half).multiply(this.w[L])); q2.premultiply(q1.setFromAxisAngle(a, an)) }
      }
      this.put(H, L, q2.clone()); const cu = this.grip[i]
      for (const n in this.curl) if (n.endsWith('_' + s)) this.B[n].quaternion.copy(R[n].q).multiply(q1.setFromAxisAngle(this.curl[n], cu * (n.startsWith('thumb') ? 0.65 : n.includes('_01') ? 1.15 : 1.45)))
      this.carry('thigh_' + s, 'pelvis'); const sq = this.limbSolve('thigh_' + s, 'calf_' + s, 'foot_' + s, g, this.len['th' + s], this.len['sh' + s], pq, sg, true)
      const F = 'foot_' + s; if (g.pitch === null) this.put(F, 'calf_' + s, q2.copy(sq).multiply(this.al['calf_' + s]).multiply(R[F].w)); else this.put(F, 'calf_' + s, q2.setFromEuler(eu.set(g.pitch, this.pelvis.rotation.y * 0.6 + g.yaw, 0, 'YXZ')).multiply(R[F].w))
    }
    for (const m of this.morphs) { const d = m.morphTargetDictionary!, v = m.morphTargetInfluences!; for (const k of ['smile', 'talk', 'blink'] as const) if (d[k] !== undefined) v[d[k]] = this.face[k] }
  }
  /** World position of the grip point of a hand, after solve() */
  palmAt(i: number, out: THREE.Vector3) { const s = SIDE[i]; return out.copy(this.rest['middle_01_' + s].lp).multiplyScalar(0.8).applyQuaternion(this.w['hand_' + s]).add(this.p['hand_' + s]).addScaledVector(a.copy(this.palmN[i]).applyQuaternion(q1.copy(this.w['hand_' + s]).multiply(q2.copy(this.rest['hand_' + s].w).invert())), 0.028 * this.k) }
}
