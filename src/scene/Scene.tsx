'use client'
import { audio } from '@/lib/audio'
import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode, type ToneMappingEffect } from 'postprocessing'
import { Suspense, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { dict } from '@/lib/i18n'
import { set, useApp } from '@/lib/store'
import { target, world } from '@/lib/world'
import { Shell, Storey, Street } from './Building'
import { CameraRig } from './CameraRig'
import Cafe from './floors/Cafe'
import Gym from './floors/Gym'
import Gymnastic from './floors/Gymnastic'
import Playground from './floors/Playground'
import { light, loading, progress, zones } from './gi'
import { Sky } from './Sky'
import { Ground, Marker, Neighbours, Terrain } from './Terrain'

const rooms = [Cafe, Gym, Gymnastic, Playground]
/** ?only=2 loads a single floor: used by the image checks */
const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('only'), only = q === null ? -1 : +q, ao = typeof location === 'undefined' || !location.search.includes('noao')
/** The first view opens as soon as the city, map and building are in; the floors stream in behind it, nearest first */
function Loaded({ on }: { on: () => void }) { useEffect(on, [on]); return null }
function World() {
  const [stage, setStage] = useState(0), [built, setBuilt] = useState(false), lang = useApp((s) => s.lang), d = dict[lang], { gl, scene, camera } = useThree()
  useEffect(() => { if (location.search.includes('stats')) Object.assign(window, { __info: gl.info, __world: world, __target: target, __scene: scene, __cam: camera, __light: light, __zones: zones, __audio: audio }) }, [gl, scene, camera])
  useEffect(() => {
    if (!built) return
    let id = 0, n = 0, t0 = performance.now()
    const go = () => { const idle = progress.done >= progress.total; if ((idle && ++n > 4) || performance.now() - t0 > 20000) { set({ ready: true }); setStage((v) => Math.max(v, 3)) } else id = requestAnimationFrame(go) }
    gl.compileAsync(scene, camera).catch(() => {}).then(() => { id = requestAnimationFrame(go) })
    return () => cancelAnimationFrame(id)
  }, [built, gl, scene, camera])
  const [need, setNeed] = useState(0)
  useFrame(() => { const k = Math.floor((target.t - 20) / 16), bit = k >= 0 && k < 4 ? 1 << k : 0; if ((need | bit) !== need) setNeed(need | bit) })
  const next = useRef(() => setBuilt(true)).current, up = (k: number) => () => setStage((s) => Math.max(s, k))
  const a = useRef([up(4), up(5), up(6), up(7)]).current
  return (
    <>
      <Suspense fallback={null}><Terrain /><Ground /><Marker label={d.brand} place={d.city} /><Suspense fallback={null}><Neighbours /><Shell /><Street /><Loaded on={next} /></Suspense></Suspense>
      {rooms.map((R, i) => (only < 0 ? stage >= 3 + i || (need >> i) & 1 : only === i) && <Suspense key={i} fallback={null}><Storey i={i}><Suspense fallback={null}><R /></Suspense></Storey><Loaded on={a[i]} /></Suspense>)}
    </>
  )
}
/** The composer takes its exposure from the same value as the renderer */
function Post() {
  const aoRef = useRef<{ configuration: { aoRadius: number; intensity: number; distanceFalloff: number } }>(null), tone = useRef<ToneMappingEffect>(null)
  useFrame(() => { const c = aoRef.current?.configuration; if (c) { c.aoRadius = world.inside > 0.5 ? 0.55 : 1.6; c.intensity = world.t < 15 ? 0 : world.inside > 0.5 ? 2.2 : 1.9 } })
  return (
    <EffectComposer multisampling={0}>
      {ao && <N8AO ref={aoRef as never} aoRadius={0.6} distanceFalloff={0.5} intensity={2} color="#140d10" halfRes quality="medium" />}
      <Bloom luminanceThreshold={2.2} luminanceSmoothing={0.4} intensity={0.22} mipmapBlur radius={0.6} />
      <ToneMapping ref={tone as never} mode={ToneMappingMode.NEUTRAL} />
      <Vignette offset={0.3} darkness={0.34} />
      <SMAA />
    </EffectComposer>
  )
}
export default function Scene() {
  const high = useApp((s) => s.quality === 'high')
  return (
    <Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={high ? [1, 1.75] : [1, 1.4]} camera={{ fov: 38, position: [0, 4000, -9000], near: 10, far: 90000 }}
      gl={{ antialias: !high, powerPreference: 'high-performance', toneMapping: high ? THREE.NoToneMapping : THREE.NeutralToneMapping, toneMappingExposure: 0.62 }} key={high ? 'h' : 'l'} aria-hidden="true">
      <PerformanceMonitor bounds={() => [24, 60]} flipflops={2} onDecline={() => { if (document.visibilityState === 'visible' && useApp.getState().ready && !new URLSearchParams(location.search).has('hq')) set({ quality: 'low' }) }} />
      <CameraRig /><Sky /><World />{high && <Post />}
    </Canvas>
  )
}
void loading
