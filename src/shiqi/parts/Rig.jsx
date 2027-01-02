// Her skeleton: turns lib/act.js into matrices, and carries everything that hangs off a bone.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { act, BRUSH, CUP } from '../lib/act'
import { ARM, JOINTS, makeArm, poseHand } from '../lib/arm'
import { useAssets } from '../lib/assets'
import { blink, body } from '../lib/materials'
import { motion } from '../lib/motion'
import { CANVAS } from '../lib/strokes'
import { Head, Headphones } from './Head'
import { Hair } from './Hair'
import { Outfit, Legs } from './Outfit'
import { Bag } from './Bag'
import { M } from './M'

const bones = (n) => [...Array(n)].map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b }), still = { matrixAutoUpdate: false }
const skinned = (g, m, skeleton, cast = true) => { const s = new THREE.SkinnedMesh(g, m); s.bindMode = THREE.DetachedBindMode; s.bind(skeleton, new THREE.Matrix4()); s.castShadow = cast; s.receiveShadow = true; s.frustumCulled = false; s.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, 0), 20); return s }
const at = new THREE.Vector3(), W = new THREE.Vector3(), pole = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1)
const grip = [new THREE.Matrix4(), new THREE.Matrix4()] // hands, in chest space

function Arm({ i, children }) {
  const { m, outfit: g } = useAssets(), s = i ? 1 : -1, w = s < 0 ? ARM.L.wrist : ARM.R.wrist, cuff = useRef(), row = useRef(), hand = useRef()
  const rig = useMemo(() => {
    const arm = makeArm(s), b = bones(JOINTS), h = bones(11), id = h.map(() => new THREE.Matrix4())
    return { arm, b, h, sleeve: skinned(g.sl[i], [m.tweedFree, m.liningFree], new THREE.Skeleton(b, arm.inv)), glove: skinned(g.gloves[i].g, m.glove, new THREE.Skeleton(h, id)) }
  }, [g, m, i, s])
  useEffect(() => () => { rig.sleeve.skeleton.dispose(); rig.glove.skeleton.dispose() }, [rig])
  useFrame(() => {
    const A = i ? act.R : act.L, x = (k) => A[k].x
    rig.arm.pose(W.set(x(0), x(1), x(2)), pole.set(x(3), x(4), x(5)), Math.min(1, Math.max(0, x(6) * 3)), rig.b, cuff.current.matrix); cuff.current.matrixWorldNeedsUpdate = true
    row.current.matrix.multiplyMatrices(rig.b[JOINTS - 2].matrixWorld, rig.arm.inv[JOINTS - 2]); row.current.matrixWorldNeedsUpdate = true
    q.set(x(7), x(8), x(9), x(10)).normalize()
    const e = rig.b[JOINTS - 1].matrixWorld.elements
    at.set(e[12], e[13], e[14]).add(W.set(0, -0.18 - 0.16 * Math.min(1, Math.max(0, x(6))), 0).applyQuaternion(q))
    hand.current.matrix.compose(at, q, one); hand.current.matrixWorldNeedsUpdate = true; grip[i].copy(hand.current.matrix)
    poseHand(rig.h, [x(11), x(12), x(13), x(14), x(15)], [], s < 0 ? 1 : -1)
  })
  return (
    <>
      <primitive object={rig.sleeve} />
      <group ref={cuff} {...still}>
        <M g={g.cuffs[i]} m={[m.cuff, m.cuff]} />
      </group>
      <group ref={row} {...still}>
        {[0, 1, 2].map((k) => <M key={k} g={g.sleeveBtn} m={m.buttonFree} position={[w.x + s * 0.27, w.y + 0.17 + k * 0.1, w.z - 0.53]} />)}
      </group>
      <group ref={hand} {...still}>
        <primitive object={rig.glove} />{g.gloves[i].seams.map((k, j) => <M key={j} g={k} m={m.glove} cast={false} />)}
        {children}
      </group>
    </>
  )
}

