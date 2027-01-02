/* eslint-disable no-loop-func, no-mixed-operators */
// The opening of the eye, shared by the sculpt (lids, lashes) and the paint (liner, eyeball shading).
// Everything here is in patch units: +x outward, +y up, origin at the eye centre, 1 unit = 100px of the reference.
import { smooth, gauss } from './geo'

export const SCALE = [1, 1]
const START = [-0.375, -0.2]
// Traced from the reference doll: near-straight outer side, peak set outward, long slope to a low rounded inner corner.
// The upper lid rests a little lower than the reference, just over the top of the iris, for a relaxed look.
const CURVES = [
  [-0.34, 0.015, -0.17, 0.25, 0.07, 0.25], [0.19, 0.25, 0.285, 0.228, 0.34, 0.195],
  [0.378, 0.06, 0.35, -0.24, 0.2, -0.345], [0.08, -0.42, -0.09, -0.42, -0.2, -0.38], [-0.31, -0.335, -0.375, -0.29, -0.375, -0.2],
]
export const trace = (x) => { x.beginPath(); x.moveTo(...START); CURVES.forEach((c) => x.bezierCurveTo(...c)); x.closePath() }

const N = 200
// even samples round the opening, corners eased a hair so the lids can roll over them
export const OUTLINE = (() => {
  const raw = [], mark = []
  let [px, py] = START
  CURVES.forEach(([ax, ay, bx, by, cx, cy], k) => {
    for (let i = 0; i < 80; i++) { const t = i / 80, m = 1 - t; raw.push([0, 1].map((d) => SCALE[d] * (m ** 3 * [px, py][d] + 3 * m * m * t * [ax, ay][d] + 3 * m * t * t * [bx, by][d] + t ** 3 * [cx, cy][d]))) }
    px = cx; py = cy; mark[k] = raw.length
  })
  const L = [0]; raw.forEach((p, i) => { const q = raw[(i + 1) % raw.length]; L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1])) })
  const total = L.at(-1), upper = L[mark[1]] / total
  let pts = [], j = 0
  for (let i = 0; i < N; i++) { const s = (i / N) * total; while (L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j]), a = raw[j], b = raw[(j + 1) % raw.length]; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) }
  const ease = (A, k) => { for (; k--;) A = A.map((p, i) => { const a = A[(i + N - 1) % N], b = A[(i + 1) % N]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4] }); return A }
  pts = ease(pts, 3)
  const nor = ease(pts.map((_, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N]; return [a[1] - b[1], b[0] - a[0]] }), 4).map(([x, y]) => { const l = Math.hypot(x, y); return [x / l, y / l] })
  return { pts, nor, upper, total }
})()
// point on the opening at s (0..1, from the inner corner over the top), moved d outward
export function rimAt(s, d = 0) {
  const q = (((s % 1) + 1) % 1) * N, i = Math.floor(q) % N, j = (i + 1) % N, t = q - Math.floor(q), { pts, nor } = OUTLINE, m = (A, c) => A[i][c] + (A[j][c] - A[i][c]) * t
  return [m(pts, 0) + m(nor, 0) * d, m(pts, 1) + m(nor, 1) * d, m(nor, 0), m(nor, 1)]
}
// 1 along the upper lid, 0 along the lower, easing through both corners
export const upperness = (s) => smooth(0, 0.1, s) * smooth(OUTLINE.upper, OUTLINE.upper - 0.07, s)
// signed distance to the opening (negative inside) and the position of the nearest rim point
export function rimDistance(x, y) {
  const { pts } = OUTLINE
  let best = 1e9, s = 0, odd = false
  for (let i = 0; i < N; i++) {
    const a = pts[i], b = pts[(i + 1) % N], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1]
    const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey))), dx = wx - ex * t, dy = wy - ey * t, d = dx * dx + dy * dy
    if (d < best) { best = d; s = (i + t) / N }
    if (a[1] > y !== b[1] > y && x < (ex * (y - a[1])) / ey + a[0]) odd = !odd
  }
  return [Math.sqrt(best) * (odd ? -1 : 1), s]
}
// The upper lid comes down nearly level. lidTop is where it starts, lidFoot where it lands; lidDown says how far shut it is when its edge reaches a point.
export const lidTop = (x) => 0.265 - 0.3 * (x - 0.1) ** 2
export function lidFoot(x) {
  const { pts, upper } = OUTLINE, from = Math.ceil(upper * N); let best = 1e9, y = 0
  for (let i = from; i < N; i++) { const d = Math.abs(pts[i][0] - x) + (pts[i][1] > 0.1 ? 0.02 : 0); if (d < best) { best = d; y = pts[i][1] } }
  return Math.min(y, lidTop(x) - 0.06)
}
export const lidDown = (x, y) => (lidTop(x) - y) / (lidTop(x) - lidFoot(x))
// height of the lids above the plain face: a soft swell at the edge that melts into the skin, no fold
export function lidHeight(d, s) {
  const e = Math.max(0, d), up = upperness(s)
  return (0.04 * up + 0.014 * (1 - up)) * gauss(e, 0.13)
}
