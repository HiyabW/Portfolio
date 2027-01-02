import { act, resetAct, stepAct, watch, moving as acting } from './act'

// Framing in world units: camera height, and how much of the scene fits the window.
export const EYE_Y = 6.92, FRAME = 15.7
// Turntable state + damped springs. Everything loose on the doll reads its lag from here.
// Hair: four groups of locks, each with its own rhythm, so neighbours drift apart and regroup.
// a = swing left behind by a turn, l = lift thrown out by speed, f = nod fore and aft; shake = the quick tremble at the tips.
const HAIR = [46, 66, 92, 125].map((k) => ({ k, c: 2 * 0.32 * Math.sqrt(k), a: 0, l: 0, f: 0, va: 0, vl: 0, vf: 0 })), SHAKE = { k: 420, c: 14, a: 0, l: 0, f: 0, va: 0, vl: 0, vf: 0 }
function stepHair(dt, dv, dp) {
  const spd = Math.abs(motion.all), n = 3, h = dt / n
  let e = 0
  for (const s of [...HAIR, SHAKE]) {
    const g = s === SHAKE ? 0.15 : 0.6
    s.va -= dv * g; s.vf += dp * g * 1.3; s.vl += (Math.abs(dv) * 0.25 - dp * 0.5) * g
    for (let i = 0; i < n; i++) {
      s.va += (-s.k * s.a - s.c * s.va) * h; s.a += s.va * h
      s.vl += (-s.k * s.l - s.c * s.vl + (s === SHAKE ? 0 : Math.min(9, spd * 2.2))) * h; s.l += s.vl * h
      s.vf += (-s.k * s.f - s.c * s.vf) * h; s.f += s.vf * h
    }
    const m = Math.sqrt(1 / s.k); e = Math.max(e, Math.abs(s.a), Math.abs(s.l), Math.abs(s.f), m * Math.abs(s.va), m * Math.abs(s.vl), m * Math.abs(s.vf))
  }
  return e
}
const spring = (k, c, gain) => ({ k, c, gain, x: 0, z: 0, vx: 0, vz: 0 })
export const motion = {
  act, yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0, tYaw: 0, tPitch: 0, tZoom: 1, tX: 0, tY: 0, vel: 0, all: 0, dragging: false, still: 0, dirty: true,
  hair: HAIR, shake: SHAKE, wake: () => {}, // wake() asks the renderer for a frame
  swing: { bag: spring(48, 6.5, 0.05), charm: spring(90, 7.5, 0.12), cord: spring(40, 6, 0.1), tie: spring(75, 8, 0.035) },
}
export function step(dt) {
  watch.turn = motion.yaw
  stepAct(dt)
  const m = motion, prev = m.all ?? 0, pv = m.pall ?? 0, k = 1 - Math.exp(-dt * 9), c = m.shot
  if (c && c.t < 1) { // a camera move: ease in, ease out. Anyone dragging takes over at once.
    if (m.tYaw !== c.yaw || m.tPitch !== c.pitch) c.t = 1
    else { const e = ease((c.t = Math.min(1, c.t + dt / SHOT))); m.goYaw = c.y0 + (c.yaw - c.y0) * e; m.goPitch = c.p0 + (c.pitch - c.p0) * e }
  }
  const gliding = c && c.t < 1, dy = gliding ? m.goYaw - m.yaw : (m.tYaw - m.yaw) * k
  const dp = gliding ? m.goPitch - m.pitch : (m.tPitch - m.pitch) * k
  m.pvel = dp / dt
  m.yaw += dy; m.pitch += dp; m.zoom += (m.tZoom - m.zoom) * k
  m.x += (m.tX - m.x) * k; m.y += (m.tY - m.y) * k
  m.vel = dy / dt
  m.all = m.vel + act.spin * 0.55; m.pall = m.pvel + act.lift * 0.5
  const acc = Math.max(-40, Math.min(40, (m.all - prev) / dt))
  let e = Math.abs(m.tYaw - m.yaw) + Math.abs(m.tPitch - m.pitch) + Math.abs(m.tZoom - m.zoom) + Math.abs(m.tX - m.x) + Math.abs(m.tY - m.y)
  for (const s of Object.values(m.swing)) {
    const n = 2, h = dt / n
    for (let i = 0; i < n; i++) {
      s.vx += (-s.k * s.x - s.c * s.vx + acc * s.gain * 3) * h; s.x += s.vx * h
      s.vz += (-s.k * s.z - s.c * s.vz - Math.abs(m.all) * s.gain * 3 + acc * s.gain * 1.2) * h; s.z += s.vz * h
    }
    e += Math.abs(s.x) + Math.abs(s.z) + 0.1 * (Math.abs(s.vx) + Math.abs(s.vz))
  }
  const hair = stepHair(dt, m.all - prev, m.pall - pv)
  m.busy = e > 0.004 || hair > 0.005
  const moving = m.busy || acting()
  if (!moving && m.still === 0) { m.yaw = m.tYaw; m.pitch = m.tPitch; m.zoom = m.tZoom; m.x = m.tX; m.y = m.tY; for (const s of Object.values(m.swing)) s.x = s.z = s.vx = s.vz = 0; for (const s of [...HAIR, SHAKE]) s.a = s.l = s.f = s.va = s.vl = s.vf = 0 }
  m.turning = Math.abs(m.tYaw - m.yaw) + Math.abs(m.tPitch - m.pitch) + Math.abs(m.tZoom - m.zoom) + Math.abs(m.tX - m.x) + Math.abs(m.tY - m.y) > 0.004
  m.still = moving || m.dirty ? 0 : m.still + 1
  m.dirty = false
}
export function poke(k = 1) { for (const n of ['bag', 'charm', 'cord']) { motion.swing[n].vx += 0.9 * k; motion.swing[n].vz += 0.35 } motion.wake() }
// The camera angle for each thing she does: 3/4 if she was facing front, front if she was already turned. Afterwards it
// goes back to where it was, unless someone has dragged her in the meantime or is looking at something up close.
const SHOT = 1.1, ANGLE = { matcha: [0.6, 0.06], painting: [-0.5, 0.08] }, TAU = Math.PI * 2, ease = (x) => x * x * x * (x * (6 * x - 15) + 10)
export function frameShot(state) {
  const m = motion, c = m.shot, mine = c && m.tYaw === c.yaw && m.tPitch === c.pitch, home = mine && c.home ? c.home : [m.tYaw, m.tPitch]
  let to = home
  if (ANGLE[state]) { if (m.tZoom > 1.05) return; const front = Math.round(home[0] / TAU) * TAU; to = Math.abs(home[0] - front) < 0.3 ? [front + ANGLE[state][0], ANGLE[state][1]] : [front, 0] }
  else if (!mine) { m.shot = null; return }
  m.tYaw = to[0]; m.tPitch = to[1]; m.shot = { yaw: to[0], pitch: to[1], y0: m.yaw, p0: m.pitch, t: 0, home: ANGLE[state] ? home : null }
}
export function resetMotion() {
  Object.assign(motion, { yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0, tYaw: 0, tPitch: 0, tZoom: 1, tX: 0, tY: 0, vel: 0, pvel: 0, all: 0, pall: 0, shot: null, still: 0, dirty: true }); resetAct(); act.paused = true
}
