/* eslint-disable no-loop-func, no-mixed-operators */
// Geometry toolkit: seeded noise, splines, thick cloth shells, tubes and an SDF mesher.
import * as THREE from 'three'

export const V = (x, y, z) => new THREE.Vector3(x, y, z)
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const gauss = (d, s) => Math.exp(-(d * d) / (s * s))

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function h3(x, y, z) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 61)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
// value noise in [-1, 1]
export function noise(x, y = 0, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const s = (t) => t * t * t * (t * (t * 6 - 15) + 10)
  const u = s(x - xi), v = s(y - yi), w = s(z - zi)
  const L = (a, b, t) => a + (b - a) * t
  const c = (i, j, k) => h3(xi + i, yi + j, zi + k)
  return 2 * L(
    L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w) - 1
}
export const fbm = (x, y = 0, z = 0, o = 3) => {
  let s = 0, a = 0.5
  for (let i = 0; i < o; i++) { s += a * noise(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; a *= 0.5 }
  return s
}

// monotone cubic through [[x, y], ...]
export function spline(pts) {
  const n = pts.length, d = [], m = []
  for (let i = 0; i < n - 1; i++) d[i] = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0])
  m[0] = d[0]; m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1]
    if (x >= pts[n - 1][0]) return pts[n - 1][1]
    let i = 0
    while (x > pts[i + 1][0]) i++
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1]
  }
}

export const curve = (pts, closed = false, tension = 0.5) =>
  new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p))), closed, 'catmullrom', tension)

// make every triangle agree with its vertex normals
function fixWinding(pos, nor, idx) {
  const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0)
  for (let i = 0; i < idx.length; i += 3) {
    const [p, q, r] = [idx[i], idx[i + 1], idx[i + 2]]
    a.fromArray(pos, p * 3); b.fromArray(pos, q * 3).sub(a); c.fromArray(pos, r * 3).sub(a)
    b.cross(c)
    const d = b.x * (nor[p * 3] + nor[q * 3] + nor[r * 3]) + b.y * (nor[p * 3 + 1] + nor[q * 3 + 1] + nor[r * 3 + 1]) + b.z * (nor[p * 3 + 2] + nor[q * 3 + 2] + nor[r * 3 + 2])
    if (d < 0) { idx[i + 1] = r; idx[i + 2] = q }
  }
}

/**
 * Solid sheet from a parametric surface fn(u, v) -> Vector3, with rounded rims.
 * Group 0 = outside + rims, group 1 = inside. UVs are in world units.
 */
