// Studio: softbox environment, area-sampled shadows and a progressive renderer.
// While you drag it draws one frame at a time; the moment things settle it averages jittered
// lights + subpixel cameras, so penumbras, contact shadows and hair edges resolve like a photo.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { act } from './lib/act'
import { CANVAS } from './lib/strokes'
import { motion, step, EYE_Y, FRAME } from './lib/motion'

const SEED = 9
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }
const FOV = 17

const SOFTBOXES = [ // brightness, position, [width, height], aim height
  [4.2, [-9, 9, 8], [7, 10], 6], [2.2, [11, 6, 6], [3, 13], 6], [3, [0, 16, -1], [12, 7], 0], [2.4, [-8, 7, -10], [3, 12], 6], [2.4, [9, 7, -10], [3, 12], 6],
]
// Reflections: the studio is photographed once into a cube map.
function useStudio(size) {
  const { gl, scene } = useThree()
  useLayoutEffect(() => {
    const room = new THREE.Scene(); room.background = new THREE.Color('#a9abae')
    const wall = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p; void main(){vec3 d=normalize(p); float v=mix(.62,.95,smoothstep(-.1,-.6,d.y)); v=mix(v,.78,smoothstep(0.,.9,d.y)); gl_FragColor=vec4(vec3(v)*vec3(1.,.995,.985),1.);}' }))
    room.add(wall)
    for (const [k, at, [w, h], aim] of SOFTBOXES) {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide, toneMapped: false }))
      q.position.set(...at); q.lookAt(0, aim, 0); room.add(q)
    }
    const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType }), tone = gl.toneMapping
    gl.toneMapping = THREE.NoToneMapping; new THREE.CubeCamera(0.1, 1000, rt).update(gl, room); gl.toneMapping = tone
    scene.environment = rt.texture; scene.environmentIntensity = 0.8
    room.children.forEach((c) => { c.geometry.dispose(); c.material.dispose() })
    return () => { scene.environment = null; rt.dispose() }
  }, [gl, scene, size])
}

