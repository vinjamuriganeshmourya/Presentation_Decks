import { useEffect, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { castSprite, ThreeStage, mat, mesh, CAST_IDLE, CAST_PRESETS, castClip, type CharacterConfig, type Pose, type StageKit, type Timeline, type Update } from '@/engine/three-stage'
import { buildSkin } from '@/decks/figures/cast/skins/config'
import type { Skin } from '@/decks/figures/cast/skins/types'
import { useHeld } from '@/engine/figkit'

/**
 * BUILDER H · SESSION 24 (Infrastructure as Code) ANALOGIES, real-time 3D on the engine's `@/engine/three-stage`, built
 * the way Session 22's h.tsx is (its helpers are copied below unchanged: maths, textures, the IK hands, the slide clock,
 * the forearms-in-front overlay): a perspective camera on a real place, Character Lab people from the engine's
 * `castSprite` at a fixed `px: 256` with no idle breathing, expressions keyed to the action, NO TEXT on either card, ONE
 * wall-clock loop per slide shared by both cards (the cards fade in once every person has a first frame, a tap pauses
 * both), every loop ending in the state it starts in (the reset takes the last 0.6 s), held frames (`?still`,
 * thumbnails) at HOLD. Dev only: `?ht=<seconds>` with `?still` holds a chosen loop time.
 *
 * SLIDE 8 · T01-AN (TR 1): "Builders who put up each house from memory end up with houses that differ in small ways,
 * but builders who follow one blueprint get identical houses every time: just as one IaC file builds every
 * environment the same way."
 *
 *   everyday: a building site, two plots       concept: a server room, two sides
 *   left       two builders hammer three houses   three mismatched racks, faded (built by hand)
 *              from memory: roof, windows, door
 *              differ house to house
 *   right      one builder holds the unrolled      one code file on a stand glows and feeds
 *              blueprint; three identical houses   three identical racks, one by one
 *   0.6-6.3    house i rises at B01[i] on both     rack i rises at B01[i] (a dot rides from the file)
 *   6.4-8.2    the left two scratch their heads,   all three racks run, lights in step
 *              the blueprint builder is pleased
 *   8.3-8.9    the houses clear to their plots     the racks clear
 *
 * SLIDE 19 · T06-AN (TR 6): "Cooking a dish by specifying the final taste and result lets the chef decide the steps,
 * while following a fixed recipe requires completing each step in order."
 *
 *   everyday: a restaurant kitchen              concept: the same kitchen, the second counter
 *   a diner holds up a photo card of the dish   a cook at a recipe stand of three cards, marked
 *   to the chef; the chef looks, thinks, picks  by dots (one, two, three) and a picture each
 *   ingredients his own way, cooks, plates      (knife, spoon, plate): chop, stir, plate, in order,
 *   the dish the card shows                     each card lit while its step runs, ticked when done
 *   both end with the same dish on the plate
 *
 * SLIDE 26 · T09-AN (TR 9): "A provider is like choosing which courier company handles a delivery: the address format
 * and pickup rules differ by company, exactly as the same resource type is created differently by each provider's
 * plugin."
 *
 *   everyday: a street with two courier counters  concept: one resource, two provider plugins
 *   left (orange livery): a grid label form and a  left (orange): a boxy plugin machine stacks the
 *   pickup slot, its van behind                    cube into its own shape, up into its cloud
 *   right (blue livery): a lined label form and a  right (blue): a round plugin machine spins the
 *   drop box, its van behind                       same cube into another shape, into its cloud
 *   the customer labels parcel one on the left
 *   form, posts it in the slot; picks up parcel
 *   two, labels it on the right form, drops it in
 *   the box; each van takes its parcel
 */

const W = 470
const H = 390
/* dev only: `?ht=<seconds>` (with `?still`) holds a chosen loop time, to check every phase from a screenshot */
const devHold = (d: number) => {
  if (typeof window === 'undefined') return d
  const v = Number(new URLSearchParams(window.location.search).get('ht'))
  return Number.isFinite(v) && v > 0 ? v : d
}

type V3 = [number, number, number]
const C = {
  brand: '#2D63FB',
  brandDark: '#0146C7',
  navy: '#1F2E63',
  ink: '#22304F',
  orange: '#FF8A3D',
  green: '#22C55E',
  greenDark: '#169C47',
  white: '#FFFFFF',
  gold: '#F2B33D',
  goldDark: '#C8891A',
  teal: '#14B8A6',
  tealDark: '#0E8C7F',
  blue: '#3B6FF0',
  blueDark: '#2449B8',
}

/* ------------------------------------------------------------------ small maths */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const sm = (v: number) => {
  const c = clamp01(v)
  return c * c * (3 - 2 * c)
}
const seg = (t: number, a: number, b: number) => sm((t - a) / (b - a))
/** 1 between b and c, easing up from a and down to d */
const hold = (t: number, a: number, b: number, c: number, d: number) => seg(t, a, b) * (1 - seg(t, c, d))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const mod = (t: number, l: number) => ((t % l) + l) % l
const TAU = Math.PI * 2
const DEG = Math.PI / 180
const v3 = (p: V3) => new THREE.Vector3(...p)
/** a quick pop: 0 -> overshoot -> 1 */
const pop = (t: number, a: number, d = 0.32) => {
  const k = clamp01((t - a) / d)
  if (k <= 0) return 0
  return 1 + Math.sin(k * Math.PI) * 0.22 * (1 - k * 0.4) - (1 - sm(k))
}

/* ------------------------------------------------------------------ textures (TEX_SS x logical size, 4K-sharp) */

const TEX_SS = 3
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = w * TEX_SS
  c.height = h * TEX_SS
  const g = c.getContext('2d')!
  g.scale(TEX_SS, TEX_SS)
  draw(g)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(repeat[0], repeat[1])
  }
  return t
}
/** a texture redrawn on demand (registers, rule lists): `paint(state)` repaints only when the state changes */
function liveTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, s: number) => void) {
  const c = document.createElement('canvas')
  c.width = w * TEX_SS
  c.height = h * TEX_SS
  const g = c.getContext('2d')!
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  let last = -1
  const paint = (s: number) => {
    if (s === last) return
    last = s
    g.setTransform(TEX_SS, 0, 0, TEX_SS, 0, 0)
    g.clearRect(0, 0, w, h)
    draw(g, s)
    t.needsUpdate = true
  }
  paint(0)
  return { tex: t, paint }
}
/** an official mark on a white rounded tile (the mark itself never moves) */
const markCache = new Map<string, THREE.CanvasTexture>()
function markTex(url: string, redraw: () => void, px = 384): THREE.CanvasTexture {
  const key = url + px
  const hit = markCache.get(key)
  if (hit && (hit.userData as { ok?: boolean }).ok) return hit
  const c = document.createElement('canvas')
  c.width = c.height = px
  const g0 = c.getContext('2d')!
  g0.fillStyle = '#FFFFFF'
  g0.beginPath()
  g0.roundRect(0, 0, px, px, px * 0.18)
  g0.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  const img = new Image()
  img.onload = () => {
    const pad = px * 0.13
    const r = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1
    const s = px - 2 * pad
    const dw = r >= 1 ? s : s * r
    const dh = r >= 1 ? s / r : s
    g0.drawImage(img, (px - dw) / 2, (px - dh) / 2, dw, dh)
    t.needsUpdate = true
    ;(t.userData as { ok?: boolean }).ok = true
    redraw()
  }
  img.src = url
  markCache.set(key, t)
  return t
}
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  g.fillStyle = fill
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.fill()
}
const tileTex = (base: string, line: string, n: number, repeat: [number, number]) =>
  canvasTex(
    128,
    128,
    (g) => {
      g.fillStyle = base
      g.fillRect(0, 0, 128, 128)
      g.strokeStyle = line
      g.lineWidth = 2
      const s = 128 / n
      for (let i = 0; i <= n; i++) {
        g.beginPath()
        g.moveTo(0, i * s)
        g.lineTo(128, i * s)
        g.moveTo(i * s, 0)
        g.lineTo(i * s, 128)
        g.stroke()
      }
    },
    repeat,
  )
const plankTex = (base: string, line: string, repeat: [number, number]) =>
  canvasTex(
    128,
    128,
    (g) => {
      g.fillStyle = base
      g.fillRect(0, 0, 128, 128)
      g.strokeStyle = line
      g.lineWidth = 2
      for (let i = 0; i <= 4; i++) {
        g.beginPath()
        g.moveTo(0, i * 32)
        g.lineTo(128, i * 32)
        g.stroke()
        const x = ((i * 53) % 128) + 10
        g.beginPath()
        g.moveTo(x, i * 32)
        g.lineTo(x, i * 32 + 32)
        g.stroke()
      }
    },
    repeat,
  )
/** a green tick badge (a symbol, not a word) */
const tickTex = () =>
  canvasTex(64, 64, (g) => {
    g.fillStyle = C.greenDark
    g.beginPath()
    g.arc(32, 33, 29, 0, TAU)
    g.fill()
    g.fillStyle = C.green
    g.beginPath()
    g.arc(32, 31, 28, 0, TAU)
    g.fill()
    g.strokeStyle = '#FFFFFF'
    g.lineWidth = 7
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(19, 32)
    g.lineTo(28, 41)
    g.lineTo(45, 22)
    g.stroke()
  })

/** a name, drawn as a shape (never letters): the same shape is the same name */
type Shape = 'star' | 'circle' | 'triangle' | 'square' | 'heart' | 'diamond'
const SHAPE_COL: Record<Shape, string> = { star: '#F2A93B', circle: '#2D63FB', triangle: '#14B8A6', square: '#8B5CF6', heart: '#E4578F', diamond: '#FF8A3D' }
function shapeGlyph(g: CanvasRenderingContext2D, s: Shape, cx: number, cy: number, r: number, color = SHAPE_COL[s]) {
  g.fillStyle = color
  g.beginPath()
  if (s === 'star') {
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU - Math.PI / 2
      const q = k % 2 ? r * 0.45 : r
      g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 1.0 + r * 0.06)
    }
  } else if (s === 'circle') {
    g.arc(cx, cy, r * 0.85, 0, TAU)
  } else if (s === 'triangle') {
    g.moveTo(cx, cy - r * 0.9)
    g.lineTo(cx + r * 0.95, cy + r * 0.72)
    g.lineTo(cx - r * 0.95, cy + r * 0.72)
  } else if (s === 'square') {
    g.roundRect(cx - r * 0.78, cy - r * 0.78, r * 1.56, r * 1.56, r * 0.18)
  } else if (s === 'heart') {
    g.moveTo(cx, cy + r * 0.85)
    g.bezierCurveTo(cx - r * 1.25, cy - r * 0.05, cx - r * 0.65, cy - r * 1.05, cx, cy - r * 0.38)
    g.bezierCurveTo(cx + r * 0.65, cy - r * 1.05, cx + r * 1.25, cy - r * 0.05, cx, cy + r * 0.85)
  } else {
    g.moveTo(cx, cy - r)
    g.lineTo(cx + r * 0.75, cy)
    g.lineTo(cx, cy + r)
    g.lineTo(cx - r * 0.75, cy)
  }
  g.closePath()
  g.fill()
}
/** a white name plate with its shape */
const plateTex = (s: Shape) =>
  canvasTex(96, 60, (g) => {
    rr(g, 0, 0, 96, 60, 10, '#FFFFFF')
    g.strokeStyle = '#C9D3E6'
    g.lineWidth = 3
    g.beginPath()
    g.roundRect(1.5, 1.5, 93, 57, 9)
    g.stroke()
    shapeGlyph(g, s, 48, 30, 21)
  })

/* ------------------------------------------------------------------ modelling helpers */

const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], pos: V3, r = 0) => {
  const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d)
  const o = new THREE.Mesh(geo, m)
  o.position.set(...pos)
  o.castShadow = true
  o.receiveShadow = true
  return o
}
const cyl = (rt: number, rb: number, h: number, m: THREE.Material, pos: V3, segs = 28) => mesh(new THREE.CylinderGeometry(rt, rb, h, segs), m, pos)
const sphere = (r: number, m: THREE.Material, pos: V3) => mesh(new THREE.SphereGeometry(r, 24, 16), m, pos)
const glowM = (color: string, base = '#FFFFFF', o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color: base, emissive: new THREE.Color(color), emissiveIntensity: 0, roughness: 0.45, ...o })
const flat = <T extends THREE.Object3D>(o: T) => {
  o.traverse((n) => ((n as THREE.Mesh).castShadow = false))
  return o
}
const basic = (map: THREE.Texture, o: Partial<THREE.MeshBasicMaterialParameters> = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true, ...o })
function picture(tex: THREE.Texture, w: number, h: number, pos: V3, o: Partial<THREE.MeshBasicMaterialParameters> = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(tex, o))
  m.position.set(...pos)
  return m
}
const haloTex = (color: string) =>
  canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, color)
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
  })
function halo(color: string, size: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: haloTex(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }))
  m.renderOrder = 4
  return m
}
const setOp = (m: THREE.Mesh, o: number) => ((m.material as THREE.MeshBasicMaterial).opacity = o)
function floorPlane(w: number, d: number, m: THREE.Material, pos: V3) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m)
  f.rotation.x = -Math.PI / 2
  f.position.set(...pos)
  f.receiveShadow = true
  return f
}
/** a badge plane (tick), always facing the camera, drawn over everything near it */
function badge(tex: THREE.Texture, size: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), basic(tex, { depthTest: false }))
  m.renderOrder = 9
  m.visible = false
  return m
}
const showBadge = (b: THREE.Mesh, k: number, camera: THREE.Camera) => {
  b.visible = k > 0.01
  b.scale.setScalar(Math.max(0.001, k))
  b.quaternion.copy(camera.quaternion)
}

function lights(scene: THREE.Scene, target: V3, key = 2.0, span = 6) {
  scene.add(new THREE.HemisphereLight(0xeaf1ff, 0xd9cbb5, 1.0))
  const k = new THREE.DirectionalLight(0xfff3e2, key)
  k.position.set(target[0] + 3, target[1] + 9, target[2] + 8)
  k.target.position.set(...target)
  k.castShadow = true
  k.shadow.mapSize.set(2048, 2048)
  k.shadow.camera.left = -span
  k.shadow.camera.right = span
  k.shadow.camera.top = span
  k.shadow.camera.bottom = -span
  k.shadow.bias = -0.0005
  k.shadow.radius = 4
  scene.add(k, k.target)
  const rim = new THREE.DirectionalLight(0xbcd2ff, 0.5)
  rim.position.set(target[0] - 7, target[1] + 5, target[2] - 6)
  scene.add(rim)
}
function setCam(camera: THREE.PerspectiveCamera, pos: V3, at: V3, fov: number) {
  camera.fov = fov
  camera.position.set(...pos)
  camera.lookAt(...at)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
}
/** a dotted path from a to b (rising by `lift` in the middle) that fills in as k goes 0 -> 1 */
function dotArc(scene: THREE.Scene, a: THREE.Vector3, b: THREE.Vector3, lift: number, color: string, n = 9, r = 0.016) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false })
  const geo = new THREE.SphereGeometry(r, 10, 8)
  const pts: THREE.Mesh[] = []
  const at = (k: number, out: THREE.Vector3) => {
    out.lerpVectors(a, b, k)
    out.y += Math.sin(k * Math.PI) * lift
    return out
  }
  for (let i = 1; i < n; i++) {
    const d = new THREE.Mesh(geo, m)
    at(i / n, d.position)
    d.visible = false
    scene.add(d)
    pts.push(d)
  }
  return {
    at,
    m,
    set: (k: number, o: number) => {
      m.opacity = o
      pts.forEach((d, i) => (d.visible = o > 0.01 && (i + 1) / n <= k + 1e-6))
    },
  }
}

/* ------------------------------------------------------------------ Character Lab people */

type Sprite = { object: THREE.Object3D; update: (t: number, camera: THREE.Camera) => void; ready: Promise<void> }
function faceAt(c: number, keys: [number, string][], loop: number): Pick<Timeline, 'expression' | 'prevExpression'> {
  let i = keys.length - 1
  for (let k = 0; k < keys.length; k++) if (keys[k][0] <= c) i = k
  const cur = keys[i]
  const curStart = cur[0] <= c ? cur[0] : cur[0] - loop
  const prev = keys[(i - 1 + keys.length) % keys.length]
  const prevStart = prev[0] <= curStart ? prev[0] : prev[0] - loop
  return { expression: castClip(cur[1], curStart, false), prevExpression: castClip(prev[1], prevStart, false) }
}
function to(p: Pose, ch: keyof Pose, v: number, w: number) {
  if (w > 0) (p as Record<string, number>)[ch] = lerp((p as Record<string, number>)[ch], v, clamp01(w))
}
const who = (base: CharacterConfig, o: { name: string; gender?: CharacterConfig['gender']; hair?: Partial<CharacterConfig['hair']>; face?: Partial<CharacterConfig['face']>; outfit?: Partial<CharacterConfig['outfit']>; accessories?: Partial<CharacterConfig['accessories']>; build?: Partial<CharacterConfig['build']>; skinTone?: CharacterConfig['skinTone'] }): CharacterConfig => ({
  ...base,
  name: o.name,
  gender: o.gender ?? base.gender,
  skinTone: o.skinTone ?? base.skinTone,
  hair: { ...base.hair, ...o.hair },
  face: { ...base.face, ...o.face },
  outfit: { ...base.outfit, ...o.outfit },
  accessories: { ...base.accessories, ...o.accessories },
  build: { ...base.build, ...o.build },
})
/* every person: frames at one fixed size (no re-sizing flicker) and no idle breathing (a still pose is one picture) */
const PX = 256
function person(o: { config: CharacterConfig; dress?: (s: Skin) => Skin; seed: number; faces: [number, string][]; pose: (p: Pose, c: number) => void; loop: number; height: number; frames: number; redraw: () => void; holdT: number }): Sprite {
  /* no blink in the half second around the held moment, so a ?still frame never shows closed eyes */
  const quiet = (c: number) => Math.abs(c - o.holdT) < 0.35
  return castSprite({
    config: o.config,
    dress: o.dress,
    loop: o.loop,
    frames: o.frames,
    height: o.height,
    wide: 40,
    px: PX,
    shadow: 0.2,
    onReady: o.redraw,
    timeline: (c) => ({ seed: o.seed, idle: { ...CAST_IDLE, saccades: false, sway: false, breath: false, blink: !quiet(c) }, life: 0, ...faceAt(c, o.faces, o.loop) }),
    pose: o.pose,
  })
}

