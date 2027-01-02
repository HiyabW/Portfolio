// Kinky high ponytail: every strand is its own fibre. Three families share one draw call:
//   slick    - hair brushed up from the hairline to the tie
//   coils    - ringlets: bundles of strands wound into corkscrews, over the bangs and the ponytail
//   frizz    - fine single hairs that break up the silhouette
// Pure maths: runs in a worker (see build/).
import * as THREE from 'three'
import { V, rng, lerp, clamp, smooth, gauss, noise, shell } from '../lib/geo'
import { hairline, occiput, overhang, tuck, under, SKULL } from '../lib/face'
import { BOX } from './hairBox'

// The tie lies flat on the scalp at the back of the crown, and the ponytail opens straight out of it.
const TIE = V(0, 11.64, -0.88), LEAN = 0.62, PUFF = { c: V(0, 12.62, -1.02), r: V(1.32, 0.78, 0.9) }
// around the tie: angle a (0 = front), radius r, height h off the scalp
const tie = (a, r, h) => V(TIE.x + Math.sin(a) * r, TIE.y + Math.sin(LEAN) * Math.cos(a) * r + Math.cos(LEAN) * h, TIE.z + Math.cos(LEAN) * Math.cos(a) * r - Math.sin(LEAN) * h)
// the skull is two half ellipsoids: tall above the cheeks, short below
const tall = (y) => (y < SKULL.c.y ? SKULL.down : SKULL.r.y)
// keep a point outside the back of the head
function clearHead(p, h) {
  const x = p.x / (SKULL.r.x + h), y = (p.y - SKULL.c.y) / (tall(p.y) + h), z = (p.z - SKULL.c.z) / (SKULL.r.z + (p.z < 0 ? 0.36 : 0) + h), l = Math.hypot(x, y, z)
  if (l < 1) { p.x /= l; p.y = SKULL.c.y + (p.y - SKULL.c.y) / l; p.z = SKULL.c.z + (p.z - SKULL.c.z) / l }
}
// point on the head at angle phi from the front (positive = her left) and height y, lifted h off the scalp
function scalp(phi, y, h = 0) {
  const k = clamp((y - SKULL.c.y) / tall(y), -0.999, 0.999), w = Math.sqrt(1 - k * k)
  const n = V((Math.sin(phi) * w) / SKULL.r.x, k / tall(y), (Math.cos(phi) * w) / SKULL.r.z).normalize()
  return V(SKULL.c.x + Math.sin(phi) * w * SKULL.r.x, y, SKULL.c.z + Math.cos(phi) * w * SKULL.r.z * (Math.cos(phi) > 0 ? overhang(y) : 1)).addScaledVector(n, h)
}

