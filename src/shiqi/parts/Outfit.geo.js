// Clothes geometry. Pure maths: runs in a worker (see build/).
import * as THREE from 'three'
import { ARM, FINGERS, armCurve, skinToArm } from '../lib/arm'
import { V, spline, shell, strap, curve, tube, pebble, lerp, clamp, smooth, gauss, noise, fbm, meshSDF, sd } from '../lib/geo'

/* ---------------- blazer block: half-width and half-depth by height ---------------- */
// nipped in at the waist (WAIST), flaring to a wide hem, loose through the chest
export const WAIST = 5.85, BREAK = 6.2
const A = spline([[3.55, 1.64], [4.0, 1.5], [4.5, 1.33], [5.2, 1.08], [WAIST, 0.84], [6.25, 1.06], [6.7, 1.3], [7.2, 1.42], [7.8, 1.5], [8.06, 1.46], [8.25, 1.12], [8.45, 0.73], [8.66, 0.47]])
const B = spline([[3.55, 1.26], [4.0, 1.14], [4.5, 1.0], [5.2, 0.78], [WAIST, 0.57], [6.25, 0.74], [6.7, 0.88], [7.2, 0.93], [7.6, 0.87], [7.9, 0.7], [8.1, 0.57], [8.3, 0.47], [8.66, 0.4]])
const E = 2.5
// front edges: buttoned across the centre, opening into the V above the break and a small cutaway at the hem
const edge = spline([[3.55, 0.3], [3.75, 0.13], [4.1, -0.02], [4.7, -0.13], [BREAK, -0.13], [7.2, 0.2], [8.2, 0.44], [8.66, 0.4]])
const edgeR = edge, edgeL = (y) => -edge(y)
// the +x front lies over the -x one
const layer = (s, x, y) => s * 0.04 * smooth(0.5, 0.12, s * x) * smooth(7.4, 6.6, y)
const fold = (x, y, z) => {
  let d = 0.034 * fbm(x * 1.3 + 4, y * 0.8, z * 1.3, 2)
  const a = Math.atan2(z, Math.abs(x)), ax = Math.abs(x), dy = y - WAIST
  d += 0.016 * Math.sin(dy * 11 + ax * 6 * Math.sign(dy) + 1.2 * noise(x * 2, y, z * 2)) * gauss(dy, 0.5) * smooth(0.12, 0.45, ax) * smooth(0, 0.16, Math.abs(dy)) // creases gathered by the waist
  d += 0.034 * Math.sin(a * 24 * Math.sign(z || 1) + 3 * noise(x * 2, y * 0.6, z * 2)) * gauss(Math.abs(dy) - 0.32, 0.2) * smooth(0.25, 0.5, ax + Math.max(0, -z)) // gathers caught under the belt
  d += 0.06 * Math.sin(a * 9 + 0.9 * Math.sign(x) + 0.8 * noise(x, y * 0.5, z)) * smooth(5.2, 3.6, y) * smooth(0.3, 0.8, ax + Math.max(0, -z)) // flared hem falls in soft flutes
  d += 0.022 * Math.sin(a * 7 + 2 * Math.sign(x) + 1.5 * noise(x, y, z)) * smooth(6, 6.4, y) * smooth(7.5, 6.7, y) * smooth(0.5, 0.9, ax + Math.max(0, -z)) // loose cloth blousing over the waist
  return d
}
const sg = (v, e) => Math.sign(v) * Math.abs(v) ** e
const ring = (a, y, k = 0) => { const p = V((A(y) + k) * sg(Math.cos(a), 2 / E), y, (B(y) + k) * sg(Math.sin(a), 2 / E)); const d = fold(p.x, p.y, p.z), n = V(p.x / A(y) ** 2, 0, p.z / B(y) ** 2).normalize(); return p.addScaledVector(n, d) }
const aFront = (x, y) => Math.acos(clamp(sg(x / A(y), E / 2), -1, 1))
const zFront = (x, y, k = 0) => { const a = A(y) + k, b = B(y) + k, z = b * Math.max(0, 1 - Math.abs(x / a) ** E) ** (1 / E); return z + fold(x, y, z) }
export const zPanel = (x, y, s) => zFront(x, y) + layer(s, x, y)

