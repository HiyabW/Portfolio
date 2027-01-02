import * as THREE from 'three'
import { url } from './assets'
import { makePainter } from './painter'
import yellow from '../img/note-yellow.webp'
import pink from '../img/note-pink.webp'

const std = (o) => new THREE.MeshPhysicalMaterial(o)
const ns = (k) => new THREE.Vector2(k, k)

// Warm light bleeding past the terminator: cheap subsurface for vinyl skin.
export function addSkinScatter(m, tint = [1.0, 0.42, 0.2], k = 0.34) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      void RE_Direct_Skin(const in IncidentLight directLight, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
        RE_Direct_Physical(directLight, gp, gn, gv, gc, material, reflectedLight);
        float d = dot(gn, directLight.direction);
        float w = saturate((d + 0.55) / 1.55); w = w * w - saturate(d) * 0.8;
        reflectedLight.directDiffuse += max(w, 0.0) * ${k.toFixed(2)} * vec3(${tint.map((v) => v.toFixed(3))}) * directLight.color * material.diffuseColor;
      }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Skin`)
  }
  m.customProgramCacheKey = () => 'skin' + k + tint
  return m
}

// eyelid: shows only as far down as uBlink, edged with liner
export const blink = { value: new THREE.Vector2() } // her right eye, her left eye
function addBlink(m) {
  const scatter = m.onBeforeCompile
  m.onBeforeCompile = (s) => {
    scatter(s); s.uniforms.uBlink = blink
    s.vertexShader = ('attribute float down; varying float vDown, vShut, vEdge; uniform vec2 uBlink;\n' + s.vertexShader).replace('void main() {', 'void main() { vDown = down; vEdge = mix(0.035, 0.12, smoothstep(0.1, 1.0, uv.x)); vShut = position.x > 0.0 ? uBlink.y : uBlink.x;')
    s.fragmentShader = ('varying float vDown, vShut, vEdge;\n' + s.fragmentShader).replace('#include <color_fragment>', `#include <color_fragment>
      if (vDown > vShut) discard;
      diffuseColor.rgb = mix(diffuseColor.rgb * 0.92, vec3(0.004, 0.002, 0.0015), smoothstep(vShut - vEdge - 0.035, vShut - vEdge + 0.01, vDown));`)
  }
  m.customProgramCacheKey = () => 'lid'
  return m
}
// The liner belongs to the moving lid: as it comes down, the line above the eye goes with it and only skin and a soft crease stay.
const SIDE = 'position.x > 0.0 ? uBlink.y : uBlink.x'
function rimSkin(m) {
  const scatter = m.onBeforeCompile
  m.onBeforeCompile = (s) => {
    scatter(s); s.uniforms.uBlink = blink
    s.vertexShader = ('attribute vec2 ink; varying float vInk; uniform vec2 uBlink;\n' + s.vertexShader).replace('void main() {', `void main() { vInk = ink.x * (1.0 - smoothstep(ink.y, ink.y + 0.08, ${SIDE}));`)
    s.fragmentShader = ('varying float vInk;\n' + s.fragmentShader).replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.004, 0.002, 0.0015), vInk);')
  }
  m.customProgramCacheKey = () => 'rim'
  return m
}
export const brows = { value: new THREE.Vector3() } // raise of her right brow, of her left, and how hard she frowns
function makeup(m, rim) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBlink: blink, uBrow: brows, uRim: { value: rim } })
    s.vertexShader = ('varying vec2 vMove; uniform vec2 uBlink; uniform vec3 uBrow;\n' + s.vertexShader).replace('void main() {', `void main() { vMove = vec2(${SIDE}, position.x > 0.0 ? uBrow.y : uBrow.x);`)
    s.fragmentShader = ('varying vec2 vMove; uniform vec3 uBrow; uniform sampler2D uRim;\n' + s.fragmentShader).replace('#include <map_fragment>', `
      vec2 l = vMapUv * 1.3 - 0.6; float m0 = mix(0.3, 0.44, smoothstep(-0.1, 0.3, l.x));
      float brow = smoothstep(m0, m0 + 0.05, l.y) * (1.0 - smoothstep(0.42, 0.5, l.x));
      float lift = vMove.y + uBrow.z * mix(-0.085, 0.03, smoothstep(-0.4, 0.35, l.x));
      diffuseColor *= texture2D(map, vMapUv - vec2(0.0, brow * lift / 1.3));
      float d = texture2D(uRim, (l + 0.6) / 1.3).r, top = smoothstep(-0.02, 0.05, l.y + 0.2 - (l.x + 0.375) * 0.552) * (1.0 - brow) * smoothstep(0.385, 0.3, l.x), lt = 0.265 - 0.3 * (l.x - 0.1) * (l.x - 0.1), at = max((lt - l.y) / 0.6, 0.0), gone = top * smoothstep(at, at + 0.1, vMove.x);
      float crease = exp(-pow((d - 0.03) / 0.008, 2.0)) * smoothstep(-0.34, -0.1, l.x) * smoothstep(0.34, 0.16, l.x);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.05, 0.025), gone); diffuseColor.a = mix(diffuseColor.a, 0.5 * crease, gone);`)
  }
  m.customProgramCacheKey = () => 'makeup'
  return m
}
// One flat drawn line that can smile (1), frown (-1), narrow and open. x = smile, y = open, z = width, w = shift.
export const lips = { value: new THREE.Vector4(1, 0, 1, 0) }
function mouthPaint(m) {
  m.defines = { ...m.defines, USE_UV: '' }
  m.onBeforeCompile = (s) => {
    s.uniforms.uLips = lips
    s.fragmentShader = ('uniform vec4 uLips;\n' + s.fragmentShader).replace('#include <map_fragment>', `
      vec2 p = vUv * 0.9 - 0.45; float open = max(uLips.y, 0.0), q = p.x - uLips.w, W = (q < 0.0 ? 0.325 : 0.355) * uLips.z, u = q / W, t = min(abs(u), 1.0), k = 1.0 - t * t;
      float bow = -0.1 * (1.0 - pow(t, 2.1)) + 0.06 * pow((clamp(u, -1.0, 1.0) + 1.0) * 0.5, 2.0), rest = bow * uLips.x, top = rest + open * 0.045 * k, low = rest - open * 0.15 * pow(k, 0.55);
      float e = 0.004, slope = (1.0 + 0.6 * abs(u) * abs(uLips.x)), th = 0.5 * (0.013 + 0.012 * (1.0 - pow(t, 2.2)));
      float line = min(abs(p.y - top), abs(p.y - low)) / slope, over = max(abs(u) - 1.0, 0.0) * W;
      line = length(vec2(line, over));
      float ink = smoothstep(th + e, th - e, line), in1 = smoothstep(-e, e, p.y - low) * smoothstep(-e, e, top - p.y) * step(abs(u), 1.0) * smoothstep(0.02, 0.08, open);
      vec3 c = vec3(0.09, 0.012, 0.014); float deep = top - low;
      c = mix(c, vec3(0.62, 0.13, 0.13), smoothstep(-e, e, low + deep * (0.42 - 0.5 * u * u) - p.y));
      c = mix(c, vec3(0.86, 0.83, 0.78), smoothstep(-e, e, p.y - top + 0.03 * min(open, 1.0)) * smoothstep(0.3, 0.6, uLips.x) * step(t, 0.86));
      diffuseColor = vec4(mix(c, vec3(0.0116, 0.0037, 0.0024), max(ink, 1.0 - in1)), max(ink, in1));`)
  }
  m.customProgramCacheKey = () => 'lips'
  return m
}

// lashes ride down with the lid
function foldLashes(m) {
  m.onBeforeCompile = (s) => { s.uniforms.uBlink = blink; s.vertexShader = ('attribute vec3 shut; uniform vec2 uBlink;\n' + s.vertexShader).replace('#include <begin_vertex>', 'float fold = position.x > 0.0 ? uBlink.y : uBlink.x; fold = clamp((fold - shut.x) / max(1.0 - shut.x, 0.02), 0.0, 1.0); vec3 transformed = vec3(position.x, mix(position.y, shut.y, fold), position.z);') }
  m.customProgramCacheKey = () => 'lash'
  return m
}

// The body bends like a three-bone spine: planted feet, hips, chest. Applied in figure space to everything she wears from the neck down.
export const body = { uFig: { value: new THREE.Matrix4() }, uInv: { value: new THREE.Matrix4() }, uHip: { value: new THREE.Matrix4() }, uChest: { value: new THREE.Matrix4() }, uKnee: { value: new THREE.Vector4() }, uStep: { value: new THREE.Vector4() }, uHem: { value: new THREE.Vector2() } }
const bendGLSL = `uniform mat4 uFig, uInv, uHip, uChest; uniform vec4 uKnee, uStep; uniform vec2 uHem, uBends;
  vec4 bend(vec4 world) {
    if (uBends.x < 0.5) return world;
    vec4 q = uInv * world; float y = q.y, foot = smoothstep(2.0, 0.5, y), k = q.x > 0.0 ? uKnee.y : uKnee.x, h = q.x > 0.0 ? uKnee.w : uKnee.z;
    vec3 p = mix(q.xyz, (uHip * q).xyz, smoothstep(0.5, 4.3, y));
    p.z += k * exp(-pow((y - 2.5) / 1.1, 2.0)) * smoothstep(4.0, 3.2, y);
    p.y += h * smoothstep(0.75, -0.3, q.z) * foot; p.z += h * 0.35 * foot * smoothstep(0.2, 1.6, y);
    p.xz += (q.x > 0.0 ? uStep.zw : uStep.xy) * smoothstep(3.3, 0.7, y);
    p = mix(p, (uChest * q).xyz, smoothstep(4.9, 7.4, y));
    p.xz += uBends.y * uHem * smoothstep(5.5, 3.3, y);
    return uFig * vec4(p, 1.0);
  }\n`
// Everything carries the same code, told by uBends whether it bends and whether its hem swings: materials that differ in
// nothing else then share a shader, and fewer shaders to build means she is ready sooner.
function bendy(m, bends, hem) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey.call(m)
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r); Object.assign(s.uniforms, body, { uBends: { value: new THREE.Vector2(+bends, +hem) } })
    s.vertexShader = (bendGLSL + s.vertexShader)
      .replace('#include <project_vertex>', 'vec4 bent = bend(modelMatrix * vec4(transformed, 1.0)); vec4 mvPosition = viewMatrix * bent; gl_Position = projectionMatrix * mvPosition;')
      .replace('#include <worldpos_vertex>', '#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined( USE_SHADOWMAP ) || NUM_SPOT_LIGHT_COORDS > 0\n vec4 worldPosition = bent;\n#endif')
  }
  m.customProgramCacheKey = () => 'bend' + key
  return m
}
const CLOTH = ['tweed', 'lining', 'suit', 'pinkNote', 'pinkBack'], WORN = ['body', 'shirt', 'thread', 'suitInside', 'tie', 'tieKnot', 'tieBand', 'yellowNote', 'yellowBack', 'beltLeather', 'beltThread', 'silver', 'hole', 'button', 'pearl', 'sock', 'pump']

// Eyeball: bone white rounding into the shade of the lids, a soft-edged fibrous iris lit from below,
// a window caught on the cornea and a tear line along the lower lid. The iris slides to follow the camera.
// Returns one material per side, each with its own gaze. l = (outward, up) in patch units.
function eyeball({ sclera, iris, rim }) {
  return [-1, 1].map((side) => {
    const gaze = { value: new THREE.Vector2() }
    const m = std({ map: sclera, roughness: 0.5 })
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uIris: { value: iris }, uRim: { value: rim }, uGaze: gaze, uSide: { value: side } })
      s.fragmentShader = `uniform sampler2D uIris, uRim; uniform vec2 uGaze; uniform float uSide;
        float rimD(vec2 l) { return texture2D(uRim, (l + 0.6) / 1.3).r; }
        float pane(vec2 p, vec2 r, float soft) { vec2 q = smoothstep(r + soft, r - soft, abs(p)); return q.x * q.y; }
      ` + s.fragmentShader
        .replace('#include <map_fragment>', `
          vec2 l = vMapUv * 1.3 - 0.6, c = vec2(0.005, 0.0) + uGaze, p = (l - c) / vec2(0.272, 0.322);
          float r = length(p), d = rimD(l);
          float lid = smoothstep(0.03, -0.17, rimD(l + vec2(0.012, 0.05))), edge = smoothstep(0.0, -0.11, d);
          float shade = mix(0.16, 1.0, lid) * mix(0.42, 1.0, edge);
          vec3 white = texture2D(map, vMapUv).rgb;
          white = mix(white, vec3(0.5, 0.2, 0.15), 0.45 * smoothstep(0.14, 0.0, length(l - vec2(-0.36, -0.2))) + 0.22 * smoothstep(-0.05, 0.0, d));
          white *= mix(vec3(0.5, 0.36, 0.3), vec3(1.0), shade) * mix(0.55, 1.0, shade);
          // iris: light from above passes through the cornea and pools at the foot of the bowl
          float pool = smoothstep(0.75, -0.85, p.y + 0.25 * p.x * uSide);
          // a wide pupil: stretch the painted one (0.42 of the radius) out to 0.64
          float pr = r < 0.64 ? r * 0.656 : mix(0.42, 1.0, (r - 0.64) / 0.36);
          vec3 ir = texture2D(uIris, p / max(r, 1e-4) * min(pr, 1.0) * 0.5 + 0.5).rgb;
          ir *= mix(0.06, 0.5, pool * pool) * mix(0.5, 1.0, shade);
          ir *= 1.0 - 0.93 * smoothstep(0.7, 0.99, r);
          float inIris = 1.0 - smoothstep(0.945, 1.045, r);
          white *= 1.22 - 0.3 * (1.0 - smoothstep(1.0, 1.24, r));
          vec3 ball = mix(white, ir, inIris);
          // window on the cornea: four soft panes, nothing else, so the eye stays clear
          vec2 h = l - c * 0.6; h.x *= uSide; h.x += h.y * 0.12;
          vec2 k = h - vec2(-0.088, 0.14);
          float win = pane(k, vec2(0.049, 0.06), 0.016) * (1.0 - 0.6 * smoothstep(0.016, 0.0, abs(k.x))) * (1.0 - 0.45 * smoothstep(0.016, 0.0, abs(k.y - 0.01)));
          float cornea = 1.0 - smoothstep(0.85, 1.05, r);
          ball += cornea * (win * vec3(0.4, 0.47, 0.56) * mix(0.55, 1.0, smoothstep(0.07, -0.07, -k.y)));
          float low = smoothstep(-0.02, -0.16, l.y);
          ball += vec3(0.12, 0.11, 0.1) * low * exp(-pow((d + 0.018) / 0.005, 2.0)) * (0.5 + 0.5 * sin(l.x * 21.0 + 1.0)); // tear line
          diffuseColor.rgb = ball;`)
        // the painted window is the only reflection: studio light would veil the iris in grey
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.1; reflectedLight.indirectSpecular *= 0.05;')
    }
    m.customProgramCacheKey = () => 'eyeball'
    m.userData = { gaze, side }
    return m
  })
}

// raw pixels (textures.js) -> texture, letting go of the pixels once they are on the GPU
function tex({ px, w, h, half, srgb, rep, scale }, aniso) {
  const t = half ? new THREE.DataTexture(px, w, h, THREE.RedFormat, THREE.HalfFloatType) : new THREE.DataTexture(new Uint8Array(px.buffer, px.byteOffset, px.length), w, h)
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true
  if (half) return t
  t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.flipY = true; t.anisotropy = aniso
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(...scale); t.onUpdate = () => { t.image.data = null; t.onUpdate = null }
  return t
}
// the handwritten notes are pictures, so they look the same on devices without those fonts
const picture = (src, aniso) => new THREE.TextureLoader().loadAsync(url(src)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t })

export async function buildMaterials(raw, { low }) {
  const aniso = low ? 4 : 16, seen = new Map(), T = (r) => { if (!seen.has(r)) seen.set(r, tex(r, aniso)); return seen.get(r) }
  const pair = (r) => ({ map: r.map && T(r.map), normalMap: T(r.normalMap) })
  const [yellowMap, pinkMap] = await Promise.all([picture(yellow, aniso), picture(pink, aniso)])
  const grain = pair(raw.grain), pores = pair(raw.pores), micro = pair(raw.micro), tw = pair(raw.tweed), shirtTex = pair(raw.shirt), suit = pair(raw.suit), sock = pair(raw.sock), silk = pair(raw.silk)
  const metal = (color, roughness = 0.25) => std({ color, metalness: 1, roughness })
  const painter = makePainter(aniso)
  const all = {
    skin: addSkinScatter(std({ vertexColors: true, roughness: 0.48, specularIntensity: 0.6, clearcoat: 0.07, clearcoatRoughness: 0.4, normalMap: pores.normalMap, normalScale: ns(0.1) })),
    body: addSkinScatter(std({ color: '#a26c48', roughness: 0.48, specularIntensity: 0.6, clearcoat: 0.07, clearcoatRoughness: 0.4 })),
    rim: rimSkin(addSkinScatter(std({ vertexColors: true, roughness: 0.48, specularIntensity: 0.6, clearcoat: 0.07, clearcoatRoughness: 0.4, normalMap: pores.normalMap, normalScale: ns(0.1) }))),
    lid: addBlink(addSkinScatter(std({ vertexColors: true, roughness: 0.5, specularIntensity: 0.5 }))),
    tweed: std({ map: tw.map, normalMap: tw.normalMap, normalScale: ns(0.9), roughness: 0.96, sheen: 0.25, sheenRoughness: 0.7, sheenColor: '#b9b6b0', specularIntensity: 0.3 }),
    lining: std({ color: '#1b1c20', roughness: 0.55, sheen: 0.5, sheenColor: '#55585f' }),
    shirt: std({ map: shirtTex.map, normalMap: shirtTex.normalMap, normalScale: ns(0.35), roughness: 0.85, sheen: 0.25, sheenColor: '#cfe0ff', sheenRoughness: 0.5, specularIntensity: 0.5 }),
    thread: std({ color: '#7fa6da', roughness: 0.8 }),
    suit: std({ map: suit.map, normalMap: suit.normalMap, normalScale: ns(0.4), roughness: 0.9, sheen: 0.12, sheenColor: '#50525c', specularIntensity: 0.4 }),
    suitInside: std({ color: '#070708', roughness: 1 }),
    tie: std({ map: T(raw.tie), normalMap: silk.normalMap, normalScale: ns(0.15), roughness: 0.52, sheen: 0.5, sheenColor: '#fff0b0', sheenRoughness: 0.35 }),
    tieKnot: std({ map: T(raw.tieKnot), roughness: 0.52, sheen: 0.5, sheenColor: '#fff0b0', sheenRoughness: 0.35 }),
    tieBand: std({ map: T(raw.tie), roughness: 0.52, sheen: 0.5, sheenColor: '#fff0b0', sheenRoughness: 0.35, side: THREE.DoubleSide }),
    cuff: std({ map: T(raw.cuff), roughness: 0.85, sheen: 0.3, sheenColor: '#8fb4ff' }),
    sock: std({ map: sock.map, normalMap: sock.normalMap, normalScale: ns(0.9), roughness: 0.9, sheen: 0.5, sheenColor: '#58c5c8', sheenRoughness: 0.6 }),
    pump: std({ color: '#0b0b0c', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
    beltLeather: std({ color: '#5a3018', roughness: 0.42, normalMap: grain.normalMap, normalScale: ns(0.35), clearcoat: 0.3, clearcoatRoughness: 0.35 }),
    beltThread: std({ color: '#b98a55', roughness: 0.9 }),
    silver: metal('#d9dbde', 0.16),
    glove: std({ color: '#111112', roughness: 0.38, normalMap: grain.normalMap, normalScale: ns(0.22), clearcoat: 0.3, clearcoatRoughness: 0.3 }),
    leather: std({ color: '#4d0b17', roughness: 0.34, normalMap: grain.normalMap, normalScale: ns(0.42), clearcoat: 0.35, clearcoatRoughness: 0.3 }),
    leatherGrey: std({ color: '#8d9092', roughness: 0.6, normalMap: grain.normalMap, normalScale: ns(0.3) }),
    suede: std({ color: '#8f6a1f', roughness: 0.9, sheen: 0.25, sheenColor: '#e6c26a' }),
    alu: std({ color: '#b9bec8', metalness: 0.5, roughness: 0.36, normalMap: micro.normalMap, normalScale: ns(0.06), clearcoat: 0.2, clearcoatRoughness: 0.4 }),
    aluDark: std({ color: '#9a9fa8', metalness: 0.6, roughness: 0.35 }),
    hairCore: std({ color: '#050404', roughness: 1, specularIntensity: 0 }), satin: std({ color: '#0b0b0d', roughness: 0.4, sheen: 0.6, sheenRoughness: 0.35, sheenColor: '#4b4c55' }),
    foam: std({ color: '#121214', roughness: 0.9, normalMap: micro.normalMap, normalScale: ns(0.5), sheen: 0.4, sheenColor: '#4a4b52' }),
    blackGloss: std({ color: '#0a0a0b', roughness: 0.22, clearcoat: 0.5 }),
    bagInside: std({ color: '#1a080a', roughness: 0.95, side: THREE.BackSide }),
    hole: std({ color: '#08080a', roughness: 0.9 }),
    steel: metal('#a3a5ab', 0.17), pewter: std({ color: '#777268', metalness: 0.9, roughness: 0.42, normalMap: grain.normalMap, normalScale: ns(0.8) }),
    brass: metal('#8f6c2e', 0.28), gold: metal('#e6cf94', 0.22), bronze: metal('#54483a', 0.38),
    magenta: std({ color: '#c0105f', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#7a0038', emissiveIntensity: 0.18 }),
    ruby: std({ color: '#b3121f', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#6a0008', emissiveIntensity: 0.15 }),
    red: std({ color: '#cf1b2c', roughness: 0.35, clearcoat: 0.6 }),
    blue: std({ color: '#2a35c9', roughness: 0.14, clearcoat: 1 }),
    button: std({ color: '#1a1a1c', roughness: 0.3, clearcoat: 0.4 }),
    pearl: std({ color: '#c9dcf3', roughness: 0.22, clearcoat: 0.8, iridescence: 0.3 }),
    yellowNote: std({ map: yellowMap, roughness: 0.9 }), yellowBack: std({ color: '#d6db5c', roughness: 0.9 }),
    pinkNote: std({ map: pinkMap, roughness: 0.9 }), pinkBack: std({ color: '#ee86c6', roughness: 0.9 }),
    tag: std({ map: T(raw.tag), roughness: 0.55, normalMap: grain.normalMap, normalScale: ns(0.15) }),
    eyes: eyeball({ sclera: T(raw.eye.sclera), iris: T(raw.eye.iris), rim: T(raw.eye.rim) }),
    liner: makeup(std({ map: T(raw.liner), roughness: 0.8, specularIntensity: 0.25, transparent: true, depthWrite: false }), T(raw.eye.rim)),
    lash: foldLashes(std({ color: '#0a0605', roughness: 0.6, specularIntensity: 0.4 })),
    mouth: mouthPaint(std({ roughness: 1, specularIntensity: 0, transparent: true, depthWrite: false })),
    clip: std({ color: '#f0dc7c', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    // matcha, easel, paint
    glass: std({ color: '#f4fbf6', roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03 }), matcha: std({ map: T(raw.matcha), roughness: 0.3, clearcoat: 0.5 }),
    ice: std({ color: '#dfeadd', roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.55 }), rimWhite: std({ color: '#f2f4f0', roughness: 0.25, clearcoat: 0.5 }), straw: std({ color: '#1d4c93', roughness: 0.4, clearcoat: 0.3 }),
    wood: std({ ...pair(raw.wood), normalScale: ns(0.4), roughness: 0.6 }), canvas: std({ color: '#f6f2e8', roughness: 0.95 }), picture: std({ map: painter.map, roughness: 0.7 }), painter,
    bristle: std({ color: '#f58fce', roughness: 0.6 }), ...Object.fromEntries(['#f58fce', '#ffd24d', '#6f9a3c', '#fbf7e6', '#1d4c93', '#17101a'].map((c, i) => ['paint' + i, std({ color: c, roughness: 0.25, clearcoat: 0.6 })])),
  }
  // parts that move on their own bones keep unbent copies
  for (const k of ['tweed', 'lining', 'hole', 'button']) all[k + 'Free'] = all[k].clone()
  for (const [list, hem] of [[CLOTH, true], [WORN, false]]) { const depth = bendy(new THREE.MeshDepthMaterial(), true, hem); for (const k of list) bendy(all[k], true, hem).userData.depth = depth }
  for (const [k, m] of Object.entries(all)) if (m.isMaterial && k !== 'hairCore' && !m.userData.depth && !Object.hasOwn(m, 'onBeforeCompile')) bendy(m, false, false)
  return all
}
