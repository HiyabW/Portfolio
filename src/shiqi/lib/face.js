// The sculpt: head surface, eyelids, nose, lips and painted skin tones. 1 unit = 100px of the reference.
import * as THREE from 'three'
import { V, clamp, lerp, smooth, gauss, noise, rng, spline, shell } from './geo'
import { OUTLINE, rimAt, rimDistance, upperness, lidHeight, lidDown, lidFoot } from './eyeShape'

// Chibi proportions: widest low down at the cheeks, a short round jaw and hardly any chin.
const CY = 10.05, UP = 1.92, DOWN = 1.27, WIDE = 1.33 // widest line, crown height, chin drop, half width
const JAW = 1.04 // taper of the lower face: higher is narrower
// Side profile below the eyes, as a fraction of the head's depth: one unbroken, barely receding line from the nose
// past the mouth, rolling round a single full chin. s runs from 0 at the eyes to 1 at the very bottom.
const profile = (s) => (1 + 0.055 * smooth(0.3, 0.65, s)) * Math.max(0, 1 - s ** 5) ** 0.3
// the back of the skull: a full curve behind the ears, tucking in at the nape and the crown
// and the underside of the jaw lifts from the chin towards the ears
const lift = (z, y) => 0.75 * smooth(0.7, -0.5, z) * smooth(9.65, 8.7, y)
export function tuck(p) { p.y += lift(p.z, p.y); return p }
// the back of the head rounds under towards the neck
export const under = (y) => (y < CY ? Math.max(0, 1 - ((y - CY) / DOWN) ** 2) ** 0.45 : 1)
// seen from the side the forehead overhangs and the face leans back towards the bridge of the nose
export const overhang = (y) => 1 + 0.16 * smooth(10.1, 10.75, y) * smooth(11.95, 11, y) - 0.05 * gauss(y - 9.95, 0.25)
export function occiput(p) { p.z -= 0.36 * gauss(p.y - 10.42, 1) * smooth(0, 1.15, -p.z); return p }
const cosp = (c, p) => Math.max(c, 0) ** p
// how flat the front is: a broad plane across the eyes and cheeks, rounder on the forehead and chin
const flat = (y) => lerp(2.8, 2.25, smooth(10.35, 11, y)) - 0.65 * smooth(9.6, 9, y)
function base(theta, psi) {
  const s = Math.sin(psi), c = Math.cos(psi), ct = Math.cos(theta), st = Math.sin(theta), low = s < 0
  const y = CY + (low ? DOWN : UP) * s
  const w = WIDE * cosp(c, low ? JAW : 0.97)
  const front = 1.2 * overhang(y) * (low ? profile(-s) : cosp(c, 0.85)), back = 1.2 * under(y) * cosp(c, low ? 1 : 0.9)
  const d = lerp(back, front, smooth(-0.6, 0.6, ct))
  const e = 2 / (ct > 0 ? flat(y) : 2.25), k = (v) => Math.sign(v) * Math.abs(v) ** e
  return tuck(occiput(V(w * k(st), y, d * k(ct))))
}

// front surface height of the bare head form at (x, y)
export function faceZ(x, y) {
  const s = (y - CY) / (y < CY ? DOWN : UP), c = Math.sqrt(Math.max(0, 1 - s * s)), w = WIDE * cosp(c, s < 0 ? JAW : 0.97), d = 1.2 * overhang(y) * (s < 0 ? profile(-s) : cosp(c, 0.85))
  return d * Math.max(0, 1 - Math.abs(x / w) ** flat(y)) ** (1 / flat(y))
}