function jacketBody() {
  return shell((u, v) => {
    const corner = Math.min(u, 1 - u) * 7
    const hem = 3.62 + 0.13 * Math.max(0, 1 - corner / 0.55) ** 2 + 0.05 * smooth(0.2, 0.5, Math.min(u, 1 - u))
    const y = lerp(hem, 8.36, v), a0 = aFront(edgeR(y), y), a1 = aFront(edgeL(y), y) - 2 * Math.PI
    // spend extra columns at the front corners
    const a = lerp(a0, a1, u), p = ring(a, y)
    const back = gauss(a + Math.PI / 2, 0.035), vent = smooth(5.0, 4.6, y)
    p.z += back * (0.018 + 0.03 * vent)
    p.z -= 0.14 * smooth(8.05, 8.3, y) * Math.max(0, -Math.sin(a)) // stands clear of the shirt at the nape
    if (Math.sin(a) > 0) p.z += layer(u < 0.5 ? 1 : -1, p.x, p.y)
    for (const s of [0, -Math.PI]) { const q = gauss(a - s + (s ? 0.42 : 0.42) * (s ? -1 : 1) * -1, 0.02); p.x *= 1 - 0.01 * q } // side seams
    return p
  }, 180, 112, { th: 0.045 })
}
// front detail panels that lie on the blazer
const onFront = (l, r, off, opts = {}) => shell((u, v) => {
  const a = l(v), b = r(v), x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u)
  if (opts.s) { const f = opts.s > 0 ? 1 : smooth(-0.03, 0.14, edge(y) - x); return V(x, y, zPanel(x, y, opts.s) + f * (0.022 + off * opts.roll(u, v))) }
  return V(x, y, zFront(x, y) + 0.022 + off * (opts.roll ? opts.roll(u, v) : 1))
}, opts.nu ?? 30, opts.nv ?? 70, { th: opts.th ?? 0.036, uvRot: opts.uvRot ?? 0, rim: 5, orient: V(0, 0, 1) })
const C2 = (pts) => { const c = curve(pts.map(([x, y]) => [x, y, 0]), false, 0.4); return (t) => { const p = c.getPoint(t); return [p.x, p.y] } }

const lapelEdge = (s) => C2([[s * -0.11, BREAK], [s * 0.24, 6.58], [s * 0.68, 7.08], [s * 1.15, 7.62], [s * 1.24, 7.74]])
function lapel(s) {
  const inn = (t) => { const y = lerp(BREAK, 8.22, t); return [s * edge(y), y] }
  return onFront(inn, lapelEdge(s), 0.07, { s, uvRot: s * 0.45, nv: 100, nu: 40, roll: (u, v) => smooth(0, 0.12, v) * (0.85 + 0.45 * Math.sin(Math.PI * clamp(u)) ** 0.8) })
}
const collarFront = (s) => onFront(C2([[s * 0.47, 8.2], [s * 0.45, 8.42]]), C2([[s * 1.08, 7.9], [s * 1.2, 8.06]]), 0.082, { uvRot: s * 0.9, nv: 24, nu: 30 })
// lapel gorge upper facing: bridges lapel to collar with the notch left open
const gorge = (s) => onFront(C2([[s * 0.46, 8.18], [s * 0.455, 8.34]]), C2([[s * 1.02, 7.745], [s * 0.98, 7.97]]), 0.066, { uvRot: s * 0.5, nv: 16, nu: 26 })
const collarBack = () => shell((u, v) => {
  const a = lerp(0.35, -Math.PI - 0.35, u), y = lerp(8.16, 8.6, v), k = 0.07 + 0.02 * Math.sin(v * Math.PI)
  return V((lerp(1.14, 0.64, v) + k * 0.4) * sg(Math.cos(a), 0.85), y + 0.05 * -Math.sin(a) * (1 - v), (lerp(0.66, 0.5, v) + k) * sg(Math.sin(a), 0.85) - 0.02)
}, 110, 20, { th: 0.045, orient: V(0, 1, 0) })

/* ---------------- sleeves, cuffs, gloves ---------------- */
function sleeve(s) {
  const c = armCurve(s)
  return shell((u, v) => {
    const a = u * Math.PI * 2, t = lerp(0.0, 1, v), p = c.getPointAt(t), T = c.getTangentAt(t)
    const side = V(0, 0, 1).cross(T).normalize(), fw = T.clone().cross(side).normalize()
    const cap = Math.sqrt(clamp(1 - (1 - clamp(v / 0.13)) ** 2)), r = (lerp(0.46, 0.57, smooth(0, 0.75, v)) - 0.02 * smooth(0.85, 1, v)) * Math.max(0.02, cap)
    let d = 0
    const x = Math.cos(a), z = Math.sin(a)
    d += 0.045 * Math.sin(v * 26 + a * 1.0 + 2 * noise(v * 4, a, 1)) * gauss(v - 0.55, 0.2) * smooth(-0.3, 0.8, -x * s * -1 * -1 + 0.3) // elbow breaks
    d += 0.045 * fbm(v * 6 + s * 9, x * 1.4, z * 1.4, 3) * cap
    d += 0.032 * Math.sin(v * 22 - a * 2 * s) * gauss(v - 0.16, 0.09)
    d -= 0.02 * gauss(v - 0.125, 0.012) * (x * s > -0.5 ? 1 : 0.4) // armhole seam
    return p.addScaledVector(side, x * (r + d)).addScaledVector(fw, z * (r * 1.06 + d))
  }, 64, 110, { closed: true, th: 0.045 })
}
const cuffTube = (s) => shell((u, v) => {
  const w = (s < 0 ? ARM.L : ARM.R).wrist, a = u * Math.PI * 2, r = 0.47 - 0.03 * smooth(0.45, 0, v) + 0.014 * Math.sin(v * Math.PI) + 0.008 * noise(Math.cos(a) * 2, Math.sin(a) * 2, s)
  return V(w.x + r * Math.cos(a) + s * 0.02, lerp(w.y + 0.34, w.y - 0.19, v) - 0.012 * Math.cos(a) * s, w.z + r * 1.05 * Math.sin(a))
}, 64, 24, { closed: true, th: 0.05, uv: 'unit' })

