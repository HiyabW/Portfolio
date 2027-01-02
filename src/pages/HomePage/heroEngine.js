/* eslint-disable no-loop-func -- the loops build one handler per project, on purpose */
// The home page's moving parts: the opening, and a fan of project clips that turns into a
// carousel behind liquid glass as the page scrolls. Drawn in one WebGL2 shader.
// React renders the words; mountHero brings them to life and returns a way to stop.

import { ownScroll } from '../../components/NavBar/useAway';

// ---------- Feel: the numbers worth playing with ----------
const MORPH = 0.95; // screens of scrolling for fan -> carousel
const STEP = 0.55; // screens of scrolling per project
const BEND = 0.2; // how far the glass flares the cards at the screen edge
const REFRACT = 0.36; // how far the glass pulls the picture sideways
const DISPERSE = 0.03; // colour fringing in the glass
const RIPPLE = 16; // px of wobble while the cards change shape

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const inOut = t => (t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4);
const wait = ms => new Promise(r => setTimeout(r, ms));
const make = (tag, text) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  return e;
};

let played = false; // the opening plays once per visit

/**
 * home      the .home element
 * projects  [{ name, skills, alsoUses, img, video, glow }], in the same order as the rendered articles
 * start     'projects' or a scroll position to begin there; leave out to begin at the top
 * opening   whether the opening animation may play
 */