/* role clothing, rig body frame 400 x 600 */
const BLAZER = (color: string, edge: string) => (
  <g data-part="blazer">
    <path d="M 150 212 L 186 210 L 200 300 L 172 360 L 150 360 Z" fill={color} stroke={edge} strokeWidth={2} strokeLinejoin="round" />
    <path d="M 250 212 L 214 210 L 200 300 L 228 360 L 250 360 Z" fill={color} stroke={edge} strokeWidth={2} strokeLinejoin="round" />
    <path d="M 186 210 L 176 246 L 192 258 Z M 214 210 L 224 246 L 208 258 Z" fill={edge} opacity={0.55} />
    <circle cx={204} cy={318} r={3.2} fill={edge} />
    <circle cx={204} cy={338} r={3.2} fill={edge} />
  </g>
)
/** a staff ID on a lanyard (invigilators, the receptionist) */
const LANYARD = (strap: string) => (
  <g data-part="lanyard">
    <path d="M 186 206 L 196 290 M 214 206 L 204 290" stroke={strap} strokeWidth={4} fill="none" strokeLinecap="round" />
    <rect x={184} y={288} width={32} height={40} rx={4} fill="#FFFFFF" stroke={strap} strokeWidth={2.5} />
    <circle cx={200} cy={302} r={6} fill={strap} opacity={0.65} />
    <rect x={190} y={312} width={20} height={4} rx={2} fill={strap} opacity={0.55} />
  </g>
)
/** a reception scarf and name badge */
const DESK_SCARF = (badgeCol: string, scarf: string) => (
  <g data-part="scarf">
    <path d="M 184 206 C 192 222 208 222 216 206 L 210 232 L 200 226 L 190 232 Z" fill={scarf} />
    <rect x={160} y={262} width={26} height={10} rx={2.5} fill={badgeCol} />
  </g>
)
/** a laptop bag on a strap (a visitor) */
const BAG = (strap: string, bag: string) => (
  <g data-part="bag">
    <path d="M 168 212 L 236 352" stroke={strap} strokeWidth={6} strokeLinecap="round" fill="none" />
    <rect x={222} y={344} width={40} height={32} rx={7} fill={bag} stroke={strap} strokeWidth={2.5} />
    <rect x={222} y={344} width={40} height={11} rx={5} fill={strap} opacity={0.6} />
  </g>
)
/** a school tie (students' uniform) */
const TIE = (col: string) => (
  <g data-part="tie">
    <path d="M 194 212 L 206 212 L 209 226 L 204 300 L 200 308 L 196 300 L 191 226 Z" fill={col} />
  </g>
)
const withTop = (part: ReactNode) => (k: Skin): Skin => ({ ...k, top: <>{k.top}{part}</> })
const withNeck = (part: ReactNode) => (k: Skin): Skin => ({ ...k, neckExtras: <>{k.neckExtras}{part}</> })
const both = (...fs: ((k: Skin) => Skin)[]) => (k: Skin): Skin => fs.reduce((a, f) => f(a), k)

/* ---- hands: forward kinematics in the rig's 400 x 600 frame (pivot 6 px inside the shoulder tip at y 205, upper arm
   95, forearm 99 to the grip; an angle is measured from hanging straight down, positive lifts away from the body, the
   forearm at shoulder minus elbow) and the inverse, so a hand lands on the thing it reaches for ---- */

type Pt = { x: number; y: number }
type Arm = { s: number; e: number }
const UA = 95
const FA = 99
function handPt(side: 'L' | 'R', sh: number, a: Arm): Pt {
  const sg = side === 'L' ? -1 : 1
  const px = 200 + sg * (sh - 6)
  const s = a.s * DEG
  const f = (a.s - a.e) * DEG
  return { x: px + sg * (Math.sin(s) * UA + Math.sin(f) * FA), y: 205 + Math.cos(s) * UA + Math.cos(f) * FA }
}
/** the arm angles that put this hand at rig point p: of the two elbow solutions, the one with the LOWER elbow */
function ik(side: 'L' | 'R', sh: number, p: Pt): Arm {
  const a = ik2(side, sh, p, false)
  const b = ik2(side, sh, p, true)
  return Math.cos(a.s * DEG) >= Math.cos(b.s * DEG) ? a : b
}
function ik2(side: 'L' | 'R', sh: number, p: Pt, down: boolean): Arm {
  const sg = side === 'L' ? -1 : 1
  const px = 200 + sg * (sh - 6)
  let dx = (p.x - px) * sg
  let dy = p.y - 205
  let d = Math.hypot(dx, dy)
  const max = UA + FA - 3
  if (d > max) {
    dx *= max / d
    dy *= max / d
    d = max
  }
  d = Math.max(d, 8)
  const phi = Math.atan2(dx, dy)
  const a = Math.acos(Math.min(1, Math.max(-1, (UA * UA + d * d - FA * FA) / (2 * UA * d))))
  const s = down ? phi - a : phi + a
  const f = Math.atan2(dx - Math.sin(s) * UA, dy - Math.cos(s) * UA)
  return { s: s / DEG, e: (s - f) / DEG }
}
const mixArm = (a: Arm, b: Arm, k: number): Arm => ({ s: lerp(a.s, b.s, k), e: lerp(a.e, b.e, k) })
function rigToWorld(p: Pt, h: number, root: THREE.Vector3, camera: THREE.Camera, out: THREE.Vector3) {
  const u = h / 0.93 / 600
  const cam = camera.position
  const phi = Math.atan2(cam.x - root.x, cam.z - root.z)
  const lx = (p.x - 200) * u
  out.set(root.x + Math.cos(phi) * lx, root.y + (600 - p.y) * u, root.z - Math.sin(phi) * lx)
  return out
}
/** the rig-frame point on a sprite (height `h`, at `root`, facing the camera) that the camera sees at world point `k` */
function worldToRig(k: THREE.Vector3, root: THREE.Vector3, h: number, camera: THREE.Camera): Pt {
  const cam = camera.position
  const phi = Math.atan2(cam.x - root.x, cam.z - root.z)
  const n = new THREE.Vector3(Math.sin(phi), 0, Math.cos(phi))
  const ray = k.clone().sub(cam)
  const t = n.dot(root.clone().sub(cam)) / n.dot(ray)
  const q = cam.clone().addScaledVector(ray, t)
  const u = h / 0.93 / 600
  const lx = Math.cos(phi) * (q.x - root.x) - Math.sin(phi) * (q.z - root.z)
  return { x: 200 + lx / u, y: 600 - (q.y - root.y) / u }
}
function towardCamera(p: THREE.Vector3, camera: THREE.Camera, d: number) {
  const v = camera.position.clone().sub(p).normalize()
  return p.addScaledVector(v, d)
}
/** the hand of the frame the sprite is showing, in the world (a prop in that hand goes here) */
function handWorld(side: 'L' | 'R', sh: number, arm: Arm, h: number, root: THREE.Vector3, camera: THREE.Camera, out: THREE.Vector3, near = 0.06) {
  rigToWorld(handPt(side, sh, arm), h, root, camera, out)
  return towardCamera(out, camera, near)
}
/** the loop time of the frame a sprite of F frames is showing at c (props in a hand follow the drawn frame) */
const frameT = (c: number, L: number, F: number) => (Math.floor((mod(c, L) / L) * F) % F) * (L / F)

