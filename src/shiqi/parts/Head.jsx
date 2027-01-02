import * as THREE from 'three'
import { brows, lips } from '../lib/materials'
import { useFrame } from '@react-three/fiber'
import { useAssets } from '../lib/assets'
import { EYE } from '../lib/face'
import { act, watch } from '../lib/act'
import { M } from './M'

// Slide each iris towards the camera, or the mouse when it is over her, easing to a stop before it disappears behind the lid.
const eyeTo = new THREE.Vector3(), mouse = new THREE.Vector3(), toEye = (v, side) => { v.x -= side * EYE.x; v.y -= EYE.y; v.z -= 1; return v.normalize() }
function lookAtCamera(_, __, camera, ___, { userData: { gaze, side } }) {
  eyeTo.setFromMatrixPosition(camera.matrixWorld); this.worldToLocal(eyeTo)
  toEye(eyeTo, side)
  if (watch.k > 0.001) { this.worldToLocal(mouse.set(...watch.at, watch.z)); eyeTo.lerp(toEye(mouse, 0), watch.k) } // both eyes go the same way
  // a touch of convergence, so both eyes meet the viewer
  const k = act.v.look.x
  gaze.value.set(side * (0.13 * Math.tanh(eyeTo.x * 1.7) * k + act.v.gx.x) - 0.026 * k, 0.06 * Math.tanh((eyeTo.y + 0.04) * 2) * k - 0.042 + act.v.gy.x)
}

export function Head() {
  const { m, face: g } = useAssets()
  useFrame(() => { const v = act.v; lips.value.set(v.ms.x, v.mo.x, v.mw.x, v.mx.x); brows.value.set(v.wl.x, v.wr.x, v.wf.x) })
  return (
    <group>
      <M g={g.head} m={m.skin} />
      {g.eyes.map((e, i) => (
        <group key={i}>
          <M g={e.lids} m={m.rim} /><M g={e.ball} m={m.eyes[i]} onBeforeRender={lookAtCamera} cast={false} />
          <M g={e.liner} m={m.liner} cast={false} /><M g={e.lashes} m={m.lash} /><M g={e.shut} m={m.lid} cast={false} />
        </group>
      ))}
      <M g={g.mouth} m={m.mouth} cast={false} />
      <M g={g.clip} m={m.clip} {...g.clipAt} />
    </group>
  )
}

export function Headphones() {
  const { m, phones: g } = useAssets()
  return (
    <group>
      <M g={g.band} m={m.alu} /><M g={g.pad} m={m.foam} />
      {g.cap.map((c, i) => <M key={i} g={c} m={m.alu} />)}
      {g.arm.map((c, i) => <M key={i} g={c} m={m.blackGloss} />)}
      {[1, -1].map((k) => (
        <group key={k} position={[k * 1.54, 9.93, -0.06]} rotation={[0, k * -0.22, k * -0.2]} scale={[k, 1, 1]}>
          <M g={g.cup} m={m.alu} position={[0.02, 0, 0]} /><M g={g.seam} m={m.aluDark} position={[0.13, 0, 0]} /><M g={g.face} m={m.alu} position={[0.19, 0, 0]} />
          <M g={g.cushion} m={m.foam} position={[-0.27, 0, 0]} scale={[1, 1, 1]} /><M g={g.inner} m={m.foam} position={[-0.16, 0, 0]} />
          <M g={g.slot} m={m.holeFree} position={[0.05, -0.12, 0.526]} rotation={[0, Math.PI / 2, 0]} cast={false} />
          {[0.18, 0.25, 0.32].map((y) => <M key={y} g={g.port} m={m.holeFree} position={[0.05, y, 0.508]} cast={false} />)}
          <M g={g.port} m={m.holeFree} position={[0.05, -0.5, 0.41]} cast={false} />
          <M g={g.disc} m={m.aluDark} position={[0.264, 0.28, 0]} />
        </group>
      ))}
    </group>
  )
}
