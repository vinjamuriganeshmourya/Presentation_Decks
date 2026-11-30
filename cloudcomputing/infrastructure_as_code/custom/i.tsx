import { useEffect, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { castSprite, ThreeStage, mat, mesh, CAST_IDLE, CAST_PRESETS, castClip, type CharacterConfig, type Pose, type StageKit, type Timeline, type Update } from '@/engine/three-stage'
import { buildSkin } from '@/decks/figures/cast/skins/config'
import type { Skin } from '@/decks/figures/cast/skins/types'
import { useHeld } from '@/engine/figkit'

/**
 * BUILDER I · SESSION 24 (Infrastructure as Code) ANALOGIES, real-time 3D on the engine's `@/engine/three-stage`, built
 * the way Session 22's h.tsx / i.tsx are (their helpers are copied below): a perspective camera on a real place; people
 * are Character Lab characters from the engine's `castSprite` (role clothing by `dress`, `adaptive` frames, no idle
 * breathing), expressions keyed to the action; NO TEXT on either card; ONE wall-clock loop per slide shared by both
 * cards beat for beat (the clock below: the cards fade in once every person has a first frame; never paused); each loop
 * ends in the state it starts in; held frames (`?still`, thumbnails) draw the telling moment. A hand on a register, a
 * form or a receipt is drawn IN FRONT of it (standing correction 18: `frontArms`, Session 22 h.tsx).
 *
 * SLIDE 46 · T18-AN (TR 18): "A librarian's register links each borrower to the exact book ID they took, so the
 * librarian knows what is out without searching every shelf: just as Terraform's state links each resource block to
 * the real resource ID, so it knows what it manages without searching the whole cloud account."
 *
 *   place              everyday: a library issue desk                   concept: the state ledger in a cloud room
 *   back wall          tall shelves of books                            a row of server racks
 *   desk, left         the librarian, the open register                 the ledger on its stand, its rows
 *   desk, right        the borrower, his book                           a resource card on its pad
 *
 *   0.0 - 1.1          the borrower walks in with a book                the resource card slides in
 *   1.1 - 1.7          he sets it on the desk                           it settles on the pad
 *   2.0 - 3.8          she writes a line: borrower -> this book         the ledger writes a row: card -> this ID
 *   3.8 - 4.9          (he waits)                                       a line draws from the row to its rack, it powers on
 *   4.2 - 6.0          he takes the book and leaves                     the card slides back out
 *   5.6 - 7.6          she runs her finger down the register, nods      the rows light in turn, each rack answers
 *   8.4 - 9.0          the new line is cleared for the next loop        the new row, line and rack clear
 *
 * SLIDE 51 · T20-AN (TR 20) and SLIDE 54 · T21-AN (TR 21): see their sections below.
 */

const W = 470
const H = 390
/* dev only: `?it=<seconds>` (with `?still`) holds a chosen loop time, to check every phase from a screenshot */
const devHold = (d: number) => {
  if (typeof window === 'undefined') return d
  const v = Number(new URLSearchParams(window.location.search).get('it'))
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
  white: '#FFFFFF',
  teal: '#14B8A6',
  violet: '#8B5CF6',
  gold: '#F2B33D',
  pink: '#E4578F',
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
const lin = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))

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
/** a texture redrawn on demand: `paint(state)` repaints only when the (integer) state changes */
function liveTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, s: number) => void, ss = TEX_SS) {
  const c = document.createElement('canvas')
  c.width = w * ss
  c.height = h * ss
  const g = c.getContext('2d')!
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  let last = -1
  const paint = (s: number) => {
    if (s === last) return
    last = s
    g.setTransform(ss, 0, 0, ss, 0, 0)
    g.clearRect(0, 0, w, h)
    draw(g, s)
    t.needsUpdate = true
  }
  paint(0)
  return { tex: t, paint }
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
const haloTex = (color: string) =>
  canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, color)
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
  })
/** a deterministic random (props scattered the same way every build) */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}
/** a small person glyph (head and shoulders) in a colour: who a register line is for, drawn, never written */
function personGlyph(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  g.arc(cx, cy - r * 0.38, r * 0.42, 0, TAU)
  g.fill()
  g.beginPath()
  g.ellipse(cx, cy + r * 0.62, r * 0.78, r * 0.5, 0, Math.PI, 0)
  g.fill()
}
/** an ID drawn as a barcode in a coloured tag (a book's or a resource's own id, never letters) */
function idTag(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, seed: number, upTo = 1) {
  rr(g, x, y, w, h, h * 0.22, color)
  const r = rng(seed)
  g.fillStyle = 'rgba(255,255,255,0.95)'
  let bx = x + h * 0.3
  const end = x + w - h * 0.3
  while (bx < end) {
    const bw = 0.8 + r() * 1.8
    if ((bx - x) / w <= upTo) g.fillRect(bx, y + h * 0.22, bw, h * 0.56)
    bx += bw + 0.9 + r() * 1.4
  }
}

/* ------------------------------------------------------------------ modelling helpers */

const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], pos: V3, r = 0) => {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d)
  const o = new THREE.Mesh(g, m)
  o.position.set(...pos)
  o.castShadow = true
  o.receiveShadow = true
  return o
}
const cyl = (rt: number, rb: number, h: number, m: THREE.Material, pos: V3, segs = 28) => mesh(new THREE.CylinderGeometry(rt, rb, h, segs), m, pos)
const sphere = (r: number, m: THREE.Material, pos: V3) => mesh(new THREE.SphereGeometry(r, 24, 16), m, pos)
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
const setOp = (m: THREE.Mesh, o: number) => ((m.material as THREE.MeshBasicMaterial).opacity = o)
function floorPlane(w: number, d: number, m: THREE.Material, pos: V3) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m)
  f.rotation.x = -Math.PI / 2
  f.position.set(...pos)
  f.receiveShadow = true
  return f
}
const glowM = (color: string, base = '#FFFFFF', o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color: base, emissive: new THREE.Color(color), emissiveIntensity: 0, roughness: 0.45, ...o })
function halo(color: string, size: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: haloTex(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }))
  m.renderOrder = 4
  return m
}

function lights(scene: THREE.Scene, target: V3, key = 2.4, span = 5) {
  scene.add(new THREE.HemisphereLight(0xeaf1ff, 0xd9cbb5, 1.3))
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

/** an orthogonal path through `pts` with soft rounded corners (radius r), as a tube that draws itself along its length */
function lightPath(pts: THREE.Vector3[], r: number, radius: number, material: THREE.Material) {
  const path = new THREE.CurvePath<THREE.Vector3>()
  let from = pts[0].clone()
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i]
    if (i < pts.length - 1) {
      const a = p.clone().sub(from).normalize()
      const b = pts[i + 1].clone().sub(p).normalize()
      const k1 = p.clone().addScaledVector(a, -r)
      const k2 = p.clone().addScaledVector(b, r)
      path.add(new THREE.LineCurve3(from, k1))
      path.add(new THREE.QuadraticBezierCurve3(k1, p.clone(), k2))
      from = k2
    } else path.add(new THREE.LineCurve3(from, p.clone()))
  }
  const SEGS = 120
  const RAD = 8
  const geo = new THREE.TubeGeometry(path, SEGS, radius, RAD, false)
  const m = new THREE.Mesh(geo, material)
  const total = geo.index ? geo.index.count : 0
  /** draw the first k (0..1) of the line */
  const draw = (k: number) => {
    const n = Math.round(clamp01(k) * SEGS) * RAD * 6
    geo.setDrawRange(0, Math.min(total, n))
    m.visible = n > 0
  }
  return { mesh: m, path, draw }
}

/* ------------------------------------------------------------------ the slide clock (one per slide, both cards) */

/*
 * Session 21/22's clock.tsx without the tap-to-pause (Session 24 brief: loops are never paused): the two cards of a
 * slide fade in together once every person on both has a first frame (never later than READY_CAP), and both read ONE
 * wall clock so they stay beat for beat. Held frames get their own holdT straight through.
 */
type Clock = { users: number; scenes: number; pending: number; ready: boolean; start: number }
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
const frameNow = () => {
  const t = typeof document !== 'undefined' ? document.timeline?.currentTime : null
  return typeof t === 'number' ? t : performance.now()
}
function slideClock(key: string, scene: THREE.Scene, holdT: number, people: { ready: Promise<void> }[]) {
  let k = clocks.get(key)
  if (!k) {
    clocks.set(key, (k = { users: 0, scenes: 0, pending: 0, ready: false, start: frameNow() }))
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
    c.start = frameNow()
    setShown(key, true)
  }
  if (!people.length && ck.scenes >= CARDS && ck.pending <= 0) go(ck)
  for (const p of people) {
    p.ready.then(() => {
      ck.pending--
      if (ck.scenes >= CARDS && ck.pending <= 0) go(ck)
    })
  }
  const anchor = new THREE.Object3D()
  anchor.userData.dispose = () => {
    ck.users--
    if (ck.users <= 0) {
      clocks.delete(key)
      setShown(key, false)
    }
  }
  scene.add(anchor)
  return {
    time(t: number): number {
      if (t === holdT) return holdT
      if (!ck.ready) return 0
      return (frameNow() - ck.start) / 1000
    },
  }
}
function ClockCard({ id, children }: { id: string; children: ReactNode }) {
  const held = useHeld()
  const [seen, setSeen] = useState(() => shownOf(id).on)
  useEffect(() => {
    const v = shownOf(id)
    v.fns.add(setSeen)
    setSeen(v.on)
    return () => void v.fns.delete(setSeen)
  }, [id])
  return (
    <div style={{ position: 'relative', width: W, height: H, display: 'grid', placeItems: 'center' }}>
      <div style={{ display: 'grid', placeItems: 'center', opacity: held || seen ? 1 : 0, transition: held ? 'none' : 'opacity 320ms cubic-bezier(0.22,1,0.36,1)' }}>{children}</div>
    </div>
  )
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
/* every person: frames built at the size they are drawn on this screen (`adaptive`), no idle breathing */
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
    adaptive: true,
    shadow: 0.2,
    onReady: o.redraw,
    timeline: (c) => ({ seed: o.seed, idle: { ...CAST_IDLE, saccades: false, sway: false, breath: false, blink: !quiet(c) }, life: 0, ...faceAt(c, o.faces, o.loop) }),
    pose: o.pose,
  })
}

