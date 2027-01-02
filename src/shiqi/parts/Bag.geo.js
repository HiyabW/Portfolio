// Bag and charm geometry. Pure maths: runs in a worker (see build/).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V, spline as S, shell, strap, curve, tube, pebble, extrude, smoothShape, poly, lerp, smooth, gauss, noise, fbm } from '../lib/geo'

const W = S([[0, 1.18], [0.07, 1.4], [0.22, 1.47], [0.6, 1.3], [0.88, 1.07], [1, 0.97]])
const D = S([[0, 0.02], [0.03, 0.34], [0.1, 0.5], [0.3, 0.53], [0.6, 0.38], [0.85, 0.2], [1, 0.13]])
// the big slouched front pocket: left / right edges by height
const pL = S([[1.74, 0.36], [1.85, 0.14], [2.05, -0.17], [2.5, -0.35], [3.12, -0.53]])
const pR = S([[1.74, 0.42], [1.85, 0.53], [2.1, 0.6], [2.6, 0.67], [3.12, 0.72]])
const SEAM = (x) => 3.1 - 0.05 * Math.cos(x * 1.6)
function body() {
  return shell((u, v) => {
    const a = u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = (q, k) => Math.sign(q) * Math.abs(q) ** k
    let x = W(v) * e(c, 0.9), z = D(v) * e(s, 0.8)
    const n = x / 1.45, yb = 1.58 + 0.25 * n * n - 0.05 * gauss(x + 0.25, 0.5), yt = 3.63 + 0.2 * Math.abs(x / 0.97) ** 2.2
    const y = lerp(yb, yt, v), front = smooth(0.05, 0.5, s), ax = Math.abs(x), mid = smooth(0.02, 0.15, v) * smooth(1, 0.9, v)
    let d = 0
    if (front > 0) {
      const l = pL(y), r = pR(y), dl = x - l, dr = r - x, in1 = Math.min(dl, dr)
      const below = smooth(1.74, 1.95, y), top = smooth(SEAM(x) + 0.012, SEAM(x) - 0.03, y)
      const k = smooth(-0.02, 0.1, in1) * top * below
      d += k * (0.1 + 0.07 * gauss(dr - 0.1, 0.1) + 0.06 * gauss(dl - 0.1, 0.1)) // puffed panel, rolled edges
      d -= 0.05 * gauss(in1 + 0.05, 0.065) * top * smooth(1.7, 1.9, y) // crease beside it
      d -= 0.03 * gauss(y - SEAM(x) - 0.01, 0.02) * smooth(-0.6, -0.5, x) * smooth(0.8, 0.7, x)
      // soft catenary drapes under the opening
      const cat = y - 3.28 - 0.42 * (x - 0.05) ** 2
      d += 0.05 * gauss(cat, 0.055) * smooth(0.95, 0.5, ax) - 0.03 * gauss(cat - 0.11, 0.05) * smooth(0.9, 0.5, ax)
      d *= front
    }
    // gathers fanning out of the pinched corners
    const px = (ax - 0.93) / Math.max(0.12, 3.95 - y), fan = smooth(0.42, 0.85, ax)
    d += 0.034 * Math.sin(px * 17 + (x > 0 ? 1.3 : 0) + noise(y * 1.5, x, 2)) * fan * mid
    d += 0.03 * fbm(x * 1.6, y * 1.6, z * 2, 3) * mid
    if (s < -0.1) d += 0.035 * Math.sin((y - 0.35 * x * x) * 9) * gauss(y - 3.1, 0.45) * smooth(1.1, 0.3, ax)
    return V(x + c * d * 0.5, y, z + s * d * 1.15)
  }, 240, 165, { closed: true, th: 0, single: true })
}
const chain = (pts, r = 0.05, t = 0.011, gap = 1.45) => {
  const c = curve(pts), n = Math.max(2, Math.round(c.getLength() / (r * gap))), gs = []
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n, p = c.getPointAt(k), T = c.getTangentAt(k)
    const g = new THREE.TorusGeometry(r, t, 8, 24); g.scale(0.68, 1, 1); g.rotateY((i % 2) * 1.35 + 0.3)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), T)); g.translate(p.x, p.y, p.z); gs.push(g)
  }
  return mergeGeometries(gs)
}
const torus = (R, r) => new THREE.TorusGeometry(R, r, 12, 48)
const withHole = (pts, cx, cy, r) => { const s = poly(pts), h = new THREE.Path(); h.absarc(cx, cy, r, 0, 7); s.holes.push(h); return s }
const keyGeo = () => {
  const s = new THREE.Shape(); s.absarc(0, 0, 0.075, -1.35, 4.49); s.lineTo(-0.018, -0.3); s.lineTo(0, -0.33); s.lineTo(0.02, -0.3); s.lineTo(0.05, -0.285); s.lineTo(0.03, -0.26); s.lineTo(0.05, -0.235); s.lineTo(0.022, -0.21); s.lineTo(0.022, -0.07)
  const h = new THREE.Path(); h.absarc(0, 0.025, 0.026, 0, 7); s.holes.push(h)
  return extrude(s, 0.012, 0.004, 2)
}
function gem(pts, w, h, n = 18) { // faceted cabochon
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, R = curve(pts.map(([x, y]) => [x, y, 0]), true).getPoints(90)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), r = Math.hypot(x, y)
    let q = R[0], b = 9; for (const k of R) { const d = Math.abs(Math.atan2(Math.sin(Math.atan2(k.y, k.x) - a), Math.cos(Math.atan2(k.y, k.x) - a))); if (d < b) { b = d; q = k } }
    const L = Math.hypot(q.x, q.y); p.setXYZ(i, Math.cos(a) * L * r * w, Math.sin(a) * L * r * w, p.getZ(i) * h)
  }
  g.computeVertexNormals(); void n; return g
}
const star = () => { const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.075 : 0.16; p.push([Math.cos(a) * r, Math.sin(a) * r]) } return extrude(poly(p), 0.035, 0.016, 3) }
const bear = () => { const gs = [pebble(0.085, 0.085, 0.04, 2.2, 2.2, 18), pebble(0.095, 0.11, 0.045, 2.2, 2.2, 18).translate(0, -0.16, 0)]; for (const s of [-1, 1]) gs.push(pebble(0.034, 0.034, 0.025, 2, 2, 12).translate(s * 0.066, 0.07, 0), pebble(0.035, 0.07, 0.03, 2, 2, 12).rotateZ(s * 0.5).translate(s * 0.1, -0.13, 0), pebble(0.042, 0.06, 0.035, 2, 2, 12).translate(s * 0.052, -0.27, 0)); return mergeGeometries(gs) }
const tassel = () => { const gs = []; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.1 * Math.sqrt(i / 46), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.6; gs.push(strap(curve([[x * 0.6, 0, z * 0.6], [x * 1.1, -0.18, z], [x * 1.4 + 0.012 * Math.sin(i), -0.42 - 0.03 * Math.sin(i * 7), z * 1.3]]), 0.024, 0.008, { n: 8, m: 6, face: V(Math.cos(a), 0, Math.sin(a) + 0.01) })) } return mergeGeometries(gs) }