// leather gloves: the hand, a touch thicker, with three raised seams along the back. Weighted to the finger bones in lib/arm.js.
function glove(mirror) {
  const palm = (p) => sd.smin(sd.capsule(p, [0, 0.35, 0], [0, -0.02, 0], 0.15, 0.145), sd.ellipsoid(p, [0, -0.1, 0], [0.125, 0.19, 0.185]), 0.08)
  const R = [[0.06, 0.055, 0.049, 0.03, 0.026], [0.062, 0.056, 0.048, 0.03, 0.045]]
  const digit = (p, i) => { const [a, b, c] = FINGERS[i], r = R[i === 4 ? 1 : 0]; return sd.smin(sd.capsule(p, a, b, r[0], r[1]), sd.capsule(p, b, c, r[1], r[2]), r[3]) }
  const f = (p) => {
    let d = palm(p)
    for (let i = 0; i < 5; i++) d = sd.smin(d, digit(p, i), R[i === 4 ? 1 : 0][4])
    return d - 0.012 - 0.003 * noise(p[0] * 9, p[1] * 14, p[2] * 9) // soft creases
  }
  const g = meshSDF(f, [-0.36, -0.72, -0.36], [0.36, 0.42, 0.38], 64), P = g.attributes.position, N = g.attributes.normal, ix = new Uint8Array(P.count * 4), w = new Float32Array(P.count * 4)
  const along = (p, a, b) => { const d = [0, 1, 2].map((k) => b[k] - a[k]), l = Math.hypot(...d); return [0, 1, 2].reduce((s, k) => s + (p[k] - a[k]) * d[k], 0) / l }
  for (let i = 0; i < P.count; i++) {
    const side = Math.abs(N.getX(i)) > Math.abs(N.getZ(i)), p = [P.getX(i), P.getY(i), P.getZ(i)]; g.attributes.uv.setXY(i, side ? p[2] : p[0], p[1])
    const D = [0, 1, 2, 3, 4].map((k) => digit(p, k)), b = D.indexOf(Math.min(...D)), [j0, j1, tip] = FINGERS[b]
    const on = smooth(0.03, -0.03, D[b] - palm(p)) * smooth(-0.05, 0.05, along(p, j0, j1)), far = smooth(-0.04, 0.04, along(p, j1, tip))
    ix.set([0, 1 + 2 * b, 2 + 2 * b, 0], i * 4); w.set([1 - on, on * (1 - far), on * far, 0], i * 4)
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4))
  const seams = [-1, 0, 1].map((k) => tube([...Array(9)].map((_, i) => {
    const y = lerp(0.0, -0.2, i / 8), c = k * lerp(0.05, 0.088, i / 8)
    let h = 0.5
    while (h > 0 && f([-h, y, c]) > 0) h -= 0.002
    return [-h - 0.001, y, c]
  }), 0.0065, 40, 6))
  if (mirror < 0) for (const q of [g, ...seams]) { // the other hand
    const { position: a, normal: n } = q.attributes, I = q.index.array
    for (let i = 0; i < a.count; i++) { a.setZ(i, -a.getZ(i)); n.setZ(i, -n.getZ(i)) }
    for (let i = 0; i < I.length; i += 3) { const k = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = k }
  }
  return { g, seams }
}

/* ---------------- shirt ---------------- */
// buttoned to the neck; the +x front laps over the -x one
const neckTop = spline([[0, 8.28], [0.17, 8.45], [0.33, 8.52], [0.45, 8.5], [0.6, 8.45], [1, 8.45]]), neckZ = spline([[0, 0.64], [0.17, 0.58], [0.33, 0.42], [0.45, 0.3], [0.6, 0.1]])
export const shirtZ = (x, y) => {
  const z = zFront(x, y, -0.1) - 0.045 - 0.07 * smooth(6.2, 6.8, y) + 0.018 * Math.sin(x * 11 + y * 0.9 + 1.5 * noise(x * 2, y * 0.8, 7)) * smooth(8, 6.5, y) + 0.02 * fbm(x * 3, y * 1.2, 2), ax = Math.abs(x)
  return lerp(z, neckZ(ax), smooth(7.3, 8, y) * smooth(0.62, 0.42, ax))
}
const shirtFront = (s) => shell((u, v) => {
  const xt = lerp(-0.1, 0.52, u), y = lerp(4.51, neckTop(Math.abs(xt)), v), x = s * lerp(-0.1, Math.min(1.0, A(y) - 0.2), u)
  return V(x, y, shirtZ(x, y) + s * 0.01)
}, 50, 110, { th: 0.016, orient: V(0, 0, 1) })
const placket = () => shell((u, v) => { const x = lerp(-0.1, 0.1, u), y = lerp(4.5, neckTop(Math.abs(x)), v); return V(x, y, shirtZ(x, y) + 0.026) }, 12, 110, { th: 0.02, orient: V(0, 0, 1) })
const stitch = (x) => tube([...Array(40)].map((_, i) => { const y = lerp(4.54, 8.25, i / 39); return [x, y, shirtZ(x, y) + 0.037] }), 0.0035, 160, 5)

