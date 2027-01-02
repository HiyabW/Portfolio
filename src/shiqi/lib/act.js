// What she does. A pose is a set of targets; springs chase them, so every move winds up, overshoots and settles.
// Body first, arms a beat later, head last. Nothing here touches three.js objects: parts/Rig.jsx reads `act.v`.
import * as THREE from 'three'
import { ARM, handTurn } from './arm'
import { CANVAS, STROKES, strokeAt } from './strokes'

export const STATES = ['idle', 'matcha', 'painting']
const V3 = THREE.Vector3, M4 = THREE.Matrix4
const REST_L = { at: [ARM.L.wrist.x, ARM.L.wrist.y + 0.04, ARM.L.wrist.z], pole: [-1, 0, -0.3], f: [0, -1, 0], p: [1, 0, -0.25], curl: [0.22, 0.3, 0.1, 0.15], k: 0 }
const REST_R = { at: [ARM.R.wrist.x, ARM.R.wrist.y + 0.04, ARM.R.wrist.z], pole: [1, 0, -0.3], f: [0, -1, 0], p: [0.28, 0, -1], curl: [1.25, 1.5, 0.5, 0.7], k: 0 }
// body channels at rest
const BASE = {
  hx: 0, hy: 0, hz: 0, hr: 0, ht: 0, cp: 0, ct: 0, cr: 0, // hips and chest: shift, drop, roll, twist, lean
  np: 0, ny: 0, nr: 0, // head: nod, turn, tilt
  kl: 0, kr: 0, ll: 0, lr: 0, // knees and heels (l = screen left)
  al: 0, ar: 0, bl: 0, br: 0, // where each foot stands: across, and forward
  fx: 0, fy: 0, fj: 0, // whole figure: step aside, turn and hop
  look: 1, gx: 0, gy: 0, // 1 = eyes on the viewer, otherwise where they point
  sl: 0, sr: 0, // eyelids
  ms: 1, mo: 0, mw: 1, mx: 0, // mouth: smile to frown, open, width, shift
  wl: 0, wr: 0, wf: 0, // brows: lift of each, and a frown
  down: 0, // the bag is on the ground
  glass: 0, easel: 0, palette: 0, stool: 0,
}
const SPRING = { body: [150, 0.42], head: [115, 0.38], leg: [190, 0.5], eye: [700, 0.95], face: [260, 0.6], arm: [125, 0.56], brush: [620, 0.85], prop: [170, 0.45], spin: [60, 0.62] }
const KIND = { hx: 'body', hy: 'body', hz: 'body', hr: 'body', ht: 'body', cp: 'body', ct: 'body', cr: 'body', np: 'head', ny: 'head', nr: 'head', kl: 'leg', kr: 'leg', ll: 'leg', lr: 'leg', al: 'leg', ar: 'leg', bl: 'leg', br: 'leg', fx: 'body', fy: 'spin', fj: 'body', look: 'eye', gx: 'eye', gy: 'eye', sl: 'face', sr: 'face', ms: 'face', mo: 'face', mw: 'face', mx: 'face', wl: 'face', wr: 'face', wf: 'face', down: 'prop', glass: 'prop', easel: 'prop', palette: 'prop', stool: 'prop' }
const LAG = { body: 0, leg: 0.02, eye: 0, face: 0.08, head: 0.07, arm: 0.05, prop: 0.04, spin: 0.1 }
const WINDUP = 0.1

const flat = (h) => { const q = handTurn(h.f, h.p); return [...h.at, ...h.pole, h.k ?? 1, q.x, q.y, q.z, q.w, ...h.curl, ...(h.curl.length < 5 ? [0.04] : [])] } // 16 numbers
const spring = (x) => ({ x, v: 0, to: x })
let seed = 1
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const between = (a, b) => a + (b - a) * rnd(), pick = (a) => a[Math.floor(rnd() * a.length)], clamp01 = (x) => Math.min(1, Math.max(0, x)), ease = (x) => x * x * (3 - 2 * x)

