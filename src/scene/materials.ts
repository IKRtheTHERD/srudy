import * as THREE from 'three'
import { icons } from '@/lib/icons'
import type { FloorId } from '@/lib/config'
import type { Mat } from './kit'

// Small seeded random so the scene looks the same on every visit
export const rng = (s: number) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0), ((s ^ (s >>> 13)) >>> 0) / 4294967296)

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, repeat = true) {
  const el = document.createElement('canvas'); el.width = w; el.height = h
  draw(el.getContext('2d')!, rng(w * 7 + h))
  const t = new THREE.CanvasTexture(el)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}
const speckle = (g: CanvasRenderingContext2D, r: () => number, n: number, w: number, h: number, a: number, max = 3) => {
  for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${a * r()})`; const s = 0.5 + r() * max; g.fillRect(r() * w, r() * h, s, s) }
}
const tiles = (tone: number, spread: number) => canvas(512, 512, (g, r) => {
  // Large rectangular cladding slabs with cloudy veins, like the real facade
  for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) {
    const v = tone + (r() - 0.5) * spread, X = x * 256 + (y % 2) * 128
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(X, y * 128, 256, 128)
    for (let i = 0; i < 7; i++) {
      const cx = X + r() * 256, cy = y * 128 + r() * 128, R = 20 + r() * 50, gr = g.createRadialGradient(cx, cy, 0, cx, cy, R)
      gr.addColorStop(0, `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},.13)`); gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.save(); g.beginPath(); g.rect(X, y * 128, 256, 128); g.clip(); g.fillStyle = gr; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.restore()
    }
    g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = 2; g.strokeRect(X, y * 128, 256, 128)
  }
  speckle(g, r, 9000, 512, 512, 0.1)
})

let mats: Record<Mat, THREE.Material> | null = null
export let glassMat: THREE.MeshStandardMaterial
export function materials() {
  if (mats) return mats
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, ...o })
  const wood = canvas(512, 512, (g, r) => {
    for (let i = 0; i < 8; i++) for (let j = -1; j < 3; j++) {
      const v = 205 + r() * 50, x = i * 64, y = j * 256 + (i * 97) % 256
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 64, 256)
      for (let q = 0; q < 9; q++) { g.strokeStyle = `rgba(0,0,0,${r() * 0.09})`; g.beginPath(); const a = x + r() * 64; g.moveTo(a, y); g.bezierCurveTo(a + 5, y + 80, a - 5, y + 160, a + 2, y + 256); g.stroke() }
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.strokeRect(x, y, 64, 256)
    }
  })
  const paver = canvas(256, 256, (g, r) => {
    g.fillStyle = '#999'; g.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = 205 + r() * 50; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 64 + (y % 2) * 32 + 1, y * 32 + 1, 62, 30) }
    speckle(g, r, 2500, 256, 256, 0.12)
  })
  const noise = (lo: number, a: number) => canvas(256, 256, (g, r) => { g.fillStyle = `rgb(${lo},${lo},${lo})`; g.fillRect(0, 0, 256, 256); speckle(g, r, 14000, 256, 256, a, 2) })
  // Night view through the windows: warm light, pendant lamps and a few people moving about
  const windows = canvas(1024, 256, (g, r) => {
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffe2ab'); gr.addColorStop(1, '#c97b34'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256)
    for (let i = 0; i < 12; i++) { const x = r() * 1024, y = 60 + r() * 30, k = g.createRadialGradient(x, y, 0, x, y, 70); k.addColorStop(0, 'rgba(255,250,225,.95)'); k.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = k; g.fillRect(x - 70, y - 70, 140, 140) }
    g.fillStyle = 'rgba(70,34,12,.6)'
    for (let i = 0; i < 13; i++) { const x = 30 + r() * 960, s = 0.75 + r() * 0.35; g.beginPath(); g.arc(x, 150 - 20 * s, 11 * s, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 14 * s, 150 - 6 * s, 28 * s, 130, 12); g.fill() }
  })
  glassMat = std({ color: '#ffffff', metalness: 0.75, roughness: 0.13, envMapIntensity: 1.5, emissive: '#ffffff', emissiveMap: windows, emissiveIntensity: 0 })
  mats = {
    matte: std({}), gloss: std({ roughness: 0.28 }), metal: std({ metalness: 0.85, roughness: 0.3 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    slate: std({ map: tiles(205, 60), roughness: 0.6 }), stone: std({ map: tiles(222, 34), roughness: 0.75 }),
    plaster: std({ map: noise(244, 0.07), roughness: 0.95 }), wood: std({ map: wood, roughness: 0.55 }),
    paver: std({ map: paver, roughness: 0.95 }), asphalt: std({ map: noise(236, 0.16), roughness: 1 }), grass: std({ map: noise(225, 0.3), roughness: 1 }),
    glass: glassMat,
  }
  return mats
}

export const GOLD = '#f5a81c', GREEN = '#46c23c', INK = '#22262e'

function icon(g: CanvasRenderingContext2D, id: FloorId, x: number, y: number, s: number, w = 3.2) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = '#ffffff'; g.stroke(new Path2D(icons[id].w)); g.strokeStyle = '#5be04e'; g.stroke(new Path2D(icons[id].g)); g.restore()
}
const signName: Record<FloorId, string> = { cafe: 'CAFÉ', gym: 'GYM', gymnastic: 'GYMNASTIC', playground: 'PLAY GROUND' }
export const floorSign = (id: FloorId) => canvas(512, 640, (g) => {
  g.fillStyle = '#232a3a'; g.fillRect(0, 0, 512, 640)
  icon(g, id, 106, 50, 4.7)
  const slant = (y: number, x0: number, x1: number, h: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(x0 + 34, y); g.lineTo(x1 + 34, y); g.lineTo(x1, y + h); g.lineTo(x0, y + h); g.fill() }
  slant(420, 110, 385, 66, '#161b27'); slant(500, 70, 400, 90, '#161b27')
  slant(420, 420, 440, 82, GOLD); slant(504, 26, 46, 86, GOLD)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = '#fff'; g.font = '500 40px "Outfit Variable", sans-serif'; g.fillText('Happy Land', 266, 455)
  g.fillStyle = '#5be04e'; g.font = `600 ${id === 'playground' ? 46 : 54}px "Outfit Variable", sans-serif`; g.fillText(signName[id], 256, 548)
}, false)
export const logoSign = () => canvas(768, 512, (g) => {
  g.clearRect(0, 0, 768, 512); g.save(); g.translate(350, 250); g.rotate(-0.1)
  g.textAlign = 'center'; g.fillStyle = '#ffb52e'; g.strokeStyle = '#ffb52e'; g.lineWidth = 5; g.font = '270px Yellowtail, cursive'; g.fillText('Happy', 0, 40); g.strokeText('Happy', 0, 40); g.restore()
  g.save(); g.translate(600, 40); g.scale(4.2, 4.2); g.fillStyle = '#54d248'; g.fill(new Path2D('M4 22C2 8 12 1 30 1c0 14-8 24-20 24z')); g.fill(new Path2D('M0 26c0-7-4-12-9-14 0 8 3 13 9 14z')); g.restore()
  g.fillStyle = '#1c2230'; g.beginPath(); g.moveTo(190, 366); g.lineTo(590, 366); g.lineTo(566, 456); g.lineTo(166, 456); g.fill()
  g.fillStyle = GOLD; g.fillRect(166, 452, 402, 12)
  g.fillStyle = '#5be04e'; g.font = '600 66px "Outfit Variable", sans-serif'; g.textAlign = 'center'; g.letterSpacing = '34px'; g.fillText('LAND', 394, 434)
}, false)
export const neon = (id: FloorId) => canvas(512, 512, (g) => { g.shadowBlur = 26; g.shadowColor = '#8effa0'; icon(g, id, 64, 64, 6, 2.6) }, false)
export const ringTex = () => canvas(128, 128, (g) => {
  g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.stroke()
  g.fillStyle = GOLD; g.beginPath(); g.arc(64, 64, 22, 0, 7); g.fill()
}, false)