function walkLegs(p: Pose, c: number, w: number, dir: number) {
  if (w <= 0) return
  const stride = Math.sin(c * Math.PI * 4.4)
  to(p, 'kneeL', Math.max(0, stride) * 0.55, w)
  to(p, 'kneeR', Math.max(0, -stride) * 0.55, w)
  to(p, 'headTurn', 0.4 * dir, w)
  to(p, 'lookX', 0.8 * dir, w)
}
const swing = (c: number, w: number) => w * 10 * Math.sin(c * Math.PI * 4.4)
const bob = (w: number, c: number) => w * Math.abs(Math.sin(c * Math.PI * 4.4)) * 0.03
const setArms = (p: Pose, l: Arm, r: Arm) => {
  p.shoulderL = l.s
  p.elbowL = l.e
  p.shoulderR = r.s
  p.elbowR = r.e
}
const talk = (p: Pose, c: number, w: number) => to(p, 'mouthOpen', 0.12 + 0.22 * Math.abs(Math.sin(c * 7.3)) * Math.abs(Math.sin(c * 2.1 + 1)), w)
const pointHand = (p: Pose, w: number, side: 'L' | 'R') => {
  to(p, `f${side}1` as keyof Pose, 0, w)
  for (const k of [2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 1, w)
  to(p, `t${side}` as keyof Pose, 0.6, w)
  to(p, `spread${side}` as keyof Pose, 0, w)
  to(p, `palm${side}` as keyof Pose, 0.2, w)
}
const openHand = (p: Pose, w: number, side: 'L' | 'R') => {
  for (const k of [1, 2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 0, w)
  to(p, `spread${side}` as keyof Pose, 0.6, w)
  to(p, `palm${side}` as keyof Pose, 1, w)
}
/** a person standing at a place: everything their props need */
type Body = { cfg: CharacterConfig; root: THREE.Vector3; h: number; sh: number }
const body = (cfg: CharacterConfig, root: V3, h: number): Body => ({ cfg, root: v3(root), h, sh: buildSkin(cfg).shoulderHalf })
/** arm angles that put this person's hand on a world point */
const reach = (b: Body, side: 'L' | 'R', k: THREE.Vector3, camera: THREE.Camera, dy = 0): Arm => {
  const p = worldToRig(k, b.root, b.h, camera)
  return ik(side, b.sh, { x: p.x, y: p.y + dy })
}
const REST: Arm = { s: 5, e: 8 }

/** shift a face-key list by `off` seconds round a loop of L (each person in a staggered queue has the same faces) */
function shiftKeys(keys: [number, string][], off: number, L: number): [number, string][] {
  return keys.map(([t, f]) => [mod(t + off, L), f] as [number, string]).sort((a, b) => a[0] - b[0])
}

/* role clothing, rig body frame 400 x 600 (head-local for the hats: skull centre 0,0) */
/** a hi-vis vest: two panels, two reflective bands */
const VEST = (
  <g data-part="vest">
    <path d="M 146 214 L 184 208 L 192 268 L 186 420 L 150 420 Z" fill="#D7EA3A" stroke="#A9BB22" strokeWidth={2.5} strokeLinejoin="round" />
    <path d="M 254 214 L 216 208 L 208 268 L 214 420 L 250 420 Z" fill="#D7EA3A" stroke="#A9BB22" strokeWidth={2.5} strokeLinejoin="round" />
    <path d="M 149 330 L 189 330 L 189 344 L 149 344 Z M 211 330 L 251 330 L 251 344 L 211 344 Z" fill="#E6EBF2" stroke="#B7C1CF" strokeWidth={1.5} />
    <path d="M 150 384 L 187 384 L 187 398 L 150 398 Z M 213 384 L 250 384 L 250 398 L 213 398 Z" fill="#E6EBF2" stroke="#B7C1CF" strokeWidth={1.5} />
  </g>
)
/** a hard hat: a dome with a ridge and a short brim all round */
const HARD_HAT = (fill: string, edge: string) => (
  <g data-part="hardhat">
    <path d="M -66 -44 C -70 -118 70 -118 66 -44 Z" fill={fill} stroke={edge} strokeWidth={2.5} />
    <path d="M -9 -110 C -11 -88 -11 -64 -9 -46 L 9 -46 C 11 -64 11 -88 9 -110 Z" fill={edge} fillOpacity={0.35} />
    <path d="M -82 -40 Q 0 -58 82 -40 L 80 -31 Q 0 -47 -80 -31 Z" fill={fill} stroke={edge} strokeWidth={2.5} strokeLinejoin="round" />
    <path d="M -44 -96 C -26 -106 -6 -108 12 -104" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={6} fill="none" strokeLinecap="round" />
  </g>
)
const crew = (hat: string, edge: string) => (k: Skin): Skin => ({ ...k, hairFront: <>{k.hairFront}{HARD_HAT(hat, edge)}</>, top: <>{k.top}{VEST}</> })
type Clock = { users: number; scenes: number; pending: number; ready: boolean; start: number; offset: number; lastNow: number; c: number }

/* the cards of one slide (everyday + concept) */
const CARDS = 2
const READY_CAP = 1500
const clocks = new Map<string, Clock>()
const shown = new Map<string, { on: boolean; fns: Set<(on: boolean) => void> }>()
const shownOf = (key: string) => {
  let p = shown.get(key)
  if (!p) shown.set(key, (p = { on: false, fns: new Set() }))
  return p
}
const setShown = (key: string, on: boolean) => {
  const p = shownOf(key)
  if (p.on === on) return
  p.on = on
  p.fns.forEach((f) => f(on))
}
const pause = new Map<string, { on: boolean; fns: Set<(on: boolean) => void> }>()

const frameNow = () => {
  const t = typeof document !== 'undefined' ? document.timeline?.currentTime : null
  return typeof t === 'number' ? t : performance.now()
}
const pauseOf = (key: string) => {
  let p = pause.get(key)
  if (!p) pause.set(key, (p = { on: false, fns: new Set() }))
  return p
}
const setPaused = (key: string, on: boolean) => {
  const p = pauseOf(key)
  if (p.on === on) return
  p.on = on
  p.fns.forEach((f) => f(on))
}

/**
 * In a card's `setup`: the slide's clock. `people` are the card's sprites (their `ready`: the first frame is on the
 * plane). `time(t)` turns the stage's `t` into loop time (`holdT` passes through).
 */
export function slideClock(key: string, scene: THREE.Scene, holdT: number, people: { ready: Promise<void> }[]) {
  let k = clocks.get(key)
  if (!k) {
    const now = frameNow()
    clocks.set(key, (k = { users: 0, scenes: 0, pending: 0, ready: false, start: now, offset: 0, lastNow: now, c: 0 }))
    const born = k
    setTimeout(() => go(born), READY_CAP)
  }
  const ck = k
  ck.users++
  ck.scenes++
  ck.pending += people.length
  function go(c: Clock) {
    if (c.ready || clocks.get(key) !== c) return
    c.ready = true
    c.start = c.lastNow = frameNow()
    c.offset = 0
    setShown(key, true)
  }
  for (const p of people) {
    p.ready.then(() => {
      ck.pending--
      if (ck.scenes >= CARDS && ck.pending <= 0) go(ck)
    })
  }
  /* the scene's teardown (disposeAll calls userData.dispose on every object): the last card out drops the clock */
  const anchor = new THREE.Object3D()
  anchor.userData.dispose = () => {
    ck.users--
    if (ck.users <= 0) {
      clocks.delete(key)
      setPaused(key, false)
      setShown(key, false)
    }
  }
  scene.add(anchor)
  return {
    time(t: number): number {
      if (t === holdT) return holdT
      /* until every person has a first frame: the start, unchanging, so each sprite builds only that frame first */
      if (!ck.ready) return 0
      const now = frameNow()
      if (now !== ck.lastNow) {
        if (pauseOf(key).on) ck.offset += Math.max(0, now - ck.lastNow)
        ck.lastNow = now
        ck.c = (now - ck.start - ck.offset) / 1000
      }
      return ck.c
    },
  }
}

let down: { x: number; y: number; t: number } | null = null

/** The card's box: the stage, a tap on it pauses / plays the slide's two cards, and the pause mark. */
export function ClockCard({ id, w, h, children }: { id: string; w: number; h: number; children: ReactNode }) {
  const held = useHeld()
  const [on, setOn] = useState(() => pauseOf(id).on)
  const [seen, setSeen] = useState(() => shownOf(id).on)
  useEffect(() => {
    const p = pauseOf(id)
    const v = shownOf(id)
    p.fns.add(setOn)
    v.fns.add(setSeen)
    setOn(p.on)
    setSeen(v.on)
    return () => {
      p.fns.delete(setOn)
      v.fns.delete(setSeen)
    }
  }, [id])
  return (
    <div
      onPointerDown={(e) => {
        down = { x: e.clientX, y: e.clientY, t: performance.now() }
      }}
      onPointerUp={(e) => {
        /* a tap, not a swipe (the deck's swipe still changes slides) and not a long press */
        const d = down
        down = null
        if (e.button > 0 || !d || performance.now() - d.t > 500 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return
        setPaused(id, !pauseOf(id).on)
      }}
      style={{ position: 'relative', width: w, height: h, display: 'grid', placeItems: 'center', cursor: 'pointer', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
    >
      {/* the scene fades in once its people are drawn (held frames: at once) */}
      <div style={{ display: 'grid', placeItems: 'center', opacity: held || seen ? 1 : 0, transition: held ? 'none' : 'opacity 320ms cubic-bezier(0.22,1,0.36,1)' }}>{children}</div>
      <span
        aria-hidden
        style={{ position: 'absolute', right: 12, bottom: 12, width: 34, height: 34, borderRadius: 99, background: 'rgba(255,255,255,0.92)', boxShadow: '0 6px 14px -8px rgba(31,64,140,0.7)', display: 'grid', placeItems: 'center', opacity: on ? 1 : 0, transition: 'opacity 240ms cubic-bezier(0.22,1,0.36,1)', pointerEvents: 'none' }}
      >
        <svg width={14} height={14} viewBox="0 0 14 14">
          <rect x={2} y={1.5} width={3.6} height={11} rx={1.2} fill="#2D63FB" />
          <rect x={8.4} y={1.5} width={3.6} height={11} rx={1.2} fill="#2D63FB" />
        </svg>
      </span>
    </div>
  )
}

/* ================================================================== shared: rooms, faces, small props (Session 22 h.tsx, unchanged) */

/** the room: floor, back wall (z = wall), a skirting trim, a ceiling strip of lamps */
function room(scene: THREE.Scene, o: { wall: string; floor: THREE.Texture; trim: string; wallZ: number; ceil?: number; glow?: number }) {
  const wallM = mat(o.wall, { roughness: 0.95, emissive: new THREE.Color(o.wall), emissiveIntensity: o.glow ?? 0.3 })
  scene.add(floorPlane(10, 8, mat('#ffffff', { map: o.floor, roughness: 0.8 }), [0, 0, 1.6]))
  scene.add(flat(box(10, 3.2, 0.1, wallM, [0, 1.6, o.wallZ - 0.05])))
  scene.add(flat(box(10, 0.1, 0.03, mat(o.trim, { roughness: 0.6 }), [0, 0.05, o.wallZ + 0.015])))
  return { wallM }
}
/** a table: top + four legs */
function table(scene: THREE.Scene, x: number, z: number, w: number, d: number, h: number, top: string, leg: string) {
  scene.add(box(w, 0.045, d, mat(top, { roughness: 0.45 }), [x, h - 0.022, z], 0.012))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) scene.add(box(0.04, h - 0.045, 0.04, mat(leg, { roughness: 0.55 }), [x + sx * (w / 2 - 0.05), (h - 0.045) / 2, z + sz * (d / 2 - 0.05)]))
}
/** 0 before a, a pop up to 1, held, then down to 0 between c and d (things that clear at the loop's end) */
const life = (t: number, a: number, c: number, d: number) => (t < a ? 0 : pop(t, a) * (1 - seg(t, c, d)))
/** a flat card (a picture on a thin white board) */
function cardMesh(tex: THREE.Texture, w: number, h: number) {
  const g = new THREE.Group()
  g.add(box(w + 0.012, h + 0.012, 0.008, mat('#FFFFFF', { roughness: 0.5 }), [0, 0, -0.005], 0.003))
  g.add(picture(tex, w, h, [0, 0, 0.0], { transparent: false }))
  return g
}
const cheerArm: Arm = { s: 166, e: 16 }
/** both arms up and a small bounce */
function cheer(p: Pose, w: number) {
  if (w <= 0) return
  p.shoulderL = lerp(p.shoulderL, cheerArm.s, w)
  p.elbowL = lerp(p.elbowL, cheerArm.e, w)
  p.shoulderR = lerp(p.shoulderR, cheerArm.s, w)
  p.elbowR = lerp(p.elbowR, cheerArm.e, w)
  openHand(p, w, 'L')
  openHand(p, w, 'R')
  to(p, 'headNod', -0.12, w)
  to(p, 'lookY', -0.3, w)
}

/** the rig point of an arm's elbow and hand, with the shoulders slid by `twist` px */
const elbowAt = (side: 'L' | 'R', sh: number, a: Arm, twist = 0): Pt => {
  const sg = side === 'L' ? -1 : 1
  return { x: 200 + sg * (sh - 6) + twist + sg * Math.sin(a.s * DEG) * UA, y: 205 + Math.cos(a.s * DEG) * UA }
}
const handAt = (side: 'L' | 'R', sh: number, a: Arm, twist = 0): Pt => {
  const p = handPt(side, sh, a)
  return { x: p.x + twist, y: p.y }
}
type ArmMode = 'low' | 'out' | 'straight'
/** the arm that puts this hand on world point k: 'low' the lower elbow, 'out' the elbow out at the side, 'straight' the
 *  least bend (a reach) */
function armAt(b: Body, side: 'L' | 'R', k: THREE.Vector3, camera: THREE.Camera, mode: ArmMode = 'low', twist = 0): Arm {
  const p = worldToRig(k, b.root, b.h, camera)
  const q = { x: p.x - twist, y: p.y }
  const a = ik2(side, b.sh, q, false)
  const d = ik2(side, b.sh, q, true)
  if (mode === 'low') return Math.cos(a.s * DEG) >= Math.cos(d.s * DEG) ? a : d
  if (mode === 'out') return Math.sin(a.s * DEG) >= Math.sin(d.s * DEG) ? a : d
  return Math.abs(a.e) <= Math.abs(d.e) ? a : d
}

/**
 * The forearms and hands of `sp` drawn again `d` metres nearer the camera (in front of a prop). Call the returned
 * function every frame with the arms of the frame the sprite is showing; `null` hides that arm's copy.
 */
function frontArms(scene: THREE.Scene, sp: Sprite, b: Body, camera: THREE.Camera, key: string, d: number) {
  const plane = (sp as unknown as { plane: THREE.Mesh }).plane
  const planeM = plane.material as THREE.MeshBasicMaterial
  const fore = { value: [new THREE.Vector4(), new THREE.Vector4()] }
  const hands = { value: [new THREE.Vector3(), new THREE.Vector3()] }
  const frontM = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false })
  frontM.map = planeM.map
  frontM.onBeforeCompile = (shd) => {
    shd.uniforms.uFore = fore
    shd.uniforms.uHand = hands
    shd.vertexShader = shd.vertexShader.replace('void main() {', 'varying vec2 vPlaneUv;\nvoid main() {\n  vPlaneUv = uv;')
    shd.fragmentShader = shd.fragmentShader
      .replace('void main() {', 'uniform vec4 uFore[2];\nuniform vec3 uHand[2];\nvarying vec2 vPlaneUv;\nvoid main() {')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          vec2 r = vec2(vPlaneUv.x * 480.0 - 40.0, (1.0 - vPlaneUv.y) * 600.0); // rig px (person()'s wide: 40)
          vec3 k = diffuseColor.rgb;
          bool skin = k.r > 0.08 && k.g > 0.38 * k.r && k.g < 0.97 * k.r && k.b < 0.95 * k.g;
          bool keep = false;
          for (int i = 0; i < 2; i++) {
            vec2 pa = r - uFore[i].xy;
            vec2 ba = uFore[i].zw - uFore[i].xy;
            float u = clamp(dot(pa, ba) / max(dot(ba, ba), 1.0), 0.0, 1.0);
            if (length(pa - ba * u) < 12.5) keep = true;
            if (skin && distance(r, uHand[i].xy) < uHand[i].z) keep = true;
          }
          if (!keep) discard;
        }`,
      )
  }
  frontM.customProgramCacheKey = () => 's24h-front-' + key
  const front = new THREE.Mesh(plane.geometry, frontM)
  front.matrixAutoUpdate = false
  front.renderOrder = 7
  scene.add(front)
  const camW = new THREE.Vector3()
  const scaleAbout = new THREE.Matrix4()
  const set = (i: number, side: 'L' | 'R', a: Arm | null, twist: number) => {
    if (!a) {
      fore.value[i].set(-999, -999, -999, -999)
      hands.value[i].set(-999, -999, 0)
      return
    }
    const e = elbowAt(side, b.sh, a, twist)
    const h = handAt(side, b.sh, a, twist)
    fore.value[i].set(e.x, e.y, h.x, h.y)
    hands.value[i].set(h.x, h.y, 34)
  }
  return (armL: Arm | null, armR: Arm | null, twist = 0) => {
    if (frontM.map !== planeM.map) frontM.map = planeM.map
    set(0, 'L', armL, twist)
    set(1, 'R', armR, twist)
    plane.updateWorldMatrix(true, false)
    camera.getWorldPosition(camW)
    const dist = camW.distanceTo(b.root.clone().setY(b.h * 0.55))
    const k = 1 - d / dist
    scaleAbout.makeTranslation(camW.x, camW.y, camW.z).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-camW.x, -camW.y, -camW.z))
    front.matrix.copy(scaleAbout).multiply(plane.matrixWorld)
    front.matrixWorldNeedsUpdate = true
    front.visible = plane.visible
  }
}
/** a hand closed round something held (a brick) */
function grip(p: Pose, side: 'L' | 'R', w: number) {
  for (const k of [1, 2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 0.82, w)
  to(p, `t${side}` as keyof Pose, 0.65, w)
  to(p, `spread${side}` as keyof Pose, 0.1, w)
  to(p, `palm${side}` as keyof Pose, 0.15, w)
}
/* role clothing, rig body frame 400 x 600 (Session 18 j.tsx apron; a mess cook's cap after Session 9's chef cap) */
const APRON = (fill: string, edge: string) => (
  <g data-part="apron">
    <path d="M 168 232 H 232 V 268 C 248 274 252 300 250 330 L 248 430 H 152 L 150 330 C 148 300 152 274 168 268 Z" fill={fill} stroke={edge} strokeWidth={3} />
    <path d="M 168 232 C 166 218 158 210 150 206 M 232 232 C 234 218 242 210 250 206" stroke={edge} strokeWidth={4} fill="none" />
    <rect x={176} y={322} width={48} height={34} rx={7} fill={fill} stroke={edge} strokeWidth={2.5} />
  </g>
)
/** a low cook's cap, head-local (skull centre 0,0) */
const COOK_CAP = (
  <g data-part="cap">
    <path d="M -50 -46 C -56 -86 -30 -104 0 -104 C 30 -104 56 -86 50 -46 C 20 -54 -20 -54 -50 -46 Z" fill="#FFFFFF" stroke="#D8E3F5" strokeWidth={3} />
    <path d="M -52 -50 C -20 -60 20 -60 52 -50 L 52 -38 C 20 -48 -20 -48 -52 -38 Z" fill="#F2F6FD" stroke="#D8E3F5" strokeWidth={2.5} />
  </g>
)
const cookDress = (k: Skin): Skin => ({ ...k, hairFront: <>{k.hairFront}{COOK_CAP}</>, top: <>{k.top}{APRON('#F4F7FD', '#2D63FB')}</> })

/* ================================================================== S24 shared: role clothing, tools */

const hatOnly = (hat: string, edge: string) => (k: Skin): Skin => ({ ...k, hairFront: <>{k.hairFront}{HARD_HAT(hat, edge)}</> })
/** the rig point of a hand placed by world point k, as arm angles of the chosen elbow solution */
const handTo = (b: Body, side: 'L' | 'R', k: THREE.Vector3, camera: THREE.Camera, mode: ArmMode = 'low') => armAt(b, side, k, camera, mode)
/** rig-frame forearm direction (elbow to hand) as a world-plane angle (radians, 0 = +x, counter-clockwise) */
const foreAngle = (side: 'L' | 'R', a: Arm) => {
  const sg = side === 'L' ? -1 : 1
  const f = (a.s - a.e) * DEG
  return Math.atan2(-Math.cos(f), sg * Math.sin(f))
}
/** a claw hammer: wooden handle along +y from the grip (origin), a steel head across its top */
function hammer() {
  const g = new THREE.Group()
  g.add(cyl(0.011, 0.013, 0.2, mat('#B5835A', { roughness: 0.6 }), [0, 0.07, 0], 12))
  g.add(cyl(0.015, 0.015, 0.05, mat('#2C3545', { roughness: 0.5 }), [0, -0.01, 0], 12))
  const head = box(0.085, 0.03, 0.03, mat('#9AA3B2', { metalness: 0.6, roughness: 0.3 }), [0.012, 0.175, 0], 0.006)
  g.add(head)
  g.traverse((n) => ((n as THREE.Mesh).castShadow = false))
  return g
}
/** which way the camera sees a sprite at root (its plane's yaw) */
const yawTo = (root: THREE.Vector3, camera: THREE.Camera) => Math.atan2(camera.position.x - root.x, camera.position.z - root.z)

/* ================================================================== T01 · houses from memory / one blueprint */

const L01 = 9
const F01 = 108
const HOLD01 = 7.15 /* all six houses up, the left two puzzled, the blueprint builder pleased */
/* round 4 (2026-11-30): the camera a little left of the divide, so every house and every person has its own place */
const CAM01: V3 = [-0.41, 0.95, 9.75]
const AT01: V3 = [-0.41, 1.42, -1.0]
const FOV01 = 31
/** house i starts to rise (both sides at once) */
const B01 = [0.7, 2.55, 4.4]
const RISE = 0.7
const T01 = { puzzle: [6.4, 6.8, 7.9, 8.2] as const, clear: [8.3, 8.85] as const }
/* house centres out from the divide (round 4: no house behind any person). Left, from memory: a builder (and his
   trestle) in the gap between each pair; right, from the blueprint: one even row, its builder at the row's far end */
const HXL = [0.06, 1.72, 3.32]
const HXR = [0.58, 1.1, 1.62]
/* the concept's rack centres (its own layout) */
const HX = [0.47, 1.36, 2.25]
const HZ = -1.15
const HOUSE = { w: 0.42, d: 0.44, h: 0.7, roof: 0.34 }
const FRONT_Z = HZ + HOUSE.d / 2 + 0.005

type HouseSpec = { wall: string; roof: string; win: number; door: -1 | 0 | 1; chimney: -1 | 0 | 1; tall?: number }
/** the blueprint's house: every right-hand house is this one */
const SAME: HouseSpec = { wall: '#F6F1E8', roof: '#2D63FB', win: 2, door: 0, chimney: 1 }
/** from memory: roof colour, window count, door side and chimney differ house to house */
const MEMORY: HouseSpec[] = [
  { wall: '#F6F1E8', roof: '#C4573A', win: 2, door: -1, chimney: 1 },
  { wall: '#F2E3C6', roof: '#2D63FB', win: 1, door: 1, chimney: 0 },
  { wall: '#E6EDF5', roof: '#3E8E50', win: 3, door: 0, chimney: -1, tall: 1.14 },
]

function roofGeo(w: number, h: number, d: number) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2, 0)
  s.lineTo(w / 2, 0)
  s.lineTo(0, h)
  s.lineTo(-w / 2, 0)
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 })
  g.translate(0, 0, -d / 2)
  return g
}
/** a small house on its plot: the plot slab always there, the walls (with door and windows) and the roof animate */
function house(scene: THREE.Scene, x: number, s: HouseSpec) {
  const g = new THREE.Group()
  g.position.set(x, 0, HZ)
  scene.add(g)
  g.add(box(HOUSE.w + 0.08, 0.03, HOUSE.d + 0.16, mat('#C9C2B4', { roughness: 0.9 }), [0, 0.015, 0], 0.01))
  const wh = HOUSE.h * (s.tall ?? 1)
  const walls = new THREE.Group()
  walls.position.y = 0.03
  g.add(walls)
  walls.add(box(HOUSE.w, wh, HOUSE.d, mat(s.wall, { roughness: 0.85 }), [0, wh / 2, 0], 0.012))
  const fz = HOUSE.d / 2 + 0.004
  const dx = s.door * HOUSE.w * 0.29
  walls.add(box(0.12, 0.27, 0.014, mat('#8C6440', { roughness: 0.6 }), [dx, 0.135, fz]))
  walls.add(sphere(0.009, mat('#F2B33D', { roughness: 0.3, metalness: 0.4 }), [dx + 0.036, 0.13, fz + 0.01]))
  const n = s.win
  const ws = n === 3 ? 0.075 : 0.095
  const span = HOUSE.w * (n === 1 ? 0 : n === 2 ? 0.5 : 0.66)
  const frameM = mat('#FFFFFF', { roughness: 0.5 })
  const glassM = mat('#BFE0F5', { roughness: 0.15, emissive: new THREE.Color('#CFE8FA'), emissiveIntensity: 0.45 })
  for (let k = 0; k < n; k++) {
    const wx = n === 1 ? -dx * 0.9 : -span / 2 + (span * k) / (n - 1)
    const wy = wh * 0.66
    walls.add(box(ws + 0.02, ws + 0.02, 0.012, frameM, [wx, wy, fz]))
    walls.add(flat(box(ws, ws, 0.006, glassM, [wx, wy, fz + 0.006])))
    walls.add(flat(box(0.008, ws, 0.004, frameM, [wx, wy, fz + 0.011])))
    walls.add(flat(box(ws, 0.008, 0.004, frameM, [wx, wy, fz + 0.011])))
  }
  const roof = new THREE.Group()
  const roofM = mat(s.roof, { roughness: 0.55 })
  roof.add(mesh(roofGeo(HOUSE.w + 0.1, HOUSE.roof, HOUSE.d + 0.08), roofM))
  if (s.chimney) roof.add(box(0.07, 0.16, 0.07, mat('#8C6440', { roughness: 0.7 }), [s.chimney * HOUSE.w * 0.24, 0.16, -0.04], 0.008))
  const roofY = 0.03 + wh
  roof.position.y = roofY
  g.add(roof)
  /** k: 0 the bare plot, 1 the walls up; r: 0 no roof, 1 the roof on */
  /** out: 1, or falling to 0 as the house sinks back to its plot at the loop's end (the roof goes down with the walls) */
  const set = (k: number, r: number, out = 1) => {
    walls.visible = k > 0.002
    walls.scale.y = Math.max(0.002, k)
    roof.visible = r > 0.002 && out > 0.01
    /* round 4: the roof appears just above the finished walls and settles onto them (no roof hangs in the air) */
    roof.position.y = 0.03 + wh * k + (1 - Math.min(1, r)) * 0.07
    roof.scale.setScalar(Math.max(0.002, (0.88 + 0.12 * Math.min(1, r)) * out))
  }
  set(0, 0)
  return { set, wallPoint: (side: -1 | 1, out: THREE.Vector3) => out.set(x + side * (HOUSE.w / 2 - 0.04), 0.6, FRONT_Z + 0.01) }
}
/** the rise of house i at loop time c: walls, then the roof drops on; everything sinks at the clear */
const riseK = (c: number, i: number) => {
  const a = B01[i]
  const out = 1 - seg(c, T01.clear[0], T01.clear[1])
  /* the roof goes on as the walls finish: a 0.3 s ease-out settle from just above them */
  const q = seg(c, a + RISE - 0.04, a + RISE + 0.26)
  return { k: seg(c, a, a + RISE) * out, r: q <= 0 ? 0 : 1 - (1 - q) ** 3, out }
}

/** the blueprint: white lines on blueprint blue, the one house drawn (two windows, the door in the middle, a chimney) */
const blueprintTex = () =>
  canvasTex(180, 160, (g) => {
    rr(g, 0, 0, 180, 160, 4, '#1F5FC8')
    g.strokeStyle = 'rgba(255,255,255,0.2)'
    g.lineWidth = 1
    for (let x = 12; x < 180; x += 14) {
      g.beginPath()
      g.moveTo(x, 4)
      g.lineTo(x, 156)
      g.stroke()
    }
    for (let y = 12; y < 160; y += 14) {
      g.beginPath()
      g.moveTo(4, y)
      g.lineTo(176, y)
      g.stroke()
    }
    g.strokeStyle = 'rgba(255,255,255,0.95)'
    g.lineWidth = 3
    g.lineJoin = 'round'
    /* walls, roof, chimney */
    g.strokeRect(40, 76, 100, 62)
    g.beginPath()
    g.moveTo(30, 76)
    g.lineTo(90, 30)
    g.lineTo(150, 76)
    g.stroke()
    g.strokeRect(112, 38, 12, 22)
    /* door in the middle, two windows */
    g.strokeRect(81, 104, 18, 34)
    g.strokeRect(52, 90, 16, 16)
    g.strokeRect(112, 90, 16, 16)
    /* dimension line */
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(40, 148)
    g.lineTo(140, 148)
    g.moveTo(40, 143)
    g.lineTo(40, 153)
    g.moveTo(140, 143)
    g.lineTo(140, 153)
    g.stroke()
  })

function setupT01Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#D9EAF8')
  setCam(camera, CAM01, AT01, FOV01)
  lights(scene, [0, 0.8, -0.8], 2.0, 5)
  /* the site: packed earth, grass beyond, a plank hoarding along the back, a line down the middle (round 4: a flat
     line like the concept's, the post fence read as a ladder from the camera's new place) */
  scene.add(floorPlane(12, 9, mat('#ffffff', { map: tileTex('#DCC8A6', '#CDB38E', 1, [7, 5]), roughness: 0.95 }), [0, 0, 1.2]))
  scene.add(floorPlane(12, 2.2, mat('#A9CF8E', { roughness: 0.95 }), [0, 0.002, -2.65]))
  scene.add(flat(box(12, 0.9, 0.06, mat('#ffffff', { map: plankTex('#C9A273', '#A9824F', [12, 1]), roughness: 0.9 }), [0, 0.45, -3.2])))
  scene.add(flat(box(0.035, 0.004, 3.8, mat('#B39A74', { roughness: 0.8 }), [0, 0.004, -0.6])))
  /* a tower crane behind the plots */
  {
    const yel = mat('#F2B33D', { roughness: 0.5 })
    const dark = mat('#2C3545', { roughness: 0.5 })
    const CX = -1.85 /* round 4: its foot clear of the builders */
    const CZ = -3.0
    const TOP = 2.75
    scene.add(flat(box(0.5, 0.12, 0.5, mat('#A7AFBD', { roughness: 0.9 }), [CX, 0.06, CZ])))
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) scene.add(flat(box(0.025, TOP, 0.025, yel, [CX + sx * 0.09, TOP / 2, CZ + sz * 0.09])))
    for (let y = 0.2; y < TOP; y += 0.22) {
      const d1 = flat(box(0.25, 0.018, 0.018, yel, [CX, y + 0.11, CZ + 0.09]))
      d1.rotation.z = 0.72
      scene.add(d1, flat(box(0.2, 0.02, 0.02, yel, [CX, y, CZ + 0.09])))
    }
    scene.add(flat(box(0.28, 0.2, 0.28, dark, [CX, TOP + 0.08, CZ], 0.02)))
    scene.add(flat(box(3.9, 0.07, 0.09, yel, [CX + 1.35, TOP + 0.22, CZ])))
    for (let k = 0; k < 14; k++) {
      const b = flat(box(0.16, 0.014, 0.014, yel, [CX + 0.0 + k * 0.27, TOP + 0.3, CZ]))
      b.rotation.z = 0.6
      scene.add(b)
    }
    scene.add(flat(box(3.9, 0.03, 0.04, yel, [CX + 1.35, TOP + 0.37, CZ])))
    scene.add(flat(box(0.36, 0.22, 0.2, mat('#A7AFBD', { roughness: 0.8 }), [CX - 0.5, TOP + 0.08, CZ], 0.02)))
    scene.add(flat(box(0.04, 0.5, 0.04, yel, [CX, TOP + 0.5, CZ])))
    scene.add(flat(box(0.03, 0.9, 0.012, dark, [CX + 2.6, TOP - 0.25, CZ])))
    scene.add(flat(box(0.08, 0.06, 0.05, dark, [CX + 2.6, TOP - 0.72, CZ], 0.01)))
  }
  /* a stack of planks and a bucket at the front, the site's materials */
  for (let k = 0; k < 3; k++) scene.add(box(0.5, 0.035, 0.12, mat('#D3A877', { roughness: 0.8 }), [-0.32 + (k % 2) * 0.03, 0.02 + k * 0.037, 0.75], 0.006))
  scene.add(cyl(0.07, 0.06, 0.13, mat('#9AA3B2', { metalness: 0.4, roughness: 0.4 }), [0.36, 0.065, 0.8], 20))

  const left = MEMORY.map((s, i) => house(scene, -HXL[i], s))
  const right = HXR.map((x) => house(scene, x, SAME))

  /* the people: two builders in the gaps between the left houses (each hammers on his trestle), the blueprint builder
     at the far end of the right row, every house at his left; nobody stands in front of a house (round 4) */
  const ba = body(who(CAST_PRESETS.rohan, { name: 'Builder', skinTone: 'dusky', hair: { style: 'short', color: 'black' }, outfit: { top: 'tshirt', topColor: '#3B6FF0', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#5A4632' }, accessories: { beard: 'short', glasses: 'none', watch: false } }), [-0.99, 0, FRONT_Z + 0.06], 1.52)
  const bb = body(who(CAST_PRESETS.kabir, { name: 'Builder', skinTone: 'wheatish', hair: { style: 'buzz', color: 'black' }, outfit: { top: 'tshirt', topColor: '#14B8A6', bottom: 'trousers', bottomColor: '#4A4A52', shoeColor: '#5A4632' }, accessories: { beard: 'stubble', glasses: 'none', watch: true } }), [-2.7, 0, FRONT_Z + 0.06], 1.48)
  const bp = body(who(CAST_PRESETS.arjun, { name: 'Builder', skinTone: 'medium', hair: { style: 'sidePart', color: 'black' }, outfit: { top: 'shirt', topColor: '#F2F5FA', bottom: 'trousers', bottomColor: '#3E4A66', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', watch: true, beard: 'none' } }), [2.22, 0, FRONT_Z + 0.22], 1.56)

  /*
    HAMMERING (user correction 2026-11-30): each builder holds HIS OWN hammer in his right hand for the whole loop,
    nothing is handed over. A trestle with a plank stands at his right, in front of him; between jobs the hammer head
    rests on the plank beside the nail, and while a house rises he makes small, eased strikes on the nail. One chain:
    shoulder -> elbow -> wrist (IK to the hand) -> the hammer, rigid in the hand except a small wrist cock; at the
    bottom of every swing the head's face meets the nail's head exactly. His fist is drawn again in front of the handle
    (`frontArms`), so the fingers read wrapped round it.
  */
  const FB = 180 /* the builders' frames: 20 a second, so the small strikes run smooth */
  const builders = [ba, bb]
  const STRIKES = [[B01[0], B01[1]], [B01[1], B01[2]]]
  const STROKE = 0.5
  const NSTROKE = 2
  const HAM = { d: 0.175, f: 0.0545 } /* grip to head centre along the handle; head centre to its face */
  const BETA = 10 * DEG /* at impact the handle dips this much toward the head */
  const GAMMA = 34 * DEG /* the lift: the head rises by this much (wrist and elbow together) */
  const LIFT = { x: -0.02, y: 0.06 } /* and the hand rises this little */
  const HAND0 = { out: 0.26, down: 0.25 } /* at impact the fist is this far out from, and below, his right shoulder */
  const PLANK = { len: 0.36, fwd: 0.2 }
  const wood = mat('#D3A877', { roughness: 0.7 })
  const legM = mat('#A9824F', { roughness: 0.7 })
  const nailM = mat('#9AA3B2', { metalness: 0.6, roughness: 0.3 })
  /* the swing, worked out in each builder's picture plane (metres from his feet: X right, Y up); the nail, the plank
     and the trestle are then placed in the scene where that plane point is seen, at the plank's depth */
  const rigs = builders.map((b) => {
    const u = b.h / 0.93 / 600
    const at = (th: number) => ({ dx: Math.cos(th), dy: Math.sin(th), nx: Math.cos(th - Math.PI / 2), ny: Math.sin(th - Math.PI / 2) })
    const s0 = at(-BETA)
    const HX0 = (b.sh - 6) * u + HAND0.out
    const HY0 = 395 * u - HAND0.down
    const NX = HX0 + HAM.d * s0.dx + HAM.f * s0.nx
    const NY = HY0 + HAM.d * s0.dy + HAM.f * s0.ny
    const onPlane = rigToWorld({ x: 200 + NX / u, y: 600 - NY / u }, b.h, b.root, camera, new THREE.Vector3())
    const z = b.root.z + PLANK.fwd
    const cam = camera.position
    const k = (z - cam.z) / (onPlane.z - cam.z)
    const nail = new THREE.Vector3(cam.x + (onPlane.x - cam.x) * k, cam.y + (onPlane.y - cam.y) * k, z)
    return { u, HX0, HY0, nail }
  })
  const nails = rigs.map(({ nail }) => {
    const top = nail.y - 0.031
    const px = nail.x - 0.09
    const pz = nail.z
    scene.add(box(PLANK.len, 0.035, 0.11, wood, [px, top - 0.0175, pz], 0.006))
    for (const ex of [-1, 1]) {
      for (const ez of [-1, 1]) {
        const leg = box(0.025, top - 0.02, 0.025, legM, [px + ex * (PLANK.len / 2 - 0.06), (top - 0.02) / 2, pz + ez * 0.06])
        leg.rotation.x = -ez * 0.16
        scene.add(leg)
      }
      scene.add(flat(box(0.025, 0.02, 0.16, legM, [px + ex * (PLANK.len / 2 - 0.06), top * 0.45, pz])))
    }
    scene.add(flat(cyl(0.0045, 0.0045, 0.03, nailM, [nail.x, top + 0.012, pz], 8)))
    /* round 4: the trestle casts no shadow (its legs smudged the house wall behind it) */
    scene.children.slice(-8).forEach((o) => o.traverse((n) => ((n as THREE.Mesh).castShadow = false)))
    scene.add(flat(cyl(0.01, 0.01, 0.005, nailM, [nail.x, top + 0.0285, pz], 14)))
    return { top: nail, z: pz }
  })
  const swings = builders.map((b, w) => {
    const { u, HX0, HY0 } = rigs[w]
    /** k: 0 the head on the nail, 1 the top of the lift */
    return (k: number) => {
      const th = -BETA + GAMMA * k
      const X = HX0 + LIFT.x * k
      const Y = HY0 + LIFT.y * k
      const p = { x: 200 + X / u, y: 600 - Y / u }
      const e1 = ik2('R', b.sh, p, false)
      const e2 = ik2('R', b.sh, p, true)
      /* the elbow that hangs lower (upper arm down by his side, forearm out to the fist) */
      const arm = Math.cos(e1.s * DEG) >= Math.cos(e2.s * DEG) ? e1 : e2
      return { arm, alpha: th - Math.PI / 2 }
    }
  })
  /** the swing's k at loop time c: an eased lift, a quick fall (gathering speed) onto the nail, a short rest on it */
  const strikeK = (w: number, c: number) => {
    for (const a of STRIKES[w]) {
      const t = c - (a - 0.05)
      if (t < 0 || t >= NSTROKE * STROKE) continue
      const q = (t % STROKE) / STROKE
      if (q < 0.55) return sm(q / 0.55)
      if (q < 0.8) {
        const x = (q - 0.55) / 0.25
        return 1 - x * x
      }
      return 0
    }
    return 0
  }
  const working = (w: number, c: number) => Math.max(...STRIKES[w].map((a) => hold(c, a - 0.45, a - 0.15, a - 0.05 + NSTROKE * STROKE, a + 0.25 + NSTROKE * STROKE)))
  /* round 4: puzzled shows in the face, the head tilt and the curled free hand; the raised head scratch (and a hand
     on the hip after it) put the elbow over the house beside him, so the free arm stays down at his side */
  const armsOf = (w: number, c: number): { L: Arm; R: Arm; alpha: number } => {
    const sw = swings[w](strikeK(w, c))
    /* puzzled: the free (left) hand scratches his head; the hammer stays resting on the plank */
    const pz = hold(c, T01.puzzle[0], T01.puzzle[1], T01.puzzle[2], T01.puzzle[3])
    const L = REST
    void pz
    return { L, R: sw.arm, alpha: sw.alpha }
  }
  const bPose = (w: number) => (p: Pose, c: number) => {
    const { L, R } = armsOf(w, c)
    setArms(p, L, R)
    grip(p, 'R', 1)
    /* he watches the nail while he works */
    const on = working(w, c)
    to(p, 'headTurn', 0.28, on)
    to(p, 'lookX', 0.6, on)
    to(p, 'headNod', 0.2, on)
    to(p, 'lookY', 0.6, on)
    const pz = hold(c, T01.puzzle[0], T01.puzzle[1], T01.puzzle[2], T01.puzzle[3])
    to(p, 'headTilt', w === 0 ? 7 : -7, pz)
    to(p, 'headTurn', w === 0 ? -0.35 : 0.35, pz)
    to(p, 'lookX', w === 0 ? -0.8 : 0.8, pz)
    for (const k of [1, 2, 3, 4]) to(p, `fL${k}` as keyof Pose, 0.45, pz)
  }

  /* the blueprint builder: both hands hold the unrolled sheet up in front of him; he looks from it to each house */
  const sheetHands = { L: { x: 200 - 64, y: 286 }, R: { x: 200 + 64, y: 286 } }
  const holdL = ik('L', bp.sh, sheetHands.L)
  const holdR = ik('R', bp.sh, sheetHands.R)
  const bpPose = (p: Pose, c: number) => {
    setArms(p, holdL, holdR)
    grip(p, 'L', 0.8)
    grip(p, 'R', 0.8)
    to(p, 'headNod', 0.26, 1)
    to(p, 'lookY', 0.7, 1)
    to(p, 'headTurn', 0.1, 1)
    B01.forEach((a, i) => {
      const w = hold(c, a + 0.05, a + 0.3, a + RISE + 0.35, a + RISE + 0.65)
      const dir = [-0.62, -0.5, -0.36][i]
      to(p, 'headTurn', dir, w)
      to(p, 'lookX', dir * 1.6, w)
      to(p, 'headNod', 0.02, w)
      to(p, 'lookY', 0.1, w)
    })
    /* a nod at each finished house, and at the end a pleased look along the row */
    B01.forEach((a) => to(p, 'headNod', 0.16, hold(c, a + RISE + 0.35, a + RISE + 0.45, a + RISE + 0.5, a + RISE + 0.6)))
    const done = hold(c, T01.puzzle[0], T01.puzzle[1], T01.puzzle[2], T01.puzzle[3])
    to(p, 'headTurn', -0.45, done)
    to(p, 'lookX', -0.9, done)
    to(p, 'headNod', 0.0, done)
    to(p, 'lookY', 0.0, done)
  }

  const HB = devHold(HOLD01)
  const bFaces = (w: number): [number, string][] => [[0, 'neutral'], [STRIKES[w][0] - 0.4, 'thinking'], [STRIKES[w][0] + 1.2, 'neutral'], [STRIKES[w][1] - 0.4, 'thinking'], [T01.puzzle[0], 'confused'], [8.5, 'neutral']]
  const people: Sprite[] = builders.map((b, w) => {
    const sp = person({ config: b.cfg, dress: crew(w === 0 ? '#F2B33D' : '#FF8A3D', w === 0 ? '#C8891A' : '#C8641A'), seed: 2401 + w, faces: bFaces(w), pose: bPose(w), loop: L01, height: b.h, frames: FB, redraw, holdT: HB })
    sp.object.position.copy(b.root)
    scene.add(sp.object)
    return sp
  })
  const bps = person({ config: bp.cfg, dress: hatOnly('#FFFFFF', '#B7C1CF'), seed: 2403, faces: [[0, 'neutral'], [B01[0], 'listening'], [B01[0] + RISE + 0.3, 'happy'], [T01.puzzle[0], 'proud'], [8.5, 'neutral']], pose: bpPose, loop: L01, height: bp.h, frames: F01, redraw, holdT: HB })
  bps.object.position.copy(bp.root)
  scene.add(bps.object)
  people.push(bps)

  /* the hammers, and the sheet in the blueprint builder's hands (his hands are drawn again in front of it) */
  const hammers = builders.map(() => {
    const h = hammer()
    scene.add(h)
    return h
  })
  const bFront = builders.map((b, w) => frontArms(scene, people[w], b, camera, 'b' + w, 0.32))
  const hl = handWorld('L', bp.sh, holdL, bp.h, bp.root, camera, new THREE.Vector3(), 0.05)
  const hr = handWorld('R', bp.sh, holdR, bp.h, bp.root, camera, new THREE.Vector3(), 0.05)
  const sw = hl.distanceTo(hr) + 0.03
  const sheetH = sw * 0.9
  const sheet = new THREE.Group()
  sheet.add(picture(blueprintTex(), sw, sheetH, [0, -sheetH / 2 + 0.01, 0], { transparent: false, side: THREE.DoubleSide }))
  const rollM = mat('#2F6FD6', { roughness: 0.6 })
  for (const y of [0.012, -sheetH + 0.01]) {
    const r = cyl(0.014, 0.014, sw + 0.02, rollM, [0, y, -0.006], 16)
    r.rotation.z = Math.PI / 2
    sheet.add(r)
  }
  sheet.position.copy(hl).add(hr).multiplyScalar(0.5)
  sheet.position.y += 0.01
  sheet.rotation.y = yawTo(bp.root, camera)
  sheet.rotation.x = -0.12
  flat(sheet)
  scene.add(sheet)
  const bpFront = frontArms(scene, bps, bp, camera, 'bp', 0.12)

  const clk = slideClock('S24T01', scene, HB, people)
  const hand = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    people.forEach((sp) => sp.update(c, camera))
    for (let i = 0; i < 3; i++) {
      const { k, r, out } = riseK(c, i)
      left[i].set(k, r, out)
      right[i].set(k, r, out)
    }
    builders.forEach((b, w) => {
      /* the frame the sprite is drawing: the hammer follows exactly that hand */
      const cb = frameT(c, L01, FB)
      const { R, alpha } = armsOf(w, cb)
      handWorld('R', b.sh, R, b.h, b.root, camera, hand, 0)
      /* seen in the fist, but at the plank's depth (so the head meets the nail), sized to look the same */
      const cam = camera.position
      const k = (nails[w].z - cam.z) / (hand.z - cam.z)
      const h = hammers[w]
      h.position.set(cam.x + (hand.x - cam.x) * k, cam.y + (hand.y - cam.y) * k, nails[w].z)
      h.scale.setScalar(k)
      h.rotation.set(0, 0, 0)
      h.rotateY(yawTo(b.root, camera))
      h.rotateZ(alpha)
      /* the fist (and its forearm) in front of the handle */
      bFront[w](null, R)
    })
    bpFront(holdL, holdR)
  }
}

/* ------------------------------------------------------------------ T01 concept: one code file, identical servers */

/** a code file's face: a page, its corner folded, code lines in three colours (no characters) */
const codeFileTex = () =>
  canvasTex(150, 190, (g) => {
    g.fillStyle = '#FFFFFF'
    g.beginPath()
    g.moveTo(8, 4)
    g.lineTo(112, 4)
    g.lineTo(146, 38)
    g.lineTo(146, 182)
    g.quadraticCurveTo(146, 186, 142, 186)
    g.lineTo(8, 186)
    g.quadraticCurveTo(4, 186, 4, 182)
    g.lineTo(4, 8)
    g.quadraticCurveTo(4, 4, 8, 4)
    g.fill()
    g.fillStyle = '#C9D5EC'
    g.beginPath()
    g.moveTo(112, 4)
    g.lineTo(112, 38)
    g.lineTo(146, 38)
    g.closePath()
    g.fill()
    rr(g, 4, 46, 142, 2, 1, '#E6ECF7')
    const rows = [[18, 52, '#2D63FB'], [30, 70, '#F2A93B'], [30, 46, '#14B8A6'], [30, 62, '#F2A93B'], [18, 26, '#2D63FB'], [18, 58, '#2D63FB'], [30, 74, '#14B8A6'], [30, 40, '#F2A93B'], [18, 26, '#2D63FB']] as const
    rows.forEach(([x, w, col], k) => rr(g, x, 60 + k * 13.5, w, 6, 3, col))
  })

const RACK = { w: 0.46, d: 0.42, h: 1.22 }
type RackSpec = { body: string; units: number; led: string[]; h: number }
const RACK_SAME: RackSpec = { body: '#1F2E63', units: 5, led: ['#5EDB8E', '#7FA4FF'], h: RACK.h }
/** built by hand: height, finish, units and lights all differ */
const RACK_MIXED: RackSpec[] = [
  { body: '#5C6678', units: 4, led: ['#F2B33D', '#7FA4FF'], h: 0.98 },
  { body: '#1F2E63', units: 7, led: ['#5EDB8E', '#F2B33D'], h: 1.4 },
  { body: '#8E98AA', units: 3, led: ['#7FA4FF', '#7FA4FF'], h: 0.82 },
]
function rack(scene: THREE.Scene, x: number, s: RackSpec, faded: boolean) {
  const o = faded ? { transparent: true, opacity: 0.36, depthWrite: false } : {}
  const g = new THREE.Group()
  g.position.set(x, 0, HZ)
  scene.add(g)
  const inner = new THREE.Group()
  g.add(inner)
  inner.add(box(RACK.w, s.h, RACK.d, mat(s.body, { roughness: 0.32, metalness: 0.25, ...o }), [0, s.h / 2, 0], 0.02))
  const leds: THREE.MeshStandardMaterial[] = []
  const pitch = (s.h - 0.12) / s.units
  for (let u = 0; u < s.units; u++) {
    const y = 0.08 + pitch * (u + 0.5)
    inner.add(flat(box(RACK.w - 0.07, pitch * 0.72, 0.012, mat('#2C3E7A', { roughness: 0.4, ...o }), [0, y, RACK.d / 2 + 0.004], 0.008)))
    s.led.forEach((col, k) => {
      const m = new THREE.MeshStandardMaterial({ color: '#3A4458', emissive: new THREE.Color(col), emissiveIntensity: 0, roughness: 0.4, ...o })
      leds.push(m)
      inner.add(flat(sphere(0.013, m, [RACK.w / 2 - 0.075 - k * 0.042, y, RACK.d / 2 + 0.013])))
    })
    inner.add(flat(box(0.16, 0.012, 0.006, mat('#7FA4FF', { roughness: 0.4, ...o }), [-0.07, y, RACK.d / 2 + 0.013])))
  }
  if (faded) g.traverse((n) => ((n as THREE.Mesh).castShadow = false))
  return { g, inner, leds, top: new THREE.Vector3(x, s.h + 0.02, HZ + RACK.d / 2) }
}

function setupT01Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, [0, 1.45, CAM01[2]], [0, 1.02, AT01[2]], FOV01)
  lights(scene, [0, 0.8, -0.8], 2.0, 5)
  room(scene, { wall: '#EEF2FA', floor: tileTex('#E3EAF8', '#C9D5EC', 2, [12, 9]), trim: '#C9D5EC', wallZ: -2.4, glow: 0.75 })
  /* the wall goes on up past the top of the picture */
  scene.add(flat(box(12, 1.6, 0.1, mat('#EEF2FA', { roughness: 0.95, emissive: new THREE.Color('#EEF2FA'), emissiveIntensity: 0.75 }), [0, 4.0, -2.45])))
  /* the divide: a line down the middle of the floor */
  scene.add(flat(box(0.03, 0.004, 3.8, mat('#B9C6E0', { roughness: 0.6 }), [0, 0.003, -0.6])))
  /* left: three racks put together by hand, faded; right: three racks from the one file */
  const mixed = RACK_MIXED.map((s, i) => rack(scene, -HX[i], s, true))
  const same = HX.map((x) => rack(scene, x, RACK_SAME, false))
  /* the code file, mounted on the back wall above the right-hand racks (round 4: nothing stands in front of a rack) */
  const FILE = new THREE.Vector3(HX[1], 1.98, -2.3)
  scene.add(box(0.5, 0.6, 0.03, mat('#FFFFFF', { roughness: 0.4 }), [FILE.x, FILE.y, FILE.z - 0.05], 0.02))
  const file = new THREE.Group()
  file.add(box(0.37, 0.47, 0.02, mat('#2D63FB', { roughness: 0.35, emissive: new THREE.Color('#2D63FB'), emissiveIntensity: 0.25 }), [0, 0, -0.014], 0.012))
  file.add(picture(codeFileTex(), 0.33, 0.42, [0, 0, 0.0], { transparent: true }))
  file.position.copy(FILE)
  file.scale.setScalar(1.12)
  scene.add(file)
  const glow = halo('rgba(70,120,255,0.95)', 1.0)
  glow.position.copy(FILE).add(new THREE.Vector3(0, 0, -0.06))
  scene.add(glow)
  /* the dotted paths from the file to each rack, and the token that rides each */
  const from = FILE.clone().add(new THREE.Vector3(0, -0.3, 0.02))
  const paths = same.map((r) => dotArc(scene, from, r.top.clone().setY(RACK.h + 0.06).setZ(HZ), 0.12, C.brand, 12, 0.017))
  const tokM = new THREE.MeshStandardMaterial({ color: '#7FA4FF', emissive: new THREE.Color(C.brand), emissiveIntensity: 0.9, roughness: 0.3 })
  const tokens = same.map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 20, 14), tokM)
    m.visible = false
    scene.add(m)
    return m
  })
  const HB = devHold(HOLD01)
  const clk = slideClock('S24T01', scene, HB, [])
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    const out = 1 - seg(c, T01.clear[0], T01.clear[1])
    let send = 0
    same.forEach((r, i) => {
      const a = B01[i]
      /* the token rides from the file to the rack's top, then the rack rises in step with the house */
      const ride = seg(c, a - 0.5, a)
      paths[i].set(seg(c, a - 0.55, a - 0.05), 0.85 * out)
      tokens[i].visible = c > a - 0.5 && c < a + 0.02
      if (tokens[i].visible) paths[i].at(ride, tokens[i].position)
      send = Math.max(send, hold(c, a - 0.6, a - 0.45, a - 0.1, a + 0.1))
      const k = seg(c, a, a + RISE) * out
      r.g.visible = k > 0.002
      r.inner.scale.y = Math.max(0.002, k)
      /* its lights come on once it is up, all three racks blinking in step */
      const on = c >= a + RISE ? out : 0
      r.leds.forEach((m, j) => (m.emissiveIntensity = on * (0.8 + 0.7 * (j % 2 === 0 ? 1 : 0.5 + 0.5 * Math.sin(c * TAU * 1.2)))))
    })
    /* the hand-built racks: each light keeps its own odd beat */
    mixed.forEach((r, i) => r.leds.forEach((m, j) => (m.emissiveIntensity = 0.5 + 0.5 * Math.max(0, Math.sin(c * (2.1 + i * 1.3 + j * 0.7) + j * 1.9)))))
    setOp(glow, 0.35 + 0.45 * send)
    glow.quaternion.copy(camera.quaternion)
    file.scale.setScalar(1.12 * (1 + 0.04 * send))
  }
}

/* ================================================================== T06 · the chef given the result / the cook with the recipe */

const L06 = 9
const F06 = 108
const HOLD06 = 7.25 /* the dish on the plate, the card (or the three ticked recipe cards) beside it */
const CAM06: V3 = [-0.1, 2.4, 3.55]
const AT06: V3 = [-0.1, 1.02, -0.5]
const FOV06 = 31
const K6 = {
  counter: { x: 0.15, z: -0.36, w: 1.95, d: 0.62, h: 0.9 },
  cook: [0.14, -0.98] as const,
  /* on the counter top: the left work spot (bowls / board), the pan or pot on its hob at the right, the plate in front */
  /* round 4: the work spots moved in toward the cook (nearer in depth and in x), so a reach bends at the elbow
     instead of stretching the arm straight out across the counter */
  bowls: [-0.2, -0.43] as const,
  board: -0.16,
  pan: 0.54,
  plate: new THREE.Vector3(0.3, 0.9, -0.25),
  itemZ: -0.54,
  diner: [-1.0, -0.12] as const,
  stand: -0.74,
}
const TOP6 = K6.counter.h + 0.003
/* the beats, shared by both cards (the chef's free choices on the left, the recipe's three steps on the right) */
const T06 = { show: [0.15, 0.6] as const, look: [0.45, 1.45] as const, pick: [1.6, 2.65] as const, step1: [1.45, 3.2] as const, step2: [3.35, 5.2] as const, plate: [5.3, 6.15] as const, served: 6.25, clear: [8.3, 8.85] as const }

const PASTA = '#F2C14E'
const TOMATO = '#E5533D'
const BASIL = '#3E9B4F'
/** the dish, 3D: a pasta mound with tomato and basil on a white plate */
function dish(withPlate = true) {
  const g = new THREE.Group()
  if (withPlate) {
    g.add(cyl(0.15, 0.12, 0.018, mat('#FFFFFF', { roughness: 0.35 }), [0, 0.009, 0], 32))
    g.add(flat(cyl(0.1, 0.1, 0.002, mat('#EEF2FA', { roughness: 0.35 }), [0, 0.0185, 0], 32)))
  }
  const food = new THREE.Group()
  const mound = sphere(0.085, mat(PASTA, { roughness: 0.55 }), [0, 0.02, 0])
  mound.scale.set(1, 0.5, 1)
  food.add(mound)
  const bits: [number, number, number, string][] = [[-0.035, 0.055, 0.02, TOMATO], [0.04, 0.05, -0.01, TOMATO], [0.0, 0.062, -0.035, TOMATO], [0.022, 0.058, 0.04, TOMATO], [-0.015, 0.064, 0.0, BASIL], [0.045, 0.055, 0.03, BASIL], [-0.045, 0.05, -0.025, BASIL]]
  for (const [x, y, z, col] of bits) {
    const b = sphere(col === TOMATO ? 0.017 : 0.015, mat(col, { roughness: 0.45 }), [x, y, z])
    if (col === BASIL) b.scale.set(1.3, 0.4, 0.8)
    food.add(b)
  }
  food.position.y = withPlate ? 0.018 : 0
  g.add(food)
  return { g, food }
}
/** the photo of the finished dish, from above (the card the diner shows) */
const dishPhotoTex = () =>
  canvasTex(120, 150, (g) => {
    rr(g, 0, 0, 120, 150, 8, '#FFFFFF')
    rr(g, 8, 8, 104, 104, 5, '#DCEBFA')
    g.fillStyle = '#FFFFFF'
    g.beginPath()
    g.arc(60, 60, 42, 0, TAU)
    g.fill()
    g.strokeStyle = '#D5DCE8'
    g.lineWidth = 2
    g.beginPath()
    g.arc(60, 60, 30, 0, TAU)
    g.stroke()
    g.fillStyle = PASTA
    g.beginPath()
    g.ellipse(60, 61, 27, 24, 0, 0, TAU)
    g.fill()
    g.strokeStyle = '#D9A532'
    g.lineWidth = 1.6
    for (let k = 0; k < 6; k++) {
      g.beginPath()
      g.arc(60 + Math.cos(k) * 6, 61 + Math.sin(k * 1.7) * 5, 12 + k * 2, k, k + 2.2)
      g.stroke()
    }
    for (const [x, y] of [[48, 52], [70, 56], [58, 72], [66, 44], [46, 68]]) {
      g.fillStyle = TOMATO
      g.beginPath()
      g.arc(x, y, 5, 0, TAU)
      g.fill()
    }
    for (const [x, y, a] of [[56, 58, 0.6], [74, 68, -0.4], [44, 60, 1.2]]) {
      g.fillStyle = BASIL
      g.beginPath()
      g.ellipse(x, y, 6, 3, a, 0, TAU)
      g.fill()
    }
    /* the photo's white margin below (a print, nothing written) */
    rr(g, 30, 126, 60, 6, 3, '#EEF2FA')
  })

/** the kitchen both cards share: tiled wall, a shelf with jars, the counter */
function kitchen(scene: THREE.Scene, cw = K6.counter.w, cx = K6.counter.x) {
  scene.background = new THREE.Color('#F2EEE8')
  scene.add(floorPlane(10, 8, mat('#ffffff', { map: tileTex('#E9DFCF', '#D6C8B2', 2, [9, 7]), roughness: 0.8 }), [0, 0, 1.4]))
  const wallM = mat('#ffffff', { map: tileTex('#F7F9FC', '#DCE3EE', 4, [9, 3]), roughness: 0.6, emissive: new THREE.Color('#F7F9FC'), emissiveIntensity: 0.35 })
  scene.add(flat(box(10, 3.4, 0.1, wallM, [0, 1.7, -1.65])))
  /* a shelf with jars and a rail of utensils on the wall */
  scene.add(flat(box(1.3, 0.04, 0.22, mat('#C49A6C', { roughness: 0.5 }), [1.05, 1.66, -1.5], 0.01)))
  ;[['#F2B33D', 0.7], ['#E5533D', 0.92], ['#3E9B4F', 1.14], ['#F4F7FD', 1.36]].forEach(([col, x]) => {
    scene.add(cyl(0.065, 0.065, 0.16, mat(col as string, { roughness: 0.35 }), [x as number, 1.76, -1.5], 20))
    scene.add(cyl(0.068, 0.068, 0.03, mat('#5C6678', { roughness: 0.4 }), [x as number, 1.85, -1.5], 20))
  })
  scene.add(flat(box(0.9, 0.02, 0.02, mat('#9AA3B2', { metalness: 0.6, roughness: 0.3 }), [-0.95, 1.7, -1.56])))
  for (const [x, l] of [[-1.25, 0.3], [-1.05, 0.26], [-0.85, 0.32], [-0.65, 0.24]] as const) scene.add(flat(box(0.03, l, 0.01, mat('#5C6678', { metalness: 0.5, roughness: 0.35 }), [x, 1.7 - l / 2, -1.55], 0.005)))
  /* the counter: navy panels, a white top */
  const Cn = { ...K6.counter, w: cw, x: cx }
  scene.add(box(Cn.w, Cn.h - 0.05, Cn.d - 0.04, mat('#1F2E63', { roughness: 0.45 }), [Cn.x, (Cn.h - 0.05) / 2, Cn.z], 0.015))
  for (let k = 0; k < 4; k++) scene.add(flat(box(Cn.w / 4 - 0.05, Cn.h - 0.22, 0.01, mat('#2C3E7A', { roughness: 0.45 }), [Cn.x - Cn.w / 2 + (k + 0.5) * (Cn.w / 4), (Cn.h - 0.05) / 2, Cn.z + Cn.d / 2 - 0.015], 0.01)))
  scene.add(box(Cn.w + 0.04, 0.05, Cn.d, mat('#FFFFFF', { roughness: 0.3 }), [Cn.x, Cn.h - 0.025, Cn.z], 0.012))
}
/** a hob and a pan (everyday) or a pot (concept) on the counter at x; returns the food inside, to fill and empty */
function hob(scene: THREE.Scene, x: number) {
  scene.add(flat(box(0.36, 0.012, 0.3, mat('#22304F', { roughness: 0.3 }), [x, TOP6 + 0.006, K6.itemZ])))
  scene.add(flat(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.006, 8, 32), mat('#FF8A3D', { emissive: new THREE.Color('#FF8A3D'), emissiveIntensity: 0.5 })).translateX(x).translateY(TOP6 + 0.014).translateZ(K6.itemZ).rotateX(Math.PI / 2)))
}
const panTop = () => new THREE.Vector3(K6.pan, TOP6 + 0.06, K6.itemZ)

/** a wooden spoon held in the fist, its bowl pointing down (origin at the grip) */
function spoon() {
  const g = new THREE.Group()
  g.add(cyl(0.009, 0.011, 0.26, mat('#C49A6C', { roughness: 0.55 }), [0, -0.1, 0], 10))
  const bowl = sphere(0.028, mat('#C49A6C', { roughness: 0.55 }), [0, -0.24, 0])
  bowl.scale.set(1, 1.3, 0.5)
  g.add(bowl)
  g.traverse((n) => ((n as THREE.Mesh).castShadow = false))
  return g
}
/** a kitchen knife: a short handle in the fist, the blade out along +x, edge down (origin at the grip) */
function knife() {
  const g = new THREE.Group()
  g.add(box(0.07, 0.022, 0.018, mat('#2C3545', { roughness: 0.5 }), [0.0, 0, 0], 0.006))
  const bl = new THREE.Shape()
  bl.moveTo(0, 0.012)
  bl.lineTo(0.17, 0.012)
  bl.quadraticCurveTo(0.2, -0.01, 0.17, -0.04)
  bl.lineTo(0, -0.04)
  bl.lineTo(0, 0.012)
  const geo = new THREE.ExtrudeGeometry(bl, { depth: 0.004, bevelEnabled: false })
  geo.translate(0.035, 0, -0.002)
  g.add(mesh(geo, mat('#E6ECF5', { metalness: 0.45, roughness: 0.3 })))
  g.traverse((n) => ((n as THREE.Mesh).castShadow = false))
  return g
}
/** place a held prop at the hand the sprite is drawing, in the sprite's plane, turned by `roll` in that plane */
function holdProp(o: THREE.Object3D, side: 'L' | 'R', b: Body, arm: Arm, camera: THREE.Camera, near: number, roll: number, out: THREE.Vector3, z?: number) {
  handWorld(side, b.sh, arm, b.h, b.root, camera, out, near)
  /* seen at the hand, but at the depth of the thing it works on (the pan, the plate), so its far end lands there */
  if (z !== undefined) {
    const cam = camera.position
    const k = (z - cam.z) / (out.z - cam.z)
    out.set(cam.x + (out.x - cam.x) * k, cam.y + (out.y - cam.y) * k, z)
  }
  o.position.copy(out)
  o.rotation.set(0, 0, 0)
  o.rotateY(yawTo(b.root, camera))
  o.rotateZ(roll)
}
/** a little steam that rises from a hot pan or pot (a few soft puffs) */
function steam(scene: THREE.Scene, at: THREE.Vector3) {
  const m = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })
  const puffs = [0, 1, 2].map(() => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), m.clone())
    s.castShadow = false
    scene.add(s)
    return s
  })
  return (c: number, w: number) =>
    puffs.forEach((s, k) => {
      const u = mod(c / 1.6 + k / 3, 1)
      s.position.set(at.x + Math.sin(u * 5 + k) * 0.03, at.y + 0.05 + u * 0.35, at.z)
      s.scale.setScalar(0.6 + u * 1.2)
      ;(s.material as THREE.MeshBasicMaterial).opacity = 0.55 * w * Math.sin(u * Math.PI)
    })
}

/** the cook's (or chef's) body: whites, cap and apron */
const CHEF_CFG = () => who(CAST_PRESETS.arjun, { name: 'Chef', skinTone: 'medium', hair: { style: 'short', color: 'black' }, outfit: { top: 'shirt', topColor: '#F4F7FD', bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', watch: false, beard: 'short' } })
const COOK_CFG = () => who(CAST_PRESETS.meera, { name: 'Cook', gender: 'female', skinTone: 'wheatish', hair: { style: 'bun', color: 'black' }, outfit: { top: 'shirt', topColor: '#F4F7FD', bottom: 'trousers', bottomColor: '#1F2E63', shoeColor: '#2A2A30' }, accessories: { earrings: true, glasses: 'none', watch: false } })

/** how much the right hand is at work with the spoon (stir, serve), shared by both cards */
const spoonOn = (c: number) => hold(c, T06.step2[0] - 0.4, T06.step2[0] - 0.2, T06.plate[1] + 0.25, T06.plate[1] + 0.5)
/** the depth the spoon works at: the pan's, then the plate's */
const spoonZ = (c: number) => lerp(K6.itemZ, K6.plate.z, hold(c, T06.plate[0], T06.plate[0] + 0.35, T06.plate[1] + 0.2, T06.plate[1] + 0.45))
/** the spoon in the hand while it works, else lying on the counter by the hob */
function placeSpoon(sp: THREE.Object3D, on: number, inHand: () => void) {
  if (on > 0.5) return inHand()
  sp.position.set(K6.pan - 0.05, TOP6 + 0.012, K6.itemZ + 0.2)
  sp.rotation.set(-Math.PI / 2, 0, 1.35)
}
/** the stir: the spoon's tip circles in the pan or pot */
const stirAt = (c: number, out: THREE.Vector3) => out.set(K6.pan + Math.cos(c * TAU * 1.3) * 0.045, TOP6 + 0.3, K6.itemZ + Math.sin(c * TAU * 1.3) * 0.03)
/* the hand above the spoon's tip (the spoon is 0.24 long, pointing down) */

function setupT06Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM06, AT06, FOV06)
  lights(scene, [0, 0.9, -0.6], 2.0, 4)
  /* round 4: the counter's left end pulled in, so the diner stands clear of it and of the card's edge */
  kitchen(scene, 1.85, 0.2)
  /* the two bowls (tomatoes, basil) at the chef's left, the pan at his right, the plate in front */
  const bowlM = mat('#FFFFFF', { roughness: 0.35 })
  const bowlAt = K6.bowls.map((x) => new THREE.Vector3(x, TOP6, K6.itemZ))
  bowlAt.forEach((p, i) => {
    scene.add(cyl(0.1, 0.07, 0.07, bowlM, [p.x, TOP6 + 0.035, p.z], 28))
    for (let k = 0; k < 5; k++) {
      const s = sphere(i === 0 ? 0.026 : 0.022, mat(i === 0 ? TOMATO : BASIL, { roughness: 0.45 }), [p.x + Math.cos(k * 1.3) * 0.045, TOP6 + 0.075, p.z + Math.sin(k * 1.3) * 0.03])
      if (i === 1) s.scale.set(1.4, 0.5, 0.9)
      scene.add(s)
    }
  })
  hob(scene, K6.pan)
  scene.add(cyl(0.125, 0.11, 0.045, mat('#2C3545', { roughness: 0.35, metalness: 0.3 }), [K6.pan, TOP6 + 0.035, K6.itemZ], 32))
  scene.add(box(0.2, 0.018, 0.03, mat('#2C3545', { roughness: 0.4 }), [K6.pan + 0.21, TOP6 + 0.05, K6.itemZ], 0.006))
  const panFood = dish(false)
  panFood.food.scale.set(1.2, 0.9, 1.0)
  panFood.g.position.set(K6.pan, TOP6 + 0.045, K6.itemZ)
  scene.add(panFood.g)
  const panBits = panFood.food.children.slice(1) as THREE.Mesh[]
  const plateD = dish(true)
  plateD.g.position.copy(K6.plate).setY(TOP6)
  scene.add(plateD.g)
  const st = steam(scene, panTop())

  /* the chef behind the counter, the diner at its end with the photo card */
  const cb = body(CHEF_CFG(), [K6.cook[0], 0, K6.cook[1]], 1.74)
  const db = body(who(CAST_PRESETS.ananya, { name: 'Diner', gender: 'female', skinTone: 'dusky', hair: { style: 'long', color: 'black' }, outfit: { top: 'kurta', topColor: '#8B5CF6', bottom: 'salwar', bottomColor: '#F1E3C8', shoeColor: '#5A3A2A' }, accessories: { earrings: true, glasses: 'none', watch: true } }), [K6.diner[0], 0, K6.diner[1]], 1.6)
  /* her right hand holds the card out toward the chef, at her shoulder's height */
  const showArm = ik('R', db.sh, { x: 200 + 140, y: 238 })
  const dArm = (c: number) => mixArm(REST, showArm, seg(c, T06.show[0], T06.show[1]) * (1 - seg(c, T06.clear[0], T06.clear[1])))
  const dPose = (p: Pose, c: number) => {
    setArms(p, REST, dArm(c))
    grip(p, 'R', 0.8)
    to(p, 'headTurn', 0.4, 1)
    to(p, 'lookX', 0.85, 1)
    /* she looks at the plate when the dish arrives, and nods */
    const look = hold(c, T06.served - 0.3, T06.served, T06.clear[0], T06.clear[1])
    to(p, 'headNod', 0.18, look)
    to(p, 'lookY', 0.45, look)
    to(p, 'headNod', 0.3, hold(c, T06.served + 0.3, T06.served + 0.45, T06.served + 0.55, T06.served + 0.7))
  }
  /* the chef: looks at the card, thinks, picks two things his own way (a toss into the pan each), stirs, plates */
  const picks = [
    { grab: 1.75, toss: 2.15, land: 2.55, bowl: 0 },
    { grab: 2.75, toss: 3.15, land: 3.55, bowl: 1 },
  ]
  const atBowl = bowlAt.map((p) => armAt(cb, 'L', p.clone().add(new THREE.Vector3(0.02, 0.09, 0.02)), camera, 'out'))
  const tossUp = atBowl /* a flick of the wrist: the hand stays at the bowl, the piece flies */
  const lArm = (c: number): Arm => {
    let a = REST
    for (const k of picks) {
      a = mixArm(a, atBowl[k.bowl], hold(c, k.grab - 0.35, k.grab, k.grab + 0.08, k.toss - 0.05))
      a = mixArm(a, tossUp[k.bowl], hold(c, k.grab + 0.08, k.toss - 0.05, k.toss + 0.05, k.toss + 0.4))
    }
    return a
  }
  const tip = new THREE.Vector3()
  const stirArm = (c: number) => armAt(cb, 'R', stirAt(c, tip), camera, 'low')
  const restSpoon = armAt(cb, 'R', new THREE.Vector3(K6.pan + 0.04, TOP6 + 0.32, K6.itemZ + 0.05), camera, 'low')
  const overPlate = armAt(cb, 'R', K6.plate.clone().add(new THREE.Vector3(0.0, 0.27, 0)), camera, 'low')
  const rArm = (c: number): Arm => {
    let a = mixArm(REST, restSpoon, hold(c, T06.step2[0] - 0.4, T06.step2[0], T06.plate[1] + 0.2, T06.plate[1] + 0.6))
    a = mixArm(a, stirArm(c), hold(c, T06.step2[0], T06.step2[0] + 0.2, T06.step2[1] - 0.15, T06.step2[1]))
    a = mixArm(a, overPlate, hold(c, T06.plate[0], T06.plate[0] + 0.35, T06.plate[1] - 0.15, T06.plate[1] + 0.15))
    return a
  }
  const cPose = (p: Pose, c: number) => {
    setArms(p, lArm(c), rArm(c))
    grip(p, 'R', 1)
    for (const k of picks) grip(p, 'L', hold(c, k.grab - 0.05, k.grab + 0.05, k.toss - 0.05, k.toss + 0.05))
    /* he looks at the card, then thinks (eyes up), then at his hands' work */
    const card = hold(c, T06.look[0], T06.look[0] + 0.25, T06.look[1] - 0.2, T06.look[1])
    to(p, 'headTurn', -0.5, card)
    to(p, 'lookX', -1, card)
    const think = hold(c, T06.look[1] - 0.15, T06.look[1] + 0.05, 1.55, 1.75)
    to(p, 'lookY', -0.6, think)
    to(p, 'lookX', 0.4, think)
    const work = hold(c, 1.6, 1.8, T06.plate[1], T06.plate[1] + 0.2)
    to(p, 'headNod', 0.25, work)
    to(p, 'lookY', 0.65, work)
    for (const k of picks) {
      const w = hold(c, k.grab - 0.3, k.grab - 0.1, k.toss, k.toss + 0.2)
      to(p, 'headTurn', -0.3, w)
      to(p, 'lookX', -0.7, w)
    }
    const after = hold(c, T06.served, T06.served + 0.3, T06.clear[0], T06.clear[1])
    to(p, 'headTurn', -0.35, after)
    to(p, 'lookX', -0.8, after)
  }
  const HB = devHold(HOLD06)
  const cp = person({ config: cb.cfg, dress: cookDress, seed: 2431, faces: [[0, 'neutral'], [T06.look[0], 'listening'], [T06.look[1] - 0.1, 'thinking'], [1.75, 'happy'], [T06.step2[0], 'thinking'], [T06.served, 'proud'], [8.6, 'neutral']], pose: cPose, loop: L06, height: cb.h, frames: F06, redraw, holdT: HB })
  const dp = person({ config: db.cfg, seed: 2432, faces: [[0, 'neutral'], [T06.show[0], 'happy'], [1.6, 'listening'], [T06.served, 'excited'], [T06.served + 1.0, 'happy'], [8.6, 'neutral']], pose: dPose, loop: L06, height: db.h, frames: F06, redraw, holdT: HB })
  cp.object.position.copy(cb.root)
  dp.object.position.copy(db.root)
  scene.add(cp.object, dp.object)
  const people = [cp, dp]
  /* props in hands: the spoon (right), the picked tomato / basil (left), the card (her right) */
  const sp = spoon()
  scene.add(sp)
  const picked = [sphere(0.026, mat(TOMATO, { roughness: 0.45 }), [0, 0, 0]), sphere(0.024, mat(BASIL, { roughness: 0.45 }), [0, 0, 0])]
  picked[1].scale.set(1.4, 0.5, 0.9)
  picked.forEach((m) => scene.add(flat(m)))
  const card = cardMesh(dishPhotoTex(), 0.2, 0.25)
  flat(card)
  scene.add(card)
  const cFront = frontArms(scene, cp, cb, camera, 'chef', 0.9)
  const dFront = frontArms(scene, dp, db, camera, 'diner', 0.1)
  const clk = slideClock('S24T06', scene, HB, people)
  const hand = new THREE.Vector3()
  const pan = panTop()
  return (t: number) => {
    const c = mod(clk.time(t), L06)
    const cq = frameT(c, L06, F06)
    people.forEach((s) => s.update(c, camera))
    const la = lArm(cq)
    const ra = rArm(cq)
    /* round 4: a hand is drawn in front only once it is up over the counter top (while it rises from his side it
       stays behind the counter, so it never shows through the counter's front) */
    const lUp = Math.max(...picks.map((k) => hold(cq, k.grab - 0.35, k.grab, k.toss + 0.05, k.toss + 0.4)))
    const rUp = hold(cq, T06.step2[0] - 0.4, T06.step2[0], T06.plate[1] + 0.2, T06.plate[1] + 0.6)
    const rOn = spoonOn(cq)
    cFront(lUp > 0.6 ? la : null, rUp > 0.6 ? ra : null)
    /* the spoon: in his right hand while he stirs and serves (down into the pan), laid by the hob otherwise */
    placeSpoon(sp, rOn, () => holdProp(sp, 'R', cb, ra, camera, 0.05, 0, hand, spoonZ(cq)))
    /* the picked things: in his left hand from the grab to the toss, then an arc into the pan */
    picks.forEach((k, i) => {
      const m = picked[i]
      m.visible = c >= k.grab && c < k.land
      if (!m.visible) return
      if (c < k.toss) {
        handWorld('L', cb.sh, la, cb.h, cb.root, camera, hand, 0.07)
        m.position.copy(hand)
      } else {
        handWorld('L', cb.sh, tossUp[k.bowl], cb.h, cb.root, camera, hand, 0.07)
        const q = seg(c, k.toss, k.land)
        m.position.lerpVectors(hand, pan, q)
        m.position.y += Math.sin(q * Math.PI) * 0.22
      }
    })
    /* the pan: pasta from the start; each pick shows up in it as it lands; it empties onto the plate */
    const out = seg(c, T06.plate[0] + 0.25, T06.plate[1])
    const refill = seg(c, T06.clear[0], T06.clear[1])
    panFood.food.visible = out < 0.999 || refill > 0.001
    panFood.food.scale.set(1.2, 0.9 * Math.max(0.05, 1 - out + refill), 1.0)
    panBits.forEach((b, i) => {
      const isTom = (b.material as THREE.MeshStandardMaterial).color.getHexString() === TOMATO.slice(1).toLowerCase()
      const at = isTom ? picks[0].land : picks[1].land
      b.visible = c >= at - 0.05 && out < 0.98
      void i
    })
    st(c, 1)
    /* the dish grows on the plate as the spoon serves it; it clears at the end */
    const serve = seg(c, T06.plate[0] + 0.3, T06.served) * (1 - refill)
    plateD.food.visible = serve > 0.01
    plateD.food.scale.setScalar(Math.max(0.01, serve))
    /* her card */
    const da = dArm(cq)
    handWorld('R', db.sh, da, db.h, db.root, camera, hand, 0.05)
    card.position.copy(hand).add(new THREE.Vector3(0.04, 0.09, 0))
    card.rotation.set(0, yawTo(db.root, camera) - 0.25, -0.05)
    const up = seg(c, T06.show[0], T06.show[1]) * (1 - seg(c, T06.clear[0], T06.clear[1]))
    card.scale.setScalar(Math.max(0.001, up))
    card.visible = up > 0.01
    dFront(null, up > 0.05 ? da : null)
  }
}

/* ------------------------------------------------------------------ T06 concept: the fixed recipe, step by step */

/** a recipe card: k + 1 dots (its place in the order) over a picture of its step (knife, spoon, plate); no words */
const recipeCardTex = (k: number) =>
  canvasTex(90, 130, (g) => {
    rr(g, 0, 0, 90, 130, 8, '#FFFFFF')
    for (let d = 0; d <= k; d++) {
      g.fillStyle = '#2D63FB'
      g.beginPath()
      g.arc(45 - k * 9 + d * 18, 20, 6.5, 0, TAU)
      g.fill()
    }
    rr(g, 12, 36, 66, 2, 1, '#E6ECF7')
    g.fillStyle = '#1F2E63'
    g.strokeStyle = '#1F2E63'
    g.lineCap = 'round'
    g.lineJoin = 'round'
    if (k === 0) {
      /* a knife over a cut tomato */
      g.beginPath()
      g.moveTo(18, 70)
      g.lineTo(62, 70)
      g.quadraticCurveTo(72, 76, 62, 82)
      g.lineTo(18, 82)
      g.closePath()
      g.fillStyle = '#9AA3B2'
      g.fill()
      rr(g, 6, 71, 16, 10, 3, '#1F2E63')
      g.fillStyle = TOMATO
      for (const x of [34, 48, 62]) {
        g.beginPath()
        g.ellipse(x, 104, 6, 9, 0, 0, TAU)
        g.fill()
      }
    } else if (k === 1) {
      /* a pot, a spoon in it */
      rr(g, 20, 78, 50, 30, 6, '#1F2E63')
      rr(g, 12, 82, 10, 6, 3, '#1F2E63')
      rr(g, 68, 82, 10, 6, 3, '#1F2E63')
      g.lineWidth = 5
      g.strokeStyle = '#C49A6C'
      g.beginPath()
      g.moveTo(58, 46)
      g.lineTo(44, 86)
      g.stroke()
      g.lineWidth = 2.5
      g.strokeStyle = '#9AA3B2'
      g.beginPath()
      g.arc(45, 64, 12, Math.PI * 1.1, Math.PI * 1.9)
      g.stroke()
    } else {
      /* a plate with the dish */
      g.fillStyle = '#E6ECF7'
      g.beginPath()
      g.ellipse(45, 92, 32, 14, 0, 0, TAU)
      g.fill()
      g.fillStyle = PASTA
      g.beginPath()
      g.ellipse(45, 86, 18, 11, 0, Math.PI, TAU)
      g.fill()
      g.fillStyle = TOMATO
      g.beginPath()
      g.arc(40, 80, 3.5, 0, TAU)
      g.arc(51, 82, 3.5, 0, TAU)
      g.fill()
      g.fillStyle = BASIL
      g.beginPath()
      g.ellipse(46, 76, 4, 2, 0.4, 0, TAU)
      g.fill()
    }
  })

function setupT06Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM06, AT06, FOV06)
  lights(scene, [0, 0.9, -0.6], 2.0, 4)
  kitchen(scene, 2.15, 0.02)
  /* the recipe stand at the counter's left end: a slanted board with the three cards in a row */
  const S = { x: K6.stand, z: -0.5, w: 0.5, h: 0.32 }
  const stand = new THREE.Group()
  stand.add(box(S.w, S.h, 0.025, mat('#C49A6C', { roughness: 0.55 }), [0, 0, 0], 0.01))
  stand.add(box(S.w, 0.03, 0.06, mat('#A9824F', { roughness: 0.55 }), [0, -S.h / 2 + 0.01, 0.04], 0.006))
  const cards = [0, 1, 2].map((k) => {
    const g = new THREE.Group()
    const lit = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.22), new THREE.MeshBasicMaterial({ color: '#2D63FB', transparent: true, opacity: 0, toneMapped: false }))
    lit.position.z = 0.014
    g.add(lit)
    g.add(picture(recipeCardTex(k), 0.13, 0.19, [0, 0, 0.018], { transparent: false }))
    const tick = picture(tickTex(), 0.065, 0.065, [0.055, 0.085, 0.024], { transparent: true })
    tick.visible = false
    g.add(tick)
    g.position.set(-0.155 + k * 0.155, 0.0, 0)
    stand.add(g)
    return { g, lit, tick }
  })
  stand.position.set(S.x, TOP6 + S.h / 2 + 0.02, S.z)
  stand.rotation.x = -0.22
  stand.rotation.y = 0.18
  scene.add(stand)
  scene.add(box(0.05, 0.05, 0.16, mat('#A9824F', { roughness: 0.55 }), [S.x, TOP6 + 0.025, S.z - 0.08], 0.008))
  /* the board with a tomato (it becomes slices), the pot on its hob, the plate */
  const BOARD = new THREE.Vector3(K6.board, TOP6, K6.itemZ + 0.02)
  scene.add(box(0.32, 0.022, 0.2, mat('#D3A877', { roughness: 0.6 }), [BOARD.x, TOP6 + 0.011, BOARD.z], 0.006))
  const tomato = sphere(0.045, mat(TOMATO, { roughness: 0.45 }), [BOARD.x + 0.03, TOP6 + 0.065, BOARD.z])
  scene.add(tomato)
  const slices = [0, 1, 2, 3].map((k) => {
    const s = cyl(0.035, 0.035, 0.012, mat(TOMATO, { roughness: 0.45 }), [BOARD.x - 0.02 + k * 0.035, TOP6 + 0.03, BOARD.z], 20)
    s.rotation.z = Math.PI / 2 - 0.25
    s.visible = false
    scene.add(s)
    return s
  })
  hob(scene, K6.pan)
  scene.add(cyl(0.11, 0.1, 0.13, mat('#C9D1DE', { metalness: 0.55, roughness: 0.3 }), [K6.pan, TOP6 + 0.075, K6.itemZ], 32))
  for (const sx of [-1, 1]) scene.add(box(0.05, 0.018, 0.03, mat('#5C6678', { roughness: 0.4 }), [K6.pan + sx * 0.13, TOP6 + 0.12, K6.itemZ], 0.006))
  const potFood = dish(false)
  potFood.food.scale.set(1.05, 0.5, 1.0)
  potFood.g.position.set(K6.pan, TOP6 + 0.11, K6.itemZ)
  scene.add(potFood.g)
  const potBits = potFood.food.children.slice(1) as THREE.Mesh[]
  const plateD = dish(true)
  plateD.g.position.copy(K6.plate).setY(TOP6)
  scene.add(plateD.g)
  const st = steam(scene, new THREE.Vector3(K6.pan, TOP6 + 0.12, K6.itemZ))

  /* the cook: looks at the card of each step first, then does exactly that step */
  const kb = body(COOK_CFG(), [K6.cook[0], 0, K6.cook[1]], 1.66)
  const chopAt = (c: number, out: THREE.Vector3) => {
    const k = Math.max(0, Math.sin((c - T06.step1[0]) * TAU * 1.6))
    return out.set(BOARD.x - 0.08, TOP6 + 0.11 + 0.08 * k, BOARD.z + 0.02)
  }
  const tip = new THREE.Vector3()
  const knifeArm = (c: number) => armAt(kb, 'L', chopAt(c, tip), camera, 'low')
  const stirArm = (c: number) => armAt(kb, 'R', stirAt(c, tip), camera, 'low')
  const restSpoon = armAt(kb, 'R', new THREE.Vector3(K6.pan + 0.04, TOP6 + 0.32, K6.itemZ + 0.05), camera, 'low')
  const overPlate = armAt(kb, 'R', K6.plate.clone().add(new THREE.Vector3(0.0, 0.27, 0)), camera, 'low')
  const chopping = (c: number) => hold(c, T06.step1[0] + 0.25, T06.step1[0] + 0.45, T06.step1[1] - 0.25, T06.step1[1])
  const lArm = (c: number): Arm => mixArm(REST, knifeArm(c), chopping(c))
  const rArm = (c: number): Arm => {
    let a = mixArm(REST, restSpoon, hold(c, T06.step2[0] - 0.4, T06.step2[0], T06.plate[1] + 0.2, T06.plate[1] + 0.6))
    a = mixArm(a, stirArm(c), hold(c, T06.step2[0] + 0.35, T06.step2[0] + 0.55, T06.step2[1] - 0.15, T06.step2[1]))
    a = mixArm(a, overPlate, hold(c, T06.plate[0], T06.plate[0] + 0.35, T06.plate[1] - 0.15, T06.plate[1] + 0.15))
    return a
  }
  const STEP_START = [T06.step1[0], T06.step2[0], T06.plate[0]]
  const kPose = (p: Pose, c: number) => {
    setArms(p, lArm(c), rArm(c))
    grip(p, 'R', 1)
    grip(p, 'L', chopping(c))
    const work = hold(c, 1.6, 1.8, T06.plate[1], T06.plate[1] + 0.2)
    to(p, 'headNod', 0.25, work)
    to(p, 'lookY', 0.65, work)
    /* before each step: a look at its card on the stand */
    STEP_START.forEach((s) => {
      const w = hold(c, s - 0.4, s - 0.2, s + 0.15, s + 0.35)
      to(p, 'headTurn', -0.55, w)
      to(p, 'lookX', -1, w)
      to(p, 'headNod', 0.1, w)
      to(p, 'lookY', 0.25, w)
    })
    const after = hold(c, T06.served, T06.served + 0.3, T06.clear[0], T06.clear[1])
    to(p, 'headTurn', -0.4, after)
    to(p, 'lookX', -0.85, after)
    to(p, 'headNod', 0.05, after)
    to(p, 'lookY', 0.1, after)
  }
  const HB = devHold(HOLD06)
  const kp = person({ config: kb.cfg, dress: cookDress, seed: 2441, faces: [[0, 'neutral'], [T06.step1[0] - 0.4, 'listening'], [T06.step1[0] + 0.2, 'thinking'], [T06.served, 'proud'], [8.6, 'neutral']], pose: kPose, loop: L06, height: kb.h, frames: F06, redraw, holdT: HB })
  kp.object.position.copy(kb.root)
  scene.add(kp.object)
  const people = [kp]
  const sp = spoon()
  const kn = knife()
  scene.add(sp, kn)
  const kFront = frontArms(scene, kp, kb, camera, 'cook', 0.9)
  const clk = slideClock('S24T06', scene, HB, people)
  const hand = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L06)
    const cq = frameT(c, L06, F06)
    kp.update(c, camera)
    const la = lArm(cq)
    const ra = rArm(cq)
    const rOn = spoonOn(cq)
    const rUp = hold(cq, T06.step2[0] - 0.4, T06.step2[0], T06.plate[1] + 0.2, T06.plate[1] + 0.6)
    kFront(chopping(cq) > 0.6 ? la : null, rUp > 0.6 ? ra : null)
    placeSpoon(sp, rOn, () => holdProp(sp, 'R', kb, ra, camera, 0.05, 0, hand, spoonZ(cq)))
    /* the knife: in her left hand while she chops, blade toward the tomato; laid by the board otherwise */
    if (chopping(cq) > 0.02) {
      holdProp(kn, 'L', kb, la, camera, 0.05, 0, hand)
    } else {
      kn.position.set(BOARD.x - 0.02, TOP6 + 0.03, BOARD.z + 0.12)
      kn.rotation.set(-Math.PI / 2, 0, 0.1)
    }
    const refill = seg(c, T06.clear[0], T06.clear[1])
    /* the tomato is cut into slices over the chop; the slices hop into the pot as step two begins */
    const cut = Math.floor(seg(c, T06.step1[0] + 0.5, T06.step1[1] - 0.3) * 4.999)
    tomato.visible = c < T06.step1[0] + 0.5 || c >= T06.clear[0]
    tomato.scale.setScalar(Math.max(0.01, c >= T06.clear[0] ? pop(c, T06.clear[0] + 0.1) : 1))
    slices.forEach((s, k) => {
      const hop = seg(c, T06.step2[0] + k * 0.08, T06.step2[0] + 0.3 + k * 0.08)
      s.visible = c >= T06.step1[0] + 0.5 && k < Math.max(1, cut) + (cut >= 4 ? 1 : 0) && hop < 0.99 && c < T06.clear[0]
      const base = new THREE.Vector3(BOARD.x - 0.02 + k * 0.035, TOP6 + 0.03, BOARD.z)
      s.position.lerpVectors(base, new THREE.Vector3(K6.pan, TOP6 + 0.14, K6.itemZ), hop)
      s.position.y += Math.sin(hop * Math.PI) * 0.12
    })
    potBits.forEach((b) => {
      const isTom = (b.material as THREE.MeshStandardMaterial).color.getHexString() === TOMATO.slice(1).toLowerCase()
      b.visible = isTom ? c >= T06.step2[0] + 0.4 : true
    })
    const out = seg(c, T06.plate[0] + 0.25, T06.plate[1])
    potFood.food.visible = out < 0.999 || refill > 0.001
    potFood.food.scale.set(1.05, 0.5 * Math.max(0.05, 1 - out + refill), 1.0)
    st(c, 1)
    const serve = seg(c, T06.plate[0] + 0.3, T06.served) * (1 - refill)
    plateD.food.visible = serve > 0.01
    plateD.food.scale.setScalar(Math.max(0.01, serve))
    /* the cards: the step running is lit; a done step is ticked */
    const ends = [T06.step1[1], T06.step2[1], T06.served]
    cards.forEach((k, i) => {
      const on = hold(c, STEP_START[i] - 0.4, STEP_START[i] - 0.2, ends[i] - 0.05, ends[i] + 0.15)
      ;(k.lit.material as THREE.MeshBasicMaterial).opacity = 0.9 * on
      k.g.scale.setScalar(1 + 0.08 * on)
      const done = c >= ends[i] && c < T06.clear[0] + 0.3
      k.tick.visible = done
      k.tick.scale.setScalar(Math.max(0.001, done ? pop(c, ends[i]) * (1 - seg(c, T06.clear[0], T06.clear[0] + 0.3)) : 0))
    })
  }
}

/* ================================================================== T09 · two courier companies / two provider plugins */

const L09 = 9
const F09 = 108
const HOLD09 = 7.55 /* both parcels in their vans (both resources in their clouds), the customer pleased */
const CAM09: V3 = [0, 2.75, 5.0]
const AT09: V3 = [0, 0.66, -1.0]
const FOV09 = 28.5
const CO = {
  /* company A: orange livery, a pickup slot; company B: blue livery, a drop box */
  a: { main: '#F28C28', dark: '#C8641A', pale: '#FFE3C7' },
  b: { main: '#2D63FB', dark: '#1F47C4', pale: '#D6E4FF' },
}
const T09 = {
  choose: [0.3, 1.65] as const,
  label1: [1.75, 2.2] as const,
  carry1: [2.3, 2.85] as const,
  post1: [2.85, 3.15] as const,
  van1: [3.25, 3.9] as const,
  pick2: [3.7, 4.25] as const,
  lift2: [4.25, 4.8] as const,
  label2: [5.0, 5.45] as const,
  carry2: [5.55, 6.1] as const,
  drop2: [6.1, 6.4] as const,
  van2: [6.55, 7.2] as const,
  clear: [8.3, 8.85] as const,
}
const P9 = {
  person: [0, -0.18] as const,
  /* round 4: the counters narrower and further out, the drop box nearer him, so the box no longer covers counter B
     and his elbows stay clear of both counters */
  kioskA: { x: -1.1, w: 0.72, z: -0.45, d: 0.5, h: 0.95 },
  kioskB: { x: 1.1, w: 0.72, z: -0.45, d: 0.5, h: 0.95 },
  dropBox: { x: 0.44, z: 0.06, w: 0.3, h: 0.74, d: 0.28 },
  shelf: { x: -0.4, z: -0.85, w: 0.42, h: 0.84 }, /* round 4: out from behind his left arm */
  vanZ: -2.6,
}
const PARCEL = { w: 0.28, h: 0.2, d: 0.24 }

/** a label form: a coloured header band, then A: a grid of boxes, B: ruled lines (the two formats differ) */
const formTex = (k: 'a' | 'b') =>
  canvasTex(100, 72, (g) => {
    rr(g, 0, 0, 100, 72, 5, '#FFFFFF')
    rr(g, 0, 0, 100, 14, 5, CO[k].main)
    g.fillStyle = CO[k].main
    g.strokeStyle = k === 'a' ? CO.a.dark : '#9AB4F5'
    g.lineWidth = 2
    if (k === 'a') {
      for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) g.strokeRect(9 + q * 14, 22 + r * 15, 11, 11)
    } else {
      for (let r = 0; r < 4; r++) {
        g.beginPath()
        g.moveTo(10, 28 + r * 11)
        g.lineTo(r === 3 ? 60 : 90, 28 + r * 11)
        g.stroke()
      }
      g.beginPath()
      g.arc(80, 60, 7, 0, TAU)
      g.stroke()
    }
  })
/** the parcel's faces: cardboard with a strip of tape */
const boxTex = () =>
  canvasTex(64, 64, (g) => {
    rr(g, 0, 0, 64, 64, 0, '#C99A62')
    rr(g, 26, 0, 12, 64, 0, '#E2C08E')
  })
/** a sign's face: a white parcel pictogram on the company colour (no words) */
const signTex = (k: 'a' | 'b') =>
  canvasTex(120, 36, (g) => {
    rr(g, 0, 0, 120, 36, 6, CO[k].main)
    g.fillStyle = '#FFFFFF'
    g.beginPath()
    g.moveTo(48, 12)
    g.lineTo(60, 6)
    g.lineTo(72, 12)
    g.lineTo(72, 28)
    g.lineTo(60, 32)
    g.lineTo(48, 28)
    g.closePath()
    g.fill()
    g.strokeStyle = CO[k].main
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(48, 12)
    g.lineTo(60, 17)
    g.lineTo(72, 12)
    g.moveTo(60, 17)
    g.lineTo(60, 32)
    g.stroke()
  })
function parcel(label?: THREE.Texture) {
  const g = new THREE.Group()
  const m = mat('#ffffff', { map: boxTex(), roughness: 0.75 })
  g.add(box(PARCEL.w, PARCEL.h, PARCEL.d, m, [0, 0, 0], 0.01))
  let lab: THREE.Mesh | null = null
  if (label) {
    lab = picture(label, 0.15, 0.108, [0.03, -0.01, PARCEL.d / 2 + 0.003], { transparent: false })
    lab.visible = false
    g.add(lab)
  }
  return { g, lab }
}
/** a delivery van, side-on along x, its open back toward the middle (dir: -1 = back at its right, +1 = back at its left) */
function van(scene: THREE.Scene, xBack: number, dir: 1 | -1, k: 'a' | 'b') {
  const g = new THREE.Group()
  const body = mat(CO[k].main, { roughness: 0.42 })
  const col = mat('#FFFFFF', { roughness: 0.45 })
  const L = 1.2
  const cx = -dir * (L / 2)
  g.add(box(L, 0.8, 0.62, body, [cx, 0.66, 0], 0.05))
  g.add(flat(box(L - 0.06, 0.05, 0.005, col, [cx, 0.36, 0.312])))
  /* the side door slid open toward the cab: the dark cargo opening, the door with the company's sign on it */
  g.add(flat(box(0.42, 0.56, 0.006, mat('#22283A', { roughness: 0.85 }), [-dir * 0.36, 0.7, 0.313])))
  g.add(flat(box(0.46, 0.03, 0.03, mat('#9AA3B2', { metalness: 0.5, roughness: 0.4 }), [-dir * 0.36, 0.43, 0.33])))
  g.add(box(0.44, 0.62, 0.025, body, [-dir * 0.84, 0.68, 0.335], 0.01))
  g.add(picture(signTex(k), 0.34, 0.1, [-dir * 0.84, 0.8, 0.349], { transparent: false }))
  /* the cab, the windscreen, the wheels */
  const cabX = -dir * (L + 0.18)
  g.add(box(0.42, 0.56, 0.6, body, [cabX, 0.54, 0], 0.05))
  g.add(flat(box(0.26, 0.2, 0.005, mat('#BFE0F5', { roughness: 0.15, emissive: new THREE.Color('#CFE8FA'), emissiveIntensity: 0.3 }), [cabX + dir * 0.03, 0.68, 0.302])))
  g.add(flat(box(0.42, 0.05, 0.005, col, [cabX, 0.36, 0.302])))
  for (const wx of [cx - dir * 0.3, cabX]) {
    const w = cyl(0.13, 0.13, 0.08, mat('#2C3545', { roughness: 0.6 }), [wx, 0.14, 0.29], 24)
    w.rotation.x = Math.PI / 2
    g.add(w)
    const hub = cyl(0.05, 0.05, 0.085, mat('#C9D1DE', { metalness: 0.5, roughness: 0.3 }), [wx, 0.14, 0.29], 16)
    hub.rotation.x = Math.PI / 2
    g.add(flat(hub))
  }
  g.position.set(xBack, 0, P9.vanZ)
  scene.add(g)
  return { g, floor: new THREE.Vector3(xBack - dir * 0.36, 0.45 + PARCEL.h / 2, P9.vanZ + 0.34) }
}
/** a courier counter: the counter, a back board, posts and an awning with the company's sign */
function kiosk(scene: THREE.Scene, K: { x: number; w: number; z: number; d: number; h: number }, k: 'a' | 'b') {
  scene.add(box(K.w, K.h - 0.04, K.d, mat(CO[k].main, { roughness: 0.5 }), [K.x, (K.h - 0.04) / 2, K.z], 0.015))
  scene.add(flat(box(K.w - 0.12, K.h - 0.3, 0.01, mat(CO[k].dark, { roughness: 0.5 }), [K.x, (K.h - 0.04) / 2, K.z + K.d / 2 + 0.003], 0.01)))
  scene.add(box(K.w + 0.04, 0.04, K.d + 0.04, mat('#FFFFFF', { roughness: 0.35 }), [K.x, K.h - 0.02, K.z], 0.01))
  /* the company's sign on the counter's front */
  scene.add(picture(signTex(k), 0.5, 0.15, [K.x, K.h * 0.62, K.z + K.d / 2 + 0.01], { transparent: false }))
}

function setupT09Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#D9EAF8')
  setCam(camera, CAM09, AT09, FOV09)
  lights(scene, [0, 0.8, -0.8], 2.0, 5)
  /* the street: paving, a kerb, the building behind with its windows */
  scene.add(floorPlane(12, 9, mat('#ffffff', { map: tileTex('#E6E1D8', '#CFC7B9', 2, [10, 8]), roughness: 0.9 }), [0, 0, 1.2]))
  scene.add(floorPlane(12, 1.3, mat('#B8BDC7', { roughness: 0.9 }), [0, 0.003, -2.6]))
  scene.add(flat(box(12, 3.6, 0.1, mat('#F2E3C6', { roughness: 0.9, emissive: new THREE.Color('#F2E3C6'), emissiveIntensity: 0.3 }), [0, 1.8, -3.35])))
  for (const x of [-2.1, -0.7, 0.7, 2.1]) {
    scene.add(flat(box(0.7, 0.62, 0.03, mat('#FFFFFF', { roughness: 0.5 }), [x, 1.95, -3.28], 0.01)))
    scene.add(flat(box(0.62, 0.54, 0.01, mat('#BFE0F5', { roughness: 0.2, emissive: new THREE.Color('#CFE8FA'), emissiveIntensity: 0.5 }), [x, 1.95, -3.26])))
  }
  /* the two vans (backs open toward the middle), the two counters, the forms, the slot and the drop box */
  /* round 4: the vans a little further out, so the posted parcel in van A's door sits clear of the shelf's parcel */
  const vanA = van(scene, -0.6, 1, 'a')
  const vanB = van(scene, 0.6, -1, 'b')
  kiosk(scene, P9.kioskA, 'a')
  kiosk(scene, P9.kioskB, 'b')
  const KA = P9.kioskA
  const KB = P9.kioskB
  /* company A's pickup slot: an opening in the counter's inner side */
  const slotX = KA.x + KA.w / 2 + 0.004
  const slot = box(0.005, 0.26, 0.34, mat('#2C3545', { roughness: 0.8 }), [slotX, 0.62, KA.z], 0.004)
  scene.add(flat(slot))
  scene.add(flat(box(0.008, 0.04, 0.4, mat(CO.a.dark, { roughness: 0.5 }), [slotX + 0.002, 0.77, KA.z])))
  /* company B's drop box: a blue post box with a flap on top */
  const DB = P9.dropBox
  scene.add(box(DB.w, DB.h, DB.d, mat(CO.b.main, { roughness: 0.45 }), [DB.x, DB.h / 2, DB.z], 0.03))
  scene.add(flat(box(DB.w + 0.03, 0.04, DB.d + 0.03, mat(CO.b.dark, { roughness: 0.45 }), [DB.x, DB.h + 0.02, DB.z], 0.01)))
  scene.add(flat(box(DB.w - 0.06, 0.01, 0.06, mat('#1B2550', { roughness: 0.8 }), [DB.x, DB.h + 0.045, DB.z])))
  scene.add(picture(signTex('b'), 0.24, 0.072, [DB.x, DB.h * 0.62, DB.z + DB.d / 2 + 0.004], { transparent: false }))
  const flap = new THREE.Group()
  flap.add(box(DB.w - 0.04, 0.012, 0.09, mat(CO.b.dark, { roughness: 0.45 }), [0, 0, -0.045], 0.004))
  flap.position.set(DB.x, DB.h + 0.05, DB.z + 0.05)
  scene.add(flap)
  /* the two label forms on the counters */
  const formA = formTex('a')
  const formB = formTex('b')
  const formAt = [new THREE.Vector3(KA.x + 0.22, KA.h + 0.006, KA.z + 0.08), new THREE.Vector3(KB.x - 0.22, KB.h + 0.006, KB.z + 0.08)]
  ;[formA, formB].forEach((tx, i) => {
    const f = picture(tx, 0.2, 0.144, [0, 0, 0], { transparent: false })
    f.rotation.x = -Math.PI / 2
    f.position.copy(formAt[i])
    scene.add(f)
  })
  /* the shelf behind him with the second parcel */
  const SH = P9.shelf
  scene.add(box(SH.w, 0.04, 0.34, mat('#C49A6C', { roughness: 0.55 }), [SH.x, SH.h - 0.02, SH.z], 0.008))
  for (const sx of [-1, 1]) scene.add(box(0.04, SH.h - 0.04, 0.3, mat('#A9824F', { roughness: 0.6 }), [SH.x + sx * (SH.w / 2 - 0.03), (SH.h - 0.04) / 2, SH.z]))
  const shelfP = new THREE.Vector3(SH.x, SH.h + PARCEL.h / 2, SH.z)

  /* the customer */
  const pb = body(who(CAST_PRESETS.dev, { name: 'Customer', skinTone: 'wheatish', hair: { style: 'curly', color: 'black' }, outfit: { top: 'hoodie', topColor: '#14B8A6', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#F2F2F5' }, accessories: { glasses: 'round', beard: 'stubble', watch: true } }), [P9.person[0], 0, P9.person[1]], 1.68)
  const yaw = yawTo(pb.root, camera)
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
  /* where he holds a parcel: in front of his belly */
  const HOLDP = rigToWorld({ x: 200, y: 322 }, pb.h, pb.root, camera, new THREE.Vector3())
  towardCamera(HOLDP, camera, 0.2)
  const slotNear = new THREE.Vector3(KA.x + KA.w / 2 + 0.2, 0.66, KA.z + 0.05)
  const slotIn = new THREE.Vector3(KA.x + KA.w / 2 - 0.25, 0.62, KA.z)
  const overBox = new THREE.Vector3(DB.x, DB.h + 0.16, DB.z)
  const inBox = new THREE.Vector3(DB.x, DB.h - 0.25, DB.z)
  const p1 = new THREE.Vector3()
  const p2 = new THREE.Vector3()
  /** parcel 1's centre at loop time c (null: not in his hands) */
  const parcel1 = (c: number, out: THREE.Vector3): boolean => {
    if (c >= T09.post1[0]) return false
    out.copy(HOLDP).lerp(slotNear, seg(c, T09.carry1[0], T09.carry1[1]))
    return true
  }
  const parcel2 = (c: number, out: THREE.Vector3): boolean => {
    if (c < T09.pick2[1] || c >= T09.drop2[0] || c >= T09.clear[0]) return false
    out.copy(shelfP).lerp(HOLDP, seg(c, T09.lift2[0], T09.lift2[1]))
    out.lerp(overBox, seg(c, T09.carry2[0], T09.carry2[1]))
    return true
  }
  const handsOn = (P: THREE.Vector3): [Arm, Arm] => [
    armAt(pb, 'L', P.clone().addScaledVector(right, -PARCEL.w / 2 - 0.02), camera, 'low'),
    armAt(pb, 'R', P.clone().addScaledVector(right, PARCEL.w / 2 + 0.02), camera, 'low'),
  ]
  const tmp = new THREE.Vector3()
  const arms = (c: number): [Arm, Arm] => {
    if (parcel1(c, tmp) || parcel2(c, tmp)) return handsOn(tmp)
    /* the hands let go after posting, reach for the shelf, come back after the drop */
    const [aL, aR] = handsOn(shelfP)
    const reachK = c < T09.pick2[1] ? seg(c, T09.pick2[0], T09.pick2[1]) : 0
    const after1 = seg(c, T09.post1[0], T09.post1[0] + 0.4)
    const [hl, hr] = handsOn(slotNear)
    const back1 = c < T09.pick2[0] ? 1 - after1 : 0
    let L = mixArm(REST, hl, back1)
    let R = mixArm(REST, hr, back1)
    L = mixArm(L, aL, reachK)
    R = mixArm(R, aR, reachK)
    const [ol, or] = handsOn(overBox)
    const back2 = c >= T09.drop2[0] && c < T09.clear[0] ? 1 - seg(c, T09.drop2[0] + 0.1, T09.drop2[0] + 0.5) : 0
    L = mixArm(L, ol, back2)
    R = mixArm(R, or, back2)
    /* at the reset, the first parcel comes back into his hands */
    const [rl, rr2] = handsOn(HOLDP)
    const re = seg(c, T09.clear[0], T09.clear[1])
    return [mixArm(L, rl, re), mixArm(R, rr2, re)]
  }
  const pPose = (p: Pose, c: number) => {
    const [L, R] = arms(c)
    setArms(p, L, R)
    const holding = parcel1(c, tmp) || parcel2(c, tmp) ? 1 : 0
    grip(p, 'L', holding * 0.6)
    grip(p, 'R', holding * 0.6)
    /* choosing: a look at each company, then back to the first */
    const ch = T09.choose
    to(p, 'headTurn', -0.5, hold(c, ch[0], ch[0] + 0.2, 0.75, 0.95))
    to(p, 'lookX', -1, hold(c, ch[0], ch[0] + 0.2, 0.75, 0.95))
    to(p, 'headTurn', 0.5, hold(c, 0.85, 1.05, 1.35, 1.5))
    to(p, 'lookX', 1, hold(c, 0.85, 1.05, 1.35, 1.5))
    const wA = hold(c, 1.45, 1.65, T09.post1[1], T09.post1[1] + 0.2)
    to(p, 'headTurn', -0.45, wA)
    to(p, 'lookX', -0.95, wA)
    to(p, 'headNod', 0.15, wA)
    const wS = hold(c, T09.pick2[0] - 0.2, T09.pick2[0], T09.lift2[0], T09.lift2[0] + 0.2)
    to(p, 'headTurn', -0.3, wS)
    to(p, 'lookX', -0.7, wS)
    const wB = hold(c, T09.lift2[1] - 0.2, T09.lift2[1], T09.drop2[1], T09.drop2[1] + 0.2)
    to(p, 'headTurn', 0.45, wB)
    to(p, 'lookX', 0.95, wB)
    to(p, 'headNod', 0.15, wB)
    to(p, 'headNod', 0.25, hold(c, T09.van2[1], T09.van2[1] + 0.15, T09.van2[1] + 0.3, T09.van2[1] + 0.45))
  }
  const HB = devHold(HOLD09)
  const sp = person({ config: pb.cfg, dress: withTop(BAG('#2C3545', '#3E4A66')), seed: 2451, faces: [[0, 'neutral'], [T09.choose[0], 'thinking'], [T09.label1[0], 'happy'], [T09.pick2[0], 'neutral'], [T09.label2[0], 'happy'], [T09.van2[1], 'proud'], [8.6, 'neutral']], pose: pPose, loop: L09, height: pb.h, frames: F09, redraw, holdT: HB })
  sp.object.position.copy(pb.root)
  scene.add(sp.object)
  const people = [sp]
  const front = frontArms(scene, sp, pb, camera, 'cust', 0.3)
  /* the two parcels, each with its company's label (on once it has flown from the form) */
  const P1 = parcel(formA)
  const P2 = parcel(formB)
  scene.add(P1.g, P2.g)
  const flyLab = [picture(formA, 0.15, 0.108, [0, 0, 0], { transparent: false, side: THREE.DoubleSide }), picture(formB, 0.15, 0.108, [0, 0, 0], { transparent: false, side: THREE.DoubleSide })]
  flyLab.forEach((m) => scene.add(m))
  const clk = slideClock('S24T09', scene, HB, people)
  const q = new THREE.Vector3()
  const face = (g: THREE.Object3D) => (g.rotation.y = yaw)
  return (t: number) => {
    const c = mod(clk.time(t), L09)
    const cq = frameT(c, L09, F09)
    sp.update(c, camera)
    const [aL, aR] = arms(cq)
    const holdsAny = parcel1(cq, q) || parcel2(cq, q) || (cq >= T09.pick2[0] && cq < T09.pick2[1] + 0.05)
    front(holdsAny ? aL : null, holdsAny ? aR : null)
    const re = seg(c, T09.clear[0], T09.clear[1])
    /* parcel 1: in his hands, into the slot, then out the back into van A */
    face(P1.g)
    if (parcel1(cq, p1)) P1.g.position.copy(p1)
    else if (c < T09.van1[0]) P1.g.position.lerpVectors(slotNear, slotIn, seg(c, T09.post1[0], T09.post1[1]))
    else {
      const k = seg(c, T09.van1[0], T09.van1[1])
      P1.g.position.lerpVectors(new THREE.Vector3(KA.x + 0.25, 0.9, KA.z - 0.3), vanA.floor, k)
      P1.g.position.y += Math.sin(k * Math.PI) * 0.45
    }
    P1.g.visible = !(c >= T09.post1[1] && c < T09.van1[0])
    if (c >= T09.clear[0]) {
      P1.g.position.copy(HOLDP)
      P1.g.scale.setScalar(Math.max(0.001, re))
    } else P1.g.scale.setScalar(1)
    /* parcel 2: on the shelf, in his hands, into the drop box, then out to van B */
    face(P2.g)
    if (parcel2(cq, p2)) P2.g.position.copy(p2)
    else if (c < T09.pick2[1]) P2.g.position.copy(shelfP)
    else if (c < T09.van2[0]) P2.g.position.lerpVectors(overBox, inBox, seg(c, T09.drop2[0], T09.drop2[1]))
    else {
      const k = seg(c, T09.van2[0], T09.van2[1])
      P2.g.position.lerpVectors(new THREE.Vector3(DB.x, DB.h + 0.1, DB.z - 0.1), vanB.floor, k)
      P2.g.position.y += Math.sin(k * Math.PI) * 0.45
    }
    P2.g.visible = !(c >= T09.drop2[1] && c < T09.van2[0])
    if (c >= T09.clear[0]) {
      P2.g.position.copy(shelfP)
      P2.g.scale.setScalar(Math.max(0.001, re))
    } else P2.g.scale.setScalar(1)
    /* the labels fly from their forms onto the parcels */
    const lab = [
      { L: T09.label1, P: P1, i: 0 },
      { L: T09.label2, P: P2, i: 1 },
    ]
    lab.forEach(({ L, P, i }) => {
      P.lab!.visible = c >= L[1] && c < T09.clear[0]
      const m = flyLab[i]
      m.visible = c >= L[0] && c < L[1]
      if (!m.visible) return
      const k = seg(c, L[0], L[1])
      const to3 = P.g.position.clone().add(new THREE.Vector3(0.03, -0.01, PARCEL.d / 2 + 0.01))
      m.position.lerpVectors(formAt[i], to3, k)
      m.position.y += Math.sin(k * Math.PI) * 0.25
      m.rotation.set(lerp(-Math.PI / 2, 0, k), yaw, 0)
    })
    /* the drop box flap opens for the drop; the vans settle as each takes its parcel */
    flap.rotation.x = -1.1 * hold(c, T09.drop2[0] - 0.25, T09.drop2[0], T09.drop2[1], T09.drop2[1] + 0.25)
    vanA.g.position.y = 0.025 * Math.sin(seg(c, T09.van1[1], T09.van1[1] + 0.45) * Math.PI * 2) * (1 - seg(c, T09.van1[1] + 0.2, T09.van1[1] + 0.45))
    vanB.g.position.y = 0.025 * Math.sin(seg(c, T09.van2[1], T09.van2[1] + 0.45) * Math.PI * 2) * (1 - seg(c, T09.van2[1] + 0.2, T09.van2[1] + 0.45))
  }
}

/* ------------------------------------------------------------------ T09 concept: one resource, two provider plugins */

function cloudMesh(scene: THREE.Scene, at: THREE.Vector3, tint: string) {
  const g = new THREE.Group()
  const m = mat(tint, { roughness: 0.85, emissive: new THREE.Color(tint), emissiveIntensity: 0.35 })
  for (const [x, y, r] of [[-0.32, 0, 0.2], [-0.12, 0.1, 0.26], [0.14, 0.12, 0.24], [0.34, 0.0, 0.19], [0.0, -0.06, 0.22]] as const) {
    const s = sphere(r, m, [x, y, 0])
    s.scale.z = 0.7
    g.add(flat(s))
  }
  g.position.copy(at)
  scene.add(g)
  return g
}
/** the resource: one glossy cube, the same every time */
function resourceCube() {
  const g = new THREE.Group()
  g.add(box(0.2, 0.2, 0.2, mat('#7FA4FF', { roughness: 0.25, metalness: 0.1, emissive: new THREE.Color('#2D63FB'), emissiveIntensity: 0.25 }), [0, 0, 0], 0.03))
  return g
}
/** what plugin A makes of it: three flat orange-trimmed slabs, stacked (its own way) */
function outA() {
  const g = new THREE.Group()
  for (let k = 0; k < 3; k++) {
    g.add(box(0.3, 0.075, 0.22, mat('#FFFFFF', { roughness: 0.35 }), [0, k * 0.085, 0], 0.015))
    g.add(flat(box(0.27, 0.02, 0.004, mat(CO.a.main, { roughness: 0.4 }), [0, k * 0.085, 0.112])))
  }
  return g
}
/** what plugin B makes of it: a round blue drum with two light rings (another way) */
function outB() {
  const g = new THREE.Group()
  g.add(cyl(0.12, 0.12, 0.24, mat(CO.b.main, { roughness: 0.3 }), [0, 0.085, 0], 32))
  for (const y of [0.02, 0.15]) g.add(flat(new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.012, 10, 32), mat('#D6E4FF', { roughness: 0.3 })).translateY(y).rotateX(Math.PI / 2)))
  return g
}

function setupT09Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, [0, 1.75, 4.9], [0, 1.08, -0.7], 33)
  lights(scene, [0, 0.8, -0.8], 2.0, 5)
  scene.add(floorPlane(12, 9, mat('#ffffff', { map: tileTex('#E3EAF8', '#C9D5EC', 2, [12, 9]), roughness: 0.8 }), [0, 0, 1.2]))
  scene.add(flat(box(12, 4, 0.1, mat('#EEF2FA', { roughness: 0.95, emissive: new THREE.Color('#EEF2FA'), emissiveIntensity: 0.6 }), [0, 2, -2.7])))
  /* the resource's pedestal in the middle, a belt out to each plugin */
  const PED = new THREE.Vector3(0, 0.55, -0.4)
  scene.add(cyl(0.2, 0.24, 0.45, mat('#FFFFFF', { roughness: 0.35 }), [0, 0.225, PED.z], 32))
  scene.add(flat(cyl(0.21, 0.21, 0.02, mat('#2D63FB', { roughness: 0.4 }), [0, 0.45, PED.z], 32)))
  const beltM = mat('#5C6678', { roughness: 0.5 })
  for (const sx of [-1, 1]) {
    scene.add(box(0.62, 0.06, 0.26, beltM, [sx * 0.52, 0.42, PED.z], 0.02))
    for (let k = 0; k < 5; k++) scene.add(flat(box(0.02, 0.006, 0.24, mat('#8E98AA'), [sx * (0.26 + k * 0.12), 0.453, PED.z])))
    for (const x of [0.28, 0.76]) scene.add(box(0.04, 0.4, 0.04, beltM, [sx * x, 0.2, PED.z]))
  }
  /* plugin A: a boxy orange machine; plugin B: a round blue one; each plugged in on top, its cable up to its cloud */
  const MA = new THREE.Vector3(-1.08, 0, PED.z)
  const MB = new THREE.Vector3(1.08, 0, PED.z)
  const bodyA = new THREE.Group()
  bodyA.add(box(0.62, 0.78, 0.56, mat(CO.a.main, { roughness: 0.45 }), [0, 0.39, 0], 0.05))
  bodyA.add(flat(box(0.5, 0.3, 0.01, mat(CO.a.dark, { roughness: 0.5 }), [0, 0.42, 0.284], 0.02)))
  bodyA.add(flat(box(0.02, 0.26, 0.24, mat('#2C3545', { roughness: 0.8 }), [0.31, 0.5, 0])))
  bodyA.position.copy(MA)
  scene.add(bodyA)
  const bodyB = new THREE.Group()
  bodyB.add(cyl(0.32, 0.34, 0.78, mat(CO.b.main, { roughness: 0.4 }), [0, 0.39, 0], 40))
  bodyB.add(flat(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.02, 10, 40), mat(CO.b.dark, { roughness: 0.4 })).translateY(0.6).rotateX(Math.PI / 2)))
  bodyB.add(flat(box(0.02, 0.26, 0.24, mat('#1B2550', { roughness: 0.8 }), [-0.33, 0.5, 0])))
  bodyB.position.copy(MB)
  scene.add(bodyB)
  /* the turning part of each: A's gear on its front, B's rotor ring on its top */
  const gearA = new THREE.Group()
  const gm = mat('#FFFFFF', { roughness: 0.35 })
  gearA.add(cyl(0.09, 0.09, 0.03, gm, [0, 0, 0], 24).rotateX(Math.PI / 2))
  for (let k = 0; k < 8; k++) {
    const tth = box(0.04, 0.05, 0.03, gm, [Math.cos((k / 8) * TAU) * 0.1, Math.sin((k / 8) * TAU) * 0.1, 0])
    tth.rotation.z = (k / 8) * TAU
    gearA.add(tth)
  }
  gearA.position.set(MA.x - 0.08, 0.42, MA.z + 0.3)
  scene.add(flat(gearA))
  const rotorB = new THREE.Group()
  for (let k = 0; k < 3; k++) {
    const blade = box(0.42, 0.03, 0.07, mat('#FFFFFF', { roughness: 0.35 }), [0, 0, 0], 0.01)
    blade.rotation.y = (k / 3) * Math.PI
    rotorB.add(blade)
  }
  rotorB.position.set(MB.x, 0.82, MB.z)
  scene.add(flat(rotorB))
  /* the plugs and cables, the clouds */
  const CLA = new THREE.Vector3(-1.08, 2.02, -0.75)
  const CLB = new THREE.Vector3(1.08, 2.02, -0.75)
  cloudMesh(scene, CLA, '#FFE9D2')
  cloudMesh(scene, CLB, '#DCE7FF')
  const plug = (x: number, col: string, y0: number, cl: THREE.Vector3) => {
    scene.add(box(0.16, 0.06, 0.16, mat('#2C3545', { roughness: 0.5 }), [x, y0 + 0.03, PED.z], 0.015))
    scene.add(box(0.12, 0.14, 0.1, mat(col, { roughness: 0.4 }), [x, y0 + 0.13, PED.z], 0.02))
    const cable = new THREE.CatmullRomCurve3([new THREE.Vector3(x, y0 + 0.2, PED.z), new THREE.Vector3(x + (x < 0 ? -0.18 : 0.18), y0 + 0.65, PED.z - 0.1), new THREE.Vector3(cl.x + (x < 0 ? -0.1 : 0.1), cl.y - 0.25, cl.z)])
    scene.add(flat(new THREE.Mesh(new THREE.TubeGeometry(cable, 40, 0.018, 10), mat('#2C3545', { roughness: 0.5 }))))
    return cable
  }
  const cabA = plug(MA.x + 0.12, CO.a.main, 0.78, CLA)
  const cabB = plug(MB.x - 0.1, CO.b.main, 0.78, CLB)
  /* the moving parts: the two cubes (the same resource), the two results, the rides up to the clouds */
  const cube1 = resourceCube()
  const cube2 = resourceCube()
  const rA = outA()
  const rB = outB()
  scene.add(cube1, cube2, rA, rB)
  const glowA = halo('rgba(242,140,40,0.9)', 0.9)
  const glowB = halo('rgba(45,99,251,0.9)', 0.9)
  glowA.position.set(MA.x, 0.5, MA.z + 0.35)
  glowB.position.set(MB.x, 0.5, MB.z + 0.4)
  scene.add(glowA, glowB)
  const topCube = PED.clone().add(new THREE.Vector3(0, 0.0, 0))
  const intoA = new THREE.Vector3(MA.x + 0.36, 0.55, PED.z)
  const intoB = new THREE.Vector3(MB.x - 0.38, 0.55, PED.z)
  const outFromA = new THREE.Vector3(MA.x - 0.05, 0.95, PED.z + 0.1)
  const outFromB = new THREE.Vector3(MB.x, 0.95, PED.z + 0.1)
  const restA = CLA.clone().add(new THREE.Vector3(0.0, -0.06, 0.32))
  const restB = CLB.clone().add(new THREE.Vector3(0.0, -0.12, 0.32))
  const HB = devHold(HOLD09)
  const clk = slideClock('S24T09', scene, HB, [])
  return (t: number) => {
    const c = mod(clk.time(t), L09)
    const re = seg(c, T09.clear[0], T09.clear[1])
    /* cube 1: on the pedestal, along the belt into A (with the parcel's carry and post) */
    cube1.visible = c < T09.post1[1] || c >= T09.clear[0]
    if (c >= T09.clear[0]) {
      cube1.position.copy(topCube)
      cube1.scale.setScalar(Math.max(0.001, re))
    } else {
      cube1.scale.setScalar(1)
      cube1.position.lerpVectors(topCube, intoA, seg(c, T09.carry1[0], T09.post1[1]))
    }
    /* A works (gear turns, glow), its result comes out of the top and rides the cable up into its cloud */
    const workA = hold(c, T09.post1[0], T09.post1[1], T09.van1[0], T09.van1[0] + 0.2)
    gearA.rotation.z = -seg(c, T09.post1[0], T09.van1[1]) * TAU * 1.5
    bodyA.position.x = MA.x + 0.008 * Math.sin(c * 60) * workA
    setOp(glowA, 0.6 * workA)
    glowA.quaternion.copy(camera.quaternion)
    rA.visible = c >= T09.van1[0] - 0.05 && c < T09.clear[1]
    if (rA.visible) {
      const k = seg(c, T09.van1[0], T09.van1[1])
      if (k < 1) cabA.getPoint(k, rA.position).lerp(outFromA, k < 0.15 ? 1 - k / 0.15 : 0)
      else rA.position.copy(restA)
      if (k >= 1) rA.position.copy(restA)
      rA.scale.setScalar(Math.max(0.001, lerp(0.6, 1, seg(c, T09.van1[0], T09.van1[0] + 0.3)) * (1 - re)))
    }
    /* cube 2: rises onto the pedestal (with the second parcel), along the belt into B */
    cube2.visible = c >= T09.pick2[0] && c < T09.drop2[1]
    if (cube2.visible) {
      const up = seg(c, T09.pick2[0], T09.lift2[0])
      cube2.position.lerpVectors(topCube.clone().setY(PED.y - 0.25), topCube, up)
      cube2.position.lerp(intoB, seg(c, T09.carry2[0], T09.drop2[1]))
      cube2.scale.setScalar(Math.max(0.001, up))
    }
    const workB = hold(c, T09.drop2[0], T09.drop2[1], T09.van2[0], T09.van2[0] + 0.2)
    rotorB.rotation.y = seg(c, T09.drop2[0], T09.van2[1]) * TAU * 2
    bodyB.position.x = MB.x + 0.008 * Math.sin(c * 60) * workB
    setOp(glowB, 0.6 * workB)
    glowB.quaternion.copy(camera.quaternion)
    rB.visible = c >= T09.van2[0] - 0.05 && c < T09.clear[1]
    if (rB.visible) {
      const k = seg(c, T09.van2[0], T09.van2[1])
      if (k < 1) cabB.getPoint(k, rB.position).lerp(outFromB, k < 0.15 ? 1 - k / 0.15 : 0)
      else rB.position.copy(restB)
      rB.scale.setScalar(Math.max(0.001, lerp(0.6, 1, seg(c, T09.van2[0], T09.van2[0] + 0.3)) * (1 - re)))
    }
  }
}

/* ------------------------------------------------------------------ exports */

type Fig = { step?: number }
const card = (id: string, setup: (k: StageKit) => Update, holdT: number) => {
  const F = ({ step = 0 }: Fig) => (
    <ClockCard id={id} w={W} h={H}>
      <ThreeStage w={W} h={H} step={step} holdT={holdT} setup={setup} />
    </ClockCard>
  )
  return F as unknown as (p: Record<string, unknown>) => ReactNode
}

export const figures: Record<string, (p: Record<string, unknown>) => ReactNode> = {
  H_T01Everyday: card('S24T01', setupT01Everyday, devHold(HOLD01)),
  H_T01Concept: card('S24T01', setupT01Concept, devHold(HOLD01)),
  H_T06Everyday: card('S24T06', setupT06Everyday, devHold(HOLD06)),
  H_T06Concept: card('S24T06', setupT06Concept, devHold(HOLD06)),
  H_T09Everyday: card('S24T09', setupT09Everyday, devHold(HOLD09)),
  H_T09Concept: card('S24T09', setupT09Concept, devHold(HOLD09)),
}
export const css = ''
