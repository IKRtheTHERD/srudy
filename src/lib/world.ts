import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { set, useApp } from './store'
import { BACK, FH } from '@/scene/plan'

/**
 * The whole visit is one timeline measured in percent of the page:
 * city 0-9, map 9-17, outside 17-26, cafe 26-42, gym 42-58, gymnastic 58-74, playground 74-90, night 90-100
 * Everything below is a pure function of that number, so scrolling backwards retraces the same flight.
 */
export const TOTAL = 100
export const START = 26, LEG = 16
export const stops = [0, 31, 47, 63, 79, 100]
export const MAP_STOP = 13
type V3 = [number, number, number]
export type Pose = { p: V3; l: V3; fov: number }

/** Monotone cubic interpolation: smooth, never overshoots a key */
function pchip(ts: number[], vs: number[]) {
  const n = ts.length, h = ts.slice(1).map((t, i) => t - ts[i]), s = h.map((d, i) => (vs[i + 1] - vs[i]) / d), m = new Array(n).fill(0)
  for (let i = 1; i < n - 1; i++) if (s[i - 1] * s[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / s[i - 1] + b / s[i]) }
  return (t: number) => {
    if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1]
    let i = 0; while (t > ts[i + 1]) i++
    const d = h[i], u = (t - ts[i]) / d, u2 = u * u, u3 = u2 * u
    return vs[i] * (2 * u3 - 3 * u2 + 1) + m[i] * d * (u3 - 2 * u2 + u) + vs[i + 1] * (3 * u2 - 2 * u3) + m[i + 1] * d * (u3 - u2)
  }
}
const track = <K extends string>(keys: ({ t: number } & Record<K, number>)[], ...names: K[]) => { const ts = keys.map((k) => k.t), f = names.map((n) => pchip(ts, keys.map((k) => k[n]))); return (t: number) => f.map((g) => g(t)) }

// From high above the city to the doorstep. az 210.7° puts north at the top of the screen (the facade faces north-east).
const R = Math.PI / 180
const sky = track([
  { t: 0, az: 210.7 * R, el: 24 * R, d: Math.log(15500), x: 900, y: 500, z: 3600, f: 38 },
  { t: 4.5, az: 210.7 * R, el: 36 * R, d: Math.log(11000), x: 500, y: 200, z: 2100, f: 38 },
  { t: 9, az: 210.7 * R, el: 66 * R, d: Math.log(4600), x: 60, y: 0, z: 200, f: 38 },
  { t: 11, az: 210.7 * R, el: 84 * R, d: Math.log(2100), x: 0, y: 0, z: 0, f: 38 },
  { t: 14.8, az: 210 * R, el: 84 * R, d: Math.log(1350), x: 0, y: 0, z: 0, f: 38 },
  { t: 17, az: 172 * R, el: 52 * R, d: Math.log(330), x: 0, y: 4, z: -4, f: 38 },
  { t: 19.3, az: 108 * R, el: 42 * R, d: Math.log(74), x: 0, y: 12, z: -9, f: 38 },
  { t: 21.6, az: 57 * R, el: 20 * R, d: Math.log(60), x: 0, y: 8, z: -6, f: 38 },
  { t: 23.6, az: 27 * R, el: 7 * R, d: Math.log(46), x: 0.4, y: 7.2, z: 0, f: 38 },
  { t: 26, az: -1 * R, el: 0.5 * R, d: Math.log(17), x: -3.9, y: 1.7, z: 1, f: 46 },
], 'az', 'el', 'd', 'x', 'y', 'z', 'f')

