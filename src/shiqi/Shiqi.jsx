'use client'
// <Shiqi /> shows a still picture at once, then fades in the draggable 3D doll when she scrolls into view.
import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { useTurntable } from './controls'
import { canRender } from './quality'
import { url } from './lib/assets'
import poster from './img/poster.webp'

const Scene = lazy(() => import('./Scene'))
class Guard extends Component { state = { bad: false }; static getDerivedStateFromError = () => ({ bad: true }); render() { return this.state.bad ? null : this.props.children } }
// Resolves once the still picture is really on screen and nothing on the page is moving: starting 3D can hold up the whole page for a moment.
const frame = () => new Promise((done) => requestAnimationFrame(done))
async function pictureShown(box) {
  await box.querySelector('img').decode().catch(() => {})
  await frame()
  const moving = () => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)
  for (let now = moving(); now.length; now = moving()) await Promise.all(now.map((a) => a.finished.catch(() => {})))
  await frame(); await frame()
}
const fill = { position: 'absolute', inset: 0 }

/**
 * Fills its box: size it with className or style (default: full width at 3:4). The background is see-through.
 * @param {'auto'|'high'|'low'} quality auto picks low on phones and modest machines
 * @param {boolean} immersive take over wheel and touch scrolling too; only for a page that is nothing but the doll
 * @param {'idle'|'matcha'|'painting'} state what she is doing; change it whenever you like, for example while a word is hovered
 * @param {boolean} animate false keeps her posed and still (people who ask for reduced motion always get that)
 * @param {(close: boolean) => void} onZoom called when the view moves in close, or back out
 */
export default function Shiqi({ className, style, quality = 'auto', immersive = false, alt = 'Chibi doll with a curly black ponytail in a belted tweed blazer, carrying a maroon leather bag', state = 'idle', animate = true, onZoom, onTouch }) {
  const box = useRef(null), [near, setNear] = useState(false), [active, setActive] = useState(false), [ready, setReady] = useState(false), [run, setRun] = useState(0), [off, setOff] = useState(false), shown = useRef(null)
  useEffect(() => {
    if (navigator.connection?.saveData || !canRender()) { setOff(true); return }
    const load = new IntersectionObserver(([e]) => { if (e.isIntersecting) { shown.current ??= Promise.race([pictureShown(box.current), new Promise((done) => setTimeout(done, 4000))]); setNear(true); load.disconnect() } }, { rootMargin: '300px' })
    const seen = new IntersectionObserver(([e]) => setActive(e.isIntersecting))
    load.observe(box.current); seen.observe(box.current)
    return () => { load.disconnect(); seen.disconnect() }
  }, [])
  const onReady = useCallback(() => setReady(true), [])
  const onLost = useCallback(() => { setReady(false); setRun((n) => n + 1) }, [])
  const onError = useCallback((e) => { console.warn('Shiqi: staying with the still picture.', e); setOff(true) }, [])
  useTurntable(box, { enabled: ready, immersive, onTouch })
  return (
    <div ref={box} className={className} role="application" aria-roledescription="3D model" aria-label={`${alt}. Drag or use the arrow keys to turn.`} aria-busy={near && !ready && !off} tabIndex={0}
      style={{ position: 'relative', width: '100%', ...(className || style?.height ? null : { aspectRatio: '3 / 4' }), cursor: ready ? 'grab' : undefined, touchAction: immersive ? 'none' : 'pan-y', userSelect: 'none', WebkitUserSelect: 'none', ...style }}>
      <div style={{ ...fill, containerType: 'size', overflow: 'hidden', opacity: ready ? 0 : 1, transition: ready ? 'opacity .25s .35s' : undefined }}>
        <img src={url(poster)} alt="" draggable={false} style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', height: 'min(100cqh, 163.54cqw)', width: 'auto', maxWidth: 'none', aspectRatio: '3 / 4', display: 'block' }} />
      </div>
      {near && !off && run < 3 && (
        <div style={{ ...fill, opacity: ready ? 1 : 0, transition: ready ? 'opacity .35s' : undefined }}>
          <Guard key={run}><Suspense fallback={null}><Scene active={active} quality={quality} state={state} animate={animate} onReady={onReady} onZoom={onZoom} onLost={onLost} onError={onError} after={shown.current} /></Suspense></Guard>
        </div>
      )}
    </div>
  )
}
