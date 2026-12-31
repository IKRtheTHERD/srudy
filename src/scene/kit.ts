import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type Mat = 'matte' | 'gloss' | 'metal' | 'glow' | 'slate' | 'stone' | 'plaster' | 'wood' | 'paver' | 'asphalt' | 'grass' | 'glass'
type V3 = [number, number, number]
type Opt = { mat?: Mat; rot?: V3; r?: number; scale?: V3; seg?: number; arc?: number; to?: number }

const c = new THREE.Color()
const UV: Partial<Record<Mat, number>> = { slate: 0.28, stone: 0.28, plaster: 0.2, wood: 0.42, paver: 0.5, asphalt: 0.2, grass: 0.4, glass: 0.0625 }

/**
 * Collects simple shapes and merges them into one mesh per material, with colour baked
 * into the vertices. A whole furnished room costs a handful of draw calls.
 */
export class Kit {
  private parts = new Map<Mat, THREE.BufferGeometry[]>()
  private m = new THREE.Matrix4()

  /** Everything added inside `fn` is placed relative to pos / rotation around Y */
  at(pos: V3, rotY: number, fn: (k: Kit) => void, scale = 1) {
    const prev = this.m.clone()
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)), new THREE.Vector3(scale, scale, scale)))
    fn(this)
    this.m.copy(prev)
    return this
  }
  add(geo: THREE.BufferGeometry, pos: V3, color: string, o: Opt = {}) {
    const mat = o.mat ?? 'matte'
    let g = geo.index ? geo.toNonIndexed() : geo
    const mm = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))), new THREE.Vector3(...(o.scale ?? [1, 1, 1])))
    g.applyMatrix4(mm.premultiply(this.m))
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
    const n = g.attributes.position.count, p = g.attributes.position, nn = g.attributes.normal
    const uv = new Float32Array(n * 2), s = UV[mat] ?? 0.2
    for (let i = 0; i < n; i++) {
      const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i))
      const [u, v] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]
      uv[i * 2] = u * s; uv[i * 2 + 1] = v * (mat === 'glass' ? 0.25 : s)
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    const col = new Float32Array(n * 3)
    c.set(color); const k = o.to ?? 1
    for (let i = 0; i < n; i++) { col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    if (!this.parts.has(mat)) this.parts.set(mat, [])
    this.parts.get(mat)!.push(g)
    return this
  }
  /** Box. `pos` is the centre of its base, so things stand on y. */
  box(size: V3, pos: V3, color: string, o: Opt = {}) {
    const r = Math.min(o.r ?? 0.03, Math.min(...size) / 2.01)
    const g = r > 0.004 ? new RoundedBoxGeometry(...size, o.seg ?? 2, r) : new THREE.BoxGeometry(...size)
    return this.add(g, [pos[0], pos[1] + size[1] / 2, pos[2]], color, o)
  }
  /** Cylinder standing on y. */
  cyl(rTop: number, rBot: number, h: number, pos: V3, color: string, o: Opt = {}) {
    return this.add(new THREE.CylinderGeometry(rTop, rBot, h, o.seg ?? 20), [pos[0], pos[1] + h / 2, pos[2]], color, o)
  }
  ball(r: number, pos: V3, color: string, o: Opt = {}) {
    return this.add(new THREE.SphereGeometry(r, o.seg ?? 20, Math.max(8, (o.seg ?? 20) * 0.7 | 0)), pos, color, o)
  }
  cap(r: number, len: number, pos: V3, color: string, o: Opt = {}) {
    return this.add(new THREE.CapsuleGeometry(r, len, 5, o.seg ?? 14), pos, color, o)
  }
  torus(R: number, r: number, pos: V3, color: string, o: Opt = {}) {
    return this.add(new THREE.TorusGeometry(R, r, 10, o.seg ?? 36, o.arc ?? Math.PI * 2), pos, color, o)
  }
  /** Straight bar between two points */
  bar(a: V3, b: V3, r: number, color: string, o: Opt = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A)
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()))
    const m = A.add(B).multiplyScalar(0.5)
    return this.add(new THREE.CylinderGeometry(r, r, d.length(), o.seg ?? 12), [m.x, m.y, m.z], color, { ...o, rot: [e.x, e.y, e.z] })
  }
  /** Tapered blade from a to b */
  spike(a: V3, b: V3, r: number, color: string, flat = 0.3) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A)
    const g = new THREE.ConeGeometry(r, d.length(), 4); g.scale(1, 1, flat)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))
    const m = A.add(B).multiplyScalar(0.5)
    return this.add(g, [m.x, m.y, m.z], color)
  }
  tube(pts: V3[], r: number, color: string, o: Opt = {}) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)))
    return this.add(new THREE.TubeGeometry(curve, o.seg ?? pts.length * 8, r, 10), [0, 0, 0], color, o)
  }
  build() {
    const out: { mat: Mat; geo: THREE.BufferGeometry }[] = []
    this.parts.forEach((g, mat) => { out.push({ mat, geo: mergeGeometries(g)! }); g.forEach((x) => x.dispose()) })
    return out
  }
}
