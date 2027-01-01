// node tools/pack.mjs <in.glb> <out.glb> [--tex 1024] [--ratio .6] [--bare]   Quantise, meshopt-compress and convert textures to WebP
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, quantize, reorder, resample, simplify, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'node:fs'
const [, , src, dst, ...a] = process.argv, opt = (n, d) => (a.includes(n) ? +a[a.indexOf(n) + 1] : d)
await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read(src), root = doc.getRoot(); doc.setLogger({ debug() {}, info() {}, warn() {}, error: console.error })
if (a.includes('--bare')) for (const m of root.listMaterials()) { m.setBaseColorTexture(null).setNormalTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null) }
await doc.transform(dedup({ keepUniqueNames: true }), weld(), prune({ keepAttributes: true, keepLeaves: true }))
const r = opt('--ratio', 1); if (r < 1) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: r, error: 0.004 }))
// People: skin lying just under the hair cards is marked as scalp (_part -1, so the edge blends without crossing the clothing codes), so no bare patches show between strands
if (a.includes('--scalp')) {
  const prims = root.listMeshes().flatMap((m) => m.listPrimitives()), hair = prims.find((p) => p.getMaterial()?.getName() === 'hair'), cell = 0.014, grid = new Set(), key = (x, y, z) => `${x},${y},${z}`, v = []
  const scarf = prims.some((p) => p.getAttribute('_PART')?.getArray().some((n) => Math.round(n) === 4)) // brows and lashes are the only cards then
  if (hair && !scarf) {
    const hp = hair.getAttribute('POSITION'); let top = -1e9; for (let i = 0; i < hp.getCount(); i++) { hp.getElement(i, v); top = Math.max(top, v[1]); grid.add(key(...v.map((n) => Math.round(n / cell)))) }
    let n = 0; for (const p of prims) { const part = p.getAttribute('_PART'), pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'); if (p === hair || !part) continue; const arr = Float32Array.from(part.getArray()), q = []
      for (let i = 0; i < pos.getCount(); i++) { if (Math.round(part.getScalar(i)) !== 0) continue; pos.getElement(i, v); nor.getElement(i, q); if (v[1] < top - 0.24) continue
        // only the crown, sides and back: the face looks forward (+z) below the hairline
        if (q[2] > 0.3 && v[1] < top - 0.055) continue
        const c = v.map((n) => Math.round(n / cell)); let hit = 0; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (grid.has(key(c[0] + x, c[1] + y, c[2] + z))) hit++
        if (hit > 2) { arr[i] = -1; n++ } }
      part.setArray(arr) }
    console.log('scalp', n)
  }
}
const t = opt('--tex', 0); if (t) { await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /baseColor/, resize: [t, t], quality: 84 }), textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^(?!baseColor).*/, resize: [t * 0.67 | 0, t * 0.67 | 0], quality: 82 })) }
await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 15, quantizeTexcoord: 15, quantizeNormal: 10, quantizeWeight: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 15, quantizeTexcoord: 15 }))
await io.write(dst, doc); console.log(dst.split('/').pop(), (fs.statSync(dst).size / 1024 | 0) + ' KB')