/* role clothing, rig body frame 400 x 600 */
/** a long open cardigan over the top (the librarian) */
const CARDIGAN = (fill: string, edge: string) => (
  <g data-part="cardigan">
    <path d="M 150 214 C 162 208 176 206 186 208 L 192 300 L 186 432 L 150 432 C 146 360 146 280 150 214 Z" fill={fill} stroke={edge} strokeWidth={2.5} strokeLinejoin="round" />
    <path d="M 250 214 C 238 208 224 206 214 208 L 208 300 L 214 432 L 250 432 C 254 360 254 280 250 214 Z" fill={fill} stroke={edge} strokeWidth={2.5} strokeLinejoin="round" />
    {[300, 340, 380].map((y) => (
      <circle key={y} cx={188} cy={y} r={3.6} fill={edge} />
    ))}
    <rect x={156} y={360} width={24} height={20} rx={4} fill="none" stroke={edge} strokeWidth={2} />
  </g>
)
/** a shoulder bag on a strap (a visitor) */
const BAG = (strap: string, bag: string) => (
  <g data-part="bag">
    <path d="M 168 212 L 236 352" stroke={strap} strokeWidth={6} strokeLinecap="round" fill="none" />
    <rect x={222} y={344} width={40} height={32} rx={7} fill={bag} stroke={strap} strokeWidth={2.5} />
    <rect x={222} y={344} width={40} height={11} rx={5} fill={strap} opacity={0.6} />
  </g>
)
/** a shop apron with a chest pocket (the cashier) */
const APRON = (fill: string, edge: string) => (
  <g data-part="apron">
    <path d="M 168 232 H 232 V 268 C 248 274 252 300 250 330 L 248 430 H 152 L 150 330 C 148 300 152 274 168 268 Z" fill={fill} stroke={edge} strokeWidth={3} />
    <path d="M 168 232 C 166 218 158 210 150 206 M 232 232 C 234 218 242 210 250 206" stroke={edge} strokeWidth={4} fill="none" />
    <rect x={176} y={322} width={48} height={34} rx={7} fill={fill} stroke={edge} strokeWidth={2.5} />
  </g>
)
const withTop = (part: ReactNode) => (k: Skin): Skin => ({ ...k, top: <>{k.top}{part}</> })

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
function elbowPt(side: 'L' | 'R', sh: number, a: Arm): Pt {
  const sg = side === 'L' ? -1 : 1
  return { x: 200 + sg * (sh - 6) + sg * Math.sin(a.s * DEG) * UA, y: 205 + Math.cos(a.s * DEG) * UA }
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
const bob = (w: number, c: number) => w * Math.abs(Math.sin(c * Math.PI * 4.4)) * 0.03
/** a place on a path of [t0, t1, xTo] keys (eased between keys); x and how much the person is walking */
function along(c: number, keys: [number, number, number][]): { x: number; walking: number; dir: number } {
  let x = keys[0][2]
  for (const [a, b, xt] of keys) {
    if (c < a) break
    if (b > a && c <= b) {
      const k = seg(c, a, b)
      const walking = hold(c, a, a + 0.1, b - 0.1, b)
      return { x: lerp(x, xt, k), walking, dir: Math.sign(xt - x) }
    }
    x = xt
  }
  return { x, walking: 0, dir: 0 }
}
const setArms = (p: Pose, l: Arm, r: Arm) => {
  p.shoulderL = l.s
  p.elbowL = l.e
  p.shoulderR = r.s
  p.elbowR = r.e
}
const lookAt = (p: Pose, x: number, w: number, y = 0) => {
  to(p, 'headTurn', 0.42 * x, w)
  to(p, 'lookX', 0.85 * x, w)
  if (y) {
    to(p, 'headNod', 0.3 * y, w)
    to(p, 'lookY', 0.8 * y, w)
  }
}
/** a hand closed round something held */
function grip(p: Pose, side: 'L' | 'R', w: number) {
  for (const k of [1, 2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 0.82, w)
  to(p, `t${side}` as keyof Pose, 0.65, w)
  to(p, `spread${side}` as keyof Pose, 0.1, w)
  to(p, `palm${side}` as keyof Pose, 0.15, w)
}
/** a hand pinching a slip of paper: thumb over index, the other fingers curled under */
function pinch(p: Pose, side: 'L' | 'R', w: number) {
  to(p, `f${side}1` as keyof Pose, 0.62, w)
  to(p, `f${side}2` as keyof Pose, 0.76, w)
  to(p, `f${side}3` as keyof Pose, 0.9, w)
  to(p, `f${side}4` as keyof Pose, 0.95, w)
  to(p, `t${side}` as keyof Pose, 0.7, w)
  to(p, `spread${side}` as keyof Pose, 0.05, w)
  to(p, `palm${side}` as keyof Pose, 0.1, w)
}
/** a hand holding a pen to the page: index and thumb pinched, the rest curled */
function penHand(p: Pose, side: 'L' | 'R', w: number) {
  to(p, `f${side}1` as keyof Pose, 0.45, w)
  to(p, `f${side}2` as keyof Pose, 0.7, w)
  to(p, `f${side}3` as keyof Pose, 0.85, w)
  to(p, `f${side}4` as keyof Pose, 0.9, w)
  to(p, `t${side}` as keyof Pose, 0.55, w)
  to(p, `spread${side}` as keyof Pose, 0.05, w)
  to(p, `palm${side}` as keyof Pose, 0.1, w)
}
const pointHand = (p: Pose, w: number, side: 'L' | 'R') => {
  to(p, `f${side}1` as keyof Pose, 0, w)
  for (const k of [2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 1, w)
  to(p, `t${side}` as keyof Pose, 0.6, w)
  to(p, `spread${side}` as keyof Pose, 0, w)
  to(p, `palm${side}` as keyof Pose, 0.2, w)
}
/** a hand laid flat on a page */
const flatHand = (p: Pose, w: number, side: 'L' | 'R') => {
  for (const k of [1, 2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 0.12, w)
  to(p, `t${side}` as keyof Pose, 0.3, w)
  to(p, `spread${side}` as keyof Pose, 0.25, w)
  to(p, `palm${side}` as keyof Pose, 0.05, w)
}
type Body = { cfg: CharacterConfig; root: THREE.Vector3; h: number; sh: number }
const body = (cfg: CharacterConfig, root: V3, h: number): Body => ({ cfg, root: v3(root), h, sh: buildSkin(cfg).shoulderHalf })
type ArmMode = 'low' | 'out' | 'straight'
/** the arm that puts this hand on world point k: 'low' the lower elbow, 'out' the elbow out at the side, 'straight' the least bend */
function armAt(b: Body, side: 'L' | 'R', k: THREE.Vector3, camera: THREE.Camera, mode: ArmMode = 'low'): Arm {
  const p = worldToRig(k, b.root, b.h, camera)
  const a = ik2(side, b.sh, p, false)
  const d = ik2(side, b.sh, p, true)
  if (mode === 'low') return Math.cos(a.s * DEG) >= Math.cos(d.s * DEG) ? a : d
  if (mode === 'out') return Math.sin(a.s * DEG) >= Math.sin(d.s * DEG) ? a : d
  return Math.abs(a.e) <= Math.abs(d.e) ? a : d
}
const REST: Arm = { s: 5, e: 8 }

/**
 * The forearms and hands of `sp` drawn again `d` metres nearer the camera (in front of a prop: a register, a form, a
 * receipt). Session 22 h.tsx `frontArms`: the same frame on a copy of the sprite plane scaled about the camera (the
 * same pixels, only nearer), keeping only an elbow-to-hand capsule and the skin round each hand. Call the returned
 * function every frame with the arms of the frame the sprite is showing; `null` hides that arm's copy.
 */
function frontArms(scene: THREE.Scene, sp: Sprite, b: Body, camera: THREE.Camera, key: string, d: number, handR = 34) {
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
  frontM.customProgramCacheKey = () => 's24i-front-' + key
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
    const e = elbowPt(side, b.sh, a)
    const h = handPt(side, b.sh, a)
    e.x += twist
    h.x += twist
    fore.value[i].set(e.x, e.y, h.x, h.y)
    hands.value[i].set(h.x, h.y, handR)
  }
  return (armL: Arm | null, armR: Arm | null, root?: THREE.Vector3, twist = 0) => {
    if (frontM.map !== planeM.map) frontM.map = planeM.map
    set(0, 'L', armL, twist)
    set(1, 'R', armR, twist)
    plane.updateWorldMatrix(true, false)
    camera.getWorldPosition(camW)
    const r = (root ?? b.root).clone().setY(b.h * 0.55)
    const k = 1 - d / camW.distanceTo(r)
    scaleAbout.makeTranslation(camW.x, camW.y, camW.z).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-camW.x, -camW.y, -camW.z))
    front.matrix.copy(scaleAbout).multiply(plane.matrixWorld)
    front.matrixWorldNeedsUpdate = true
    front.visible = plane.visible
  }
}

/* ================================================================== T18 · the librarian's register / Terraform state */

const L18 = 9
const F18 = 108
/* the line just written: the borrower and his book both still at the desk, her pen at the line's end */
const HOLD18 = 3.45
/* the concept's telling moment: the new row written, its line drawn to its rack, the rack powered on */
const HOLD18C = 4.6
const CAM18: V3 = [-0.06, 2.2, 4.05]
const AT18: V3 = [-0.06, 1.02, -0.4]
const FOV18 = 31
const DESK = { x0: -1.08, x1: 0.48, zf: 0.2, zb: -0.3, h: 0.9 }
/* she stands on the step behind the desk (hidden by its solid front): her hanging elbow sits above the desk top, so her
   forearms rest on the register instead of flaring out at shoulder height */
const LIB = { x: -0.42, z: -0.5, h: 1.6, y: 0.15 }
const BOR = { x: 0.94, z: -0.08, h: 1.72, from: 2.25 }
/* the register: open, lying on the desk, turned to the librarian (she writes in it) */
const REG = { x: -0.4, z: -0.1, w: 0.6, d: 0.4 }
/* the book's place on the desk */
const BOOK_AT: V3 = [0.36, DESK.h, -0.02]
const BOOK = { w: 0.17, h: 0.24, t: 0.045 }
const T18 = {
  walkIn: [0.0, 1.05] as const,
  set: [1.05, 1.35, 1.6, 1.85] as const, // his hand: book to the desk
  write: [2.0, 3.4] as const, // the row
  pen: [1.65, 1.95, 3.55, 3.85] as const, // her pen hand on the page
  take: [4.5, 4.8, 5.0, 5.3] as const, // he picks it up
  walkOut: [5.25, 6.4] as const,
  check: [5.9, 6.2, 7.7, 8.0] as const, // her finger on the rows
  nod: [7.25, 7.7] as const,
  clear: [8.4, 8.95] as const,
}
/* the rows already in the register (who, book) and the new one */
const ROWS18: { who: string; book: string; id: number }[] = [
  { who: C.violet, book: C.gold, id: 11 },
  { who: C.gold, book: C.teal, id: 23 },
  { who: C.pink, book: C.violet, id: 37 },
]
const NEW18 = { who: C.teal, book: C.brand, id: 52 }
/** the finger's row while she checks: 0..3, walking down the rows to the new one */
const checkRow = (c: number) => Math.min(3, Math.floor(lin(c, T18.check[1], T18.check[2] - 0.35) * 4))

const borX = (c: number) =>
  along(c, [
    [0, 0, BOR.from],
    [T18.walkIn[0], T18.walkIn[1], BOR.x],
    [T18.walkOut[0], T18.walkOut[1], BOR.from],
  ])

/** the register's page (one texture over both pages, 300 x 200; drawn from the librarian's side, the camera sees it turned) */
const RW = 300
const RH = 200
function drawRegister(g: CanvasRenderingContext2D, s: number, concept: boolean) {
  /* s = write progress 0..24 | lit row (0 none, 1..4) * 25 | fade 0..8 * 125 */
  const wp = (s % 25) / 24
  const lit = Math.floor(s / 25) % 5
  const fade = 1 - Math.floor(s / 125) / 8
  if (concept) {
    rr(g, 0, 0, RW, RH, 14, '#FFFFFF')
    rr(g, 0, 0, RW, 30, 14, '#1F2E63')
    g.fillStyle = '#1F2E63'
    g.fillRect(0, 16, RW, 14)
    /* a state mark in the header: a small stack of discs */
    for (let k = 0; k < 3; k++) rr(g, 14, 8 + k * 5, 22, 4, 2, k === 1 ? '#7FA4FF' : '#C9D6F2')
    rr(g, RW - 70, 11, 56, 8, 4, '#3E56A6')
  } else {
    /* two cream pages, a gutter shadow, ruled lines, a red-free margin rule in blue */
    rr(g, 0, 0, RW, RH, 6, '#FBF6E9')
    const gr = g.createLinearGradient(RW / 2 - 18, 0, RW / 2 + 18, 0)
    gr.addColorStop(0, 'rgba(120,96,60,0)')
    gr.addColorStop(0.5, 'rgba(120,96,60,0.28)')
    gr.addColorStop(1, 'rgba(120,96,60,0)')
    g.fillStyle = gr
    g.fillRect(RW / 2 - 18, 0, 36, RH)
    g.strokeStyle = '#D9CDB3'
    g.lineWidth = 1
    for (let y = 34; y < RH - 6; y += 34) {
      g.beginPath()
      g.moveTo(8, y + 14)
      g.lineTo(RW / 2 - 10, y + 14)
      g.moveTo(RW / 2 + 10, y + 14)
      g.lineTo(RW - 8, y + 14)
      g.stroke()
    }
    /* the left page: older entries, faint ink */
    for (let i = 0; i < 5; i++) {
      const y = 22 + i * 34
      personGlyph(g, 22, y, 9, 'rgba(60,72,110,0.35)')
      rr(g, 38, y - 1, 34, 3, 1.5, 'rgba(60,72,110,0.3)')
      idTag(g, 80, y - 7, 54, 14, 'rgba(60,72,110,0.3)', 100 + i)
    }
  }
  /* the right page (concept: the whole width): the rows */
  const x0 = concept ? 14 : RW / 2 + 12
  const rowW = concept ? RW - 28 : RW / 2 - 24
  const top = concept ? 40 : 6
  const step = concept ? 39 : 34
  const all = [...ROWS18, NEW18]
  all.forEach((r, i) => {
    const y = top + i * step + 16
    const isNew = i === all.length - 1
    const k = isNew ? wp * fade : 1
    if (k <= 0) return
    if (lit === i + 1) {
      rr(g, x0 - 6, y - 15, rowW + 12, 30, 8, concept ? 'rgba(45,99,251,0.16)' : 'rgba(45,99,251,0.14)')
    }
    g.globalAlpha = isNew ? clamp01(fade * 1.2) : 1
    const chipW = concept ? 40 : 18
    /* who (or which resource block) */
    if (k > 0.02) {
      if (concept) {
        rr(g, x0, y - 11, chipW, 22, 5, '#FFFFFF')
        g.strokeStyle = r.who
        g.lineWidth = 2
        g.beginPath()
        g.roundRect(x0 + 1, y - 10, chipW - 2, 20, 5)
        g.stroke()
        rr(g, x0 + 1, y - 10, 7, 20, 3, r.who)
        rr(g, x0 + 12, y - 5, 22 * Math.min(1, k * 4), 3, 1.5, '#9FB2D8')
        rr(g, x0 + 12, y + 1, 16 * Math.min(1, k * 4), 3, 1.5, '#C3CFE6')
      } else personGlyph(g, x0 + 9, y, 11 * Math.min(1, 0.3 + k * 3), r.who)
    }
    /* the link */
    const lx0 = x0 + chipW + 6
    const lw = rowW * 0.34
    const lk = clamp01((k - 0.25) / 0.25)
    if (lk > 0) {
      g.strokeStyle = concept ? '#2D63FB' : '#3B4A7A'
      g.lineWidth = concept ? 3 : 2.2
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(lx0, y)
      g.lineTo(lx0 + lw * lk, y)
      g.stroke()
      if (lk >= 1) {
        g.fillStyle = g.strokeStyle
        g.beginPath()
        g.moveTo(lx0 + lw + 6, y)
        g.lineTo(lx0 + lw - 2, y - 5)
        g.lineTo(lx0 + lw - 2, y + 5)
        g.fill()
      }
    }
    /* the exact book (its cover colour and its id), or the real resource's id */
    const tk = clamp01((k - 0.5) / 0.5)
    if (tk > 0) idTag(g, lx0 + lw + 12, y - 9, rowW - (lx0 + lw + 12 - x0), 18, r.book, r.id, tk)
    g.globalAlpha = 1
  })
}
function registerState(c: number) {
  const wp = Math.round(lin(c, T18.write[0], T18.write[1]) * 24)
  const ck = hold(c, T18.check[0], T18.check[1], T18.check[2], T18.check[3]) > 0.5
  const lit = ck ? checkRow(c) + 1 : 0
  const fade = Math.round(lin(c, T18.clear[0], T18.clear[1]) * 8)
  return wp + 25 * lit + 125 * fade
}

function library(scene: THREE.Scene) {
  scene.background = new THREE.Color('#F3ECE0')
  scene.add(floorPlane(12, 8, mat('#ffffff', { map: plankTex('#D8B98E', '#C4A274', [8, 6]), roughness: 0.8 }), [0, 0, 1]))
  const BACK = -1.75
  scene.add(flat(box(12, 4.4, 0.05, mat('#F1E4CC', { roughness: 0.95, emissive: new THREE.Color('#F1E4CC'), emissiveIntensity: 0.4 }), [0, 2.2, BACK])))
  scene.add(flat(box(12, 0.1, 0.03, mat('#B08A5A', { roughness: 0.6 }), [0, 0.05, BACK + 0.04])))
  /* the tall shelves: three bays of wood, full of books (instanced) */
  const wood = mat('#A8743F', { roughness: 0.55 })
  const woodD = mat('#8C5E31', { roughness: 0.6 })
  const SZ = -1.52
  const SH = 2.3
  const bays = [-1.35, -0.45, 0.45, 1.35]
  for (const bx of bays) {
    scene.add(box(0.86, SH, 0.04, woodD, [bx, SH / 2, SZ - 0.15]))
    for (const sx of [-0.43, 0.43]) scene.add(box(0.04, SH, 0.34, wood, [bx + sx, SH / 2, SZ], 0.008))
    for (let k = 0; k < 6; k++) scene.add(flat(box(0.84, 0.03, 0.32, wood, [bx, 0.08 + k * 0.42, SZ])))
    scene.add(box(0.9, 0.06, 0.36, wood, [bx, SH, SZ], 0.01))
  }
  const COLS = ['#2D63FB', '#14B8A6', '#8B5CF6', '#F2B33D', '#E4578F', '#1F2E63', '#5B88FF', '#3E9B4B', '#C9A273', '#7A3B22']
  const r = rng(18)
  const bookGeo = new THREE.BoxGeometry(1, 1, 1)
  const items: { x: number; y: number; w: number; h: number; c: string }[] = []
  for (const bx of bays)
    for (let k = 0; k < 5; k++) {
      let x = bx - 0.4
      const y0 = 0.095 + k * 0.42
      while (x < bx + 0.38) {
        const w = 0.028 + r() * 0.03
        const h = 0.24 + r() * 0.1
        if (x + w > bx + 0.4) break
        items.push({ x: x + w / 2, y: y0 + h / 2, w, h, c: COLS[Math.floor(r() * COLS.length)] })
        x += w + 0.002
      }
    }
  const inst = new THREE.InstancedMesh(bookGeo, mat('#ffffff', { roughness: 0.6 }), items.length)
  const m4 = new THREE.Matrix4()
  items.forEach((b, i) => {
    m4.compose(new THREE.Vector3(b.x, b.y, SZ + 0.02), new THREE.Quaternion(), new THREE.Vector3(b.w, b.h, 0.22))
    inst.setMatrixAt(i, m4)
    /* softened toward the wall colour, so the people in front read first */
    inst.setColorAt(i, new THREE.Color(b.c).lerp(new THREE.Color('#EADFCB'), 0.38))
  })
  inst.receiveShadow = true
  scene.add(inst)
}
/** the issue desk: a wooden counter with a lighter top */
function issueDesk(scene: THREE.Scene) {
  const w = DESK.x1 - DESK.x0
  const xc = (DESK.x0 + DESK.x1) / 2
  const d = DESK.zf - DESK.zb
  const zc = (DESK.zf + DESK.zb) / 2
  scene.add(box(w, DESK.h - 0.04, d, mat('#9B6A38', { roughness: 0.55 }), [xc, (DESK.h - 0.04) / 2, zc]))
  scene.add(box(w + 0.04, 0.04, d + 0.06, mat('#E2C9A0', { roughness: 0.5 }), [xc, DESK.h - 0.02, zc], 0.012))
  for (let x = DESK.x0 + 0.26; x < DESK.x1 - 0.1; x += 0.52) scene.add(flat(box(0.42, DESK.h - 0.26, 0.012, mat('#8C5E31', { roughness: 0.6 }), [x + 0.0, DESK.h / 2 - 0.02, DESK.zf + 0.006], 0.01)))
}
/** the open register: board covers, the page texture, turned to whoever writes in it */
function makeRegister(tex: THREE.Texture) {
  const g = new THREE.Group()
  g.add(box(REG.w + 0.03, 0.022, REG.d + 0.03, mat('#2B3F86', { roughness: 0.5 }), [0, 0.011, 0], 0.006))
  g.add(box(REG.w, 0.012, REG.d, mat('#FBF6E9', { roughness: 0.8 }), [0, 0.028, 0], 0.004))
  const page = new THREE.Mesh(new THREE.PlaneGeometry(REG.w, REG.d), basic(tex, { transparent: false }))
  page.rotation.x = -Math.PI / 2
  page.position.y = 0.0345
  g.add(page)
  return g
}
/** a hardback book: covers, a page block, a spine band */
function makeBook(color: string) {
  const g = new THREE.Group()
  const cover = mat(color, { roughness: 0.45 })
  const ct = 0.006
  /* front and back boards, the spine on the left, the page block between them showing at the other three edges */
  for (const z of [-1, 1]) g.add(box(BOOK.w, BOOK.h, ct, cover, [0, 0, z * (BOOK.t / 2 - ct / 2)], 0.002))
  g.add(box(ct, BOOK.h, BOOK.t, cover, [-BOOK.w / 2 + ct / 2, 0, 0], 0.002))
  g.add(box(BOOK.w - ct - 0.006, BOOK.h - 0.012, BOOK.t - 2 * ct, mat('#FBF6E9', { roughness: 0.8 }), [ct / 2 - 0.003 + 0.0, 0, 0]))
  /* a pale band on the front board */
  g.add(flat(box(BOOK.w * 0.7, 0.028, 0.002, mat('#FFFFFF', { roughness: 0.5 }), [0.01, BOOK.h * 0.22, BOOK.t / 2 + 0.001])))
  return g
}

/* ------------------------------------------------------------------ T18 everyday: the library desk */

function setupT18Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM18, AT18, FOV18)
  lights(scene, [0, 1.0, -0.4])
  library(scene)
  issueDesk(scene)
  const reg = liveTex(RW, RH, (g, s) => drawRegister(g, s, false))
  const register = makeRegister(reg.tex)
  register.position.set(REG.x, DESK.h, REG.z)
  register.rotation.y = Math.PI
  scene.add(register)
  /* a pen pot at the desk's left end (the pen comes from it) */
  scene.add(cyl(0.045, 0.04, 0.11, mat('#2B3F86', { roughness: 0.4 }), [-0.92, DESK.h + 0.055, -0.08], 24))
  const book = makeBook(NEW18.book)
  scene.add(book)
  const pen = new THREE.Group()
  pen.add(cyl(0.006, 0.006, 0.13, mat('#1F2E63', { roughness: 0.3 }), [0, 0.065, 0], 12))
  pen.add(cyl(0.0065, 0.0065, 0.03, mat('#C9A94E', { roughness: 0.3, metalness: 0.5 }), [0, 0.115, 0], 12))
  pen.add(cyl(0.001, 0.006, 0.014, mat('#2A2A30'), [0, -0.007, 0], 10))
  scene.add(pen)

  /* the page point (u, v in 0..1 over the page texture) in the world: the register is turned to her */
  const pagePt = (u: number, v: number, out = new THREE.Vector3()) => out.set(REG.x - (u - 0.5) * REG.w, DESK.h + 0.036, REG.z - (v - 0.5) * REG.d)
  const rowV = (i: number) => (6 + i * 34 + 16) / RH
  const ROW_U0 = (RW / 2 + 12 + 9) / RW
  const ROW_U1 = (RW - 14) / RW

  /* ---- the people ---- */
  const lb = body(who(CAST_PRESETS.meera, { name: 'Librarian', hair: { style: 'bun', color: '#2E1E1A' }, outfit: { top: 'blouse', topColor: '#F4F1EA', bottom: 'skirt', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', earrings: true, watch: true } }), [LIB.x, LIB.y, LIB.z], LIB.h)
  const bb = body(who(CAST_PRESETS.kabir, { name: 'Borrower', hair: { style: 'curly', color: '#262B43' }, outfit: { top: 'tshirt', topColor: NEW18.who as `#${string}`, bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#F2F2F5' } }), [BOR.x, 0, BOR.z], BOR.h)

  /* her pen hand (rig L, her right hand) along the new row; her other hand flat on the left page */
  const penAt = (c: number, out: THREE.Vector3) => {
    const k = lin(c, T18.write[0], T18.write[1])
    const u = lerp(ROW_U0, ROW_U1, k)
    /* the small up-and-down of handwriting */
    return pagePt(u, rowV(3) + 0.02 * Math.sin(c * 31) * (k > 0 && k < 1 ? 1 : 0), out)
  }
  const fingerAt = (c: number, out: THREE.Vector3) => {
    const r = checkRow(c)
    return pagePt((RW / 2 + 22) / RW, rowV(r), out)
  }
  const tmp = new THREE.Vector3()
  const libL = (c: number): Arm => {
    let a = REST
    const w = hold(c, T18.pen[0], T18.pen[1], T18.pen[2], T18.pen[3])
    if (w > 0) a = mixArm(a, armAt(lb, 'L', penAt(Math.max(c, T18.write[0]), tmp).setY(DESK.h + 0.05), camera, 'low'), w)
    const f = hold(c, T18.check[0], T18.check[1], T18.check[2], T18.check[3])
    if (f > 0) a = mixArm(a, armAt(lb, 'L', fingerAt(c, tmp).setY(DESK.h + 0.04), camera, 'low'), f)
    return a
  }
  const libRw = (c: number) => Math.max(hold(c, T18.pen[0] - 0.1, T18.pen[1], T18.pen[2], T18.pen[3] + 0.1), hold(c, T18.check[0], T18.check[1], T18.check[2], T18.check[3]))
  const LEFT_PAGE = pagePt(0.27, 0.55)
  const libR = (c: number): Arm => mixArm(REST, armAt(lb, 'R', LEFT_PAGE.clone().setY(DESK.h + 0.04), camera, 'low'), libRw(c))
  const poseLib = (p: Pose, c: number) => {
    setArms(p, libL(c), libR(c))
    const pw = hold(c, T18.pen[0], T18.pen[1], T18.pen[2], T18.pen[3])
    penHand(p, 'L', pw)
    pointHand(p, hold(c, T18.check[0], T18.check[1], T18.check[2], T18.check[3]), 'L')
    flatHand(p, libRw(c), 'R')
    /* she watches him come in, looks down to write, up at him, down at the register to check (never at the shelves) */
    lookAt(p, 0.75, 1, 0.1)
    const down = Math.max(hold(c, 1.6, 1.9, 3.5, 3.8), hold(c, T18.check[0] - 0.1, T18.check[1], T18.check[2] + 0.2, T18.check[3] + 0.3))
    lookAt(p, 0.12, down, 0.95)
    const n = hold(c, T18.nod[0], T18.nod[0] + 0.1, T18.nod[1] - 0.1, T18.nod[1])
    to(p, 'headNod', 0.3 + 0.16 * Math.sin(((c - T18.nod[0]) / (T18.nod[1] - T18.nod[0])) * TAU * 2), n)
  }
  /* he carries the book in his left (screen-left) hand, sets it down, waits, picks it up and goes */
  const borAt = (c: number): Body => ({ ...bb, root: new THREE.Vector3(borX(c).x, 0, BOR.z) })
  const CARRY: Arm = { s: 8, e: 30 }
  const bookOn = v3(BOOK_AT).add(new THREE.Vector3(0.05, 0.03, 0))
  const borL = (c: number): Arm => {
    let a = CARRY
    const s = hold(c, T18.set[0], T18.set[1], T18.set[2], T18.set[3])
    if (s > 0) a = mixArm(a, armAt(borAt(c), 'L', bookOn, camera, 'low'), s)
    const away = hold(c, T18.set[2], T18.set[3], T18.take[0], T18.take[1])
    if (away > 0) a = mixArm(a, REST, away)
    const t = hold(c, T18.take[0], T18.take[1], T18.take[2], T18.take[3])
    if (t > 0) a = mixArm(a, armAt(borAt(c), 'L', bookOn, camera, 'low'), t)
    return a
  }
  /* is the book in his hand (vs on the desk)? */
  const inHand = (c: number) => c < T18.set[1] + 0.1 || c > T18.take[1] + 0.05
  const poseBor = (p: Pose, c: number) => {
    const at = borX(c)
    setArms(p, borL(c), { s: 6, e: 10 })
    grip(p, 'L', inHand(c) ? 1 : hold(c, T18.take[0], T18.take[1], 5, 6))
    lookAt(p, -0.7, 1 - at.walking, 0.2)
    /* he watches her write */
    lookAt(p, -0.55, hold(c, 2.0, 2.3, 3.4, 3.7), 0.7)
    walkLegs(p, c, at.walking, at.dir)
  }
  const HB = devHold(HOLD18)
  const libP = person({ config: lb.cfg, dress: withTop(CARDIGAN('#3E6FD8', '#2B4FA8')), seed: 2418, faces: [[0, 'happy'], [1.6, 'thinking'], [3.6, 'happy'], [5.9, 'thinking'], [7.25, 'happy'], [8.3, 'neutral']], pose: poseLib, loop: L18, height: lb.h, frames: F18, redraw, holdT: HB })
  const borP = person({ config: bb.cfg, dress: withTop(BAG('#2B3F86', '#5B88FF')), seed: 2419, faces: [[0, 'happy'], [1.9, 'listening'], [3.6, 'happy'], [5.6, 'neutral']], pose: poseBor, loop: L18, height: bb.h, frames: F18, redraw, holdT: HB })
  libP.object.position.copy(lb.root)
  scene.add(libP.object, borP.object)
  const libFront = frontArms(scene, libP, lb, camera, 't18lib', 0.5)
  const borFront = frontArms(scene, borP, bb, camera, 't18bor', 0.3)
  const clk = slideClock('S24T18', scene, HB, [libP, borP])
  const hw = new THREE.Vector3()
  const tip = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L18)
    const cq = frameT(c, L18, F18)
    const at = borX(c)
    borP.object.position.set(at.x, bob(at.walking, c), BOR.z)
    libP.update(c, camera)
    borP.update(c, camera)
    reg.paint(registerState(c))
    /* her forearms over the register; his over the book */
    const lw = Math.max(hold(cq, T18.pen[0], T18.pen[1], T18.pen[2], T18.pen[3]), hold(cq, T18.check[0], T18.check[1], T18.check[2], T18.check[3]))
    libFront(lw > 0.02 ? libL(cq) : null, libRw(cq) > 0.02 ? libR(cq) : null)
    const atq = borX(cq)
    const root = new THREE.Vector3(atq.x, 0, BOR.z)
    borFront(borL(cq), null, root)
    /* the book: in his hand (hanging from the grip), or flat on the desk */
    const carried = inHand(cq)
    book.traverse((n) => ((n as THREE.Mesh).castShadow = !carried))
    if (carried) {
      rigToWorld(handPt('L', bb.sh, borL(cq)), bb.h, root, camera, hw)
      towardCamera(hw, camera, 0.18)
      book.position.set(hw.x, hw.y - BOOK.h * 0.32, hw.z)
      book.rotation.set(0, 0.25, 0)
    } else {
      book.position.set(BOOK_AT[0], DESK.h + BOOK.t / 2, BOOK_AT[2])
      book.rotation.set(-Math.PI / 2, 0, 0.2)
    }
    /* the pen: in her hand while she writes, standing in its pot otherwise */
    const pw = hold(cq, T18.pen[0], T18.pen[1], T18.pen[2], T18.pen[3])
    if (pw > 0.5) {
      penAt(Math.max(cq, T18.write[0]), tip)
      pen.position.copy(tip).setY(DESK.h + 0.04)
      pen.rotation.set(-0.45, 0, 0.55)
    } else {
      pen.position.set(-0.9, DESK.h + 0.07, -0.08)
      pen.rotation.set(0, 0, 0.15)
    }
  }
}

/* ------------------------------------------------------------------ T18 concept: the state ledger, the racks */

function setupT18Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  /* the concept's own framing: centred on the four racks (they span x -1.66..1.66), wide enough that every rack, the
     ledger and the pad keep a margin to the card's edges */
  setCam(camera, [0, CAM18[1], CAM18[2]], [0, AT18[1], AT18[2]], 33.5)
  lights(scene, [0, 1.0, -0.4])
  scene.background = new THREE.Color('#EEF3FB')
  scene.add(floorPlane(12, 8, mat('#ffffff', { map: tileTex('#E3EAF8', '#CCD7EC', 4, [12, 8]), roughness: 0.85 }), [0, 0, 1]))
  scene.add(flat(box(12, 4.4, 0.05, mat('#E3ECFC', { roughness: 0.95, emissive: new THREE.Color('#E3ECFC'), emissiveIntensity: 0.5 }), [0, 2.2, -1.75])))
  /* the cloud room's racks along the back (the shelves' place): four racks, one per row, the fourth not built yet. Each
     row's rack sits where its link reaches it without crossing another link (indexed by row, not left to right): the two
     upper rows' links run left, the lower two right, the farther rack on the higher line */
  const RACK_X = [-0.45, -1.35, 1.35, 0.45]
  const RZ = -1.42
  const RH = 1.56
  const RW2 = 0.62
  const navy = mat('#1F2E63', { roughness: 0.32, metalness: 0.2 })
  const leds: { m: THREE.MeshStandardMaterial; rack: number; k: number }[] = []
  const caps: THREE.MeshStandardMaterial[] = []
  const all = [...ROWS18, NEW18]
  RACK_X.forEach((x, i) => {
    scene.add(box(RW2, RH, 0.5, navy, [x, RH / 2, RZ], 0.03))
    for (let u = 0; u < 6; u++) {
      scene.add(flat(box(RW2 - 0.1, 0.17, 0.012, mat('#2C3E7A', { roughness: 0.4 }), [x, 0.25 + u * 0.22, RZ + 0.256], 0.01)))
      for (let k = 0; k < 2; k++) {
        const m = glowM(C.green, '#3A4458')
        leds.push({ m, rack: i, k: u * 2 + k })
        scene.add(flat(sphere(0.014, m, [x + RW2 / 2 - 0.1 - k * 0.045, 0.25 + u * 0.22, RZ + 0.265])))
      }
    }
    /* the rack's own id: a coloured cap band (the same colour as its row's id tag) */
    const cm = glowM(all[i].book, all[i].book, { roughness: 0.35 })
    caps.push(cm)
    scene.add(box(RW2 + 0.02, 0.08, 0.52, cm, [x, RH + 0.04, RZ], 0.02))
  })
  /* the ledger on its stand (the register's place), tilted to the room */
  const led = liveTex(RW, RH0(), (g, s) => drawRegister(g, s, true))
  const LG = { x: -0.5, y: 1.28, z: -0.1, w: 0.78, tilt: -0.32 }
  const lh = (LG.w * RH0()) / RW
  const stand = new THREE.Group()
  stand.add(box(LG.w + 0.06, lh + 0.06, 0.04, mat('#FFFFFF', { roughness: 0.35, emissive: new THREE.Color('#DCE6FF'), emissiveIntensity: 0.35 }), [0, 0, -0.025], 0.02))
  const face = new THREE.Mesh(new THREE.PlaneGeometry(LG.w, lh), basic(led.tex, { transparent: false }))
  stand.add(face)
  stand.position.set(LG.x, LG.y, LG.z)
  stand.rotation.x = LG.tilt
  scene.add(stand)
  const glow = halo('rgba(120,160,255,0.55)', 1.3)
  glow.position.set(LG.x, LG.y, LG.z - 0.08)
  setOp(glow, 0.5)
  scene.add(glow)
  scene.add(box(0.06, LG.y - 0.25, 0.06, mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 }), [LG.x, (LG.y - 0.25) / 2, LG.z - 0.05]))
  scene.add(box(0.5, 0.04, 0.34, mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 }), [LG.x, 0.02, LG.z - 0.02], 0.015))
  stand.updateMatrixWorld(true)
  /** a point on the ledger's face (u, v in 0..1 of its texture) in the world */
  const ledgerPt = (u: number, v: number) => face.localToWorld(new THREE.Vector3((u - 0.5) * LG.w, (0.5 - v) * lh, 0.004))
  const rowVc = (i: number) => (40 + i * 39 + 16) / RH0()
  /* the links: from each row's right end a short step right, up through the clear gap between the two middle racks
     (risers ordered top row leftmost, so no riser crosses a lower row's step), back over the room above the racks, along
     to the row's rack and down into its cap; the farther rack's line runs higher, so no two lines cross */
  const lineM = (o: number) => new THREE.MeshBasicMaterial({ color: '#5B88FF', transparent: true, opacity: o, toneMapped: false, depthWrite: false })
  const links = all.map((_, i) => {
    const a = ledgerPt(0.985, rowVc(i))
    const x = RACK_X[i]
    const side = LG.x + LG.w / 2 + 0.075 + i * 0.03
    const up = [1.78, 1.88, 1.88, 1.78][i]
    const pts = [a, new THREE.Vector3(side, a.y, a.z), new THREE.Vector3(side, up, a.z), new THREE.Vector3(side, up, RZ), new THREE.Vector3(x, up, RZ), new THREE.Vector3(x, RH + 0.085, RZ)]
    const lp = lightPath(pts, 0.06, i === 3 ? 0.012 : 0.008, lineM(i === 3 ? 0.95 : 0.45))
    lp.mesh.renderOrder = 3
    scene.add(lp.mesh)
    return lp
  })
  /* the travelling pulse on a link while it is checked or drawn */
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false, transparent: true }))
  pulse.renderOrder = 5
  scene.add(pulse)
  const pulseGlow = halo('rgba(91,136,255,0.95)', 0.22)
  scene.add(pulseGlow)

  /* the resource card (the book's place): a white block card with a coloured edge and code bars, on a pad */
  const PAD: V3 = [0.68, DESK.h - 0.02, 0.0]
  scene.add(cyl(0.2, 0.22, 0.05, mat('#FFFFFF', { roughness: 0.35 }), [PAD[0], PAD[1] - 0.025, PAD[2]], 40))
  scene.add(box(0.06, PAD[1] - 0.05, 0.06, mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 }), [PAD[0], (PAD[1] - 0.05) / 2, PAD[2]]))
  scene.add(box(0.36, 0.04, 0.3, mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 }), [PAD[0], 0.02, PAD[2]], 0.015))
  const padRing = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.2, 48), new THREE.MeshBasicMaterial({ color: '#7FA6FF', transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }))
  padRing.rotation.x = -Math.PI / 2
  padRing.position.set(PAD[0], PAD[1] + 0.003, PAD[2])
  scene.add(padRing)
  const cardTex = canvasTex(120, 150, (g) => {
    rr(g, 0, 0, 120, 150, 12, '#FFFFFF')
    rr(g, 0, 0, 16, 150, 8, NEW18.who)
    g.fillStyle = '#FFFFFF'
    g.fillRect(8, 0, 8, 150)
    /* a cube mark: the resource */
    const cx = 66
    const cy = 42
    g.fillStyle = '#5B88FF'
    g.beginPath()
    g.moveTo(cx, cy - 22)
    g.lineTo(cx + 22, cy - 10)
    g.lineTo(cx, cy + 2)
    g.lineTo(cx - 22, cy - 10)
    g.closePath()
    g.fill()
    g.fillStyle = '#2D63FB'
    g.beginPath()
    g.moveTo(cx - 22, cy - 10)
    g.lineTo(cx, cy + 2)
    g.lineTo(cx, cy + 26)
    g.lineTo(cx - 22, cy + 14)
    g.closePath()
    g.fill()
    g.fillStyle = '#1F47C4'
    g.beginPath()
    g.moveTo(cx + 22, cy - 10)
    g.lineTo(cx, cy + 2)
    g.lineTo(cx, cy + 26)
    g.lineTo(cx + 22, cy + 14)
    g.closePath()
    g.fill()
    for (let k = 0; k < 4; k++) rr(g, 28, 84 + k * 14, [70, 52, 62, 40][k], 6, 3, k === 0 ? '#9FB2D8' : '#C9D5EC')
  })
  const card = new THREE.Group()
  card.add(box(0.25, 0.31, 0.025, mat('#FFFFFF', { roughness: 0.4 }), [0, 0, -0.014], 0.012))
  card.add(picture(cardTex, 0.24, 0.3, [0, 0, 0.0], { transparent: false }))
  scene.add(card)
  /* the card fades in and out near the right edge as it slides, so no sliver of it is ever cut by the card's edge */
  const cardMats: THREE.Material[] = []
  card.traverse((n) => {
    const m = (n as THREE.Mesh).material as THREE.Material | undefined
    if (m) {
      m.transparent = true
      cardMats.push(m)
    }
  })
  const cardAt = (c: number) => {
    /* slides in from the right (the borrower's walk), sits on the pad, slides back out */
    const xin = lerp(2.2, PAD[0], seg(c, T18.walkIn[0] + 0.1, T18.set[1] + 0.1))
    const xout = lerp(PAD[0], 2.2, seg(c, T18.take[1], T18.walkOut[1] - 0.2))
    return c < T18.take[1] ? xin : xout
  }
  const NEWLINK = [3.45, 4.35] as const
  const RACK_ON = 4.35
  const HB = devHold(HOLD18C)
  const clk = slideClock('S24T18', scene, HB, [])
  return (t: number) => {
    const c = mod(clk.time(t), L18)
    const bob = 0.012 * Math.sin(c * TAU * 0.5)
    const cx = cardAt(c)
    card.position.set(cx, PAD[1] + 0.2 + bob, PAD[2])
    const co = sm((1.55 - cx) / 0.5)
    cardMats.forEach((m) => (m.opacity = co))
    card.visible = co > 0.01
    setOp(padRing, 0.8 * hold(c, T18.set[0], T18.set[1], T18.take[1], T18.take[2]))
    led.paint(registerState(c))
    /* links: the three old ones stand drawn; the new one draws itself, then clears */
    const clear = 1 - seg(c, T18.clear[0], T18.clear[1])
    links.forEach((l, i) => l.draw(i < 3 ? 1 : seg(c, NEWLINK[0], NEWLINK[1]) * (clear > 0.02 ? 1 : 0)))
    ;(links[3].mesh.material as THREE.MeshBasicMaterial).opacity = 0.95 * clear
    /* racks: the new one powers on when its line arrives; while the ledger is checked, each rack answers its row */
    const ck = hold(c, T18.check[0], T18.check[1], T18.check[2], T18.check[3]) > 0.5 ? checkRow(c) : -1
    const on3 = c >= RACK_ON && c < T18.clear[0] + 0.3
    leds.forEach(({ m, rack, k }) => {
      const on = rack < 3 || on3
      const lit = rack === ck
      m.color.set(on ? '#FFFFFF' : '#3A4458')
      m.emissive.set(k % 2 ? '#7FA4FF' : C.green)
      m.emissiveIntensity = on ? (lit ? 2.4 : 0.8 + 0.4 * Math.max(0, Math.sin(c * 5 + k * 1.7))) : 0
    })
    caps.forEach((m, i) => (m.emissiveIntensity = (i < 3 || on3 ? 0.25 : 0) + (i === ck ? 0.7 : 0)))
    /* the pulse: along the new link while it draws, along each checked row's link while it is checked */
    let pk = -1
    let li = 3
    if (c >= NEWLINK[0] && c < NEWLINK[1]) pk = seg(c, NEWLINK[0], NEWLINK[1])
    else if (ck >= 0) {
      const per = (T18.check[2] - 0.35 - T18.check[1]) / 4
      pk = clamp01((c - T18.check[1] - ck * per) / per)
      li = ck
    }
    if (pk >= 0) {
      links[li].path.getPointAt(Math.min(1, pk), pulse.position)
      pulseGlow.position.copy(pulse.position)
      pulseGlow.quaternion.copy(camera.quaternion)
    }
    pulse.visible = pk >= 0
    setOp(pulseGlow, pk >= 0 ? 0.9 : 0)
    glow.quaternion.copy(camera.quaternion)
  }
}
/* the concept ledger's texture height (four rows under a header) */
function RH0() {
  return 40 + 4 * 39 + 6
}

