'use client'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useApp } from '@/lib/store'
import { world } from '@/lib/world'
import { light, SUN, SUN_COLOR, SUN_POWER, zones } from './gi'
import { FH } from './plan'

export const atmos = { uNight: { value: 0 }, uHaze: { value: new THREE.Color() }, uMap: { value: 0 }, uTime: { value: 0 }, uSun: { value: SUN.clone() } }
export const SKY_GLSL = /* glsl */ `
uniform float uNight; uniform vec3 uSun;
vec3 skyColor(vec3 d){
  float h = max(d.y, 0.); vec3 day = mix(vec3(.66,.83,1.02), vec3(.20,.43,.84), pow(h,.52)); day = mix(day, vec3(.13,.29,.62), smoothstep(.35,1.,h));
  float s = max(dot(d,uSun),0.); day += vec3(1.,.82,.55)*(pow(s,7.)*.16 + pow(s,60.)*.30);
  vec3 nt = mix(vec3(.20,.13,.15), vec3(.018,.032,.085), pow(h,.36)); float w = max(dot(normalize(d.xz+1e-5), normalize(vec2(.35,-1.))),0.); nt += vec3(.55,.20,.07)*pow(w,2.5)*exp(-h*9.)*.75;
  return mix(day, nt, uNight);
}`
const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }`

export function Sky() {
  const { gl, scene } = useThree(), high = useApp((s) => s.quality === 'high'), dome = useRef<THREE.Mesh>(null!), sun = useRef<THREE.DirectionalLight>(null!), aim = useMemo(() => new THREE.Object3D(), [])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: atmos,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uTime; ${SKY_GLSL} ${NOISE}
      void main(){ vec3 d = normalize(vD); vec3 c = skyColor(d);
        if(d.y>.015){ vec2 q = d.xz/(d.y+.12); float n = fbm(q*vec2(.9,1.6)+uTime*.004), m = fbm(q*3.1+4.); float k = smoothstep(.50,.86,n*.78+m*.26)*smoothstep(.015,.2,d.y); vec3 cl = mix(vec3(1.05,1.03,1.), vec3(.11,.085,.12), uNight); c = mix(c, cl, k*.62); }
        float disc = smoothstep(.99994,.99998,dot(d,uSun)); c += vec3(12.,10.,7.)*disc*(1.-uNight);
        if(uNight>.5 && d.y>.06){ vec2 g = vec2(atan(d.z,d.x)*90., d.y*120.); vec2 i = floor(g); float s = hash(i); if(s>.985) c += vec3(.5)*smoothstep(.10,.0,length(fract(g)-.5))*(s-.985)*66.*(uNight-.5)*2.; }
        gl_FragColor = vec4(c,1.); 
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
  }), [])
  // Reflections outdoors come from this same sky, above a simple sunlit ground
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl), make = (night: number) => {
      const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uNight: { value: night }, uSun: atmos.uSun }, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vD; ${SKY_GLSL} void main(){ vec3 d=normalize(vD); vec3 g = mix(vec3(.34,.31,.27), vec3(.03,.026,.028), uNight); float city = step(d.y,.10+.05*sin(floor(atan(d.z,d.x)*9.)*7.3)); vec3 c = d.y<0.? g : mix(skyColor(d), mix(vec3(.46,.44,.41), vec3(.05,.04,.04), uNight), city*.8); gl_FragColor=vec4(c,1.); }` })
      s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m)); const r = pm.fromScene(s, 0.01); m.dispose(); return r
    }
    const a = make(0), b = make(1); zones[4].env.value = a.texture; scene.environment = a.texture
    scene.userData.env = [a.texture, b.texture]; return () => { a.dispose(); b.dispose(); pm.dispose() }
  }, [gl, scene])
  useEffect(() => { const l = sun.current; l.target = aim; l.shadow.mapSize.setScalar(high ? 3072 : 1536); l.shadow.map?.dispose(); l.shadow.map = null as never }, [high, aim])
  useFrame((s, dt) => {
    const w = world, n = w.night, l = sun.current; atmos.uNight.value = n; atmos.uTime.value += dt; atmos.uMap.value = w.map
    atmos.uHaze.value.setRGB(0.66 * (1 - n) + 0.05 * n, 0.82 * (1 - n) + 0.045 * n, 1.0 * (1 - n) + 0.075 * n)
    dome.current.position.copy(s.camera.position)
    // Baked light is mixed here, and nowhere else
    light.uDay.value = (1 - n) + n * 0.035; { const k = 0.72 + n * 0.28; light.uLamp.value.setRGB(k * (0.93 + n * 0.07), k * (1 + n * 0.0), k * THREE.MathUtils.lerp([1.3, 1.08, 0.95, 1.14][Math.max(0, w.floor)], 1.08, n)) } // the camera's white balance sits between daylight and the lamps
    l.intensity = SUN_POWER * (1 - THREE.MathUtils.smoothstep(n, 0, 0.55))
    const e = scene.userData.env as THREE.Texture[] | undefined; if (e) { const k = n > 0.5 ? 1 : 0; if (scene.environment !== e[k]) { scene.environment = e[k]; zones[4].env.value = e[k] } }
    const ins = w.inside, ex = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.92, 1.15, n), [2.5, 2.7, 1.75, 1.65][Math.max(0, w.floor)], ins); gl.toneMappingExposure += (ex - gl.toneMappingExposure) * (1 - Math.exp(-dt * 5)); exposure.v = gl.toneMappingExposure
    // The shadow box hugs what is on screen: one storey indoors, the whole 32 m deep building outdoors
    const c = l.shadow.camera, f = Math.max(0, w.floor), box = ins > 0.01 ? 19.6 : 34, z = ins > 0.01 ? -9.5 : -4, y = ins > 0.01 ? f * FH + 1.5 : 7
    if (c.right !== box) { c.left = -box; c.right = box; c.top = box * (ins > 0.01 ? 0.86 : 0.9); c.bottom = -c.top; c.near = 1; c.far = 130; c.updateProjectionMatrix() }
    aim.position.set(0, y, z); aim.updateMatrixWorld(); l.position.copy(aim.position).addScaledVector(SUN, 70); l.shadow.normalBias = ins > 0.5 ? 0.02 : 0.05; l.shadow.bias = -0.0002; l.castShadow = w.t > 16 && l.intensity > 0.02
  })
  return (
    <>
      <mesh ref={dome} material={mat} frustumCulled={false} renderOrder={-10}><sphereGeometry args={[1, 48, 24]} /></mesh>
      <directionalLight ref={sun} color={SUN_COLOR} intensity={SUN_POWER} castShadow shadow-radius={2.2} /><primitive object={aim} />
    </>
  )
}
export const exposure = { v: 0.62 }