export const act = { state: 'idle', on: false, paused: true, still: true, t: 0, hips: new M4(), chest: new M4(), head: new M4(), chestInv: new M4(), blink: [0, 0], paint: 0, tap: 0, spin: 0, lift: 0, short: false }
const S = {}, L = [], Rt = [] // springs: body channels, both arms
// Someone's mouse over her: where it is, in world units just in front of her. Her eyes go first and her head comes a little
// way after. Only while she stands and breathes: whatever else she is doing, she keeps her eyes on that.
// on = the mouse is over her, k = how far her eyes have gone over to it, head = how far her head has turned and nodded
export const watch = { on: false, to: [0, 0], at: [0, 0], z: 6, k: 0, turn: 0, head: { y: spring(0), p: spring(0) } }
const FACE_Y = 9.9, HEAD = { share: 0.38, turn: 0.3, up: 0.13, down: 0.17, k: 42, c: 11 } // her face's height; how much of the way her head goes, and how far at most
let queue, pose, age, hold, pending, beat, boil, nextBoil, nextBlink, blinkAt, groove, brush

/* ---------------- poses ---------------- */
const sip = { at: [-0.5, 8.05, 1.95], pole: [-0.9, -1, 0.1], f: [0.72, 0.05, 0.7], p: [0.72, 0, -0.7], curl: [0.62, 0.85, 0.35, 0.45] }
const H = {
  hip: { at: [-1.5, 5.72, 0.42], pole: [-1, 0.1, -0.75], f: [0.72, -0.35, 0.6], p: [0.6, -0.1, -0.8], curl: [0.45, 0.6, -0.3, 0.1] },
  up: { at: [-2.75, 11.15, 0.35], pole: [-1, 0.1, -0.4], f: [0.1, 1, 0.05], p: [0.5, 0, 1], curl: [-0.05, 0, -0.3, 0, 0.2] },
  upR: { at: [2.75, 11.15, 0.35], pole: [1, 0.1, -0.4], f: [-0.1, 1, 0.05], p: [-0.5, 0, 1], curl: [-0.05, 0, -0.3, 0, 0.2] },
  sideR: { at: [1.55, 5.72, 0.42], pole: [1, 0.1, -0.75], f: [-0.72, -0.35, 0.6], p: [-0.6, -0.1, -0.8], curl: [0.45, 0.6, -0.3, 0.1] },
  reach: { at: [2.25, 4.45, 0.75], pole: [1, 0, -0.4], f: [0, -1, 0], p: [0.28, 0, -1], curl: REST_R.curl },
  letGo: { at: [2.25, 4.5, 0.7], pole: [1, 0, -0.4], f: [0, -1, 0], p: [0.28, 0, -1], curl: [0.25, 0.3, -0.1, 0, 0.1] },
  cup: { at: [-2.12, 9.2, 0.38], pole: [-1, -0.7, -0.1], f: [0.12, 1, -0.3], p: [1, 0, 0.1], curl: [0.22, 0.25, 0.1, 0.1] },
  wave: { at: [-2.55, 8.85, 1.0], pole: [-0.7, -1, -0.2], f: [-0.15, 1, 0.1], p: [0.15, 0.05, 1], curl: [-0.1, -0.05, -0.35, 0, 0.2] },
  wave2: { at: [-2.25, 8.95, 1.05], pole: [-0.7, -1, -0.2], f: [0.35, 1, 0.1], p: [0.1, 0.05, 1], curl: [0, 0, -0.3, 0, 0.17] },
  chin: { at: [-0.72, 8.0, 1.5], pole: [-0.9, -1, 0.1], f: [0.45, 0.85, -0.1], p: [0.3, 0.1, -1], curl: [0.75, 0.9, 0.1, 0.1] },
  out: { at: [-2.95, 6.3, 0.9], pole: [-0.4, -1, -0.5], f: [-0.75, 0.2, 0.55], p: [0.1, 1, 0.35], curl: [0.05, 0.1, -0.25, 0, 0.13] },
  bagUp: { at: [2.15, 5.0, 1.05], pole: [0.8, -0.3, -1], f: [0, -1, 0], p: [0.28, 0, -1], curl: REST_R.curl },
  bagOut: { at: [2.35, 4.72, 0.55], pole: [1, -0.2, -0.5], f: [0, -1, 0], p: [0.28, 0, -1], curl: REST_R.curl },
  sip,
  glass: { at: [-1.35, 6.95, 1.75], pole: [-0.8, -1, -0.2], f: [0.45, 0.05, 0.9], p: [0.9, 0, -0.45], curl: sip.curl },
  cheers: { at: [-2.0, 8.0, 1.95], pole: [-0.7, -1, -0.2], f: [0.3, 0.1, 0.95], p: [0.95, 0, -0.3], curl: sip.curl },
  palette: { at: [1.72, 6.05, 1.15], pole: [0.9, -0.8, -0.6], f: [-0.55, 0.05, 0.85], p: [-0.25, 0.8, 0.55], curl: [0.2, 0.3, -0.2, 0.1] },
  rest: { at: [-1.75, 6.3, 1.25], pole: [-0.9, -0.8, -0.4], f: [-0.5, -0.1, 0.85], p: [0.6, -0.8, 0.1], curl: [0.75, 0.9, 0.35, 0.3] },
  dip: { at: [0.35, 7.1, 1.95], pole: [-0.9, -0.7, 0.2], f: [0.75, -0.4, 0.2], p: [0.1, -0.9, -0.2], curl: [0.75, 0.9, 0.35, 0.3] },
}
// stances: weight on one leg, and the other one doing something
const popL = { hx: -0.34, hr: -0.13, ht: 0.08, cr: 0.17, ct: 0.1, nr: -0.16, kr: 0.5, lr: 0.45, br: 0.22, ar: 0.12, hy: 0.06 }, popR = { hx: 0.34, hr: 0.13, ht: -0.08, cr: -0.17, ct: -0.1, nr: 0.16, kl: 0.5, ll: 0.45, bl: 0.22, al: -0.12, hy: 0.06 }
const wide = { al: -0.34, ar: 0.34, hy: 0.14, kl: 0.15, kr: 0.15 }, crossL = { ...popR, al: 0.5, bl: 0.42, ll: 0.5, kl: 0.3 }, crossR = { ...popL, ar: -0.5, br: 0.42, lr: 0.5, kr: 0.3 }
// faces
const laugh = { ms: 1.15, mo: 0.95, mw: 0.95, wl: 0.04, wr: 0.04 }, grin = { ms: 1.3, mw: 1.1, wl: 0.02, wr: 0.02 }, pout = { ms: -0.7, mw: 0.5, wf: 0.35 }, frown = { ms: -1, mw: 0.8, wf: 1 }, flatLips = { ms: 0.05, mw: 0.62, mx: 0.03 }, hmm = { ms: -0.25, mw: 0.6, mx: 0.04, wl: 0.06, wf: 0.3 }, yawn = { ms: 0, mo: 1.15, mw: 0.55, wl: 0.06, wr: 0.06, sl: 1, sr: 1 }
const P = (o, time, more) => ({ ...o, time, ...more })
const IDLE = {
  wave: () => [P({ ...popL, nr: -0.2, L: H.wave, ...laugh }, 0.36), P({ L: H.wave2 }, 0.19, { add: true }), P({ L: H.wave }, 0.19, { add: true }), P({ L: H.wave2 }, 0.19, { add: true }), P({ L: H.wave }, 0.6, { add: true })],
  bop: () => P({ ...wide, nr: 0.16, np: 0.07, cr: 0.1, hx: 0.1, L: H.cup, sl: 1, sr: 1, ...grin }, 4.2, { groove: 2.6 }),
  // puts the bag down, has a good stretch, picks it up again
  stretch: () => { const bend = { hy: 0.72, kl: 0.55, kr: 0.55, hx: 0.16, cr: -0.3, cp: 0.14, ct: 0.1, nr: -0.06, ny: 0.3, np: 0.22, look: 0, gx: 0.09, gy: -0.08 }; return [
    P({ ...bend, R: H.reach, ...flatLips }, 0.42), P({ ...bend, R: H.letGo, down: 1, ...flatLips }, 0.3),
    P({ down: 1, hy: 0.1, kl: 0.2, kr: 0.2, cp: 0.07, L: REST_L, R: H.letGo, ms: 0.5 }, 0.3),
    P({ down: 1, hy: -0.1, ll: 0.38, lr: 0.38, cp: -0.14, np: -0.16, nr: 0.08, L: H.up, R: H.upR, ...yawn }, 1.5, { shiver: 1 }),
    P({ down: 1, ...popR, kl: 0.1, ll: 0.1, cr: -0.3, nr: 0.06, L: H.up, R: H.sideR, sl: 1, sr: 1, ms: 0.9 }, 1.0),
    P({ down: 1, hy: 0.14, kl: 0.25, kr: 0.25, cp: 0.1, np: 0.12, nr: -0.1, R: H.letGo, sl: 0.5, sr: 0.5, ms: 0.3, mo: 0.3, mw: 0.5 }, 0.75),
    P({ ...bend, down: 1, R: H.letGo, ...flatLips }, 0.4), P({ ...bend, down: 1, R: H.reach, ...flatLips }, 0.16),
    P({ ...popL, nr: -0.14, R: H.bagOut, ...grin }, 1.0)] },
}
const withGlass = (o) => ({ L: H.glass, glass: 1, ...o })
const MATCHA = {
  sip: () => [P(withGlass({ ...crossL, cr: -0.05, ct: -0.1, nr: 0.06, np: 0.05, look: 0.6, gy: -0.03, L: H.sip, ms: 0, mw: 0.28 }), 0.6, { drink: 1 }), P({ look: 1, gy: 0, sl: 0.24, sr: 0.24 }, 1.25, { add: true, drink: 1 })],
  yum: () => P(withGlass({ ...wide, hx: -0.12, cr: 0.12, nr: -0.22, np: -0.08, sl: 1, sr: 1, mw: 1.14 }), 1.5, { groove: 2.2 }),
  swirl: () => P(withGlass({ ...popL, nr: 0.1, ny: -0.3, np: 0.14, look: 0, gx: -0.1, gy: -0.08, ...flatLips, ms: 0.5 }), 1.5, { swirl: 1, groove: 0.5 }),
  cheers: () => P(withGlass({ ...popR, bl: 0, cr: -0.2, nr: 0.22, L: H.cheers, ...laugh }), 1.5),
  sway: () => P(withGlass({ ...crossR, ny: 0.16, nr: 0.1, R: H.bagOut }), 1.3, { groove: 1.3, glance: 1 }),
}
const atEasel = (o) => ({ fx: 0.4, easel: 1, palette: 1, stool: 1, L: H.rest, R: H.palette, ...o })
const ADMIRE = [
  () => [P(atEasel({ ...popR, hz: -0.14, cp: -0.14, cr: -0.16, ny: -0.5, nr: 0.17, look: 0, gx: -0.1, gy: 0, sl: 0.3, sr: 0.3, ...frown, wl: 0.04 }), 1.15), P({ ...hmm, wf: 0.2, nr: -0.2, hx: -0.15, hr: -0.05, cr: 0.08 }, 0.7, { add: true })],
  () => P(atEasel({ ...popR, L: H.dip, ny: 0.3, np: 0.16, nr: 0.04, look: 0, gx: 0.05, gy: -0.09, ...flatLips }), 0.85, { dab: 1 }),
  () => P(atEasel({ ...popL, nr: -0.14, ny: 0.06, ...grin }), 1.0, { groove: 1.5 }),
]