// ---- eyes: real openings with sculpted lids (eyeShape.js) ----
export const EYE = { x: 0.74, y: 10.05, w: 0.39, h: 0.42 }, NOSE_Y = 9.55, MOUTH_Y = 9.29
// the smile: one brushed line in a round, shallow curve; the +x corner runs a little longer and higher, a slight smirk.
export const SMILE = { left: 0.325, right: 0.355, h: 0.1, smirk: 0.06 }
// u runs from -1 (left corner) to 1 (right corner)
export const smileX = (u) => u * (u < 0 ? SMILE.left : SMILE.right)
export const smileY = (u) => -SMILE.h * (1 - Math.abs(u) ** 2.1) + SMILE.smirk * ((u + 1) / 2) ** 2
const EP = 2.2
// normalised distance from the eye centre: 1 at the edge of the white
const eyeQ = (ax, y) => (Math.abs((ax - EYE.x) / EYE.w) ** EP + Math.abs((y - EYE.y) / EYE.h) ** EP) ** (1 / EP)
function sculpt(p) {
  const { x, y } = p, ax = Math.abs(x)
  if (p.z < 0) return p
  const f = smooth(0.15, 0.6, p.z)
  let z = 0
  const q = eyeQ(ax, y)
  // cheeks, chin, brow
  z += 0.07 * gauss(ax - 0.74, 0.36) * gauss(y - 9.42, 0.3) * smooth(0.9, 2.1, q)
  // the bridge dips between the eyes
  z -= 0.07 * gauss(x, 0.2) * gauss(y - 10.02, 0.2)
  // a tiny button nose: soft bridge, round tip, tucked underside
  z += 0.16 * gauss(x, y < NOSE_Y ? 0.112 + 0.35 * (NOSE_Y - y) : 0.112) * gauss(y - NOSE_Y, y < NOSE_Y ? 0.19 : 0.1)
  const calm = smooth(1.08, 1.5, q) // features fade out around the eye
  p.z += z * calm * f
  if (q < 2) { const [d, s] = rimDistance(ax - EYE.x, y - EYE.y); if (d < 0.3) p.z += lidHeight(d, s) * f }
  return p
}

export const hairline = spline([[0, 11.3], [0.5, 11.22], [0.85, 10.95], [1.12, 10.25], [1.4, 9.95], [1.8, 9.4], [2.2, 9.12], [3.15, 9.05]])

const C = (h) => new THREE.Color(h)
function skinTone(p) {
  const { x, y, z } = p, ax = Math.abs(x), c = C('#a26c48')
  const mix = (h, k) => c.lerp(C(h), clamp(k))
  mix('#84502f', 0.5 * smooth(9.1, 8.72, y))
  const f = smooth(-0.1, 0.4, z)
  mix('#b67a4e', 0.45 * f * gauss(x, 0.55) * gauss(y - 10.85, 0.4))
  mix('#b4512f', 0.42 * f * gauss(ax - 0.84, 0.32) * gauss(y - 9.46, 0.22))
  mix('#b0552f', 0.28 * f * gauss(x, 0.1) * gauss(y - NOSE_Y, 0.08))
  mix('#7c452a', 0.45 * f * gauss(x, 0.085) * gauss(y - NOSE_Y + 0.08, 0.028))
  // lids: just a flushed lower edge
  if (z > 0.2 && Math.hypot(ax - EYE.x, y - EYE.y) < 0.8) {
    const [d, s] = rimDistance(ax - EYE.x, y - EYE.y), up = upperness(s)
    mix('#743425', 0.55 * (1 - up) * smooth(0.035, 0.0, d))
  }
  // painted scalp under the strands
  const phi = Math.abs(Math.atan2(x, z)), h0 = hairline(phi), hl = h0 + lift(z, h0) + 0.05 * noise(x * 9, y * 9, z * 9)
  const s = smooth(hl - 0.07, hl + 0.1, y)
  c.lerp(C('#0b0a0a'), s)
  return c
}

export function buildHead({ low }) {
  const warp = (s) => Math.PI * (0.42 * s + 0.58 * s ** 3)
  const g = shell((u, v) => sculpt(base(warp(u * 2 - 1), (v - 0.5) * Math.PI * 0.9995)), low ? 240 : 330, low ? 186 : 255, { closed: true, th: 0, single: true })
  const P = g.attributes.position, col = new Float32Array(P.count * 3), p = V(0, 0, 0)
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); skinTone(p).toArray(col, i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  // open the sockets: the lid bands from buildLids take over here
  const open = new Uint8Array(P.count)
  for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)) - EYE.x, y = P.getY(i) - EYE.y; open[i] = P.getZ(i) > 0.2 && Math.hypot(x, y) < 0.8 && rimDistance(x, y)[0] < 0.09 ? 1 : 0 }
  const ix = g.index.array, keep = []
  for (let i = 0; i < ix.length; i += 3) if (!(open[ix[i]] && open[ix[i + 1]] && open[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2])
  g.setIndex(keep); g.clearGroups()
  return g
}