export const BUTTONS = [5.33, 4.8] // blazer, below the belt

// one collar leaf: neck stand → roll → pointed tip spread over the blazer
function collarFn(s) {
  const I = curve([[0, 8.86, -0.5], [s * 0.34, 8.88, -0.4], [s * 0.5, 8.93, -0.05], [s * 0.455, 8.86, 0.3], [s * 0.37, 8.6, 0.57], [s * 0.26, 8.36, 0.73]])
  const K = curve([[0, 8.97, -0.56], [s * 0.4, 8.98, -0.46], [s * 0.585, 9.0, -0.05], [s * 0.565, 8.9, 0.37], [s * 0.5, 8.62, 0.67], [s * 0.35, 8.33, 0.84]])
  const O = curve([[0, 8.42, -0.72], [s * 0.68, 8.45, -0.62], [s * 1.08, 8.48, -0.12], [s * 1.19, 8.42, 0.2], [s * 1.19, 8.27, 0.44], [s * 0.94, 8.2, 0.73]])
  return (u, v) => {
    const a = I.getPoint(u), b = K.getPoint(u), c = O.getPoint(u)
    // rows 0-.25: stand, .25-1: fall, arcing over the shoulder
    if (v < 0.25) return a.lerp(b, smooth(0, 0.25, v))
    const t = (v - 0.25) / 0.75, p = b.clone().lerp(c, t)
    p.y += 0.1 * Math.sin(Math.PI * t) * (1 - 0.3 * u); p.z += 0.05 * Math.sin(Math.PI * t) * smooth(0.5, 0.9, u)
    return p
  }
}
// inside of the shirt at the nape, closing the gap under the collar stand
const shirtYoke = (s) => {
  const I = curve([[0, 8.88, -0.49], [s * 0.34, 8.9, -0.39], [s * 0.49, 8.95, -0.05], [s * 0.45, 8.88, 0.28], [s * 0.41, 8.62, 0.52]]), L = curve([[0, 8.0, -0.46], [s * 0.46, 8.0, -0.36], [s * 0.66, 8.0, 0], [s * 0.62, 7.95, 0.3], [s * 0.45, 7.9, 0.5]])
  return shell((u, v) => L.getPoint(u).lerp(I.getPoint(u), v), 40, 14, { th: 0.012 })
}
const shirtCollar = (s) => shell(collarFn(s), 90, 34, { th: 0.03, orient: V(0, 1, 0.4) })
const collarStitch = (s) => { const f = collarFn(s), up = V(s * 0.012, 0.014, 0.007); return tube([...Array(50)].map((_, i) => { const t = i / 49; return (t < 0.82 ? f((t / 0.82) * 0.975, 0.95) : f(0.975, lerp(0.95, 0.4, (t - 0.82) / 0.18))).add(up) }), 0.0035, 200, 5) }