/* ---------------- playing them ---------------- */
// Mostly she just breathes; about every 15 seconds she waves, has a stretch or bops to her headphones.
const GAP = 15
function* idle() {
  for (let n = 0; ; n++) {
    yield P({}, GAP, { calm: true })
    yield IDLE[['wave', 'stretch', 'bop'][n % 3]]()
  }
}
function* matcha() {
  yield P(withGlass({ ...popL, L: H.glass, ny: -0.25, nr: 0.08, np: 0.1, look: 0, gx: -0.1, gy: -0.06, ...laugh }), 0.9)
  for (;;) for (const k of act.short ? ['sip', 'yum', 'cheers'] : ['sip', 'yum', 'swirl', 'sip', 'sway', 'cheers']) yield MATCHA[k]()
}
function* painting() {
  let from = Math.floor(act.paint * STROKES.length); if (from >= STROKES.length) from = act.paint = 0 // picks up where she left off
  yield P(atEasel({ ...popL, L: H.out, ny: -0.3, nr: -0.1, mw: 1.1 }), 0.9)
  for (let s = from; s < STROKES.length; s++) {
    yield { stroke: s }
    if (s % 6 === 5) yield ADMIRE[Math.floor(s / 6) % 3]()
  }
  yield P(atEasel({ ...popR, L: H.out, cr: -0.12, nr: 0.17, ny: -0.1, ...laugh }), 2.6, { groove: 1.6 })
  yield P(atEasel({ ...popL, ny: -0.45, look: 0, gx: -0.1 }), 1.6)
  yield* painting()
}
const PLAY = { idle, matcha, painting }