export function shell(fn, nu, nv, { th = 0.03, closed = false, flip = false, uvRot = 0, single = false, uv: uvMode = 'world', rim = 4, orient = closed ? 'out' : null } = {}) {
  const W = nu + 1, H = nv + 1, P = []
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) P.push(fn(closed && i === nu ? 0 : i / nu, j / nv))
  const at = (i, j) => P[j * W + i]
  const N = P.map((_, k) => {
    const i = k % W, j = (k / W) | 0
    const i0 = closed ? (i - 1 + nu) % nu : Math.max(0, i - 1), i1 = closed ? (i + 1) % nu : Math.min(nu, i + 1)
    const du = at(i1, j).clone().sub(at(i0, j)), dv = at(i, Math.min(nv, j + 1)).clone().sub(at(i, Math.max(0, j - 1)))
    const n = du.cross(dv)
    if (n.lengthSq() < 1e-14) return V(0, 0, 0)
    return n.normalize().multiplyScalar(flip ? -1 : 1)
  })
  // degenerate poles borrow from the neighbouring row
  N.forEach((n, k) => {
    if (n.lengthSq() > 0) return
    const j = (k / W) | 0, jj = j < H / 2 ? j + 1 : j - 1
    for (let i = 0; i < nu; i++) n.add(N[jj * W + i])
    n.lengthSq() > 0 ? n.normalize() : n.set(0, 1, 0)
  })
  // orient: 'out' = away from each row's centre, Vector3 = towards that direction
  if (orient) {
    let s = 0
    for (let j = 0; j < H; j++) {
      const c = V(0, 0, 0)
      if (orient === 'out') { for (let i = 0; i < nu; i++) c.add(at(i, j)); c.divideScalar(nu) }
      for (let i = 0; i < nu; i++) s += orient === 'out' ? N[j * W + i].dot(at(i, j).clone().sub(c)) : N[j * W + i].dot(orient)
    }
    if (s < 0) N.forEach((n) => n.negate())
  }
  let rowLen = 0
  const rows = [0.15, 0.4, 0.6, 0.85].map((r) => Math.round(r * nv))
  rows.forEach((j) => { for (let i = 0; i < nu; i++) rowLen += at(i, j).distanceTo(at(i + 1, j)) / rows.length })
  const vs = [0]
  const mi = (W / 2) | 0
  for (let j = 1; j < H; j++) vs[j] = vs[j - 1] + at(mi, j).distanceTo(at(mi, j - 1))
  const arc = new Float32Array(W * H) // place u by arc length so the weave stays square
  for (let j = 0; j < H; j++) { for (let i = 1; i < W; i++) arc[j * W + i] = arc[j * W + i - 1] + at(i, j).distanceTo(at(i - 1, j)); const L = arc[j * W + nu] || 1; for (let i = 0; i < W; i++) arc[j * W + i] = arc[j * W + nu] ? arc[j * W + i] / L : i / nu }
  const cr = Math.cos(uvRot), sr = Math.sin(uvRot)
  const pos = [], nor = [], uv = [], outer = [], inner = []
  const push = (p, n, off, i, j) => {
    pos.push(p.x + n.x * off, p.y + n.y * off, p.z + n.z * off); nor.push(n.x, n.y, n.z)
    if (uvMode === 'unit') uv.push(i / nu, j / nv)
    else { const a = arc[j * W + i] * rowLen, b = vs[j]; uv.push(a * cr - b * sr, a * sr + b * cr) }
  }
  const quad = (out, a, b, c, d) => out.push(a, b, c, b, d, c)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) push(at(i, j), N[j * W + i], th / 2, i, j)
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * W + i; quad(outer, k, k + 1, k + W, k + W + 1) }
  if (!single) {
    const b0 = pos.length / 3
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { push(at(i, j), N[j * W + i].clone().negate(), th / 2, i, j) }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = b0 + j * W + i; quad(inner, k, k + 1, k + W, k + W + 1) }
    const border = (cells, prev) => {
      const s = pos.length / 3, K = rim
      cells.forEach(([i, j], q) => {
        const p = at(i, j), n = N[j * W + i], [pi, pj] = prev(i, j)
        const e = p.clone().sub(at(pi, pj)); e.addScaledVector(n, -e.dot(n))
        e.lengthSq() < 1e-14 ? e.set(0, 0, 0) : e.normalize()
        for (let k = 0; k <= K; k++) {
          const a = (k / K) * Math.PI
          const d = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(e, Math.sin(a))
          pos.push(p.x + d.x * th / 2, p.y + d.y * th / 2, p.z + d.z * th / 2); d.normalize(); nor.push(d.x, d.y, d.z)
          const a2 = arc[j * W + i] * rowLen + (k / K) * th, b2 = vs[j] + (k / K) * th
          uvMode === 'unit' ? uv.push(i / nu, j / nv) : uv.push(a2 * cr - b2 * sr, a2 * sr + b2 * cr)
        }
        if (q) for (let k = 0; k < K; k++) { const b = s + (q - 1) * (K + 1) + k; quad(outer, b, b + 1, b + K + 1, b + K + 2) }
      })
    }
    const R = (n) => [...Array(n).keys()]
    border(R(W).map((i) => [i, 0]), (i) => [i, 1])
    border(R(W).map((i) => [i, nv]), (i) => [i, nv - 1])
    if (!closed) {
      border(R(H).map((j) => [0, j]), (i, j) => [1, j])
      border(R(H).map((j) => [nu, j]), (i, j) => [nu - 1, j])
    }
  }
  fixWinding(pos, nor, outer); fixWinding(pos, nor, inner)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex([...outer, ...inner].length < 1 ? [] : outer.concat(inner))
  g.addGroup(0, outer.length, 0)
  if (inner.length) g.addGroup(outer.length, inner.length, 1)
  return g
}

// sheet between two edge curves; bulge lifts the middle along `up`
export function ribbonBetween(a, b, nu, nv, opts = {}) {
  const { bulge = 0, up = V(0, 0, 1), map } = opts
  return shell((u, v) => {
    const p = a(v).clone().lerp(b(v), u).addScaledVector(up, bulge * (1 - (2 * u - 1) ** 2))
    return map ? map(p, u, v) : p
  }, nu, nv, opts)
}

// sweep a flat rounded section (w × h) along a curve. `face` orients the wide side.
export function strap(c, w, h, { n = 80, m = 20, face = V(0, 0, 1), exp = 3, closed = false, taper } = {}) {
  return shell((u, v) => {
    const p = c.getPointAt(clamp(v)), t = c.getTangentAt(clamp(v))
    const f = typeof face === 'function' ? face(v, t) : face
    const side = t.clone().cross(f).normalize(), up = side.clone().cross(t).normalize()
    const a = u * Math.PI * 2, k = taper ? taper(v) : 1
    const cs = Math.cos(a), sn = Math.sin(a)
    const x = Math.sign(cs) * Math.abs(cs) ** (2 / exp) * w * 0.5 * k, y = Math.sign(sn) * Math.abs(sn) ** (2 / exp) * h * 0.5 * k
    return p.addScaledVector(side, x).addScaledVector(up, y)
  }, m, n, { closed: true, th: 0, single: true })
}

