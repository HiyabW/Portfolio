// Strand material (two-lobe Kajiya-Kay) and the swing. The strands themselves are built in Hair.geo.js.
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SKULL } from '../lib/face'
import { useAssets } from '../lib/assets'
import { motion } from '../lib/motion'
import { BOX } from './hairBox'
import { M } from './M'

const wideU = { value: 1 }
const swing = { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, shake = { value: new THREE.Vector3() }, lean = { value: new THREE.Vector2(1, 0) }
// Swing a point that is m.x free, in rhythm m.y: it trails round the head, leans away from the drag, lifts with speed and drops back.
const swingGLSL = `
  uniform vec3 uSwing[4], uShake; uniform vec2 uLean;
  float hairSwing(inout vec3 p, vec2 m) {
    float i = m.y * 2.999, w = m.x; int k = int(i);
    vec3 q = mix(uSwing[k], uSwing[k + 1], fract(i)) * w + uShake * w * w * w * (m.y > 0.5 ? 1.0 : -0.7);
    q.x = 0.75 * tanh(q.x / 0.75);
    float s = sin(q.x), c = cos(q.x); vec3 o = p;
    p.xz = vec2(c * p.x + s * p.z, c * p.z - s * p.x);
    p.xz += uLean * q.x * 0.9;
    p.xz += normalize(p.xz + vec2(0.0, 0.3)) * q.y * 0.55; p.y += q.y * 0.9 - 0.45 * q.x * q.x; p.z += q.z * 0.8; p.y -= abs(q.z) * 0.15;
    // never through the head
    vec3 C = vec3(${SKULL.c.toArray().map((v) => v.toFixed(3)).join()}), r = vec3(${(SKULL.r.x + 0.05).toFixed(3)}, p.y < C.y ? ${(SKULL.down + 0.05).toFixed(3)} : ${(SKULL.r.y + 0.05).toFixed(3)}, p.z < 0.0 ? 1.55 : 1.26);
    float l = length((p - C) / r), l0 = length((o - C) / r);
    if (w > 0.02) p = C + (p - C) * max(1.0, min(1.0, l0) / l);
    return q.x;
  }`
const vertHead = 'attribute vec4 aPos, aMove;' + swingGLSL + ' uniform float uWide; varying vec3 vTan; varying vec3 vInfo;\n'
const vertProj = `
  float turn = hairSwing(transformed, aMove.xy); vec3 T = normal; T.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * T.xz;
  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  vTan = normalize(mat3(modelViewMatrix) * T);
  vec3 vd = projectionMatrix[2][3] == 0.0 ? vec3(0.0, 0.0, 1.0) : normalize(-mvPosition.xyz);
  mvPosition.xyz += normalize(cross(vTan, vd)) * aPos.w * ${BOX.w} * WIDE * uWide;
  vInfo = vec3(sign(aPos.w), aMove.w, aMove.z);
  gl_Position = projectionMatrix * mvPosition;`
const patchVert = (s, wide = '1.0') => { Object.assign(s.uniforms, { uSwing: swing, uShake: shake, uLean: lean }); s.uniforms.uWide = wideU; s.vertexShader = (`#define WIDE ${wide}\n` + vertHead + s.vertexShader).replace('#include <begin_vertex>', `vec3 transformed = aPos.xyz * ${BOX.r.toFixed(1)} + vec3(${BOX.c.map((v) => v.toFixed(3)).join()});`).replace('#include <project_vertex>', vertProj) }

function hairMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: '#131111', roughness: 0.34, side: THREE.DoubleSide, specularIntensity: 1 })
  m.onBeforeCompile = (s) => {
    patchVert(s)
    s.fragmentShader = ('varying vec3 vTan; varying vec3 vInfo;\n' + s.fragmentShader)
      .replace('#include <normal_fragment_maps>', `
        vec3 hT = normalize(vTan), hV = normalize(vViewPosition);
        vec3 hN = normalize(hV - hT * dot(hV, hT)); vec3 hB = cross(hT, hN);
        normal = normalize(hN + hB * vInfo.x * 0.7);
        diffuseColor.rgb *= mix(0.55, 1.5, vInfo.y);`)
      // Two-lobe Kajiya-Kay: a white surface glint and a cooler, wider second bounce.
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        float hairLobe(vec3 T, vec3 H, float e) { float d = dot(T, H); return smoothstep(-1.0, 0.0, d) * pow(max(1.0 - d * d, 0.0), e * 0.5); }
        void RE_Direct_Hair(const in IncidentLight directLight, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
          vec3 T = normalize(vTan), L = directLight.direction, H = normalize(L + gv);
          vec3 N = normalize(gv - T * dot(gv, T));
          float wrap = saturate(dot(N, L) * 0.6 + 0.4), j = (vInfo.y - 0.5) * 0.3;
          float dl = sqrt(max(1.0 - pow2(dot(T, L)), 0.0));
          reflectedLight.directDiffuse += directLight.color * material.diffuseColor * dl * 0.35 * wrap;
          float a = hairLobe(normalize(T + N * (0.07 + j)), H, 130.0), b = hairLobe(normalize(T - N * (0.1 - j)), H, 26.0);
          reflectedLight.directSpecular += directLight.color * wrap * vInfo.z * (a * vec3(0.2, 0.2, 0.215) + b * vec3(0.042, 0.041, 0.044));
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Hair`)
      // the softbox casts real strand-on-strand shadow; the sky lights use the baked depth term instead
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', '( directLight.visible && receiveShadow && UNROLLED_LOOP_INDEX == 0 ) ? getShadow( directionalShadowMap').replace(/(vDirectionalShadowCoord\[ i \] \)) : 1\.0;/, '$1 : ( UNROLLED_LOOP_INDEX == 0 ? 1.0 : 0.42 * vInfo.z );'))
      .replace('vec3 outgoingLight = totalDiffuse', 'totalSpecular *= 1.0; totalSpecular -= reflectedLight.indirectSpecular * (1.0 - vInfo.z * vInfo.z * 0.6); vec3 outgoingLight = totalDiffuse')
  }
  const d = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
  d.onBeforeCompile = (s) => patchVert(s, '2.4')
  return [m, d]
}

export function Hair() {
  const { hair: g, hairCore: c, m: { hairCore, satin } } = useAssets(), [m, d] = useMemo(hairMaterial, [])
  const core = useMemo(() => {
    // the mass inside moves with the roots of the locks
    const k = hairCore.clone(); k.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uSwing: swing, uShake: shake, uLean: lean }); s.vertexShader = (swingGLSL + "\n" + s.vertexShader).replace('#include <project_vertex>', 'hairSwing(transformed, vec2(0.3, 0.4));\n#include <project_vertex>') }
    return k
  }, [hairCore])
  useFrame(() => {
    motion.hair.forEach((h, i) => swing.value[i].set(h.a, h.l, h.f)); shake.value.set(motion.shake.a, motion.shake.l, motion.shake.f)
    lean.value.set(Math.cos(motion.yaw), Math.sin(motion.yaw))
  })
  return (
    <group>
      <M g={c.core} m={core} /><M g={c.stem} m={hairCore} /><M g={c.band} m={satin} />
      <mesh geometry={g} material={m} customDepthMaterial={d} castShadow receiveShadow frustumCulled={false}
        // shadows use a shuffled third of the strands, drawn wider: same coverage, a third of the cost
        onBeforeShadow={() => g.setDrawRange(...g.userData.shadow)} onAfterShadow={() => g.setDrawRange(...(motion.live ? g.userData.live : g.userData.full))}
        onBeforeRender={() => { wideU.value = motion.live ? 1.5 : 1 }} />
    </group>
  )
}