/* ================================================================== T20 · one application form / one configuration, many values */

/*
 * SLIDE 51 · T20-AN (TR 20): "A job application form keeps the same blank fields for every applicant, while each person
 * fills them differently: just as a Terraform variable keeps the configuration fixed while its supplied value changes
 * per run."
 *
 *   place              everyday: an office table                        concept: the configuration on its stand
 *   table / stand      three copies of one blank form, a stack of them  one block with the same blank fields
 *   people / cards     three applicants, each a colour of their own     three value cards: dev, staging, prod colours
 *
 *   0.3 - 2.3          the first applicant fills her form               the first value slots in, the first server rises
 *   2.3 - 4.3          the second fills his                             the second value, the second server
 *   4.3 - 6.3          the third fills hers                             the third value, the third server
 *   6.6 - 8.2          all three hold up their forms: same, but filled  three servers stand from one configuration
 *   8.4 - 9.0          forms down, the ink clears for the next loop     the servers sink for the next loop
 */

const L20 = 9
const F20 = 108
/* all three forms held up side by side: one form, three different fillings */
const HOLD20 = 7.45
/* the third value in the fields, all three servers standing */
const HOLD20C = 6.05
const CAM20: V3 = [0, 2.05, 4.3]
const AT20: V3 = [0, 1.02, -0.35]
const FOV20 = 30
/* the table a little under the applicants' elbows (the rig's elbow hangs at 0.54 of the height), so they write with
   bent, lowered arms instead of elbows raised to the shoulder */
