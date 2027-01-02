// The 3D half: loaded on demand by Shiqi.jsx.
import { useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { act, begin } from './lib/act'
import { Assets } from './lib/assets'
import { frameShot, motion, resetMotion } from './lib/motion'
import { buildAssets } from './build'
import { Figure } from './parts/Rig'
import { Renderer } from './Stage'
import { pickQuality } from './quality'

// phones may drop the GPU context in the background: start over behind the still picture
function Lifeline({ onLost, active }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => { const c = gl.domElement, f = (e) => { e.preventDefault(); onLost() }; c.addEventListener('webglcontextlost', f); return () => c.removeEventListener('webglcontextlost', f) }, [gl, onLost])
  useEffect(() => { if (active) motion.wake() }, [active])
  return null
}

// The page decides what she does, through `state`.
function Director({ state, animate, low }) {
  const [ready, setReady] = useState(false), [calm, setCalm] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches), still = calm || !animate
  useEffect(() => { const q = matchMedia('(prefers-reduced-motion: reduce)'), f = () => setCalm(q.matches); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, [])
  useEffect(() => { act.short = low; motion.onSettled = () => setReady(true); return () => { motion.onSettled = null } }, [low])
  useEffect(() => { if (ready) { begin(state, still); if (!still) frameShot(state); motion.wake() } }, [ready, state, still])
  return null
}

export default function Scene({ active, quality, state, animate, onReady, onZoom, onLost, onError, after }) {
  const [q] = useState(() => pickQuality(quality)), [assets, setAssets] = useState(null)
  useEffect(() => {
    const stop = new AbortController(); resetMotion()
    Promise.all([buildAssets(q, stop.signal), after]).then(([a]) => stop.signal.aborted || setAssets(a), (e) => stop.signal.aborted || onError(e))
    return () => stop.abort()
  }, [q, onError, after])
  if (!assets) return null
  return (
    <Canvas frameloop={active ? 'demand' : 'never'} shadows="percentage" dpr={[1, 2]} resize={{ scroll: false }} gl={{ antialias: false, powerPreference: 'high-performance' }} camera={{ fov: 17, position: [0, 6.3, 48] }}>
      <Assets value={assets}>
        <group name="turntable"><Figure /><Director state={state} animate={animate} low={q.low} /></group>
        <Renderer q={q} onReady={onReady} onZoom={onZoom} />
        <Lifeline onLost={onLost} active={active} />
      </Assets>
    </Canvas>
  )
}
