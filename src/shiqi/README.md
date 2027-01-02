# SHIQI Morning C, in 3D

React Three Fiber prototype. Every mesh and texture is generated in code; only the two sticky notes and the loading picture are images.

    npm install
    npm run dev

Open the page with `?embed` to see her inside a scrolling page, and `?q=low` for the phone version.

## Put her in your portfolio

1. Copy the `src/shiqi` folder into your project.
2. `npm install three @react-three/fiber` (fiber 9 needs React 19; on React 18 use `@react-three/fiber@8`, untested here).
3. Use it like any component:

```jsx
import Shiqi from './shiqi'

<Shiqi style={{ maxWidth: 560 }} />
```

She shows a still picture at once, loads the 3D version when she is about to scroll into view, and stops drawing when she is off screen. Her background is see-through.

### What she does

Left alone she stands and breathes, and about every 15 seconds she waves, has a stretch (bag down, bag back up) or bops to her headphones. Set `state` to have her drink an iced matcha or paint, for example while a word is hovered:

```jsx
const [state, setState] = useState('idle')
const does = (s) => ({ onPointerEnter: () => setState(s), onPointerLeave: () => setState('idle'), onFocus: () => setState(s), onBlur: () => setState('idle'), tabIndex: 0 })

<p>I run on <span {...does('matcha')}>matcha</span> and I love <span {...does('painting')}>painting</span>.</p>
<Shiqi state={state} style={{ maxWidth: 560 }} />
```

While she is only standing there, her eyes follow a mouse that is over her, and her head turns a little after them. When it leaves she looks back at the viewer. Touch and reduced motion leave this out. The limits are `HEAD` in `lib/act.js`.

The camera joins in: it glides to a 3/4 view if she is facing front, or to the front if someone has turned her, and back again afterwards. Dragging always wins. The angles are `ANGLE` in `lib/motion.js`.

Switch at any moment: she carries on from whatever pose she is in. The painting picks up where she left off until it is finished. People who ask their device for reduced motion get a still pose of each state.

| Prop | What it does |
| --- | --- |
| `className`, `style` | Size her box. Default: full width, 3:4 |
| `state` | `idle` (default), `matcha` or `painting` |
| `animate` | `false` keeps her posed and still |
| `quality` | `auto` (default), `high` or `low` |
| `immersive` | Takes over the scroll wheel and touch scrolling. Only for a page that is nothing but her |
| `onZoom`, `onTouch` | Called when the view moves in close or back out, and when someone drags |

One per page: her motion is shared. After changing her look, retake `img/poster.webp` (the still picture) at 3:4 with a transparent background.

## Controls

- Drag: turn and tilt. Pinch, or Ctrl/Cmd + scroll: zoom. Double-click: zoom in, again to reset. Right-drag or Shift-drag: pan.
- With her focused: arrow keys turn and tilt, + and - zoom, 0 resets, Space swings the charms. Clicking the bag does too.

| File in `src/shiqi` | What it holds |
| --- | --- |
| `Shiqi.jsx` | The component: still picture, lazy loading, recovery |
| `Scene.jsx`, `Stage.jsx` | Canvas, lights, shadows, progressive renderer |
| `controls.js`, `quality.js` | Input; phone and desktop settings |
| `lib/act.js` | Her acting: poses, faces, timing. `GAP` is the seconds between idle moves |
| `lib/arm.js`, `parts/Rig.jsx` | Skeleton: arms, fingers, and what hangs off them |
| `lib/strokes.js`, `painter.js` | The picture she paints, stroke by stroke |
| `build/` | Builds every shape and texture in background workers |
| `parts/*.geo.js` | Shapes: head, hair, clothes, bag, easel, matcha |
| `parts/*.jsx` | Where the shapes go and how they move |
| `lib/face.js`, `eyeShape.js` | Head sculpt, skin tones, eyes, smile |
| `lib/materials.js`, `textures.js` | Surfaces: tweed, leather, knit, silk |
| `img/` | Still picture and the two sticky notes |
