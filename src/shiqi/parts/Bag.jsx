import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useAssets } from '../lib/assets'
import { act } from '../lib/act'
import { motion, poke } from '../lib/motion'
import { M } from './M'

function TurnLock({ g, m, p, s = 1, r = 0 }) {
  return <group position={p} scale={s} rotation={[-0.12, 0, r]}><M g={g.plate} m={m.steel} /><M g={g.knob} m={m.steel} position={[0, 0.005, 0.03]} rotation={[0, 0, 0.35]} /><M g={g.rivet} m={m.aluDark} position={[-0.068, 0, 0.018]} /><M g={g.rivet} m={m.aluDark} position={[0.068, 0, 0.018]} /></group>
}

export const PIVOT = [1.98, 4.02, 0.6], BAG = { pos: [2.4, 0, 0.6], ry: 0.28 }
export function Bag() {
  const { m, bag: g } = useAssets(), gl = useThree((s) => s.gl), swing = useRef(), left = useRef(), right = useRef(), cord = useRef(), strap = useRef(), rope = useRef(), end = useRef()
  useFrame(() => {
    const { bag, charm, cord: c } = motion.swing
    const d = Math.min(1, Math.max(0, act.v.down.x)), free = 1 - Math.max(d, Math.min(1, act.v.stool.x))
    swing.current.rotation.set(bag.z * 0.7 * free, 0, bag.x * free)
    strap.current.rotation.x = 1.2 * d; rope.current.scale.y = 1 - 0.5 * d; end.current.position.y = -2.3 * rope.current.scale.y // on the ground the strap falls back and the cord folds
    left.current.rotation.set(charm.z * 0.5, 0, charm.x); right.current.rotation.set(charm.z * 0.5, 0, charm.x * 1.25); cord.current.rotation.set(c.z * 0.5 - 0.68 * d, 0, c.x * 0.8)
  })
  const on = { onClick: (e) => { e.stopPropagation(); if (e.delta < 4) poke(e.point.x > 2 ? -1 : 1) }, onPointerOver: () => (gl.domElement.style.cursor = 'pointer'), onPointerOut: () => (gl.domElement.style.cursor = '') }
  return (
    <group ref={swing} position={PIVOT}>
      <group position={[BAG.pos[0] - PIVOT[0], -PIVOT[1], BAG.pos[2] - PIVOT[2]]} rotation={[0, BAG.ry, 0]}>
        <mesh {...on} visible={false} position={[0, 2.7, 0]}><boxGeometry args={[2.9, 2.5, 1.1]} /></mesh>{/* cheap hit area */}
        <M g={g.body} m={m.leather} /><M g={g.body} m={m.bagInside} cast={false} /><M g={g.h1} m={m.leather} /><M g={g.h2} m={m.leather} /><group ref={strap} position={[0, 2.3, -0.43]}><M g={g.long} m={m.leather} position={[0, -2.3, 0.43]} /></group>
        {[[-0.78, 0.235], [0.48, 0.28]].map(([x, z]) => <group key={x} position={[x, 3.5, z]} rotation={[-0.3, 0, x < 0 ? -0.18 : 0.1]}><M g={g.tab} m={m.leather} /></group>)}
        {[-1, 1].map((s) => <group key={s} position={[s * 0.98, 3.79, 0]} rotation={[0, 0, s * -0.3]}><M g={g.horn} m={m.leather} /><M g={g.dring} m={m.steel} position={[s * 0.1, 0.02, 0]} rotation={[0.5, 0.6, 0]} /></group>)}
        <TurnLock g={g} m={m} p={[0.0, 3.2, 0.43]} s={0.95} /><TurnLock g={g} m={m} p={[0.07, 2.22, 0.715]} s={0.9} r={0.05} />

        <group ref={left} position={[-0.72, 3.55, 0.42]}>
          <M g={g.ring} m={m.steel} rotation={[0.3, 0.5, 0]} /><M g={g.ringS} m={m.brass} position={[0.1, -0.02, 0.05]} rotation={[0, 0.8, 0]} />
          {[[-0.02, -0.06, 0.05, -0.35], [0.06, -0.07, 0.06, 0.05], [0.12, -0.05, 0.03, 0.4], [0.17, -0.03, 0.05, 0.75], [0.02, -0.07, 0.085, 0.24]].map(([x, y, z, r], i) => <M key={i} g={i % 2 ? g.key : g.key2} m={i % 3 === 1 ? m.brass : i % 3 ? m.pewter : m.steel} position={[x, y, z]} rotation={[0, (i - 2) * 0.3, r]} />)}
          <group position={[-0.22, -0.3, 0.14]} rotation={[0, 0, 0.3]}><M g={g.dia} m={m.red} /><M g={g.eyebar} m={m.holeFree} position={[0, 0.03, 0.03]} cast={false} /><M g={g.eyebar} m={m.holeFree} position={[0, -0.03, 0.03]} cast={false} /></group>
          <group position={[-0.05, -0.64, 0.05]} rotation={[-0.06, 0, 0.03]}><M g={g.tagB} m={m.leatherGrey} /></group>
          <group position={[-0.17, -0.55, 0.11]} rotation={[-0.06, 0, -0.2]}><M g={g.tagA} m={m.tag} /></group>
          <M g={g.chC} m={m.pewter} scale={[0.6, 0.28, 0.6]} position={[-0.08, 0, 0.05]} />
        </group>
        <group ref={cord} position={[-1.1, 3.2, 0.62]}>
          <group ref={rope}><M g={g.cordG} m={m.leather} /><M g={g.cord2} m={m.leather} /></group>
          <group ref={end} position={[0, -2.3, 0]}>
            <M g={g.bell} m={m.leather} /><M g={g.ringS} m={m.gold} position={[0, -0.22, 0]} /><M g={g.ring} m={m.gold} position={[0.02, -0.31, 0.02]} rotation={[0, 0.7, 0]} scale={0.8} />
            <M g={g.loopR} m={m.ruby} position={[0.11, -0.47, 0.02]} rotation={[0, 0.3, 0.28]} /><M g={g.heart} m={m.magenta} position={[-0.05, -0.5, 0.09]} rotation={[0, 0.15, 0.15]} /><M g={g.heart} m={m.ruby} position={[0.15, -0.55, -0.03]} rotation={[0, -0.4, -0.5]} scale={0.85} />
            <M g={g.ringS} m={m.bronze} position={[0.05, -0.68, 0.03]} rotation={[0.4, 0.2, 0]} scale={1.3} /><M g={g.ringS} m={m.bronze} position={[0.15, -0.69, 0.06]} rotation={[0.9, 0.4, 0]} scale={1.1} />
            <group position={[0.0, -0.81, 0.12]} rotation={[-0.25, 0.1, -0.04]}><M g={g.lock} m={m.gold} /><M g={g.shackle} m={m.gold} position={[0, 0.07, 0]} scale={0.8} /><M g={g.stud} m={m.brass} position={[0.02, 0, 0.045]} /></group>
            <M g={g.leaf} m={m.magenta} position={[0.32, -0.82, 0.14]} rotation={[-0.5, 0, 0.06]} />
          </group>
        </group>
        <group ref={right} position={[0.56, 3.66, 0.33]}>
          <M g={g.carab} m={m.steel} /><M g={g.ring} m={m.pewter} position={[0.03, -0.17, 0.03]} rotation={[0, 0.9, 0]} scale={0.7} />
          <group position={[0.1, -0.36, 0.12]} rotation={[0, 0, -0.03]}><M g={g.pouch} m={m.pewter} /><M g={g.stud} m={m.steel} position={[0, 0.02, 0.07]} /></group>
          <M g={g.chA} m={m.steel} /><M g={g.chB} m={m.pewter} /><M g={g.chC} m={m.steel} />
          <M g={g.bead} m={m.blue} position={[0.33, -0.8, 0.2]} /><M g={g.drop} m={m.blue} position={[0.42, -0.9, 0.17]} rotation={[0, 0.3, 0.3]} /><M g={g.ring} m={m.steel} position={[0.18, -1.02, 0.18]} rotation={[0, 0.3, 0]} />
          <M g={g.drop} m={m.magenta} position={[0.53, -1.16, 0.2]} rotation={[0, 0.2, 0.25]} /><M g={g.leaf} m={m.magenta} position={[0.46, -0.56, 0.19]} scale={0.5} rotation={[0, 0, 0.8]} />
          <group position={[0.27, -1.4, 0.2]} rotation={[0, 0, 0.03]}><M g={g.tasselCap} m={m.suede} /><M g={g.tassel} m={m.suede} position={[0, -0.05, 0]} scale={[1.25, 1, 1]} /><M g={g.bear} m={m.brass} position={[0.02, -0.12, 0.09]} scale={0.72} /></group>
          <M g={g.star} m={m.bronze} position={[0.53, -1.5, 0.12]} rotation={[0, -0.2, 0.25]} /><M g={g.star} m={m.brass} position={[0.5, -1.74, 0.14]} rotation={[0, 0.15, -0.3]} scale={0.95} /><M g={g.ringS} m={m.steel} position={[0.51, -1.33, 0.12]} />
        </group>
      </group>
    </group>
  )
}
