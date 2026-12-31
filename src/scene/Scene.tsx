'use client'
import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useEffect } from 'react'
import * as THREE from 'three'
import { set, useApp } from '@/lib/store'
import { Roof, Storey } from './Building'
import { CameraRig } from './CameraRig'
import Cafe from './floors/Cafe'
import Gym from './floors/Gym'
import Gymnastic from './floors/Gymnastic'
import Playground from './floors/Playground'
import { Sky } from './Sky'
import { Street } from './Street'

function Ready() {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let n = 0, id = 0
    if (location.search.includes('stats')) Object.assign(window, { __info: gl.info })
    const go = () => { if (++n > 3) set({ ready: true }); else id = requestAnimationFrame(go) }
    // Compile everything up front so scrolling never hitches
    gl.compileAsync(scene, camera).catch(() => {}).then(() => { id = requestAnimationFrame(go) })
    return () => cancelAnimationFrame(id)
  }, [gl, scene, camera])
  return null
}

export default function Scene() {
  const high = useApp((s) => s.quality === 'high')
  return (
    <Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={high ? [1, 1.75] : [1, 1.5]} camera={{ fov: 28, position: [18, 4, 36], near: 1, far: 600 }}
      gl={{ antialias: !high, powerPreference: 'high-performance', toneMapping: high ? THREE.NoToneMapping : THREE.NeutralToneMapping, toneMappingExposure: 1.02 }}
      key={high ? 'h' : 'l'} aria-hidden="true">
      <PerformanceMonitor bounds={() => [24, 60]} flipflops={2} onDecline={() => { if (document.visibilityState === 'visible' && !new URLSearchParams(location.search).has('hq')) set({ quality: 'low' }) }} />
      <CameraRig /><Sky /><Street />
      <Storey i={0}><Cafe /></Storey><Storey i={1}><Gym /></Storey><Storey i={2}><Gymnastic /></Storey><Storey i={3}><Playground /></Storey><Roof />
      <Ready />
      {high && (
        <EffectComposer multisampling={0}>
          <N8AO aoRadius={1.1} distanceFalloff={0.6} intensity={2.4} color="#3a2030" halfRes quality="medium" />
          <Bloom luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.55} mipmapBlur radius={0.65} />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          <Vignette offset={0.25} darkness={0.42} />
          <SMAA />
        </EffectComposer>
      )}
    </Canvas>
  )
}
