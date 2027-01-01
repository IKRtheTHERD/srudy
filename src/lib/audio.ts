import { world } from './world'

/**
 * Recorded sound, all from CC0 field recordings (see CREDITS.md).
 * Each place has its own room tone that crossfades with the camera, and short sounds come from where they happen in the room.
 * Nothing plays until the visitor asks for it.
 */
type Fx = 'steam' | 'cup' | 'stir' | 'page' | 'clank' | 'thud' | 'land' | 'creak' | 'boing' | 'splash'
export type Sfx = Fx | 'hiss' | 'click' | 'pop'
type V3 = [number, number, number]
type Index = { loops: Record<string, [number, number]>; fx: Record<string, [number, number][]> }
const FH = 4, beds = ['city', 'wind', 'cafe', 'gym', 'hall', 'play', 'night'] as const
/** Sounds of a room that are not tied to a movement on screen: where, how often (seconds), how loud */
const life: [Fx, number, V3, number, number, number][] = [
  ['steam', 0, [7, 1.2, -5.4], 13, 26, 0.5], ['cup', 0, [6.6, 1.1, -8], 5, 12, 0.6], ['cup', 0, [1.9, 0.75, -9.2], 7, 16, 0.55], ['stir', 0, [-8.4, 0.75, 0.6], 11, 24, 0.5], ['page', 0, [-8, 0.9, -19], 12, 25, 0.7],
  ['clank', 1, [4.4, 1.2, -17.7], 6, 14, 0.55], ['clank', 1, [8.4, 1, -9], 9, 21, 0.35],
]
const near = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u) }

