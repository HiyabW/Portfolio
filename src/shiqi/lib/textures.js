// Every texture is generated at load: colour + height, with the normal map derived from the height.
import { DataUtils } from 'three'
import { OUTLINE, SCALE, rimAt, rimDistance, trace } from './eyeShape'
import { rng, noise, clamp, lerp, smooth } from './geo'

const canvas = (w, h = w) => (typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h))
// Pixels plus how to sample them; materials.js turns these into GPU textures.
const raw = (px, w, h, { srgb = false, rep = true, scale = [1, 1] } = {}) => ({ px, w, h, srgb, rep, scale })
// paint(x, y) -> { c:[r,g,b] 0..255, h: 0..1 }
function paint(n, fn, { size = 1, strength = 2, color = true } = {}) {
  const H = new Float32Array(n * n), im = color && { data: new Uint8ClampedArray(n * n * 4) }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = fn(i, j), k = j * n + i
    H[k] = r.h
    if (!color) continue
    if (r.c) { im.data[k * 4] = r.c[0]; im.data[k * 4 + 1] = r.c[1]; im.data[k * 4 + 2] = r.c[2] }
    im.data[k * 4 + 3] = 255
  }
  const jm = { data: new Uint8ClampedArray(n * n * 4) }
  const g = (i, j) => H[((j + n) % n) * n + ((i + n) % n)]
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = (g(i - 1, j) - g(i + 1, j)) * strength, dy = (g(i, j + 1) - g(i, j - 1)) * strength
    const l = Math.hypot(dx, dy, 1), k = (j * n + i) * 4
    jm.data[k] = (dx / l * 0.5 + 0.5) * 255; jm.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; jm.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; jm.data[k + 3] = 255
  }
  const s = [1 / size, 1 / size]
  return { map: color ? raw(im.data, n, n, { srgb: true, scale: s }) : null, normalMap: raw(jm.data, n, n, { scale: s }) }
}
const wrapNoise = (i, j, n, f, s = 0) => { // tileable
  const a = (i / n) * Math.PI * 2, b = (j / n) * Math.PI * 2, R = f / (Math.PI * 2)
  return noise(Math.cos(a) * R + 9 + s, Math.sin(a) * R + Math.cos(b) * R + 5, Math.sin(b) * R + s * 3.1)
}

// Tweed: nubby light yarns over a near-black ground, each yarn with its own tone.
export function tweed() {
  const n = 1024, T = 56, r = rng(11), tone = Array.from({ length: T * T }, () => r()), slub = Array.from({ length: T * 2 }, () => r())
  return paint(n, (i, j) => {
    const u = (i / n) * T, v = (j / n) * T, a = Math.floor(u), b = Math.floor(v), fu = u - a - 0.5, fv = v - b - 0.5
    const t = tone[b * T + a], warp = (a + b) % 2 === 0
    const along = warp ? fv : fu, across = warp ? fu : fv
    const body = Math.sqrt(Math.max(0, 1 - (across / 0.5) ** 2)) * (1 - 0.55 * (along / 0.5) ** 2)
    const fibre = noise(i * 0.55, j * 0.55, warp ? 3 : 8) * 0.13 + noise((warp ? i : j) * 0.9, (warp ? j : i) * 0.14, 5) * 0.12
    let l = warp ? lerp(112, 192, t) * (0.9 + 0.2 * slub[a]) : lerp(32, 80, t) * (0.85 + 0.3 * slub[T + b])
    l *= 0.5 + 0.55 * body + fibre
    const w = (t * 7.3) % 1
    return { c: [l * (1 + 0.025 * w), l, l * (0.965 + 0.03 * w)], h: body * (warp ? 1 : 0.7) + fibre * 0.7 }
  }, { size: 1.25, strength: 2.1 })
}
// fine shirting: thin plain weave, colour almost flat
export function poplin(rgb, size = 0.5, str = 0.7) {
  const n = 512, T = 64
  return paint(n, (i, j) => {
    const u = (i / n) * T, v = (j / n) * T, w = (Math.floor(u) + Math.floor(v)) % 2, a = Math.sin(Math.PI * (u % 1)), b = Math.sin(Math.PI * (v % 1))
    const h = w ? a * (0.6 + 0.4 * b) : b * (0.6 + 0.4 * a)
    const k = 0.93 + 0.09 * h + wrapNoise(i, j, n, 30) * 0.02
    return { c: rgb.map((q) => Math.min(255, q * k)), h }
  }, { size, strength: str })
}
export function suiting() {
  const n = 512
  return paint(n, (i, j) => {
    const t = ((i + j) / 8) % 1, h = Math.sin(Math.PI * t), k = 20 + 11 * h + noise(i * 0.8, j * 0.8) * 3
    return { c: [k, k, k * 1.08], h }
  }, { size: 0.5, strength: 0.9 })
}
// leather: cellular pebble grain plus stretched creases
export function leather() {
  const n = 1024, G = 76, r = rng(5), px = [], py = []
  for (let k = 0; k < G * G; k++) { px.push(r()); py.push(r()) }
  return paint(n, (i, j) => {
    const u = (i / n) * G, v = (j / n) * G, a = Math.floor(u), b = Math.floor(v)
    let d1 = 9, d2 = 9
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
      const k = ((b + y + G) % G) * G + ((a + x + G) % G), d = Math.hypot(a + x + px[k] - u, b + y + py[k] - v)
      if (d < d1) { d2 = d1; d1 = d } else if (d < d2) d2 = d
    }
    const cell = smooth(0, 0.28, d2 - d1)
    return { h: cell * 0.8 + wrapNoise(i, j, n, 50) * 0.25 }
  }, { size: 1.5, strength: 0.75, color: false })
}
export function fineNoise(f = 200, strength = 0.5, size = 1) {
  const n = 512
  return paint(n, (i, j) => ({ h: wrapNoise(i, j, n, f) * 0.6 + wrapNoise(i, j, n, f * 0.4, 4) * 0.4 }), { size, strength, color: false })
}
// ribbed knit, ribs run along v
export function knit(rgbA, rgbB) {
  const n = 512, R = 10
  return paint(n, (i, j) => {
    const u = ((i / n) * R) % 1, rib = Math.sin(Math.PI * u), st = Math.abs((((j / n) * 48 + Math.abs(u - 0.5) * 1.6) % 1) - 0.5) * 2
    const k = rib ** 0.8, f = noise(i * 0.5, j * 0.5) * 0.06
    return { c: rgbA.map((a, q) => lerp(rgbB[q], a, clamp(k * 0.85 + st * 0.15 + f))), h: k + st * 0.12 }
  }, { size: 0.62, strength: 3.2 })
}

