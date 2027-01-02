// Head and headphones geometry. Pure maths: runs in a worker (see build/).
import * as THREE from 'three'
import { buildHead, buildLids, buildBall, buildLiner, buildLashes, buildShutter, buildMouth, clipSpot } from '../lib/face'
import { V, shell, strap, curve, tube, pebble } from '../lib/geo'

const clipPose = () => { const { p, n } = clipSpot(); return { position: p.toArray(), rotation: [-Math.asin(n.y), Math.atan2(n.x, n.z), 0.12, 'YXZ'] } }
export const buildFace = (q) => ({
    head: buildHead(q), eyes: [-1, 1].map((k) => ({ lids: buildLids(k), ball: buildBall(k), liner: buildLiner(k, q), lashes: buildLashes(k), shut: buildShutter(k) })), mouth: buildMouth(), clip: pebble(0.036, 0.095, 0.03, 4, 3, 32),
    neck: shell((u, v) => { const a = u * Math.PI * 2, y = 7.9 + v * 1.9, r = 0.4 + 0.1 * (1 - Math.min(1, v * 2.4)) ** 2; return V(r * Math.cos(a), y, r * 0.95 * Math.sin(a) - 0.06 - 0.2 * v) }, 64, 20, { closed: true, th: 0, single: true }),
    clipAt: clipPose(),
  })

export const buildHeadphones = () => {
    const arc = curve([...Array(33)].map((_, i) => { const a = Math.PI * (0.055 + 0.89 * (i / 32)); return V(-1.67 * Math.cos(a), 10.72 + 1.5 * Math.sin(a) ** 0.92, -0.12) }))
    const out = (v, t) => V(-t.y, t.x, 0).normalize()
    const band = strap(arc, 0.46, 0.13, { n: 140, m: 36, face: out, exp: 4.5, taper: (v) => 1 - 0.3 * Math.abs(2 * v - 1) ** 3 })
    const pad = curve(arc.getPoints(60).slice(8, 53).map((p) => p.clone().add(V(0, 10.72, -0.12).sub(p).setZ(0).normalize().multiplyScalar(0.085))))
    return {
      band, pad: strap(pad, 0.38, 0.07, { n: 90, m: 28, face: out, exp: 3 }),
      cap: [0.004, 0.996].map((t) => { const p = arc.getPointAt(t), q = pebble(0.07, 0.055, 0.17, 4, 4, 24); q.translate(p.x, p.y - 0.02, p.z); return q }),
      arm: [1, -1].map((k) => tube([[k * 1.61, 11.02, -0.12], [k * 1.615, 10.91, -0.12], [k * 1.66, 10.83, -0.12], [k * 1.76, 10.81, -0.12], [k * 1.815, 10.74, -0.12], [k * 1.79, 10.62, -0.1], [k * 1.74, 10.48, -0.08]], 0.043, 60, 14)),
      cup: pebble(0.2, 0.67, 0.53, 4.5, 2.9, 72), face: pebble(0.075, 0.6, 0.46, 5, 2.9, 64), seam: pebble(0.03, 0.675, 0.535, 8, 2.9, 64),
      cushion: shell((u, v) => { const a = u * 2 * Math.PI, b = v * 2 * Math.PI, e = (x) => Math.sign(x) * Math.abs(x) ** 0.78; const r = 0.15; return V(0.17 * e(Math.sin(b)), (0.5 + r * Math.cos(b)) * e(Math.sin(a)), (0.36 + r * Math.cos(b)) * e(Math.cos(a))) }, 72, 28, { closed: true, th: 0, single: true }),
      inner: pebble(0.1, 0.5, 0.36, 3, 2.6, 24),
      slot: pebble(0.014, 0.15, 0.022, 6, 6, 20), port: new THREE.SphereGeometry(0.014, 12, 8), disc: new THREE.CylinderGeometry(0.09, 0.09, 0.014, 40).rotateZ(Math.PI / 2),
    }
}
