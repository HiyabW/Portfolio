// The picture she paints: an iced matcha, stroke by stroke. Shared by the texture (what each stroke leaves) and the rig (where the brush is).
import { rng } from './geo'

const R = rng(4), j = (k) => (R() - 0.5) * k
const row = (x0, x1, y, w, c) => ({ w, c, p: [[x0, y + j(0.03)], [(x0 + x1) / 2, y + j(0.05)], [x1, y + j(0.03)]] })
const S = []
for (let i = 0; i < 9; i++) { const y = 0.93 - i * 0.108; S.push(row(i % 2 ? 0.95 : 0.05, i % 2 ? 0.05 : 0.95, y, 0.145, i < 6 ? ['#f58fce', '#f7a6d6', '#ee7fc2'][i % 3] : ['#ffd24d', '#f9c22e', '#ffdc6e'][i % 3])) }
for (let i = 0; i < 5; i++) S.push(row(i % 2 ? 0.69 : 0.33, i % 2 ? 0.33 : 0.69, 0.66 - i * 0.07, 0.085, ['#6f9a3c', '#82ad49', '#5f8a30'][i % 3]))
for (let i = 0; i < 4; i++) S.push(row(i % 2 ? 0.65 : 0.37, i % 2 ? 0.37 : 0.65, 0.34 - i * 0.058, 0.075, ['#fbf7e6', '#f1edd2'][i % 2]))
S.push({ w: 0.05, c: '#dfe8c2', p: [[0.42, 0.37], [0.5, 0.44], [0.56, 0.36], [0.63, 0.42]] }, { w: 0.045, c: '#1d4c93', p: [[0.5, 0.62], [0.56, 0.78], [0.62, 0.95]] })
const ink = (p) => S.push({ w: 0.022, c: '#17101a', p })
ink([[0.28, 0.76], [0.31, 0.45], [0.35, 0.12]]); ink([[0.35, 0.12], [0.5, 0.1], [0.66, 0.12]]); ink([[0.66, 0.12], [0.7, 0.45], [0.74, 0.76]]); ink([[0.26, 0.76], [0.5, 0.74], [0.76, 0.77]])
for (const [x, y] of [[0.15, 0.6], [0.86, 0.5], [0.16, 0.25]]) S.push({ w: 0.028, c: '#ffffff', p: [[x - 0.05, y], [x + 0.05, y + 0.01]] }, { w: 0.028, c: '#ffffff', p: [[x, y + 0.055], [x + 0.005, y - 0.055]] })
export const STROKES = S
export function strokeAt(s, t) {
  const p = STROKES[s].p, f = Math.min(0.9999, Math.max(0, t)) * (p.length - 1), i = Math.floor(f), u = f - i, g = (k) => p[Math.max(0, Math.min(p.length - 1, k))]
  return [0, 1].map((c) => { const [a, b, d, e] = [g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c]]; return 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u ** 3) })
}
// canvas on the easel, in figure space: centre, size and the way it faces (towards her and the viewer)
export const CANVAS = { at: [-3.5, 7.0, 0.1], w: 1.9, h: 2.25, turn: 0.72, lean: -0.08 }
