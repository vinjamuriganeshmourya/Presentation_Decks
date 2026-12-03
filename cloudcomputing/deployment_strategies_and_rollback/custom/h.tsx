import { useEffect, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { castSprite, ThreeStage, mat, mesh, CAST_IDLE, CAST_PRESETS, castClip, type CharacterConfig, type Pose, type StageKit, type Timeline, type Update } from '@/engine/three-stage'
import { buildSkin } from '@/decks/figures/cast/skins/config'
import type { Skin } from '@/decks/figures/cast/skins/types'
import { useHeld } from '@/engine/figkit'

/**
 * BUILDER H · SESSION 26 (Deployment Strategies & Rollback) ANALOGIES, real-time 3D on the engine's
 * `@/engine/three-stage`, built the way Session 24's h.tsx is (its helpers are copied below unchanged: maths, textures,
 * the IK hands, the slide clock, the forearms-in-front overlay; Session 22's typist desk): a perspective camera on a real
 * place, Character Lab people from `castSprite` at a fixed `px: 256`, expressions keyed to the action, NO TEXT on either
 * card, ONE wall-clock loop per slide shared by both cards, every loop ending in the state it starts in (the reset takes
 * the last 0.6 s), held frames (`?still`, thumbnails) at HOLD. Dev only: `?ht=<seconds>` with `?still` holds a chosen
 * loop time. The slides' own notes are with each scene below.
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
/** `o.whole`: keep EVERY drawn pixel within `o.hand` rig px of the hand (no skin test) and a forearm `o.fore` wide; for a
 *  hand held flat against a turned prop, where the skin test dropped the knuckle shading and the wrist (S26 slide 16, round 6) */
function frontArms(scene: THREE.Scene, sp: Sprite, b: Body, camera: THREE.Camera, key: string, d: number, o: { whole?: boolean; hand?: number; fore?: number; all?: boolean } = {}) {
  const plane = (sp as unknown as { plane: THREE.Mesh }).plane
  const planeM = plane.material as THREE.MeshBasicMaterial
  const fore = { value: [new THREE.Vector4(), new THREE.Vector4()] }
  const hands = { value: [new THREE.Vector3(), new THREE.Vector3()] }
  const upper = { value: [new THREE.Vector4(), new THREE.Vector4()] }
  const frontM = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false })
  frontM.map = planeM.map
  frontM.onBeforeCompile = (shd) => {
    shd.uniforms.uFore = fore
    shd.uniforms.uHand = hands
    shd.uniforms.uUpper = upper
    shd.vertexShader = shd.vertexShader.replace('void main() {', 'varying vec2 vPlaneUv;\nvoid main() {\n  vPlaneUv = uv;')
    shd.fragmentShader = shd.fragmentShader
      .replace('void main() {', 'uniform vec4 uFore[2];\nuniform vec4 uUpper[2];\nuniform vec3 uHand[2];\nvarying vec2 vPlaneUv;\nvoid main() {')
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
            if (length(pa - ba * u) < ${(o.fore ?? 12.5).toFixed(1)}) keep = true;
            if (${o.whole ? 'true' : 'skin'} && distance(r, uHand[i].xy) < uHand[i].z) keep = true;
            ${o.whole ? `vec2 qa = r - uUpper[i].xy; vec2 qb = uUpper[i].zw - uUpper[i].xy; float v = clamp(dot(qa, qb) / max(dot(qb, qb), 1.0), 0.0, 1.0); if (length(qa - qb * v) < ${(o.fore ?? 12.5).toFixed(1)}) keep = true;` : ''}
          }
          ${o.all ? 'keep = true; // the whole figure (o.all)' : ''}
          if (!keep) discard;
        }`,
      )
  }
  frontM.customProgramCacheKey = () => 's26h-front-' + key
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
      upper.value[i].set(-999, -999, -999, -999)
      return
    }
    const e = elbowAt(side, b.sh, a, twist)
    const h = handAt(side, b.sh, a, twist)
    fore.value[i].set(e.x, e.y, h.x, h.y)
    hands.value[i].set(h.x, h.y, o.hand ?? 34)
    /* the upper arm, shoulder to elbow (used with o.whole): elbowAt's shoulder */
    const sg = side === 'L' ? -1 : 1
    upper.value[i].set(200 + sg * (b.sh - 6) + twist, 205, e.x, e.y)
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

/* ================================================================== Session 22: the typist desk (correction 18), the laptop */

const laptopScreenTex = () =>
  canvasTex(120, 76, (g) => {
    rr(g, 0, 0, 120, 76, 4, '#1F2E63')
    const rows = [[10, 50, '#7FA4FF'], [18, 64, '#F2B33D'], [18, 40, '#5EDB8E'], [10, 70, '#7FA4FF'], [18, 46, '#F2B33D'], [10, 30, '#7FA4FF']] as const
    rows.forEach(([x, w, col], k) => rr(g, x, 8 + k * 11, w, 5, 2.5, col))
  })

/** a laptop on a desk, its screen tilted toward the person behind or beside it; returns the keyboard centre */
function laptop(scene: THREE.Scene, x: number, y: number, z: number, rotY: number, screenTex: THREE.Texture) {
  const g = new THREE.Group()
  const body = mat('#C9D1DE', { metalness: 0.4, roughness: 0.35 })
  g.add(box(0.36, 0.016, 0.24, body, [0, 0.008, 0], 0.006))
  g.add(flat(box(0.3, 0.003, 0.14, mat('#5C6678', { roughness: 0.6 }), [0, 0.0175, 0.03])))
  const lid = new THREE.Group()
  lid.add(box(0.36, 0.23, 0.012, body, [0, 0.115, 0], 0.006))
  lid.add(picture(screenTex, 0.33, 0.2, [0, 0.118, 0.0075], { transparent: false }))
  lid.position.set(0, 0.016, -0.115)
  lid.rotation.x = -0.28
  g.add(lid)
  g.position.set(x, y, z)
  g.rotation.y = rotY
  scene.add(g)
  return g
}

/** a typing hand: fingers curled onto the keys, the back of the hand up (side-on) */
function typingHand(p: Pose, side: 'L' | 'R', w: number, tap: number) {
  to(p, `f${side}1` as keyof Pose, 0.42 + 0.25 * tap, w)
  to(p, `f${side}2` as keyof Pose, 0.5 - 0.2 * tap, w)
  to(p, `f${side}3` as keyof Pose, 0.55, w)
  to(p, `f${side}4` as keyof Pose, 0.6, w)
  to(p, `t${side}` as keyof Pose, 0.45, w)
  to(p, `spread${side}` as keyof Pose, 0.15, w)
  to(p, `palm${side}` as keyof Pose, 0.05, w)
}

const TWIST = 8
/* the three-quarter typing arms (rig angles): the near arm (L) hangs from the shoulder and its forearm crosses in front
   of the body to the keys; the far arm (R) hangs straight down and its forearm reaches forward to the keys, the elbow
   bent ~90 degrees the way a side view shows it (the rig's negative bend is that projection) */
const TYPE_L: Arm = { s: -12, e: 66 }
const TYPE_R: Arm = { s: 6, e: -80 }
/**
 * A typist's desk and laptop: the desk at the typist's right, its top at the typist's elbow height, the laptop on it
 * with its screen turned to the typist and its keyboard under both hands. Returns the arms for loop time c (typing
 * weight), the pose layer, the laptop's centre, and the per-frame overlay of the forearms in front of the laptop.
 */
function typistDesk(scene: THREE.Scene, b: Body, camera: THREE.Camera, o: { top: string; leg: string; screen: THREE.Texture; key: string; deskW?: number }) {
  const tapOf = (c: number, side: 0 | 1) => Math.max(0, Math.sin(c * 26 + side * Math.PI))
  /** the arms at loop time c: the fingers tap (a small lift of each forearm, alternately) while `typing` is on */
  const arms = (c: number, typing: number): [Arm, Arm] => {
    const tl = tapOf(c, 0) * typing
    const tr = tapOf(c, 1) * typing
    return [{ s: TYPE_L.s, e: TYPE_L.e + 4 * tl }, { s: TYPE_R.s, e: TYPE_R.e - 4 * tr }]
  }
  /* the keyboard sits under the two resting hands, a little nearer the camera than the body */
  const hL = rigToWorld(handAt('L', b.sh, TYPE_L, TWIST), b.h, b.root, camera, new THREE.Vector3())
  const hR = rigToWorld(handAt('R', b.sh, TYPE_R, TWIST), b.h, b.root, camera, new THREE.Vector3())
  const mid = hL.clone().add(hR).multiplyScalar(0.5)
  towardCamera(mid, camera, 0.16)
  const rotY = -Math.PI / 2 + 1.0
  const kb = new THREE.Vector3(0, 0.022, 0.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
  const deskH = mid.y - 0.035
  const lapX = mid.x - kb.x
  const lapZ = mid.z - kb.z
  const W = o.deskW ?? 0.56
  table(scene, lapX + W / 2 - 0.2, lapZ - 0.04, W, 0.46, deskH, o.top, o.leg)
  const lap = laptop(scene, lapX, deskH, lapZ, rotY, o.screen)
  lap.updateMatrixWorld(true)
  /** the pose layer: arms on the keys (blended by `on`), the shoulders turned to the desk, fingers on the keys */
  const pose = (p: Pose, c: number, typing: number, on = 1) => {
    const [l, r] = arms(c, typing)
    setArms(p, mixArm(REST, l, on), mixArm(REST, r, on))
    p.twist += TWIST * on
    typingHand(p, 'L', on, tapOf(c, 0) * typing)
    typingHand(p, 'R', on, tapOf(c, 1) * typing)
    to(p, 'headTurn', 0.42, on)
    to(p, 'lookX', 0.85, on)
    to(p, 'headNod', 0.22, on)
    to(p, 'lookY', 0.55, on)
  }
  return { lap, deskH, arms, pose, front: (sp: Sprite) => frontArms(scene, sp, b, camera, o.key, 0.34), center: lap.localToWorld(new THREE.Vector3(0, 0.12, -0.02)) }
}


/* ================================================================== Session 24: props held in a hand */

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

/* ================================================================== S26 shared: server racks, request streams, walking */

/** a server rack: a dark body, five front panels with LEDs; `scheme` 0 = old (grey, amber lights), 1 = new (navy,
 *  blue / green lights); `power` 0..1 the lights on */
function rack(scene: THREE.Scene, x: number, z: number, o: { w?: number; h?: number; d?: number } = {}) {
  const w = o.w ?? 0.52
  const h = o.h ?? 1.5
  const d = o.d ?? 0.5
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  scene.add(g)
  const bodyM = mat('#7D8594', { roughness: 0.35, metalness: 0.25 })
  const panelM = mat('#9AA3B2', { roughness: 0.4 })
  g.add(box(w, h, d, bodyM, [0, h / 2, 0], 0.02))
  const leds: THREE.MeshStandardMaterial[] = []
  const n = 5
  for (let r = 0; r < n; r++) {
    const y = 0.22 + r * ((h - 0.36) / (n - 1))
    g.add(flat(box(w - 0.08, (h - 0.36) / (n - 1) - 0.06, 0.012, panelM, [0, y, d / 2 + 0.004], 0.01)))
    for (let k = 0; k < 3; k++) {
      const m = glowM('#F2B33D', '#3A4458')
      leds.push(m)
      g.add(flat(sphere(0.013, m, [w / 2 - 0.08 - k * 0.045, y, d / 2 + 0.014])))
    }
    g.add(flat(box(w * 0.42, 0.018, 0.01, mat('#2C3545', { roughness: 0.5 }), [-w * 0.14, y, d / 2 + 0.012], 0.004)))
  }
  const oldBody = new THREE.Color('#7D8594')
  const newBody = new THREE.Color('#1F2E63')
  const oldPanel = new THREE.Color('#A3AAB6')
  const newPanel = new THREE.Color('#2C3E7A')
  const ledOld = new THREE.Color('#F2B33D')
  const ledNew = [new THREE.Color(C.green), new THREE.Color('#7FA4FF'), new THREE.Color('#7FA4FF')]
  /** scheme 0 old .. 1 new; power 0..1; c the loop time for the blink */
  const set = (scheme: number, power: number, c: number) => {
    bodyM.color.copy(oldBody).lerp(newBody, scheme)
    panelM.color.copy(oldPanel).lerp(newPanel, scheme)
    leds.forEach((m, k) => {
      m.emissive.copy(ledOld).lerp(ledNew[k % 3], scheme)
      const blink = k % 3 === 0 ? 1 : 0.55 + 0.45 * Math.sin(c * 11 + k * 1.7)
      m.emissiveIntensity = 1.6 * power * blink
    })
  }
  return { g, set, w, h, d, front: (y: number) => new THREE.Vector3(x, y, z + d / 2 + 0.03) }
}

/**
 * A stream of request dots along arcs (from a to one of several targets): `n` dots spaced over `period` seconds, each
 * dot's target chosen by `pick(i, launchTime)` (-1: no dot). The dots are small glowing spheres.
 */
function stream(scene: THREE.Scene, n: number, period: number, color: string, r = 0.028) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false })
  const geo = new THREE.SphereGeometry(r, 14, 10)
  const dots = Array.from({ length: n }, () => {
    const d = new THREE.Mesh(geo, m.clone())
    d.visible = false
    d.renderOrder = 6
    scene.add(d)
    return d
  })
  const tmp = new THREE.Vector3()
  /** paths: each a function k -> point; pick(i, launch) -> path index or -1; travel the seconds a dot takes */
  return (c: number, paths: ((k: number, out: THREE.Vector3) => THREE.Vector3)[], pick: (i: number, launch: number) => number, travel: number, on = 1) => {
    dots.forEach((d, i) => {
      const slot = period / n
      /* the dot's launch time: the latest launch of slot i at or before c */
      const base = Math.floor((c - i * slot) / period) * period + i * slot
      const k = (c - base) / travel
      const which = pick(i, base)
      d.visible = on > 0.02 && which >= 0 && k >= 0 && k <= 1
      if (!d.visible) return
      paths[which](k, tmp)
      d.position.copy(tmp)
      d.scale.setScalar(0.7 + 0.3 * Math.sin(k * Math.PI))
      ;(d.material as THREE.MeshBasicMaterial).opacity = on * Math.min(1, k * 6, (1 - k) * 6)
    })
  }
}
/** an arc path between two points, rising by `lift` in the middle */
const arcPath = (a: THREE.Vector3, b: THREE.Vector3, lift: number) => (k: number, out: THREE.Vector3) => {
  out.lerpVectors(a, b, k)
  out.y += Math.sin(k * Math.PI) * lift
  return out
}
/** a polyline path through points (straight segments) */
const polyPath = (pts: THREE.Vector3[]) => {
  const lens = pts.slice(1).map((p, i) => p.distanceTo(pts[i]))
  const total = lens.reduce((a, b) => a + b, 0)
  return (k: number, out: THREE.Vector3) => {
    let d = k * total
    for (let i = 0; i < lens.length; i++) {
      if (d <= lens[i] || i === lens.length - 1) return out.lerpVectors(pts[i], pts[i + 1], Math.min(1, d / lens[i]))
      d -= lens[i]
    }
    return out.copy(pts[pts.length - 1])
  }
}

/** a walk between keyed places: keys [time, x, z][]; returns the place at c and how much the person is walking */
function walkPath(keys: [number, number, number][]) {
  return (c: number, out: THREE.Vector3) => {
    let w = 0
    out.set(keys[0][1], 0, keys[0][2])
    for (let i = 1; i < keys.length; i++) {
      const [t0, x0, z0] = keys[i - 1]
      const [t1, x1, z1] = keys[i]
      if (c >= t1) {
        out.set(x1, 0, z1)
        continue
      }
      if (c > t0) {
        const k = (c - t0) / (t1 - t0)
        out.set(lerp(x0, x1, k), 0, lerp(z0, z1, k))
        if (Math.hypot(x1 - x0, z1 - z0) > 0.01) w = Math.min(1, Math.min(c - t0, t1 - c) / 0.18)
      }
      break
    }
    return w
  }
}
/** the walking legs and arm swing of a person on the move (dir: +1 to the right, -1 to the left) */
function walking(p: Pose, c: number, w: number, dir: number) {
  if (w <= 0) return
  walkLegs(p, c, w, dir)
  p.shoulderL = lerp(p.shoulderL, 5 + swing(c, 1), w)
  p.shoulderR = lerp(p.shoulderR, 5 - swing(c, 1), w)
}
const thumbUp = (p: Pose, side: 'L' | 'R', w: number) => {
  for (const k of [1, 2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 0.9, w)
  to(p, `t${side}` as keyof Pose, 0, w)
  to(p, `spread${side}` as keyof Pose, 0, w)
  to(p, `palm${side}` as keyof Pose, 0.5, w)
}

/* ================================================================== T02 · a shop shut to renovate / a recreate deployment */

/*
 * SLIDE 9 · T02-AN (TR 2): "A shop shutting its doors completely to renovate before reopening to customers — exactly as a
 * recreate deployment stops the old version fully before the new one starts serving traffic."
 *
 *   everyday: a street-corner shop                 concept: a server room
 *   0.2-1.9  a customer walks up to the open (old)  0-1.4   the old rack serves: request dots from the
 *            shop; the shutter rolls down 1.2-1.9          user's laptop and phone
 *   2.0-4.2  she finds it shut, shrugs, walks away   1.4-1.9 the rack powers off, the dots stop, users worried
 *   2.0-5.6  a painter rolls the sign and awning     2.0-3.0 the old rack is wheeled out: an empty slot
 *            from faded to fresh (closed all along)  4.4-5.4 the new rack rolls in, powers on 5.4-5.9
 *   5.8-6.6  the shutter rises on the new shop       6.0-    the dots resume, users happy
 *   6.3-8.3  she comes back and walks in
 *   8.4-9.0  the old look returns                    8.4-9.0 the rack's colours return to the old
 */
const L02 = 9
const F02 = 108
const HOLD02 = 7.0
const T02 = { close: [1.2, 1.9] as const, paint: [2.9, 5.2] as const, open: [5.8, 6.6] as const, reset: [8.4, 9.0] as const }
const CAM02: V3 = [0.15, 1.3, 5.9]
const AT02: V3 = [0.15, 1.12, -1.0]
const FOV02 = 33
const SHOP = { x0: -1.35, x1: 1.95, z: -1.2, h: 2.7, ox0: -0.55, ox1: 1.25, oh: 1.78, back: -2.7 }

/** the shop's sign: a shopping-bag pictogram on the fascia (no words); `fresh` 0 faded .. 1 new */
const signTex = (fresh: boolean) =>
  canvasTex(300, 60, (g) => {
    rr(g, 0, 0, 300, 60, 6, fresh ? '#2D63FB' : '#9D9A92')
    const col = fresh ? '#FFFFFF' : '#D9D4CA'
    g.fillStyle = col
    g.strokeStyle = col
    g.lineWidth = 4
    /* a bag: body and handle, between two stars */
    rr(g, 134, 22, 32, 28, 4, col)
    g.beginPath()
    g.arc(150, 22, 9, Math.PI, 0)
    g.stroke()
    for (const x of [92, 208]) {
      g.beginPath()
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU - Math.PI / 2
        const q = k % 2 ? 4.5 : 10
        g.lineTo(x + Math.cos(a) * q, 32 + Math.sin(a) * q)
      }
      g.closePath()
      g.fill()
    }
  })
/** awning stripes (white and clear), tinted by the material colour */
const stripeTex = () =>
  canvasTex(128, 32, (g) => {
    for (let k = 0; k < 8; k++) {
      g.fillStyle = k % 2 ? '#FFFFFF' : '#E8E8E8'
      g.fillRect(k * 16, 0, 16, 32)
    }
  })
/** shutter slats */
const slatTex = () =>
  canvasTex(64, 64, (g) => {
    g.fillStyle = '#C3C9D3'
    g.fillRect(0, 0, 64, 64)
    g.fillStyle = '#9EA6B3'
    for (let k = 0; k < 8; k++) g.fillRect(0, k * 8 + 6, 64, 2)
  }, [1, 6])

function setupT02Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EAF1FB')
  setCam(camera, CAM02, AT02, FOV02)
  lights(scene, [0.2, 1.0, -0.8], 2.0, 5)
  /* the pavement and the road kerb */
  scene.add(floorPlane(12, 8, mat('#ffffff', { map: tileTex('#E4E1DA', '#CFCAC0', 2, [12, 8]), roughness: 0.85 }), [0, 0, 1.2]))
  scene.add(flat(box(12, 0.06, 0.25, mat('#B8B2A6', { roughness: 0.8 }), [0, 0.03, 1.3])))
  /* the interior (behind the opening): floor, back wall, shelves, goods, a counter; their colours follow `look` */
  const S = SHOP
  const inFloorM = mat('#B79A78', { roughness: 0.8 })
  scene.add(floorPlane(S.x1 - S.x0, S.z - S.back, inFloorM, [(S.x0 + S.x1) / 2, 0.002, (S.z + S.back) / 2]))
  const inWallM = mat('#CDBFA8', { roughness: 0.9, emissive: new THREE.Color('#FFF6E6'), emissiveIntensity: 0.15 })
  scene.add(flat(box(S.x1 - S.x0, S.h, 0.08, inWallM, [(S.x0 + S.x1) / 2, S.h / 2, S.back])))
  const shelfM = mat('#8A6A4A', { roughness: 0.6 })
  const goods: { m: THREE.MeshStandardMaterial; old: THREE.Color; neu: THREE.Color }[] = []
  const NEW_COLS = ['#2D63FB', '#FF8A3D', '#22C55E', '#F2B33D', '#8B5CF6', '#14B8A6']
  for (const sx of [-0.05, 0.75]) {
    for (let r = 0; r < 3; r++) {
      const y = 0.45 + r * 0.42
      scene.add(box(0.7, 0.03, 0.3, shelfM, [sx, y, S.back + 0.2], 0.008))
      for (let k = 0; k < 4; k++) {
        const m = mat('#9C9486', { roughness: 0.5 })
        const col = NEW_COLS[(k + r * 2 + (sx > 0 ? 3 : 0)) % NEW_COLS.length]
        goods.push({ m, old: new THREE.Color(k % 2 ? '#A69E90' : '#8F887C'), neu: new THREE.Color(col) })
        scene.add(box(0.11, 0.18 + (k % 2) * 0.06, 0.16, m, [sx - 0.25 + k * 0.165, y + 0.11 + (k % 2) * 0.03, S.back + 0.2], 0.012))
      }
    }
    scene.add(box(0.03, 1.4, 0.3, shelfM, [sx - 0.35, 0.7, S.back + 0.2]))
    scene.add(box(0.03, 1.4, 0.3, shelfM, [sx + 0.35, 0.7, S.back + 0.2]))
  }
  /* the counter on the right, inside */
  const counterM = mat('#6E5A48', { roughness: 0.5 })
  scene.add(box(0.5, 0.9, 0.42, counterM, [1.5, 0.45, -1.95], 0.02))
  scene.add(box(0.54, 0.04, 0.46, mat('#F4F1EA', { roughness: 0.4 }), [1.5, 0.92, -1.95], 0.01))
  /* a ceiling lamp inside */
  const lampM = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: new THREE.Color('#FFE7B8'), emissiveIntensity: 0.4 })
  scene.add(flat(box(1.2, 0.04, 0.12, lampM, [0.35, S.oh + 0.15, -1.9], 0.01)))
  /* the facade: two piers, the fascia, a top band */
  const wallM = mat('#E8DCC6', { roughness: 0.9 })
  scene.add(box(S.ox0 - S.x0, S.h, 0.16, wallM, [(S.x0 + S.ox0) / 2, S.h / 2, S.z], 0.01))
  scene.add(box(S.x1 - S.ox1, S.h, 0.16, wallM, [(S.x1 + S.ox1) / 2, S.h / 2, S.z], 0.01))
  scene.add(box(S.ox1 - S.ox0, S.h - S.oh, 0.16, wallM, [(S.ox0 + S.ox1) / 2, (S.h + S.oh) / 2, S.z], 0.01))
  scene.add(box(S.x1 - S.x0 + 0.12, 0.1, 0.24, mat('#5C6678', { roughness: 0.6 }), [(S.x0 + S.x1) / 2, S.h + 0.05, S.z], 0.01))
  /* the sign: old and new pictures on the fascia, the new one revealed left to right as the roller passes */
  const signW = 1.5
  const signH = 0.3
  const signY = 2.2
  const signX = (S.ox0 + S.ox1) / 2
  scene.add(picture(signTex(false), signW, signH, [signX, signY, S.z + 0.085], { transparent: false }))
  const fresh = picture(signTex(true), signW, signH, [signX, signY, S.z + 0.09], { transparent: true })
  const freshTex = (fresh.material as THREE.MeshBasicMaterial).map!
  scene.add(fresh)
  /* the awning over the opening (tinted: faded beige -> brand blue) */
  const awnM = mat('#ffffff', { map: stripeTex(), roughness: 0.7, side: THREE.DoubleSide })
  const awn = new THREE.Mesh(new THREE.PlaneGeometry(S.ox1 - S.ox0 + 0.2, 0.6), awnM)
  awn.position.set(signX, S.oh + 0.02, S.z + 0.3)
  awn.rotation.x = -1.0
  awn.castShadow = true
  scene.add(awn)
  awnM.color.set('#C9BFAE')
  /* the new awning (brand blue), revealed left to right with the roller like the sign, laid just over the old one */
  const awnW = S.ox1 - S.ox0 + 0.2
  const awnNewM = mat('#2D63FB', { map: stripeTex(), roughness: 0.7, side: THREE.DoubleSide, transparent: true })
  const awnNew = new THREE.Mesh(new THREE.PlaneGeometry(awnW, 0.6), awnNewM)
  awnNew.rotation.x = -1.0
  awnNew.position.set(signX, S.oh + 0.02, S.z + 0.3).addScaledVector(new THREE.Vector3(0, Math.sin(1.0), Math.cos(1.0)), 0.006)
  const awnY = awnNew.position.y
  const awnZ = awnNew.position.z
  scene.add(awnNew)
  /* the rolling shutter in its housing */
  scene.add(box(S.ox1 - S.ox0 + 0.06, 0.12, 0.14, mat('#8E98AA', { metalness: 0.3, roughness: 0.4 }), [signX, S.oh - 0.04, S.z + 0.12], 0.01))
  const shut = new THREE.Mesh(new THREE.PlaneGeometry(S.ox1 - S.ox0, 1), mat('#ffffff', { map: slatTex(), metalness: 0.25, roughness: 0.5 }))
  shut.castShadow = true
  scene.add(shut)
  const setShutter = (k: number) => {
    const h = Math.max(0.001, k * (S.oh - 0.1))
    shut.scale.y = h
    shut.position.set(signX, S.oh - 0.1 - h / 2, S.z + 0.1)
    shut.visible = k > 0.005
  }
  /* a bench and a planter on the street, to place the shop */
  for (const px of [-1.0, 1.85]) {
    scene.add(box(0.34, 0.44, 0.3, mat('#C49A6C', { roughness: 0.6 }), [px, 0.22, -0.95], 0.02))
    for (let k = 0; k < 5; k++) scene.add(flat(sphere(0.09 + (k % 2) * 0.03, mat('#3E9B4F', { roughness: 0.6 }), [px + Math.cos(k * 1.3) * 0.08, 0.52 + (k % 3) * 0.05, -0.95 + Math.sin(k * 1.3) * 0.07])))
  }

  /* the customer: walks up, finds it shut, leaves; comes back and walks in */
  const cuKeys: [number, number, number][] = [[0, -2.9, -0.35], [1.95, -0.25, -0.4], [2.9, -0.25, -0.4], [4.4, -2.9, -0.3], [6.3, -2.9, -0.3], [7.5, 0.1, -0.45], [7.85, 0.1, -1.6], [8.3, -0.9, -2.2], [8.6, -0.9, -2.2], [8.601, -2.9, -0.35]]
  const cuAt = walkPath(cuKeys)
  const cb = body(who(CAST_PRESETS.ananya, { name: 'Customer', gender: 'female', skinTone: 'wheatish', hair: { style: 'ponytail', color: 'black' }, outfit: { top: 'kurta', topColor: '#E4578F', bottom: 'salwar', bottomColor: '#F1E3C8', shoeColor: '#5A3A2A' }, accessories: { earrings: true, glasses: 'none', watch: true } }), [-2.9, 0, -0.35], 1.6)
  const shrug = (c: number) => hold(c, 2.15, 2.45, 2.75, 2.95)
  const cuDir = (c: number) => (c < 1.95 ? 1 : c < 2.9 ? 0 : c < 4.4 ? -1 : c < 7.5 ? 1 : c < 7.85 ? 0 : -1)
  const pos = new THREE.Vector3()
  const cuPose = (p: Pose, c: number) => {
    const w = cuAt(c, pos)
    walking(p, c, w, cuDir(c))
    /* at the shutter: she looks at it, then shrugs with both palms up */
    const look = hold(c, 1.8, 2.0, 2.8, 3.0)
    to(p, 'headNod', -0.18, look)
    to(p, 'lookY', -0.5, look)
    const s = shrug(c)
    setArms(p, mixArm({ s: p.shoulderL, e: p.elbowL }, { s: 18, e: -62 }, s), mixArm({ s: p.shoulderR, e: p.elbowR }, { s: 18, e: -62 }, s))
    openHand(p, s, 'L')
    openHand(p, s, 'R')
    to(p, 'headTilt', 4, s)
    /* coming back: she looks up at the new sign */
    const pleased = hold(c, 6.9, 7.1, 7.5, 7.7)
    to(p, 'lookY', -0.7, pleased)
    to(p, 'headNod', -0.15, pleased)
  }
  /* the painter with a long-handled roller: walks in from the right, rolls the sign and the awning, walks off */
  const PAINT_Z = -0.45
  const rollX = (c: number) => lerp(signX - signW / 2 + 0.1, signX + signW / 2 - 0.1, seg(c, T02.paint[0], T02.paint[1]))
  const pKeys: [number, number, number][] = [[0, 3.05, PAINT_Z], [2.0, 3.05, PAINT_Z], [2.85, rollX(T02.paint[0]) + 0.32, PAINT_Z], [T02.paint[0], rollX(T02.paint[0]) + 0.32, PAINT_Z], [T02.paint[1], rollX(T02.paint[1]) + 0.32, PAINT_Z], [5.35, rollX(T02.paint[1]) + 0.32, PAINT_Z], [6.2, 3.05, PAINT_Z], [9, 3.05, PAINT_Z]]
  const pAt = walkPath(pKeys)
  const pb = body(who(CAST_PRESETS.rohan, { name: 'Painter', skinTone: 'dusky', hair: { style: 'short', color: 'black' }, outfit: { top: 'tshirt', topColor: '#F4F7FD', bottom: 'trousers', bottomColor: '#3E5C8A', shoeColor: '#2A2A30' }, accessories: { beard: 'short', watch: false, glasses: 'none' } }), [2.9, 0, PAINT_Z], 1.72)
  const painting = (c: number) => hold(c, T02.paint[0] - 0.15, T02.paint[0], T02.paint[1], T02.paint[1] + 0.15)
  /* the roller head on the fascia (a little up and down as it rolls); the pole down to the painter's hands */
  const head = new THREE.Vector3()
  const rollerHead = (c: number, out: THREE.Vector3) => out.set(rollX(c), signY + 0.06 * Math.sin((c - T02.paint[0]) * TAU * 1.6), S.z + 0.16)
  const gripLo = new THREE.Vector3()
  const gripHi = new THREE.Vector3()
  const pRoot = new THREE.Vector3()
  /* the pole's foot (held low) relative to the painter */
  /* held at his screen-left side (never across his face): the foot by his hip, the pole rising beside his head */
  const poleFoot = (root: THREE.Vector3, out: THREE.Vector3) => out.set(root.x - 0.3, 0.9, root.z + 0.12)
  const foot = new THREE.Vector3()
  const carry = new THREE.Vector3()
  /** the pole at c: its foot (by the painter's hip) and its tip (carried upright beside him, or on the sign) */
  const poleAt = (c: number, root: THREE.Vector3, f: THREE.Vector3, tip: THREE.Vector3) => {
    poleFoot(root, f)
    rollerHead(c, head)
    carry.copy(f).add(new THREE.Vector3(-0.08, 1.05, -0.1))
    tip.lerpVectors(carry, head, painting(c))
  }
  const tipW = new THREE.Vector3()
  const pArms = (c: number): [Arm, Arm] => {
    pAt(c, pRoot)
    poleAt(c, pRoot, foot, tipW)
    gripLo.lerpVectors(foot, tipW, 0.06)
    gripHi.lerpVectors(foot, tipW, 0.34)
    const b2: Body = { ...pb, root: pRoot.clone() }
    /* the pole rises at his screen-left side: the screen-left hand (rig 'L') takes the upper grip beside his head, the
       other hand the lower grip at his hip, so no arm crosses his face */
    return [armAt(b2, 'L', gripHi, camera, 'out'), armAt(b2, 'R', gripLo, camera, 'low')]
  }
  const pPose = (p: Pose, c: number) => {
    const w = pAt(c, pos)
    const [l, r] = pArms(c)
    setArms(p, l, r)
    grip(p, 'L', 1)
    grip(p, 'R', 1)
    walkLegs(p, c, w, c < 3 ? -1 : 1)
    const up = painting(c)
    to(p, 'lookY', -0.85, up)
    to(p, 'headNod', -0.22, up)
    to(p, 'headTurn', -0.25, up)
  }
  const HB = devHold(HOLD02)
  const cp = person({ config: cb.cfg, seed: 2611, faces: [[0, 'happy'], [1.9, 'surprised'], [2.15, 'confused'], [3.0, 'sad'], [6.3, 'neutral'], [6.9, 'excited'], [7.6, 'happy']], pose: cuPose, loop: L02, height: cb.h, frames: F02, redraw, holdT: HB })
  const pp = person({ config: pb.cfg, dress: hatOnly('#F2B33D', '#C8891A'), seed: 2612, faces: [[0, 'neutral'], [T02.paint[0], 'thinking'], [4.2, 'happy'], [T02.paint[1], 'proud'], [6.3, 'neutral']], pose: pPose, loop: L02, height: pb.h, frames: F02, redraw, holdT: HB })
  scene.add(cp.object, pp.object)
  const people = [cp, pp]
  /* the roller: a pole and a roller head */
  const pole = cyl(0.012, 0.012, 1, mat('#C49A6C', { roughness: 0.5 }), [0, 0, 0], 10)
  pole.castShadow = false
  scene.add(pole)
  const roller = new THREE.Group()
  roller.add(cyl(0.035, 0.035, 0.22, mat('#2D63FB', { roughness: 0.7 }), [0, 0, 0], 16).rotateZ(Math.PI / 2))
  roller.add(box(0.012, 0.1, 0.012, mat('#5C6678', { roughness: 0.4 }), [0, -0.05, -0.03]))
  roller.traverse((n) => ((n as THREE.Mesh).castShadow = false))
  scene.add(roller)
  const pFront = frontArms(scene, pp, pb, camera, 't02p', 0.18)
  const clk = slideClock('S26T02', scene, HB, people)
  const yAxis = new THREE.Vector3(0, 1, 0)
  return (t: number) => {
    const c = mod(clk.time(t), L02)
    const cq = frameT(c, L02, F02)
    cuAt(c, cp.object.position)
    pAt(c, pp.object.position)
    pb.root.copy(pp.object.position)
    people.forEach((s) => s.update(c, camera))
    /* the shutter: up, rolls down, stays shut, rolls up */
    setShutter(seg(c, T02.close[0], T02.close[1]) * (1 - seg(c, T02.open[0], T02.open[1])))
    /* the new look: the painted part of the sign (revealed left to right), the awning, the interior (behind the shutter) */
    const painted = seg(c, T02.paint[0], T02.paint[1] + 0.1)
    const back = seg(c, T02.reset[0], T02.reset[1])
    /* the reset: the new sign and awning stay full width and dissolve (frame 9.0 = frame 0.0, nothing new shown) */
    const signK = c >= T02.reset[0] ? 1 : painted
    freshTex.repeat.set(Math.max(0.001, signK), 1)
    fresh.scale.x = Math.max(0.001, signK)
    fresh.position.x = signX - signW / 2 + (signW * signK) / 2
    ;(fresh.material as THREE.MeshBasicMaterial).opacity = 1 - back
    fresh.visible = signK > 0.002 && back < 0.999
    const awnK = c >= T02.reset[0] ? 1 : painted
    ;(awnNewM.map as THREE.Texture).repeat.set(Math.max(0.001, awnK), 1)
    awnNew.scale.x = Math.max(0.001, awnK)
    awnNew.position.set(signX - awnW / 2 + (awnW * awnK) / 2, awnY, awnZ)
    awnNewM.opacity = 1 - back
    awnNew.visible = awnK > 0.002 && back < 0.999
    const look = seg(c, 2.2, 5.6) * (1 - back)
    goods.forEach((gd) => gd.m.color.copy(gd.old).lerp(gd.neu, look))
    shelfM.color.set('#8A6A4A').lerp(new THREE.Color('#F4F7FD'), look)
    inWallM.color.set('#CDBFA8').lerp(new THREE.Color('#EAF1FB'), look)
    inFloorM.color.set('#B79A78').lerp(new THREE.Color('#E3EAF8'), look)
    counterM.color.set('#6E5A48').lerp(new THREE.Color('#2D63FB'), look)
    lampM.emissiveIntensity = 0.4 + 1.2 * look
    /* the roller: in the painter's hands (carried low, then up on the sign) */
    const [la, ra] = pArms(cq)
    const tip = tipW
    poleAt(cq, pb.root, foot, tip)
    const mid = foot.clone().add(tip).multiplyScalar(0.5)
    pole.position.copy(mid)
    pole.scale.y = foot.distanceTo(tip)
    pole.quaternion.setFromUnitVectors(yAxis, tip.clone().sub(foot).normalize())
    roller.position.copy(tip)
    roller.rotation.set(0, 0, 0)
    pFront(la, ra)
  }
}

/* ------------------------------------------------------------------ T02 concept: stop the old rack, then start the new */

const P02 = { rack: [0.75, -0.85] as const, typist: [-1.75, 0.15] as const, phone: [-0.55, -0.15] as const, out: 3.4 }
function setupT02Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, [-0.35, 1.15, 4.9], [-0.35, 1.0, -0.8], FOV02)
  lights(scene, [0, 1.0, -0.6], 2.0, 5)
  /* a cable tray along the wall and a wall screen of the service's health: a server room */
  scene.add(flat(box(5, 0.06, 0.18, mat('#8E98AA', { metalness: 0.4, roughness: 0.4 }), [0, 2.15, -1.48], 0.01)))
  for (let k = 0; k < 6; k++) scene.add(flat(box(0.02, 0.5, 0.02, mat('#5C6678'), [-2 + k * 0.8, 2.42, -1.5])))
  room(scene, { wall: '#EEF2FA', floor: tileTex('#E3EAF8', '#C9D5EC', 2, [10, 8]), trim: '#1F2E63', wallZ: -1.6, glow: 0.45 })
  /* the rack's slot on the floor: a dashed outline, seen when the slot is empty */
  const slotTex = canvasTex(128, 128, (g) => {
    g.strokeStyle = '#2D63FB'
    g.lineWidth = 10
    g.setLineDash([18, 12])
    g.strokeRect(6, 6, 116, 116)
  })
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.62), basic(slotTex, { opacity: 0.0, depthWrite: false }))
  slot.rotation.x = -Math.PI / 2
  slot.position.set(P02.rack[0], 0.004, P02.rack[1])
  scene.add(slot)
  const R = rack(scene, P02.rack[0], P02.rack[1])
  /* the user at the laptop, and a user with a phone */
  const db = body(who(CAST_PRESETS.kabir, { name: 'User', skinTone: 'medium', hair: { style: 'curly', color: 'black' }, outfit: { top: 'hoodie', topColor: '#3B6FF0', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#F2F2F5' }, accessories: { glasses: 'none', watch: false } }), [P02.typist[0], 0, P02.typist[1]], 1.62)
  const ty = typistDesk(scene, db, camera, { top: '#FFFFFF', leg: '#8E98AA', screen: laptopScreenTex(), key: 't02' })
  const qb = body(who(CAST_PRESETS.riya, { name: 'Phone User', skinTone: 'dusky', hair: { style: 'bob', color: 'black' }, outfit: { top: 'blouse', topColor: '#14B8A6', bottom: 'jeans', bottomColor: '#1F2A4A', shoeColor: '#2A2A30' }, accessories: { earrings: true, glasses: 'none', watch: true } }), [P02.phone[0], 0, P02.phone[1]], 1.58)
  const down = (c: number) => seg(c, 1.4, 1.8) * (1 - seg(c, 5.6, 6.0))
  const phoneAt = new THREE.Vector3(P02.phone[0] - 0.05, 1.08, P02.phone[1] + 0.28)
  const phoneArm = armAt(qb, 'R', phoneAt, camera, 'low')
  const dPose = (p: Pose, c: number) => {
    const d = down(c)
    ty.pose(p, c, 1 - d)
    /* down: hands off the keys, he looks across to the rack */
    to(p, 'headTurn', 0.5, d)
    to(p, 'lookX', 0.95, d)
    to(p, 'headNod', 0, d)
    to(p, 'lookY', 0, d)
  }
  const qPose = (p: Pose, c: number) => {
    const d = down(c)
    setArms(p, REST, phoneArm)
    grip(p, 'R', 1)
    to(p, 'headNod', 0.3, 1 - d)
    to(p, 'lookY', 0.7, 1 - d)
    to(p, 'headTurn', -0.15, 1 - d)
    /* down: she looks up from the phone toward the empty slot */
    to(p, 'headTurn', 0.45, d)
    to(p, 'lookX', 0.9, d)
    to(p, 'lookY', -0.1, d)
  }
  const HB = devHold(HOLD02)
  const faces: [number, string][] = [[0, 'happy'], [1.5, 'surprised'], [1.9, 'worried'], [6.1, 'happy'], [7.2, 'neutral']]
  const dp = person({ config: db.cfg, seed: 2621, faces, pose: dPose, loop: L02, height: db.h, frames: F02, redraw, holdT: HB })
  const qp = person({ config: qb.cfg, seed: 2622, faces: shiftKeys(faces, 0.15, L02), pose: qPose, loop: L02, height: qb.h, frames: F02, redraw, holdT: HB })
  dp.object.position.copy(db.root)
  qp.object.position.copy(qb.root)
  scene.add(dp.object, qp.object)
  const people = [dp, qp]
  const phone = box(0.07, 0.13, 0.012, mat('#1F2E63', { roughness: 0.3 }), [0, 0, 0], 0.01)
  phone.add(picture(canvasTex(32, 60, (g) => rr(g, 0, 0, 32, 60, 4, '#7FA4FF')), 0.058, 0.11, [0, 0, 0.007], { transparent: false }))
  scene.add(flat(phone))
  const devFront = ty.front(dp)
  const qFront = frontArms(scene, qp, qb, camera, 't02q', 0.1)
  /* request dots: laptop -> rack and phone -> rack */
  const target = R.front(1.0)
  const fromLap = ty.center.clone()
  const fromPhone = new THREE.Vector3()
  /* her dots leave from in front of the phone, on the rack's side of her body and below her chin, on a low arc */
  handWorld('R', qb.sh, phoneArm, qb.h, qb.root, camera, fromPhone, 0.08)
  fromPhone.set(qb.root.x + 0.42, 1.0, qb.root.z + 0.15)
  /* the laptop's dots arc over her head (clear of her hair), hers run low to the rack */
  const paths = [arcPath(fromLap, target, 0.8), arcPath(fromPhone, target, 0.08)]
  const dots = stream(scene, 6, 1.5, '#2D63FB', 0.036)
  const clk = slideClock('S26T02', scene, HB, people)
  const hand = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L02)
    const cq = frameT(c, L02, F02)
    people.forEach((s) => s.update(c, camera))
    const [al, ar] = ty.arms(cq, 1 - down(cq))
    devFront(down(cq) > 0.5 ? null : al, down(cq) > 0.5 ? null : ar, TWIST)
    qFront(null, phoneArm)
    handWorld('R', qb.sh, phoneArm, qb.h, qb.root, camera, hand, 0.07)
    phone.position.copy(hand).add(new THREE.Vector3(0, 0.05, 0))
    phone.rotation.set(-0.35, yawTo(qb.root, camera), 0)
    /* the rack: on, off, wheeled out, the empty slot, the new rack in and on; the old colours back at the end */
    const outK = seg(c, 2.0, 3.0)
    const inK = seg(c, 4.4, 5.4)
    const x = P02.rack[0] + (P02.out - P02.rack[0]) * (c < 4.0 ? outK : 1 - inK)
    R.g.position.x = x
    const scheme = (c < 4.0 ? 0 : 1) * (1 - seg(c, T02.reset[0], T02.reset[1]))
    const power = (1 - seg(c, 1.4, 1.75)) + seg(c, 5.45, 5.9) * (c > 5 ? 1 : 0)
    R.set(scheme, Math.min(1, power), c)
    setOp(slot, seg(c, 2.3, 2.8) * (1 - seg(c, 4.6, 5.1)))
    /* the dots run while the rack serves */
    const serving = (1 - seg(c, 1.35, 1.5)) + seg(c, 5.95, 6.2)
    dots(c, paths, (i) => i % 2, 1.1, Math.min(1, serving))
  }
}

/* ================================================================== T03 · an office swapping computers / a rolling deployment */

/*
 * SLIDE 12 · T03-AN (TR 3): "Replacing old computers with new computers one group at a time in an office, while the
 * remaining computers continue working — just as a rolling deployment updates instances in batches while others
 * continue serving requests."
 *
 *   everyday: an office, four workstations          concept: a row of six racks, a user at a laptop
 *   group A (left two): the IT technician lifts      pair 1, pair 2, pair 3 in turn: the old pair lowers
 *   both old laptops into his crate and sets two     into the floor and a new pair rises in its place;
 *   new ones on the desks; their two users wait,     request dots from the user always reach the racks
 *   the other two keep typing                        still running, never the pair being swapped
 *   he wheels the crate to group B and does it
 *   again; group A types on its new laptops
 *   8.4-9.0 the old look returns                     8.4-9.0 the old colours return
 */
const L03 = 9
const F03 = 108
const HOLD03 = 4.35
const CAM03: V3 = [0.12, 1.45, 7.45]
const AT03: V3 = [0.12, 1.0, -0.5]
const FOV03 = 33
/** the typists' places (x) and the groups; the technician's place behind each group */
const WX = [-2.12, -0.82, 0.48, 1.78]
/* Slide 12 review (user, 2026-12-03): "the person picks up and hands over the laptop too quickly", the giver's and the
 * receiver's hands did not line up with the laptop, and the technician jumped from desk to desk (one laptop swapped in
 * 1.3 s, a 0.4 s dash between desks). The everyday card now runs its own 22 s loop (the concept card keeps its 9 s),
 * every move eased. Per desk, from its start o (PH03):
 *   -0.2..0.25  the group stops typing (both users of a group wait, as before)
 *   0.1..0.55   this user's hands come off the keys; 0.15..0.6 the technician's hands come to the laptop's two sides
 *   0.6..1.3    he lifts it and carries it over the crate (an arc); 1.3..1.65 lowers it in
 *   1.85..2.25  he lifts the new one out; 2.25..2.95 carries it over and sets it down at his side of the desk
 *   2.55..2.95  the user's hands come up to its near edge: both hold it, 2.95..3.15, the hand-over
 *   3.15..3.5   he lets go; 3.15..3.65 she draws it back to her place; the group types again when its second laptop is in
 * then he walks (eased, ~1.4 s) to the next desk; after desk 4 back to desk 1; the old look returns at the loop's end. */
const L03E = 22
const F03E = 220
const O03 = [0.5, 5.25, 10.1, 14.85]
const PH03 = { stop: [-0.2, 0.25], away: [0.1, 0.55], reach: [0.15, 0.6], carry: [0.6, 1.3], lower: [1.3, 1.65], lift: [1.85, 2.25], deliver: [2.25, 2.95], recv: [2.55, 2.95], let: [3.15, 3.5], pull: [3.15, 3.65], type: [3.5, 3.9] } as const
/** the held frame: desk 2's hand-over, both people's hands on the new laptop */
const HOLD03E = O03[1] + 3.05
const T03RE = [21.2, 21.8] as const
/** a typist's finger taps on a three-frame cycle, so their frames repeat (one picture each) instead of 220 new ones */
const tap03 = (c: number) => (Math.round(c * (F03E / L03E)) % 3) * ((2 * Math.PI) / 26 / 3)
/** a walk between places with an eased start and stop (the technician's) */
function easedWalk(keys: [number, number, number][]) {
  return (c: number, out: THREE.Vector3) => {
    let w = 0
    out.set(keys[0][1], 0, keys[0][2])
    for (let i = 1; i < keys.length; i++) {
      const [t0, x0, z0] = keys[i - 1]
      const [t1, x1, z1] = keys[i]
      if (c >= t1) {
        out.set(x1, 0, z1)
        continue
      }
      if (c > t0) {
        const k = 0.5 - 0.5 * Math.cos(Math.PI * ((c - t0) / (t1 - t0)))
        out.set(lerp(x0, x1, k), 0, lerp(z0, z1, k))
        if (Math.hypot(x1 - x0, z1 - z0) > 0.01) w = Math.min(1, Math.min(c - t0, t1 - c) / 0.35)
      }
      break
    }
    return w
  }
}
const TECH_Z = -0.72
const T03R = [8.4, 9.0] as const

/** a laptop's colours: old (dark grey body, dim beige screen) .. new (silver, bright) */
function lapLook(lap: THREE.Object3D) {
  const bodies: THREE.MeshStandardMaterial[] = []
  const screens: THREE.MeshBasicMaterial[] = []
  lap.traverse((n) => {
    const m = (n as THREE.Mesh).material
    if (!m) return
    if ((m as THREE.MeshBasicMaterial).isMeshBasicMaterial) screens.push(m as THREE.MeshBasicMaterial)
    else if ((m as THREE.MeshStandardMaterial).color?.getHexString() === 'c9d1de') bodies.push(m as THREE.MeshStandardMaterial)
  })
  const oldB = new THREE.Color('#5E6572')
  const newB = new THREE.Color('#C9D1DE')
  const oldS = new THREE.Color('#8E8A80')
  const newS = new THREE.Color('#FFFFFF')
  return (k: number) => {
    bodies.forEach((m) => m.color.copy(oldB).lerp(newB, k))
    screens.forEach((m) => m.color.copy(oldS).lerp(newS, k))
  }
}

function setupT03Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, CAM03, AT03, FOV03)
  lights(scene, [0, 1.0, -0.6], 2.0, 5)
  room(scene, { wall: '#F1F4FA', floor: plankTex('#D9C7A8', '#C4AF8C', [8, 6]), trim: '#1F2E63', wallZ: -1.6, glow: 0.45 })
  /* the office: a window band and a wall clock on the back wall */
  for (const x of [-1.3, 0.0, 1.3]) {
    scene.add(flat(box(1.0, 0.8, 0.04, mat('#FFFFFF', { roughness: 0.4 }), [x, 1.95, -1.57], 0.01)))
    scene.add(flat(box(0.92, 0.72, 0.02, mat('#BFD6FF', { roughness: 0.2, emissive: new THREE.Color('#DCE9FF'), emissiveIntensity: 0.5 }), [x, 1.95, -1.55])))
  }
  /* four typists at their desks */
  const CFG = [
    who(CAST_PRESETS.meera, { name: 'Colleague 1', gender: 'female', skinTone: 'wheatish', hair: { style: 'bun', color: 'black' }, outfit: { top: 'blouse', topColor: '#E4578F', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { earrings: true, glasses: 'none', watch: false } }),
    who(CAST_PRESETS.arjun, { name: 'Colleague 2', skinTone: 'medium', hair: { style: 'sidePart', color: 'black' }, outfit: { top: 'shirt', topColor: '#95C2FB', bottom: 'trousers', bottomColor: '#1F2A4A', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', beard: 'none', watch: true } }),
    who(CAST_PRESETS.ananya, { name: 'Colleague 3', gender: 'female', skinTone: 'dusky', hair: { style: 'long', color: 'black' }, outfit: { top: 'kurta', topColor: '#14B8A6', bottom: 'salwar', bottomColor: '#F1E3C8', shoeColor: '#5A3A2A' }, accessories: { earrings: true, glasses: 'none', watch: true } }),
    who(CAST_PRESETS.rohan, { name: 'Colleague 4', skinTone: 'deep', hair: { style: 'short', color: 'black' }, outfit: { top: 'polo', topColor: '#F2B33D', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#5A3A2A' }, accessories: { beard: 'short', watch: true, glasses: 'none' } }),
  ]
  const bodies = CFG.map((cfg, i) => body(cfg, [WX[i], 0, 0.05], [1.6, 1.7, 1.58, 1.72][i]))
  const desks = bodies.map((b, i) => typistDesk(scene, b, camera, { top: '#FFFFFF', leg: '#8E98AA', screen: laptopScreenTex(), key: `t03d${i}`, deskW: 0.5 }))
  const looks = desks.map((d) => lapLook(d.lap))
  const home = desks.map((d) => d.lap.position.clone())
  const homeRot = desks.map((d) => d.lap.rotation.y)
  /* the technician and his crate on a trolley: behind group A, then group B, then back */
  /* midway between two typists AS SEEN: he stands further back, so his x is spread out from the camera's axis by the
     depth ratio (perspective would otherwise pull him onto the typist in front) */
  const tx = WX.map((x) => (x + 0.65 - CAM03[0]) * ((CAM03[2] - TECH_Z) / (CAM03[2] - 0.05)) + CAM03[0])
  const at = (i: number, k: number) => O03[i] + k
  const tKeys: [number, number, number][] = [[0, tx[0], TECH_Z]]
  O03.forEach((_, i) => {
    if (i > 0) tKeys.push([at(i, 0.1), tx[i], TECH_Z])
    tKeys.push([at(i, 3.45), tx[i], TECH_Z])
  })
  tKeys.push([L03E - 0.5, tx[0], TECH_Z], [L03E, tx[0], TECH_Z])
  const tAt = easedWalk(tKeys)
  const tb = body(who(CAST_PRESETS.dev, { name: 'Technician', skinTone: 'fair', hair: { style: 'buzz', color: 'darkBrown' }, outfit: { top: 'polo', topColor: '#1F2E63', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', beard: 'stubble', watch: true } }), [tx[0], 0, TECH_Z], 1.74)
  const CRATE = { w: 0.5, h: 0.22, d: 0.34, y: 0.62, dz: 0.38 }
  const trolley = new THREE.Group()
  trolley.add(box(CRATE.w + 0.08, 0.03, CRATE.d + 0.06, mat('#8E98AA', { metalness: 0.4, roughness: 0.35 }), [0, CRATE.y - 0.02, 0], 0.01))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    trolley.add(box(0.025, CRATE.y - 0.06, 0.025, mat('#8E98AA', { metalness: 0.4 }), [sx * (CRATE.w / 2), (CRATE.y - 0.06) / 2 + 0.04, sz * (CRATE.d / 2)]))
    trolley.add(cyl(0.035, 0.035, 0.03, mat('#2C3545'), [sx * (CRATE.w / 2), 0.035, sz * (CRATE.d / 2)], 14).rotateX(Math.PI / 2))
  }
  const crateM = mat('#C49A6C', { roughness: 0.75 })
  trolley.add(box(CRATE.w, 0.02, CRATE.d, crateM, [0, CRATE.y + 0.01, 0]))
  trolley.add(box(CRATE.w, CRATE.h, 0.02, crateM, [0, CRATE.y + CRATE.h / 2, CRATE.d / 2]))
  trolley.add(box(CRATE.w, CRATE.h, 0.02, crateM, [0, CRATE.y + CRATE.h / 2, -CRATE.d / 2]))
  trolley.add(box(0.02, CRATE.h, CRATE.d, crateM, [CRATE.w / 2, CRATE.y + CRATE.h / 2, 0]))
  trolley.add(box(0.02, CRATE.h, CRATE.d, crateM, [-CRATE.w / 2, CRATE.y + CRATE.h / 2, 0]))
  trolley.add(flat(box(CRATE.w * 0.6, 0.04, 0.005, mat('#2D63FB'), [0, CRATE.y + CRATE.h * 0.6, CRATE.d / 2 + 0.012])))
  scene.add(trolley)
  const tPos = new THREE.Vector3()
  /* where he sets the new laptop down: on the desk, 0.1 m from its place toward him (she draws it back from there) */
  const hp = home.map((h, i) => {
    const d = new THREE.Vector3(tx[i] - h.x, 0, TECH_Z - h.z).normalize()
    return h.clone().addScaledVector(d, 0.1)
  })
  /* where he carries a laptop: low in front of him, centred on his body AS SEEN (rig x 200, hands at rig y CARRY_Y, the
     elbows a little bent), a little nearer the camera than he is, so both arms hang to its two sides (carried at
     shoulder height and off-centre, one arm went out flat and the other elbow-up: review 2026-12-03) */
  const CARRY_Y = 384
  const carryAt = tx.map((x) => {
    const root = new THREE.Vector3(x, 0, TECH_Z)
    const pl = rigToWorld({ x: 200, y: CARRY_Y }, tb.h, root, camera, new THREE.Vector3())
    const cam = camera.position
    const zH = TECH_Z + 0.16
    return cam.clone().addScaledVector(pl.clone().sub(cam), (zH - cam.z) / (pl.z - cam.z))
  })
  /** a laptop's place at c: on its desk, carried over the crate, lowered in; the new one lifted out, carried, set down
   *  near him, drawn back to its place */
  const lapAt = (i: number, c: number, out: THREE.Vector3) => {
    const P = PH03
    const a = home[i]
    if (c < at(i, P.carry[0]) || c >= at(i, P.pull[1])) return out.copy(a)
    tAt(at(i, 1.5), tPos)
    const inCrate = new THREE.Vector3(tPos.x, CRATE.y + 0.05, tPos.z + CRATE.dz)
    const over = carryAt[i]
    if (c < at(i, P.carry[1])) {
      const k = seg(c, at(i, P.carry[0]), at(i, P.carry[1]))
      out.lerpVectors(a, over, k)
      out.y += Math.sin(k * Math.PI) * 0.06
      return out
    }
    if (c < at(i, P.lower[1])) return out.lerpVectors(over, inCrate, seg(c, at(i, P.lower[0]), at(i, P.lower[1])))
    if (c < at(i, P.lift[0])) return out.copy(inCrate)
    if (c < at(i, P.lift[1])) return out.lerpVectors(inCrate, over, seg(c, at(i, P.lift[0]), at(i, P.lift[1])))
    if (c < at(i, P.deliver[1])) {
      const k = seg(c, at(i, P.deliver[0]), at(i, P.deliver[1]))
      out.lerpVectors(over, hp[i], k)
      out.y += Math.sin(k * Math.PI) * 0.06
      return out
    }
    if (c < at(i, P.pull[0])) return out.copy(hp[i])
    return out.lerpVectors(hp[i], a, seg(c, at(i, P.pull[0]), at(i, P.pull[1])))
  }
  /* the technician's hands. At the desk only his near hand (R, the side away from the user) holds the laptop, so no arm
     crosses its screen; the other hand joins once it is lifted clear and leaves before it is set down. A hand going to
     or from the laptop travels on a raised path, so it never passes under the desk top in front of it. */
  const lapPos = new THREE.Vector3()
  const handW = (side: 'L' | 'R', i: number, c: number) =>
    side === 'R'
      ? hold(c, at(i, PH03.reach[0]), at(i, PH03.reach[1]), at(i, PH03.let[0]), at(i, PH03.let[1]))
      : hold(c, at(i, PH03.carry[0]) + 0.3, at(i, PH03.carry[1]), at(i, PH03.deliver[0]) + 0.3, at(i, PH03.deliver[1]) - 0.1)
  const tArms = (c: number): [Arm, Arm] => {
    tAt(c, tPos)
    const b2: Body = { ...tb, root: tPos.clone() }
    const walkW = tAt(c, new THREE.Vector3())
    const out: Arm[] = []
    for (const side of ['L', 'R'] as const) {
      let a: Arm = REST
      for (let i = 0; i < 4; i++) {
        const w = handW(side, i, c)
        if (w <= 0) continue
        lapAt(i, Math.min(Math.max(c, at(i, PH03.reach[1])), at(i, PH03.let[0])), lapPos)
        /* close to him (carried) his grip is a little wider than his shoulders and the elbows bend outward, the way a
           low-held tray reads face-on; out over the desk his near hand takes the side nearest him */
        const near = lapPos.z - TECH_Z < 0.42
        lapPos.x += (side === 'L' ? -1 : 1) * (near ? 0.2 : 0.17)
        lapPos.y += 0.012
        const f = armAt(b2, side, lapPos, camera, near ? 'out' : 'low')
        if (w >= 0.999) {
          a = f
          continue
        }
        const h0 = handPt(side, b2.sh, REST)
        const h1 = handPt(side, b2.sh, f)
        const q = { x: lerp(h0.x, h1.x, w), y: lerp(h0.y, h1.y, w) - (side === 'R' ? 70 : 0) * Math.sin(Math.PI * w) }
        const u = ik2(side, b2.sh, q, false)
        const v = ik2(side, b2.sh, q, true)
        a = near ? (Math.sin(u.s * DEG) >= Math.sin(v.s * DEG) ? u : v) : Math.cos(u.s * DEG) >= Math.cos(v.s * DEG) ? u : v
      }
      /* pushing the trolley while he walks between desks */
      a = mixArm(a, armAt(b2, side, new THREE.Vector3(tPos.x + (side === 'L' ? -0.2 : 0.2), CRATE.y + CRATE.h, tPos.z + CRATE.dz - CRATE.d / 2), camera, 'low'), walkW)
      out.push(a)
    }
    return [out[0], out[1]]
  }
  /** the desk top's height on his rig while he works at desk i (a hand drawn in front of the desk must be above it) */
  const deskTopY = (i: number) => {
    tAt(at(i, 1.5), tPos)
    /* the desk top's NEAR edge (the camera's side): below it a hand would be drawn over the desk's front */
    const near = hp[i].clone().setY(desks[i].deskH)
    near.z += 0.3
    return worldToRig(near, tPos, tb.h, camera).y
  }
  const pos = new THREE.Vector3()
  const tPose = (p: Pose, c: number) => {
    const w = tAt(c, pos)
    const [l, r] = tArms(c)
    setArms(p, l, r)
    const carry = Math.max(...[0, 1, 2, 3].map((i) => hold(c, at(i, PH03.reach[1]) - 0.15, at(i, PH03.reach[1]), at(i, PH03.let[0]), at(i, PH03.let[0]) + 0.2)))
    const carryL = Math.max(...[0, 1, 2, 3].map((i) => handW('L', i, c)))
    grip(p, 'L', Math.max(carryL, w))
    grip(p, 'R', Math.max(carry, w))
    walkLegs(p, c, w, c < at(3, 3.45) ? 1 : -1)
    to(p, 'headNod', 0.28, carry)
    to(p, 'lookY', 0.6, carry)
    /* at the hand-over he looks across at the user taking it */
    const meet = Math.max(...[0, 1, 2, 3].map((i) => hold(c, at(i, PH03.recv[0]), at(i, PH03.recv[1]), at(i, PH03.let[0]), at(i, PH03.let[1]))))
    to(p, 'headTurn', -0.35, meet)
    to(p, 'lookX', -0.8, meet)
    to(p, 'headNod', 0.12, meet)
  }
  const groupOf = (i: number) => (i < 2 ? 0 : 1)
  /** the group's typing: off from its first desk's stop to its second desk's return */
  const typing = (i: number, c: number) => {
    const g = groupOf(i) * 2
    return 1 - hold(c, at(g, PH03.stop[0]), at(g, PH03.stop[1]), at(g + 1, PH03.type[0]), at(g + 1, PH03.type[1]))
  }
  /** this user's hands on her laptop: off while it is away, back on it as it is set down */
  const onKeys = (i: number, c: number) => 1 - hold(c, at(i, PH03.away[0]), at(i, PH03.away[1]), at(i, PH03.recv[0]), at(i, PH03.recv[1]))
  const lapNow = new THREE.Vector3()
  /** her arms: the typing arms, carried by the laptop's offset from its place (the hand-over point, then drawn home);
   *  while it is away, the laptop she reaches for is the one about to be set down */
  const typArms = (i: number, c: number): [Arm, Arm] => {
    const b = bodies[i]
    const [l, r] = desks[i].arms(tap03(c), typing(i, c))
    const on = onKeys(i, c)
    const away = c >= at(i, PH03.carry[0]) && c < at(i, PH03.deliver[1])
    lapAt(i, away ? at(i, PH03.deliver[1]) : c, lapNow)
    const p0 = worldToRig(home[i], b.root, b.h, camera)
    const p1 = worldToRig(lapNow, b.root, b.h, camera)
    const dx = p1.x - p0.x
    const dy = p1.y - p0.y
    const follow = (side: 'L' | 'R', ref: Arm): Arm => {
      if (Math.hypot(dx, dy) < 0.5) return ref
      const h = handPt(side, b.sh, ref)
      const q = { x: h.x + dx, y: h.y + dy }
      const u = ik2(side, b.sh, q, false)
      const v = ik2(side, b.sh, q, true)
      const du = Math.abs(u.s - ref.s) + Math.abs(u.e - ref.e)
      const dv = Math.abs(v.s - ref.s) + Math.abs(v.e - ref.e)
      return du <= dv ? u : v
    }
    /* off the keys and back: the hand travels on a raised path (blending the angles took the near hand under the desk
       top on its way up, review 2026-12-03) */
    const lift = (side: 'L' | 'R', ref: Arm): Arm => {
      const f = follow(side, ref)
      if (on >= 0.999) return f
      if (on <= 0.001) return REST
      const h0 = handPt(side, b.sh, REST)
      const h1 = handPt(side, b.sh, f)
      const q = { x: lerp(h0.x, h1.x, on), y: lerp(h0.y, h1.y, on) - 46 * Math.sin(Math.PI * on) }
      const u = ik2(side, b.sh, q, false)
      const v = ik2(side, b.sh, q, true)
      /* of the two elbows, the one nearer the plain blend of the two poses (never a flip out to the side) */
      const m = mixArm(REST, f, on)
      return Math.abs(u.s - m.s) + Math.abs(u.e - m.e) <= Math.abs(v.s - m.s) + Math.abs(v.e - m.e) ? u : v
    }
    return [lift('L', l), lift('R', r)]
  }
  const typPose = (i: number) => (p: Pose, c: number) => {
    const on = onKeys(i, c)
    const wait = 1 - typing(i, c)
    desks[i].pose(p, tap03(c), typing(i, c), on)
    const [l, r] = typArms(i, c)
    setArms(p, l, r)
    /* waiting: a look across at the technician behind her desk */
    to(p, 'headTurn', 0.45, wait)
    to(p, 'lookX', 0.9, wait)
    to(p, 'headNod', 0.12 * on + 0.05 * (1 - on), wait)
    to(p, 'lookY', 0.2 * on, wait)
  }
  const HB = devHold(HOLD03E)
  const faces = (i: number): [number, string][] => {
    const g = groupOf(i) * 2
    return [[0, 'neutral'], [at(g, PH03.stop[0]), 'listening'], [at(g + 1, PH03.type[0]), 'happy'], [at(g + 1, PH03.type[0]) + 1.4, 'neutral']].sort((x, y) => (x[0] as number) - (y[0] as number)) as [number, string][]
  }
  const typists = bodies.map((b, i) => {
    const sp = person({ config: b.cfg, seed: 2631 + i, faces: faces(i), pose: typPose(i), loop: L03E, height: b.h, frames: F03E, redraw, holdT: HB })
    sp.object.position.copy(b.root)
    scene.add(sp.object)
    return sp
  })
  const tp = person({ config: tb.cfg, dress: withNeck(LANYARD('#2D63FB')), seed: 2639, faces: [[0, 'neutral'], [at(0, 0), 'thinking'], [at(1, 3.4), 'happy'], [at(2, 0), 'thinking'], [at(3, 3.4), 'proud'], [L03E - 2.4, 'neutral']], pose: tPose, loop: L03E, height: tb.h, frames: F03E, redraw, holdT: HB })
  scene.add(tp.object)
  const people = [...typists, tp]
  const fronts = desks.map((d, i) => d.front(typists[i]))
  /* his forearms and hands drawn in front of the laptop he carries (it is held 0.16 m in front of him) */
  const tFront = frontArms(scene, tp, tb, camera, 't03t', 0.3)
  /* ... and in front of the laptop on the desk (0.6-0.75 m in front of him) while he takes it from / gives it to the user */
  const tFrontDesk = frontArms(scene, tp, tb, camera, 't03td', 0.85)
  const DESK_Y = O03.map((_, i) => deskTopY(i))
  /** the desk whose laptop his hands are on, or -1; and how far in front of him that laptop is (which overlay draws
   *  his hands: the near one while it is out over the desk, the other while it is close to him) */
  const working = (c: number) => [0, 1, 2, 3].findIndex((i) => c >= at(i, PH03.reach[0]) && c < at(i, PH03.let[1]))
  const lapDepth = new THREE.Vector3()
  const farOut = (i: number, c: number) => {
    lapAt(i, Math.min(Math.max(c, at(i, PH03.reach[1])), at(i, PH03.let[0])), lapDepth)
    return lapDepth.z - TECH_Z > 0.42
  }
  const clk = slideClock('S26T03', scene, HB, people)
  return (t: number) => {
    const tt = clk.time(t)
    const c = tt === HB ? HB : mod(tt, L03E)
    const cq = c === HB ? HB : frameT(c, L03E, F03E)
    tAt(c, tp.object.position)
    tb.root.copy(tp.object.position)
    trolley.position.set(tb.root.x, 0, tb.root.z + CRATE.dz)
    people.forEach((s) => s.update(c, camera))
    desks.forEach((d, i) => {
      const on = onKeys(i, cq)
      const [al, ar] = typArms(i, cq)
      fronts[i](on < 0.5 ? null : al, on < 0.5 ? null : ar, TWIST)
      lapAt(i, c, d.lap.position)
      d.lap.rotation.y = homeRot[i]
      /* the new laptop comes up out of the crate; the old look returns at the loop's end */
      looks[i]((c >= at(i, PH03.lift[0]) ? 1 : 0) * (1 - seg(c, T03RE[0], T03RE[1])))
    })
    const [la, ra] = tArms(cq)
    const di = working(cq)
    const out = di >= 0 && farOut(di, cq)
    /* out over the desk: his hand is drawn in front only while it is above the desk top (on its way it is behind it) */
    const show = (a: Arm, side: 'L' | 'R') => !out || handPt(side, tb.sh, a).y < DESK_Y[di]
    tFront(out ? null : la, out ? null : ra)
    tFrontDesk(out && show(la, 'L') ? la : null, out && show(ra, 'R') ? ra : null)
  }
}

/* ------------------------------------------------------------------ T03 concept: racks swapped two at a time */

const RX = [-0.75, -0.25, 0.25, 0.75, 1.25, 1.75]
const RACK_Z = -0.95
const PAIR = [{ down: 0.5, up: 1.4, done: 2.1 }, { down: 2.9, up: 3.8, done: 4.5 }, { down: 5.3, up: 6.2, done: 6.9 }]
function setupT03Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, [0.0, 1.35, 6.3], [0.0, 0.92, -0.6], FOV03)
  lights(scene, [0, 1.0, -0.6], 2.0, 5)
  room(scene, { wall: '#EEF2FA', floor: tileTex('#E3EAF8', '#C9D5EC', 2, [10, 8]), trim: '#1F2E63', wallZ: -1.6, glow: 0.45 })
  scene.add(flat(box(5, 0.06, 0.18, mat('#8E98AA', { metalness: 0.4, roughness: 0.4 }), [0.5, 2.0, -1.48], 0.01)))
  /* a hatch under each rack (the lift) */
  const hatchM = mat('#B9C6E2', { roughness: 0.5 })
  RX.forEach((x) => scene.add(flat(box(0.5, 0.008, 0.5, hatchM, [x, 0.004, RACK_Z], 0.004))))
  const racks = RX.map((x) => rack(scene, x, RACK_Z, { w: 0.42, h: 1.35, d: 0.44 }))
  /* the user at the laptop */
  const db = body(who(CAST_PRESETS.kabir, { name: 'User', skinTone: 'medium', hair: { style: 'curly', color: 'black' }, outfit: { top: 'hoodie', topColor: '#3B6FF0', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#F2F2F5' }, accessories: { glasses: 'none', watch: false } }), [-1.78, 0, 0.3], 1.62)
  const ty = typistDesk(scene, db, camera, { top: '#FFFFFF', leg: '#8E98AA', screen: laptopScreenTex(), key: 't03c', deskW: 0.5 })
  const HB = devHold(HOLD03)
  const dp = person({ config: db.cfg, seed: 2641, faces: [[0, 'happy'], [4.0, 'neutral'], [6.9, 'happy']], pose: (p, c) => ty.pose(p, c, 1), loop: L03, height: db.h, frames: F03, redraw, holdT: HB })
  dp.object.position.copy(db.root)
  scene.add(dp.object)
  const front = ty.front(dp)
  /* request dots: to every rack that is up, round-robin */
  const from = ty.center.clone()
  const paths = racks.map((r) => arcPath(from, r.front(0.95), 0.45))
  const dots = stream(scene, 12, 2.25, '#2D63FB', 0.036)
  /** pair p's lift: 0 up and running .. 1 down in the floor */
  const lift = (p: number, c: number) => hold(c, PAIR[p].down, PAIR[p].down + 0.6, PAIR[p].up, PAIR[p].up + 0.6)
  const busy = (i: number, c: number) => lift(Math.floor(i / 2), c) > 0.02 || c > PAIR[Math.floor(i / 2)].down - 0.15 && c < PAIR[Math.floor(i / 2)].done - 0.4
  const clk = slideClock('S26T03', scene, HB, [dp])
  return (t: number) => {
    const c = mod(clk.time(t), L03)
    const cq = frameT(c, L03, F03)
    dp.update(c, camera)
    const [al, ar] = ty.arms(cq, 1)
    front(al, ar, TWIST)
    const back = seg(c, T03R[0], T03R[1])
    racks.forEach((r, i) => {
      const p = Math.floor(i / 2)
      const k = lift(p, c)
      r.g.position.y = -r.h * k
      r.g.visible = k < 0.995
      const scheme = (c >= PAIR[p].down + 0.6 ? 1 : 0) * (1 - back)
      const power = 1 - hold(c, PAIR[p].down - 0.15, PAIR[p].down, PAIR[p].up + 0.6, PAIR[p].done)
      r.set(scheme, power, c)
    })
    /* a dot launched at time L goes to the next rack (round-robin) that is up then; skipped while its pair is out */
    dots(c, paths, (i, launch) => {
      const lc = mod(launch, L03)
      for (let k = 0; k < 6; k++) {
        const j = (i + k) % 6
        if (!busy(j, lc) && !busy(j, lc + 0.9)) return j
      }
      return -1
    }, 0.9)
  }
}

/* ================================================================== T07 · two identical classrooms / blue-green */

/*
 * SLIDE 16 · T07-AN (TR 7): "Two identical classrooms are prepared. Classes happen in one classroom while the other is
 * prepared for the next batch. Once ready, students are moved to the second classroom — just as blue-green deployment
 * switches live traffic from the old environment to the new one."
 *
 * The loop alternates, as blue and green do: the class is in room A while the helper prepares room B (wipes its board);
 * the class moves to B; the teacher draws the lesson in B while the helper prepares A; the class moves back to A.
 *
 *   everyday: two identical classrooms side by side   concept: two identical server rooms side by side
 *   0.0-2.4  class in A; helper wipes B's board         A serves the user's requests; a release loads into B
 *   2.5-4.0  students and teacher walk A -> B           2.5-2.9 the requests switch to B
 *   4.0-6.4  class in B (lesson drawn); helper -> A     B serves; a release loads into A
 *   6.5-8.0  class walks B -> A                         6.5-6.9 the requests switch back to A
 *   8.0-9.0  class in A, the lesson drawn again         A serves
 */
const L07 = 9
const F07 = 135 // 108 at 9 s; 135 keeps the people's frame rate after the slowdown below
/* review 2026-12-02 round 3: the slide's two cards run 25 % slower (one shared clock, so they stay in step) */
const PACE07 = 0.8
const HOLD07 = 5.0
const CAM07: V3 = [0.35, 2.6, 6.6]
const AT07: V3 = [0.05, 0.85, -0.7]
const FOV07 = 33
const ROOM_DX = 2.4
const WALL07 = -1.8
/* review 2026-12-02 ("the students must face the board"): the rig has no back view, so the board is on a mobile
   stand at the room's LEFT side, turned about y (`rot`) so its face points at the class and still reads to the camera;
   the students turn their heads to it. Everyday card only: its own camera, wider than the concept's. */
const CAM07E: V3 = [0.2, 2.6, 7.6]
const AT07E: V3 = [0.0, 0.9, -0.6]
const BOARD = { x: -1.8, z: -0.95, y: 1.62, w: 0.84, h: 0.56, rot: 0.85 }
/** a point on room r's board: u along its width (+ toward its right end), v up, n out of its face */
const boardPt = (r: number, u: number, v: number, n: number, out: THREE.Vector3) =>
  out.set(BOARD.x + r * ROOM_DX + Math.cos(BOARD.rot) * u + Math.sin(BOARD.rot) * n, BOARD.y + v, BOARD.z - Math.sin(BOARD.rot) * u + Math.cos(BOARD.rot) * n)
/** student spots in room A (room B: + ROOM_DX), the teacher's spot left of the board, the helper's at its right end */
const STU = [[-1.1, -0.1], [-0.63, 0.0], [-0.16, -0.1]] as const
const TEACH = [-2.25, -0.35] as const
const HELP = [-1.02, -1.08] as const
const MOVE = [[2.5, 4.0], [6.5, 8.0]] as const

/** the board: a lesson (shapes and lines, no words) drawn up to `draw`, wiped from the left up to `wipe` */
function boardPaint(g: CanvasRenderingContext2D, s: number) {
  const W = 190
  const H = 124
  rr(g, 0, 0, W, H, 4, '#FFFFFF')
  const draw = Math.floor(s / 100) / 10
  const wipe = (s % 100) / 10
  g.lineCap = 'round'
  g.lineJoin = 'round'
  const parts = [
    () => {
      g.strokeStyle = '#2D63FB'
      g.lineWidth = 4
      g.beginPath()
      g.moveTo(26, 96)
      g.lineTo(62, 30)
      g.lineTo(98, 96)
      g.closePath()
      g.stroke()
    },
    () => {
      g.strokeStyle = '#FF8A3D'
      g.lineWidth = 4
      g.beginPath()
      g.arc(140, 58, 26, 0, TAU)
      g.stroke()
    },
    () => {
      g.strokeStyle = '#2D63FB'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(104, 60)
      g.lineTo(110, 60)
      g.stroke()
    },
    () => {
      g.strokeStyle = '#22304F'
      g.lineWidth = 3
      for (let k = 0; k < 2; k++) {
        g.beginPath()
        g.moveTo(26 + k * 82, 110)
        g.lineTo(80 + k * 82, 110)
        g.stroke()
      }
    },
  ]
  const n = Math.round(draw * parts.length)
  for (let k = 0; k < n; k++) parts[k]()
  /* wiped from the right, where the helper stands */
  if (wipe > 0) rr(g, W * (1 - wipe), 0, W * wipe, H, 0, '#FFFFFF')
  g.strokeStyle = '#C9D3E6'
  g.lineWidth = 3
  g.strokeRect(1.5, 1.5, W - 3, H - 3)
}
/** board state per room at loop time c: draw 0..1 (lesson drawn) and wipe 0..1 */
function boardState(room: 0 | 1, c: number) {
  const q = (v: number) => Math.round(clamp01(v) * 10)
  if (room === 0) {
    if (c < 4.9) return 1000
    if (c < 6.0) return 1000 + q(seg(c, 4.9, 5.75))
    if (c < 8.0) return 0
    return q(seg(c, 8.4, 8.9)) * 100
  }
  if (c < 0.3) return 1000
  if (c < 2.0) return 1000 + q(seg(c, 0.3, 1.75))
  if (c < 4.2) return 0
  return q(seg(c, 4.35, 5.6)) * 100
}

/** the room pair both cards share: back wall, floor, the divider (open at the front), a window each */
/** each room's back door (x), the helper's way in and out */
const DOOR_X = [-0.45, -0.45 + ROOM_DX]
function twinRooms(scene: THREE.Scene, floorA: string, floorB: string, line: string, wallA = '#F1F4FA', wallB = '#F1F4FA') {
  scene.background = new THREE.Color('#EEF3FB')
  room(scene, { wall: '#F1F4FA', floor: tileTex('#E9EEF6', '#D3DCEA', 2, [10, 8]), trim: '#1F2E63', wallZ: WALL07, glow: 0.45 })
  scene.add(flat(box(2.38, 2.4, 0.02, mat(wallA, { roughness: 0.9, emissive: new THREE.Color(wallA), emissiveIntensity: 0.35 }), [-1.21, 1.2, WALL07 + 0.012])))
  scene.add(flat(box(2.38, 2.4, 0.02, mat(wallB, { roughness: 0.9, emissive: new THREE.Color(wallB), emissiveIntensity: 0.35 }), [1.21, 1.2, WALL07 + 0.012])))
  for (const dx of DOOR_X) {
    scene.add(flat(box(0.56, 1.98, 0.03, mat('#8A6A4A', { roughness: 0.6 }), [dx, 0.99, WALL07 + 0.025], 0.008)))
    scene.add(flat(box(0.48, 1.92, 0.02, mat('#2C3545', { roughness: 0.9 }), [dx, 0.96, WALL07 + 0.04])))
  }
  scene.add(floorPlane(2.35, 2.6, mat(floorA, { roughness: 0.85 }), [-1.2, 0.003, -0.5]))
  scene.add(floorPlane(2.35, 2.6, mat(floorB, { roughness: 0.85 }), [1.2, 0.003, -0.5]))
  /* the divider: from the back wall to z -0.5, its top edge visible */
  scene.add(box(0.16, 1.75, 1.3, mat('#DCE3EE', { roughness: 0.9 }), [0, 0.875, WALL07 + 0.65], 0.01))
  scene.add(flat(box(0.2, 0.06, 1.34, mat(line, { roughness: 0.5 }), [0, 1.78, WALL07 + 0.65], 0.01)))
}

function setupT07Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM07E, AT07E, FOV07)
  lights(scene, [0, 1.0, -0.8], 2.0, 5)
  twinRooms(scene, '#E4D7C2', '#E4D7C2', '#1F2E63')
  /* the same room twice: a whiteboard, three student desks with a book each */
  const boards = [0, 1].map((r) => {
    const lt = liveTex(190, 124, boardPaint)
    /* the mobile board: frame, face, tray, two legs on wheeled feet, all in the stand's own turned frame */
    const st = new THREE.Group()
    st.position.set(BOARD.x + r * ROOM_DX, BOARD.y, BOARD.z)
    st.rotation.y = BOARD.rot
    const metal = mat('#8E98AA', { metalness: 0.3, roughness: 0.4 })
    st.add(box(BOARD.w + 0.06, BOARD.h + 0.06, 0.03, metal, [0, 0, 0], 0.01))
    st.add(picture(lt.tex, BOARD.w, BOARD.h, [0, 0, 0.02], { transparent: false }))
    st.add(flat(box(BOARD.w, 0.03, 0.06, metal, [0, -BOARD.h / 2 - 0.04, 0.03])))
    const legH = BOARD.y - BOARD.h / 2
    for (const lx of [-0.3, 0.3]) {
      st.add(box(0.03, legH, 0.03, metal, [lx, -(BOARD.y + BOARD.h / 2) / 2, -0.01]))
      st.add(box(0.05, 0.03, 0.34, metal, [lx, -BOARD.y + 0.045, -0.01], 0.008))
      for (const fz of [-0.15, 0.15]) st.add(cyl(0.022, 0.022, 0.02, mat('#2C3545'), [lx, -BOARD.y + 0.022, fz], 12).rotateZ(Math.PI / 2))
    }
    scene.add(st)
    for (const [sx, sz] of STU) {
      table(scene, sx + r * ROOM_DX, sz + 0.42, 0.36, 0.3, 0.68, '#C49A6C', '#8E98AA')
      scene.add(flat(box(0.16, 0.025, 0.12, mat(['#2D63FB', '#FF8A3D', '#22C55E'][STU.findIndex((q) => q[0] === sx)], { roughness: 0.5 }), [sx + r * ROOM_DX + 0.06, 0.695, sz + 0.42], 0.004)))
    }
    return lt
  })
  /* the class: three students and the teacher, in A, then B, then A */
  const STU_CFG = [
    who(CAST_PRESETS.riya, { name: 'Student 1', gender: 'female', skinTone: 'wheatish', hair: { style: 'braid', color: 'black' }, outfit: { top: 'shirt', topColor: '#F4F7FD', bottom: 'skirt', bottomColor: '#1F2E63', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', earrings: false, watch: false } }),
    who(CAST_PRESETS.kabir, { name: 'Student 2', skinTone: 'dusky', hair: { style: 'short', color: 'black' }, outfit: { top: 'shirt', topColor: '#F4F7FD', bottom: 'trousers', bottomColor: '#1F2E63', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', watch: false } }),
    who(CAST_PRESETS.ananya, { name: 'Student 3', gender: 'female', skinTone: 'medium', hair: { style: 'ponytail', color: 'darkBrown' }, outfit: { top: 'shirt', topColor: '#F4F7FD', bottom: 'skirt', bottomColor: '#1F2E63', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', earrings: false, watch: false } }),
  ]
  const stuKeys = (i: number): [number, number, number][] => {
    const [x, z] = STU[i]
    const lane = -0.38
    /* rightmost first on the way to B, leftmost first on the way back */
    const go = MOVE[0][0] + (2 - i) * 0.15
    const back = MOVE[1][0] + i * 0.15
    return [[0, x, z], [go, x, z], [go + 0.25, x, lane], [MOVE[0][1] - 0.35 - i * 0.05, x + ROOM_DX, lane], [MOVE[0][1] - i * 0.05, x + ROOM_DX, z], [back, x + ROOM_DX, z], [back + 0.25, x + ROOM_DX, lane], [MOVE[1][1] - 0.35 - (2 - i) * 0.05, x, lane], [MOVE[1][1] - (2 - i) * 0.05, x, z], [9, x, z]]
  }
  /* the teacher follows the last student, a body-width behind */
  /* her spot in room B is by the doorway, so she follows the class there and leads it back */
  const teachKeys: [number, number, number][] = [[0, TEACH[0], TEACH[1]], [MOVE[0][0] + 0.75, TEACH[0], TEACH[1]], [MOVE[0][1] + 0.15, TEACH[0] + ROOM_DX, TEACH[1]], [MOVE[1][0] + 0.1, TEACH[0] + ROOM_DX, TEACH[1]], [MOVE[1][0] + 0.8, TEACH[0], TEACH[1]], [9, TEACH[0], TEACH[1]]]
  /* the helper: wipes B's board, steps aside; crosses to A, wipes it, steps aside; crosses back */
  /* he leaves by the room's back door (hidden behind the wall while out) and comes in by the other room's */
  const IN = WALL07 + 0.45
  const OUT = WALL07 - 0.4
  /* round 6: a reach from one spot covered only the board's near half (the arm locked straight, the fist went edge-on),
     so he wipes in three spots along the board, a side-step between, standing in front of the part already wiped */
  const wipeSpot = (r: number, u: number, n = 0.3): [number, number] => [BOARD.x + r * ROOM_DX + Math.cos(BOARD.rot) * u + Math.sin(BOARD.rot) * n, BOARD.z - Math.sin(BOARD.rot) * u + Math.cos(BOARD.rot) * n]
  const W0 = [0.6, 0.42, 0.22].map((u) => wipeSpot(0, u))
  const W1 = [0.6, 0.42, 0.22].map((u) => wipeSpot(1, u))
  const helpKeys: [number, number, number][] = [[0, ...W1[0]], [0.7, ...W1[0]], [0.9, ...W1[1]], [1.2, ...W1[1]], [1.4, ...W1[2]], [2.05, ...W1[2]], [2.45, DOOR_X[1], IN], [2.85, DOOR_X[1], OUT], [4.25, DOOR_X[1], OUT], [4.26, DOOR_X[0], OUT], [4.55, DOOR_X[0], IN], [4.8, ...W0[0]], [5.15, ...W0[0]], [5.35, ...W0[1]], [5.5, ...W0[1]], [5.7, ...W0[2]], [6.1, ...W0[2]], [6.4, DOOR_X[0], IN], [6.6, DOOR_X[0], OUT], [8.15, DOOR_X[0], OUT], [8.16, DOOR_X[1], OUT], [8.5, DOOR_X[1], IN], [8.95, ...W1[0]], [9, ...W1[0]]]
  const stuAt = STU.map((_, i) => walkPath(stuKeys(i)))
  const teachAt = walkPath(teachKeys)
  const helpAt = walkPath(helpKeys)
  const pos = new THREE.Vector3()
  const dirOf = (c: number) => (c < 5 ? 1 : -1)
  /* the room the class is in at c (0 A, 1 B), for where heads turn */
  const inRoom = (c: number) => (c > MOVE[0][1] - 0.2 && c < MOVE[1][0] + 0.2 ? 1 : 0)
  const stuPose = (i: number) => (p: Pose, c: number) => {
    const w = stuAt[i](c, pos)
    walking(p, c, w, dirOf(c))
    /* in class: head turned fully to the board on their left */
    const sit = 1 - w
    to(p, 'headTurn', -0.95, sit)
    to(p, 'lookX', -1, sit)
    to(p, 'lookY', -0.15, sit)
  }
  /* the teacher draws the lesson on the room's board (right hand, a marker) and points at it */
  const tch = body(who(CAST_PRESETS.meera, { name: 'Teacher', gender: 'female', skinTone: 'wheatish', hair: { style: 'bun', color: 'black' }, outfit: { top: 'blouse', topColor: '#8B5CF6', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', earrings: true, watch: true } }), [TEACH[0], 0, TEACH[1]], 1.66)
  /* round 4: the arm takes about 0.3 s to come up and to go down (0.1 loop-seconds was a snap) */
  const drawing = (c: number) => Math.max(hold(c, 4.15, 4.4, 5.55, 5.8), hold(c, 8.15, 8.4, 8.85, 9.0))
  const markAt = (c: number, out: THREE.Vector3) => {
    const r = inRoom(c)
    const ph = c > 7 ? seg(c, 8.4, 8.9) : seg(c, 4.35, 5.6)
    /* round 4: from 0.3 in from the board's left end and a little lower, so her raised arm stays clear of her own head
       (from 0.1 it crossed her face) */
    /* room B sits right of the camera, where the same reach lifts the elbow beside her head: start further along there */
    const u0 = r === 1 ? 0.42 : 0.3
    return boardPt(r, -BOARD.w / 2 + u0 + ph * (BOARD.w - 0.1 - u0), -0.08 + 0.07 * Math.sin(ph * TAU * 3), 0.04, out)
  }
  const tRoot = new THREE.Vector3()
  const mk = new THREE.Vector3()
  const tArm = (c: number): Arm => {
    teachAt(c, tRoot)
    const b2: Body = { ...tch, root: tRoot.clone() }
    const draw = drawing(c)
    const point = (1 - draw) * (1 - Math.min(1, teachAt(c, new THREE.Vector3()) * 4)) * hold(c, 0.3, 0.6, 2.0, 2.3)
    markAt(c, mk)
    const toBoard = armAt(b2, 'R', mk, camera, 'straight')
    const pointAt = armAt(b2, 'R', boardPt(inRoom(c), -0.12, 0.04, 0.05, new THREE.Vector3()), camera, 'straight')
    return mixArm(mixArm(REST, toBoard, draw), pointAt, point)
  }
  const tPose = (p: Pose, c: number) => {
    const w = teachAt(c, pos)
    walking(p, c, w, dirOf(c))
    setArms(p, { s: p.shoulderL, e: p.elbowL }, mixArm({ s: p.shoulderR, e: p.elbowR }, tArm(c), 1 - w))
    pointHand(p, hold(c, 0.3, 0.6, 2.0, 2.3), 'R')
    grip(p, 'R', drawing(c))
    /* she looks at the board while she draws, at the class otherwise */
    const atBoard = Math.max(drawing(c), hold(c, 0.3, 0.6, 2.0, 2.3))
    /* the board and the class are both on her right */
    to(p, 'headTurn', 0.35, (1 - w) * (1 - atBoard))
    to(p, 'lookX', 0.8, (1 - w) * (1 - atBoard))
    to(p, 'headTurn', 0.5, atBoard)
    to(p, 'lookX', 0.95, atBoard)
    to(p, 'lookY', -0.25, atBoard)
  }
  /* the helper wipes the empty room's board with a duster */
  const hb = body(who(CAST_PRESETS.rohan, { name: 'Helper', skinTone: 'deep', hair: { style: 'short', color: 'black' }, outfit: { top: 'shirt', topColor: '#C9B27C', bottom: 'trousers', bottomColor: '#A08A5A', shoeColor: '#4A3426' }, accessories: { beard: 'short', watch: false, glasses: 'none' } }), [HELP[0], 0, HELP[1]], 1.72)
  const wiping = (c: number) => Math.max(hold(c, 0.2, 0.35, 1.95, 2.1), hold(c, 4.8, 4.95, 5.95, 6.1))
  const dusterAt = (c: number, out: THREE.Vector3) => {
    const r = c > 4.5 ? 0 : 1
    const ph = r === 1 ? seg(c, 0.3, 1.75) : seg(c, 4.9, 5.75)
    /* round 6: the wipe ends at the far edge, then the duster comes back toward him before the arm drops */
    const back = r === 1 ? seg(c, 1.75, 1.98) : seg(c, 5.75, 5.98)
    return boardPt(r, lerp(BOARD.w / 2 - 0.1 - ph * (BOARD.w - 0.2), -0.02, back), 0.12 * Math.sin(ph * TAU * 4) * (1 - back) - 0.2 * back, 0.06, out)
  }
  const hRoot = new THREE.Vector3()
  const du = new THREE.Vector3()
  const hArm = (c: number): Arm => {
    helpAt(c, hRoot)
    const b2: Body = { ...hb, root: hRoot.clone() }
    dusterAt(c, du)
    /* round 5: the full reach; the pose blends it in once (it was blended twice, so the duster drifted off his hand) */
    return armAt(b2, 'L', du, camera, 'low') // round 6: the elbow low and out, never up across his face
  }
  const hPose = (p: Pose, c: number) => {
    const w = helpAt(c, pos)
    walking(p, c, w, 1)
    setArms(p, mixArm({ s: p.shoulderL, e: p.elbowL }, hArm(c), wiping(c)), { s: p.shoulderR, e: p.elbowR })
    grip(p, 'L', wiping(c))
    to(p, 'headTurn', -0.45, wiping(c))
    to(p, 'lookX', -0.9, wiping(c))
    to(p, 'lookY', -0.3, wiping(c))
  }
  const HB = devHold(HOLD07)
  const sFaces: [number, string][] = [[0, 'listening'], [MOVE[0][0], 'happy'], [MOVE[0][1], 'listening'], [MOVE[1][0], 'happy'], [MOVE[1][1], 'listening']]
  const students = STU_CFG.map((cfg, i) => {
    const sp = person({ config: cfg, dress: withTop(TIE(['#C4573A', '#2D63FB', '#C4573A'][i])), seed: 2671 + i, faces: shiftKeys(sFaces, i * 0.1, L07), pose: stuPose(i), loop: L07, height: [1.38, 1.44, 1.36][i], frames: F07, redraw, holdT: HB })
    scene.add(sp.object)
    return sp
  })
  const tp = person({ config: tch.cfg, seed: 2675, faces: [[0, 'happy'], [MOVE[0][0], 'neutral'], [4.2, 'thinking'], [5.7, 'happy'], [MOVE[1][0], 'neutral'], [8.0, 'thinking']], pose: tPose, loop: L07, height: tch.h, frames: F07, redraw, holdT: HB })
  /* review 2026-12-02 round 4: he is the helper, not a second teacher: a khaki support-staff uniform, no ID lanyard */
  const hp = person({ config: hb.cfg, seed: 2676, faces: [[0, 'thinking'], [2.1, 'happy'], [4.2, 'neutral'], [5.2, 'thinking'], [6.3, 'happy'], [8.0, 'neutral']], pose: hPose, loop: L07, height: hb.h, frames: F07, redraw, holdT: HB })
  scene.add(tp.object, hp.object)
  const people = [...students, tp, hp]
  /* the marker and the duster in their hands */
  const marker = cyl(0.012, 0.012, 0.12, mat('#2D63FB', { roughness: 0.4 }), [0, 0, 0], 10)
  const duster = box(0.12, 0.05, 0.05, mat('#C49A6C', { roughness: 0.7 }), [0, 0, 0], 0.01)
  scene.add(flat(marker), flat(duster))
  const tFront = frontArms(scene, tp, tch, camera, 't07t', 0.12)
  /* round 5-6: the turned board's near half is up to ~0.45 closer to the camera than he is. While he wipes, standing in
     front of it, his WHOLE figure is drawn again 0.5 nearer (the same pixels): a masked forearm copy left the fist,
     wrist and sleeve torn where the mask edge crossed the board. The student desks stay nearer than that. */
  const H_NEAR = 0.5
  const hFront = frontArms(scene, hp, hb, camera, 't07h', H_NEAR, { all: true })
  const clk = slideClock('S26T07', scene, HB, people)
  const hand = new THREE.Vector3()
  return (t: number) => {
    const tt = clk.time(t)
    const c = mod(tt === HB ? HB : tt * PACE07, L07)
    const cq = frameT(c, L07, F07)
    students.forEach((sp, i) => stuAt[i](c, sp.object.position))
    teachAt(c, tp.object.position)
    helpAt(c, hp.object.position)
    hp.object.visible = hp.object.position.z > WALL07 - 0.05
    tch.root.copy(tp.object.position)
    hb.root.copy(hp.object.position)
    people.forEach((s) => s.update(c, camera))
    boards[0].paint(boardState(0, c))
    boards[1].paint(boardState(1, c))
    const ta = tArm(cq)
    const d = drawing(cq)
    marker.visible = d > 0.3
    if (marker.visible) {
      handWorld('R', tch.sh, ta, tch.h, tch.root, camera, hand, 0.08)
      marker.position.copy(hand)
      marker.rotation.set(0, 0, -0.6)
    }
    tFront(null, d > 0.3 ? ta : null)
    const wp = wiping(cq)
    const ha = mixArm(REST, hArm(cq), wp)
    duster.visible = wp > 0.6
    if (duster.visible) {
      handWorld('L', hb.sh, ha, hb.h, hb.root, camera, hand, H_NEAR)
      duster.position.copy(hand)
      duster.rotation.set(0, 0, 0)
    }
    hFront(wp > 0.3 ? ha : null, null)
  }
}

/* ------------------------------------------------------------------ T07 concept: two identical server rooms */

function setupT07Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM07, AT07, FOV07)
  lights(scene, [0, 1.0, -0.8], 2.0, 5)
  twinRooms(scene, '#D3E1FF', '#D3F2DF', '#1F2E63', '#E2EBFF', '#E3F6EA')
  /* two racks per room, a stripe of the room's colour on each (Blue, Green) */
  const RXS = [-1.75, -1.05]
  const racks = [0, 1].map((r) =>
    RXS.map((x) => {
      const k = rack(scene, x + r * ROOM_DX, -1.2, { w: 0.46, h: 1.45, d: 0.44 })
      k.g.add(flat(box(0.46, 0.05, 0.445, mat(r === 0 ? '#2D63FB' : '#22C55E', { roughness: 0.4, emissive: new THREE.Color(r === 0 ? '#2D63FB' : '#22C55E'), emissiveIntensity: 0.4 }), [0, 1.475, 0], 0.01)))
      return k
    }),
  )
  /* a release (a package) loads into each rack of the idle room */
  const pkgM = mat('#F2B33D', { roughness: 0.5 })
  const pkgs = [0, 1].map(() => {
    const g = new THREE.Group()
    g.add(box(0.2, 0.16, 0.16, pkgM, [0, 0, 0], 0.015))
    g.add(flat(box(0.205, 0.03, 0.165, mat('#C8891A'), [0, 0, 0])))
    g.visible = false
    scene.add(g)
    return g
  })
  const LOAD = [{ room: 1, t: 0.5 }, { room: 0, t: 4.5 }]
  /* the user at the laptop, in front, between the rooms */
  const db = body(who(CAST_PRESETS.kabir, { name: 'User', skinTone: 'medium', hair: { style: 'curly', color: 'black' }, outfit: { top: 'hoodie', topColor: '#3B6FF0', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#F2F2F5' }, accessories: { glasses: 'none', watch: false } }), [-0.3, 0, 1.0], 1.62)
  const ty = typistDesk(scene, db, camera, { top: '#FFFFFF', leg: '#8E98AA', screen: laptopScreenTex(), key: 't07c', deskW: 0.5 })
  const HB = devHold(HOLD07)
  const dp = person({ config: db.cfg, seed: 2681, faces: [[0, 'happy'], [2.5, 'surprised'], [3.0, 'happy'], [6.5, 'surprised'], [7.0, 'happy']], pose: (p, c) => ty.pose(p, c, 1), loop: L07, height: db.h, frames: F07, redraw, holdT: HB })
  dp.object.position.copy(db.root)
  scene.add(dp.object)
  const front = ty.front(dp)
  const from = ty.center.clone()
  const paths = [0, 1].flatMap((r) => racks[r].map((k) => arcPath(from, k.front(1.0), 0.55)))
  const dots = stream(scene, 10, 2.25, '#2D63FB', 0.036)
  /** the live room at a dot's launch: A until the first switch, B until the second, then A */
  const live = (c: number) => (c >= 2.7 && c < 6.7 ? 1 : 0)
  const clk = slideClock('S26T07', scene, HB, [dp])
  return (t: number) => {
    const tt = clk.time(t)
    const c = mod(tt === HB ? HB : tt * PACE07, L07)
    const cq = frameT(c, L07, F07)
    dp.update(c, camera)
    const [al, ar] = ty.arms(cq, 1)
    front(al, ar, TWIST)
    racks.forEach((row, r) => row.forEach((k) => k.set(1, live(c) === r ? 1 : 0.35, c)))
    /* the release packages: drop from above into rack 1, then rack 2 of the idle room */
    LOAD.forEach((ld, j) => {
      const g = pkgs[j]
      const k1 = seg(c, ld.t, ld.t + 0.7)
      const k2 = seg(c, ld.t + 0.8, ld.t + 1.5)
      g.visible = c >= ld.t && c < ld.t + 1.5
      if (!g.visible) return
      const a = racks[ld.room][0].front(2.2)
      const b = racks[ld.room][0].front(1.1)
      const b2 = racks[ld.room][1].front(1.1)
      if (c < ld.t + 0.75) g.position.lerpVectors(a, b, k1)
      else g.position.lerpVectors(b2.clone().setY(2.2), b2, k2)
      g.scale.setScalar(Math.max(0.01, 1 - 0.7 * (c < ld.t + 0.75 ? seg(c, ld.t + 0.55, ld.t + 0.7) : seg(c, ld.t + 1.35, ld.t + 1.5))))
    })
    dots(c, paths, (i, launch) => live(mod(launch, L07)) * 2 + (i % 2), 1.0)
  }
}

/* ================================================================== T12 · a new dish for a few customers / a canary */

/*
 * SLIDE 26 · T12-AN (TR 12): "A restaurant introduces a new dish to a few customers first, collects their feedback,
 * and then adds it to the full menu if the response is good — just as a canary deployment releases a new version to
 * a small group of users before expanding it to everyone."
 *
 *   everyday: a small restaurant                     concept: a user's requests, an old and a new server
 *   0.3-2.4  the chef carries two plates of the new   0-2.2   one request in six goes to the new server
 *            dish to the first table only             2.0     its health check shows a tick
 *   2.6-4.2  the two customers taste it; the other   2.6-4.6 three in six
 *            table eats its usual soup                4.6     a tick again
 *   4.2-5.0  thumbs up: good feedback                5.0-8.4 every request goes to the new server, the old
 *   5.5-6.4  the chef puts the dish's picture on the          one idles
 *            menu board; the other table looks up      8.4-9.0 back to one in six
 *   7.3-8.4  he goes back to the pass
 *   8.4-9.0  the plates and the picture clear
 */
const L12 = 9
const F12 = 108
const HOLD12 = 6.9
const CAM12: V3 = [0.0, 1.5, 6.6]
const AT12: V3 = [0.0, 1.05, -0.6]
const FOV12 = 33
const R12 = {
  wall: -1.75,
  counter: { x: 0.7, z: -1.0, w: 1.1, d: 0.5, h: 0.95 },
  chef: [0.7, -1.45] as const,
  board: { x: -0.12, y: 2.17, w: 0.9, h: 0.62 },
  t1: [-1.25, 0.35] as const,
  t2: [1.45, 0.35] as const,
  tableH: 1.05,
  cust: [[-1.82, 0.3], [-0.6, 0.3], [0.9, 0.3], [2.0, 0.3]] as const,
}
const T12T = { pick: [0.3, 0.6] as const, place: [2.0, 2.4] as const, taste: [2.6, 4.2] as const, like: [4.2, 5.0] as const, card: [5.6, 6.4] as const, reset: [8.4, 9.0] as const }

/** a dish picture (no words): the new dish (a red-orange mound with greens) or a menu regular */
const dishPic = (kind: number) =>
  canvasTex(80, 60, (g) => {
    rr(g, 0, 0, 80, 60, 6, '#FFFFFF')
    g.fillStyle = '#EEF2FA'
    g.beginPath()
    g.ellipse(40, 32, 30, 20, 0, 0, TAU)
    g.fill()
    if (kind === 0) {
      g.fillStyle = '#E5533D'
      g.beginPath()
      g.ellipse(40, 32, 18, 11, 0, 0, TAU)
      g.fill()
      g.fillStyle = '#3E9B4F'
      for (const [x, y] of [[32, 28], [46, 30], [40, 36]]) {
        g.beginPath()
        g.ellipse(x, y, 4, 2, 0.5, 0, TAU)
        g.fill()
      }
    } else if (kind === 1) {
      g.fillStyle = '#F2B33D'
      g.beginPath()
      g.ellipse(40, 32, 19, 12, 0, 0, TAU)
      g.fill()
    } else if (kind === 2) {
      g.fillStyle = '#C8891A'
      rr(g, 24, 24, 32, 8, 4, '#C8891A')
      rr(g, 24, 33, 32, 5, 2, '#3E9B4F')
      rr(g, 24, 38, 32, 7, 3, '#C8891A')
    } else {
      g.fillStyle = '#3E9B4F'
      for (const [x, y] of [[32, 30], [44, 28], [38, 36], [48, 36]]) {
        g.beginPath()
        g.arc(x, y, 6, 0, TAU)
        g.fill()
      }
    }
  })
/** a plate with the new dish, or a bowl of soup */
function plate(newDish: boolean) {
  const g = new THREE.Group()
  if (newDish) {
    g.add(cyl(0.12, 0.1, 0.02, mat('#FFFFFF', { roughness: 0.3 }), [0, 0.01, 0], 32))
    const m = sphere(0.07, mat('#E5533D', { roughness: 0.5 }), [0, 0.03, 0])
    m.scale.set(1, 0.45, 0.8)
    g.add(m)
    for (let k = 0; k < 3; k++) {
      const l = sphere(0.02, mat('#3E9B4F', { roughness: 0.5 }), [Math.cos(k * 2.1) * 0.035, 0.06, Math.sin(k * 2.1) * 0.025])
      l.scale.set(1.4, 0.5, 0.9)
      g.add(l)
    }
  } else {
    g.add(cyl(0.09, 0.06, 0.07, mat('#FFFFFF', { roughness: 0.3 }), [0, 0.035, 0], 28))
    g.add(cyl(0.082, 0.082, 0.004, mat('#F2B33D', { roughness: 0.4 }), [0, 0.062, 0], 28))
  }
  g.traverse((n) => ((n as THREE.Mesh).castShadow = false))
  return g
}
function tallTable(scene: THREE.Scene, x: number, z: number) {
  scene.add(cyl(0.34, 0.34, 0.04, mat('#FFFFFF', { roughness: 0.4 }), [x, R12.tableH - 0.02, z], 36))
  scene.add(cyl(0.035, 0.035, R12.tableH - 0.04, mat('#5C6678', { metalness: 0.4, roughness: 0.4 }), [x, (R12.tableH - 0.04) / 2, z], 14))
  scene.add(cyl(0.2, 0.22, 0.03, mat('#5C6678', { metalness: 0.4, roughness: 0.4 }), [x, 0.015, z], 28))
}
/** a small fork / spoon held in the fist, pointing down at the food (origin at the grip) */
function cutlery(color = '#C9D1DE') {
  const g = new THREE.Group()
  g.add(cyl(0.006, 0.006, 0.13, mat(color, { metalness: 0.5, roughness: 0.3 }), [0, -0.05, 0], 8))
  g.traverse((n) => ((n as THREE.Mesh).castShadow = false))
  return g
}

function setupT12Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#F6EFE6')
  setCam(camera, CAM12, AT12, FOV12)
  lights(scene, [0, 1.0, -0.6], 2.0, 5)
  room(scene, { wall: '#F6EBDD', floor: plankTex('#C9A57E', '#B48D64', [8, 6]), trim: '#8A6A4A', wallZ: R12.wall, glow: 0.35 })
  /* the pass: navy panels, white top; a shelf of pots behind the chef */
  const K = R12.counter
  scene.add(box(K.w, K.h - 0.05, K.d - 0.04, mat('#1F2E63', { roughness: 0.45 }), [K.x, (K.h - 0.05) / 2, K.z], 0.015))
  scene.add(box(K.w + 0.04, 0.05, K.d, mat('#FFFFFF', { roughness: 0.3 }), [K.x, K.h - 0.025, K.z], 0.012))
  scene.add(flat(box(1.15, 0.04, 0.24, mat('#C49A6C', { roughness: 0.5 }), [K.x, 1.7, R12.wall + 0.14], 0.01)))
  ;[['#9AA3B2', -0.42], ['#C4573A', -0.14], ['#9AA3B2', 0.14], ['#3E9B4F', 0.42]].forEach(([col, dx]) => scene.add(cyl(0.09, 0.09, 0.16, mat(col as string, { metalness: 0.3, roughness: 0.35 }), [K.x + (dx as number), 1.8, R12.wall + 0.14], 22)))
  /* the menu board: three regulars and an empty slot; the new dish's picture goes in the slot */
  const Bd = R12.board
  scene.add(flat(box(Bd.w + 0.08, Bd.h + 0.08, 0.04, mat('#8A6A4A', { roughness: 0.6 }), [Bd.x, Bd.y, R12.wall + 0.02], 0.01)))
  scene.add(flat(box(Bd.w, Bd.h, 0.02, mat('#24324F', { roughness: 0.8 }), [Bd.x, Bd.y, R12.wall + 0.045])))
  const SLOT = [[-0.21, 0.14], [0.21, 0.14], [-0.21, -0.14], [0.21, -0.14]]
  SLOT.slice(0, 3).forEach(([dx, dy], k) => scene.add(cardMesh(dishPic(k + 1), 0.3, 0.22).translateX(Bd.x + dx).translateY(Bd.y + dy).translateZ(R12.wall + 0.065)))
  const slotTex = canvasTex(80, 60, (g) => {
    g.strokeStyle = '#7FA4FF'
    g.lineWidth = 3
    g.setLineDash([7, 5])
    g.strokeRect(3, 3, 74, 54)
  })
  const slotAt = new THREE.Vector3(Bd.x + SLOT[3][0], Bd.y + SLOT[3][1], R12.wall + 0.065)
  scene.add(picture(slotTex, 0.3, 0.22, [slotAt.x, slotAt.y, slotAt.z - 0.005]))
  const glow = halo('rgba(255,184,77,0.9)', 0.7)
  glow.position.copy(slotAt).add(new THREE.Vector3(0, 0, 0.02))
  scene.add(glow)
  /* the two tall tables */
  tallTable(scene, R12.t1[0], R12.t1[1])
  tallTable(scene, R12.t2[0], R12.t2[1])
  const TOP = R12.tableH
  /* the new dish: two plates (on the pass, in the chef's hands, on table 1); table 2's soup bowls */
  const passAt = [new THREE.Vector3(K.x - 0.18, K.h, K.z + 0.05), new THREE.Vector3(K.x + 0.18, K.h, K.z + 0.05)]
  const t1At = [new THREE.Vector3(R12.t1[0] - 0.17, TOP, R12.t1[1] + 0.05), new THREE.Vector3(R12.t1[0] + 0.17, TOP, R12.t1[1] + 0.05)]
  const plates = [plate(true), plate(true)]
  plates.forEach((p) => scene.add(p))
  ;[-0.17, 0.17].forEach((dx) => scene.add(plate(false).translateX(R12.t2[0] + dx).translateY(TOP).translateZ(R12.t2[1] + 0.05)))
  /* the chef's walk: the pass -> round its left end -> behind table 1 -> the menu board -> back to the pass */
  const chefKeys: [number, number, number][] = [[0, R12.chef[0], R12.chef[1]], [0.75, R12.chef[0], R12.chef[1]], [1.1, 0.0, R12.chef[1]], [1.45, 0.0, -0.55], [2.0, R12.t1[0] - 0.08, R12.t1[1] - 0.68], [4.75, R12.t1[0] - 0.08, R12.t1[1] - 0.68], [5.45, Bd.x - 0.05, -1.38], [7.25, Bd.x - 0.05, -1.38], [7.65, 0.0, R12.chef[1]], [8.3, R12.chef[0], R12.chef[1]], [9, R12.chef[0], R12.chef[1]]]
  const chefAt = walkPath(chefKeys)
  const cb = body(who(CAST_PRESETS.arjun, { name: 'Chef', skinTone: 'medium', hair: { style: 'short', color: 'black' }, outfit: { top: 'shirt', topColor: '#F4F7FD', bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', watch: false, beard: 'short' } }), [R12.chef[0], 0, R12.chef[1]], 1.74)
  const cRoot = new THREE.Vector3()
  const plateNow = new THREE.Vector3()
  /** where plate j is at c: on the pass, carried at the chef's waist, on table 1 */
  const carryAt = (j: number, root: THREE.Vector3, out: THREE.Vector3) => out.set(root.x + (j === 0 ? -0.34 : 0.34), 1.02, root.z + 0.22)
  const plateAt = (j: number, c: number, out: THREE.Vector3) => {
    chefAt(c, cRoot)
    if (c < T12T.pick[0]) return out.copy(passAt[j])
    const carry = carryAt(j, cRoot, new THREE.Vector3())
    if (c < T12T.pick[1]) return out.lerpVectors(passAt[j], carry, seg(c, T12T.pick[0], T12T.pick[1]))
    if (c < T12T.place[0]) return out.copy(carry)
    if (c < T12T.place[1]) return out.lerpVectors(carry, t1At[j], seg(c, T12T.place[0], T12T.place[1]))
    return out.copy(t1At[j])
  }
  const holding = (c: number) => hold(c, T12T.pick[0] - 0.25, T12T.pick[0], T12T.place[1], T12T.place[1] + 0.25)
  /* the card: from his apron pocket (5.0) into his hand, up into the slot (5.6-6.4) */
  const cardHandAt = (root: THREE.Vector3, out: THREE.Vector3) => out.set(root.x + 0.2, 1.25, root.z + 0.2)
  const cardIn = (c: number) => hold(c, 4.95, 5.15, T12T.card[1], T12T.card[1] + 0.25)
  const cArms = (c: number): [Arm, Arm] => {
    chefAt(c, cRoot)
    const b2: Body = { ...cb, root: cRoot.clone() }
    const h = holding(c)
    let l: Arm = REST
    let r: Arm = REST
    if (h > 0) {
      const cc = Math.min(Math.max(c, T12T.pick[0]), T12T.place[1])
      plateAt(0, cc, plateNow)
      l = mixArm(l, armAt(b2, 'L', plateNow.clone().add(new THREE.Vector3(0, 0.03, 0)), camera, 'out'), h)
      plateAt(1, cc, plateNow)
      r = mixArm(r, armAt(b2, 'R', plateNow.clone().add(new THREE.Vector3(0, 0.03, 0)), camera, 'out'), h)
    }
    const ci = cardIn(c)
    if (ci > 0) {
      const up = seg(c, T12T.card[0], T12T.card[0] + 0.5)
      const at = cardHandAt(cRoot, new THREE.Vector3()).lerp(slotAt, up)
      r = mixArm(r, armAt(b2, 'R', at, camera, 'straight'), ci)
    }
    return [l, r]
  }
  const pos = new THREE.Vector3()
  const cPose = (p: Pose, c: number) => {
    const w = chefAt(c, pos)
    const [l, r] = cArms(c)
    setArms(p, l, r)
    walkLegs(p, c, w, c < 2.1 ? -1 : 1)
    grip(p, 'L', holding(c))
    grip(p, 'R', Math.max(holding(c), cardIn(c)))
    /* watching the tasting: head down to the table, then a proud nod */
    const watch = hold(c, 2.4, 2.6, 4.6, 4.8)
    to(p, 'headNod', 0.25, watch)
    to(p, 'lookY', 0.55, watch)
    const board = hold(c, 5.4, 5.6, 6.6, 6.9)
    to(p, 'headTurn', -0.25, board)
    to(p, 'lookY', -0.8, board)
    to(p, 'headNod', -0.2, board)
  }
  /* the four customers: table 1 tastes the new dish and likes it; table 2 eats soup, then looks at the board */
  const CU = [
    who(CAST_PRESETS.ananya, { name: 'Customer 1', gender: 'female', skinTone: 'dusky', hair: { style: 'long', color: 'black' }, outfit: { top: 'kurta', topColor: '#8B5CF6', bottom: 'salwar', bottomColor: '#F1E3C8', shoeColor: '#5A3A2A' }, accessories: { earrings: true, glasses: 'none', watch: true } }),
    who(CAST_PRESETS.dev, { name: 'Customer 2', skinTone: 'fair', hair: { style: 'sidePart', color: 'darkBrown' }, outfit: { top: 'shirt', topColor: '#95C2FB', bottom: 'trousers', bottomColor: '#1F2A4A', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', watch: true, beard: 'none' } }),
    who(CAST_PRESETS.rohan, { name: 'Customer 3', skinTone: 'deep', hair: { style: 'short', color: 'grey' }, outfit: { top: 'polo', topColor: '#D8352F', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#5A3A2A' }, accessories: { beard: 'short', watch: true, glasses: 'rect' } }),
    who(CAST_PRESETS.meera, { name: 'Customer 4', gender: 'female', skinTone: 'wheatish', hair: { style: 'wavy', color: 'brown' }, outfit: { top: 'blouse', topColor: '#14B8A6', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#2A2A30' }, accessories: { earrings: true, glasses: 'none', watch: false } }),
  ]
  const cus = CU.map((cfg, i) => body(cfg, [R12.cust[i][0], 0, R12.cust[i][1]], [1.6, 1.74, 1.72, 1.6][i]))
  /** the eating hand (the one nearer the table) and its food */
  const side = (i: number): 'L' | 'R' => (i % 2 === 0 ? 'R' : 'L')
  const foodAt = (i: number) => (i < 2 ? t1At[i].clone() : new THREE.Vector3(R12.t2[0] + (i === 2 ? -0.17 : 0.17), TOP, R12.t2[1] + 0.05)).add(new THREE.Vector3(0, 0.16, 0))
  const atFood = cus.map((b, i) => armAt(b, side(i), foodAt(i), camera, 'low'))
  const atMouth = cus.map((b, i) => ik(side(i), b.sh, { x: 200 + (side(i) === 'R' ? 14 : -14), y: 176 }))
  /** a bite cycle: 0 at the food .. 1 at the mouth */
  const bites = (i: number, c: number) => {
    if (i < 2) {
      if (c < T12T.taste[0] || c > T12T.taste[1]) return 0
      return 0.5 - 0.5 * Math.cos(((c - T12T.taste[0]) / (T12T.taste[1] - T12T.taste[0])) * TAU * 2)
    }
    return 0.5 - 0.5 * Math.cos((c / L12) * TAU * 3 + i)
  }
  const eating = (i: number, c: number) => (i < 2 ? hold(c, T12T.taste[0] - 0.3, T12T.taste[0], T12T.taste[1], T12T.taste[1] + 0.3) : 1 - hold(c, 6.3, 6.5, 7.5, 7.7))
  const likeArm: Arm = { s: 40, e: 124 }
  const cuPose = (i: number) => (p: Pose, c: number) => {
    const sd = side(i)
    const e = eating(i, c)
    const arm = mixArm(atFood[i], atMouth[i], bites(i, c))
    const like = i < 2 ? hold(c, T12T.like[0], T12T.like[0] + 0.25, T12T.like[1] - 0.2, T12T.like[1] + 0.1) : 0
    const other = sd === 'L' ? 'R' : 'L'
    const a = mixArm(REST, arm, e)
    const o = mixArm(REST, likeArm, like)
    if (sd === 'L') setArms(p, a, o)
    else setArms(p, o, a)
    grip(p, sd, e)
    thumbUp(p, other, like)
    /* heads: toward the table's middle; table 2 looks up at the board at 6.4 */
    to(p, 'headTurn', i % 2 === 0 ? 0.3 : -0.3, 1)
    to(p, 'lookX', i % 2 === 0 ? 0.6 : -0.6, 1)
    to(p, 'headNod', 0.15, e * (1 - bites(i, c)))
    to(p, 'lookY', 0.45, e * (1 - bites(i, c)))
    const look = i >= 2 ? hold(c, 6.4, 6.6, 7.5, 7.7) : 0
    to(p, 'headTurn', -0.55, look)
    to(p, 'lookX', -1, look)
    to(p, 'lookY', -0.6, look)
    to(p, 'headNod', -0.12, like)
  }
  const HB = devHold(HOLD12)
  const cFaces: [number, string][][] = [
    [[0, 'neutral'], [2.1, 'surprised'], [2.6, 'thinking'], [3.6, 'happy'], [T12T.like[0], 'excited'], [5.4, 'happy'], [8.4, 'neutral']],
    [[0, 'neutral'], [2.2, 'happy'], [2.7, 'thinking'], [3.8, 'happy'], [T12T.like[0], 'excited'], [5.4, 'happy'], [8.4, 'neutral']],
    [[0, 'happy'], [6.4, 'surprised'], [6.8, 'excited'], [7.7, 'happy']],
    [[0, 'neutral'], [6.45, 'surprised'], [6.85, 'happy'], [7.7, 'neutral']],
  ]
  const custs = cus.map((b, i) => {
    const sp = person({ config: b.cfg, seed: 2691 + i, faces: cFaces[i], pose: cuPose(i), loop: L12, height: b.h, frames: F12, redraw, holdT: HB })
    sp.object.position.copy(b.root)
    scene.add(sp.object)
    return sp
  })
  const cp = person({ config: cb.cfg, dress: cookDress, seed: 2695, faces: [[0, 'neutral'], [0.6, 'happy'], [2.6, 'thinking'], [T12T.like[0] + 0.1, 'excited'], [5.3, 'happy'], [T12T.card[1], 'proud'], [7.6, 'neutral']], pose: cPose, loop: L12, height: cb.h, frames: F12, redraw, holdT: HB })
  scene.add(cp.object)
  const people = [...custs, cp]
  const forks = cus.map(() => {
    const f = cutlery()
    scene.add(f)
    return f
  })
  const card = cardMesh(dishPic(0), 0.3, 0.22)
  flat(card)
  scene.add(card)
  const cFront = frontArms(scene, cp, cb, camera, 't12c', 0.24)
  const fronts = custs.map((sp, i) => frontArms(scene, sp, cus[i], camera, `t12u${i}`, 0.14))
  const clk = slideClock('S26T12', scene, HB, people)
  const hand = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L12)
    const cq = frameT(c, L12, F12)
    chefAt(c, cp.object.position)
    cb.root.copy(cp.object.position)
    people.forEach((s) => s.update(c, camera))
    const [la, ra] = cArms(cq)
    const h = holding(cq)
    cFront(h > 0.3 ? la : null, h > 0.3 || cardIn(cq) > 0.3 ? ra : null)
    /* the plates; at the loop's end they clear from table 1 and are back on the pass */
    const back = seg(c, T12T.reset[0], T12T.reset[0] + 0.3)
    const again = seg(c, T12T.reset[0] + 0.3, T12T.reset[1])
    plates.forEach((pl, j) => {
      if (c >= T12T.reset[0] + 0.3) {
        pl.position.copy(passAt[j])
        pl.scale.setScalar(Math.max(0.01, again))
      } else {
        plateAt(j, c, pl.position)
        pl.scale.setScalar(Math.max(0.01, 1 - back))
      }
    })
    /* the card: in his hand from the pocket, then in the slot; it clears at the end */
    const ci = cardIn(cq)
    const placed = c >= T12T.card[1]
    card.visible = (ci > 0.3 && c >= 5.05) || placed
    if (placed) {
      card.position.copy(slotAt).add(new THREE.Vector3(0, 0, 0.012))
      card.rotation.set(0, 0, 0)
      card.scale.setScalar(Math.max(0.01, 1 - seg(c, T12T.reset[0], T12T.reset[1])))
    } else if (card.visible) {
      handWorld('R', cb.sh, ra, cb.h, cb.root, camera, hand, 0.1)
      card.position.copy(hand).add(new THREE.Vector3(0, 0.08, 0))
      card.rotation.set(0, 0, 0)
      card.scale.setScalar(0.85)
    }
    setOp(glow, 0.7 * hold(c, T12T.card[1], T12T.card[1] + 0.3, 7.4, 8.0) * (0.75 + 0.25 * Math.sin(c * TAU)))
    glow.quaternion.copy(camera.quaternion)
    /* the forks in the eating hands, drawn in front with the hands */
    cus.forEach((b, i) => {
      const sd = side(i)
      const e = eating(i, cq)
      const arm = mixArm(REST, mixArm(atFood[i], atMouth[i], bites(i, cq)), e)
      forks[i].visible = e > 0.3
      if (forks[i].visible) {
        handWorld(sd, b.sh, arm, b.h, b.root, camera, hand, 0.16)
        forks[i].position.copy(hand)
        forks[i].rotation.set(0, 0, sd === 'R' ? 0.5 : -0.5)
      }
      const like = i < 2 ? hold(cq, T12T.like[0], T12T.like[0] + 0.25, T12T.like[1] - 0.2, T12T.like[1] + 0.1) : 0
      const o = mixArm(REST, likeArm, like)
      fronts[i](sd === 'L' ? (e > 0.3 ? arm : null) : like > 0.3 ? o : null, sd === 'R' ? (e > 0.3 ? arm : null) : like > 0.3 ? o : null)
    })
  }
}

/* ------------------------------------------------------------------ T12 concept: a small share of requests first */

function setupT12Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, [-0.1, 1.35, 6.0], [-0.1, 0.95, -0.6], FOV12)
  lights(scene, [0, 1.0, -0.6], 2.0, 5)
  room(scene, { wall: '#EEF2FA', floor: tileTex('#E3EAF8', '#C9D5EC', 2, [10, 8]), trim: '#1F2E63', wallZ: -1.6, glow: 0.45 })
  const oldR = rack(scene, 0.95, -1.05, { w: 0.5, h: 1.5, d: 0.46 })
  const newR = rack(scene, 1.65, -0.35, { w: 0.5, h: 1.5, d: 0.46 })
  /* the splitter: a small router on a stand, in the middle */
  const RT = new THREE.Vector3(-0.25, 0.95, -0.45)
  scene.add(box(0.06, RT.y - 0.06, 0.06, mat('#8E98AA', { metalness: 0.4 }), [RT.x, (RT.y - 0.06) / 2, RT.z]))
  scene.add(box(0.36, 0.12, 0.26, mat('#1F2E63', { roughness: 0.35, metalness: 0.2 }), [RT.x, RT.y, RT.z], 0.02))
  const rLeds = [0, 1, 2, 3].map((k) => {
    const m = glowM(C.green, '#3A4458')
    scene.add(flat(sphere(0.012, m, [RT.x - 0.1 + k * 0.065, RT.y, RT.z + 0.135])))
    return m
  })
  /* the new server's health screen: a pulse line, and a tick when it is healthy */
  const HS = new THREE.Vector3(1.65, 1.95, -0.35)
  scene.add(box(0.5, 0.32, 0.03, mat('#1F2E63', { roughness: 0.4 }), [HS.x, HS.y, HS.z], 0.015))
  scene.add(box(0.03, HS.y - 1.5, 0.03, mat('#8E98AA'), [HS.x, (HS.y + 1.5) / 2 - 0.16, HS.z - 0.02]))
  const pulse = liveTex(120, 70, (g, s) => {
    rr(g, 0, 0, 120, 70, 4, '#0E1A3F')
    g.strokeStyle = '#5EDB8E'
    g.lineWidth = 3
    g.beginPath()
    for (let x = 0; x <= 120; x += 3) {
      const u = (x / 120 + s / 24) % 1
      const y = 35 - (Math.abs(u - 0.5) < 0.04 ? 22 * Math.cos((u - 0.5) * 40) : 0)
      if (x === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.stroke()
  })
  scene.add(picture(pulse.tex, 0.45, 0.27, [HS.x, HS.y, HS.z + 0.017], { transparent: false }))
  const tick = badge(tickTex(), 0.2)
  tick.position.set(HS.x + 0.27, HS.y + 0.15, HS.z + 0.05)
  scene.add(tick)
  /* the user */
  const db = body(who(CAST_PRESETS.kabir, { name: 'User', skinTone: 'medium', hair: { style: 'curly', color: 'black' }, outfit: { top: 'hoodie', topColor: '#3B6FF0', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#F2F2F5' }, accessories: { glasses: 'none', watch: false } }), [-1.95, 0, 0.3], 1.62)
  const ty = typistDesk(scene, db, camera, { top: '#FFFFFF', leg: '#8E98AA', screen: laptopScreenTex(), key: 't12c', deskW: 0.5 })
  const HB = devHold(HOLD12)
  const dp = person({ config: db.cfg, seed: 2697, faces: [[0, 'neutral'], [2.0, 'happy'], [5.2, 'excited'], [6.2, 'happy']], pose: (p, c) => ty.pose(p, c, 1), loop: L12, height: db.h, frames: F12, redraw, holdT: HB })
  dp.object.position.copy(db.root)
  scene.add(dp.object)
  const front = ty.front(dp)
  const from = ty.center.clone()
  const paths = [polyPath([from, RT.clone().add(new THREE.Vector3(-0.18, 0.04, 0)), RT.clone().add(new THREE.Vector3(0.18, 0.04, 0)), oldR.front(1.0)]), polyPath([from, RT.clone().add(new THREE.Vector3(-0.18, 0.04, 0)), RT.clone().add(new THREE.Vector3(0.18, 0.04, 0)), newR.front(1.0)])]
  const dots = stream(scene, 12, 2.25, '#2D63FB', 0.036)
  /** how many of every six requests go to the new server, at a dot's launch time */
  const share = (c: number) => (c < 2.4 ? 1 : c < 4.8 ? 3 : c < 8.4 ? 6 : 1)
  const clk = slideClock('S26T12', scene, HB, [dp])
  return (t: number) => {
    const c = mod(clk.time(t), L12)
    const cq = frameT(c, L12, F12)
    dp.update(c, camera)
    const [al, ar] = ty.arms(cq, 1)
    front(al, ar, TWIST)
    const all = hold(c, 5.0, 5.6, 8.4, 8.9)
    oldR.set(0, 1 - 0.75 * all, c)
    newR.set(1, 1, c)
    rLeds.forEach((m, k) => (m.emissiveIntensity = 1.2 * (0.55 + 0.45 * Math.sin(c * 9 + k))))
    pulse.paint(Math.floor(mod(c, 1.5) * 16))
    showBadge(tick, Math.max(hold(c, 1.9, 2.1, 2.9, 3.1), hold(c, 4.4, 4.6, 5.4, 5.6)) * (1 + 0.1 * Math.sin(c * TAU * 2)), camera)
    dots(c, paths, (i, launch) => ((i % 6) < share(mod(launch, L12)) ? 1 : 0), 1.3)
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
  H_T02Everyday: card('S26T02', setupT02Everyday, devHold(HOLD02)),
  H_T02Concept: card('S26T02', setupT02Concept, devHold(HOLD02)),
  H_T03Everyday: card('S26T03', setupT03Everyday, devHold(HOLD03E)),
  H_T03Concept: card('S26T03', setupT03Concept, devHold(HOLD03)),
  H_T07Everyday: card('S26T07', setupT07Everyday, devHold(HOLD07)),
  H_T07Concept: card('S26T07', setupT07Concept, devHold(HOLD07)),
  H_T12Everyday: card('S26T12', setupT12Everyday, devHold(HOLD12)),
  H_T12Concept: card('S26T12', setupT12Concept, devHold(HOLD12)),
}
export const css = ''