const TAB = { x0: -1.32, x1: 1.32, zf: 0.22, zb: -0.26, h: 0.8 }
const APP_X = [-0.8, 0, 0.8]
const APP_Z = -0.5
const ENV = [C.teal, C.violet, C.brand] as const
const T20 = {
  write: (i: number) => [0.35 + 2.0 * i, 0.35 + 2.0 * i + 1.75] as const,
  lift: [6.6, 7.1, 8.0, 8.4] as const,
  clear: [8.45, 8.95] as const,
}
/* the form: 105 x 148 logical (A4), on the table turned to its applicant */
const FW = 0.21
const FD = 0.297
const FTX = 105
const FTY = 148
const FIELD_Y = [50, 64, 78, 92]
/* how far each applicant's writing runs in each field (their own answers), and which box they tick */
const FILL = [
  { len: [0.62, 0.9, 0.48, 0.74], tick: 0, seed: 1.3 },
  { len: [0.84, 0.55, 0.92, 0.4], tick: 1, seed: 4.1 },
  { len: [0.5, 0.78, 0.66, 0.95], tick: 2, seed: 7.7 },
]
/** where the pen is at progress p (0..1) on the form, in texture px */
function penOnForm(p: number, i: number): Pt {
  const f = FILL[i]
  if (p < 0.72) {
    const j = Math.min(3, Math.floor(p / 0.18))
    const k = (p - j * 0.18) / 0.18
    return { x: 32 + (FTX - 40) * f.len[j] * k, y: FIELD_Y[j] - 2 }
  }
  if (p < 0.8) return { x: 14 + f.tick * 32, y: 108 }
  const k = (p - 0.8) / 0.2
  return { x: 56 + 36 * k, y: 132 }
}
function scribble(g: CanvasRenderingContext2D, x0: number, x1: number, y: number, seed: number, color: string, w = 1.3) {
  if (x1 <= x0 + 0.5) return
  g.strokeStyle = color
  g.lineWidth = w
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  for (let x = x0; x <= x1; x += 0.7) {
    const yy = y + Math.sin(x * 0.95 + seed) * 1.7 + Math.sin(x * 0.31 + seed * 2) * 0.9
    if (x === x0) g.moveTo(x, yy)
    else g.lineTo(x, yy)
  }
  g.stroke()
}
/** a blank form (state 0), or applicant i's form filled to progress p; `fade` clears the ink */
function drawForm(g: CanvasRenderingContext2D, i: number, p: number, fade: number) {
  rr(g, 0, 0, FTX, FTY, 3, '#FFFFFF')
  /* the header: a company block and two grey bars */
  rr(g, 8, 8, 16, 16, 3, '#1F2E63')
  rr(g, 12, 12, 8, 8, 2, '#5B88FF')
  rr(g, 30, 10, 40, 4, 2, '#C9D2E2')
  rr(g, 30, 18, 28, 3, 1.5, '#DDE3EE')
  /* the photo box, top right */
  g.strokeStyle = '#C9D2E2'
  g.lineWidth = 1
  g.setLineDash([2, 2])
  g.strokeRect(76, 8, 21, 26)
  g.setLineDash([])
  /* the fields: a grey label stub and the line to write on */
  for (const y of FIELD_Y) {
    rr(g, 8, y - 4, 18, 3.5, 1.5, '#C9D2E2')
    g.fillStyle = '#B7C2D6'
    g.fillRect(30, y + 1, FTX - 38, 0.8)
  }
  /* three choice boxes */
  for (let k = 0; k < 3; k++) {
    g.strokeStyle = '#9FAEC8'
    g.lineWidth = 1
    g.strokeRect(10 + k * 32, 104, 8, 8)
    rr(g, 21 + k * 32, 106.5, 12, 3, 1.5, '#DDE3EE')
  }
  /* the signature line */
  g.fillStyle = '#B7C2D6'
  g.fillRect(54, 136, 42, 0.8)
  rr(g, 8, 132, 30, 3.5, 1.5, '#C9D2E2')
  if (i < 0 || p <= 0) return
  const ink = ENV[i]
  const f = FILL[i]
  g.globalAlpha = 1 - fade
  for (let j = 0; j < 4; j++) {
    const k = clamp01((p - j * 0.18) / 0.18)
    scribble(g, 32, 32 + (FTX - 40) * f.len[j] * k, FIELD_Y[j] - 2, f.seed + j, ink)
  }
  const tk = clamp01((p - 0.72) / 0.08)
  if (tk > 0) {
    g.strokeStyle = ink
    g.lineWidth = 1.6
    g.beginPath()
    const bx = 10 + f.tick * 32
    g.moveTo(bx + 1.5, 108)
    g.lineTo(bx + 3.5, 110.5)
    if (tk > 0.5) g.lineTo(bx + 1.5 + 7 * tk, 102.5)
    g.stroke()
  }
  const sk = clamp01((p - 0.8) / 0.2)
  if (sk > 0) {
    g.strokeStyle = ink
    g.lineWidth = 1.2
    g.beginPath()
    for (let x = 56; x <= 56 + 38 * sk; x += 0.6) {
      const y = 132 + Math.sin(x * 0.55 + f.seed) * 3.2 * Math.sin(x * 0.12)
      if (x === 56) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.stroke()
  }
  g.globalAlpha = 1
}

function office(scene: THREE.Scene, concept: boolean) {
  scene.background = new THREE.Color(concept ? '#EEF3FB' : '#EDF1F7')
  scene.add(floorPlane(12, 8, mat('#ffffff', { map: concept ? tileTex('#E3EAF8', '#CCD7EC', 4, [12, 8]) : tileTex('#DCD6CC', '#CBC3B6', 2, [12, 8]), roughness: 0.85 }), [0, 0, 1]))
  const wall = concept ? '#E3ECFC' : '#E6ECF4'
  scene.add(flat(box(12, 4.4, 0.05, mat(wall, { roughness: 0.95, emissive: new THREE.Color(wall), emissiveIntensity: 0.45 }), [0, 2.2, -1.6])))
  scene.add(flat(box(12, 0.1, 0.03, mat('#FFFFFF', { roughness: 0.6 }), [0, 0.05, -1.56])))
  if (concept) return
  /* a long window on the back wall: pale sky, white frames */
  const sky = canvasTex(64, 64, (k) => {
    const g = k.createLinearGradient(0, 0, 0, 64)
    g.addColorStop(0, '#A9CBFF')
    g.addColorStop(1, '#E4F0FF')
    k.fillStyle = g
    k.fillRect(0, 0, 64, 64)
  })
  scene.add(picture(sky, 2.6, 0.7, [0, 1.75, -1.57], { transparent: false }))
  for (const [w, h, x, y] of [[2.68, 0.05, 0, 2.12], [2.68, 0.05, 0, 1.38], [0.05, 0.78, -1.32, 1.75], [0.05, 0.78, 1.32, 1.75], [0.035, 0.7, -0.44, 1.75], [0.035, 0.7, 0.44, 1.75]] as const)
    scene.add(flat(box(w, h, 0.03, mat('#FFFFFF', { roughness: 0.5 }), [x, y, -1.555])))
}

/* ------------------------------------------------------------------ T20 everyday: three applicants, one form */

function setupT20Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM20, AT20, FOV20)
  lights(scene, [0, 1.0, -0.3])
  office(scene, false)
  /* the table: a white top on grey legs */
  const tw = TAB.x1 - TAB.x0
  const td = TAB.zf - TAB.zb
  const tzc = (TAB.zf + TAB.zb) / 2
  scene.add(box(tw, 0.045, td, mat('#FFFFFF', { roughness: 0.4 }), [0, TAB.h - 0.022, tzc], 0.012))
  scene.add(flat(box(tw - 0.08, 0.32, 0.02, mat('#C9D2E2', { roughness: 0.5 }), [0, TAB.h - 0.2, TAB.zf - 0.06])))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) scene.add(box(0.045, TAB.h - 0.045, 0.045, mat('#8E98AA', { roughness: 0.5 }), [sx * (tw / 2 - 0.06), (TAB.h - 0.045) / 2, tzc + sz * (td / 2 - 0.05)]))
  /* the stack of blank forms, at the table's right end */
  const blank = canvasTex(FTX, FTY, (g) => drawForm(g, -1, 0, 0))
  const stack = new THREE.Group()
  stack.add(box(FW, 0.04, FD, mat('#F4F6FA', { roughness: 0.8 }), [0, 0.02, 0]))
  const top = new THREE.Mesh(new THREE.PlaneGeometry(FW, FD), basic(blank, { transparent: false }))
  top.rotation.x = -Math.PI / 2
  top.position.y = 0.0405
  stack.add(top)
  stack.position.set(1.16, TAB.h, 0.02)
  stack.rotation.y = Math.PI + 0.12
  scene.add(stack)

  /* the three forms and their pens */
  const FZ = -0.08
  /* each form lies a little to its writer's right (screen left), as a right-handed writer places it: the pen hand works in
     front of its own shoulder instead of crossing the body */
  const FOX = -0.07
  /* the first applicant stands at the table's left end: seen from the centred camera, a point in front of her projects
     further to screen left than her body, so her flat hand landed left of her centre and the other arm crossed her chest
     (review 2026-11-30). Her form sits that projection shift (+0.07) to her side, so her arms read like the others'. */
  const foxOf = (i: number) => (i === 0 ? FOX + 0.07 : FOX)
  const forms = APP_X.map((x, i) => {
    const lt = liveTex(FTX, FTY, (g, s) => drawForm(g, i, (s % 64) / 63, Math.floor(s / 64) / 8))
    const g = new THREE.Group()
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(FW, FD), basic(lt.tex, { transparent: false, side: THREE.DoubleSide }))
    sheet.position.z = 0.0005
    g.add(sheet)
    g.add(flat(box(FW, FD, 0.0008, mat('#FFFFFF', { roughness: 0.8 }), [0, 0, -0.0005])))
    scene.add(g)
    const pen = new THREE.Group()
    pen.add(cyl(0.0055, 0.0055, 0.13, mat(ENV[i], { roughness: 0.3 }), [0, 0.065, 0], 12))
    pen.add(cyl(0.006, 0.006, 0.028, mat('#E8EDF5', { roughness: 0.3, metalness: 0.4 }), [0, 0.118, 0], 12))
    pen.add(cyl(0.001, 0.0055, 0.014, mat('#2A2A30'), [0, -0.007, 0], 10))
    scene.add(pen)
    return { lt, g, pen, x }
  })
  /** a texture point (px) on form i lying on the table, turned to its applicant, in the world */
  const onTable = (i: number, q: Pt, out = new THREE.Vector3()) => out.set(APP_X[i] + foxOf(i) - (q.x / FTX - 0.5) * FW, TAB.h + 0.002, FZ - (q.y / FTY - 0.5) * FD)
  const flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, Math.PI, 0, 'YXZ'))
  const upQ = new THREE.Quaternion()

  /* the applicants: each their own person, their own colour (the ink they write in) */
  const cfgs = [
    who(CAST_PRESETS.ananya, { name: 'Applicant 1', hair: { style: 'bob', color: 'black' }, outfit: { top: 'blouse', topColor: '#14B8A6', bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { earrings: true, watch: true } }),
    who(CAST_PRESETS.dev, { name: 'Applicant 2', skinTone: 'medium', hair: { style: 'short', color: 'black' }, outfit: { top: 'shirt', topColor: '#8B5CF6', bottom: 'trousers', bottomColor: '#1F2A4A', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', beard: 'stubble', watch: true } }),
    who(CAST_PRESETS.meera, { name: 'Applicant 3', skinTone: 'wheatish', hair: { style: 'ponytail', color: '#2E1E1A' }, outfit: { top: 'shirt', topColor: '#2D63FB', bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', earrings: false } }),
  ]
  const hs = [1.64, 1.76, 1.66]
  const bodies = cfgs.map((cfg, i) => body(cfg, [APP_X[i], 0, APP_Z], hs[i]))
  const tmp = new THREE.Vector3()
  const writeW = (i: number, c: number) => {
    const [a, b] = T20.write(i)
    return hold(c, a - 0.3, a, b, b + 0.3)
  }
  const progress = (i: number, c: number) => lin(c, T20.write(i)[0], T20.write(i)[1])
  const liftW = (c: number) => hold(c, T20.lift[0], T20.lift[1], T20.lift[2], T20.lift[3])
  /* the hand on the form: it arrives before the lift and leaves after the form is down */
  const reachW = (c: number) => hold(c, T20.lift[0] - 0.4, T20.lift[0], T20.lift[3], T20.lift[3] + 0.3)
  /* the form held up beside the head by its bottom edge, facing the room (a 2D rig cannot hold it out toward the camera) */
  const SHOW_DX = 0.3
  const heldAt = (i: number, out: THREE.Vector3) => out.set(APP_X[i] + SHOW_DX, hs[i] * 0.8 + FD * 0.42, APP_Z + 0.1)
  const formPos = (i: number, c: number, out: THREE.Vector3) => {
    const k = liftW(c)
    const a = new THREE.Vector3(APP_X[i] + foxOf(i), TAB.h + 0.003, FZ)
    const b = heldAt(i, new THREE.Vector3())
    /* out to the side low first, then up beside the head (and back the same way): it never passes in front of a face */
    const kx = sm(k / 0.5)
    const ky = sm((k - 0.3) / 0.7)
    out.set(lerp(a.x, b.x, kx), lerp(a.y, b.y, ky), lerp(a.z, b.z, ky))
    return out
  }
  /** the arms: write (pen in the right hand, rig L; the left flat on the form) or hold the form up by its two edges */
  const arms = (i: number, c: number): [Arm, Arm] => {
    const b = bodies[i]
    const w = writeW(i, c)
    const p = progress(i, c)
    const pen = onTable(i, penOnForm(Math.max(0.001, p), i), tmp).setY(TAB.h + 0.04)
    let L = mixArm(REST, armAt(b, 'L', pen, camera, 'low'), w)
    let R = mixArm(REST, armAt(b, 'R', onTable(i, { x: 10, y: 60 }, tmp).setY(TAB.h + 0.03), camera, 'low'), w)
    const k = liftW(c)
    const rw = reachW(c)
    if (rw > 0) {
      /* the left hand (screen right) takes the form by its near edge on the table and lifts it, under its bottom edge */
      const f = formPos(i, c, new THREE.Vector3())
      if (k > 0) towardCamera(f, camera, 0.12 * k)
      const q = flatQ.clone().slerp(upQ, k)
      f.add(new THREE.Vector3(0, -FD * 0.44, 0).applyQuaternion(q))
      L = mixArm(L, REST, rw)
      R = mixArm(R, armAt(b, 'R', f, camera, 'low'), rw)
    }
    return [L, R]
  }
  const faces: [number, string][][] = [0, 1, 2].map((i) => {
    const [a, b] = T20.write(i)
    const keys: [number, string][] = [[0, 'neutral'], [a - 0.2, 'thinking'], [b, 'happy'], [T20.lift[1], 'proud'], [T20.lift[3], 'neutral']]
    return keys.sort((x, y) => x[0] - y[0])
  })
  const HB = devHold(HOLD20)
  const people = bodies.map((b, i) =>
    person({
      config: b.cfg,
      seed: 2420 + i,
      faces: faces[i],
      loop: L20,
      height: b.h,
      frames: F20,
      redraw,
      holdT: HB,
      pose: (p, c) => {
        const [l, r] = arms(i, c)
        setArms(p, l, r)
        const w = writeW(i, c)
        penHand(p, 'L', w)
        flatHand(p, w, 'R')
        const k = liftW(c)
        grip(p, 'R', reachW(c))
        /* each watches their own form; while another writes, a glance across; up to the room when they show it */
        lookAt(p, 0, 1, 0.8)
        for (let j = 0; j < 3; j++) {
          if (j === i) continue
          const [a, b] = T20.write(j)
          lookAt(p, Math.sign(APP_X[j] - APP_X[i]) * 0.7, hold(c, a + 0.2, a + 0.5, b - 0.4, b - 0.1) * 0.8, 0.5)
        }
        lookAt(p, 0, w, 0.95)
        lookAt(p, 0, k, -0.05)
      },
    }),
  )
  people.forEach((sp, i) => {
    sp.object.position.copy(bodies[i].root)
    scene.add(sp.object)
  })
  const fronts = people.map((sp, i) => frontArms(scene, sp, bodies[i], camera, 't20-' + i, 0.55))
  const clk = slideClock('S24T20', scene, HB, people)
  const pos = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L20)
    const cq = frameT(c, L20, F20)
    people.forEach((sp) => sp.update(c, camera))
    const fade = Math.round(lin(c, T20.clear[0], T20.clear[1]) * 8)
    forms.forEach((f, i) => {
      const p = Math.round(progress(i, c) * 63)
      f.lt.paint(p + 64 * fade)
      /* the form: flat on the table, or up in both hands (follows the drawn frame) */
      const k = liftW(cq)
      formPos(i, cq, pos)
      if (k > 0) towardCamera(pos, camera, 0.12 * k)
      f.g.position.copy(pos)
      f.g.quaternion.copy(flatQ).slerp(upQ, k)
      const [l, r] = arms(i, cq)
      const w = writeW(i, cq)
      fronts[i](w > 0.02 ? l : null, w > 0.02 || reachW(cq) > 0.02 ? r : null)
      /* the pen: in the writing hand, or lying beside the form */
      if (w > 0.6 && k < 0.01) {
        onTable(i, penOnForm(Math.max(0.001, progress(i, cq)), i), pos)
        f.pen.position.copy(pos).setY(TAB.h + 0.01)
        f.pen.rotation.set(-0.5, 0, 0.5)
      } else {
        f.pen.position.set(APP_X[i] + foxOf(i) - FW / 2 - 0.08, TAB.h + 0.006, FZ + 0.02)
        f.pen.rotation.set(Math.PI / 2, 0, 0.35)
      }
    })
  }
}

/* ------------------------------------------------------------------ T20 concept: one configuration, three values */

function setupT20Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  /* a step nearer than the office: the block, its values and the servers fill the card */
  setCam(camera, [0.0, 1.82, 3.95], [0.0, 0.92, -0.35], FOV20)
  lights(scene, [0, 1.0, -0.3])
  office(scene, true)
  /* the configuration block on its stand: the same blank fields every run */
  const BW = 0.68
  const BH = 0.84
  const BLK = { x: -0.3, y: 1.2, z: -0.05 }
  const CTX = 124
  const CTY = 152
  const SLOT_Y = [52, 80, 108]
  const cfg = liveTex(CTX, CTY, (g, s) => {
    const env = (s % 4) - 1
    const k = Math.floor(s / 4) / 8
    rr(g, 0, 0, CTX, CTY, 8, '#FFFFFF')
    rr(g, 0, 0, CTX, 22, 8, '#1F2E63')
    g.fillStyle = '#1F2E63'
    g.fillRect(0, 12, CTX, 10)
    for (let j = 0; j < 3; j++) rr(g, 8 + j * 8, 8, 5, 5, 2.5, ['#7FA4FF', '#C9D6F2', '#C9D6F2'][j])
    /* code lines around the fields */
    rr(g, 10, 30, 52, 4, 2, '#9FB2D8')
    rr(g, 10, 132, 70, 4, 2, '#C9D5EC')
    rr(g, 10, 140, 44, 4, 2, '#C9D5EC')
    for (const y of SLOT_Y) {
      rr(g, 10, y - 2, 28, 4, 2, '#9FB2D8')
      /* the blank field: a dashed slot */
      g.strokeStyle = '#9FAEC8'
      g.lineWidth = 1.2
      g.setLineDash([3, 2])
      g.beginPath()
      g.roundRect(44, y - 9, 70, 18, 5)
      g.stroke()
      g.setLineDash([])
      if (env >= 0 && k > 0) {
        const col = ENV[env]
        g.globalAlpha = k
        rr(g, 44, y - 9, 70, 18, 5, col)
        g.fillStyle = 'rgba(255,255,255,0.9)'
        const lens = [[40, 28, 52], [24, 46, 34], [52, 36, 58]][env]
        rr(g, 50, y - 2, lens[SLOT_Y.indexOf(y)], 4, 2, 'rgba(255,255,255,0.92)')
        g.globalAlpha = 1
      }
    }
  })
  const blk = new THREE.Group()
  blk.add(box(BW + 0.05, BH + 0.05, 0.05, mat('#FFFFFF', { roughness: 0.35, emissive: new THREE.Color('#DCE6FF'), emissiveIntensity: 0.35 }), [0, 0, -0.03], 0.02))
  blk.add(picture(cfg.tex, BW, BH, [0, 0, 0.0], { transparent: false }))
  blk.position.set(BLK.x, BLK.y, BLK.z)
  blk.rotation.x = -0.12
  scene.add(blk)
  scene.add(box(0.06, BLK.y - BH / 2, 0.06, mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 }), [BLK.x, (BLK.y - BH / 2) / 2, BLK.z - 0.05]))
  scene.add(box(0.5, 0.04, 0.34, mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 }), [BLK.x, 0.02, BLK.z - 0.02], 0.015))
  const bglow = halo('rgba(120,160,255,0.55)', 1.3)
  bglow.position.set(BLK.x, BLK.y, BLK.z - 0.09)
  setOp(bglow, 0.45)
  scene.add(bglow)
  blk.updateMatrixWorld(true)
  /* the three value cards on their holder at the left (dev, staging, prod) */
  const HOLDER = { x: -0.98, y0: 1.5, dy: 0.3, z: -0.05 }
  scene.add(box(0.07, HOLDER.y0 + 0.15, 0.07, mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 }), [HOLDER.x - 0.17, (HOLDER.y0 + 0.15) / 2, HOLDER.z - 0.06]))
  scene.add(box(0.42, 0.04, 0.3, mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 }), [HOLDER.x - 0.1, 0.02, HOLDER.z - 0.04], 0.015))
  const home = (i: number) => new THREE.Vector3(HOLDER.x, HOLDER.y0 - i * HOLDER.dy, HOLDER.z)
  /* the lane between the holder's cards and the block's left edge */
  const LANE20 = (HOLDER.x + 0.135 + BLK.x - BW / 2) / 2
  const cards = ENV.map((col, i) => {
    const g = new THREE.Group()
    const tex = canvasTex(80, 56, (k) => {
      rr(k, 0, 0, 80, 56, 8, col)
      rr(k, 8, 12, [30, 18, 36][i], 6, 3, 'rgba(255,255,255,0.95)')
      rr(k, 8, 24, [22, 40, 28][i], 6, 3, 'rgba(255,255,255,0.8)')
      rr(k, 8, 36, [36, 26, 44][i], 6, 3, 'rgba(255,255,255,0.65)')
    })
    g.add(box(0.27, 0.19, 0.025, mat(col, { roughness: 0.35 }), [0, 0, -0.014], 0.012))
    g.add(picture(tex, 0.26, 0.18, [0, 0, 0.0], { transparent: false }))
    /* its peg on the holder */
    scene.add(box(0.14, 0.02, 0.06, mat('#B7C1CF', { roughness: 0.4, metalness: 0.3 }), [HOLDER.x - 0.1, HOLDER.y0 - i * HOLDER.dy - 0.11, HOLDER.z - 0.02]))
    scene.add(g)
    return g
  })
  /* three servers rising on the right: small (dev), mid (staging), large (prod) */
  const SRV = [
    { x: 0.34, h: 0.62, w: 0.3 },
    { x: 0.73, h: 0.86, w: 0.34 },
    { x: 1.14, h: 1.1, w: 0.38 },
  ]
  const SZ = -0.62
  const servers = SRV.map((s, i) => {
    const g = new THREE.Group()
    g.add(box(s.w, s.h, 0.42, mat('#1F2E63', { roughness: 0.32, metalness: 0.2 }), [0, s.h / 2, 0], 0.03))
    const n = Math.round(s.h / 0.2)
    const leds: THREE.MeshStandardMaterial[] = []
    for (let u = 0; u < n; u++) {
      g.add(flat(box(s.w - 0.08, 0.13, 0.012, mat('#2C3E7A', { roughness: 0.4 }), [0, 0.14 + u * 0.19, 0.216], 0.01)))
      const m = glowM(C.green, '#3A4458')
      leds.push(m)
      g.add(flat(sphere(0.013, m, [s.w / 2 - 0.08, 0.14 + u * 0.19, 0.224])))
    }
    const band = glowM(ENV[i], ENV[i], { roughness: 0.35 })
    band.emissiveIntensity = 0.3
    g.add(box(s.w + 0.02, 0.06, 0.44, band, [0, s.h + 0.03, 0], 0.02))
    g.position.set(s.x, 0, SZ)
    scene.add(g)
    /* the floor pad it rises from */
    const pad = new THREE.Mesh(new THREE.RingGeometry(s.w * 0.5, s.w * 0.58, 48), new THREE.MeshBasicMaterial({ color: ENV[i], transparent: true, opacity: 0.55, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }))
    pad.rotation.x = -Math.PI / 2
    pad.position.set(s.x, 0.004, SZ)
    scene.add(pad)
    return { g, leds }
  })
  /* the run: a pulse from the filled block down to the server it builds */
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }))
  pulse.renderOrder = 5
  scene.add(pulse)
  const pglow = halo('rgba(91,136,255,0.95)', 0.22)
  scene.add(pglow)
  const runFrom = blk.localToWorld(new THREE.Vector3(BW / 2 + 0.02, -BH * 0.2, 0))
  /* per value i, from a = write(i)[0] (beat for beat with the applicant): fly in, fill the fields, run, rise, go home */
  const TV = (i: number) => {
    const a = T20.write(i)[0]
    return { in: [a, a + 0.45] as const, fill: [a + 0.45, a + 1.15] as const, run: [a + 1.0, a + 1.4] as const, rise: [a + 1.3, a + 1.75] as const, out: [a + 1.75, a + 2.15] as const }
  }
  const HB = devHold(HOLD20C)
  const clk = slideClock('S24T20', scene, HB, [])
  const tmp = new THREE.Vector3()
  /* the value card docks on the block's top edge (never over the fields it fills) */
  const dock = blk.localToWorld(new THREE.Vector3(0, BH / 2 + 0.025 + 0.19 * 0.65 * 0.5 + 0.015, 0.03))
  return (t: number) => {
    const c = mod(clk.time(t), L20)
    const sink = 1 - seg(c, T20.clear[0], T20.clear[1])
    let env = -1
    let fk = 0
    cards.forEach((g, i) => {
      const v = TV(i)
      const k = seg(c, v.in[0], v.in[1]) * (1 - seg(c, v.out[0], v.out[1]))
      /* out of the holder into the clear lane beside it, up the lane, then across to the dock above the block: it never
         passes over the block's face or over another card on the holder (a card coming home has left the lane first) */
      const h0 = home(i)
      const ka = sm(k / 0.3)
      const kc = sm((k - 0.65) / 0.35)
      tmp.set(lerp(h0.x, LANE20, ka) + (dock.x - LANE20) * kc, lerp(h0.y, dock.y, sm((k - 0.3) / 0.35)), lerp(h0.z, dock.z, k))
      tmp.z += Math.sin(k * Math.PI) * 0.06
      g.position.copy(tmp)
      g.scale.setScalar(1 - 0.35 * ka)
      g.position.y += 0.008 * Math.sin(c * TAU * 0.5 + i)
      /* while docked, its values fill the block's fields */
      const f = seg(c, v.fill[0], v.fill[1]) * (1 - seg(c, v.out[0], v.out[0] + 0.25))
      if (f > 0) {
        env = i
        fk = f
      }
      /* the server this run builds rises, and stays until the loop clears */
      const r = seg(c, v.rise[0], v.rise[1]) * sink
      const sv = servers[i]
      /* it rises out of its floor pad and sinks back into it (a solid move, never a squashed box) */
      sv.g.position.y = -(SRV[i].h + 0.08) * (1 - r)
      sv.g.visible = r > 0.002
      sv.leds.forEach((m, u) => (m.emissiveIntensity = r > 0.95 ? 0.7 + 0.5 * Math.max(0, Math.sin(c * 4.5 + u * 1.9 + i)) : 0))
    })
    cfg.paint(env + 1 + 4 * Math.round(fk * 8))
    /* the run's pulse: from the block, down and along the floor line to the server */
    let pk = -1
    let pi = 0
    for (let i = 0; i < 3; i++) {
      const v = TV(i)
      if (c >= v.run[0] && c < v.run[1]) {
        pk = seg(c, v.run[0], v.run[1])
        pi = i
      }
    }
    pulse.visible = pk >= 0
    setOp(pglow, pk >= 0 ? 0.9 : 0)
    if (pk >= 0) {
      const target = new THREE.Vector3(SRV[pi].x, 0.06, SZ + 0.3)
      const k1 = clamp01(pk / 0.35)
      const k2 = clamp01((pk - 0.35) / 0.65)
      const corner = new THREE.Vector3(runFrom.x + 0.05, 0.06, target.z)
      const k3 = clamp01(k2)
      if (pk < 0.35) pulse.position.lerpVectors(runFrom, corner, k1)
      else pulse.position.lerpVectors(corner, target, k3)
      pglow.position.copy(pulse.position)
      pglow.quaternion.copy(camera.quaternion)
    }
    bglow.quaternion.copy(camera.quaternion)
  }
}

