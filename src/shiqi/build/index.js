// Build every part off the main thread, a few at a time, longest first. Falls back to this thread if workers are unavailable.
import { buildMaterials } from '../lib/materials'
import { unpack } from './pack'

const NAMES = ['hair', 'tex', 'outfit', 'face', 'bag', 'phones', 'legs', 'hairCore', 'props']

function inWorkers(q, signal) {
  return new Promise((done, fail) => {
    const todo = [...NAMES], out = {}, pool = [], end = (f, v) => { pool.forEach((w) => w.terminate()); f(v) }
    signal.addEventListener('abort', () => end(fail, signal.reason))
    for (let i = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)); i > 0; i--) {
      const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), next = () => { const name = todo.shift(); if (name) w.postMessage({ name, q }); else w.terminate() }
      pool.push(w)
      w.onerror = (e) => end(fail, new Error(e.message || 'worker failed'))
      w.onmessage = ({ data }) => { if (data.error) return end(fail, new Error(data.error)); out[data.name] = unpack(data.out); if (Object.keys(out).length === NAMES.length) end(done, out); else next() }
      next()
    }
  })
}
async function here(q, signal) {
  const { jobs } = await import('./jobs'), out = {}
  for (const n of NAMES) { signal.throwIfAborted(); out[n] = jobs[n](q); await new Promise((r) => setTimeout(r)) }
  return out
}
export async function buildAssets(q, signal) {
  const { tex, ...geo } = await inWorkers(q, signal).catch((e) => { if (signal.aborted) throw e; return here(q, signal) })
  return { ...geo, m: await buildMaterials(tex, q) }
}
