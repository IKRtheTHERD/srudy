import * as THREE from 'three'
import { icons } from '@/lib/icons'
import type { FloorId } from '@/lib/config'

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