// Painted features: fine patches lying on the sculpted skin; textures.js draws the eyes, brows and mouth on them.
// Patch space is (outward, up) from the feature centre, shared with the texture.
export const PATCH = { u0: -0.6, v0: -0.6, size: 1.3 }, MOUTH = { u0: -0.45, v0: -0.45, size: 0.9 }
const halfWidth = (y) => { const s = (y - CY) / (y < CY ? DOWN : UP); return WIDE * cosp(Math.sqrt(Math.max(0, 1 - s * s)), s < 0 ? JAW : 0.97) }
const surf = (x, y) => sculpt(V(x, y, faceZ(x, y)))
function patch(cx, cy, side, o, nu = 110, nv = 90) {
  const g = shell((u, v) => {
    const y = cy + o.v0 + v * o.size, x = Math.min(halfWidth(y) - 0.03, cx + o.u0 + u * o.size) * side, e = 0.004, p = surf(x, y)
    const n = surf(x + e, y).sub(surf(x - e, y)).cross(surf(x, y + e).sub(surf(x, y - e))).normalize()
    return p.addScaledVector(n, 0.006)
  }, nu, nv, { th: 0, single: true, orient: V(0, 0, 1) })
  const P = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) * side - cx - o.u0) / o.size, (P.getY(i) - cy - o.v0) / o.size)
  return g
}
export const buildLiner = (side, { low }) => patch(EYE.x, EYE.y, side, PATCH, low ? 120 : 160, low ? 110 : 148)
const planar = (g, side) => { const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) * side - EYE.x - PATCH.u0) / PATCH.size, (P.getY(i) - EYE.y - PATCH.v0) / PATCH.size); return g }