export const tube = (pts, r, n = 64, m = 10, closed = false) =>
  new THREE.TubeGeometry(Array.isArray(pts) ? curve(pts, closed) : pts, n, r, m, closed)

// superellipsoid: rounded boxes with soft, product-like corners
export function pebble(rx, ry, rz, e1 = 4, e2 = 4, n = 48) {
  const s = (v, e) => Math.sign(v) * Math.abs(v) ** (2 / e)
  return shell((u, v) => {
    const a = u * Math.PI * 2, b = (v - 0.5) * Math.PI, cb = s(Math.cos(b), e1)
    return V(rx * cb * s(Math.cos(a), e2), ry * s(Math.sin(b), e1), rz * cb * s(Math.sin(a), e2))
  }, n, n, { closed: true, th: 0, single: true })
}

export function extrude(shape, depth, bevel = 0.02, seg = 3, curveSegments = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments })
  g.translate(0, 0, -depth / 2)
  return g
}
export function smoothShape(pts, n = 120, holes = []) {
  const ring = (p) => new THREE.SplineCurve([...p, p[0]].map(([x, y]) => new THREE.Vector2(x, y)))
  const closedPts = (p) => curve(p.map(([x, y]) => [x, y, 0]), true).getPoints(n).slice(0, -1).map((q) => new THREE.Vector2(q.x, q.y))
  void ring
  const s = new THREE.Shape(closedPts(pts))
  holes.forEach((h) => s.holes.push(new THREE.Path(closedPts(h))))
  return s
}
export const poly = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))

// --- SDF + surface nets, used for the hands ---
export const sd = {
  capsule: (p, a, b, r0, r1 = r0) => {
    const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2]
    const pax = p[0] - a[0], pay = p[1] - a[1], paz = p[2] - a[2]
    const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz))
    return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - lerp(r0, r1, h)
  },
  ellipsoid: (p, c, r) => {
    const q = Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2])
    return (q - 1) * Math.min(...r)
  },
  smin: (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return lerp(b, a, h) - k * h * (1 - h) },
}
export function meshSDF(f, min, max, n = 64) {
  const C = Array.isArray(n) ? n : [n, n, n], [nx, ny, nz] = C, sz = max.map((m, i) => (m - min[i]) / C[i]), DX = nx + 1, DY = ny + 1, DZ = nz + 1
  const val = new Float32Array(DX * DY * DZ), id = (i, j, k) => (k * DY + j) * DX + i
  for (let k = 0; k < DZ; k++) for (let j = 0; j < DY; j++) for (let i = 0; i < DX; i++)
    val[id(i, j, k)] = f([min[0] + i * sz[0], min[1] + j * sz[1], min[2] + k * sz[2]])
  const vi = new Int32Array(DX * DY * DZ).fill(-1), pos = [], nor = [], idx = []
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let c = 0, x = 0, y = 0, z = 0
    for (let e = 0; e < 12; e++) {
      const ax = (e / 4) | 0, q = e % 4, o = [0, 0, 0]
      o[(ax + 1) % 3] = q & 1; o[(ax + 2) % 3] = q >> 1
      const o2 = [...o]; o2[ax] = 1
      const a = val[id(i + o[0], j + o[1], k + o[2])], b = val[id(i + o2[0], j + o2[1], k + o2[2])]
      if (a < 0 === b < 0) continue
      const t = a / (a - b); c++
      x += o[0] + (ax === 0 ? t : 0); y += o[1] + (ax === 1 ? t : 0); z += o[2] + (ax === 2 ? t : 0)
    }
    if (!c) continue
    vi[id(i, j, k)] = pos.length / 3
    const p = [min[0] + (i + x / c) * sz[0], min[1] + (j + y / c) * sz[1], min[2] + (k + z / c) * sz[2]]
    pos.push(...p)
    const h = sz[0] * 0.5
    const g = V(f([p[0] + h, p[1], p[2]]) - f([p[0] - h, p[1], p[2]]), f([p[0], p[1] + h, p[2]]) - f([p[0], p[1] - h, p[2]]), f([p[0], p[1], p[2] + h]) - f([p[0], p[1], p[2] - h])).normalize()
    nor.push(g.x, g.y, g.z)
  }
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) for (let ax = 0; ax < 3; ax++) {
    const o = [i, j, k]; o[ax]++
    if (val[id(i, j, k)] < 0 === val[id(...o)] < 0) continue
    const u = (ax + 1) % 3, v = (ax + 2) % 3
    const q = (a, b) => { const c = [i, j, k]; c[u] -= a; c[v] -= b; return vi[id(...c)] }
    const a = q(0, 0), b = q(1, 0), c = q(0, 1), d = q(1, 1)
    if (Math.min(a, b, c, d) < 0) continue
    idx.push(a, b, c, b, d, c)
  }
  fixWinding(pos, nor, idx)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2))
  g.setIndex(idx)
  return g
}
