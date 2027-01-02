// fps: how often she is drawn while she acts on her own (dragging always runs at full rate).
// live: pixel density while moving. samples: frames averaged into the still picture. key / sky: shadow map sizes.
const LEVELS = {
  high: { low: false, samples: 72, live: 1.6, fps: 30, key: 2048, sky: 1024, studio: 512 },
  low: { low: true, samples: 36, live: 1.15, fps: 24, key: 1024, sky: 512, studio: 256 },
}
export function pickQuality(want = 'auto') {
  if (LEVELS[want]) return LEVELS[want]
  const weak = matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4
  return weak ? LEVELS.low : LEVELS.high
}
export const canRender = () => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c } catch { return false } }