// Skin from just outside the fold, over the lid, round its edge and back down to the eyeball.
const RIM = [[-0.003, -0.003], [-0.007, -0.011], [-0.011, -0.027], [-0.014, -0.05], [-0.015, -0.1]]
export function buildLids(side) {
  const rows = [...[...Array(44)].map((_, i) => [0.14 * (1 - i / 43), 0]), ...RIM]
  const g = shell((u, v) => {
    const [d, drop] = rows[Math.round(v * (rows.length - 1))], [x, y] = rimAt(u, d), p = surf(side * (EYE.x + x), EYE.y + y)
    p.z += drop + 0.003; return p
  }, 260, rows.length - 1, { closed: true, th: 0, single: true, orient: V(0, 0, 1) })
  const P = g.attributes.position, W = 261, col = new Float32Array(P.count * 3), ink = new Float32Array(P.count * 2), p = V(0, 0, 0)
  for (let i = 0; i < P.count; i++) {
    const [d] = rows[(i / W) | 0], up = upperness((i % W) / 260), c = skinTone(p.fromBufferAttribute(P, i))
    ink[i * 2 + 1] = lidDown(Math.abs(P.getX(i)) - EYE.x, P.getY(i) - EYE.y)
    if (d < 0.012) ink[i * 2] = up * smooth(0.012, 0.0, d) // tight-lined upper edge; rubs out when the lid comes down
    if (d < 0.004) c.lerp(C(d < -0.012 ? '#3a1712' : '#85483b'), (1 - up) * smooth(0.002, -0.009, d)) // damp, flushed waterline
    c.toArray(col, i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('ink', new THREE.BufferAttribute(ink, 2))
  return g
}

// Eyeball: sits back behind the lid edge and swells forward in the middle.
const ballZ = (x, y, r) => faceZ(x, y) - 0.05 + 0.115 * (1 - r * r)
export const buildBall = (side) => planar(shell((u, v) => { const r = v * 1.1, [x, y] = rimAt(u); return V(side * (EYE.x + x * r), EYE.y + y * r, ballZ(EYE.x + x * r, EYE.y + y * r, r)) }, 160, 40, { closed: true, th: 0, single: true, orient: V(0, 0, 1) }), side)
// A lid that closes over the eyeball: laid out fully shut, revealed from the top by the material (uBlink). `down` is how far shut the eye is when the lid gets there.
export function buildShutter(side) {
  const U = OUTLINE.upper, nu = 64, nv = 28
  const g = shell((u, v) => { const a = rimAt(Math.min(0.9999, u) * U, 0.012), b = rimAt(1 - (1 - U) * Math.min(0.9999, u), 0.006), x = EYE.x + lerp(a[0], b[0], v), y = EYE.y + lerp(a[1], b[1], v), r = Math.min(1, Math.hypot(2 * u - 1, 2 * v - 1)); return V(side * x, y, ballZ(x, y, r) + 0.022) }, nu, nv, { th: 0, single: true, orient: V(0, 0, 1) })
  const P = g.attributes.position, col = new Float32Array(P.count * 3), down = new Float32Array(P.count), p = V(0, 0, 0)
  for (let i = 0; i < P.count; i++) { skinTone(p.set(P.getX(i), EYE.y + 0.44, P.getZ(i))).toArray(col, i * 3); down[i] = Math.min(0.999, lidDown(Math.abs(P.getX(i)) - EYE.x, P.getY(i) - EYE.y)) }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('down', new THREE.BufferAttribute(down, 1))
  return g
}

// Individual lashes: tapered hairs rooted along the lid edge, curling out and away. Longest towards the outer corner.
export function buildLashes(side) {
  const R = rng(side > 0 ? 7 : 8), U = OUTLINE.upper, pos = [], shut = [], idx = []
  const hair = (s, L, up, r0) => {
    const [x, y, nx, ny] = rimAt(s, up ? 0.004 : 0.008), root = surf(side * (EYE.x + x), EYE.y + y), SEG = 8
    const t = s / U, foot = up ? lidFoot(x) + 0.01 : y, start = up ? Math.max(0, lidDown(x, y)) : 1, lean = up ? 0.15 + 0.75 * t : 0.25, dx = nx * (1 - lean * 0.4) + lean * 0.8 + (R() - 0.5) * 0.22, dy = ny + (up ? 0.3 * t : 0) + (R() - 0.5) * 0.12, n = Math.hypot(dx, dy), b = pos.length / 3
    for (let i = 0; i <= SEG; i++) {
      const e = i / SEG, out = L * (up ? 0.35 * e + 0.65 * e * e : 0.5 * e + 0.4 * e * e), fwd = L * (up ? 0.85 * Math.sin(e * 1.9) : 0.55 * Math.sin(e * 2)), r = r0 * (1 - e) ** 0.7
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2, px = -dy / n, py = dx / n; pos.push(root.x + side * ((dx / n) * out + px * r * Math.cos(a)), root.y + (dy / n) * out + py * r * Math.cos(a), root.z + fwd + r * Math.sin(a) - 0.004); const n0 = pos.length - 3; shut.push(start, up ? EYE.y + foot - 0.45 * (pos[n0 + 1] - root.y) : pos[n0 + 1], pos[n0 + 2]) }
      if (i < SEG) for (let k = 0; k < 4; k++) { const a = b + i * 4 + k, c = b + i * 4 + ((k + 1) % 4); idx.push(a, c, a + 4, c, c + 4, a + 4) }
    }
  }
  for (let i = 0; i < 120; i++) { const t = (i + R() * 1.3) / 120; hair(U * (0.05 + 0.95 * t), (0.05 + 0.085 * smooth(0, 0.85, t)) * (0.65 + 0.5 * R()), true, 0.0034) }
  for (let i = 0; i < 60; i++) { const t = (i + R() * 1.4) / 60; hair(U + (1 - U) * (0.03 + 0.8 * t), (0.072 - 0.034 * t) * (0.6 + 0.6 * R()), false, 0.0021) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('shut', new THREE.Float32BufferAttribute(shut, 3)); g.setIndex(idx); g.computeVertexNormals()
  return g
}
export const buildMouth = () => patch(0, MOUTH_Y, 1, MOUTH)
// where the little clip sits on her right brow
export const clipSpot = () => { const x = -(EYE.x + 0.31), y = EYE.y + 0.605, e = 0.01, n = surf(x + e, y).sub(surf(x - e, y)).cross(surf(x, y + e).sub(surf(x, y - e))).normalize(); return { p: surf(x, y).addScaledVector(n, 0.012), n } }
// simple proxy for hair collision
export const SKULL = { c: V(0, CY, -0.01), r: V(WIDE, UP, 1.21), down: DOWN }