export function resetAct(s = 1) {
  seed = s * 7919 + 13
  for (const k in BASE) S[k] = spring(BASE[k])
  flat(REST_L).forEach((x, i) => (L[i] = spring(x))); flat(REST_R).forEach((x, i) => (Rt[i] = spring(x)))
  Object.assign(act, { state: 'idle', still: true, t: 0, paint: 0, tap: 0, dab: 0, swirl: 0, drink: 0, level: 1, spin: 0, lift: 0, blink: [0, 0], turns: 0, v: S, L, R: Rt })
  queue = []; pose = null; age = 0; hold = 0; pending = null; beat = 0; boil = {}; nextBoil = 0; nextBlink = 1.2; blinkAt = -9; groove = 0; brush = null
  watch.k = 0; for (const s of Object.values(watch.head)) s.x = s.v = s.to = 0
  act.play = idle(); settle()
}
// Safe to call at any moment: the springs carry her over from wherever she is.
export function perform(state) {
  if (!PLAY[state]) return
  queue = []; brush = null; hold = 0; act.state = state; act.play = PLAY[state](); act.still = false
  if (state === 'matcha' && act.level < 0.6) act.level = 1
}
const setHand = (A, h) => { const q = flat(h); let d = 0; for (let i = 7; i < 11; i++) d += q[i] * A[i].x; if (d < 0) for (let i = 7; i < 11; i++) q[i] *= -1; q.forEach((x, i) => (A[i].to = x)) }
function next() {
  if (!queue.length) { const r = act.play.next(); queue = [r.value].flat() }
  const p = queue.shift(); age = 0
  if (p.stroke !== undefined) {
    const len = STROKES[p.stroke].p.reduce((s, q, i, a) => (i ? s + Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) : 0), 0)
    brush = { s: p.stroke, reach: between(0.13, 0.2), go: 0.17 + len * between(0.24, 0.4), lift: between(0.04, 0.1) }; hold = brush.reach + brush.go + brush.lift
    const [x, y] = strokeAt(p.stroke, 0.5), side = p.stroke % 12 < 6 ? 1 : -1
    pending = { o: atEasel({ hx: 0.13 * side + (x - 0.5) * 0.12, hr: 0.07 * side, kl: side > 0 ? 0.35 : 0, ll: side > 0 ? 0.35 : 0, kr: side < 0 ? 0.35 : 0, lr: side < 0 ? 0.35 : 0, cr: (x - 0.5) * 0.1 - 0.03 * side, ct: -0.2 + (x - 0.5) * 0.1, cp: 0.03 + (0.5 - y) * 0.07, ny: -0.42 + (x - 0.5) * 0.12, np: 0.02 + (0.5 - y) * 0.16, nr: 0.05 * side + between(-0.04, 0.04), look: 0, gx: -0.1, gy: (y - 0.55) * 0.1, ...(p.stroke % 5 === 3 ? pout : p.stroke % 5 === 1 ? { ms: 0.2, mo: 0.3, mw: 0.45 } : p.stroke % 5 === 4 ? { ms: 0.9 } : flatLips) }), done: new Set(['wind']), brush: true }
    groove = 0.35; act.swirl = act.dab = act.drink = 0; pose = p; return
  }
  brush = null; hold = p.time * between(0.9, 1.12)
  const o = p.add ? { ...pending?.o, ...p } : p
  pending = { o, done: new Set(p.add ? ['wind'] : []) }; pose = p; groove = p.groove ?? 0
  act.swirl = p.swirl ?? 0; act.dab = p.dab ?? 0; act.drink = p.drink ?? 0
  if (p.turn) { act.turns += p.turn }
  if (p.glance && rnd() < p.glance) act.glance = [act.t + 0.25, act.t + between(0.7, 1.1), pick([-1, 1]) * 0.1, between(-0.03, 0.05)]
}
// Give each part its target when its moment comes: wind-up, body, arms, head.
function assign() {
  const { o, done } = pending, wind = done.has('wind') ? 0 : WINDUP
  if (!done.has('wind0') && wind) { done.add('wind0'); for (const k in BASE) if (KIND[k] === 'body' && k !== 'fx') S[k].to = S[k].x - (pose.calm ? 0 : 0.25) * ((o[k] ?? BASE[k]) - S[k].x) }
  for (const kind in LAG) {
    if (done.has(kind) || age < (wind ? WINDUP : 0) * (kind === 'eye' || kind === 'prop' ? 0 : 1) + LAG[kind]) continue
    done.add(kind)
    if (kind === 'arm') { if (!pending.brush) setHand(L, o.L ?? (o.glass ? H.glass : REST_L)); setHand(Rt, o.R ?? REST_R) }
    else for (const k in BASE) if (KIND[k] === kind) S[k].to = k === 'fy' ? act.turns * Math.PI * 2 : o[k] ?? BASE[k]
  }
}

