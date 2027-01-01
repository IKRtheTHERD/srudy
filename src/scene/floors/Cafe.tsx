'use client'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { acts, Person, smooth, type Act } from '../Person'
import { Tap, useTick } from '../Parts'
import { Bit, Contact, inHand, useRoute } from './shared'

const { sin, PI } = Math
const cupG = new THREE.LatheGeometry([[0, 0], [0.024, 0], [0.027, 0.006], [0.04, 0.05], [0.041, 0.066], [0.038, 0.066], [0.036, 0.052], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 24)
const jugG = new THREE.LatheGeometry([[0, 0], [0.04, 0], [0.042, 0.02], [0.033, 0.07], [0.036, 0.095], [0.033, 0.095], [0.03, 0.07], [0, 0.065]].map(([x, y]) => new THREE.Vector2(x, y)), 24)

function Steam({ at }: { at: [number, number, number] }) {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(0.,position.y,0.,1.); p.x+=position.x; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 u; uniform float t; float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ float w=n(vec2(u.x*3.+n(vec2(u.y*2.-t*.5,1.))*1.6,u.y*3.5-t*.9)); float a=w*smoothstep(.5,.1,abs(u.x-.5))*smoothstep(0.,.15,u.y)*smoothstep(1.,.3,u.y)*.34; gl_FragColor=vec4(vec3(.95),a); }' }), [])
  useTick((t) => { m.uniforms.t.value = t })
  return <mesh material={m} position={at}><planeGeometry args={[0.16, 0.34]} /></mesh>
}

function Barista() {
  const jug = useRef<THREE.Group>(null), cup = useRef<THREE.Group>(null)
  const act: Act = (r, t) => {
    // steam the milk, then pour, in an unhurried loop
    acts.stand(r, t, 0); const c = (t * 0.07) % 1, pour = smooth((c - 0.5) / 0.08) * (1 - smooth((c - 0.86) / 0.08)), w = sin(t * 2.1) * 0.008
    r.torso.x += 0.15; r.look.x = 0.24; r.look.y = -0.05 + pour * 0.1
    r.hand(1, [-0.14 + pour * 0.1, 1.2 + pour * 0.06 + w, 0.47 - pour * 0.03], [1, 0.05, 0]); r.hand(0, [0.16 - pour * 0.06, 1.19 - pour * 0.03 - w, 0.45], [-1, 0.05, 0]); r.grip = [0.75, 0.8]
  }
  return (
    <group position={[7.4, 0, -6.95]} rotation-y={-PI / 2}>
      <Person who="barista" id="barista" mark act={(r, t, dt) => { act(r, t, dt); r.solve(); inHand(r, 1, jug.current); inHand(r, 0, cup.current); const c = (t * 0.07) % 1, p = smooth((c - 0.5) / 0.08) * (1 - smooth((c - 0.86) / 0.08)); if (jug.current) { jug.current.position.y -= 0.045; jug.current.rotation.z = -p * 0.9 } if (cup.current) cup.current.position.y -= 0.03 }} />
      <group ref={jug}><Bit m="steel" geo={jugG} /></group><group ref={cup}><Bit m="ceramic" geo={cupG} /></group><Contact />
    </group>
  )
}
/** A cup that follows the drinking hand of a seated guest */
function Guest({ pos, rot, who, seat = 0.475, table = 0.75, style = 'cup', ...p }: { pos: [number, number, number]; rot: number; who: Parameters<typeof Person>[0]['who']; seat?: number; table?: number; style?: 'cup' | 'talk' } & Partial<Parameters<typeof Person>[0]>) {
  const cup = useRef<THREE.Group>(null), act = useMemo(() => acts.sit(seat, style, table), [seat, style, table])
  return (
    <group position={pos} rotation-y={rot}>
      <Person who={who} {...p} act={(r, t, dt) => { act(r, t, dt); if (style === 'cup') { r.solve(); inHand(r, 1, cup.current); if (cup.current) cup.current.position.y -= 0.035 } }} />
      {style === 'cup' && <group ref={cup}><Bit m="ceramic" geo={cupG} /></group>}<Contact size={[0.8, 0.9]} at={[0, 0.15]} />
    </group>
  )
}
function Waiter() {
  const g = useRoute([[-2.95, 2.8], [-2.9, -2.5], [-2.85, -8], [-2.7, -13.5], [-1.2, -15.6], [0.2, -14.9], [0.35, -11], [0.3, -6.5], [0.35, -2.6], [-0.6, 1.2], [-1.9, 3.5]], 0.82, true, 0, 7), tray = useRef<THREE.Group>(null), walk = useMemo(() => acts.walk(0.82, false), [])
  return (
    <group ref={g}>
      <Person who="host" id="waiter" act={(r, t, dt) => { walk(r, t, dt); r.hand(0, [0.13, 1.0, 0.33], [0, 1, 0.1]); r.hand(1, [-0.13, 1.0, 0.33], [0, 1, 0.1]); r.grip = [0.15, 0.15]; r.solve(); if (tray.current) tray.current.position.set(0, 1.035, 0.37) }} />
      <group ref={tray}><Bit m="walnut"><cylinderGeometry args={[0.19, 0.185, 0.016, 40]} /></Bit>{[[-0.07, 0.03], [0.07, -0.02], [0.0, -0.1]].map(([x, z], i) => <Bit key={i} m="ceramic" geo={cupG} position={[x, 0.008, z]} />)}</group><Contact />
    </group>
  )
}
function Reader() {
  const book = useRef<THREE.Group>(null), act = useMemo(() => acts.sit(0.5, 'book'), [])
  return (
    <group position={[-8.15, 0, -19.3]} rotation-y={PI / 2}>
      <Person who="shilan" id="reader" mark act={(r, t, dt) => { act(r, t, dt); r.solve(); if (book.current) book.current.position.set(0, 0.5 + 0.37, 0.33) }} />
      <group ref={book} rotation-x={-0.95}>{[-1, 1].map((s) => <group key={s} rotation-z={s * 0.16}><Bit m="book2" position={[s * 0.075, -0.006, 0]}><boxGeometry args={[0.15, 0.005, 0.21]} /></Bit><Bit m="cream" position={[s * 0.072, 0.003, 0]}><boxGeometry args={[0.14, 0.014, 0.2]} /></Bit></group>)}</group><Contact size={[0.8, 0.9]} at={[0, 0.2]} />
    </group>
  )
}
export default function Cafe() {
  return (
    <>
      <Barista />
      <Tap id="machine" sfx="hiss" y={0.5} mark={0.42} at={[6.4, 1.35, -6.2]} hop={false}><mesh position={[6.4, 1.3, -5.8]} visible={false}><boxGeometry args={[0.7, 0.6, 1.3]} /></mesh><Steam at={[6.95, 1.36, -5.35]} /></Tap>
      <Guest who="mona" pos={[1.16, 0, -9.2]} rot={PI / 2} style="talk" talk={1} />
      <Guest who="lana" id="friends" mark pos={[2.64, 0, -9.2]} rot={-PI / 2} talk={0.8} />
      <Guest who="aram" pos={[-9.05, 0, 0.6]} rot={PI / 2} seat={0.5} tint={{ 1: '#7f8a72' }} /><Guest who="karwan" pos={[-7.48, 0, 0.6]} rot={-PI / 2} style="talk" talk={1} />
      <Guest who="baba" pos={[-1.3, 0, -7.64]} rot={0} />
      <Reader /><Waiter />
    </>
  )
}