/* ================================================================== T21 · the delivery tracking page / an output value */

/*
 * SLIDE 54 · T21-AN (review 2026-11-30, the user's analogy): "A delivery tracking page shows the package's current
 * location without exposing the delivery company's entire internal system, just as an output exposes a specific value
 * from a Terraform configuration without revealing all its resources."
 *
 *   place              everyday: a delivery depot and the street          concept: a large configuration and an operator
 *   left               the depot's whole internal system: the van, the     the configuration: many stacked resource cards
 *                      conveyor of parcels, the parcel stack, its server
 *   the wall's corner  the tracking beacon, the one way out                the configuration's output slot
 *   right              the customer, a phone in his hand                   the operator at a laptop
 *   above, right       the tracking page: a map, the route, one pin        the one output value over her screen
 *
 *   0.3 - 1.6          he refreshes; the depot's server looks it up        the operator runs it; the cards compute in turn
 *   1.6 - 2.6          a location pin grows out of the beacon              one small output slip slides out of the slot
 *   2.9 - 4.0          it glides across to his phone's page                the slip glides across to her laptop
 *   4.2 - 7.1          he reads the pin moving along the route             it shows over her screen; she reads it
 *   7.1 - 8.2          the page folds back into the phone; the depot       the slip clears; the configuration never moved
 *                      kept working and never showed itself
 */

