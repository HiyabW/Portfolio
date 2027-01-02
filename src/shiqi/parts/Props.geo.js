// Iced matcha, easel, palette and brush. Pure maths: runs in a worker (see build/).
import * as THREE from 'three'
import { V, shell, strap, curve, tube, pebble, extrude, smoothShape, lerp } from '../lib/geo'
import { CANVAS } from '../lib/strokes'

const lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n)
const rad = (y) => lerp(0.2, 0.275, (y + 0.5) / 1)
const beam = (a, b, w, d) => strap(curve([a, a.clone().lerp(b, 0.5), b]), w, d, { n: 6, m: 24, exp: 7, face: V(0, 0, 1) })
export const STRAW_TIP = [0.0, 1.0, -0.36]

export function buildProps() {
  const { w, h } = CANVAS, palette = smoothShape([[-0.62, 0.02], [-0.45, 0.36], [0.02, 0.46], [0.5, 0.32], [0.64, -0.05], [0.42, -0.38], [0.12, -0.3], [-0.05, -0.42], [-0.42, -0.34]], 90, [[[-0.02, -0.1], [0.07, -0.02], [-0.02, 0.07], [-0.11, -0.02]]])
  return {
    glass: lathe([[0, -0.5], [0.17, -0.5], [0.2, -0.47], [rad(-0.2), -0.2], [rad(0.2), 0.2], [rad(0.5), 0.5]]), rim: new THREE.TorusGeometry(rad(0.5), 0.016, 10, 56).rotateX(Math.PI / 2).translate(0, 0.5, 0),
    lid: lathe([[0, 0.54], [0.24, 0.54], [0.285, 0.52], [0.29, 0.49]]),
    liquid: lathe([[0, -0.47], [0.17, -0.47], [rad(-0.4) - 0.022, -0.42], [rad(-0.1) - 0.022, -0.1], [rad(0.15) - 0.022, 0.15], [rad(0.34) - 0.024, 0.34], [0, 0.34]]).translate(0, 0.47, 0),
    ice: pebble(0.075, 0.07, 0.07, 5, 5, 16),
    straw: tube([[0.03, -0.38, 0.08], [0.02, 0.3, 0.0], [0.01, 0.62, -0.04], [0, 0.74, -0.08], [0, 0.84, -0.17], STRAW_TIP], 0.03, 60, 12),
    legs: [beam(V(-0.18, 2.0, -0.06), V(-1.05, -6.95, 0.35), 0.13, 0.1), beam(V(0.18, 2.0, -0.06), V(1.05, -6.95, 0.35), 0.13, 0.1), beam(V(0, 1.9, -0.12), V(0, -6.95, -1.9), 0.12, 0.1)],
    mast: beam(V(0, -2.4, -0.02), V(0, 1.95, -0.02), 0.15, 0.08), tray: beam(V(-1.15, -h / 2 - 0.07, 0.1), V(1.15, -h / 2 - 0.07, 0.1), 0.34, 0.1), clamp: pebble(0.16, 0.09, 0.1, 5, 5, 24),
    board: extrude(new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector2((x * w) / 2, (y * h) / 2))), 0.08, 0.014, 2), face: new THREE.PlaneGeometry(w, h),
    palette: extrude(palette, 0.035, 0.012, 3), blob: pebble(0.085, 0.085, 0.04, 2.1, 2.1, 18),
    handle: shell((u, v) => { const a = u * Math.PI * 2, r = 0.016 + 0.016 * Math.sin(Math.PI * v ** 0.6); return V(r * Math.cos(a), lerp(-0.62, 0.55, v), r * Math.sin(a)) }, 16, 30, { closed: true, th: 0, single: true }),
    ferrule: new THREE.CylinderGeometry(0.03, 0.022, 0.16, 20).translate(0, 0.6, 0),
    seat: pebble(0.98, 0.075, 0.44, 6, 7, 40), stoolLegs: [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => beam(V(x * 0.72, 1.42, z * 0.26), V(x * 0.9, 0.0, z * 0.42), 0.1, 0.1)), rung: [-1, 1].map((z) => beam(V(-0.8, 0.55, z * 0.35), V(0.8, 0.55, z * 0.35), 0.07, 0.06)),
    tuft: shell((u, v) => { const a = u * Math.PI * 2, r = 0.034 * Math.sin(Math.PI * (0.35 + 0.64 * v)) ** 0.7; return V(r * Math.cos(a), lerp(0.67, 0.9, v), r * 0.8 * Math.sin(a)) }, 18, 12, { closed: true, th: 0, single: true }),
  }
}
