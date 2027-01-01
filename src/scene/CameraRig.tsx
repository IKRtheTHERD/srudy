'use client'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import { isRtl } from '@/lib/i18n'
import { useApp } from '@/lib/store'
import { poseAt, target, update, world, type Pose } from '@/lib/world'

const cur = { shift: 0, up: 0, px: 0, py: 0 }, pose: Pose = { p: [0, 0, 0], l: [0, 0, 0], fov: 40 }
const P = new THREE.Vector3(), L = new THREE.Vector3(), D = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3()
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function CameraRig() {
  const { gl, size } = useThree(), rtl = useApp((s) => isRtl(s.lang))
  useEffect(() => {
    // Drag to look around; vertical touch movement stays with the page scroll
    const el = gl.domElement; el.style.touchAction = 'pan-y'
    let id = -1, x = 0, y = 0
    const d = world.drag
    const down = (e: PointerEvent) => { id = e.pointerId; x = e.clientX; y = e.clientY }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') { cur.px = e.clientX / innerWidth - 0.5; cur.py = e.clientY / innerHeight - 0.5 }
      if (e.pointerId !== id) return
      const k = 2.6 / Math.max(innerWidth, 700)
      d.tYaw = THREE.MathUtils.clamp(d.tYaw + (e.clientX - x) * k, -1.5, 1.5)
      d.tPitch = THREE.MathUtils.clamp(d.tPitch + (e.pointerType === 'mouse' ? (e.clientY - y) * k * 0.7 : 0), -0.4, 0.5)
      x = e.clientX; y = e.clientY
    }
    const up = () => { id = -1 }
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [gl])
  useFrame((s, dt) => {
    const cam = s.camera as THREE.PerspectiveCamera, d = world.drag, k = 1 - Math.exp(-Math.min(dt, 0.1) * 6), aspect = size.width / size.height, portrait = aspect < 0.85
    // one damped clock: pictures, sliding glass, light and sound all follow it
    const gap = target.t - world.t; update(reduced || Math.abs(gap) > 30 ? target.t : world.t + gap * (1 - Math.exp(-Math.min(dt, 0.1) * 7)))
    poseAt(world.t, pose); if (world.still) Object.assign(pose, structuredClone(world.still)); P.fromArray(pose.p); L.fromArray(pose.l)
    d.yaw += (d.tYaw - d.yaw) * k; d.pitch += (d.tPitch - d.pitch) * k
    const ins = world.inside, sway = reduced ? 0 : 0.05, yaw = d.yaw + cur.px * sway, pit = d.pitch + cur.py * sway * 0.6
    // step further back outdoors on narrow screens; indoors open the lens instead
    const far = P.distanceTo(L), back = (1 - ins) * THREE.MathUtils.smoothstep(far, 20, 60); if (portrait) P.sub(L).multiplyScalar(1 + back * 0.55).add(L)
    D.copy(L).sub(P)
    if (ins > 0.5) { D.applyAxisAngle(UP, yaw); X.crossVectors(D, UP).normalize(); D.applyAxisAngle(X, pit); L.copy(P).add(D) }
    else { const q = 1 - ins * 2; D.negate().applyAxisAngle(UP, -yaw * q * 0.8); X.crossVectors(D, UP).normalize(); const el = Math.asin(THREE.MathUtils.clamp(D.y / D.length(), -1, 1)); D.applyAxisAngle(X, -THREE.MathUtils.clamp(pit * q * 0.6, Math.max(-0.35, -el + 0.02), Math.max(0, Math.min(0.5, 1.4 - el)))); P.copy(L).add(D); P.y = Math.max(P.y, 0.9) }
    cam.position.copy(P); cam.lookAt(L); world.cam = [P.x, P.y, P.z]; D.copy(L).sub(P).normalize(); world.look = [D.x, D.y, D.z]
    // make room for the text: beside it on wide screens, above it on phones
    const tx = portrait ? 0 : (rtl ? 1 : -1) * (ins > 0.5 ? 0.11 : 0.09), ty = portrait ? THREE.MathUtils.lerp(0.12, 0.15, ins) : 0
    cur.shift += (tx - cur.shift) * k; cur.up += (ty - cur.up) * k
    cam.fov = portrait ? pose.fov * THREE.MathUtils.lerp(1.1, 1.22, ins) : THREE.MathUtils.clamp(pose.fov * Math.pow(1.6 / aspect, 0.35), 30, 68)
    // depth range follows the altitude: millimetres matter indoors, kilometres from the sky
    cam.near = ins > 0 ? 0.08 : THREE.MathUtils.clamp(far * 0.012, 0.15, 60); cam.far = THREE.MathUtils.clamp(far * 12, 26000, 90000)
    cam.setViewOffset(size.width, size.height, cur.shift * size.width, cur.up * size.height, size.width, size.height)
  }, -1)
  return null
}