/* ---------------- tie ---------------- */
const tieW = spline([[0, 0.105], [0.1, 0.125], [0.45, 0.18], [0.8, 0.212], [1, 0.215]])
function tieBlade() {
  const g = shell((u, v) => {
    const s = u * 2 - 1, y = lerp(8.06, 5.9, v), tip = v > 0.9 ? 0 : 0
    void tip
    const w = tieW(v), yy = y - smooth(0.0, 1, v) ** 6 * 0.2 * (1 - Math.abs(s) * 1.0)
    const x = lerp(0.03, 0.02, v) + s * w
    // over the shirt, then tucked behind the buttoned blazer
    const tuck = smooth(6.9, 6.4, yy), z = lerp(0.77, shirtZ(0, yy) + lerp(0.1, 0.055, tuck), smooth(0, 0.22, v))
    return V(x, yy, z + lerp(0.045, 0.02, tuck) * (1 - s * s) + 0.008 * Math.sin(v * 13 + s) * (1 - tuck))
  }, 30, 130, { th: 0.04, uv: 'unit', flip: true, rim: 6 })
  const p = g.attributes.position // planar UVs keep the stripes straight as the blade widens
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, (p.getX(i) - 0.07) / 0.43 + 0.5, (p.getY(i) - 5.44) / 2.66)
  return g
}
function tieKnot() {
  return shell((u, v) => {
    const a = u * Math.PI * 2, y = lerp(8.34, 7.98, v), w = lerp(0.2, 0.125, v) * Math.sin(Math.PI * clamp(v, 0.0005, 0.9995)) ** 0.28, d = 0.13 * Math.sin(Math.PI * clamp(v, 0.0005, 0.9995)) ** 0.4
    return V(0.03 + w * sg(Math.cos(a), 0.75) + 0.02 * (v - 0.5), y + 0.035 * Math.cos(a) * (1 - v), 0.74 + d * sg(Math.sin(a), 0.85))
  }, 48, 30, { closed: true, th: 0.01, uv: 'unit' })
}
const tieBand = () => { const g = strap(curve([[-0.02, 8.24, 0.74], [-0.17, 8.45, 0.66], [-0.33, 8.68, 0.46], [-0.43, 8.8, 0.08], [-0.34, 8.8, -0.35], [0, 8.8, -0.5], [0.34, 8.8, -0.35], [0.43, 8.8, 0.08], [0.35, 8.68, 0.46], [0.21, 8.45, 0.66], [0.06, 8.24, 0.74]]), 0.215, 0.045, { n: 130, m: 20, face: (v, t) => { const p = V(Math.sin((v - 0.5) * 6.28) * 0.9, 0.3, -Math.cos((v - 0.5) * 6.28)); return p.addScaledVector(t, -p.dot(t)).normalize() } })
  for (let j = 0; j <= 130; j++) for (let i = 0; i <= 20; i++) g.attributes.uv.setXY(j * 21 + i, 0.5 + 0.27 * Math.cos((i / 20) * Math.PI * 2), (j / 130) * 1.15)
  return g
}

/* ---------------- belt ---------------- */
const BELT = 0.36
export const beltZ = (x, k = 0) => (0.665 + k) * Math.max(0, 1 - Math.abs(x / (0.945 + k)) ** E) ** (1 / E)
const belt = () => shell((u, v) => {
  const a = u * Math.PI * 2, b = v - 0.5, k = 0.012 * (1 - (2 * b) ** 2)
  return V((0.945 + k) * sg(Math.cos(a), 2 / E), WAIST + b * BELT, (0.665 + k) * sg(Math.sin(a), 2 / E))
}, 160, 12, { closed: true, th: 0.05 })
// the free end: through the buckle, under the keeper, to a rounded tip
const TAIL = [-0.17, 0.66]
const beltTail = () => shell((u, v) => {
  const x = lerp(TAIL[0], TAIL[1], u), tip = clamp((x - TAIL[1] + 0.13) / 0.13), h = BELT * 0.94 * Math.sqrt(Math.max(0.0004, 1 - tip * tip))
  return V(x, WAIST + (v - 0.5) * h, beltZ(x, 0.055 * smooth(TAIL[0], -0.05, x) + 0.006))
}, 70, 12, { th: 0.04, orient: V(0, 0, 1) })
const beltStitch = (s) => tube([...Array(80)].map((_, i) => { const a = (i / 80) * Math.PI * 2; return [0.975 * sg(Math.cos(a), 2 / E), WAIST + s * (BELT / 2 - 0.035), 0.695 * sg(Math.sin(a), 2 / E)] }), 0.0055, 320, 5, true)
const tailStitch = (s) => tube([...Array(20)].map((_, i) => { const x = lerp(0.24, TAIL[1] - 0.11, i / 19); return [x, WAIST + s * (BELT * 0.47 - 0.035), beltZ(x, 0.083)] }), 0.0055, 60, 5)
const keeper = () => strap(curve([-1, -0.5, 0, 0.5, 1].map((t) => [0.4, WAIST + t * (BELT / 2 + 0.012), beltZ(0.4, 0.1 - 0.05 * t ** 4)])), 0.085, 0.032, { n: 24, m: 14 })
const buckle = () => { // polished frame: a soft-edged bar swept round a rounded rectangle
  const P = (t) => { const a = Math.PI + t * Math.PI * 2; return V(0.178 * sg(Math.cos(a), 0.5), 0.212 * sg(Math.sin(a), 0.5), 0) }
  return shell((u, v) => {
    const p = P(v % 1), d = P((v + 0.002) % 1).sub(P((v + 0.998) % 1)).normalize(), a = u * Math.PI * 2
    return p.addScaledVector(V(d.y, -d.x, 0), 0.044 * sg(Math.cos(a), 0.7)).add(V(0, 0, 0.032 * sg(Math.sin(a), 0.7) - 0.25 * p.x * p.x))
  }, 28, 200, { closed: true, th: 0, single: true })
}
const prong = () => tube([[-0.17, 0, 0.0], [-0.13, 0, 0.045], [0, 0, 0.05], [0.13, 0, 0.045], [0.2, 0, 0.04]], 0.022, 40, 12)

