import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { set, useApp } from './store'

export const FH = 4 // floor height
export const W = 20 // building width
export const D = 13 // building depth

/** Mutable state the scroll timeline writes and the 3D scene reads every frame. */
export const world = {
  t: 0,
  cam: { az: 0.52, el: -0.1, d: 58, x: 0, y: 8.8, z: 0 },
  lift: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 } as Record<number, number>,
  open: { 0: 0, 1: 0, 2: 0, 3: 0 } as Record<number, number>,
  /** index into moods, fractional while blending */
  mood: { v: 0 },
  drag: { yaw: 0, pitch: 0, tYaw: 0, tPitch: 0 },
  shift: 0,
}
export const isOpen = (i: number) => world.open[i] > 0.02 && world.lift[i] < 24

const START = 2.2, STEP = 2.8, DWELL = 1.6
export const TOTAL = 14.2
const at = (k: number) => START + STEP * k
/** timeline position to jump to for each section */
export const stops = [0, at(0) + 0.25, at(1) + 0.25, at(2) + 0.25, at(3) + 0.25, TOTAL]

// Camera per floor: arrive wide, then drift closer. az is measured from the front, negative = from the left.
const shots = [
  [{ az: -0.72, el: 0.6, d: 43, x: 0.2, y: 0.9, z: 0 }, { az: -0.3, el: 0.42, d: 28, x: 2.2, y: 1.2, z: -1.4 }],
  [{ az: -0.38, el: 0.6, d: 43, x: 0, y: 0.9, z: 0 }, { az: -0.8, el: 0.4, d: 28, x: -1.2, y: 1.2, z: -0.8 }],
  [{ az: -0.8, el: 0.6, d: 43, x: 0, y: 0.9, z: 0 }, { az: -0.34, el: 0.4, d: 28, x: 1.8, y: 1.4, z: -1 }],
  [{ az: -0.36, el: 0.6, d: 43, x: 0, y: 0.9, z: 0 }, { az: -0.78, el: 0.42, d: 28, x: 0.8, y: 1.3, z: -0.6 }],
]

export function buildTimeline(track: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger)
  const w = world
  const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' }, paused: true })
  tl.to(w.cam, { az: 0.38, d: 48, el: -0.04, duration: 1, ease: 'none' }, 0)
  for (let k = 0; k < 4; k++) {
    const t0 = at(k) - (k ? 1.2 : 1.2)
    const [a, b] = shots[k]
    tl.to(w.cam, { ...a, y: a.y + k * FH, duration: 1.2 }, t0)
    tl.to(w.mood, { v: k + 1, duration: 1.1 }, t0)
    if (k === 0) {
      // The building comes apart from the top down
      for (let i = 4; i > 0; i--) tl.to(w.lift, { [i]: 30, duration: 0.8, ease: 'power2.in' }, t0 + (4 - i) * 0.12)
      tl.to(w.open, { 0: 1, duration: 0.75, ease: 'power1.inOut' }, t0 + 0.4)
    } else {
      tl.to(w.open, { [k - 1]: 0, duration: 0.5, ease: 'power1.inOut' }, t0)
      tl.set(w.open, { [k]: 1 }, t0 + 0.02)
      tl.to(w.lift, { [k]: 0, duration: 0.95, ease: 'power3.out' }, t0 + 0.22)
    }
    tl.to(w.cam, { ...b, y: b.y + k * FH, duration: DWELL, ease: 'sine.inOut' }, at(k) + 0.1)
  }
  const e = at(3) + DWELL
  tl.to(w.open, { 3: 0, duration: 0.6 }, e + 0.05)
  tl.to(w.lift, { 4: 0, duration: 0.9, ease: 'power3.out' }, e + 0.35)
  tl.to(w.mood, { v: 5, duration: 1.2 }, e)
  tl.to(w.cam, { az: 0.46, el: -0.06, d: 58, x: 0, y: 8.8, z: 0, duration: 1.7 }, e)
  tl.to({}, { duration: 0.001 }, TOTAL - 0.001)

  const st = ScrollTrigger.create({
    trigger: track, start: 'top top', end: 'bottom bottom', animation: tl, scrub: 0.7,
    onUpdate: () => {
      const t = st.progress * TOTAL
      let s = -1
      if (t < 0.9) s = 0
      else if (t > TOTAL - 0.75) s = 5
      else for (let k = 0; k < 4; k++) if (t > at(k) - 0.3 && t < at(k) + DWELL + 0.1) s = k + 1
      if (s !== useApp.getState().section) set({ section: s, bubble: null })
      if (s <= 0 || s === 5) world.drag.tYaw = world.drag.tPitch = 0
    },
  })
  return () => { st.kill(); tl.kill() }
}
