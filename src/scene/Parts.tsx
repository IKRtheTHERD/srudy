'use client'
import { Billboard, Html } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { audio, type Sfx } from '@/lib/audio'
import { dict, isRtl } from '@/lib/i18n'
import { set, useApp } from '@/lib/store'
import { isOpen } from '@/lib/world'
import { Kit } from './kit'
import { materials, ringTex } from './materials'

/** Which floor we are on; -1 is outside, always active */
export const FloorCtx = createContext(-1)
export const useActive = () => { const i = useContext(FloorCtx); return () => i < 0 || isOpen(i) }

/** Like useFrame, but sleeps while its floor is closed. */
export function useTick(fn: (t: number, dt: number) => void) {
  const on = useActive()
  useFrame((s, dt) => { if (on()) fn(s.clock.elapsedTime, Math.min(dt, 0.05)) })
}

/** Renders a merged Kit. `build` must be a stable module-level function or memoised. */
export function Made({ build, shadow = true }: { build: (k: Kit) => void; shadow?: boolean }) {
  const parts = useMemo(() => { const k = new Kit(); build(k); return k.build() }, [build])
  useEffect(() => () => parts.forEach((p) => p.geo.dispose()), [parts])
  const m = materials()
  return <>{parts.map((p) => <mesh key={p.mat} geometry={p.geo} material={m[p.mat]} castShadow={shadow && p.mat !== 'glow'} receiveShadow={p.mat !== 'glow'} />)}</>
}

/** Keeps speech bubbles inside the screen on phones */
const inView = (o: THREE.Object3D, cam: THREE.Camera, size: { width: number; height: number }) => {
  v.setFromMatrixPosition(o.matrixWorld).project(cam)
  return [THREE.MathUtils.clamp((v.x / 2 + 0.5) * size.width, 118, size.width - 118), Math.max(130, (0.5 - v.y / 2) * size.height)]
}
function Bubble({ id, y }: { id: string; y: number }) {
  const lang = useApp((s) => s.lang)
  return (
    <Html position={[0, y, 0]} center calculatePosition={inView} zIndexRange={[8, 0]} style={{ pointerEvents: 'none' }}>
      <p className="bubble" dir={isRtl(lang) ? 'rtl' : 'ltr'} lang={lang} role="status">{dict[lang].say[id]}</p>
    </Html>
  )
}

let ring: THREE.Texture | null = null
const area = new THREE.SphereGeometry(0.62, 8, 6), unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), v = new THREE.Vector3()
let timer: ReturnType<typeof setTimeout>
/** Makes anything clickable: hover cursor, hop, sound and a speech bubble. */
export function Tap({ id, say = id, sfx = 'pop', y = 2, mark, follow, hop = true, at, onTap, children }: { id: string; say?: string; sfx?: Sfx; y?: number; mark?: number; follow?: THREE.Object3D; hop?: boolean; at?: [number, number, number]; onTap?: () => void; children: ReactNode }) {
  const g = useRef<THREE.Group>(null!), m = useRef<THREE.Mesh>(null), tag = useRef<THREE.Group>(null!), hit = useRef(-9)
  const open = useApp((s) => s.bubble === id)
  const on = useActive()
  const camera = useThree((s) => s.camera)
  useTick((t) => {
    const e = t - hit.current
    if (hit.current === -1) hit.current = t
    if (hop) { const k = e < 0.5 ? Math.sin(e * Math.PI * 2) : 0; g.current.scale.set(1 - k * 0.07, 1 + k * 0.1, 1 - k * 0.07) }
    if (follow) { follow.getWorldPosition(tag.current.position); g.current.worldToLocal(tag.current.position) }
    if (m.current) { const p = 1 + Math.sin(t * 3 + y * 5) * 0.14, far = THREE.MathUtils.clamp(m.current.getWorldPosition(v).distanceTo(camera.position) / 26, 1, 2); m.current.scale.setScalar(p * far) }
  })
  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (!on() || e.delta > 8) return
    e.stopPropagation()
    hit.current = -1
    audio.sfx(sfx); onTap?.()
    set({ bubble: id, touched: true })
    clearTimeout(timer); timer = setTimeout(() => set({ bubble: null }), 3200)
  }
  return (
    <group ref={g} onClick={tap}
      onPointerOver={(e) => { if (on()) { e.stopPropagation(); document.body.style.cursor = 'pointer' } }}
      onPointerOut={() => { document.body.style.cursor = '' }}>
      {children}
      <group ref={tag} position={at}>
        {follow && <mesh geometry={area} material={unseen} position-y={-0.3} />}
        {mark !== undefined && !open && (
        <Billboard position={[0, mark, 0]}><mesh ref={m} renderOrder={5}><planeGeometry args={[0.36, 0.36]} /><meshBasicMaterial map={(ring ??= ringTex())} transparent depthWrite={false} toneMapped={false} /></mesh></Billboard>
      )}
      {open && <Bubble id={say} y={y} />}</group>
    </group>
  )
}