// q.low thins the strands and widens the rest to keep the same coverage. Every random draw still happens, so each lock
// lands in the same place at any quality.
export function buildHair({ low }) {
  const KEEP = low ? 0.55 : 0.86, TURN = low ? 12 : 20, WID = KEEP ** -0.75, drop = (i) => (i * 0.618034) % 1 > KEEP
  const R = rng(20), strands = [], pick = (a, b) => lerp(a, b, R())
  // move: how freely the strand swings, [at the root, at the tip, which rhythm 0..1]
  const FIXED = [0, 0, 0.4], add = (pts, w, rnd, lo, hi, move = FIXED) => strands.push({ pts, w: w * WID * pick(0.75, 1.25), rnd, lo, hi, move })

  // A ringlet: `count` hairs bundled into one soft rope, and the rope wound round a centre line like a corkscrew.
  // o: rad coil radius, pitch length per turn, rope thickness of the bundle, from = where along the line it starts to wind,
  // lo/hi = depth shading root to tip
  function ringlet(line, o, count) {
    const K = line.length - 1, L = [0]; for (let i = 1; i <= K; i++) L[i] = L[i - 1] + line[i].distanceTo(line[i - 1])
    const total = L[K], hand = R() > 0.5 ? 1 : -1, ph = R() * 6.283, tone = R(), seed = R() * 50
    const t0 = line[1].clone().sub(line[0]).normalize(), t1 = line[K].clone().sub(line[K - 1]).normalize(), ref = t0.clone().cross(t1)
    if (ref.length() < 0.15) ref.set(t0.y, -t0.x, 0.3)
    ref.normalize()
    const T = line.map((_, i) => line[Math.min(K, i + 1)].clone().sub(line[Math.max(0, i - 1)]).normalize())
    const at = (d) => { let i = 1; while (i < K && L[i] < d) i++; const t = clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1)); return [line[i - 1].clone().lerp(line[i], t), T[i - 1].clone().lerp(T[i], t).normalize()] }
    for (let s = 0; s < count; s++) {
      const stray = R() < 0.1, sp = Math.sqrt(R()) * (stray ? 1.9 : 1), sa = R() * 6.283, end = total * (stray ? pick(0.6, 0.95) : 1 - 0.1 * R() * R()), n = Math.round(clamp((end / o.pitch) * TURN, 12, 110)), pts = [], sn = R() * 30
      if (drop(s)) { R(); R(); continue }
      for (let i = 0; i <= n; i++) {
        const t = i / n, d = t * end, [c, tan] = at(d), e = d / total
        const a = ref.clone().cross(tan).normalize(), b = tan.clone().cross(a)
        // the coil loosens and tightens along its length, and closes into a hook at the tip
        const r = o.rad * smooth(0, o.from, e) * (1 - 0.3 * smooth(0.85, 1, e)) * (0.88 + 0.3 * noise(e * 4, seed)), th = ph + hand * (d / o.pitch) * 6.283 + 0.7 * noise(e * 3, seed + 9)
        const ct = Math.cos(th), st = Math.sin(th), rope = o.rope * sp * (1 - 0.45 * smooth(0.6, 1, e)) * (1 + 0.6 * smooth(0.3, 0, e)), q = sa + e * 3
        const out = r + rope * Math.cos(q), along = rope * 1.15 * Math.sin(q), fz = (stray ? 0.03 : 0.007) * e
        pts.push(c.addScaledVector(a, ct * out + fz * noise(e * 11, sn)).addScaledVector(b, st * out + fz * noise(e * 11, sn + 7)).addScaledVector(tan, along))
      }
      add(pts, 0.0076, R() * 0.45 + tone * 0.55, o.lo, o.hi, o.move)
    }
  }

  // ---- brushed up to the tie ----
  for (let i = 0; i < 5200; i++) {
    const phi = pick(-Math.PI, Math.PI), a = Math.abs(phi), y0 = hairline(a) + (R() < 0.45 ? 0.1 * R() : R() * (11.75 - hairline(a))) - 0.02 + smooth(1.9, 2.4, a) * (0.07 * noise(phi * 7, 3) + 0.16 * R() ** 2 - 0.14)
    if (a < 0.95 && y0 < 11.5) continue // under the bangs
    const a1 = phi * lerp(1, 0.82, R()), h = pick(0.012, 0.075), w = pick(2, 5), sd = R() * 40, pts = [], n = low ? 12 : 22, root = scalp(phi, y0, 0.005)
    const goal = tie(a1, 0.3, 0.02 + 0.1 * R())
    if (drop(i)) { R(); R(); continue }
    for (let k = 0; k <= n; k++) {
      const t = k / n, c = root.clone().lerp(goal, t)
      // keep to the scalp on the way up
      const q = V((c.x - SKULL.c.x) / (SKULL.r.x + h), (c.y - SKULL.c.y) / (tall(c.y) + h), (c.z - SKULL.c.z) / (SKULL.r.z + h)), l = q.length()
      if (l < 1) { const u = lerp(1, 1 / l, smooth(0, 0.04, t)); c.set(SKULL.c.x + (c.x - SKULL.c.x) * u, SKULL.c.y + (c.y - SKULL.c.y) * u, SKULL.c.z + (c.z - SKULL.c.z) * u) }
      const e = 0.045 * smooth(0, 0.3, t) * smooth(1, 0.7, t)
      c.x += e * noise(t * w * 2, sd); c.y += e * noise(t * w * 2, sd + 5); c.z += e * noise(t * w * 2, sd + 11)
      c.z *= c.z > 0 ? overhang(c.y) : under(c.y); pts.push(tuck(occiput(c)))
    }
    add(pts, 0.0062, R(), 0.35, 0.7)
  }

  // the same hair past the tie, flaring into the ponytail
  for (let i = 0; i < 1500; i++) {
    const a = R() * 6.283, flare = pick(0.45, 1), top = pick(0.55, 0.95), sd = R() * 40, pts = []
    for (let k = 0; k <= 20; k++) {
      const t = k / 20, r = lerp(0.3, 0.45 + flare * 0.45, t ** 1.4), e = 0.07 * t
      pts.push(tie(a, r + e * noise(t * 9, sd), lerp(0, top, t) + e * noise(t * 9, sd + 9)))
    }
    add(pts, 0.0062, R(), 0.35, 0.6, [0, 0.3, 0.4])
  }

  // ---- bangs: a deep curly fringe, longer ringlets at the temples ----
  const tips = []
  const bang = (phi0, y0, phi1, y1, out, puff, rad, pitch, count, free) => {
    const move = [0, free, R()]
    const a = scalp(phi0, y0, 0.01), d = scalp(phi1, Math.max(y1, 9.2), out), b = a.clone().lerp(d, 0.3), n = scalp(phi0, y0, 1).sub(scalp(phi0, y0, 0)), line = []
    b.addScaledVector(n, puff); const c = scalp(phi1, lerp(y0, y1, 0.45), out + puff * 0.55)
    for (let i = 0; i <= 24; i++) { const t = i / 24, m = 1 - t; line.push(a.clone().multiplyScalar(m ** 3).addScaledVector(b, 3 * m * m * t).addScaledVector(c, 3 * m * t * t).addScaledVector(d, t ** 3)) }
    line.forEach((p) => { if (Math.abs(p.x) > 1) p.z = Math.max(p.z, 0.76 * smooth(10.95, 10.6, p.y)) }) // pass in front of the ear cups
    ringlet(line, { rad, pitch, rope: rad * pick(0.44, 0.54), from: 0.18, lo: 0.1, hi: clamp(0.45 + out * 1.6), move }, count); tips.push({ line, move })
  }
  for (let i = 0; i < 96; i++) {
    const u = ((i + R()) / 96) * 2 - 1, phi = u * 1.1, a = Math.abs(phi), layer = ((i * 7) % 19) / 18
    // the lowest layer reaches the brows, lower between the eyes and out at the sides; the ones above stack up over it
    const low = lerp(lerp(10.4, 10.66, smooth(0.06, 0.34, a)), 10.3, smooth(0.9, 1.1, a)), clip = gauss(phi * 1.07 + 0.93, 0.15), y1 = Math.max(lerp(low, 11.05, layer ** 1.5) + pick(-0.06, 0.1), lerp(0, 10.98, smooth(0.3, 0.6, clip))) // parted over the yellow clip
    bang(phi * pick(0.66, 0.92), lerp(11.45, 11.88, layer) - 0.25 * a * R(), phi * pick(1, 1.14) + pick(-0.09, 0.09), y1, 0.13 + 0.32 * layer + 0.1 * R(), pick(0.2, 0.42) + 0.16 * layer, pick(0.1, 0.14), pick(0.3, 0.4), 36, 0.5)
  }
  for (let i = 0; i < 12; i++) {
    const k = i % 2 ? 1 : -1, l = (i >> 1) / 5
    bang(k * pick(0.95, 1.15), pick(11, 11.45), k * pick(1.24, 1.4), lerp(9.3, 10.4, l) + pick(-0.1, 0.1), pick(0.22, 0.44), pick(0.2, 0.42), pick(0.1, 0.135), pick(0.31, 0.4), 38, 0.8)
  }

  // ---- the ponytail: coils bursting from a dense core, arching over and dropping at the sides ----
  // locks gather into lobes: each shares a direction, a length and a droop with its neighbours
  const G = Math.PI * (3 - Math.sqrt(5)), LOBES = 54, PER = 6
  for (let i = 0; i < LOBES * PER; i++) {
    const j = Math.floor(i / PER), uy = 1 - (2 * (j + 0.5)) / LOBES, c = Math.sqrt(1 - uy * uy), th = j * G, sh = (k) => 0.5 + 0.5 * Math.sin(j * 12.9898 * k + k)
    const lobe = V(Math.cos(th) * c, uy, Math.sin(th) * c), u = lobe.clone().add(V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.46)).normalize()
    if (u.y < -0.9) continue // leave the tie clear
    const front = smooth(0.3, -0.25, u.y) * smooth(0.1, 0.6, u.z) // short over the headband
    const side = smooth(0.25, 0.9, Math.abs(u.x)) * smooth(0.75, 0.1, Math.abs(u.y)), back = smooth(0.2, 0.9, -u.z)
    const p = V(PUFF.c.x + u.x * PUFF.r.x, PUFF.c.y + u.y * PUFF.r.y, PUFF.c.z + u.z * PUFF.r.z), dir = u.clone(); dir.y += 0.25 + 0.3 * front; dir.z += 0.3 * front; dir.normalize()
    p.addScaledVector(u, -0.25 * R())
    const move = [0.3, 1, clamp(sh(4) * 0.8 + 0.2 * R())] // a lobe swings together
    dir.lerp(V(lobe.x, lobe.y + 0.25, lobe.z), 0.45).normalize() // lean in towards the lobe
    const len = (0.86 + 0.5 * sh(1) + 0.22 * R()) * (1 + 0.55 * side + 0.7 * back) * (1 - 0.5 * front) * (1 - 0.3 * smooth(0.45, 0.9, u.y)), g = lerp(0.046, 0.065, sh(2)) * (1 + 0.9 * side + 0.6 * back), line = [p.clone()], ds = len / 22
    for (let k = 0; k < 22; k++) {
      dir.y -= g * (0.4 + k / 11); dir.x += 0.05 * noise(k * 0.3, i); dir.z += 0.05 * noise(k * 0.3, i + 40); dir.normalize(); p.addScaledVector(dir, ds)
      if (p.y < 12.5 && Math.abs(p.x) < 1.95) p.x += Math.sign(p.x || 1) * 0.03 // fall outside the headphones
      if (p.z > -0.55 && Math.abs(p.x) < 1.6) p.y = Math.max(p.y, 11.04 + 1.5 * Math.sqrt(1 - (p.x / 1.68) ** 2)) // rest on top of the headband
      if (p.z < -0.45 || p.y > 11.4) clearHead(p, 0.16) // drape over the head, never into it
      line.push(p.clone())
    }
    ringlet(line, { rad: pick(0.1, 0.15), pitch: pick(0.3, 0.42), rope: pick(0.052, 0.074), from: 0.12, lo: 0.06, hi: 0.72 + 0.28 * sh(3), move }, 35); tips.push({ line, move })
  }

  // ---- frizz halo ----
  for (let i = 0; i < 2400; i++) {
    const { line: L, move: mv } = tips[Math.floor(R() * tips.length)], k = Math.floor(pick(6, L.length - 2)), p = L[k].clone()
    if (p.z > -0.6 && (p.y > 11.9 ? p.y < 12.75 : p.y < 10.95)) continue // keep loose hairs off the headband, brows and ear cups
    if (Math.abs(p.x) > 0.8 && Math.abs(p.z + 0.12) < 0.45) continue
    const d = L[k + 1].clone().sub(L[k]).normalize().add(V(R() - 0.5, R() - 0.3, R() - 0.5).multiplyScalar(2.2)).normalize()
    const len = pick(0.12, 0.42), rad = pick(0.012, 0.04), pitch = pick(0.07, 0.16), n = Math.round(clamp((len / pitch) * (low ? 7 : 9), 8, 36)), a = V(R() - 0.5, R() - 0.5, R() - 0.5).cross(d).normalize(), b = d.clone().cross(a), ph = R() * 6.283, pts = []
    for (let j = 0; j <= n; j++) { const t = j / n, th = ph + (t * len / pitch) * 6.283, r = rad * smooth(0, 0.3, t); d.y -= 0.01; pts.push(p.clone().addScaledVector(d, t * len).addScaledVector(a, Math.cos(th) * r).addScaledVector(b, Math.sin(th) * r)) }
    const m = lerp(mv[0], mv[1], (k / (L.length - 1)) ** 1.4); add(pts, 0.0036, R(), 0.5, 0.95, [m, m * 1.15, mv[2]])
  }

  // shuffled, so any prefix of the index buffer is an even thinning of the whole head
  for (let i = strands.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [strands[i], strands[j]] = [strands[j], strands[i]] }
  let S = 0, Q = 0; for (const s of strands) { S += s.pts.length; Q += s.pts.length - 1 }
  // 16 bytes a vertex: position + signed half width, tangent, and [freedom, rhythm, depth, tone]
  const pos = new Int16Array(S * 8), tan = new Int8Array(S * 8), mov = new Uint8Array(S * 8), idx = new Uint32Array(Q * 6), lite = [], t = V(0, 0, 0)
  let v = 0, q = 0, shadow = 0
  strands.forEach((s, si) => {
    const n = s.pts.length - 1
    for (let i = 0; i <= n; i++) {
      const p = s.pts[i], e = i / n; t.copy(s.pts[Math.min(n, i + 1)]).sub(s.pts[Math.max(0, i - 1)]).normalize()
      const w = s.w * (0.4 + 0.6 * smooth(0, 0.1, e)) * (1 - 0.8 * smooth(0.7, 1, e)), occ = lerp(s.lo, s.hi, e ** 0.8)
      for (const side of [-1, 1]) {
        pos[v * 4] = ((p.x - BOX.c[0]) / BOX.r) * 32767; pos[v * 4 + 1] = ((p.y - BOX.c[1]) / BOX.r) * 32767; pos[v * 4 + 2] = ((p.z - BOX.c[2]) / BOX.r) * 32767; pos[v * 4 + 3] = (side * w * 32767) / BOX.w
        tan[v * 4] = t.x * 127; tan[v * 4 + 1] = t.y * 127; tan[v * 4 + 2] = t.z * 127; mov[v * 4 + 2] = clamp(occ) * 255; mov[v * 4 + 3] = s.rnd * 255
        mov[v * 4] = clamp(lerp(s.move[0], s.move[1], e ** 1.4)) * 255; mov[v * 4 + 1] = lerp(0.4, s.move[2], smooth(0, 0.5, e)) * 255; v++
      }
      if (i < n) { const a = v - 2; idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], q); q += 6 }
    }
    // lighter copy for shadows and for while she moves: fewer strands, every other point
    if (si < strands.length * 0.45) for (let i = 0, a = v - 2 * (n + 1); i < n; i += 2) { const b = a + 2 * i, c = a + 2 * Math.min(n, i + 2); lite.push(b, b + 1, c, b + 1, c + 1, c) }
    if (si < strands.length / 3) shadow = lite.length
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('aPos', new THREE.BufferAttribute(pos, 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(tan, 4, true))
  g.setAttribute('aMove', new THREE.BufferAttribute(mov, 4, true))
  g.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: q + lite.length }, (_, i) => (i < q ? idx[i] : lite[i - q])), 1))
  g.boundingSphere = new THREE.Sphere(V(...BOX.c), BOX.r)
  g.userData = { full: [0, q], shadow: [q, shadow], live: [q, lite.length] }
  return g
}

