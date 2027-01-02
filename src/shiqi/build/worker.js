/* eslint-disable no-restricted-globals */
import { jobs } from './jobs'
import { pack } from './pack'

self.onmessage = ({ data: { name, q } }) => {
  try { const move = new Set(), out = pack(jobs[name](q), move); self.postMessage({ name, out }, [...move]) } catch (e) { self.postMessage({ name, error: String(e) }) }
}
