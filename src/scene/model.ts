import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { GLTFLoader } from 'three-stdlib'

/** Embedded pictures go through <img> instead of fetch(blob:), which strict hosting policies refuse */
const viaImg = (l: GLTFLoader) => { l.register((p) => { (p as unknown as { textureLoader: THREE.Loader }).textureLoader = new THREE.TextureLoader(l.manager); return { name: 'pictures-via-img' } as object }) }
export const useModel = (url: string) => useGLTF(url, false, true, viaImg as never)
useModel.preload = (url: string) => useGLTF.preload(url, false, true, viaImg as never)
