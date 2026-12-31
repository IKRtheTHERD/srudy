'use client'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useApp } from '@/lib/store'
import { FH, world } from '@/lib/world'
import { glassMat, rng } from './materials'
import { fit } from './CameraRig'

type Mood = { top: string; mid: string; low: string; sun: string; si: number; sp: [number, number, number]; sky: string; gnd: string; hi: number; near: number; far: number; night: number }
/** Light and weather for each stop of the journey */
export const moods: Mood[] = [
  { top: '#2f6fc4', mid: '#8fbfe6', low: '#ffd9b0', sun: '#ffe7c8', si: 3, sp: [-16, 13, 24], sky: '#cfe4ff', gnd: '#a9a096', hi: 1.3, near: 80, far: 210, night: 0 },
  { top: '#86b9e0', mid: '#f4dcbc', low: '#fbe7cf', sun: '#ffe0b0', si: 2.9, sp: [-14, 24, 18], sky: '#fff4e6', gnd: '#c9ad90', hi: 1.3, near: 46, far: 88, night: 0 },
  { top: '#173a46', mid: '#2a6a6c', low: '#3f8f86', sun: '#ffe9c9', si: 2.9, sp: [-10, 24, 17], sky: '#cdf3e6', gnd: '#5b7f78', hi: 1.7, near: 46, far: 82, night: 0.25 },
  { top: '#4a8fe0', mid: '#a9d3fa', low: '#e2f2ff', sun: '#fff6e2', si: 3.1, sp: [-15, 26, 14], sky: '#eaf5ff', gnd: '#a9b8cc', hi: 1.35, near: 46, far: 84, night: 0 },
  { top: '#ff9f86', mid: '#ffc7a6', low: '#ffe3c2', sun: '#ffe4b8', si: 3.1, sp: [-15, 24, 17], sky: '#fff0ea', gnd: '#d9a08c', hi: 1.35, near: 46, far: 84, night: 0 },
  { top: '#070c24', mid: '#1c2654', low: '#5a4a78', sun: '#9fb6ff', si: 0.9, sp: [18, 26, 20], sky: '#6f86d8', gnd: '#2a2438', hi: 0.75, near: 75, far: 200, night: 1 },
]
const C = (h: string) => new THREE.Color(h)
const pre = moods.map((m) => ({ ...m, top: C(m.top), mid: C(m.mid), low: C(m.low), sun: C(m.sun), sky: C(m.sky), gnd: C(m.gnd), sp: new THREE.Vector3(...m.sp) }))
export const night = { v: 0 }
export const haze = { c: new THREE.Color(), inside: 0 }

const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: C('#fff') }, mid: { value: C('#fff') }, low: { value: C('#fff') }, sun: { value: C('#fff') }, dir: { value: new THREE.Vector3(0, 0, 1) }, night: { value: 0 }, k: { value: 1 } },
  vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 top,mid,low,sun,dir; uniform float night,k; varying vec3 d;
    float h(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453); }
    void main(){ vec3 n=normalize(d); float y=n.y; vec3 c=mix(low,mid,smoothstep(-.02,.2,y)); c=mix(c,top,smoothstep(.12,.75,y));
      float s=max(dot(n,normalize(dir)),0.); c+=sun*(pow(s,9.)*.22+pow(s,180.)*.7)*(1.-night*.75);
      vec3 g=n*150.,q=floor(g); float st=step(.9945,h(q))*smoothstep(.3,.05,length(fract(g)-.5))*smoothstep(.05,.4,y)*night; c+=st*vec3(.9,.95,1.)*(.4+.6*h(q+3.));
      gl_FragColor=vec4(c*k,1.);
      #include <colorspace_fragment>
    }`,
})

/** Soft sky reflections, rendered once from a tiny gradient room */
function useSkyReflections() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(20, 32, 20), m = skyMat()
    m.uniforms.top.value.set('#4a7fc0'); m.uniforms.mid.value.set('#bcd6ee'); m.uniforms.low.value.set('#8d8176'); m.uniforms.sun.value.set('#ffe0b0'); m.uniforms.dir.value.set(-0.6, 0.4, 0.8)
    s.add(new THREE.Mesh(g, m))
    const r = rng(5), cm = new THREE.MeshBasicMaterial({ color: '#ffffff' })
    for (let i = 0; i < 22; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1 + r() * 2, 10, 8), cm); const a = r() * 6.28; b.position.set(Math.cos(a) * 16, 2 + r() * 9, Math.sin(a) * 16); b.scale.set(1.8, 0.5, 1.2); s.add(b) }
    const p = new THREE.PMREMGenerator(gl), rt = p.fromScene(s, 0.02)
    scene.environment = rt.texture; scene.environmentIntensity = 0.45
    return () => { scene.environment = null; rt.dispose(); p.dispose() }
  }, [gl, scene])
}

export function Sky() {
  useSkyReflections()
  const mat = useMemo(skyMat, []), sun = useRef<THREE.DirectionalLight>(null!), hemi = useRef<THREE.HemisphereLight>(null!), dome = useRef<THREE.Mesh>(null!)
  const high = useApp((s) => s.quality === 'high')
  const { scene } = useThree()
  const fog = useMemo(() => new THREE.Fog('#fff', 50, 150), [])
  useEffect(() => { scene.fog = fog; sun.current.target = new THREE.Object3D(); scene.add(sun.current.target) }, [scene, fog])
  useFrame(({ camera }) => {
    const v = world.mood.v, i = Math.min(Math.floor(v), pre.length - 2), f = v - i, a = pre[i], b = pre[i + 1], u = mat.uniforms
    const L = (x: number, y: number) => x + (y - x) * f
    u.top.value.lerpColors(a.top, b.top, f); u.mid.value.lerpColors(a.mid, b.mid, f); u.low.value.lerpColors(a.low, b.low, f); u.sun.value.lerpColors(a.sun, b.sun, f)
    night.v = L(a.night, b.night); u.night.value = Math.max(0, night.v * 1.4 - 0.4)
    fog.color.lerpColors(a.low, b.low, f).lerp(u.mid.value, 0.35); fog.near = L(a.near, b.near) * fit.k; fog.far = L(a.far, b.far) * fit.k
    haze.c.copy(fog.color); haze.inside = Math.min(1, v, 5 - v)
    const y = THREE.MathUtils.clamp(world.cam.y, 3, 16)
    sun.current.position.lerpVectors(a.sp, b.sp, f); u.dir.value.copy(sun.current.position)
    sun.current.position.y += y; sun.current.target.position.set(0, y, 0); sun.current.color.copy(u.sun.value); sun.current.intensity = L(a.si, b.si)
    hemi.current.color.lerpColors(a.sky, b.sky, f); hemi.current.groundColor.lerpColors(a.gnd, b.gnd, f); hemi.current.intensity = L(a.hi, b.hi)
    scene.environmentIntensity = L(1 - a.night * 0.75, 1 - b.night * 0.75) * 0.45
    glassMat.emissiveIntensity = night.v ** 3 * 1.25
    dome.current.position.copy(camera.position)
  })
  return (
    <>
      <mesh ref={dome} material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[260, 32, 20]} /></mesh>
      <hemisphereLight ref={hemi} />
      <directionalLight ref={sun} castShadow shadow-mapSize={high ? [2048, 2048] : [1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.035}
        shadow-camera-left={-21} shadow-camera-right={21} shadow-camera-top={FH * 4 + 1} shadow-camera-bottom={-FH * 4 - 1} shadow-camera-near={1} shadow-camera-far={80} />
    </>
  )
}
