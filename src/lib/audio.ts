/**
 * All sound is synthesised in the browser: no files to download, nothing to license.
 * Each floor has its own music loop and room tone; they crossfade as you travel.
 */
export type Sfx = 'pop' | 'hiss' | 'clank' | 'thud' | 'boing' | 'splash' | 'ding' | 'horn' | 'whoosh' | 'giggle' | 'click'
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
type Ctx = BaseAudioContext

export class Engine {
  out: GainNode
  taps: GainNode
  private beds: GainNode[] = []
  private noise: AudioBuffer
  private step = 0
  private next = 0
  section = 0
  constructor(public c: Ctx) {
    const comp = new DynamicsCompressorNode(c, { threshold: -16, ratio: 4 })
    this.out = new GainNode(c, { gain: 0.9 }); this.out.connect(comp).connect(c.destination)
    this.taps = new GainNode(c, { gain: 2.1 }); this.taps.connect(this.out)
    this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
    const d = this.noise.getChannelData(0); let b = 0
    for (let i = 0; i < d.length; i++) { b = 0.96 * b + 0.04 * (Math.random() * 2 - 1); d[i] = b * 3.2 }
    for (let i = 0; i < 6; i++) { const g = new GainNode(c, { gain: i ? 0 : 1 }); g.connect(this.out); this.beds.push(g) }
    // Room tone: wind, cafe chatter, gym air, hall air, playroom, night breeze
    ;[[420, 0.10, 0.12], [620, 0.16, 1.7], [260, 0.10, 0.3], [500, 0.045, 0.2], [900, 0.05, 1.1], [300, 0.07, 0.1]].forEach(([f, g, wob], i) => {
      for (const k of [1, 1.7]) {
        const s = new AudioBufferSourceNode(c, { buffer: this.noise, loop: true, playbackRate: 0.8 + k * 0.2 })
        const bp = new BiquadFilterNode(c, { type: 'bandpass', frequency: f * k, Q: i === 1 ? 2.5 : 0.7 }), v = new GainNode(c, { gain: g })
        const lfo = new OscillatorNode(c, { frequency: wob * k }), lg = new GainNode(c, { gain: g * 0.6 })
        lfo.connect(lg).connect(v.gain); lfo.start(); s.connect(bp).connect(v).connect(this.beds[i]); s.start()
      }
    })
  }
  go(s: number) {
    if (s < 0) return
    this.section = s
    this.beds.forEach((b, i) => b.gain.setTargetAtTime(i === s ? 1 : 0, this.c.currentTime, 0.45))
  }
  private tone(to: AudioNode, t: number, f: number, dur: number, v: number, o: { type?: OscillatorType; a?: number; slide?: number; lp?: number; pan?: number } = {}) {
    const osc = new OscillatorNode(this.c, { type: o.type ?? 'sine', frequency: f }), g = new GainNode(this.c, { gain: 0 })
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.a ?? 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    let n: AudioNode = osc
    if (o.lp) { const lp = new BiquadFilterNode(this.c, { type: 'lowpass', frequency: o.lp }); n.connect(lp); n = lp }
    if (o.pan) { const p = new StereoPannerNode(this.c, { pan: o.pan }); n.connect(p); n = p }
    n.connect(g).connect(to); osc.start(t); osc.stop(t + dur + 0.02)
  }
  private burst(to: AudioNode, t: number, dur: number, v: number, f: number, type: BiquadFilterType = 'highpass', to2?: number, a = 0.004) {
    const s = new AudioBufferSourceNode(this.c, { buffer: this.noise, playbackRate: 2 }), b = new BiquadFilterNode(this.c, { type, frequency: f, Q: 0.8 }), g = new GainNode(this.c, { gain: 0 })
    if (to2) b.frequency.exponentialRampToValueAtTime(to2, t + dur)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 2); s.stop(t + dur + 0.02)
  }
  /** electric-piano style note */
  private keys(to: AudioNode, t: number, n: number, d: number, v: number) { this.tone(to, t, hz(n), d, v); this.tone(to, t, hz(n) * 2, d * 0.5, v * 0.25); this.tone(to, t, hz(n) * 4.01, 0.12, v * 0.12) }
  private pluck(to: AudioNode, t: number, n: number, v: number, d = 0.7) { this.tone(to, t, hz(n), d, v, { type: 'triangle' }); this.tone(to, t, hz(n) * 3, d * 0.3, v * 0.2) }

  /** schedule notes a little ahead of the clock */
  tick(ahead = 0.25) {
    const now = this.c.currentTime
    if (this.next < now - 0.5) this.next = now + 0.05
    while (this.next < now + ahead) { this.next += this.play(this.section, this.step++, this.next) }
  }
  private play(s: number, i: number, t: number) {
    const b = this.beds[s], R = Math.random
    if (s === 0) { // birds over the street
      if (R() < 0.13) { const f = 2300 + R() * 1600, n = 2 + (R() * 3 | 0); for (let k = 0; k < n; k++) this.tone(b, t + k * 0.13, f, 0.09, 0.035, { slide: f * (1.15 + R() * 0.3), pan: R() * 1.6 - 0.8 }) }
      if (i % 16 === 0) [55, 62, 67, 71].forEach((n, k) => this.tone(b, t + k * 0.05, hz(n), 4.4, 0.035, { a: 1.4 }))
      return 0.28
    }
    if (s === 1) { // slow swing with soft keys
      const bar = (i >> 3) % 4, st = i % 8, ch = [[50, 60, 64, 65, 69], [43, 59, 62, 65, 69], [48, 59, 62, 64, 67], [45, 60, 64, 67, 71]][bar]
      if (st === 0 || (st === 5 && R() < 0.7)) ch.slice(1).forEach((n, k) => this.keys(b, t + k * 0.012, n, 1.5, st ? 0.028 : 0.042))
      if (st % 2 === 0) this.tone(b, t, hz(ch[0] - 12 + [0, 7, 12, 7][st / 2]), 0.42, 0.15, { type: 'triangle', lp: 500 })
      if (st % 4 === 2) this.burst(b, t, 0.16, 0.05, 5200); if (st % 2) this.burst(b, t, 0.05, 0.022, 8000)
      if (R() < 0.2) this.keys(b, t, [72, 74, 76, 79, 81][R() * 5 | 0], 0.9, 0.032)
      if (R() < 0.035) { const f = 2600 + R() * 1500; this.tone(b, t, f, 0.3, 0.028, { pan: R() - 0.5 }); this.tone(b, t, f * 1.52, 0.2, 0.018) }
      return i % 2 ? 0.25 : 0.38
    }
    if (s === 2) { // gym: driving four on the floor
      const st = i % 16, root = [40, 40, 43, 38][(i >> 4) % 4]
      if (st % 4 === 0) this.tone(b, t, 150, 0.26, 0.5, { slide: 42 })
      if (st % 8 === 4) this.burst(b, t, 0.18, 0.2, 1500, 'bandpass')
      if (st % 4 === 2) this.burst(b, t, 0.07, 0.075, 7000); else this.burst(b, t, 0.025, 0.025, 9000)
      if ([0, 3, 6, 8, 11, 14].includes(st)) this.tone(b, t, hz(root), 0.17, 0.17, { type: 'sawtooth', lp: 520 })
      if ([2, 5, 10, 13].includes(st)) this.tone(b, t, hz(root + 24 + [0, 7, 10, 12][(st + (i >> 4)) % 4]), 0.16, 0.05, { type: 'square', lp: 1700 })
      if (R() < 0.012) this.metal(b, t, 0.05)
      return 60 / 124 / 4
    }
    if (s === 3) { // gymnastics: light, floating arpeggio
      const ch = [[60, 64, 67, 71, 74], [57, 60, 64, 67, 72], [53, 60, 65, 69, 72], [55, 62, 67, 71, 74]][(i >> 4) % 4], st = i % 16
      this.keys(b, t, ch[[0, 2, 4, 3, 1, 3, 4, 2][st % 8]] + (st > 7 ? 12 : 0), 1.1, st % 4 ? 0.035 : 0.06)
      if (st === 0) ch.slice(0, 3).forEach((n) => this.tone(b, t, hz(n - 12), 3.4, 0.045, { a: 0.7, type: 'triangle', lp: 900 }))
      if (st % 8 === 0) this.tone(b, t, hz(ch[0] - 24), 0.9, 0.12, { type: 'triangle' })
      return 0.215
    }
    if (s === 4) { // playground: toy-box ukulele
      const st = i % 8, ch = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]][(i >> 3) % 4], mel = [79, 76, 72, 76, 79, 79, 0, 76, 77, 81, 84, 81, 77, 0, 77, 76, 74, 79, 83, 79, 74, 74, 0, 74, 72, 76, 79, 84, 79, 76, 72, 0]
      if (st % 2) ch.forEach((n, k) => this.pluck(b, t + k * 0.014, n, 0.05, 0.3)); else this.pluck(b, t, ch[0] - 12 + (st % 4 ? 7 : 0), 0.13, 0.4)
      const m = mel[i % 32]; if (m) { this.tone(b, t, hz(m), 0.32, 0.055); this.tone(b, t, hz(m + 12), 0.18, 0.02) }
      if (st % 4 === 2) this.burst(b, t, 0.05, 0.06, 4000)
      if (R() < 0.05) this.tone(b, t, 380 + R() * 300, 0.09, 0.05, { slide: 1100 })
      return i % 2 ? 0.17 : 0.21
    }
    // night: slow pad, crickets
    if (i % 24 === 0) [[48, 55, 64, 71], [45, 52, 64, 67]][(i / 24) % 2].forEach((n) => this.tone(b, t, hz(n), 6.8, 0.05, { a: 2, type: 'triangle', lp: 1100 }))
    if (R() < 0.16) this.keys(b, t, [76, 79, 83, 84, 88][R() * 5 | 0], 2.2, 0.025)
    if (i % 5 < 2) for (let k = 0; k < 3; k++) this.tone(b, t + k * 0.04, 4300, 0.03, 0.006, { pan: 0.6 })
    return 0.28
  }
  private metal(to: AudioNode, t: number, v: number) { [523, 1187, 1741, 2683].forEach((f, k) => this.tone(to, t, f, 0.5 - k * 0.09, v / (k + 1), { type: k ? 'sine' : 'square', lp: 4000 })) }
  fx(n: Sfx) {
    const t = this.c.currentTime + 0.005, o = this.taps
    switch (n) {
      case 'pop': this.tone(o, t, 330, 0.12, 0.28, { slide: 920 }); break
      case 'click': this.tone(o, t, 900, 0.05, 0.12, { slide: 600 }); break
      case 'hiss': this.burst(o, t, 1.3, 0.5, 3200, 'highpass', undefined, 0.08); this.tone(o, t, 95, 0.9, 0.09, { type: 'sawtooth', lp: 300 }); break
      case 'clank': this.metal(o, t, 0.22); this.metal(o, t + 0.12, 0.12); break
      case 'thud': this.tone(o, t, 150, 0.3, 0.7, { slide: 45 }); this.burst(o, t, 0.09, 0.4, 900, 'lowpass'); break
      case 'boing': this.tone(o, t, 170, 0.45, 0.35, { slide: 640, type: 'triangle' }); this.tone(o, t + 0.12, 340, 0.4, 0.14, { slide: 980 }); break
      case 'splash': for (let k = 0; k < 14; k++) this.tone(o, t + Math.random() * 0.6, 300 + Math.random() * 600, 0.09, 0.12, { slide: 200 + Math.random() * 300, type: 'triangle' }); break
      case 'giggle': for (let k = 0; k < 5; k++) this.tone(o, t + k * 0.1, 640 + (k % 2) * 170 + k * 20, 0.09, 0.15, { slide: 880, type: 'triangle', lp: 2400 }); break
      case 'horn': for (const d of [0, 0.22]) for (const f of [392, 494]) this.tone(o, t + d, f, 0.17, 0.12, { type: 'square', lp: 1600 }); break
      case 'ding': this.keys(o, t, 79, 1.2, 0.13); this.keys(o, t + 0.16, 84, 1.6, 0.12); break
      case 'whoosh': this.burst(o, t, 0.95, 0.42, 280, 'bandpass', 1500, 0.35); break
    }
  }
}

let e: Engine | null = null, ac: AudioContext | null = null, on = false, sec = 0, iv: ReturnType<typeof setInterval> | undefined
export const audio = {
  /** call from a click */
  async toggle(v: boolean) {
    on = v
    if (v) {
      try {
        if (!ac) { ac = new AudioContext(); e = new Engine(ac) }
        await ac.resume(); e!.go(sec); e!.out.gain.setTargetAtTime(0.9, ac.currentTime, 0.2)
        clearInterval(iv); iv = setInterval(() => e!.tick(), 90)
        return true
      } catch { on = false; return false }
    }
    if (ac && e) { e.out.gain.setTargetAtTime(0, ac.currentTime, 0.08); clearInterval(iv); setTimeout(() => { if (!on) ac?.suspend() }, 500) }
    return true
  },
  section(s: number) {
    if (s < 0) { if (on) e?.fx('whoosh'); return }
    if (s !== sec) { sec = s; if (on) { e?.go(s); e?.fx('ding') } }
  },
  sfx(n: Sfx) { if (on) e?.fx(n) },
  hidden(h: boolean) { if (on && ac) { if (h) ac.suspend(); else ac.resume() } },
}