/* ---------------- sticky notes ---------------- */
function note(w, h, cx, cy, rot, off = 0.13) {
  const c = Math.cos(rot), s = Math.sin(rot), kx = (zFront(cx + 0.2, cy) - zFront(cx - 0.2, cy)) / 0.4, ky = (zFront(cx, cy + 0.2) - zFront(cx, cy - 0.2)) / 0.4 // stiff paper, not draped cloth
  const g = shell((u, v) => {
    const a = (u - 0.5) * w, b = (v - 0.5) * h, x = cx + a * c - b * s, y = cy + a * s + b * c
    const curl = 0.13 * (1 - v) ** 2.4 * (0.55 + 0.45 * u) + 0.03 * (1 - v) * (u - 0.5) ** 2
    return V(x, y, lerp(zFront(x, y), zFront(cx, cy) + kx * (x - cx) + ky * (y - cy), 0.8) + off + curl * (off < 0.1 ? 0.35 : 1))
  }, 24, 24, { th: 0.008, uv: 'unit', rim: 2 })
  return g
}

/* ---------------- skirt and legs ---------------- */
const skirtW = spline([[3.12, 1.44], [3.6, 1.34], [4.0, 1.23], [4.5, 1.06], [5.2, 0.82], [5.97, 0.72]]), skirtD = spline([[3.12, 1.06], [3.6, 0.97], [4.0, 0.86], [4.5, 0.7], [5.2, 0.5], [5.97, 0.4]])
// knife pleats: a long shallow face, then a quick fold back under the next one, opening towards the hem
const PLEATS = 26
const skirt = () => shell((u, v) => {
  const a = u * Math.PI * 2, y = lerp(3.12, 5.97, v), q = u * PLEATS + 0.25, f = q - Math.floor(q), open = smooth(5.6, 3.2, y)
  const k = (f < 0.84 ? f / 0.84 : (1 - f) / 0.16) - 0.5, d = (0.02 + 0.085 * open) * k + 0.02 * open * noise(Math.cos(a) * 2, y * 0.6, Math.sin(a) * 2)
  return V((skirtW(y) + d) * sg(Math.cos(a), 0.92), y + 0.02 * open * k, (skirtD(y) + d) * sg(Math.sin(a), 0.92))
}, PLEATS * 13, 22, { closed: true, th: 0.022 })
const waistband = () => shell((u, v) => { const a = u * Math.PI * 2, y = lerp(5.74, 6.0, v); return V(0.74 * sg(Math.cos(a), 0.92), y, 0.42 * sg(Math.sin(a), 0.92)) }, 96, 8, { closed: true, th: 0.03 })
const skirtLining = () => shell((u, v) => { const a = u * Math.PI * 2; return V(1.1 * v * Math.cos(a), 4.12, 0.74 * v * Math.sin(a)) }, 64, 4, { th: 0.01, orient: V(0, -1, 0) })

const thigh = () => shell((u, v) => { // ends in the rounded ball of the joint
  const a = u * Math.PI * 2, q = v * 1.35, cap = q < 0.3 ? Math.sqrt(clamp(1 - (1 - q / 0.3) ** 2)) : 1, y = 2.86 + (q < 0.3 ? 0.3 * (1 - Math.sqrt(clamp(1 - (q / 0.3) ** 2))) + (q > 0.299 ? 0 : 0) : q)
  void cap
  const r = 0.312 * (q < 0.3 ? Math.sin((q / 0.3) * Math.PI * 0.5) : 1 + 0.06 * (q - 0.3))
  const yy = q < 0.3 ? 2.86 + 0.3 * (1 - Math.cos((q / 0.3) * Math.PI * 0.5)) : y
  return V(r * Math.cos(a), yy, r * Math.sin(a) + 0.01)
}, 64, 50, { closed: true, th: 0, single: true })
const shin = () => shell((u, v) => { // cupped rim: low at the knee, high at the sides and back
  const a = u * Math.PI * 2, top = 3.02 + 0.2 * (1 - smooth(-0.1, 1, Math.sin(a))) + 0.05 * Math.cos(a) ** 2, y = lerp(0.9, top, v)
  const r = spline([[0.9, 0.14], [1.6, 0.18], [2.25, 0.26], [2.42, 0.312], [2.8, 0.325], [3.3, 0.335]])(y)
  return V(r * Math.cos(a), y, r * 1.03 * Math.sin(a))
}, 72, 60, { closed: true, th: 0.02 })

