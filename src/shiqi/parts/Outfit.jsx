import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAssets } from '../lib/assets'
import { motion } from '../lib/motion'
import { BUTTONS, WAIST, beltZ, shirtZ, zPanel } from './Outfit.geo'
import { M } from './M'

export function Legs() {
  const { m, legs: g } = useAssets()
  return (
    <group>
      <M g={g.skirt} m={[m.suit, m.suitInside]} /><M g={g.lining} m={[m.suitInside, m.suitInside]} /><M g={g.band} m={[m.suit, m.suitInside]} />
      {[-1, 1].map((s, i) => (
        <group key={s} position={[s * 0.62, 0, 0]}>
          <M g={g.thigh} m={m.body} position={[s * -0.01, 0, 0]} /><M g={g.shin} m={m.body} />
          <group rotation={[0, s * 0.47, 0]}>
            <M g={g.socks[i]} m={m.sock} />
            {[g.pump, g.edge, g.heel].map((q, k) => <M key={k} g={q} m={k ? m.pump : [m.pump, m.suitInside]} />)}<M g={g.sole} m={[m.suitInside, m.suitInside]} />
          </group>
        </group>
      ))}
    </group>
  )
}

export function Outfit() {
  const { m, outfit: g, face } = useAssets(), tie = useRef()
  useFrame(() => { const t = motion.swing.tie; tie.current.rotation.set(-Math.abs(t.z) * 0.08, 0, t.x * 0.12) })
  const tw = [m.tweed, m.lining]
  return (
    <group>
      <M g={g.chest} m={m.body} /><M g={face.neck} m={m.body} />
      <M g={g.body} m={tw} /><M g={g.colB} m={[m.tweed, m.tweed]} />
      {[...g.lap, ...g.col, ...g.gor, ...g.flaps].map((q, i) => <M key={i} g={q} m={[m.tweed, m.tweed]} />)}
      {g.jets.map((q, i) => <M key={i} g={q} m={m.tweed} />)}{g.darts.map((q, i) => <M key={i} g={q} m={m.lining} cast={false} />)}
      {[...g.shirt, ...g.plk, ...g.scol].map((q, i) => <M key={i} g={q} m={[m.shirt, m.shirt]} />)}
      {g.edges.map((q, i) => <M key={i} g={q} m={m.lining} cast={false} />)}
      {g.st.map((q, i) => <M key={i} g={q} m={m.thread} cast={false} />)}
      {[7.75, 7.1, 6.45].map((y) => { const x = 0; return <M key={y} g={g.sbtn} m={m.pearl} position={[x, y, shirtZ(x, y) + 0.046]} /> })}
      {[7.75, 7.1, 6.45].flatMap((y) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const x = 0; return <mesh key={y + '' + a + b} position={[x + a * 0.009, y + b * 0.009, shirtZ(x, y) + 0.057]} material={m.thread}><sphereGeometry args={[0.0045, 8, 6]} /></mesh> }))}
      <M g={g.tband} m={m.tieBand} /><M g={g.knot} m={[m.tieKnot, m.tieKnot]} />
      <group ref={tie} position={[0.03, 8.1, 0.74]}><group position={[-0.03, -8.1, -0.74]}><M g={g.blade} m={[m.tie, m.tie]} /></group></group>
      <M g={g.yel} m={[m.yellowNote, m.yellowBack]} /><M g={g.pin} m={[m.pinkNote, m.pinkBack]} />
      {[g.belt, g.tail].map((q, i) => <M key={i} g={q} m={[m.beltLeather, m.beltLeather]} />)}<M g={g.keep} m={m.beltLeather} />
      {g.beltSt.map((q, i) => <M key={i} g={q} m={m.beltThread} cast={false} />)}
      <group position={[0, WAIST, beltZ(0) + 0.085]}><M g={g.buckle} m={m.silver} /><M g={g.prong} m={m.silver} /></group>
      {[0.29, 0.52].map((x) => <M key={x} g={g.eyelet} m={m.hole} cast={false} position={[x, WAIST, beltZ(x, 0.083)]} rotation={[0, Math.atan2(beltZ(x - 0.02) - beltZ(x + 0.02), 0.04), 0]} />)}
      {BUTTONS.map((y, i) => <group key={y}><M g={g.btn} m={m.button} position={[0, y, zPanel(0, y, 1) + 0.05]} /><M g={g.holes[i]} m={m.hole} cast={false} /></group>)}
    </group>
  )
}