const L21 = 9
const F21 = 108
const FOV21 = 31
const T21 = {
  key: [0.3, 1.6] as const,
  print: [1.6, 2.6] as const,
  give: [2.9, 4.0] as const,
  read: [4.2, 4.6, 6.7, 7.1] as const,
  bag: [7.1, 7.5, 7.7, 8.2] as const,
}
/* the customer reading the pin on the page, the depot busy behind its wall */
const HOLD21 = 5.2
/* the camera both cards share (the same framing, so the parts sit position for position) */
const CAM21: V3 = [0.24, 1.95, 3.55]
const AT21: V3 = [0.24, 0.98, -0.4]
/* the everyday card's camera: centred on the depot and the customer together */
const CAM21E: V3 = [0.02, 1.95, 3.7]
const AT21E: V3 = [0.02, 0.96, -0.4]
/* the depot: a cut-away building on the left, its solid right wall facing the customer */
const DEP = { x0: -1.22, x1: -0.06, zb: -1.3, zf: 0.16, h: 1.04 }
const BEACON = new THREE.Vector3(DEP.x1, DEP.h + 0.16, DEP.zf - 0.08)
const CUSTOMER = { x: 0.42, z: -0.3, h: 1.62 }
/* the tracking page, docked over the customer's right (the output slip's place over the operator's screen) */
const PAGE = { w: 0.27, h: 0.36 }
const PAGE_AT = new THREE.Vector3(0.98, 1.4, -0.2)
const RCP_TX = 64

/** a slip of `tex` that grows out of a slot from its top: k of its length showing */
function growSlip(tex: THREE.Texture, w: number, l: number) {
  const t = tex.clone()
  t.needsUpdate = true
  const geo = new THREE.PlaneGeometry(w, l)
  geo.translate(0, l / 2, 0)
  const m = new THREE.Mesh(geo, basic(t, { side: THREE.DoubleSide, alphaTest: 0.3 }))
  const show = (k: number) => {
    const q = Math.max(0.001, k)
    m.scale.y = q
    t.repeat.set(1, q)
    t.offset.set(0, 1 - q)
    m.visible = k > 0.002
  }
  return { mesh: m, show }
}

/** a map pin: a round head with a white dot over a point (the location, never a word) */
function pinGlyph(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  g.fillStyle = 'rgba(31,46,99,0.18)'
  g.beginPath()
  g.ellipse(x, y + 1, r * 0.55, r * 0.2, 0, 0, TAU)
  g.fill()
  g.fillStyle = color
  g.beginPath()
  g.arc(x, y - r * 1.35, r, Math.PI * 0.8, Math.PI * 0.2)
  g.lineTo(x, y)
  g.closePath()
  g.fill()
  g.fillStyle = '#FFFFFF'
  g.beginPath()
  g.arc(x, y - r * 1.35, r * 0.42, 0, TAU)
  g.fill()
}

/*
 * The tracking page (120 x 160): a slim top bar, a street map, the route from the depot to the house as a dashed line,
 * the part already travelled solid, and ONE pin at the package's current place on it; a four-step progress strip at
 * the foot. `s` is the pin's place along the route, 0..60.
 */
const PG_W = 120
const PG_H = 160
const ROUTE: [number, number][] = [[20, 118], [20, 92], [56, 92], [56, 60], [96, 60], [96, 34]]
function routeAt(k: number): [number, number] {
  const lens = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]))
  let d = clamp01(k) * lens.reduce((a, b) => a + b, 0)
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const u = lens[i] ? Math.min(1, d / lens[i]) : 0
      return [lerp(ROUTE[i][0], ROUTE[i + 1][0], u), lerp(ROUTE[i][1], ROUTE[i + 1][1], u)]
    }
    d -= lens[i]
  }
  return ROUTE[ROUTE.length - 1]
}
function drawTrackPage(g: CanvasRenderingContext2D, s: number) {
  const k = s / 60
  rr(g, 0, 0, PG_W, PG_H, 9, '#FFFFFF')
  /* the top bar */
  rr(g, 0, 0, PG_W, 16, 9, '#1F2E63')
  g.fillRect(0, 9, PG_W, 7)
  for (let i = 0; i < 3; i++) rr(g, 8 + i * 7, 6, 4, 4, 2, i === 0 ? '#7FA4FF' : '#5C6B9E')
  /* the map */
  g.save()
  g.beginPath()
  g.roundRect(6, 22, PG_W - 12, 106, 6)
  g.clip()
  g.fillStyle = '#EAF1E6'
  g.fillRect(6, 22, PG_W - 12, 106)
  const blocks: [number, number, number, number][] = [[10, 26, 36, 26], [34, 100, 18, 24], [66, 26, 20, 26], [66, 68, 46, 18], [10, 64, 38, 20], [70, 96, 42, 28], [100, 26, 12, 26]]
  for (const [x, y, w, h] of blocks) rr(g, x, y, w, h, 3, '#DCE5EF')
  rr(g, 86, 98, 22, 22, 4, '#CFE6C8')
  g.strokeStyle = '#FFFFFF'
  g.lineWidth = 6
  g.lineCap = 'round'
  for (const [a, b, c, d] of [[20, 22, 20, 128], [6, 92, 114, 92], [56, 22, 56, 128], [6, 60, 114, 60], [96, 22, 96, 128]] as const) {
    g.beginPath()
    g.moveTo(a, b)
    g.lineTo(c, d)
    g.stroke()
  }
  /* the route: dashed ahead, solid where the package has been */
  g.lineWidth = 2.4
  g.strokeStyle = '#9FB7F5'
  g.setLineDash([3, 3])
  g.beginPath()
  ROUTE.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
  g.setLineDash([])
  g.strokeStyle = C.brand
  g.lineWidth = 3
  g.beginPath()
  const steps = 40
  for (let i = 0; i <= steps; i++) {
    const [x, y] = routeAt((i / steps) * k)
    if (i) g.lineTo(x, y)
    else g.moveTo(x, y)
  }
  g.stroke()
  /* the depot (a small warehouse) at the start, the house at the end */
  rr(g, 13, 114, 14, 10, 2, '#5C6B9E')
  g.fillStyle = '#5C6B9E'
  g.beginPath()
  g.moveTo(11, 115)
  g.lineTo(20, 108)
  g.lineTo(29, 115)
  g.closePath()
  g.fill()
  rr(g, 90, 30, 12, 10, 2, '#F2B33D')
  g.fillStyle = '#E0752D'
  g.beginPath()
  g.moveTo(88, 31)
  g.lineTo(96, 23)
  g.lineTo(104, 31)
  g.closePath()
  g.fill()
  /* the one thing shown: where the package is now */
  const [px, py] = routeAt(k)
  g.fillStyle = 'rgba(45,99,251,0.18)'
  g.beginPath()
  g.arc(px, py, 9, 0, TAU)
  g.fill()
  pinGlyph(g, px, py, 7, C.brand)
  g.restore()
  /* the progress strip: four steps, the third being walked */
  for (let i = 0; i < 4; i++) rr(g, 10 + i * 26, 138, 22, 5, 2.5, i < 2 ? C.brand : i === 2 ? '#7FA4FF' : '#DCE3F0')
  rr(g, 10, 149, 60, 4, 2, '#DCE3F0')
}

/** the delivery van: a white box van side-on, the company's blue band, wheels, a cab with a window */
function van(scene: THREE.Scene, x: number, z: number) {
  const g = new THREE.Group()
  const white = mat(C.brand, { roughness: 0.35 })
  g.add(box(0.46, 0.4, 0.3, white, [-0.06, 0.32, 0], 0.03))
  g.add(box(0.17, 0.27, 0.29, white, [0.25, 0.255, 0], 0.03))
  const glass = mat('#8FB3F0', { roughness: 0.15, metalness: 0.2 })
  g.add(flat(box(0.1, 0.11, 0.004, glass, [0.27, 0.32, 0.147], 0.01)))
  g.add(flat(box(0.004, 0.11, 0.22, glass, [0.335, 0.32, 0], 0.01)))
  g.add(flat(box(0.47, 0.05, 0.004, mat('#FFFFFF', { roughness: 0.4 }), [-0.06, 0.34, 0.152])))
  g.add(flat(box(0.03, 0.03, 0.004, mat('#FFC94D', { roughness: 0.3, emissive: new THREE.Color('#FFC94D'), emissiveIntensity: 0.4 }), [0.33, 0.2, 0.12])))
  const tyre = mat('#2A2E38', { roughness: 0.7 })
  const hub = mat('#C9D1DE', { roughness: 0.4, metalness: 0.3 })
  for (const wx of [-0.18, 0.22])
    for (const wz of [-0.14, 0.14]) {
      const w = cyl(0.065, 0.065, 0.05, tyre, [wx, 0.065, wz], 24)
      w.rotation.x = Math.PI / 2
      g.add(w)
      const h = cyl(0.03, 0.03, 0.052, hub, [wx, 0.065, wz], 16)
      h.rotation.x = Math.PI / 2
      g.add(h)
    }
  g.position.set(x, 0.03, z)
  scene.add(g)
  return g
}

