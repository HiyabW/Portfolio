// The picture on the easel really is painted: each stroke goes down on a canvas as the brush passes, over whatever is already there.
import * as THREE from 'three'
import { rng } from './geo'
import { STROKES, strokeAt } from './strokes'

const W = 432, H = 512, SEG = 16
const mix = (c, k, a) => '#' + new THREE.Color(c).lerp(new THREE.Color(k), a).getHexString()
export function makePainter(aniso) {
  const el = document.createElement('canvas'); el.width = W; el.height = H
  const x = el.getContext('2d'), map = new THREE.CanvasTexture(el); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso
  const bristles = STROKES.map(({ w, c }, s) => { const r = rng(s + 5); return [...Array(Math.ceil((w * W) / 3.2))].map(() => ({ o: (r() - 0.5) * 0.9 * w * W, lw: 0.6 + 1.5 * r(), c: r() < 0.55 ? mix(c, '#ffffff', 0.08 + 0.2 * r()) : mix(c, '#3a1220', 0.05 + 0.14 * r()), to: 0.75 + 0.3 * r() })) })
  let done = -1
  const line = (s, n, o, lw, c) => {
    x.strokeStyle = c; x.lineWidth = lw; x.beginPath()
    for (let k = 0; k <= n; k++) { const a = strokeAt(s, k / SEG), b = strokeAt(s, (k + 0.5) / SEG), e = strokeAt(s, (k - 0.5) / SEG), dx = b[0] - e[0], dy = e[1] - b[1], l = Math.hypot(dx * W, dy * H) || 1; x.lineTo(a[0] * W - ((dy * H) / l) * o, (1 - a[1]) * H + ((dx * W) / l) * o) }
    x.stroke()
  }
  return {
    map,
    // p: 0 blank .. 1 finished
    to(p) {
      const want = Math.round(p * STROKES.length * SEG); if (want === done) return
      if (want < done || done < 0) { x.fillStyle = '#f6f2e8'; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round'; done = 0 }
      for (let s = Math.floor(done / SEG); s < STROKES.length && s * SEG < want; s++) { const n = Math.min(SEG, want - s * SEG), { w, c } = STROKES[s]; line(s, n, 0, w * W, c); if (w > 0.03) for (const b of bristles[s]) line(s, Math.min(n, Math.round(SEG * b.to)), b.o, b.lw, b.c) }
      done = want; map.needsUpdate = true
    },
  }
}
