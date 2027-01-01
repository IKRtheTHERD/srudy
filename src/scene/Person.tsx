'use client'
import { useModel } from './model'
import { Component, useContext, useMemo, useRef, type ComponentProps, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Sfx } from '@/lib/audio'
import { useApp } from '@/lib/store'
import { bakeLit, base } from './gi'
import { FloorCtx, Tap, useTick } from './Parts'
import { Rig, type P3 } from './rig'

export type Who = 'barista' | 'host' | 'mona' | 'lana' | 'karwan' | 'baba' | 'aram' | 'dilan' | 'shilan' | 'coach' | 'girlA' | 'girlB' | 'boyA' | 'boyB' | 'girlC'
export const HEIGHT: Record<Who, number> = { barista: 1.797, host: 1.587, mona: 1.543, lana: 1.614, karwan: 1.862, baba: 1.725, aram: 1.854, dilan: 1.703, shilan: 1.568, coach: 1.701, girlA: 1.129, girlB: 1.028, boyA: 1.161, boyB: 1.047, girlC: 1.07 }
/** 1 top, 2 bottom, 3 shoes, 4 headscarf */
export type Tint = Partial<Record<1 | 2 | 3 | 4, string>>
export const personUrl = (w: Who, high: boolean) => base(`people/${w}${high ? '' : '.lo'}.glb`)
/** Everyone on a floor, asked for together: components that suspend one after another would otherwise queue up */
const casts: Who[][] = [['barista', 'host', 'mona', 'lana', 'karwan', 'baba', 'aram', 'shilan'], ['aram', 'coach', 'dilan', 'karwan', 'shilan'], ['aram', 'boyA', 'coach', 'dilan', 'girlA', 'girlB', 'karwan', 'shilan'], ['baba', 'boyA', 'boyB', 'girlA', 'girlB', 'girlC', 'lana', 'mona']]
export const callCast = (i: number, high: boolean) => casts[i].forEach((w) => useModel.preload(personUrl(w, high)))
export type Act = (r: Rig, t: number, dt: number) => void