/* ---------------- socks and kitten heels ---------------- */
const S = (...p) => spline(p)
// the foot inside the shoe, arched over a low heel. front/back profile points per station;
// stations fan from horizontal (leg) to vertical (toe)
const foot = {
  fz: S([0, 0.335], [0.2, 0.31], [0.45, 0.235], [0.56, 0.26], [0.66, 0.42], [0.78, 0.72], [0.9, 1.0], [0.97, 1.16], [1, 1.2]),
  fy: S([0, 2.5], [0.2, 2.05], [0.45, 1.25], [0.56, 1.02], [0.66, 0.84], [0.78, 0.55], [0.9, 0.3], [0.97, 0.19], [1, 0.15]),
  bz: S([0, -0.335], [0.2, -0.32], [0.45, -0.25], [0.56, -0.28], [0.66, -0.31], [0.72, -0.24], [0.8, 0.2], [0.9, 0.72], [0.97, 1.05], [1, 1.18]),
  by: S([0, 2.49], [0.2, 2.0], [0.45, 1.2], [0.56, 0.85], [0.66, 0.56], [0.72, 0.47], [0.8, 0.28], [0.9, 0.1], [0.97, 0.09], [1, 0.1]),
  w: S([0, 0.335], [0.2, 0.31], [0.45, 0.225], [0.56, 0.215], [0.66, 0.225], [0.78, 0.27], [0.88, 0.27], [0.95, 0.17], [0.985, 0.1], [1, 0.02]),
}
const footAt = (a, t) => {
  const m = 0.5 + 0.5 * sg(Math.sin(a), 0.95)
  return V(foot.w(t) * sg(Math.cos(a), 0.97), lerp(foot.by(t), foot.fy(t), m), lerp(foot.bz(t), foot.fz(t), m))
}
const sock = (s) => shell((u, v) => {
  const a = u * Math.PI * 2, p = footAt(a, v), cuff = smooth(0.13, 0.11, v), c = smooth(0.25, 0.42, v) * smooth(0.72, 0.58, v)
  const d = 0.018 * cuff + 0.022 * c * Math.sin(p.y * 17 + 3 * noise(p.x * 3 + s * 3, p.y * 3, p.z * 3)) + 0.014 * c * noise(p.x * 4 + s, p.y * 4, p.z * 4)
  return p.add(V(Math.cos(a) * d, c * d * 0.5, Math.sin(a) * d))
}, 96, 130, { closed: true, th: 0.03 })

// the pump is lofted between the edge of its sole and its topline, over a pointed toe
const loop = (half) => curve([...half, ...half.slice(1, -1).reverse().map(([x, y, z]) => [-x, y, z])], true)
const soleY = S([-0.37, 0.43], [-0.1, 0.4], [0.2, 0.28], [0.5, 0.125], [0.75, 0.055], [1.0, 0.045], [1.3, 0.05], [1.56, 0.075])
const SOLE = loop([[0, -0.36], [0.16, -0.31], [0.225, -0.12], [0.215, 0.12], [0.25, 0.42], [0.315, 0.72], [0.275, 1.0], [0.16, 1.28], [0.055, 1.48], [0, 1.54]].map(([x, z]) => [x, soleY(z), z]))
const TOP = loop([[0, 0.84, -0.345], [0.15, 0.82, -0.3], [0.245, 0.73, -0.13], [0.275, 0.61, 0.1], [0.295, 0.52, 0.3], [0.285, 0.5, 0.48], [0.225, 0.53, 0.64], [0.13, 0.57, 0.73], [0.05, 0.585, 0.765], [0, 0.588, 0.77]])
const pump = () => shell((u, v) => {
  const a = SOLE.getPoint(u % 1), b = TOP.getPoint(u % 1), w = Math.max(Math.abs(a.x), Math.abs(b.x)) * 1.09 + 0.012, toe = smooth(0.5, 1.1, a.z), heel = smooth(-0.15, -0.34, a.z)
  const c = V(Math.sign(a.x) * w * Math.min(1, Math.abs(a.x) / lerp(0.05, 0.2, toe)) ** lerp(1, 0.8, toe), lerp(a.y, b.y, 0.55) + 0.015 * toe, lerp(a.z, b.z, 0.4) - 0.07 * heel)
  return V(0, 0, 0).addScaledVector(a, (1 - v) ** 2).addScaledVector(c, 2 * v * (1 - v)).addScaledVector(b, v * v)
}, 150, 30, { closed: true, th: 0.026 })
const pumpSole = () => shell((u, v) => { const p = SOLE.getPoint(u % 1); return V(p.x * v * 1.02, soleY(p.z) - 0.014, p.z) }, 150, 10, { closed: true, th: 0.03, orient: V(0, -1, 0) })
const topline = () => tube(TOP.getPoints(90).slice(0, -1).map((p) => [p.x * 1.02, p.y, p.z]), 0.016, 220, 10, true)
// short slim heel: broad where it meets the sole, curving in to a small tip
const kitten = () => shell((u, v) => {
  const a = u * Math.PI * 2, t = Math.min(1, v * 1.04), x = S([0, 0.2], [0.25, 0.135], [0.55, 0.082], [1, 0.062])(t), back = S([0, -0.355], [0.3, -0.33], [1, -0.285])(t), front = S([0, 0.0], [0.25, -0.1], [0.55, -0.155], [1, -0.165])(t)
  const cap = v > 0.97 ? 1 - (v - 0.97) / 0.03 : 1, z = (back + front) / 2, r = (front - back) / 2
  return V(x * cap * Math.cos(a), lerp(soleY(z + r * Math.sin(a)) - 0.01, 0.002, t), z + r * cap * Math.sin(a))
}, 48, 60, { closed: true, th: 0, single: true })