class Engine {
  out: GainNode; private idx: Index | null = null; private foley: AudioBuffer | null = null; private g = new Map<string, GainNode>(); private due: number[] = []; private last = new Map<string, number>(); private belt: { g: GainNode; p: PannerNode } | null = null; private air: BiquadFilterNode
  constructor(public c: AudioContext) {
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.25
    this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(lim).connect(c.destination); this.air = c.createBiquadFilter(); this.air.type = 'lowpass'; this.air.frequency.value = 900; this.air.connect(this.out)
    void this.load()
  }
  private async get(n: string) { const r = await fetch(new URL(`audio/${n}`, document.baseURI)); if (!r.ok) throw new Error(n); return r }
  private async load() {
    try { this.idx = await (await this.get('index.json')).json() } catch { return }
    const buf = async (n: string) => this.c.decodeAudioData(await (await this.get(`${n}.mp3`)).arrayBuffer())
    // whatever is missing simply stays silent
    for (const n of [...beds, 'belt']) buf(n).then((b) => this.bed(n, b)).catch(() => {})
    buf('foley').then((b) => { this.foley = b }).catch(() => {})
  }
  private bed(n: string, b: AudioBuffer) {
    const s = this.c.createBufferSource(), g = this.c.createGain(), l = this.idx!.loops[n]; s.buffer = b; s.loop = true; s.loopStart = l[0]; s.loopEnd = Math.min(b.duration, l[1]); g.gain.value = 0
    if (n === 'belt') { const p = this.pan([-7.5, 1, 1.75], 1); s.connect(g).connect(p).connect(this.out); this.belt = { g, p } } else { s.connect(g).connect(n === 'wind' ? this.air : this.out); this.g.set(n, g) }
    s.start(0, l[0] + Math.random() * (l[1] - l[0]))
  }
  private pan(p: V3, floor: number) { const n = this.c.createPanner(); n.panningModel = 'HRTF'; n.distanceModel = 'inverse'; n.refDistance = 2.2; n.rolloffFactor = 1.25; n.positionX.value = p[0]; n.positionY.value = p[1] + floor * FH; n.positionZ.value = p[2]; return n }
  /** Room tones, listener and the quiet life of the room; called about eleven times a second */
  tick(first = false) {
    const c = this.c, now = c.currentTime, t = world.t, night = world.night, ins = world.inside, f = world.floor, tc = first ? 0.05 : 0.35
    const set = (n: string, v: number) => this.g.get(n)?.gain.setTargetAtTime(v, now, tc)
    const rush = Math.min(1, Math.abs(world.speed) / 9), high = 1 - near(12, 24, t)
    set('wind', (1 - ins) * (0.16 + 0.34 * high + 0.5 * rush * (1 - near(24, 28, t))) * (1 - night * 0.5)); this.air.frequency.setTargetAtTime(700 + 2600 * rush + 900 * high, now, 0.5)
    set('city', (1 - ins * 0.94) * near(9, 24, t) * 0.75 * (1 - night * 0.55)); set('night', night * 0.9 * (1 - ins))
    ;(['cafe', 'gym', 'hall', 'play'] as const).forEach((n, i) => set(n, f === i ? ins * [0.85, 1.35, 1.35, 0.95][i] : 0))
    this.belt?.g.gain.setTargetAtTime(f === 1 ? ins * 0.75 : 0, now, tc)
    const L = c.listener, [x, y, z] = world.cam, [dx, dy, dz] = world.look
    if (L.positionX) { const s = (p: AudioParam, v: number) => p.setTargetAtTime(v, now, 0.06); s(L.positionX, x); s(L.positionY, y); s(L.positionZ, z); s(L.forwardX, dx); s(L.forwardY, dy); s(L.forwardZ, dz) } else { L.setPosition(x, y, z); L.setOrientation(dx, dy, dz, 0, 1, 0) }
    life.forEach(([n, fl, p, a, b, v], i) => {
      if (f !== fl || ins < 0.9 || rush > 0.35) { this.due[i] = 0; return }
      if (!this.due[i]) this.due[i] = now + Math.random() * b * 0.6; else if (now > this.due[i]) { this.due[i] = now + a + Math.random() * (b - a); this.at(n, fl, p, v) }
    })
  }
  /** One short sound at a place. Takes, pitch and level vary, and quick scrolling never machine-guns them */
  at(n: Fx, floor: number, p: V3 | null, v = 1) {
    const now = this.c.currentTime, list = this.idx?.fx[n]; if (!list || !this.foley) return
    if (now - (this.last.get(n) ?? -9) < 0.14 || (p && Math.abs(world.speed) > 5)) return
    this.last.set(n, now); const [o, d] = list[Math.floor(Math.random() * list.length)], s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = this.foley; s.playbackRate.value = 0.95 + Math.random() * 0.1; g.gain.value = v * (0.8 + Math.random() * 0.35)
    const end = p ? this.pan(p, floor) : null; s.connect(g); if (end) g.connect(end).connect(this.out); else g.connect(this.out)
    s.start(now, o, d); s.onended = () => { g.disconnect(); end?.disconnect() }
  }
  /** A soft fingertip tick for the interface */
  tap() { const c = this.c, now = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(420, now); o.frequency.exponentialRampToValueAtTime(190, now + 0.05); g.gain.setValueAtTime(0.05, now); g.gain.exponentialRampToValueAtTime(0.0005, now + 0.07); o.connect(g).connect(this.out); o.start(now); o.stop(now + 0.08) }
}

let ac: AudioContext | null = null, e: Engine | null = null, on = false, iv: ReturnType<typeof setInterval> | undefined
export const audio = {
  /** call from a click */
  async toggle(v: boolean) {
    on = v
    if (v) {
      try {
        if (!ac) { ac = new AudioContext(); e = new Engine(ac) }
        await ac.resume(); e!.tick(true); e!.out.gain.setTargetAtTime(1.9, ac.currentTime, 0.4); clearInterval(iv); iv = setInterval(() => e!.tick(), 90); return true
      } catch { on = false; return false }
    }
    if (ac && e) { e.out.gain.setTargetAtTime(0, ac.currentTime, 0.08); clearInterval(iv); setTimeout(() => { if (!on) void ac?.suspend() }, 500) }
    return true
  },
  /** a movement on screen makes its sound exactly when it happens */
  at(n: Fx, floor: number, p: V3, v = 1) { if (on) e?.at(n, floor, p, v) },
  sfx(n: Sfx) { if (!on || !e) return; if (n === 'click' || n === 'pop') e.tap(); else e.at(n === 'hiss' ? 'steam' : n, 0, null, 0.75) },
  hidden(h: boolean) { if (on && ac) { if (h) void ac.suspend(); else void ac.resume() } },
  get context() { return ac },
  get output() { return e?.out },
}
