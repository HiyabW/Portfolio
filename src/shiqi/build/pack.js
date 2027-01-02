// Carry nested results between threads: geometries become plain typed arrays, and their buffers move rather than copy.
import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three'

const attr = (a) => [a.array, a.itemSize, a.normalized]
export function pack(v, move) {
  if (v?.isBufferGeometry) {
    if (!v.boundingSphere) v.computeBoundingSphere()
    const at = {}, s = v.boundingSphere
    for (const k in v.attributes) { at[k] = attr(v.attributes[k]); move.add(at[k][0].buffer) }
    if (v.index) move.add(v.index.array.buffer)
    return { geo: at, index: v.index && attr(v.index), groups: v.groups, user: v.userData, ball: [s.center.x, s.center.y, s.center.z, s.radius] }
  }
  if (ArrayBuffer.isView(v)) { move.add(v.buffer); return v }
  if (Array.isArray(v)) return v.map((q) => pack(q, move))
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, q]) => [k, pack(q, move)]))
  return v
}
// the CPU copy is dropped as soon as the GPU has it
function release() { this.array = null }
export function unpack(v) {
  if (v?.geo) {
    const g = new BufferGeometry()
    for (const k in v.geo) g.setAttribute(k, new BufferAttribute(...v.geo[k]).onUpload(release))
    if (v.index) g.setIndex(new BufferAttribute(...v.index).onUpload(release))
    g.groups = v.groups; g.userData = v.user; g.boundingSphere = new Sphere(new Vector3(...v.ball.slice(0, 3)), v.ball[3])
    return g
  }
  if (ArrayBuffer.isView(v)) return v
  if (Array.isArray(v)) return v.map(unpack)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, q]) => [k, unpack(q)]))
  return v
}