const draw = (w, h, fn, o = {}) => { const x = canvas(w, h).getContext('2d', { willReadFrequently: true }); fn(x, w, h); return raw(x.getImageData(0, 0, w, h).data, w, h, { srgb: true, rep: false, ...o }) }

// Regimental tie: yellow silk, grey-blue bars edged in black. u across, v along (unit UVs).
export function tieStripe(aspect = 6.2, angle = -0.66, period = 0.44) {
  const n = 512
  return draw(n, Math.round(n * aspect), (x, w, h) => {
    x.fillStyle = '#f4c81c'; x.fillRect(0, 0, w, h)
    x.save(); x.translate(w / 2, h / 2); x.rotate(angle)
    const P = period * w * 1.35, L = h * 1.5
    for (let y = -L; y < L; y += P) {
      x.fillStyle = '#26262a'; x.fillRect(-L, y, 2 * L, P * 0.36)
      x.fillStyle = '#8c97ad'; x.fillRect(-L, y + P * 0.05, 2 * L, P * 0.26)
    }
    x.restore()
    x.globalAlpha = 0.07 // silk twill
    for (let k = -h; k < w + h; k += 5) { x.strokeStyle = k % 2 ? '#fff' : '#000'; x.lineWidth = 2; x.beginPath(); x.moveTo(k, 0); x.lineTo(k + h, h); x.stroke() }
  })
}
export function cuffStripe() {
  return draw(16, 256, (x, w, h) => {
    x.fillStyle = '#1d4c93'; x.fillRect(0, 0, w, h)
    x.fillStyle = '#173f80'; for (let y = 0; y < h; y += 4) x.fillRect(0, y, w, 1)
    x.fillStyle = '#b9d2f2';[0.2, 0.47, 0.74].forEach((t) => x.fillRect(0, h * t, w, h * 0.055))
  })
}
export function tagCard() {
  return draw(512, 700, (x, w, h) => { x.fillStyle = '#a3a6a8'; x.fillRect(0, 0, w, h); x.globalAlpha = 0.06; for (let i = 0; i < 4000; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect(Math.random() * w, Math.random() * h, 3, 3) } x.globalAlpha = 1 })
}
// Eye insert: white with a soft lid shadow, and a near-black iris warmed with brown at its lower edge.
// Painted eye, drawn in face units: +x outward, +y up, origin at the eye centre (see PATCH in face.js).
// Tapered brush stroke through [x, y, width] points.
function brush(x, pts, fill) {
  const at = (t) => {
    const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i, P = (j) => pts[Math.max(0, Math.min(pts.length - 1, j))]
    return [0, 1, 2].map((c) => { const [a, b, d, e] = [P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c]]; return 0.5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k ** 3) })
  }
  const L = [], R = [], N = 80
  for (let i = 0; i <= N; i++) {
    const [px, py, w] = at(i / N), a = at(Math.max(0, i / N - 0.005)), b = at(Math.min(1, i / N + 0.005)), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, h = Math.max(0, w) / 2
    L.push([px - (dy / n) * h, py + (dx / n) * h]); R.unshift([px + (dy / n) * h, py - (dx / n) * h])
  }
  x.fillStyle = fill; x.beginPath(); [...L, ...R].forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.closePath(); x.fill()
}
// Make-up and brow, laid over the lids in patch space (eyeShape.js) and cut away over the open eye.
export function liner(low) {
  const n = low ? 1024 : 2048
  return draw(n, n, (x, w) => {
    const S = w / 1.3
    x.setTransform(S * SCALE[0], 0, 0, -S * SCALE[1], 0.6 * S, 0.7 * S); x.lineJoin = 'round'
    // pigment: dense at the lash line, feathering at its edge
    for (const [dw, a] of [[0.05, 0.1], [0.032, 0.16], [0.018, 0.3], [0.008, 0.5], [0, 1]]) {
      const ink = `rgba(13,7,5,${a})`, B = (pts) => brush(x, pts.map(([px, py, pw]) => [px, py, pw && pw + dw]), ink)
      // upper line into an upturned wing, then down the outer side and away under the eye
      // upper line hugging the lid edge into an upturned wing, then down the outer side and away under the eye
      const U = OUTLINE.upper, on = (t, pw) => { const [px, py] = rimAt(t, (pw / 2) * SCALE[0] - 0.008); return [px / SCALE[0], py / SCALE[1], pw] }
      B([on(0.004, 0), ...[0.12, 0.25, 0.38, 0.5, 0.62, 0.74, 0.86, 0.96].map((t) => on(t * U, 0.016 + 0.082 * t ** 1.2)), [0.445, 0.282, 0.062], [0.488, 0.33, 0.03], [0.512, 0.394, 0]])
      B([on(U * 0.94, 0.08), ...[0.04, 0.12, 0.2, 0.3, 0.4, 0.5].map((t) => on(U + (1 - U) * t, 0.056 - 0.08 * t)), on(U + (1 - U) * 0.66, 0)])
      B([[0.36, -0.13, 0.03], [0.4, -0.15, 0.018], [0.432, -0.18, 0]]); B([[0.32, -0.23, 0.03], [0.365, -0.262, 0.018], [0.398, -0.3, 0]])
      // brow: a straight, determined slant, fine by the nose and heavy at the tail
      if (!dw) brush(x, [[-0.42, 0.408, 0], [-0.31, 0.442, 0.034], [-0.1, 0.5, 0.05], [0.1, 0.552, 0.056], [0.24, 0.588, 0.052], [0.33, 0.61, 0.035], [0.39, 0.624, 0]], '#1a0d08')
    }
    for (const [lw, a] of [[0.05, 0.07], [0.03, 0.1], [0.014, 0.16]]) { trace(x); x.strokeStyle = `rgba(30,12,8,${a})`; x.lineWidth = lw; x.stroke() }
    x.globalCompositeOperation = 'destination-out'; trace(x); x.fill()
  })
}
// Iris, centred and unlit: a deep pupil, hundreds of wandering fibres, a dark outer ring.
const iris = () => draw(1024, 1024, (x, w) => {
  const r = rng(11), C = w / 2
  const g = x.createRadialGradient(C, C, 0, C, C, C); g.addColorStop(0, '#050202'); g.addColorStop(0.4, '#0a0403'); g.addColorStop(0.58, '#4a1d10'); g.addColorStop(0.8, '#35140b'); g.addColorStop(1, '#070302')
  x.fillStyle = g; x.fillRect(0, 0, w, w); x.lineCap = 'round'
  const tones = ['120,48,24', '150,66,32', '176,88,44', '92,34,20', '205,122,70']
  for (let k = 0; k < 4200; k++) {
    const a = r() * 6.283, from = 0.4 + 0.16 * r() ** 2 + 0.03 * Math.sin(a * 17), to = from + 0.1 + 0.42 * r(), bend = (r() - 0.5) * 0.07, late = r() < 0.25
    const s = late ? 0.6 + 0.15 * r() : from, e = Math.min(0.95, late ? s + 0.05 + 0.15 * r() : to)
    x.strokeStyle = `rgba(${tones[Math.floor(r() * tones.length)]},${0.08 + 0.42 * r() ** 3})`; x.lineWidth = 0.6 + 2.6 * r() ** 3
    x.beginPath()
    for (let i = 0; i <= 8; i++) { const t = i / 8, R = (s + (e - s) * t) * C, b = a + bend * t * t + 0.004 * Math.sin(t * 7 + k); x.lineTo(C + Math.cos(b) * R, C + Math.sin(b) * R) }
    x.stroke()
  }
  for (let k = 0; k < 90; k++) { const a = r() * 6.283, R = (0.56 + 0.3 * r()) * C; x.save(); x.translate(C + Math.cos(a) * R, C + Math.sin(a) * R); x.rotate(a); x.fillStyle = `rgba(8,3,2,${0.25 + 0.4 * r()})`; x.beginPath(); x.ellipse(0, 0, 12 + 26 * r(), 3 + 6 * r(), 0, 0, 7); x.fill(); x.restore() }
})
// White of the eye: warm bone, faint veins creeping in from both corners.
const sclera = () => draw(1024, 1024, (x, w) => {
  const r = rng(5), S = w / 1.3; x.fillStyle = '#e6e0d6'; x.fillRect(0, 0, w, w); x.lineCap = 'round'
  for (let k = 0; k < 46; k++) {
    const inner = r() < 0.5; let px = 0.6 * S + (inner ? -0.37 : 0.35) * S, py = 0.7 * S + (inner ? 0.1 : -0.1) * S + (r() - 0.5) * 0.42 * S, a = (inner ? 0 : Math.PI) + (r() - 0.5) * 0.9
    const n = 14 + r() * 22
    for (let i = 0; i < n; i++) { const qx = px + Math.cos(a) * 5, qy = py + Math.sin(a) * 5; x.strokeStyle = `rgba(165,70,58,${0.2 * (1 - i / n)})`; x.lineWidth = 1.6 * (1 - i / n) + 0.5; x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); px = qx; py = qy; a += (r() - 0.5) * 0.7 }
  }
})
// signed distance to the lid edge across the patch, for contact shadows and the tear line
function rimField(n = 160) {
  const d = new Uint16Array(n * n)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = DataUtils.toHalfFloat(rimDistance(((i + 0.5) / n) * 1.3 - 0.6, ((j + 0.5) / n) * 1.3 - 0.6)[0])
  return { px: d, w: n, h: n, half: true }
}
export const eye = () => ({ sclera: sclera(), iris: iris(), rim: rimField() })
// matcha over milk, swirling where they meet. u runs round the cup.
function matcha() {
  return draw(512, 256, (x, w, h) => {
    const im = x.createImageData(w, h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const a = (i / w) * Math.PI * 2, v = 1 - j / h, n = noise(Math.cos(a) * 1.6 + 4, v * 5, Math.sin(a) * 1.6) * 0.16 + noise(Math.cos(a) * 4, v * 12, Math.sin(a) * 4) * 0.06, k = smooth(0.16, 0.5, v + n)
      for (let c = 0; c < 3; c++) im.data[(j * w + i) * 4 + c] = lerp([236, 236, 205][c], [72, 116, 22][c], k)
      im.data[(j * w + i) * 4 + 3] = 255
    }
    x.putImageData(im, 0, 0)
  })
}
function wood() {
  const n = 512
  return paint(n, (i, j) => { const g = noise(i * 0.06, j * 0.006, 2) * 0.5 + noise(i * 0.35, j * 0.012, 5) * 0.35 + noise(i * 1.1, j * 0.04, 9) * 0.2, k = 0.5 + 0.5 * g; return { c: [lerp(150, 205, k), lerp(98, 148, k), lerp(56, 92, k)], h: k * 0.4 } }, { size: 1, strength: 0.6 })
}

// Everything materials.js needs, keyed by name.
export const buildTextures = ({ low }) => ({
  grain: leather(), pores: fineNoise(150, 0.55, 0.8), micro: fineNoise(240, 0.5, 0.5), tweed: tweed(), shirt: poplin([142, 173, 214]), suit: suiting(),
  sock: knit([92, 180, 184], [44, 118, 128]), silk: poplin([255, 255, 255], 0.25, 0.5), tie: tieStripe(), tieKnot: tieStripe(1.1, 0.62, 0.62), cuff: cuffStripe(), tag: tagCard(), eye: eye(), liner: liner(low), matcha: matcha(), wood: wood(),
})
