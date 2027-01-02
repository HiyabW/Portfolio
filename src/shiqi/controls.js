import { useEffect } from 'react'
import { watch } from './lib/act'
import { motion, poke, EYE_Y, FRAME } from './lib/motion'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = 2 * Math.PI
const LIMIT = { zoom: [0.8, 7], x: [-4, 4], y: [-6.2, 6.5], pitch: [-0.1, 0.75] }
const reset = () => { Object.assign(motion, { tYaw: Math.round(motion.tYaw / TAU) * TAU, tPitch: 0, tZoom: 1, tX: 0, tY: 0 }); motion.wake() }

// Drag spins the doll on a turntable (the studio lights stay put). Everything listens on the element itself, so the page
// around it keeps its own scrolling and shortcuts: plain wheel and vertical swipes belong to the page unless `immersive`.
export function useTurntable(ref, { enabled, immersive, onTouch }) {
  useEffect(() => {
    const el = ref.current; if (!el || !enabled) return
    const off = new AbortController(), on = (type, f, o) => el.addEventListener(type, f, { signal: off.signal, ...o }), pts = new Map(); let pinch = 0, fling = 0
    const zoomAt = (f, cx, cy) => {
      const r = el.getBoundingClientRect(), asp = r.width / r.height, H = Math.max(FRAME, 9.6 / asp), z0 = motion.tZoom, z1 = clamp(z0 * f, ...LIMIT.zoom), k = H / z0 - H / z1
      motion.tX = clamp(motion.tX + ((cx - r.left) / r.width - 0.5) * asp * k, ...LIMIT.x); motion.tY = clamp(motion.tY - ((cy - r.top) / r.height - 0.5) * k, ...LIMIT.y); motion.tZoom = z1
      if (z1 <= 1) { motion.tX = 0; motion.tY = 0 }
      motion.wake()
    }
    const zoomMid = (f) => { const r = el.getBoundingClientRect(); zoomAt(f, r.left + r.width / 2, r.top + r.height / 2) }
    const tilt = (d) => { motion.tPitch = clamp(motion.tPitch + d, ...LIMIT.pitch) }
    on('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); fling = 0; el.style.cursor = 'grabbing' })
    const move = (e) => {
      if (!pts.has(e.pointerId)) return
      const [x, y] = pts.get(e.pointerId), dx = e.clientX - x, dy = e.clientY - y; pts.set(e.pointerId, [e.clientX, e.clientY])
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1])
        if (pinch) zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; return
      }
      const s = 0.0075 / Math.sqrt(motion.tZoom)
      if (e.shiftKey || e.buttons === 2) { const h = FRAME / motion.zoom / el.clientHeight; motion.tX = clamp(motion.tX - dx * h, ...LIMIT.x); motion.tY = clamp(motion.tY + dy * h, ...LIMIT.y) }
      else { motion.tYaw += dx * s; fling = dx * s; tilt(dy * s * 0.6) }
      motion.wake(); onTouch?.()
    }
    const up = (e) => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (!pts.size) { el.style.cursor = 'grab'; motion.tYaw += clamp(fling * 7, -1.2, 1.2); fling = 0; motion.wake() } }
    // a mouse over her: she looks at it (lib/act.js), except while it is turning her
    const see = (e) => {
      if (e.pointerType === 'touch') return
      const r = el.getBoundingClientRect(), asp = r.width / r.height, H = Math.max(FRAME, 9.6 / asp) / motion.zoom
      watch.on = !e.buttons; watch.to = [motion.x + ((e.clientX - r.left) / r.width - 0.5) * asp * H, EYE_Y + motion.y - ((e.clientY - r.top) / r.height - 0.5) * H]
    }
    const unsee = () => { watch.on = false }
    for (const t of ['pointerenter', 'pointermove', 'pointerdown', 'pointerup']) on(t, see)
    for (const t of ['pointerleave', 'pointercancel']) on(t, unsee)
    window.addEventListener('pointermove', move, { signal: off.signal })
    for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, up, { signal: off.signal })
    on('wheel', (e) => { if (!immersive && !e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX, e.clientY) }, { passive: false })
    on('dblclick', (e) => (motion.tZoom > 1.05 ? reset() : zoomAt(2.6, e.clientX, e.clientY)))
    on('contextmenu', (e) => e.preventDefault())
    on('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = { ArrowLeft: () => (motion.tYaw -= 0.35), ArrowRight: () => (motion.tYaw += 0.35), ArrowUp: () => tilt(0.1), ArrowDown: () => tilt(-0.1), '+': () => zoomMid(1.25), '=': () => zoomMid(1.25), '-': () => zoomMid(0.8), 0: reset, ' ': () => poke() }[e.key]
      if (k) { e.preventDefault(); k(); motion.wake(); onTouch?.() }
    })
    return () => { off.abort(); unsee() }
  }, [ref, enabled, immersive, onTouch])
}