type Key = { t: number; p: V3; l: V3; f?: number }
/** Path inside each floor, in the floor's own coordinates; t counts from the start of its leg */
const inside: Key[][] = [
  [ // cafe: room, barista, two friends
    { t: 2.6, p: [-3.9, 1.6, 7.6], l: [-1.6, 1.45, -12], f: 54 }, { t: 4.3, p: [-3.3, 1.62, 4.9], l: [0.4, 1.3, -14], f: 56 }, { t: 6.4, p: [-2.9, 1.6, 2.4], l: [1.6, 1.3, -14], f: 54 },
    { t: 8.6, p: [4.7, 1.6, -5.7], l: [7.2, 1.3, -7.0], f: 40 }, { t: 9.9, p: [5.0, 1.58, -6.0], l: [7.3, 1.32, -7.0], f: 38 }, { t: 11.6, p: [0.2, 1.3, -6.7], l: [1.9, 0.98, -9.3], f: 44 }, { t: 12.8, p: [0.35, 1.28, -7.2], l: [1.9, 0.98, -9.3], f: 42 },
  ],
  [ // gym: room, bench press, boxing
    { t: 2.6, p: [-2.2, 1.7, 7.6], l: [-0.6, 1.4, -12], f: 54 }, { t: 4.3, p: [-1.8, 1.65, 4.6], l: [0.6, 1.2, -14], f: 56 }, { t: 6.4, p: [-1.4, 1.6, 2.2], l: [0.8, 1.2, -14], f: 54 },
    { t: 8.6, p: [1.7, 1.4, 0.9], l: [4.4, 0.85, -1.7], f: 44 }, { t: 9.9, p: [2.0, 1.36, 0.6], l: [4.4, 0.85, -1.7], f: 42 }, { t: 11.6, p: [-2.7, 1.5, -12.5], l: [-5.7, 1.2, -14.7], f: 44 }, { t: 12.8, p: [-2.9, 1.48, -12.8], l: [-5.7, 1.2, -14.7], f: 42 },
  ],
  [ // gymnastics: hall, beam, rings
    { t: 2.6, p: [-2.2, 1.7, 7.6], l: [-0.8, 1.5, -12], f: 54 }, { t: 4.3, p: [-2.0, 1.7, 4.8], l: [0.2, 1.3, -14], f: 58 }, { t: 6.4, p: [-1.6, 1.65, 2.6], l: [0.6, 1.3, -14], f: 56 },
    { t: 8.6, p: [3.0, 1.75, 0.5], l: [5.9, 1.7, -3.0], f: 46 }, { t: 9.9, p: [3.2, 1.72, -0.1], l: [5.9, 1.7, -3.0], f: 44 }, { t: 11.6, p: [-2.4, 1.6, -10.4], l: [-4.6, 1.85, -14.5], f: 48 }, { t: 12.8, p: [-2.6, 1.6, -10.9], l: [-4.6, 1.85, -14.5], f: 46 },
  ],
  [ // playground: room, swing, slide and ball pit
    { t: 2.6, p: [-2.2, 1.6, 7.6], l: [-1.2, 1.3, -12], f: 54 }, { t: 4.3, p: [-1.6, 1.6, 4.9], l: [-0.8, 1.15, -14], f: 58 }, { t: 6.4, p: [-1.0, 1.5, 3.0], l: [-0.8, 1.1, -14], f: 56 },
    { t: 8.6, p: [3.0, 1.35, -3.4], l: [5.7, 0.95, -6.4], f: 48 }, { t: 9.9, p: [3.1, 1.32, -3.8], l: [5.7, 0.95, -6.4], f: 46 }, { t: 11.6, p: [-2.9, 1.3, -2.5], l: [-4.1, 0.85, -6.6], f: 47 }, { t: 12.8, p: [-3.1, 1.25, -2.9], l: [-4.2, 0.85, -6.6], f: 45 },
  ],
]
const doorX = [-3.9, -2.2, -2.2, -2.2]
const keys: Key[] = [{ t: START, p: [-4.2, 1.85, 18], l: [-3.9, 1.7, 1], f: 46 }]
inside.forEach((leg, k) => {
  const y = k * FH, up = (v: V3): V3 => [v[0], v[1] + y, v[2]], t0 = START + LEG * k
  for (const q of leg) keys.push({ t: t0 + q.t, p: up(q.p), l: up(q.l), f: q.f })
  keys.push({ t: t0 + 14.6, p: [doorX[k], 1.7 + y, 7.4], l: [doorX[k] + 0.8, 1.5 + y, -11], f: 54 })
  if (k < 3) keys.push({ t: t0 + 16, p: [-3, 3.4 + y, 14.5], l: [-2.4, 3.3 + y, 0], f: 46 })
})
keys.push(
  { t: 90, p: [-1, 14.5, 17], l: [-0.6, 12, 0], f: 44 }, { t: 93.5, p: [16, 15, 38], l: [1, 8.5, -3], f: 40 },
  { t: 97, p: [25, 8, 43], l: [0.6, 8, -3], f: 38 }, { t: 100, p: [22, 4.6, 44], l: [0.4, 8.2, -2], f: 38 },
)
const K = keys.map((k) => ({ t: k.t, a: k.p[0], b: k.p[1], c: k.p[2], d: k.l[0], e: k.l[1], g: k.l[2], f: k.f! }))
const walk = track(K, 'a', 'b', 'c', 'd', 'e', 'g', 'f')
const ss = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }

export function poseAt(t: number, out: Pose) {
  const k = ss(START - 0.4, START + 1.1, t)
  if (k < 1) { const [az, el, ld, x, y, z, f] = sky(t), d = Math.exp(ld), c = Math.cos(el); out.p[0] = x + Math.sin(az) * c * d; out.p[1] = y + Math.sin(el) * d; out.p[2] = z + Math.cos(az) * c * d; out.l[0] = x; out.l[1] = y; out.l[2] = z; out.fov = f }
  if (k > 0) { const w = walk(Math.max(START, t)), m = (a: number, b: number) => (k < 1 ? a + (b - a) * k : b); for (let i = 0; i < 3; i++) { out.p[i] = m(out.p[i], w[i]); out.l[i] = m(out.l[i], w[i + 3]) } out.fov = m(out.fov, w[6]) }
  return out
}

/** Mutable state the 3D scene reads every frame. `t` is the smoothed timeline position */
export const world = {
  t: 0, speed: 0, /** floors whose baked light has arrived */ lit: [false, false, false, false], drag: { yaw: 0, pitch: 0, tYaw: 0, tPitch: 0 },
  /** -1 when outside, otherwise the floor whose people are awake */
  floor: -1, inside: 0, map: 0, grow: 0, night: 0, cam: [0, 0, 0] as V3, look: [0, 0, -1] as V3,
  /** fixed viewpoint for taking stills */
  still: null as Pose | null,
}
/** 0 closed, 1 open: the glazed leaves slide apart as the camera arrives and close behind it */
export const leaf = (i: number, t = world.t) => { const a = START + LEG * i; return ss(a + 0.1, a + 1.9, t) * (1 - ss(a + 15, a + 16.2, t)) }
export const isOpen = (i: number) => world.floor === i
/** Storeys seen from the street keep their rooms visible through the glass */
export function shows(i: number, t = world.t) {
  if (world.floor === i) return true
  if (t < 17) return false
  const a = (t - START) / LEG, n = Math.round(a), travelling = Math.abs(a - n) * LEG < 2.2
  return t < START + 2 || t > 88.5 || (travelling && Math.abs(i - (n - 0.5)) < 2)
}
export function update(t: number) {
  const w = world; w.speed = t - w.t; w.t = t
  const a = (t - START) / LEG, k = Math.floor(a); w.floor = t > START - 2.2 && t < 91 ? Math.min(3, Math.max(0, a - k > 0.94 && k < 3 ? k + 1 : k)) : -1
  const u = (a - k) * LEG; w.inside = k >= 0 && k < 4 ? ss(1.7, 3, u) * (1 - ss(14.2, 15.2, u)) : 0
  w.map = ss(8.2, 10.6, t) * (1 - ss(15, 16.8, t)); w.grow = ss(14.2, 16.8, t); w.night = ss(88.8, 95, t)
}
function sectionAt(t: number) {
  if (t < 7.5) return 0; if (t > 9.6 && t < 15.6) return 6; if (t > 18.6 && t < 24.4) return 7; if (t > 96) return 5
  const a = (t - START) / LEG, k = Math.floor(a), u = (a - k) * LEG; return k >= 0 && k < 4 && u > 2.8 && u < 14 ? k + 1 : -1
}
export const target = { t: 0 }
export function buildTimeline(el: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger)
  const read = (self: ScrollTrigger) => {
    target.t = self.progress * TOTAL
    const s = sectionAt(target.t), close = s > 0 && s < 5 && target.t - START - LEG * (s - 1) > 7.6; if (close !== useApp.getState().close) set({ close })
    if (s !== useApp.getState().section) { set({ section: s, bubble: null }); world.drag.tYaw = world.drag.tPitch = 0 }
  }
  const st = ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: read, onRefresh: read })
  return () => st.kill()
}
export { BACK, FH }