export function mountHero(home, { projects: list, start, opening: mayOpen }) {
  const projects = list.map(p => ({ ...p })),
    N = projects.length,
    $ = q => home.querySelector(q);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = home,
    track = $('.homeTrack'),
    stage = $('.homeStage'),
    bar = $('.homeBar'),
    introBox = $('.homeIntro');
  let pick = null; // the technology being pointed at in the intro
  const turnTo = i => ((i % N) + N) % N; // any whole number -> a project, going round
  const wrap = v => ((((v + N / 2) % N) + N) % N) - N / 2;

  // Everything that has to be undone when the page is left
  let dead = false;
  const undo = [],
    gone = new AbortController();
  const listen = (on, type, fn, opts) => on.addEventListener(type, fn, { ...opts, signal: gone.signal });
  const api = {
    toProjects: () => $('.homeList').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }),
    toTop: () => window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }),
    copyCard: () => null,
    stop() {
      dead = true;
      gone.abort();
      for (const f of undo) f();
      for (const p of projects)
        if (p.el) {
          p.el.pause();
          p.el.removeAttribute('src');
          p.el.load();
          p.el.remove();
        }
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
      root.classList.remove('loading', 'opening', 'hushed', 'play', 'arrive', 'flat');
      document.documentElement.classList.remove('home-locked');
      if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'auto';
    },
  };

  const canvas = make('canvas');
  canvas.className = 'homeCanvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);
  home.querySelectorAll('.homeInfo article').forEach((e, i) => {
    projects[i].info = e;
  });
  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  if (start === undefined) window.scrollTo(0, 0);
  root.classList.add('loading');
  if (mayOpen && !played && !calm) {
    root.classList.add('opening', 'hushed');
    document.documentElement.classList.add('home-locked');
  }

  // ---------- Tech stack ----------
  // Pointing at a technology lights up the projects that use it.
  const said = $('.said');
  for (const e of said.querySelectorAll('button')) {
    const t = e.textContent,
      uses = projects.map(p => p.skills.includes(t) || !!p.alsoUses?.includes(t));
    const on = () => {
      pick = uses;
      said.classList.add('picking');
      for (const o of said.querySelectorAll('.on')) o.classList.remove('on');
      e.classList.add('on');
    };
    const off = () => {
      if (pick === uses) {
        pick = null;
        said.classList.remove('picking');
      }
      e.classList.remove('on');
    };
    listen(e, 'pointerenter', on);
    listen(e, 'pointerleave', ev => {
      if (ev.pointerType === 'mouse') off();
    });
    listen(e, 'focus', on);
    listen(e, 'blur', off);
    listen(e, 'click', on);
  }
  listen(window, 'pointerdown', e => {
    if (!e.target.closest?.('.said button')) {
      pick = null;
      said.classList.remove('picking');
      said.querySelector('.on')?.classList.remove('on');
    }
  });

  // ---------- Opening ----------
  // Name rises in the centre (0.1s), it makes room (0.6s), the drawing pops up with a peace sign (0.85s),
  // the name glides to its place as she straightens up (1.9s), then the text and cards arrive (2.45s). Resolves when it is time for the cards.
  async function opening() {
    const name = $('.homeName');
    if (!root.classList.contains('opening')) return;
    await Promise.race([
      Promise.all([
        document.fonts?.load('italic 400 48px "Instrument Serif"'),
        ...[...name.querySelectorAll('img')].map(i => i.decode().catch(() => {})),
      ]),
      wait(900),
    ]).catch(() => {});
    const aim = () => {
      const at = $('.homeIntro').getBoundingClientRect().top + name.offsetTop;
      name.style.setProperty('--y', window.innerHeight / 2 - at - name.offsetHeight / 2 + 'px');
    };
    if (dead) return;
    aim();
    listen(window, 'resize', aim);
    root.classList.add('play');
    await wait(1900);
    if (dead) return;
    played = true;
    name.classList.add('glide');
    root.classList.remove('opening');
    window.removeEventListener('resize', aim);
    await wait(550);
    if (dead) return;
    // Bring the text in line by line, then put the plain paragraphs back
    const paras = [...home.querySelectorAll('.homeIntro p')];
    let i = 0;
    for (const p of paras) {
      const text = p.textContent,
        words = text.split(' ').map(w => make('span', w + ' '));
      p.replaceChildren(...words);
      const lines = [];
      let y = null;
      for (const w of words) {
        const t = w.offsetTop;
        if (t !== y) lines.push('');
        y = t;
        lines[lines.length - 1] += w.textContent;
      }
      p.replaceChildren(
        ...lines.map(l => {
          const o = make('span'),
            n = make('span', l.trim());
          o.className = 'line';
          n.style.setProperty('--i', i++);
          o.append(n);
          return o;
        }),
      );
      const plain = () => {
        p.textContent = text;
      };
      undo.push(plain);
      wait(1600).then(plain);
    }
    root.classList.remove('hushed');
    document.documentElement.classList.remove('home-locked');
    root.classList.add('arrive');
    wait(1600).then(() => {
      root.classList.remove('arrive', 'play');
      name.classList.remove('glide');
    });
  }
  const opened = opening().catch(e => {
    console.error(e);
    root.classList.remove('opening', 'hushed', 'play');
    document.documentElement.classList.remove('home-locked');
  });

  // ---------- WebGL ----------
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  const order = [...Array(N).keys()].sort((a, b) => Math.abs(wrap(b)) - Math.abs(wrap(a)) || a - b); // first project painted on top

  const vs = `#version 300 es
  in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
  const fs = `#version 300 es
  precision highp float;
  uniform vec2 uRes; uniform float uDpr, uLens, uRipple, uTime, uLine, uPitch, uShift;
  uniform vec2 uMid;              // centre of the strip, px
  uniform vec2 uHalf;             // half size of a settled card, px
  uniform vec4 uBox[${N}];        // centre xy, half size
  uniform vec4 uRot[${N}];        // cos, sin, radius, light (fades to the page colour)
  uniform sampler2D uTex[${N}];

  out vec4 o;
  uniform vec2 uGrid;             // background grid: cell size in px, strength
  uniform vec4 uGlow;              // colour of the project in front, strength
  uniform vec3 uBg, uHair;         // page and hairline colours, read from the stylesheet
  const float ASPECT = 1.25;      // every media file is 5:4

  void card(inout vec3 c, vec2 p, vec4 b, vec4 r, sampler2D t){
    vec2 q = p - b.xy; q = vec2(r.x*q.x + r.y*q.y, -r.y*q.x + r.x*q.y);
    vec2 e = abs(q) - b.zw + r.z;
    float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - r.z;
    float k = clamp(.5 - d / max(fwidth(d), .0001), 0., 1.);
    if (k <= 0.) return;
    float w = b.z / b.w;          // crop like object-fit: cover
    vec2 uv = q / (2. * b.zw) * (w > ASPECT ? vec2(1., ASPECT / w) : vec2(w / ASPECT, 1.)) + .5;
    float lod = max(log2(float(textureSize(t, 0).x) / (2. * max(b.z, b.w * ASPECT) * uDpr)) - .35, 0.); // a touch under, for crisper text
    c = mix(c, mix(uBg, textureLod(t, uv, lod).rgb, r.w), k);
  }
  vec3 scene(vec2 p){
    vec3 c = uBg;
    if (uGlow.a > 0.) {           // the project's colour, airbrushed onto the page around its card
      vec2 m = (p - uMid) / vec2(uHalf.x * 2.3, uHalf.y * 2.1);
      float fall = exp(-dot(m, m) * 2.2), noise = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
      c = mix(c, uGlow.rgb, uGlow.a * fall) + noise / 255.;
    }
    {                             // soft grid, airbrushed away towards the edges and corners
      vec2 m = p - .5 * uRes, g = abs(mod(m, uGrid.x) - .5 * uGrid.x), n = abs(m) / (.5 * uRes);
      vec2 w = max(fwidth(p), vec2(.5));
      float line = max(clamp(1. - g.x / w.x, 0., 1.), clamp(1. - g.y / w.y, 0., 1.));
      float far = pow(pow(n.x, 3.) + pow(n.y, 3.), 1. / 3.) + .07 * sin(m.x * .006 + 1.) * sin(m.y * .009);
      c = mix(c, uHair, line * uGrid.y * (1. - smoothstep(.45, 1., far)));
    }
    if (uLine > 0.) {             // hairline between cards
      float g = abs(mod(p.x - uMid.x + uShift, uPitch) - .5 * uPitch);
      float y = abs(p.y - uMid.y) - uHalf.y - 16.;
      c = mix(c, uHair, clamp(1. - g / max(fwidth(p.x), .5), 0., 1.) * clamp(.5 - y, 0., 1.) * uLine);
    }
    ${order.map(i => `card(c, p, uBox[${i}], uRot[${i}], uTex[${i}]);`).join('\n  ')}
    return c;
  }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
    float hw = uRes.x * .5;
    // The glass is flat in the middle and curls like a quarter circle at each side
    float x = (p.x - hw) / hw, t = clamp((abs(x) - .62) / .38, 0., 1.);
    float h = (1. - sqrt(max(1. - t * t, 0.))) * uLens;
    float v = (p.y - uMid.y) / uHalf.y;
    float pull = h * hw * ${REFRACT.toFixed(3)} * (1. - .55 * min(v * v, 1.4)) * sign(x);
    vec2 s = vec2(p.x, uMid.y + (p.y - uMid.y) / (1. + ${BEND.toFixed(3)} * h));
    s += uRipple * vec2(sin(p.y * .011 + uTime * 1.7), .7 * sin(p.x * .008 - uTime * 1.3));
    float spread = ${DISPERSE.toFixed(3)};
    vec3 c = scene(s - vec2(pull, 0.));
    // No early branch here: fwidth needs every pixel to take the same path
    vec3 red = scene(s - vec2(pull * (1. - spread), 0.)), blue = scene(s - vec2(pull * (1. + spread), 0.));
    c = vec3(red.r, c.g, blue.b);
    o = vec4(c, 1.);
  }`;

  function program() {
    const g = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(g, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(g);
    return g;
  }

  function flat() {
    root.classList.remove('loading');
    root.classList.add('flat');
  }

  if (!gl) flat();
  else
    try {
      run();
    } catch (e) {
      console.error(e);
      flat();
    }

  function run() {
    const u = {};
    function setup() {
      const g = program();
      gl.useProgram(g);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.bindAttribLocation(g, 0, 'a');
      gl.linkProgram(g);
      gl.useProgram(g);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      for (const n of [
        'uRes',
        'uDpr',
        'uLens',
        'uRipple',
        'uTime',
        'uLine',
        'uPitch',
        'uShift',
        'uMid',
        'uHalf',
        'uBox',
        'uRot',
        'uTex',
        'uBg',
        'uHair',
        'uGrid',
        'uGlow',
      ])
        u[n] = gl.getUniformLocation(g, n);
      gl.uniform1iv(
        u.uTex,
        projects.map((_, i) => i),
      );
      projects.forEach((p, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([205, 205, 210, 255]));
        for (const [k, v] of [
          ['MIN_FILTER', 'LINEAR_MIPMAP_LINEAR'],
          ['MAG_FILTER', 'LINEAR'],
          ['WRAP_S', 'CLAMP_TO_EDGE'],
          ['WRAP_T', 'CLAMP_TO_EDGE'],
        ])
          gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
        gl.generateMipmap(gl.TEXTURE_2D);
        if (p.still) upload(i, p.still);
      });
    }
    function upload(i, src) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    setup();
    listen(canvas, 'webglcontextlost', e => e.preventDefault());
    listen(canvas, 'webglcontextrestored', setup);

    // Light or dark follows the device, live
    const device = matchMedia('(prefers-color-scheme: dark)');
    let paint = {};
    function theme() {
      const css = getComputedStyle(document.documentElement);
      const rgb = v => {
        const e = make('i');
        e.style.color = `var(${v})`;
        stage.append(e);
        const c = getComputedStyle(e)
          .color.match(/[\d.]+/g)
          .slice(0, 3)
          .map(n => n / 255);
        e.remove();
        return c;
      };
      paint = { bg: rgb('--bg'), hair: rgb('--hair'), grid: +css.getPropertyValue('--grid'), glow: +css.getPropertyValue('--glow') };
    }
    theme();
    listen(device, 'change', theme);

    // Posters first, then the clips take over as their frames arrive
    const ready = projects.map(
      (p, i) =>
        new Promise(done => {
          const im = new Image();
          im.onload = () => {
            if (dead) return;
            p.still = im;
            if (!p.el || p.el.readyState < 2) upload(i, im);
            done();
          };
          im.onerror = done;
          im.src = p.img;
          if (!p.video || calm) return;
          const v = (p.el = document.createElement('video'));
          Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', src: p.video });
          v.style.cssText = 'position:absolute;width:2px;height:2px;opacity:0;pointer-events:none';
          v.setAttribute('aria-hidden', 'true');
          v.tabIndex = -1;
          stage.prepend(v);
          if (v.requestVideoFrameCallback) {
            const f = () => {
              if (dead) return;
              p.fresh = true;
              v.requestVideoFrameCallback(f);
            };
            v.requestVideoFrameCallback(f);
          }
        }),
    );

    let morph = 0,
      pos = 0,
      speed = 0,
      active = -1,
      born = 0,
      last = 0,
      visible = true,
      slow = 0,
      idle = 0;

    // ---------- Layout ----------
    const menuEnd = () => (W <= 520 ? 58 : 74); // bottom edge of the glass dock, which is shorter on phones
    let stale = true, // the canvas needs a new size
      quality = 2,
      GAP,
      W,
      H, // the stage, which scrolling is measured in
      seenH, // the part of it that the browser's bars leave in view, which the cards and words have to fit
      low = { w: 0, h: 0 }, // the shortest window so far at this width
      D,
      half,
      mid,
      pitch,
      fan;
    // Safari on iPhone can report the whole screen as 100svh while its bars cover a fifth of it. So on touch screens
    // the window's own height counts too: the shortest seen, as the bars come and go with scrolling.
    function inView() {
      if (!matchMedia('(pointer: coarse)').matches) return H;
      if (low.w !== W) low = { w: W, h: Infinity };
      if (!(window.visualViewport?.scale > 1.01)) low.h = Math.min(low.h, window.innerHeight, window.visualViewport?.height ?? Infinity);
      const h = Math.min(H, low.h),
        tab = window.navigator.standalone === false; // a browser tab on an iPhone or iPad, which never has the whole screen
      return tab && W < 620 && h > window.screen.height * 0.9 ? window.screen.height * 0.8 : h;
    }
    function layout() {
      W = stage.clientWidth;
      H = stage.clientHeight;
      seenH = inView();
      D = Math.min(devicePixelRatio || 1, quality);
      stale = true;
      const phone = W < 620,
        tall = W < 860;
      const words = bar.offsetHeight,
        head = clamp(seenH * 0.12, 92, 108),
        room = seenH - head - words - (GAP = clamp(seenH * 0.055, phone ? 18 : 30, 52)) - clamp(seenH * 0.05, phone ? 14 : 24, 48);
      let w = W * (phone ? 0.6 : 0.48),
        h = Math.max(phone ? 120 : 160, Math.min(room, w * (phone ? 1.6 : tall ? 1.3 : 0.8)));
      w = Math.min(w, h * 1.5);
      half = { x: w / 2, y: h / 2 };
      pitch = w * 1.15;
      mid = { x: W / 2, y: menuEnd() + (seenH - menuEnd() - h - GAP - words) / 2 + h / 2 }; // picture and words centred below the menu
      const span = Math.min(W - (phone ? 8 : 2 * clamp(W * 0.07, 20, 100)), 1240),
        gap = span / (tall ? N : Math.max(N, 5.8)); // a few cards stay small and only peek in, so the intro keeps its space
      fan = { gap, w: gap * 1.09, h: gap * (phone ? 1.9 : 1.2) };
      fan.top = seenH - (tall ? fan.h * 0.84 : Math.min(fan.h * 0.84, span * 0.142));
      stage.style.setProperty('--fan', fan.top - fan.h * 0.05 + 'px');
      track.style.height = H * (1 + MORPH + STEP * (N - 1) + 0.25) + 'px';
    }
    const sized = new ResizeObserver(layout);
    sized.observe(stage);
    sized.observe(bar); // the words can wrap differently once their font is in
    listen(window, 'resize', () => {
      if (inView() !== seenH) layout();
    });
    undo.push(() => sized.disconnect());
    layout();
    document.fonts?.load('400 48px "Libre Franklin"').then(
      () => dead || layout(),
      () => {},
    );
    listen(canvas, 'webglcontextrestored', layout);

    // ---------- Scroll, drag, keys ----------
    const top = () => track.getBoundingClientRect().top + window.scrollY;
    const yOf = i => top() + H * (MORPH + STEP * i) + 1;
    // Past either end the strip carries on round: the page jumps to the other end unseen, and the strip takes one more step
    let over = 0;
    let bound = null; // the project a fan card was opened on: the strip opens there, not by way of the ones before it
    const go = (n, behavior = calm ? 'auto' : 'smooth') => {
      const i = turnTo(n);
      over = 0;
      bound = null;
      if (i !== n) {
        pos += i - n;
        behavior = 'auto';
      }
      ownScroll(behavior === 'auto' ? 120 : 900);
      window.scrollTo({ top: yOf(i), behavior });
    };
    const openAt = i => {
      go(i);
      if (calm) return;
      bound = i;
      idle = performance.now();
      // Unseen while the cards are still a fan. Later the strip eases over, the short way round.
      pos = morph < 0.16 ? i : i + wrap(pos - i);
    };
    // Scrolling by hand takes over
    for (const e of ['wheel', 'touchstart'])
      listen(
        window,
        e,
        () => {
          bound = null;
        },
        { passive: true },
      );
    listen($('.prev'), 'click', () => go(active - 1));
    listen($('.next'), 'click', () => go(active + 1));
    api.toProjects = () => go(0);
    // The card in front, as a plain element in the same place
    api.copyCard = () => {
      const p = projects[active],
        from = p?.el?.readyState > 1 ? p.el : p?.still;
      if (morph < 0.9 || !from) return null;
      const c = make('canvas'),
        g = c.getContext('2d'),
        w = half.x * 2,
        h = half.y * 2,
        fw = from.videoWidth || from.naturalWidth,
        fh = from.videoHeight || from.naturalHeight,
        k = Math.max(w / fw, h / fh);
      c.dataset.copy = 'card';
      c.width = w * D;
      c.height = h * D;
      g.scale(D, D);
      g.drawImage(from, (w - fw * k) / 2, (h - fh * k) / 2, fw * k, fh * k);
      c.style.cssText = `position:fixed;left:${mid.x - half.x}px;top:${mid.y - half.y + stage.getBoundingClientRect().top}px;width:${w}px;height:${h}px;border-radius:${clamp(half.x * 0.075, 14, 30)}px;pointer-events:none`;
      return c;
    };
    listen(window, 'keydown', e => {
      if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.metaKey || e.altKey || e.ctrlKey) return;
      e.preventDefault();
      const s = e.key === 'ArrowRight' ? 1 : -1;
      go(morph < 0.9 ? 0 : active + s);
    });
    // Sideways trackpad swipes move the strip too. No swipe is perfectly straight, so the way it sets off
    // holds until it has died down: a swipe to the footer must not turn into a step along the strip.
    let swipe = { x: 0, y: 0, at: -1e9, sideways: false };
    listen(
      stage,
      'wheel',
      e => {
        if (e.timeStamp - swipe.at > 160) swipe = { x: 0, y: 0, at: 0, sideways: false };
        if (swipe.x + swipe.y < 12) {
          swipe.x += Math.abs(e.deltaX);
          swipe.y += Math.abs(e.deltaY);
          swipe.sideways = swipe.x > swipe.y;
        }
        swipe.at = e.timeStamp;
        const leaving = stage.getBoundingClientRect().top < -1; // on the way to the footer
        if (!swipe.sideways || morph < 0.9 || leaving) return;
        e.preventDefault();
        const y = clamp(window.scrollY, yOf(0), yOf(N - 1)) + (e.deltaX * H * STEP) / pitch;
        const end = clamp(y, yOf(0), yOf(N - 1));
        over = y === end ? 0 : over + e.deltaX / pitch;
        if (Math.abs(over) > 0.3) return go(over > 0 ? N : -1);
        idle = performance.now();
        ownScroll(120);
        if (y === end) window.scrollTo({ top: end, behavior: 'auto' });
      },
      { passive: false },
    );
    let touching = false;
    listen(
      window,
      'scroll',
      () => {
        idle = Math.max(idle, performance.now());
      },
      { passive: true },
    );
    for (const [e, v] of [
      ['touchstart', true],
      ['touchend', false],
      ['touchcancel', false],
    ])
      listen(
        window,
        e,
        () => {
          touching = v;
          idle = performance.now();
        },
        { passive: true },
      );
    let drag = null,
      mouse = null;
    // The project whose card is drawn on top at a point, or -1
    const cardAt = (x, clientY) => {
      const y = clientY - stage.getBoundingClientRect().top;
      for (let k = N - 1; k >= 0; k--) {
        const i = order[k],
          [cx, cy, w, h] = box.subarray(i * 4, i * 4 + 4),
          [cos, sin] = rot.subarray(i * 4, i * 4 + 2),
          dx = x - cx,
          dy = y - cy;
        if (Math.abs(cos * dx + sin * dy) < w && Math.abs(cos * dy - sin * dx) < h) return i;
      }
      return -1;
    };
    // What the mouse can do where it is: open a card of the fan, or grab the strip. Nothing anywhere else.
    const cursorAt = (x, clientY) => {
      const y = clientY - stage.getBoundingClientRect().top;
      if (morph >= 0.9) return Math.abs(y - mid.y) < half.y ? 'grab' : '';
      return cardAt(x, clientY) < 0 ? '' : 'pointer';
    };
    listen(window, 'pointermove', e => {
      mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
    });
    listen(canvas, 'pointerdown', e => {
      if (e.button === 0 && (e.pointerType !== 'mouse' || cursorAt(e.clientX, e.clientY))) {
        drag = { x: e.clientX, y: e.clientY, from: Math.round(pos), moved: 0, off: 0, card: cardAt(e.clientX, e.clientY) };
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {}
      }
    });
    listen(canvas, 'pointermove', e => {
      if (!drag || morph < 0.9) return;
      const dx = e.clientX - drag.x;
      drag.moved = Math.max(drag.moved, Math.abs(dx));
      if (drag.moved > 5) {
        drag.off = -dx / pitch;
      }
    });
    const drop = e => {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (e.type === 'pointercancel') return; // the finger is scrolling the page instead
      if (d.moved > 5) {
        const n = Math.abs(d.off) > 0.12 ? d.from + Math.sign(d.off) * Math.max(1, Math.round(Math.abs(d.off))) : d.from;
        go(n, 'auto');
        return;
      }
      if (e.type !== 'pointerup' || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
      if (morph < 0.9) return openAt(Math.max(d.card, 0));
      const o = Math.round((e.clientX - W / 2) / pitch);
      if (o) go(active + o);
      else projects[active].info.querySelector('a')?.click();
    };
    listen(canvas, 'pointerup', drop);
    listen(canvas, 'pointercancel', drop);

    // ---------- Frame ----------
    let turn = 0;
    const glows = projects.map(p => [1, 3, 5].map(i => parseInt(p.glow.slice(i, i + 2), 16) / 255));
    const light = new Array(N).fill(0),
      box = new Float32Array(N * 4),
      rot = new Float32Array(N * 4);
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      for (const p of projects)
        if (p.el) {
          p.near = undefined;
          if (!visible) p.el.pause();
        }
    });
    seen.observe(stage);
    undo.push(() => seen.disconnect());

    function frame(now) {
      if (dead) return;
      requestAnimationFrame(frame);
      if (!visible || gl.isContextLost()) return;
      // A new size wipes the canvas to black, so it waits until just before something is drawn
      if (stale) {
        stale = false;
        canvas.width = Math.round(W * D);
        canvas.height = Math.round(H * D);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      const dt = Math.min((now - last) / 1000, 0.05) || 0;
      last = now;
      const s = Math.max(0, -track.getBoundingClientRect().top) / H;

      // Scroll is the target; the strip eases after it, resting on each project
      const goalM = clamp(s / MORPH),
        raw = clamp((s - MORPH) / STEP, 0, N - 1),
        i0 = Math.floor(raw);
      if (bound !== null && (Math.abs(raw - bound) < 0.02 || now - idle > 450)) bound = null;
      const goalP = drag && drag.moved > 5 ? drag.from + drag.off : bound !== null ? bound : i0 + inOut(raw - i0) + over;
      if (over && now - idle > 450) over = 0;
      const was = pos;
      morph = calm ? goalM : mix(morph, goalM, 1 - Math.exp(-dt * 11));
      pos = calm ? Math.round(goalP) : mix(pos, goalP, 1 - Math.exp(-dt * (drag ? 18 : 7.5)));
      if (Math.abs(morph - goalM) < 0.0004) morph = goalM;
      speed = mix(speed, dt ? Math.abs(pos - was) / dt : 0, 1 - Math.exp(-dt * 8));
      const intro = born ? (calm || arrived ? 1 : (now - born) / 1000) : 0;

      for (let i = 0; i < N; i++) {
        const slot = wrap(i) + (N % 2 ? 0 : 0.5); // place in the fan: first project just right of centre
        const edge = slot / (N / 2 - 0.5); // -1 .. 1
        const o = wrap(i - pos); // place in the strip, endless in both directions
        const grow = smooth(0, 1, morph),
          slide = smooth(0.16, 1, morph);
        const fy = fan.top + fan.h / 2 - Math.abs(edge) ** 2 * fan.w * 0.2;
        const rise = 1 - (1 - clamp((intro - 0.1 - Math.abs(edge) * 0.18) / 0.95)) ** 4;
        const a = (mix(-edge * 6, 0, grow) * Math.PI) / 180;
        light[i] = mix(light[i], pick ? (pick[i] ? 1 : -1) : 0, 1 - Math.exp(-dt * 9));
        const near = 1 - grow,
          up = Math.max(light[i], 0) * near,
          dim = Math.max(-light[i], 0) * near;
        box.set(
          [
            mix(W / 2 + slot * fan.gap, mid.x + o * pitch, slide),
            mix(fy, mid.y, grow) + (1 - rise) * Math.max(H * 0.35, fan.h * 1.3) - up * fan.h * 0.13,
            mix(fan.w / 2, half.x, grow),
            mix(fan.h / 2, half.y, grow),
          ],
          i * 4,
        );
        rot.set([Math.cos(a), Math.sin(a), mix(W < 620 ? 4 : 8, clamp(half.x * 0.075, 14, 30), grow), 1 - dim * 0.8], i * 4);
        const p = projects[i];
        if (p.el) {
          const near = Math.abs(box[i * 4] - W / 2) < W / 2 + box[i * 4 + 2];
          if (near !== p.near) {
            p.near = near;
            near ? p.el.play().catch(() => {}) : p.el.pause();
          }
        }
      }
      for (let k = 0, sent = 0; k < N && sent < 3; k++) {
        // at most three new video frames per screen frame, in turn
        const i = (turn + k) % N,
          p = projects[i];
        if (p.near && p.el.readyState > 1 && (p.fresh || !p.el.requestVideoFrameCallback)) {
          upload(i, p.el);
          p.fresh = false;
          sent++;
          if (sent === 3) turn = i + 1;
        }
      }
      // Every frame, because the page also scrolls under a mouse that stays still
      const cursor = drag?.moved > 5 ? 'grabbing' : mouse ? cursorAt(mouse.x, mouse.y) : '';
      if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
      const settled = smooth(0.86, 1, morph);
      gl.uniform3fv(u.uBg, paint.bg);
      gl.uniform3fv(u.uHair, paint.hair);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform2f(u.uGrid, W < 620 ? 26 : 32, paint.grid);
      gl.uniform1f(u.uDpr, D);
      gl.uniform1f(u.uTime, now / 1000);
      gl.uniform1f(u.uLens, smooth(0.25, 1, morph) * (1 + Math.min(speed * 0.06, 0.22)));
      gl.uniform1f(u.uRipple, calm ? 0 : RIPPLE * 4 * morph * (1 - morph));
      gl.uniform1f(u.uLine, settled);
      gl.uniform1f(u.uPitch, pitch);
      gl.uniform1f(u.uShift, pos * pitch);
      gl.uniform2f(u.uMid, mid.x, mid.y);
      gl.uniform2f(u.uHalf, half.x, half.y);
      const g0 = turnTo(Math.floor(pos)),
        g1 = turnTo(g0 + 1),
        gf = pos - Math.floor(pos);
      gl.uniform4f(u.uGlow, ...glows[g0].map((c, i) => mix(c, glows[g1][i], gf)), paint.glow * settled);
      gl.uniform4fv(u.uBox, box);
      gl.uniform4fv(u.uRot, rot);
      active = turnTo(Math.round(pos));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // ---------- Text ----------
      const gone = smooth(0.1, 0.62, morph);
      introBox.style.cssText = `opacity:${1 - gone};transform:translateY(${-morph * H * 0.42}px);filter:${gone ? `blur(${gone * 8}px)` : 'none'};visibility:${gone < 1 ? 'visible' : 'hidden'}`;
      bar.style.cssText = `visibility:${settled > 0 ? 'visible' : 'hidden'};opacity:${settled};transform:translate(-50%,${mid.y + half.y + GAP}px)`;
      projects.forEach((p, i) => {
        const d = wrap(i - pos),
          on = settled * (1 - smooth(0.08, 0.46, Math.abs(d)));
        p.info.style.cssText = `visibility:${on > 0 ? 'visible' : 'hidden'};opacity:${on};transform:translateX(${d * 90}px);filter:${on < 0.99 ? `blur(${(1 - on) * 6}px)` : 'none'}`;
      });

      // Come to rest on a project once scrolling stops, and drop resolution if the device can't keep up
      // (under 25 frames a second: browsers saving battery hold every page to 30)
      if (morph > 0.999 && !drag && !touching && raw < N - 1 && Math.abs(raw - Math.round(raw)) > 0.01 && now - idle > 220 && !calm) {
        idle = now + 900;
        go(Math.round(raw));
      }
      slow = mix(slow, dt, 0.04);
      if (slow > 0.04 && quality > 1 && now - born > 4000) {
        quality = Math.max(1, Math.min(D, quality) - 0.5);
        slow = 0;
        layout();
      }
    }
    if (start === 'projects') window.scrollTo(0, yOf(0));
    else if (typeof start === 'number') window.scrollTo(0, start);
    const arrived = window.scrollY > 0;
    if (arrived) {
      const s = Math.max(0, -track.getBoundingClientRect().top) / H;
      morph = clamp(s / MORPH);
      pos = Math.round(clamp((s - MORPH) / STEP, 0, N - 1));
    }
    requestAnimationFrame(frame);
    Promise.all([opened, Promise.race([Promise.all(ready), wait(2500)])]).then(() => {
      if (dead) return;
      born = performance.now();
      root.classList.remove('loading');
    });
  }

  return api;
}