const B = 7 // half-width of the baked contact shadow
const floorU = { uBake: { value: null }, uYaw: { value: 0 }, uTurn: { value: 0 }, uShift: { value: 0 }, uSet: { value: new THREE.Vector3() }, uLive: { value: 1 } }
const EASEL_FEET = [[-1.05, 0.13], [1.05, 0.13], [0, -2.12]].map(([x, z]) => [CANVAS.at[0] + x * Math.cos(CANVAS.turn) + z * Math.sin(CANVAS.turn), CANVAS.at[2] - x * Math.sin(CANVAS.turn) + z * Math.cos(CANVAS.turn)])
// Floor = live key-light penumbra + baked sky occlusion; the cyclorama swallows both a few steps out.
const floorShader = (s) => {
  Object.assign(s.uniforms, floorU)
  s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vF; void main() { vF = vec2(position.x, -position.y);')
  s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec2 vF; uniform sampler2D uBake; uniform float uYaw, uLive; uniform vec3 uSet; uniform float uTurn, uShift;
    float blob(vec2 p, vec2 c, vec2 r) { vec2 d = (p - c) / r; return exp(-dot(d, d)); }
    float keyShadow() {
      #if NUM_DIR_LIGHT_SHADOWS > 0
        DirectionalLightShadow l = directionalLightShadows[0]; vec4 c = vDirectionalShadowCoord[0]; float s = 0.0;
        for (int i = 0; i < 9; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 9.0) * 0.03 * uLive; s += getShadow(directionalShadowMap[0], l.shadowMapSize, l.shadowIntensity, l.shadowBias, 3.0, c + vec4(cos(a) * r, sin(a) * r, 0.0, 0.0)); }
        return 1.0 - s / 9.0;
      #else
        return 0.0;
      #endif
    }
    void main() {`).replace('opacity * ( 1.0 - getShadowMask() )', `opacity * (0.42 * keyShadow() * exp(-dot(vF - vec2(1.2, 0.0), vF - vec2(1.2, 0.0)) * 0.045)
      + 1.35 * smoothstep(0.03, 1.0, texture2D(uBake, (mat2(cos(uYaw), sin(uYaw), -sin(uYaw), cos(uYaw)) * vF - vec2(uShift, 0.0)) / ${(2 * B).toFixed(1)} + 0.5).r) * exp(-dot(vF, vF) * 0.035) + props())`)
    .replace('float keyShadow() {', `float props() { // the feet of the easel and the stool
      vec2 q = mat2(cos(uTurn), sin(uTurn), -sin(uTurn), cos(uTurn)) * vF; vec2 f = vec2(0.17);
      return 0.55 * uSet.x * (${EASEL_FEET.map(([x, z]) => `blob(q, vec2(${x.toFixed(2)}, ${z.toFixed(2)}), f)`).join(' + ')}) + 0.4 * uSet.y * blob(q, vec2(3.3, 0.45), vec2(0.95, 0.6)) + 0.62 * uSet.z * blob(q, vec2(2.85, 0.75), vec2(1.15, 0.75)); }
    float keyShadow() {`)
}
// average occlusion of the sky lights only (index 0 is the key)
const bakeShader = (s) => {
  s.fragmentShader = s.fragmentShader.replace('void main() {', `float sky() { float s = 0.0;
      #if NUM_DIR_LIGHT_SHADOWS > 0
        DirectionalLightShadow l;
        #pragma unroll_loop_start
        for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) { l = directionalLightShadows[ i ]; s += UNROLLED_LOOP_INDEX == 0 ? 0.0 : getShadow( directionalShadowMap[ i ], l.shadowMapSize, l.shadowIntensity, l.shadowBias, l.shadowRadius, vDirectionalShadowCoord[ i ] ); }
        #pragma unroll_loop_end
      #endif
      return 1.0 - s / 4.0; }
    void main() {`).replace('vec4( color, opacity * ( 1.0 - getShadowMask() ) )', 'vec4( vec3( sky() ), 1.0 )')
}
const RIG = ['#fffaf3', '#fffdf9', '#f6f9ff', '#fffdf9', '#f6f9ff']
const quadVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
// q: quality settings (quality.js). Frames are only drawn while something changes; once the picture has resolved, nothing runs.
export function Renderer({ q: Q, onReady, onZoom }) {
  useStudio(Q.studio)
  const { gl, scene, camera, size, invalidate } = useThree()
  const lights = useRef([])
  const R = useMemo(() => {
    const gx = gl.getContext(), FLOAT = !Q.low && gx.getExtension('EXT_color_buffer_float') && gx.getExtension('OES_texture_float_linear') ? THREE.FloatType : THREE.HalfFloatType // many phones cannot average in full floats
    const t = (type, samples = 0, depthBuffer = samples > 0) => new THREE.WebGLRenderTarget(4, 4, { type, samples, minFilter: THREE.LinearFilter, magFilter: THREE.NearestFilter, depthBuffer })
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mk = (f, u) => { const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ vertexShader: quadVert, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); return { s, u } }
    const under = new THREE.OrthographicCamera(-B, B, B, -B, 0.01, 1.008); under.position.y = -1; under.up.set(0, 0, 1); under.lookAt(0, 0, 0); under.layers.set(1)
    const bt = (type) => { const r = t(type, type === THREE.HalfFloatType ? 1 : 0); r.texture.magFilter = THREE.LinearFilter; r.setSize(384, 384); return r }
    return {
      tick: 0, seen: 0, bn: 0, under, fNow: new THREE.WebGLRenderTarget(384, 384, { type: THREE.HalfFloatType }), fa: bt(FLOAT), fb: bt(FLOAT), scale: 1, ms: 16, last: 0, adj: 0,
      lo: t(THREE.HalfFloatType, 4), frame: t(THREE.HalfFloatType, 0, true), a: t(FLOAT), b: t(FLOAT), cam, n: 0,
      mix: mk('varying vec2 vUv; uniform sampler2D cur, old; uniform float k; void main(){ vec4 c = min(texture2D(cur, vUv), vec4(12.0)); gl_FragColor = k >= 1.0 ? c : mix(texture2D(old, vUv), c, k); }', { cur: { value: null }, old: { value: null }, k: { value: 1 } }),
      out: mk(`varying vec2 vUv; uniform sampler2D t; uniform float exposure;
        vec3 neutral(vec3 c){ const float S = 0.8 - 0.04, D = 0.15; float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < S) return c; float d = 1.0 - S; float np = 1.0 - d * d / (p + d - S); c *= np / p; float g = 1.0 - 1.0 / (D * (p - np) + 1.0); return mix(c, vec3(np), g); }
        vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ vec4 c = texture2D(t, vUv); vec3 col = enc(max(neutral(c.rgb * exposure), 0.0));
          gl_FragColor = vec4(col + (h(gl_FragCoord.xy) - 0.5) / 255.0 * step(0.001, c.a), clamp(c.a, 0.0, 1.0)); } // see-through: the page is her backdrop`, { t: { value: null }, exposure: { value: 1 } }),
    }
  }, [gl, Q])
  const px = useMemo(() => new THREE.Vector2(), [])
  useEffect(() => { motion.wake = () => { motion.dirty = true; invalidate() }; return () => { motion.wake = () => {} } }, [invalidate])
  useEffect(() => { motion.wake() }, [size])
  useEffect(() => { gl.setClearColor(0x000000, 0); return () => [R.lo, R.frame, R.a, R.b, R.fNow, R.fa, R.fb].forEach((t) => t.dispose()) }, [gl, R])

  useFrame(({ scene }, dt) => {
    // on her own she moves at an animator's frame rate; a drag gets every frame
    R.wait = (R.wait ?? 0) + dt
    R.skip = motion.still === 0 && !act.paused && !motion.dirty && !motion.turning && R.wait < 0.92 / Q.fps && R.compiled === true
    if (R.skip) return
    step(Math.min(0.05, Math.max(0.004, R.wait))); R.wait = 0; const o = scene.getObjectByName('turntable'); if (o) o.rotation.y = motion.yaw }, -1)

  // The first draw with a shader can take the graphics chip a while, and the whole page stands still meanwhile.
  // So they are tried out two at a time, unseen, with room for the page in between.
  const warmUp = () => {
    if (!R.cold) { const all = new Set(); scene.traverse((o) => { if (o.isMesh) [o.material].flat().forEach((m) => m.visible && all.add(m)) }); R.cold = [...all]; R.warm = []; R.cold.forEach((m) => { m.visible = false }) }
    const now = [], met = new Set(R.warm.map((m) => gl.properties.get(m).currentProgram)), before = met.size
    while (R.cold.length && met.size < before + 2) { const m = R.cold.shift(); met.add(gl.properties.get(m).currentProgram); now.push(m) }
    now.forEach((m) => { m.visible = true })
    for (const t of [R.lo, R.frame]) { gl.setRenderTarget(t); gl.render(scene, camera) }
    gl.setRenderTarget(null)
    now.forEach((m) => { m.visible = false }); R.warm.push(...now)
    if (R.cold.length) { invalidate(); return }
    R.warm.forEach((m) => { m.visible = true }); R.cold = R.warm = null; R.compiled = true; motion.wake()
  }

  useFrame(() => {
    if (lights.current.length < 5) return
    if (R.compiled !== true) { // let the driver build its shaders in the background
      if (!R.compiled) { R.compiled = 'busy'; gl.toneMapping = THREE.NoToneMapping; gl.setRenderTarget(R.lo); const done = () => { R.compiled = 'warm'; invalidate() }; gl.compileAsync(scene, camera).then(done, done); gl.setRenderTarget(null) }
      else if (R.compiled === 'warm') warmUp()
      return
    }
    if (R.skip) { invalidate(); return }
    gl.getDrawingBufferSize(px)
    if (R.frame.width !== px.x || R.frame.height !== px.y) { [R.frame, R.a, R.b].forEach((t) => t.setSize(px.x, px.y)); motion.still = 0; R.seeded = false }
    if (motion.still === 0 || motion.hold) R.n = 0
    if (R.n >= Q.samples) return
    invalidate()
    const pr = gl.getPixelRatio(), q = Math.min(1, Q.live / pr) * R.scale, lw = Math.round(px.x * q), lh = Math.round(px.y * q)
    if (R.lo.width !== lw || R.lo.height !== lh) { R.lo.setSize(lw, lh); R.lo.texture.magFilter = THREE.LinearFilter }
    const i = R.n, live = motion.still === 0 || motion.hold
    motion.live = live
    // If a slow device cannot keep up while she moves, soften the moving picture, never the still one.
    const now = performance.now(), ms = now - R.last; R.last = now
    if (live && ms < 250) {
      R.ms += (ms - R.ms) * 0.1
      const slow = act.paused || motion.turning ? 22 : 1380 / Q.fps
      if (++R.adj > 24 && !R.fixed) {
        // no faster after the last cut: the screen itself is running slow (battery saver), so give the sharpness back
        if (R.was && R.ms > R.was * 0.92) { R.scale = 1; R.fixed = true } else if (R.ms > slow && R.scale > 0.6) { R.was = R.ms; R.scale = Math.max(0.6, R.scale * 0.8); R.adj = 0 }
      }
    } else if (!live && i === 30) { R.adj = 0; R.was = 0; R.ms = 16 }
    // camera
    const asp = size.width / size.height, H = Math.max(FRAME, 9.6 / asp) / motion.zoom, dist = H / 2 / Math.tan((FOV * Math.PI) / 360)
    camera.fov = FOV; camera.aspect = asp; camera.near = 2; camera.far = 260
    camera.position.set(motion.x, EYE_Y + motion.y + Math.sin(motion.pitch) * dist, Math.cos(motion.pitch) * dist); camera.lookAt(motion.x, EYE_Y + motion.y, 0)
    if (live) camera.clearViewOffset(); else camera.setViewOffset(px.x, px.y, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, px.x, px.y)
    camera.updateProjectionMatrix()
    // Lights: one softbox + four patches of white cyclorama, always all on. Moving frames use the centre of
    // each patch; still frames wander inside it, so the overall light level never changes, only its softness.
    // The four sky lights ride on the turntable: the sky is the same from every side, so their shadow maps
    // stay valid while the doll spins and only need refreshing one at a time.
    const tick = R.tick++
    lights.current.forEach((l, q) => {
      const j1 = live ? 0.5 : halton(i + 1, 5 + (q % 2) * 2), j2 = live ? 0.5 : halton(i + 1 + q * 7, q % 2 ? 2 : 3)
      l.shadow.autoUpdate = false
      if (q === 0) { const v = j2 * Math.PI * 2, r = live ? 0 : Math.sqrt(j1) * 4.2; l.position.set(-7.5 + Math.cos(v) * r, 17 + Math.sin(v) * r * 0.55, 13 - Math.cos(v) * r * 0.5); l.shadow.radius = live ? 4.5 : 2; l.shadow.needsUpdate = true; return }
      const first = R.seen < 2, mine = first || (live ? (act.paused ? tick % 8 === (q - 1) * 2 : tick % 2 === (q - 1) % 2) : tick % 2 === (q - 1) % 2)
      if (!mine) return
      const k = q - 1, y = k % 2 ? 0.62 + 0.38 * j1 : 0.26 + 0.36 * j1, a = ((k + j2) / 4) * Math.PI * 2, c = Math.sqrt(1 - y * y)
      l.position.set(Math.cos(a) * c * 20, y * 20, Math.sin(a) * c * 20); l.shadow.radius = live ? 5 : 2.5; l.shadow.needsUpdate = true
    })
    R.seen++
    gl.toneMapping = THREE.NoToneMapping; gl.autoClear = true
    const shot = live ? R.lo : R.frame // moving frames trade a little resolution for a steady rate
    gl.setRenderTarget(shot); gl.render(scene, camera)
    // Contact shadow under the doll, gathered from the sky lights in the doll's own space and kept for good.
    if (!live && act.still && R.bn < 260) {
      const t = scene.getObjectByName('turntable'), bk = scene.getObjectByName('bakePlane'), fl = scene.getObjectByName('floor'), y0 = t.rotation.y
      t.rotation.y = 0; bk.visible = true; fl.visible = false
      gl.setRenderTarget(R.fNow); gl.render(scene, R.under)
      t.rotation.y = y0; bk.visible = false; fl.visible = true
      R.mix.u.cur.value = R.fNow.texture; R.mix.u.old.value = R.fa.texture; R.mix.u.k.value = 1 / ++R.bn
      gl.setRenderTarget(R.fb); gl.render(R.mix.s, R.cam); [R.fa, R.fb] = [R.fb, R.fa]
      floorU.uBake.value = R.fa.texture
    }
    floorU.uYaw.value = motion.yaw + act.v.fy.x; floorU.uTurn.value = motion.yaw; floorU.uShift.value = act.v.fx.x; floorU.uSet.value.set(Math.min(1, act.v.easel.x), Math.min(1, act.v.stool.x), Math.min(1, Math.max(0, act.v.down.x))); floorU.uLive.value = live ? 1 : 0
    R.mix.u.cur.value = shot.texture; R.mix.u.old.value = R.a.texture; R.mix.u.k.value = live || !R.seeded ? 1 : 1 / (i * 0.5 + SEED) // later frames count for more, so the rough moving frame fades right out
    R.seeded = true
    gl.setRenderTarget(R.b); gl.render(R.mix.s, R.cam); [R.a, R.b] = [R.b, R.a]
    R.out.u.t.value = R.a.texture
    gl.setRenderTarget(null); gl.render(R.out.s, R.cam)
    R.n = i + 1
    if (!live && R.n === 8 && !R.shown) { R.shown = true; onReady?.() }
    if (!live && R.n >= Q.samples * 0.6 && R.shown && !R.settled) { R.settled = true; motion.onSettled?.() }
    const close = motion.zoom > 1.25; if (close !== R.close) { R.close = close; onZoom?.(close) }
    if (motion.debug) Object.assign(motion.debug, { samples: live ? 0 : R.n, frames: (motion.debug.frames ?? 0) + 1, scale: R.scale, info: gl.info, scene })
  }, 1)

  const sh = { castShadow: true, onUpdate: (l) => l.layers.enable(1), 'shadow-bias': -0.0004, 'shadow-camera-left': -8, 'shadow-camera-right': 8, 'shadow-camera-top': 9, 'shadow-camera-bottom': -9, 'shadow-camera-near': 1, 'shadow-camera-far': 48 }
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(0.3, 5.6, 0); return o }, [])
  const target2 = useMemo(() => target.clone(), [target])
  const [turntable, setTurntable] = useState(null)
  useEffect(() => { setTurntable(scene.getObjectByName('turntable')); motion.wake() }, [scene])
  return (
    <>
      <primitive object={target} />
      <directionalLight ref={(l) => { if (l) lights.current[0] = l }} target={target} intensity={1.55} color={RIG[0]} {...sh} shadow-mapSize={[Q.key, Q.key]} shadow-normalBias={0.018} />
      <mesh name="floor" rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[9.5, 48]} /><shadowMaterial transparent opacity={0.34} color="#14161c" depthWrite={false} onBeforeCompile={floorShader} customProgramCacheKey={() => 'floor'} /></mesh>
      <mesh name="bakePlane" visible={false} onUpdate={(o) => o.layers.enable(1)} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><shadowMaterial side={THREE.DoubleSide} onBeforeCompile={bakeShader} customProgramCacheKey={() => 'bake'} /></mesh>
      {turntable && createPortal(<>
        <primitive object={target2} />
        {RIG.slice(1).map((c, i) => <directionalLight key={i} ref={(l) => { if (l) lights.current[i + 1] = l }} target={target2} intensity={0.45} color={c} {...sh} shadow-mapSize={[Q.sky, Q.sky]} shadow-normalBias={0.03} />)}
      </>, turntable)}
    </>
  )
}