// What the strands hide: the dark mass inside the ponytail, its stem, and a ruched satin band at the root.
export function buildHairCore() {
  const ang = (u) => u * Math.PI * 2
  return {
    core: shell((u, v) => { const a = ang(u), b = (v - 0.5) * Math.PI * 0.999, c = Math.cos(b), k = 0.98 + 0.1 * noise(Math.cos(a) * 3, Math.sin(b) * 3, Math.sin(a) * 3); return V(PUFF.c.x + Math.cos(a) * c * PUFF.r.x * k, PUFF.c.y + Math.sin(b) * PUFF.r.y * k, PUFF.c.z + Math.sin(a) * c * PUFF.r.z * k) }, 64, 40, { closed: true, th: 0, single: true }),
    stem: shell((u, v) => tie(ang(u), 0.27 + 0.16 * smooth(0.45, 1, v), -0.25 + v * 1.1), 40, 16, { closed: true, th: 0, single: true }),
    band: shell((u, v) => { const a = ang(u), b = ang(v), r = 0.105 + 0.02 * Math.sin(a * 21 + Math.sin(b) * 1.5) + 0.012 * noise(a * 6, b * 1.5); return tie(a, 0.33 + r * Math.cos(b), 0.05 + r * Math.sin(b)) }, 220, 28, { closed: true, th: 0, single: true }),
  }
}