/* ---------------- the brush ---------------- */
// held like a pen: where the fingers pinch it, and which way it points, in hand space
export const BRUSH = { at: new V3(0.12, -0.4, 0.15), dir: new V3(0.2, -0.9, -0.3).normalize(), size: 0.85 }
const TIP = BRUSH.at.clone().addScaledVector(BRUSH.dir, 0.9 * BRUSH.size).add(new V3(0, -0.34, 0)), PAINTING = { pole: [0.15, -1, 0.05], f: [-0.95, 0.12, -0.15], p: [-0.1, -1, 0.12], curl: [0.72, 0.85, 0.3, 0.35], k: 1 }
export const canvasPose = new M4().compose(new V3(...CANVAS.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(CANVAS.lean, CANVAS.turn, 0, 'YXZ')), new V3(1, 1, 1))
const qPaint = handTurn(PAINTING.f, PAINTING.p), tmp = new V3(), tmp2 = new V3()
function stroke() {
  const b = brush, t = clamp01((age - b.reach) / b.go), on = age > b.reach && t < 1, [x, y] = strokeAt(b.s, ease(t) * 0.6 + t * 0.4)
  const off = on ? 0 : age < b.reach ? 0.28 * (1 - age / b.reach) : 0.2
  tmp.set((x - 0.5) * CANVAS.w, (y - 0.5) * CANVAS.h, 0.075 + off).applyMatrix4(canvasPose); tmp.x -= S.fx.x; tmp.applyMatrix4(act.chestInv).sub(tmp2.copy(TIP).applyQuaternion(qPaint))
  setHand(L, { ...PAINTING, at: tmp.toArray() })
  act.paint = Math.max(act.paint, (b.s + (age > b.reach ? t : 0)) / STROKES.length)
}

