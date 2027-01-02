// Arm maths shared by the sleeve builder and the rig. Each arm is a smooth spine from shoulder to wrist, cut into JOINTS bones.
import * as THREE from 'three'
import { V, curve, lerp } from './geo'

export const ARM = { L: { wrist: V(-2.0, 4.5, 0.12) }, R: { wrist: V(1.96, 4.5, 0.4) } }
export function armCurve(s) {
  const w = (s < 0 ? ARM.L : ARM.R).wrist
  return curve([[s * 1.06, 8.13, -0.03], [s * 1.24, 7.68, -0.02], [s * 1.46, 6.95, -0.02], [s * 1.68, 6.05, 0.0], [s * 1.84, 5.2, lerp(0, w.z, 0.5)], [w.x, w.y + 0.04, w.z]])
}
export const JOINTS = 18

// Two-bone reach from S to W with the elbow towards `pole`, rounded at the elbow, as JOINTS evenly spaced points.
function reach(S, W, pole, len) {
  const d = W.clone().sub(S), D = Math.min(d.length(), len * 0.998), dir = d.normalize(), a = D / 2, h = Math.sqrt(Math.max(0, (len / 2) ** 2 - a * a))
  const p = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), E = S.clone().addScaledVector(dir, a).addScaledVector(p, h), end = S.clone().addScaledVector(dir, D)
  const R = 0.8, a0 = E.clone().lerp(S, R / (len / 2)), b0 = E.clone().lerp(end, R / (len / 2)), fine = []
  for (let i = 0; i <= 12; i++) fine.push(S.clone().lerp(a0, i / 12))
  for (let i = 1; i <= 24; i++) { const t = i / 24, m = 1 - t; fine.push(a0.clone().multiplyScalar(m * m).addScaledVector(E, 2 * m * t).addScaledVector(b0, t * t)) }
  for (let i = 1; i <= 12; i++) fine.push(b0.clone().lerp(end, i / 12))
  const L = [0]; for (let i = 1; i < fine.length; i++) L[i] = L[i - 1] + fine[i].distanceTo(fine[i - 1])
  const out = []; let j = 0
  for (let i = 0; i < JOINTS; i++) { const s = (i / (JOINTS - 1)) * L.at(-1); while (j < L.length - 2 && L[j + 1] < s) j++; out.push(fine[j].clone().lerp(fine[j + 1], (s - L[j]) / (L[j + 1] - L[j]))) }
  return out
}
// carry a frame along the points without adding twist
function frames(P, q0, t0) {
  const T = P.map((_, i) => P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize()), q = new THREE.Quaternion().setFromUnitVectors(t0 ?? T[0], T[0]).multiply(q0), out = []
  const step = new THREE.Quaternion()
  P.forEach((_, i) => { if (i) q.premultiply(step.setFromUnitVectors(T[i - 1], T[i])); out.push(q.clone()) })
  return { q: out, t0: T[0] }
}
export function makeArm(s) {
  const c = armCurve(s), rest = c.getSpacedPoints(JOINTS - 1), len = c.getLength() * 1.005, S = rest[0], F0 = frames(rest, new THREE.Quaternion()), pole0 = V(s, 0, -0.3)
  const inv = rest.map((p, i) => new THREE.Matrix4().compose(p, F0.q[i], V(1, 1, 1)).invert()), slack = reach(S, rest.at(-1), pole0, len).map((p, i) => rest[i].clone().sub(p)), one = V(1, 1, 1)
  // bones: matrices to fill; k: 0 at rest .. 1 fully posed. Returns the matrix that carries rest-pose cuff space to the new wrist.
  return {
    rest, inv,
    pose(W, pole, k, bones, out) {
      const P = reach(S, W, pole, len); P.forEach((p, i) => p.addScaledVector(slack[i], 1 - k))
      const F = frames(P, new THREE.Quaternion(), F0.t0)
      P.forEach((p, i) => bones[i].matrixWorld.compose(p, F.q[i], one))
      return out.multiplyMatrices(bones[JOINTS - 1].matrixWorld, inv[JOINTS - 1])
    },
  }
}
// two-bone weights by distance along the rest spine
export function skinToArm(g, s) {
  const c = armCurve(s), N = 240, pts = c.getSpacedPoints(N), P = g.attributes.position, ix = new Uint8Array(P.count * 4), w = new Float32Array(P.count * 4), p = V(0, 0, 0)
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i); let b = 1e9, k = 0
    for (let j = 0; j <= N; j++) { const d = p.distanceToSquared(pts[j]); if (d < b) { b = d; k = j } }
    const f = (k / N) * (JOINTS - 1), a = Math.min(JOINTS - 2, Math.floor(f)), t = f - a
    ix[i * 4] = a; ix[i * 4 + 1] = a + 1; w[i * 4] = 1 - t; w[i * 4 + 1] = t
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4))
  return g
}

// ---- hand: palm towards +x, fingers along -y, thumb on the +z side (the right hand is mirrored in z) ----
// bone 0 palm, then a near and a far bone for each finger, then the thumb's two
export const FINGERS = [...[0, 1, 2, 3].map((i) => { const z = 0.135 - i * 0.092, L = [0.02, 0.05, 0.035, -0.02][i]; return [[0, -0.2, z * 0.95], [0.015, -0.37 - L * 0.6, z], [0.06, -0.52 - L * 1.2, z * 0.97]] }), [[0.03, -0.06, 0.13], [0.1, -0.21, 0.2], [0.115, -0.32, 0.185]]]
const zAxis = V(0, 0, 1), one = V(1, 1, 1)
// curl: [near, far, thumb near, thumb far, fingers apart]; tap: extra bend per finger
export function poseHand(bones, curl, tap, mirror) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), o = new THREE.Vector3(), turn = (at, a) => { o.set(at[0], at[1], at[2] * mirror); return new THREE.Matrix4().makeTranslation(o).multiply(m.compose(V(0, 0, 0), q.setFromAxisAngle(zAxis, a), one)).multiply(new THREE.Matrix4().makeTranslation(o.negate())) }
  const fan = (at, r) => { o.set(at[0], at[1], at[2] * mirror); return new THREE.Matrix4().makeTranslation(o).multiply(m.makeRotationX(r)).multiply(new THREE.Matrix4().makeTranslation(o.negate())) }
  bones[0].matrixWorld.identity()
  FINGERS.forEach(([a, b], i) => { const th = i === 4, near = turn(a, (th ? curl[2] : curl[0]) + (tap[i] ?? 0)).multiply(fan(a, (th ? -1.6 : i - 1.3) * curl[4] * mirror)); bones[1 + 2 * i].matrixWorld.copy(near); bones[2 + 2 * i].matrixWorld.copy(near).multiply(turn(b, th ? curl[3] : curl[1])) })
}
// orientation from where the fingers point and where the palm faces
export const handTurn = (fingers, palm) => { const f = V(...fingers).normalize(), p = V(...palm), x = p.addScaledVector(f, -p.dot(f)).normalize(), y = f.clone().negate(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))) }