const GREY = new Set<Who>(['baba']), BROWN = new Set<Who>(['lana', 'coach', 'girlA', 'boyB'])
function materialFor(src: THREE.MeshStandardMaterial, zone: number, who: Who, tint?: Tint) {
  const m = src.clone(), hair = src.name === 'hair'; m.envMapIntensity = hair ? 0.35 : 0.55
  if (hair) { m.transparent = false; m.alphaTest = 0.42; m.alphaToCoverage = false
    m.side = THREE.DoubleSide; m.userData.key = 'hair' } else { m.side = THREE.FrontSide; m.userData.key = 'skin' }
  const cols = [1, 2, 3, 4].map((i) => new THREE.Color(tint?.[i as 1] ?? '#000')), on = new THREE.Vector4(...[1, 2, 3, 4].map((i) => (tint?.[i as 1] ? 1 : 0)) as [number, number, number, number])
  return bakeLit(m, zone, false, hair ? (s) => { // mip levels thin the brows out: keep their cover at a distance
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if(vMapUv.x>.75 && vMapUv.y<.3334) { diffuseColor.a = min(1., diffuseColor.a*1.9); diffuseColor.rgb += vec3(.022,.014,.009); }')
  } : (s) => {
    Object.assign(s.uniforms, { tC: { value: cols }, tOn: { value: on }, uFill: { value: who === 'barista' ? 1.9 : 1.12 }, tH: { value: new THREE.Color(GREY.has(who) ? '#3d3a37' : BROWN.has(who) ? '#2a180e' : '#0b0807') } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float _part; varying float vPart;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPart = _part;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPart; uniform vec3 tC[4], tH; uniform vec4 tOn; uniform float uFill;').replace('irradiance += giE*PI;', 'irradiance += giE*PI*uFill;') // the light grid is coarse: a little more for whoever stands right under a lamp
      // cloth can be re-dyed per person: keep the weave and folds, swap the hue
      .replace('#include <map_fragment>', `#include <map_fragment>
        float sc = smoothstep(.1,.9,-vPart); diffuseColor.rgb = mix(diffuseColor.rgb, tH, sc*.94); float pk = floor(vPart+.5); if(pk>4.5) pk = 0.; vec4 sel = vec4(pk==1.,pk==2.,pk==3.,pk==4.)*tOn; float anyS = dot(sel,vec4(1.)); if(pk<.5) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3,.59,.11))), diffuseColor.rgb, .83); if(anyS>.5){ vec3 tc = tC[0]*sel.x+tC[1]*sel.y+tC[2]*sel.z+tC[3]*sel.w; float lu = dot(diffuseColor.rgb, vec3(.3,.59,.11)); diffuseColor.rgb = tc*clamp(.55+lu*2.2,.4,1.35); }`)
      // a touch of light travelling through skin: softer, redder terminator
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if(pk<.5){ float rim = pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.); reflectedLight.indirectDiffuse += diffuseColor.rgb*vec3(.09,.03,.018)*(rim*2.+.35)*min(1.,dot(irradiance,vec3(.12))); }`)
  })
}

const noise = (t: number, s: number) => Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.71 + s * 3.1) * 0.3 + Math.sin(t * 5.3 + s * 7.7) * 0.2
/** One person who cannot load leaves an empty spot, not an empty site */
class Skip extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? null : this.props.children }
}
export const Person = (p: ComponentProps<typeof Body>) => <Skip><Body {...p} /></Skip>
function Body({ who, act, pos = [0, 0, 0], rot = 0, id, sfx, mark, tint, size = 1, talk = 0, onTap, holder }: { who: Who; act: Act; pos?: P3; rot?: number; id?: string; sfx?: Sfx; mark?: boolean; tint?: Tint; size?: number; talk?: number; onTap?: () => void; holder?: RefObject<THREE.Group | null> }) {
  const high = useApp((s) => s.quality === 'high'), floor = useContext(FloorCtx), zone = floor < 0 ? 4 : floor
  const { scene } = useModel(personUrl(who, high))
  const rig = useMemo(() => {
    const o = clone(scene); const ms = new Map<THREE.Material, THREE.Material>()
    o.traverse((n) => { const m = n as THREE.SkinnedMesh; if (m.isMesh) { const s = m.material as THREE.MeshStandardMaterial; if (!ms.has(s)) ms.set(s, materialFor(s, zone, who, tint)); m.material = ms.get(s)!; m.castShadow = m.receiveShadow = true } })
    return new Rig(o, HEIGHT[who])
  }, [scene]) // eslint-disable-line react-hooks/exhaustive-deps
  const own = useRef<THREE.Group>(null), seed = useMemo(() => Math.abs(Math.sin(pos[0] * 12.9 + pos[2] * 78.2)) * 40, []) // eslint-disable-line react-hooks/exhaustive-deps
  useTick((time, dt) => {
    const t = time + seed; rig.reset()
    // everyone breathes, blinks and speaks on their own clock
    rig.torso.x += Math.sin(t * 1.45) * 0.012; const bl = (t * 0.27 + seed) % 1; rig.face.blink = bl < 0.045 ? Math.sin((bl / 0.045) * Math.PI) : 0
    const sp = Math.max(0, Math.sin(t * 0.55 + seed)) > 0.35 ? talk : 0; rig.face.talk = sp * Math.max(0, noise(t * 3.4, seed)) * 0.9; rig.face.smile = 0.55 + 0.22 * Math.sin(t * 0.3)
    act(rig, t, dt); rig.solve()
  })
  const fig = <group scale={size}><primitive object={rig.root} /></group>
  return (
    <group ref={holder ?? own} position={pos} rotation-y={rot}>
      {id ? <Tap id={id} sfx={sfx} y={0.42} mark={mark ? 0.36 : undefined} follow={rig.head} hop={false} onTap={onTap}>{fig}</Tap> : fig}
    </group>
  )
}

const { sin, cos, PI, max, abs } = Math
export const smooth = (x: number) => { const k = Math.min(1, max(0, x)); return k * k * (3 - 2 * k) }
/** Everyday movement shared by several floors. Everything scales with the figure, feet stay planted. */
export const acts = {
  stand: ((r, t) => {
    const k = r.k, sway = sin(t * 0.42); r.pelvis.position.x = sway * 0.028 * k; r.pelvis.position.y -= 0.012 * k + abs(sway) * 0.006; r.pelvis.rotation.z = -sway * 0.03; r.torso.z = sway * 0.045; r.torso.y = sin(t * 0.31) * 0.09; r.look.y = noise(t * 0.45, 1) * 0.35; r.look.x = noise(t * 0.3, 5) * 0.08
    r.foot(0, [0.105 * k, r.ankle, 0.02]); r.foot(1, [-0.105 * k, r.ankle, -0.03]); r.arm(0, 0.05 + sin(t * 0.9) * 0.03, 0.13, 0.25); r.arm(1, 0.03 + sin(t * 0.8) * 0.03, 0.13, 0.28)
  }) as Act,
  explain: ((r, t) => { acts.stand(r, t, 0); const k = r.k, g = (o: number) => noise(t * 1.1, o); r.hand(0, [0.20 * k + g(1) * 0.05, (1.05 + g(2) * 0.09) * k, 0.33 * k], [0, 0.8, 0.5]); r.hand(1, [-0.20 * k + g(3) * 0.05, (1.03 + g(4) * 0.10) * k, 0.32 * k], [0, 0.8, 0.5]); r.grip = [0.15, 0.15] }) as Act,
  clap: ((r, t) => { acts.stand(r, t, 0); const k = r.k, on = sin(t * 0.5) > -0.2, w = (0.035 + (on ? max(0, sin(t * 10)) * 0.13 : 0.06)) * k; r.hand(0, [w, 1.18 * k, 0.33 * k], [-1, 0, 0]); r.hand(1, [-w, 1.18 * k, 0.33 * k], [1, 0, 0]); r.grip = [0.08, 0.08]; r.face.smile = 0.8 }) as Act,
  wave: ((r, t) => { acts.stand(r, t, 0); const k = r.k; r.hand(1, [(-0.34 + sin(t * 6) * 0.07) * k, 1.62 * k, 0.18 * k], [0, 0, 1], [-1, -0.6, -0.2]); r.grip[1] = 0.05; r.face.smile = 0.85 }) as Act,
  /** a walk cycle with heel strike, planted mid-stance and toe-off. speed in metres per second */
  walk: (speed = 1.15, arms = true): Act => (r, t) => {
    const k = r.k, stride = 0.68 * k * Math.sqrt(speed / 1.15), f = speed / (stride * 2), ph = (t * f) % 1
    for (const i of [0, 1]) {
      const u = (ph + i * 0.5) % 1, st = 0.6; let z, y = r.ankle, pitch = 0
      if (u < st) { const q = u / st; z = stride * (0.5 - q) * 1.2; pitch = q < 0.15 ? -0.3 * (1 - q / 0.15) : q > 0.7 ? ((q - 0.7) / 0.3) * 0.75 : 0; y += q > 0.7 ? ((q - 0.7) / 0.3) * 0.085 * k : 0 } else { const q = (u - st) / (1 - st); z = stride * 1.2 * (-0.5 + smooth(q)); y += (sin(q * PI) * 0.07 + (1 - q) * 0.085) * k; pitch = 0.75 * (1 - q) * (1 - q) - 0.3 * q * q }
      r.foot(i, [(i ? -1 : 1) * 0.075 * k, y, z], pitch); if (arms) r.arm(1 - i, sin((u + 0.02) * 2 * PI + PI / 2) * -0.38 * -1 + 0.04, 0.1, 0.3)
    }
    r.pelvis.position.y -= (0.035 + 0.02 * cos(ph * 4 * PI)) * k; r.pelvis.rotation.y = cos(ph * 2 * PI) * -0.07; r.torso.y = cos(ph * 2 * PI) * 0.14; r.torso.x += 0.03
  },
  run: (speed = 2.6): Act => (r, t) => {
    const k = r.k, f = 1.38 / Math.sqrt(k), ph = (t * f) % 1, amp = 0.42 * k * Math.min(1.25, speed / 2.6)
    for (const i of [0, 1]) { const u = (ph + i * 0.5) % 1; let z, y = r.ankle, p = 0; if (u < 0.36) { const q = u / 0.36; z = amp * (0.55 - q * 1.35); p = q > 0.55 ? ((q - 0.55) / 0.45) * 0.9 : -0.1; y += q > 0.55 ? ((q - 0.55) / 0.45) * 0.1 * k : 0 } else { const q = (u - 0.36) / 0.64; z = amp * (-0.8 + 1.35 * smooth(q)); y += (sin(q * PI) * 0.34 * (1 - q * 0.45) + (1 - q) * 0.1) * k; p = 0.9 * (1 - q) + sin(q * PI) * 0.6 - 0.1 * q } r.foot(i, [(i ? -1 : 1) * 0.06 * k, y, z], p); r.arm(1 - i, -cos(u * 2 * PI) * -0.75 + 0.1, 0.14, 1.45 + 0.2 * cos(u * 2 * PI)) }
    r.pelvis.position.y += (-0.05 + 0.045 * sin(ph * 4 * PI + 0.9)) * k; r.pelvis.rotation.y = -cos(ph * 2 * PI) * 0.1; r.torso.set(0.13, cos(ph * 2 * PI) * 0.26, 0); r.look.x = -0.06; r.grip = [0.75, 0.75]
  },
  /** seat = height of the seat surface; feet on the floor, hands where a table would be */
  sit: (seat = 0.475, style: 'cup' | 'talk' | 'rest' | 'book' = 'rest', table = 0.75): Act => (r, t) => {
    const k = r.k, g = (o: number, f = 0.5) => noise(t * f, o); r.pelvis.position.set(0, seat + 0.085 * k, 0.02); r.pelvis.rotation.x = -0.12; r.torso.x = 0.16 + g(2) * 0.03; r.torso.y = g(4) * 0.1; r.look.y = g(6) * 0.3; r.look.x = 0.02 + g(7) * 0.05
    const fy = seat > 0.52 * k ? max(r.ankle, seat - 0.44 * k) : r.ankle; r.foot(0, [0.11 * k, fy, 0.43 * k]); r.foot(1, [-0.10 * k, fy, 0.36 * k])
    const z = 0.36 * k, y = table + 0.045
    if (style === 'rest') { r.hand(0, [0.10, seat + 0.17 * k, 0.33 * k], [0, -1, 0]); r.hand(1, [-0.10, seat + 0.17 * k, 0.33 * k], [0, -1, 0]); r.grip = [0.2, 0.2] }
    if (style === 'talk') { r.torso.x = 0.24; r.hand(0, [0.17, y, z], [0, -1, 0]); r.hand(1, [-0.15 + g(9, 1.3) * 0.05, y + 0.14 + g(8, 1.3) * 0.1, z], [0.2, 0.7, 0.4]); r.grip = [0.25, 0.15] }
    if (style === 'cup') { const c = (t * 0.085) % 1, up = smooth((c - 0.55) / 0.08) * (1 - smooth((c - 0.74) / 0.08)); r.look.x += up * 0.04; r.hand(1, [-0.16 * (1 - up) - 0.055 * up, y + 0.02 + up * (1.46 * k * 0.5 + seat * 0.62 - y + 0.02), z + 0.03 - up * 0.19], [0.9, 0.1, -0.2]); r.hand(0, [0.17, y, z], [0, -1, 0]); r.grip = [0.25, 0.75] }
    if (style === 'book') { r.look.x = 0.34; r.look.y = g(6) * 0.06; r.hand(0, [0.12, seat + 0.36 * k, 0.3 * k], [-0.4, 0.7, -0.5]); r.hand(1, [-0.12, seat + 0.36 * k, 0.3 * k], [0.4, 0.7, -0.5]); r.grip = [0.55, 0.55]; r.face.talk = 0 }
  },
}
/** Point in the figure's space held by a hand (after solve) → writes into an object that is a sibling inside the same person group */
export const hold = (r: Rig, i: number, o: THREE.Object3D | null) => { if (o) r.palmAt(i, o.position) }