export const buildBag = () => {
    const h = (z, l, r, lift) => strap(curve([[l - 0.02, 3.2, z * 2.6], [l, 3.62, z * 1.8], [lerp(l, -0.42, 0.55), 3.93 + lift, z - 0.06], [-0.42, 4.03 + lift, -0.1 + z * 0.3], [-0.12, 3.98 + lift, -0.08 + z * 0.4], [lerp(-0.1, r, 0.6), 3.84 + lift * 0.5, z - 0.03], [r, 3.6, z * 1.8], [r + 0.03, 3.25, z * 2.4]]), 0.125, 0.055, { n: 130, m: 18, face: (v) => V(0.0, 0.25 + 0.6 * Math.sin(v * Math.PI), Math.sign(z)).normalize(), exp: 2.6 })
    const tag = (pts) => { const s = withHole(pts, 0, 0.3, 0.018), q = extrude(s, 0.014, 0.005, 2), p = q.attributes.position, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.56 + 0.5, p.getY(i) / 0.72 + 0.5); return q }
    const rect = (w, t, b) => [[-w / 2, b], [w / 2, b], [w / 2, t - 0.03], [w / 2 - 0.03, t], [-w / 2 + 0.03, t], [-w / 2, t - 0.03]]
    const pouch = mergeGeometries([pebble(0.2, 0.15, 0.045, 5, 5, 28), pebble(0.205, 0.075, 0.03, 5, 5, 28).translate(0, 0.075, 0.035)])
    return {
      body: body(), h1: h(0.1, -0.78, 0.47, 0), h2: h(-0.1, -0.5, 0.22, 0.045),
      long: strap(curve([[-0.34, 2.3, -0.5], [-0.38, 1.65, -0.42], [-0.3, 1.12, -0.28], [-0.02, 0.76, -0.18], [0.3, 0.63, -0.14], [0.62, 0.78, -0.16], [0.92, 1.18, -0.24], [1.14, 1.72, -0.34], [1.22, 2.3, -0.36]]), 0.125, 0.035, { n: 150, m: 16, face: (v) => V(0.35 * Math.cos(v * 3), 0.7, 0.75).normalize() }),
      tab: strap(curve([[0, 0.16, 0], [0, 0, 0.02], [0, -0.17, 0.01]]), 0.17, 0.028, { n: 16, m: 20, exp: 5 }),
      horn: pebble(0.062, 0.1, 0.15, 3.2, 2.6, 30), dring: torus(0.07, 0.013),
      plate: pebble(0.1, 0.058, 0.016, 9, 9, 24), knob: pebble(0.016, 0.046, 0.02, 4, 4, 14), rivet: new THREE.SphereGeometry(0.011, 10, 8),
      piping: [pL, pR].map((f, i) => tube([...Array(22)].map((_, k) => { const y = lerp(1.95, 3.04, k / 21); return [f(y) + (i ? -0.05 : 0.05), y, 0] }), 0.005, 60, 5)),
      ring: torus(0.085, 0.01), ringS: torus(0.05, 0.009), key: keyGeo(), key2: keyGeo().scale(0.85, 0.85, 1),
      tagA: tag(rect(0.5, 0.36, -0.34)), tagB: tag(rect(0.5, 0.36, -0.4)),
      dia: extrude(poly([[0, 0.17], [0.125, 0.02], [0, -0.17], [-0.125, 0.02]]), 0.02, 0.016, 3), eyebar: pebble(0.045, 0.011, 0.008, 3, 3, 10),
      cordG: tube([[0.16, 0.42, -0.06], [0.06, 0.2, 0.02], [0.01, -0.2, 0.02], [0, -1.2, 0], [0, -2.25, 0]], 0.016, 90, 8), cord2: tube([[0.2, 0.42, -0.04], [0.13, 0.1, 0.04], [0.06, -0.5, 0.03], [0.02, -1.4, 0.0], [0.005, -2.2, 0]], 0.012, 90, 8),
      bell: extrude(smoothShape([[-0.085, 0.17], [0.085, 0.17], [0.135, -0.16], [0, -0.175], [-0.135, -0.16]].flatMap((p, i, a) => { const q = a[(i + 1) % 5]; return [0.06, 0.5, 0.94].map((t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]) }), 60), 0.07, 0.018, 3),
      heart: gem([[0, 0.55], [0.5, 0.9], [0.95, 0.55], [0.8, -0.1], [0, -0.95], [-0.8, -0.1], [-0.95, 0.55], [-0.5, 0.9]], 0.16, 0.085),
      leaf: gem([[1, 0], [0.4, 0.5], [-0.5, 0.45], [-1, 0], [-0.5, -0.45], [0.4, -0.5]], 0.155, 0.055), drop: gem([[0, 1.1], [0.45, 0.2], [0.55, -0.45], [0, -0.9], [-0.55, -0.45], [-0.45, 0.2]], 0.1, 0.05),
      loopR: tube([[0, 0.17, 0], [0.085, 0.05, 0.01], [0.075, -0.17, 0], [0, -0.24, 0], [-0.075, -0.17, 0], [-0.085, 0.05, -0.01]], 0.021, 60, 10, true),
      lock: pebble(0.16, 0.085, 0.045, 6, 6, 30), shackle: tube([[-0.07, 0, 0], [-0.075, 0.1, 0], [0, 0.17, 0], [0.075, 0.1, 0], [0.07, 0, 0]], 0.016, 40, 10),
      carab: tube([[0, 0.17, 0], [0.065, 0.11, 0], [0.06, -0.08, 0], [0, -0.16, 0], [-0.045, -0.08, 0], [-0.06, 0.1, 0]], 0.0165, 70, 10, true),
      pouch, stud: new THREE.SphereGeometry(0.018, 14, 10), chA: chain([[0, -0.1, 0.05], [0.1, -0.35, 0.13], [0.2, -0.75, 0.1], [0.22, -1.1, 0.1], [0.27, -1.34, 0.1]], 0.062, 0.012), chB: chain([[0.05, -0.08, 0.05], [0.28, -0.36, 0.14], [0.43, -0.6, 0.15], [0.49, -1.0, 0.15], [0.51, -1.32, 0.14]], 0.045, 0.009), chC: chain([[0.0, -0.1, 0.0], [0.12, -0.6, 0.1], [0.34, -0.95, 0.12], [0.36, -1.3, 0.14]], 0.05, 0.01),
      tassel: tassel(), tasselCap: pebble(0.1, 0.1, 0.06, 4, 4, 20), star: star(), bear: bear(),
      bead: new THREE.IcosahedronGeometry(0.075, 1),
    }
}