/** a cardboard parcel with a tape band */
function parcel(w: number, h: number, d: number, seed: number) {
  const r = rng(seed)
  const card = ['#C99A62', '#D4A872', '#BF8F57', '#D9B27F'][Math.floor(r() * 4)]
  const g = new THREE.Group()
  g.add(box(w, h, d, mat(card, { roughness: 0.75 }), [0, h / 2, 0], Math.min(w, h, d) * 0.08))
  g.add(flat(box(w * 0.22, h + 0.002, d + 0.002, mat('#E8D2A8', { roughness: 0.6 }), [0, h / 2, 0])))
  return g
}

/* ------------------------------------------------------------------ T21 everyday: the depot and the tracking page */

function setupT21Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM21E, AT21E, FOV21)
  lights(scene, [0, 1.0, -0.4])
  /* the street: pale sky, a pavement */
  scene.background = new THREE.Color('#EAF2FC')
  scene.add(floorPlane(12, 8, mat('#ffffff', { map: tileTex('#E4E7EC', '#D0D5DD', 2, [12, 8]), roughness: 0.85 }), [0, 0, 1]))
  const sky = canvasTex(64, 64, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 64)
    gr.addColorStop(0, '#BCD5FA')
    gr.addColorStop(1, '#EEF4FC')
    g.fillStyle = gr
    g.fillRect(0, 0, 64, 64)
  })
  scene.add(picture(sky, 12, 4.4, [0, 2.2, -1.75], { transparent: false }))
  scene.add(flat(box(12, 0.08, 0.04, mat('#CBD3DE', { roughness: 0.7 }), [0, 0.04, -1.7])))

  /* ---- the depot: floor, back wall, solid right wall with the company's band ---- */
  const dw = DEP.x1 - DEP.x0
  const dxc = (DEP.x0 + DEP.x1) / 2
  const wallM = mat('#E2E8F2', { roughness: 0.6 })
  const bandM = mat(C.brand, { roughness: 0.45 })
  scene.add(box(dw, 0.03, DEP.zf - DEP.zb, mat('#D3D8E1', { roughness: 0.8 }), [dxc, 0.015, (DEP.zf + DEP.zb) / 2]))
  scene.add(box(dw, DEP.h, 0.06, wallM, [dxc, DEP.h / 2, DEP.zb]))
  scene.add(flat(box(dw, 0.08, 0.008, bandM, [dxc, DEP.h - 0.1, DEP.zb + 0.034])))
  scene.add(box(0.06, DEP.h, DEP.zf - DEP.zb, wallM, [DEP.x1, DEP.h / 2, (DEP.zf + DEP.zb) / 2]))
  scene.add(flat(box(0.008, 0.08, DEP.zf - DEP.zb, bandM, [DEP.x1 + 0.034, DEP.h - 0.1, (DEP.zf + DEP.zb) / 2])))
  scene.add(box(0.08, 0.04, DEP.zf - DEP.zb + 0.02, mat('#2B3F86', { roughness: 0.4 }), [DEP.x1, DEP.h + 0.02, (DEP.zf + DEP.zb) / 2], 0.01))
  scene.add(box(dw + 0.02, 0.04, 0.08, mat('#2B3F86', { roughness: 0.4 }), [dxc, DEP.h + 0.02, DEP.zb], 0.01))

  /* the van, parked at the back, its side to us */
  const vn = van(scene, -0.6, -0.98)
  void vn
  /* the server that runs the depot, in the back corner, its lights blinking */
  const SRV = { x: -1.06, z: -1.08, w: 0.22, h: 0.8, d: 0.26 }
  scene.add(box(SRV.w, SRV.h, SRV.d, mat('#1F2E63', { roughness: 0.32, metalness: 0.2 }), [SRV.x, SRV.h / 2 + 0.03, SRV.z], 0.02))
  const srvLeds: THREE.MeshStandardMaterial[] = []
  for (let u = 0; u < 5; u++) {
    scene.add(flat(box(SRV.w - 0.05, 0.11, 0.01, mat('#2C3E7A', { roughness: 0.4 }), [SRV.x, 0.17 + u * 0.15, SRV.z + SRV.d / 2 + 0.004], 0.008)))
    for (let k = 0; k < 2; k++) {
      const m = glowM(k ? '#7FA4FF' : C.green, '#FFFFFF')
      srvLeds.push(m)
      scene.add(flat(sphere(0.011, m, [SRV.x + SRV.w / 2 - 0.05 - k * 0.032, 0.17 + u * 0.15, SRV.z + SRV.d / 2 + 0.012])))
    }
  }
  /* the conveyor across the middle, parcels riding it toward the van's end */
  const CV = { x0: -1.12, x1: -0.5, z: -0.36, h: 0.26, d: 0.24 }
  const cvw = CV.x1 - CV.x0
  const cvx = (CV.x0 + CV.x1) / 2
  const frameM = mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 })
  scene.add(box(cvw + 0.04, 0.05, CV.d + 0.04, frameM, [cvx, CV.h - 0.035, CV.z], 0.01))
  for (const lx of [CV.x0 + 0.05, CV.x1 - 0.05]) for (const lz of [-1, 1]) scene.add(box(0.035, CV.h - 0.06, 0.035, frameM, [lx, (CV.h - 0.06) / 2, CV.z + lz * (CV.d / 2 - 0.02)]))
  /* the belt: a dark band whose ribs scroll (texture offset, seamless over the loop) */
  const beltTex = canvasTex(64, 16, (g) => {
    g.fillStyle = '#3B4253'
    g.fillRect(0, 0, 64, 16)
    g.fillStyle = '#4D566B'
    for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 16)
  }, [8, 1])
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(cvw, CV.d - 0.02), new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.7 }))
  belt.rotation.x = -Math.PI / 2
  belt.position.set(cvx, CV.h + 0.0, CV.z)
  scene.add(belt)
  for (const sx of [-1, 1]) scene.add(flat(box(cvw + 0.04, 0.03, 0.02, mat('#C9D1DE', { roughness: 0.4, metalness: 0.3 }), [cvx, CV.h + 0.012, CV.z + sx * (CV.d / 2 + 0.01)])))
  const PN = 3
  const riders = Array.from({ length: PN }, (_, i) => {
    const p = parcel(0.13 + (i % 2) * 0.03, 0.09 + ((i + 1) % 3) * 0.025, 0.13, 40 + i)
    scene.add(p)
    return p
  })
  /* ---- the tracking beacon on the wall's front corner: the depot's one way out ---- */
  scene.add(box(0.03, 0.14, 0.03, frameM, [BEACON.x, DEP.h + 0.09, BEACON.z]))
  const beaconM = glowM('#7FA4FF', '#DCE6FF', { roughness: 0.3 })
  scene.add(sphere(0.045, beaconM, [BEACON.x, BEACON.y, BEACON.z]))
  const bglow = halo('rgba(120,160,255,0.85)', 0.36)
  bglow.position.copy(BEACON)
  scene.add(bglow)

  /* ---- the customer with his phone ---- */
  const ub = body(who(CAST_PRESETS.kabir, { name: 'Customer', skinTone: 'medium', outfit: { top: 'tshirt', topColor: '#14B8A6', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#F2F2F5' }, accessories: { watch: true } }), [CUSTOMER.x, 0, CUSTOMER.z], CUSTOMER.h)
  /* the phone in his right hand at his chest (rig px: a little across his body, under the chin), the elbow low */
  const HOLD_PT: Pt = { x: 214, y: 322 }
  const hA = ik2('R', ub.sh, HOLD_PT, false)
  const hB = ik2('R', ub.sh, HOLD_PT, true)
  const HOLD_ARM: Arm = Math.cos(hA.s * DEG) >= Math.cos(hB.s * DEG) ? hA : hB
  const armR = (c: number): Arm => ({ s: HOLD_ARM.s, e: HOLD_ARM.e + 1.5 * Math.sin(c * TAU * (2 / L21)) })
  const page = liveTex(PG_W, PG_H, (g, s) => drawTrackPage(g, s), 4)
  const phone = new THREE.Group()
  phone.add(box(0.078, 0.15, 0.012, mat('#1F2E63', { roughness: 0.3, metalness: 0.2 }), [0, 0, -0.008], 0.012))
  const phoneScreen = picture(page.tex, 0.068, 0.0907, [0, 0.008, 0.0], { transparent: false })
  phone.add(phoneScreen)
  phone.add(flat(box(0.068, 0.03, 0.001, mat('#FFFFFF', { roughness: 0.5 }), [0, -0.054, 0.0])))
  phone.traverse((o) => (o.renderOrder = 5))
  scene.add(phone)
  /* the page, docked over his right: the pin card grows into it on the way */
  const pageCard = new THREE.Group()
  pageCard.add(box(PAGE.w + 0.02, PAGE.h + 0.02, 0.016, mat('#FFFFFF', { roughness: 0.35, emissive: new THREE.Color('#DCE6FF'), emissiveIntensity: 0.3, transparent: true }), [0, 0, -0.012], 0.014))
  const pageFace = picture(page.tex, PAGE.w, PAGE.h, [0, 0, 0.0], { transparent: true })
  pageCard.add(pageFace)
  pageCard.traverse((o) => (o.renderOrder = 6))
  scene.add(pageCard)
  const pglow = halo('rgba(91,136,255,0.9)', 0.6)
  scene.add(pglow)

  const HB = devHold(HOLD21)
  const lookDown = (p: Pose, w: number) => lookAt(p, -0.15, w, 0.9)
  const me = person({
    config: ub.cfg,
    seed: 2452,
    faces: [[0, 'neutral'], [0.4, 'listening'], [3.0, 'happy'], [5.6, 'listening'], [6.2, 'happy'], [7.6, 'neutral']],
    loop: L21,
    height: ub.h,
    frames: F21,
    redraw,
    holdT: HB,
    pose: (p, c) => {
      setArms(p, { s: 4, e: 8 }, armR(c))
      grip(p, 'R', 1)
      /* eyes on the phone; up to the pin as it comes across, on the page while he reads; a small nod */
      const up = hold(c, T21.print[0], T21.print[0] + 0.35, T21.read[2], T21.read[3])
      lookDown(p, 1 - up)
      const follow = seg(c, T21.give[0], T21.give[1])
      lookAt(p, lerp(-0.7, 0.85, follow), up, lerp(-0.25, -0.15, follow))
      const n = hold(c, 5.6, 5.7, 6.2, 6.3)
      to(p, 'headNod', -0.05 + 0.12 * Math.sin(((c - 5.6) / 0.7) * TAU * 2), n)
    },
  })
  me.object.position.copy(ub.root)
  scene.add(me.object)
  const front = frontArms(scene, me, ub, camera, 't21p', 0.4, 30)
  const clk = slideClock('S24T21', scene, HB, [me])

  /* the pin card: starts as a small card at the beacon, grows as it rises out, then flies over to the page */
  const BORN = BEACON.clone().add(new THREE.Vector3(0, 0.2, 0.02))
  const hw = new THREE.Vector3()
  const beltOff = { v: 0 }
  return (t: number) => {
    const c = mod(clk.time(t), L21)
    const cq = frameT(c, L21, F21)
    me.update(c, camera)
    /* the phone in his hand: its lower half behind his fingers, the screen to us */
    rigToWorld(handPt('R', ub.sh, armR(cq)), ub.h, ub.root, camera, hw)
    towardCamera(hw, camera, 0.2)
    phone.position.set(hw.x - 0.004, hw.y + 0.045, hw.z)
    phone.quaternion.copy(camera.quaternion)
    front(null, armR(cq))
    /* the depot keeps working the whole loop: the belt scrolls and parcels ride (seamless over 9 s) */
    const run = c / L21
    beltOff.v = run * 8
    beltTex.offset.x = beltOff.v % 1
    riders.forEach((p, i) => {
      const u = mod(run + i / PN, 1)
      const x = lerp(CV.x1 - 0.04, CV.x0 + 0.06, u)
      const s = Math.max(0.001, Math.min(seg(u, 0, 0.08), 1 - seg(u, 0.9, 1)))
      p.position.set(x, CV.h + 0.005, CV.z)
      p.scale.setScalar(s)
    })
    /* the look-up: the server's lights run while he refreshes; otherwise a quiet blink */
    srvLeds.forEach((m, k) => {
      const a = T21.key[0] + 0.1 + ((srvLeds.length - 1 - k) / srvLeds.length) * (T21.key[1] - T21.key[0] - 0.2)
      m.emissiveIntensity = 0.6 + 0.35 * Math.max(0, Math.sin(c * 4 + k * 1.9)) + 1.6 * hold(c, a, a + 0.1, a + 0.3, a + 0.5)
    })
    const out = hold(c, T21.print[0] - 0.1, T21.print[0], T21.print[1], T21.print[1] + 0.25)
    beaconM.emissiveIntensity = 0.5 + 1.4 * out
    bglow.quaternion.copy(camera.quaternion)
    setOp(bglow, 0.35 + 0.5 * out)
    /* the pin card: born small at the beacon, across to the dock, read, then folded back into the phone */
    const born = seg(c, T21.print[0], T21.print[1])
    const k = seg(c, T21.give[0], T21.give[1])
    const clear = seg(c, T21.bag[0], T21.bag[2])
    const live = c >= T21.print[0] && c < T21.bag[2] + 0.05
    pageCard.visible = live && born > 0.01
    pageCard.position.lerpVectors(BORN, PAGE_AT, k)
    /* a flat-topped arc, well over his head (the card small while it travels, full size as it docks) */
    pageCard.position.y += Math.pow(Math.sin(k * Math.PI), 0.6) * 0.46 + 0.008 * Math.sin(c * TAU * 0.6) * k * (1 - clear)
    pageCard.position.lerp(phone.position, clear)
    pageCard.quaternion.copy(camera.quaternion)
    const sc = lerp(0.42 * born, 1, k * k) * (1 - clear) + 0.18 * clear
    pageCard.scale.setScalar(Math.max(0.001, sc))
    pageCard.children.forEach((o) => setOp(o as THREE.Mesh, Math.min(1, (1 - clear) * 1.6)))
    pglow.position.copy(pageCard.position).add(new THREE.Vector3(0, 0, -0.03))
    pglow.quaternion.copy(camera.quaternion)
    pglow.scale.setScalar(Math.max(0.001, sc))
    setOp(pglow, pageCard.visible ? 0.5 * (1 - clear) * (0.85 + 0.15 * Math.sin(c * TAU)) : 0)
    /* the pin moves along the route while he reads (and slides back while the page is folded away) */
    const pin = 0.3 + 0.32 * seg(c, T21.read[1], T21.read[2]) - 0.32 * seg(c, T21.bag[2], L21 - 0.2)
    page.paint(Math.round(pin * 60))
  }
}

/* ------------------------------------------------------------------ a typist at a laptop (Session 22 h.tsx `typistDesk`) */

/*
 * The 2D rig faces the camera and cannot foreshorten, so a typist stands at the LEFT end of a desk, the laptop ON the
 * desk top at the typist's front-right, turned side-on with its screen toward the typist, at elbow height; both hands
 * land on the keys by IK in the picture plane, fingers curled, a small alternating tap; the shoulders slide a little
 * toward the desk (`twist`) and the head turns to the screen. The forearms and hands are drawn again in front of the
 * laptop (`frontArms`).
 */
const TWIST = 8
const TYPE_L: Arm = { s: -12, e: 66 }
const TYPE_R: Arm = { s: 6, e: -80 }
/* the same typist mirrored (a keypad at the LEFT hand): the rig's angles are the same for both sides, so the arms swap */
const KEY_L: Arm = TYPE_R
const KEY_R: Arm = TYPE_L
const handAt = (side: 'L' | 'R', sh: number, a: Arm, twist = 0): Pt => {
  const p = handPt(side, sh, a)
  return { x: p.x + twist, y: p.y }
}
function typingHand(p: Pose, side: 'L' | 'R', w: number, tap: number) {
  to(p, `f${side}1` as keyof Pose, 0.42 + 0.25 * tap, w)
  to(p, `f${side}2` as keyof Pose, 0.5 - 0.2 * tap, w)
  to(p, `f${side}3` as keyof Pose, 0.55, w)
  to(p, `f${side}4` as keyof Pose, 0.6, w)
  to(p, `t${side}` as keyof Pose, 0.45, w)
  to(p, `spread${side}` as keyof Pose, 0.15, w)
  to(p, `palm${side}` as keyof Pose, 0.05, w)
}
function table(scene: THREE.Scene, x: number, z: number, w: number, d: number, h: number, top: string, leg: string) {
  scene.add(box(w, 0.045, d, mat(top, { roughness: 0.45 }), [x, h - 0.022, z], 0.012))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) scene.add(box(0.04, h - 0.045, 0.04, mat(leg, { roughness: 0.55 }), [x + sx * (w / 2 - 0.05), (h - 0.045) / 2, z + sz * (d / 2 - 0.05)]))
}
const laptopScreenTex = () =>
  canvasTex(120, 76, (g) => {
    rr(g, 0, 0, 120, 76, 4, '#1F2E63')
    const rows = [[10, 50, '#7FA4FF'], [18, 64, '#C9D6F2'], [18, 40, '#5EDB8E'], [10, 70, '#7FA4FF'], [18, 46, '#C9D6F2'], [10, 30, '#7FA4FF']] as const
    rows.forEach(([x, w, col], k) => rr(g, x, 8 + k * 11, w, 5, 2.5, col))
  })
function laptop(scene: THREE.Scene, x: number, y: number, z: number, rotY: number, screenTex: THREE.Texture) {
  const g = new THREE.Group()
  const bodyM = mat('#C9D1DE', { metalness: 0.4, roughness: 0.35 })
  g.add(box(0.36, 0.016, 0.24, bodyM, [0, 0.008, 0], 0.006))
  g.add(flat(box(0.3, 0.003, 0.14, mat('#5C6678', { roughness: 0.6 }), [0, 0.0175, 0.03])))
  const lid = new THREE.Group()
  lid.add(box(0.36, 0.23, 0.012, bodyM, [0, 0.115, 0], 0.006))
  lid.add(picture(screenTex, 0.33, 0.2, [0, 0.118, 0.0075], { transparent: false }))
  lid.position.set(0, 0.016, -0.115)
  lid.rotation.x = -0.28
  g.add(lid)
  g.position.set(x, y, z)
  g.rotation.y = rotY
  scene.add(g)
  return { g, lid }
}
function typistDesk(scene: THREE.Scene, b: Body, camera: THREE.Camera, o: { top: string; leg: string; screen: THREE.Texture; key: string; deskW?: number; armL?: Arm; armR?: Arm; twist?: number; shiftX?: number; dropY?: number }) {
  const AL = o.armL ?? TYPE_L
  const AR = o.armR ?? TYPE_R
  const TW = o.twist ?? TWIST
  const tapOf = (c: number, side: 0 | 1) => Math.max(0, Math.sin(c * 26 + side * Math.PI))
  const arms = (c: number, typing: number): [Arm, Arm] => {
    const tl = tapOf(c, 0) * typing
    const tr = tapOf(c, 1) * typing
    return [{ s: AL.s, e: AL.e + 4 * tl }, { s: AR.s, e: AR.e - 4 * tr }]
  }
  const hL = rigToWorld(handAt('L', b.sh, AL, TW), b.h, b.root, camera, new THREE.Vector3())
  const hR = rigToWorld(handAt('R', b.sh, AR, TW), b.h, b.root, camera, new THREE.Vector3())
  const mid = hL.clone().add(hR).multiplyScalar(0.5)
  towardCamera(mid, camera, 0.16)
  const rotY = -Math.PI / 2 + 1.0
  const kb = new THREE.Vector3(0, 0.022, 0.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
  const deskH = mid.y - 0.035 - (o.dropY ?? 0)
  const lapX = mid.x - kb.x + (o.shiftX ?? 0)
  const lapZ = mid.z - kb.z
  const DW = o.deskW ?? 0.56
  table(scene, lapX + DW / 2 - 0.2, lapZ - 0.04, DW, 0.46, deskH, o.top, o.leg)
  const lap = laptop(scene, lapX, deskH, lapZ, rotY, o.screen)
  lap.g.updateMatrixWorld(true)
  const pose = (p: Pose, c: number, typing: number, on = 1) => {
    const [l, r] = arms(c, typing)
    setArms(p, mixArm(REST, l, on), mixArm(REST, r, on))
    p.twist += TW * on
    typingHand(p, 'L', on, tapOf(c, 0) * typing)
    typingHand(p, 'R', on, tapOf(c, 1) * typing)
    to(p, 'headTurn', 0.42, on)
    to(p, 'lookX', 0.85, on)
    to(p, 'headNod', 0.22, on)
    to(p, 'lookY', 0.55, on)
  }
  return { lap, deskH, arms, pose, twist: TW, front: (sp: Sprite) => frontArms(scene, sp, b, camera, o.key, 0.34) }
}

/* ------------------------------------------------------------------ T21 concept: one output slip from a large configuration */

/* the slip on the operator's screen, the whole configuration standing where it was */
const HOLD21C = 5.2
function setupT21Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  /* centred on the stack and the operator's desk */
  setCam(camera, CAM21, AT21, FOV21)
  lights(scene, [0, 1.0, -0.4])
  office(scene, true)
  /* the configuration: a tall stack of resource cards on a base (the till, the ledger and the shelves' place) */
  const TW = { x: -0.5, z: -0.3, w: 0.66, d: 0.44, n: 10, y0: 0.2, dy: 0.13, t: 0.07 }
  scene.add(box(TW.w + 0.12, 0.12, TW.d + 0.12, mat('#1F2E63', { roughness: 0.35, metalness: 0.2 }), [TW.x, 0.06, TW.z], 0.02))
  const cols = [C.teal, C.violet, C.gold, C.brand, C.pink]
  const strips: THREE.MeshStandardMaterial[] = []
  for (let k = 0; k < TW.n; k++) {
    const y = TW.y0 + k * TW.dy + TW.t / 2
    const col = cols[k % cols.length]
    scene.add(box(TW.w, TW.t, TW.d, mat('#FFFFFF', { roughness: 0.35, emissive: new THREE.Color('#E3ECFC'), emissiveIntensity: 0.2 }), [TW.x, y, TW.z], 0.012))
    const ft = canvasTex(132, 14, (g) => {
      rr(g, 0, 0, 132, 14, 3, '#FFFFFF')
      rr(g, 4, 3, 8, 8, 2, col)
      const r = rng(k + 3)
      let x = 18
      while (x < 120) {
        const w = 8 + r() * 22
        rr(g, x, 5, Math.min(w, 124 - x), 4, 2, '#C9D5EC')
        x += w + 5
      }
    })
    scene.add(picture(ft, TW.w - 0.02, TW.t - 0.012, [TW.x, y, TW.z + TW.d / 2 + 0.002], { transparent: false }))
    /* its glow strip along the top edge: it lights as the configuration is applied */
    const sm2 = glowM('#7FA4FF', '#DCE6FF')
    strips.push(sm2)
    scene.add(flat(box(TW.w - 0.04, 0.008, 0.01, sm2, [TW.x, y + TW.t / 2 + 0.002, TW.z + TW.d / 2 - 0.004])))
  }
  /* spines at the back corners holding the stack */
  for (const sx of [-1, 1]) scene.add(box(0.03, TW.n * TW.dy + 0.06, 0.03, mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 }), [TW.x + sx * (TW.w / 2 - 0.03), TW.y0 + (TW.n * TW.dy) / 2, TW.z - TW.d / 2 + 0.03]))
  const tglow = halo('rgba(120,160,255,0.6)', 1.8)
  tglow.position.set(TW.x, TW.y0 + (TW.n * TW.dy) / 2, TW.z - 0.3)
  scene.add(tglow)
  /* the output slot on the stack's right face, its mouth lit while it prints */
  const SLOT = new THREE.Vector3(TW.x + TW.w / 2, 0.98, TW.z + 0.08)
  scene.add(box(0.03, 0.05, 0.16, mat('#1F2E63', { roughness: 0.4 }), [SLOT.x + 0.012, SLOT.y, SLOT.z], 0.008))
  const mouthM = glowM('#7FA4FF', '#2B3F86')
  scene.add(flat(box(0.006, 0.012, 0.12, mouthM, [SLOT.x + 0.028, SLOT.y, SLOT.z])))
  /* the output slip: the receipt's look, grown out sideways from the slot */
  const otex = canvasTex(RCP_TX, 60, (g) => {
    rr(g, 0, 0, RCP_TX, 60, 6, '#7FA4FF')
    rr(g, 1.5, 1.5, RCP_TX - 3, 57, 5, '#FFFFFF')
    pinGlyph(g, 15, 26, 6, C.brand)
    rr(g, 28, 14, 26, 5, 2.5, '#9FB2D8')
    rr(g, 8, 34, 48, 16, 4, C.brand)
    rr(g, 14, 40, 30, 4, 2, 'rgba(255,255,255,0.92)')
  })
  const SL = { w: 0.23, l: 0.22 }
  const grow = growSlip(otex, SL.w, SL.l)
  grow.mesh.rotation.z = -Math.PI / 2
  grow.mesh.position.copy(SLOT).add(new THREE.Vector3(0.03, 0, 0))
  scene.add(grow.mesh)
  const flying = new THREE.Mesh(new THREE.PlaneGeometry(SL.l, SL.w), basic(otex, { side: THREE.DoubleSide }))
  flying.renderOrder = 6
  scene.add(flying)
  const fglow = halo('rgba(91,136,255,0.9)', 0.42)
  scene.add(fglow)

  /* the operator at a laptop (the customer's place) */
  const ob = body(who(CAST_PRESETS.ananya, { name: 'Operator', skinTone: 'wheatish', hair: { style: 'bun', color: 'black' }, outfit: { top: 'hoodie', topColor: '#2D63FB', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#F2F2F5' }, accessories: { earrings: true, watch: true } }), [0.5, 0, -0.5], 1.64)
  /*
   * Her arms (review 2026-11-30, twice): the approved Session 22 typist (`typistDesk`, TYPE_L / TYPE_R, twist 8), the
   * rig's own arm lengths, no IK. Two small changes keep her near hand off her far elbow (they touched at 36 rig px):
   * the far upper arm hangs 4 degrees nearer her side and the near forearm dips 10 degrees, which leaves ~45 px between
   * them in every frame of the tap. The keyboard is placed under the two hands, at her elbow height.
   */
  const OPS_L: Arm = { s: TYPE_L.s - 6, e: TYPE_L.e - 20 }
  const OPS_R: Arm = { s: TYPE_R.s - 4, e: TYPE_R.e - 4 }
  const ty = typistDesk(scene, ob, camera, { top: '#FFFFFF', leg: '#8E98AA', screen: laptopScreenTex(), key: 't21o', deskW: 0.6, armL: OPS_L, armR: OPS_R, twist: TWIST, dropY: 0.015 })
  /* the slip comes to rest just over her screen, facing the room; at the loop's end it goes into the screen */
  ty.lap.lid.updateMatrixWorld(true)
  const SCREEN = ty.lap.lid.localToWorld(new THREE.Vector3(0, 0.118, 0.01))
  const DOCK = SCREEN.clone().add(new THREE.Vector3(0.02, 0.27, 0.06))
  const typing = (c: number) => hold(c, T21.key[0] - 0.2, T21.key[0], T21.key[1], T21.key[1] + 0.2)
  const HB = devHold(HOLD21C)
  const me = person({
    config: ob.cfg,
    seed: 2433,
    faces: [[0, 'neutral'], [0.4, 'thinking'], [1.8, 'neutral'], [4.3, 'happy'], [5.6, 'thinking'], [6.2, 'happy'], [7.6, 'neutral']],
    loop: L21,
    height: ob.h,
    frames: F21,
    redraw,
    holdT: HB,
    pose: (p, c) => {
      ty.pose(p, c, typing(c))
      /* she watches the slip come out and across, then reads it on her screen */
      const watch = hold(c, T21.print[0], T21.print[0] + 0.3, T21.give[1] - 0.2, T21.give[1] + 0.2)
      to(p, 'headTurn', -0.45, watch)
      to(p, 'lookX', -0.9, watch)
      to(p, 'lookY', 0.1, watch)
      to(p, 'headNod', 0.05, watch)
      /* the slip over her screen: eyes up to it while she reads, then a small nod */
      const rd = hold(c, T21.read[0], T21.read[1], T21.read[2], T21.read[3])
      to(p, 'lookY', -0.35, rd)
      to(p, 'headNod', 0.0, rd)
      const n = hold(c, 5.6, 5.7, 6.2, 6.3)
      to(p, 'headNod', 0.1 + 0.12 * Math.sin(((c - 5.6) / 0.7) * TAU * 2), n)
    },
  })
  me.object.position.copy(ob.root)
  scene.add(me.object)
  const front = ty.front(me)
  const clk = slideClock('S24T21', scene, HB, [me])
  const from = SLOT.clone().add(new THREE.Vector3(0.03 + SL.l / 2, 0, 0))
  const flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0))
  return (t: number) => {
    const c = mod(clk.time(t), L21)
    const cq = frameT(c, L21, F21)
    me.update(c, camera)
    const [al, ar] = ty.arms(cq, typing(cq))
    front(al, ar, undefined, ty.twist)
    /* the apply: each card's strip lights in turn, top to bottom */
    strips.forEach((m, k) => {
      const a = T21.key[0] + 0.1 + ((TW.n - 1 - k) / TW.n) * (T21.key[1] - T21.key[0])
      m.emissiveIntensity = 1.6 * hold(c, a, a + 0.12, a + 0.35, a + 0.6)
    })
    mouthM.emissiveIntensity = 1.4 * hold(c, T21.print[0] - 0.1, T21.print[0], T21.print[1], T21.print[1] + 0.2)
    /* the slip: grows from the slot, then glides across and docks on her screen, then clears */
    const printing = c < T21.give[0]
    grow.show(printing ? seg(c, T21.print[0], T21.print[1]) : 0)
    const k = seg(c, T21.give[0], T21.give[1])
    const clear = 1 - seg(c, T21.bag[0], T21.bag[2])
    flying.visible = !printing && clear > 0.01
    flying.position.lerpVectors(from, DOCK, k)
    /* high over her head on its way (never across her face) */
    /* a flat-topped arc that clears her bun, the slip a little smaller mid-flight (full size at both ends) */
    flying.position.y += Math.pow(Math.sin(k * Math.PI), 0.6) * 0.76 + 0.01 * Math.sin(c * TAU * 0.6) * k
    flying.position.lerp(SCREEN, 1 - clear)
    flying.quaternion.copy(flatQ)
    flying.scale.setScalar(Math.max(0.001, (0.25 + 0.75 * clear) * (1 - 0.3 * Math.sin(k * Math.PI))))
    setOp(flying, Math.min(1, clear * 1.5))
    fglow.position.copy(flying.position)
    fglow.quaternion.copy(camera.quaternion)
    setOp(fglow, flying.visible ? 0.55 * clear * (0.8 + 0.2 * Math.sin(c * TAU)) : 0)
    tglow.quaternion.copy(camera.quaternion)
    setOp(tglow, 0.35 + 0.25 * hold(c, T21.key[0], T21.key[0] + 0.3, T21.key[1], T21.key[1] + 0.3))
  }
}

/* ------------------------------------------------------------------ exports */

type Fig = { step?: number }
const card = (id: string, setup: (k: StageKit) => Update, holdT: number) => {
  const F = ({ step = 0 }: Fig) => (
    <ClockCard id={id}>
      <ThreeStage w={W} h={H} step={step} holdT={holdT} setup={setup} />
    </ClockCard>
  )
  return F as unknown as (p: Record<string, unknown>) => ReactNode
}

export const figures: Record<string, (p: Record<string, unknown>) => ReactNode> = {
  I_T18Everyday: card('S24T18', setupT18Everyday, devHold(HOLD18)),
  I_T18Concept: card('S24T18', setupT18Concept, devHold(HOLD18C)),
  I_T20Everyday: card('S24T20', setupT20Everyday, devHold(HOLD20)),
  I_T20Concept: card('S24T20', setupT20Concept, devHold(HOLD20C)),
  I_T21Everyday: card('S24T21', setupT21Everyday, devHold(HOLD21)),
  I_T21Concept: card('S24T21', setupT21Concept, devHold(HOLD21C)),
}
export const css = ''