const pop = (o, k) => { o.visible = k > 0.02; o.scale.setScalar(Math.max(0.02, k)) }
// An iced matcha, upright in the crook of her fingers
function Matcha() {
  const { m, props: g } = useAssets(), cup = useRef(), drink = useRef(), ice = useRef()
  useFrame(() => { pop(cup.current, CUP.size * act.v.glass.x); drink.current.scale.y = act.level; ice.current.position.y = -0.47 + 0.81 * act.level - 0.34 })
  return (
    <group ref={cup} position={CUP.at} rotation={[Math.PI / 2, 0, 0]}><group rotation={[0, CUP.turn, 0]}>
      <group position={[0, -0.47, 0]} ref={drink}><M g={g.liquid} m={m.matcha} /></group>
      <group ref={ice}>{[[-0.08, 0.3, 0.1, 0.4], [0.1, 0.33, 0.05, 1.2], [0.0, 0.28, -0.11, 2], [0.11, 0.2, -0.08, 0.7], [-0.11, 0.17, -0.05, 2.6]].map(([x, y, z, r], i) => <M key={i} g={g.ice} m={m.ice} position={[x, y, z]} rotation={[r, r * 2, 0.3]} cast={false} />)}</group>
      <M g={g.straw} m={m.straw} /><M g={g.rim} m={m.rimWhite} /><M g={g.glass} m={m.glass} cast={false} renderOrder={2} /><M g={g.lid} m={m.glass} cast={false} renderOrder={3} />
    </group></group>
  )
}
const along = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), BRUSH.dir)
function Brush() {
  const { m, props: g } = useAssets(), r = useRef()
  useFrame(() => pop(r.current, BRUSH.size * act.v.easel.x))
  return <group ref={r} position={BRUSH.at} quaternion={along}><M g={g.handle} m={m.red} /><M g={g.ferrule} m={m.steel} /><M g={g.tuft} m={m.bristle} /></group>
}
const BLOBS = [[-0.4, 0.16], [-0.2, 0.3], [0.08, 0.32], [0.34, 0.2], [0.44, -0.03], [0.3, -0.22]]
function Palette() {
  const { m, props: g } = useAssets(), r = useRef()
  useFrame(() => pop(r.current, act.v.palette.x))
  return <group ref={r} position={[0.2, -0.32, 0.02]} rotation={[0, Math.PI / 2, 0]}><group rotation={[0, 0, 1.2]} scale={1.25}><M g={g.palette} m={m.wood} />{BLOBS.map(([x, y], i) => <M key={i} g={g.blob} m={m['paint' + i]} position={[x, y, 0.045]} scale={[1, 0.85 + 0.1 * (i % 3), 1]} />)}</group></group>
}
function Easel() {
  const { m, props: g } = useAssets(), r = useRef(), s = useRef()
  useFrame(() => { m.painter.to(act.paint); pop(r.current, act.v.easel.x); pop(s.current, act.v.stool.x) })
  return (
    <>
      <group ref={r} position={[CANVAS.at[0], 0, CANVAS.at[2]]} rotation={[0, CANVAS.turn, 0]}><group position={[0, CANVAS.at[1], 0]}>
        {g.legs.map((l, i) => <M key={i} g={l} m={m.wood} position={[0, 0, -0.22]} />)}
        <group rotation={[CANVAS.lean, 0, 0]}><M g={g.mast} m={m.wood} position={[0, 0, -0.1]} /><M g={g.tray} m={m.wood} /><M g={g.clamp} m={m.wood} position={[0, CANVAS.h / 2 + 0.07, 0]} /><M g={g.board} m={m.canvas} /><M g={g.face} m={m.picture} position={[0, 0, 0.0565]} cast={false} /></group>
      </group></group>
      <group ref={s} position={STOOL} rotation={[0, 0.28, 0]}><M g={g.seat} m={m.wood} position={[0, 1.45, 0]} />{[...g.stoolLegs, ...g.rung].map((l, i) => <M key={i} g={l} m={m.wood} />)}</group>
    </>
  )
}
const STOOL = [3.3, 0, 0.45], SET = new THREE.Vector3(0.42, 0.0, -0.3), GROUND = new THREE.Vector3(0.45, -1.52, 0.1), HOLD = new THREE.Vector3(0, -0.4, 0)

export function Figure() {
  const root = useRef(), chest = useRef(), head = useRef(), bag = useRef(), hook = useMemo(() => ({ rest: null, v: new THREE.Vector3() }), [])
  useFrame(() => {
    const v = act.v, B = body
    root.current.position.x = v.fx.x; root.current.rotation.y = v.fy.x; root.current.position.y = Math.max(0, v.fj.x)
    chest.current.matrix.copy(act.chest); head.current.matrix.copy(act.head); chest.current.matrixWorldNeedsUpdate = head.current.matrixWorldNeedsUpdate = true
    B.uFig.value.makeRotationY(motion.yaw + v.fy.x).setPosition(v.fx.x * Math.cos(motion.yaw), root.current.position.y, -v.fx.x * Math.sin(motion.yaw)); B.uInv.value.copy(B.uFig.value).invert(); B.uHip.value.copy(act.hips); B.uChest.value.copy(act.chest)
    B.uKnee.value.set(v.kl.x, v.kr.x, Math.max(0, v.ll.x), Math.max(0, v.lr.x)); B.uStep.value.set(v.al.x, v.bl.x, v.ar.x, v.br.x)
    const t = motion.swing.tie, hx = -Math.min(0.12, Math.max(-0.12, v.hx.v * 0.035)); B.uHem.value.set(hx - t.x * 0.1, -v.hz.v * 0.03)
    blink.value.set(act.blink[0], act.blink[1])
  })
  // after the arms have moved: the bag follows her hand, or stands on the stool
  const follow = () => {
    hook.v.copy(HOLD).applyMatrix4(grip[1]).applyMatrix4(act.chest)
    hook.rest ??= hook.v.clone()
    const k = act.v.stool.x, c = Math.min(1, Math.max(0, k)), p = bag.current.position.copy(hook.v).sub(hook.rest).lerp(SET, c).lerp(GROUND, Math.max(0, act.v.down.x))
    p.y += 0.9 * Math.sin(Math.PI * c) // hup
  }
  return (
    <>
      <group ref={root}>
        <Outfit /><Legs />
        <group ref={chest} {...still}><Arm i={0}><Matcha /><Brush /></Arm><Arm i={1}><Palette /></Arm></group>
        <group ref={head} {...still}><Head /><Headphones /><Hair /></group>
        <group ref={bag}><Follow f={follow} /><Bag /></group>
      </group>
      <Easel />
    </>
  )
}
function Follow({ f }) { useFrame(f); return null }