const shirtButton = () => { // four-hole button with a raised rim
  const p = [[0, 0.01], [0.022, 0.01], [0.03, 0.02], [0.038, 0.022], [0.044, 0.014], [0.044, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y))
  return new THREE.LatheGeometry(p, 32).rotateX(Math.PI / 2)
}

export const buildLegs = () => ({
    skirt: skirt(), band: waistband(), lining: skirtLining(), thigh: thigh(), shin: shin(),
    socks: [-1, 1].map(sock), pump: pump(), sole: pumpSole(), edge: topline(), heel: kitten(),
})

export const buildOutfit = () => {
    const flap = (s) => shell((u, v) => { const a = s > 0 ? lerp(1.02, 0.42, u) : lerp(Math.PI - 1.02, Math.PI - 0.42, u), y = lerp(4.82, 5.2, v) - 0.02 * Math.sin(u * Math.PI), p = ring(a, y, 0.05); return p }, 30, 16, { th: 0.035, orient: V(s, 0, 0.8) })
    const jet = (s) => strap(curve([...Array(12)].map((_, i) => ring(s > 0 ? lerp(1.05, 0.39, i / 11) : lerp(Math.PI - 1.05, Math.PI - 0.39, i / 11), 5.23, 0.03))), 0.05, 0.03, { face: V(s, 0, 0.6), n: 30, m: 10 })
    const dart = (s) => tube([...Array(16)].map((_, i) => { const y = lerp(5.3, 7.0, i / 15), x = s * A(y) * 0.64; return [x, y, zFront(x, y) + 0.027] }), 0.0065, 50, 5)
    return {
      body: jacketBody(), lap: [-1, 1].map(lapel), col: [-1, 1].map(collarFront), gor: [-1, 1].map(gorge), colB: collarBack(), sl: [-1, 1].map((s) => skinToArm(sleeve(s), s)), cuffs: [-1, 1].map(cuffTube),
      gloves: [glove(1), glove(-1)], shirt: [-1, 1].map(shirtFront), plk: [placket()], st: [stitch(-0.08), stitch(0.08), ...[-1, 1].map(collarStitch)], scol: [-1, 1].flatMap((s) => [shirtCollar(s), shirtYoke(s)]),
      blade: tieBlade(), knot: tieKnot(), tband: tieBand(), flaps: [-1, 1].map(flap), jets: [-1, 1].map(jet), darts: [-1, 1].map(dart),
      chest: shell((u, v) => { const a = u * Math.PI * 2, y = lerp(5.6, 8.35, v), w = S([5.6, 0.6], [6.3, 0.66], [7.3, 0.85], [7.9, 0.9], [8.15, 0.72], [8.35, 0.44])(y), d = S([5.6, 0.3], [6.3, 0.36], [7.3, 0.36], [7.9, 0.3], [8.35, 0.24])(y); return V(w * Math.cos(a), y, (d + 0.03 * gauss(Math.cos(a) - 0.35, 0.3) * gauss(y - 7.3, 0.5) + 0.03 * gauss(Math.cos(a) + 0.35, 0.3) * gauss(y - 7.3, 0.5)) * Math.sin(a)) }, 80, 60, { closed: true, th: 0, single: true }),
      yel: note(0.57, 0.57, 0.975, 7.28, 0.09), pin: note(0.5, 0.63, -0.84, 4.42, -0.13, 0.09),
      btn: pebble(0.088, 0.088, 0.028, 2.2, 2.4, 28), sbtn: shirtButton(), belt: belt(), tail: beltTail(), keep: keeper(), buckle: buckle(), prong: prong(), beltSt: [-1, 1].flatMap((s) => [beltStitch(s), tailStitch(s)]), eyelet: new THREE.CircleGeometry(0.018, 20),
      holes: BUTTONS.map((h) => tube([[-0.108, h, 0], [0.01, h, 0]].map(([x, y]) => [x, y, zPanel(x, y, 1) + 0.024]), 0.012, 12, 6)),
      sleeveBtn: pebble(0.035, 0.035, 0.014, 2.3, 2.3, 18),
      edges: [-1, 1].map((s) => { const c = lapelEdge(s); return tube([...Array(40)].map((_, i) => { const [x, y] = c(lerp(s > 0 ? 0.03 : 0.15, 0.95, i / 39)), q = x + s * 0.02; return [q, y - 0.012, zPanel(q, y, s) + 0.03] }), 0.012, 90, 6) }),
    }
}