// the glass, and where her hand must be for the straw to meet her lips
export const CUP = { at: [0.43, -0.27, 0], turn: -0.785, size: 1.3 }
const STRAW = new V3(0, 1, -0.36).applyEuler(new THREE.Euler(0, CUP.turn, 0)).multiplyScalar(CUP.size).applyEuler(new THREE.Euler(Math.PI / 2, 0, 0)).add(new V3(...CUP.at)), LIPS = new V3(0.07, 9.27, 1.2), qSip = handTurn(sip.f, sip.p), PALM = new V3(0, -0.34, 0)
function toLips() {
  tmp.copy(LIPS).applyMatrix4(act.head).applyMatrix4(act.chestInv).sub(tmp2.copy(STRAW).add(PALM).applyQuaternion(qSip))
  for (let i = 0; i < 3; i++) L[i].to = tmp.getComponent(i)
}

/* ---------------- each frame ---------------- */
const e1 = new THREE.Euler(0, 0, 0, 'YXZ'), q1 = new THREE.Quaternion(), one = new V3(1, 1, 1), HIPS = new V3(0, 4.6, 0), CHEST = new V3(0, 5.85, 0), NECK = new V3(0, 8.85, -0.1)
const about = (out, c, x, y, z, dx = 0, dy = 0, dz = 0) => { q1.setFromEuler(e1.set(x, y, z, 'YXZ')); out.compose(tmp.set(c.x + dx, c.y + dy, c.z + dz), q1, one); return out.multiply(m1.makeTranslation(-c.x, -c.y, -c.z)) }, m1 = new M4(), m2 = new M4()
function settle() {
  const v = S, br = act.on ? Math.sin(act.t * 1.7) : 0
  about(act.hips, HIPS, 0, v.ht.x, v.hr.x, v.hx.x, -v.hy.x, v.hz.x)
  act.chest.copy(act.hips).multiply(about(m2, CHEST, v.cp.x - 0.014 * br, v.ct.x, v.cr.x, 0, 0.032 * br, 0.01 * br))
  act.head.copy(act.chest).multiply(about(m2, NECK, v.np.x + watch.head.p.x, v.ny.x + watch.head.y.x, v.nr.x))
  act.chestInv.copy(act.chest).invert()
}
function integrate(dt) {
  const n = Math.ceil(dt / 0.009), h = dt / n
  for (let i = 0; i < n; i++) {
    for (const k in S) { const s = S[k], [K, z] = SPRING[KIND[k]], add = wob[k] ?? 0; s.v += (K * (s.to + add - s.x) - 2 * z * Math.sqrt(K) * s.v) * h; s.x += s.v * h }
    for (const A of [L, Rt]) { const [K, z] = SPRING[A === L && brush ? 'brush' : 'arm']; for (let j = 0; j < A.length; j++) { const s = A[j]; s.v += (K * (s.to + (j < 3 ? wob[(A === L ? 'l' : 'r') + j] ?? 0 : 0) - s.x) - 2 * z * Math.sqrt(K) * s.v) * h; s.x += s.v * h } }
  }
}
const limit = (x, a, b) => (x > 0 ? b * Math.tanh(x / b) : a * Math.tanh(x / a)) // eases up to its limits
function follow(dt) {
  const w = watch, { y, p } = w.head, near = w.k < 0.02 ? 1 : 1 - Math.exp(-dt * 15)
  for (let i = 0; i < 2; i++) w.at[i] += (w.to[i] - w.at[i]) * near
  const turn = Math.atan2(w.at[0], w.z) - w.turn, side = Math.atan2(Math.sin(turn), Math.cos(turn))
  const on = w.on && act.state === 'idle' && pose.calm && Math.abs(side) < 1.2 // not over her shoulder, if someone has turned her round
  w.k += ((on ? 1 : 0) - w.k) * (1 - Math.exp(-dt * 9))
  y.to = on ? limit(HEAD.share * side, -HEAD.turn, HEAD.turn) : 0
  p.to = on ? limit(-HEAD.share * Math.atan2(w.at[1] - FACE_Y, w.z), -HEAD.up, HEAD.down) : 0
  const n = Math.ceil(dt / 0.009), h = dt / n
  for (const s of [y, p]) for (let i = 0; i < n; i++) { s.v += (HEAD.k * (s.to - s.x) - HEAD.c * s.v) * h; s.x += s.v * h }
}
const wob = { nr: 0, ny: 0, np: 0, cr: 0, l0: 0, l1: 0, l2: 0 }
const lid = (t) => (t < 0 || t > 0.24 ? 0 : t < 0.07 ? t / 0.07 : t < 0.11 ? 1 : 1 - (t - 0.11) / 0.13)
export function stepAct(dt) {
  if (act.paused) { act.spin = act.lift = 0; return }
  act.on = true; act.still = false; act.t += dt; age += dt
  if (!pending || age >= hold) next()
  assign()
  // hand-drawn unevenness: a fresh tiny offset every few frames, never quite the same twice
  if (pose.calm) boil = {} // at rest she only breathes
  else if (act.t > nextBoil) { nextBoil = act.t + between(0.09, 0.17); for (const [k, a] of [['cr', 0.007], ['ct', 0.008], ['np', 0.011], ['ny', 0.013], ['nr', 0.013], ['l0', 0.025], ['l1', 0.03], ['r1', 0.025], ['hx', 0.01]]) boil[k] = (rnd() - 0.5) * 2 * a * (brush && k[0] === 'l' ? 0 : 1) }
  for (const k in wob) wob[k] = 0
  Object.assign(wob, boil)
  // to the music
  const b0 = beat; beat += dt * 1.85; if (Math.floor(beat) !== Math.floor(b0)) act.amp = between(0.7, 1.25)
  const g = groove * (act.amp ?? 1), hit = Math.exp(-5 * (beat % 1)), side = Math.floor(beat) % 2 ? 1 : -1
  wob.hy = 0.055 * g * hit; wob.kl = wob.kr = 0.12 * g * hit; wob.np += 0.06 * g * hit; wob.nr += 0.03 * g * side; wob.ny += 0.02 * g * side; if (pose?.shiver) { const s = 0.02 * Math.sin(act.t * 42) * Math.exp(-2 * Math.abs(age - 0.8)); wob.cr += s; wob.nr += s }
  if (act.swirl) { wob.l0 = 0.13 * Math.cos(act.t * 11); wob.l2 = 0.13 * Math.sin(act.t * 11) } else wob.l2 = 0
  if (act.dab) { wob.l1 = 0.12 * Math.sin(act.t * 17); wob.l0 = 0.07 * Math.cos(act.t * 8) }
  if (act.drink && act.v.glass.x > 0.5 && age > 0.2) act.level = Math.max(0.3, act.level - dt * 0.14)
  const gl = act.glance; if (gl && act.t > gl[0]) { if (act.t > gl[1]) { act.glance = null; S.look.to = pending.o.look ?? 1; S.gx.to = pending.o.gx ?? 0; S.gy.to = pending.o.gy ?? 0 } else { S.look.to = 0.2; S.gx.to = gl[2]; S.gy.to = gl[3] } }
  const hx0 = S.hx.x, oldHead = S.ny.x + watch.head.y.x + S.ct.x + S.ht.x + S.fy.x, sideWas = S.cr.x * 3 + hx0 + S.nr.x * 1.6, upWas = S.fj.x - S.hy.x + (S.np.x + watch.head.p.x) * 0.8
  if (brush) stroke(); else if (act.drink && pending.done.has('arm')) toLips()
  integrate(dt); follow(dt); settle()
  // what the hair and everything hanging off her feel
  act.spin = Math.max(-7, Math.min(7, (S.ny.x + watch.head.y.x + S.ct.x + S.ht.x + S.fy.x - oldHead) / dt + (0.45 * (S.cr.x * 3 + S.hx.x + S.nr.x * 1.6 - sideWas)) / dt)); act.lift = (S.fj.x - S.hy.x + (S.np.x + watch.head.p.x) * 0.8 - upWas) / dt
  // eyes
  if (act.t > nextBlink) { blinkAt = act.t; nextBlink = act.t + (rnd() < 0.18 ? 0.3 : between(1.6, 4.2)) }
  const shut = lid(act.t - blinkAt)
  act.blink[0] = Math.max(shut, clamp01(S.sl.x)); act.blink[1] = Math.max(shut, clamp01(S.sr.x))
}
// jump straight to a moment and hold it: still pictures, reduced motion
export function freeze(state, seconds = 0, s = 1) {
  resetAct(s); act.on = false
  if (state !== 'idle' || seconds) { act.paused = false; perform(state); for (let t = 0; t < seconds; t += 1 / 60) stepAct(1 / 60) }
  act.paused = true; act.spin = act.lift = 0
}
// start moving, or hold a still picture of the state for people who prefer no motion
const STILL = { idle: 0, matcha: 2.0, painting: 31 }
export function begin(state, calm) { if (calm) freeze(state, STILL[state]); else { act.paused = false; if (state !== act.state) perform(state) } }
export const moving = () => !act.paused
Object.assign(act, { freeze, perform })
resetAct()
