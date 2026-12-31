'use client'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import * as THREE from 'three'
import { isRtl } from '@/lib/i18n'
import { useApp } from '@/lib/store'
import { FH, world } from '@/lib/world'

/** how much further back the camera stands on narrow screens */
export const fit = { k: 1 }
const cur = { shift: 0, up: 0, px: 0, py: 0 }

export function CameraRig() {
  const { gl, size } = useThree()
  const rtl = useApp((s) => isRtl(s.lang))
  useEffect(() => {
    // Drag anywhere on the scene to look around; vertical touch movement stays with the page scroll
    const el = gl.domElement; el.style.touchAction = 'pan-y'
    let id = -1, x = 0, y = 0
    const d = world.drag
    const down = (e: PointerEvent) => { id = e.pointerId; x = e.clientX; y = e.clientY }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') { cur.px = e.clientX / innerWidth - 0.5; cur.py = e.clientY / innerHeight - 0.5 }
      if (e.pointerId !== id) return
      d.tYaw = THREE.MathUtils.clamp(d.tYaw - (e.clientX - x) * 0.005, -0.75, 0.75)
      d.tPitch = THREE.MathUtils.clamp(d.tPitch + (e.pointerType === 'mouse' ? (e.clientY - y) * 0.003 : 0), -0.2, 0.45)
      x = e.clientX; y = e.clientY
    }
    const up = () => { id = -1 }
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [gl])
  useFrame((s, dt) => {
    const cam = s.camera as THREE.PerspectiveCamera, c = world.cam, d = world.drag, k = 1 - Math.exp(-dt * 6)
    const portrait = size.width / size.height < 0.85, aspect = size.width / size.height
    d.yaw += (d.tYaw - d.yaw) * k; d.pitch += (d.tPitch - d.pitch) * k
    const inside = THREE.MathUtils.smoothstep(c.el, 0.12, 0.35)
    fit.k = portrait ? THREE.MathUtils.lerp(1.5, 1.3, inside) : THREE.MathUtils.clamp(1.5 / aspect, 0.94, 1.35)
    const px = d.yaw + cur.px * 0.05, az = c.az + px * (0.4 + inside * 0.6), el = Math.max(-0.14, c.el + d.pitch * inside + cur.py * 0.025), r = c.d * fit.k
    cam.position.set(c.x + Math.sin(az) * Math.cos(el) * r, c.y + Math.sin(el) * r, c.z + Math.cos(az) * Math.cos(el) * r)
    cam.lookAt(c.x, c.y, c.z)
    // Make room for the text: beside it on wide screens, above it on phones
    const tx = portrait ? 0 : (rtl ? 1 : -1) * 0.13, ty = portrait ? THREE.MathUtils.lerp(0.13, 0.16, inside) : THREE.MathUtils.lerp(-0.075, 0, inside)
    cur.shift += (tx - cur.shift) * k; cur.up += (ty - cur.up) * k
    cam.fov = portrait ? 34 : 28; cam.near = 1; cam.far = 600
    cam.setViewOffset(size.width, size.height, cur.shift * size.width, cur.up * size.height, size.width, size.height)
  })
  return null
}
export const floorY = (i: number) => i * FH
