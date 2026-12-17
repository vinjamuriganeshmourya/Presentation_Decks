import { useEffect, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { castSprite, ThreeStage, mat, mesh, CAST_IDLE, CAST_PRESETS, castClip, type CharacterConfig, type Pose, type StageKit, type Timeline, type Update } from '@/engine/three-stage'
import { buildSkin } from '@/decks/figures/cast/skins/config'
import type { Skin } from '@/decks/figures/cast/skins/types'
import { useHeld } from '@/engine/figkit'

/**
 * BUILDER I · SESSION 23 (CI/CD Pipelines in Practice) ANALOGIES, real-time 3D on the engine's `@/engine/three-stage`,
 * built the way Session 24's i.tsx is (its helpers are copied below): a perspective camera on a real place; people are
 * Character Lab characters from `castSprite` (role clothing by `dress`, `adaptive` frames, no idle breathing),
 * expressions keyed to the action; NO TEXT on either card; ONE wall-clock loop per slide shared by both cards beat for
 * beat; each loop ends in the state it starts in; held frames (`?still`, thumbnails) draw the telling moment.
 * Slides 30 (T15-AN), 36 (T17-AN), 45 (T20-AN): each section's header maps the TR analogy part for part.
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
  frontM.customProgramCacheKey = () => 's23i-front-' + key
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

/* ================================================================== shared props of the three slides */

/** a security officer's peaked cap, head-local (skull centre 0,0) */
const CAP = (
  <g data-part="cap">
    <path d="M -60 -44 C -66 -100 66 -100 60 -44 Z" fill="#1F2E63" stroke="#141E44" strokeWidth={3} />
    <rect x={-61} y={-56} width={122} height={15} rx={4} fill="#141E44" />
    <path d="M -60 -44 L 60 -44 L 54 -33 C 28 -18 -28 -18 -54 -33 Z" fill="#10152B" />
    <path d="M 0 -84 L 9 -76 L 6 -64 L -6 -64 L -9 -76 Z" fill="#F2B33D" stroke="#C98E1E" strokeWidth={2} />
  </g>
)
/** the shield badge and shoulder boards of the officer's shirt, body frame 400 x 600 */
const BADGE = (
  <g data-part="badge">
    <path d="M 160 286 L 178 280 L 196 286 L 194 306 C 192 318 184 324 178 328 C 172 324 164 318 162 306 Z" fill="#F2B33D" stroke="#C98E1E" strokeWidth={2.5} />
    <circle cx={178} cy={302} r={5} fill="#C98E1E" />
    <rect x={136} y={208} width={40} height={10} rx={4} fill="#141E44" />
    <rect x={224} y={208} width={40} height={10} rx={4} fill="#141E44" />
  </g>
)
const guardDress = (k: Skin): Skin => ({ ...k, hairFront: <>{k.hairFront}{CAP}</>, top: <>{k.top}{BADGE}</> })

const ORANGE3 = '#FF8A3D'
const fade = (o: THREE.Object3D, op: number) => {
  o.visible = op > 0.01
  o.traverse((n) => {
    const m = (n as THREE.Mesh).material as THREE.Material & { opacity: number; userData: { base?: number } }
    if (!m || Array.isArray(m)) return
    if (m.userData.base === undefined) {
      m.userData.base = m.opacity
      m.transparent = true
    }
    m.opacity = m.userData.base * op
  })
}
/** materials are shared between props by default: give a prop its own so it can fade alone */
const own = (o: THREE.Object3D) => {
  o.traverse((n) => {
    const m = n as THREE.Mesh
    if (m.material && !Array.isArray(m.material)) m.material = (m.material as THREE.Material).clone()
  })
  return o
}

/* ================================================================== T15 · the security guard / dependency & image scanning */

/*
 * SLIDE 30 · T15-AN (TR 15): "A security guard checks every item entering a building against a list of prohibited
 * items before allowing it inside: just as dependency and image scanning check software components for known
 * vulnerabilities before deployment."
 *
 *   part                everyday: the building's entrance check        concept: the pipeline's scan
 *   the items           a suitcase, a backpack, a gas canister, a box  a package, a container, a library, a layer stack
 *   the check point     the walk-through scanner arch                  the scan gate on the belt
 *   the list            the poster of prohibited items on the wall     the board of known flaws on its stand
 *   the guard           the officer at his desk, pointing at the list  (the gate itself)
 *   stopped             the canister is held, pushed into the tray     the flawed library is held, pushed into quarantine
 *   allowed inside      the rest roll on through the inner door        the rest roll on to the deploy platform
 *
 *   one belt clock (8 s): items cross the arch at 0.9, 2.6, 4.4 (scan light blue); the canister/library reaches the
 *   arch at 6.2 (orange), stops at 7.0 (the belt pauses 7.0-7.9), the guard points at its row on the list 6.5-7.5,
 *   the paddle pushes it into the tray 7.15-7.85; it sinks away 1.0-1.6 of the next loop.
 */

const L15 = 8
const F15 = 96
const HOLD15 = 7.25
const HOLD15C = 7.25
const BELT = { xs: -1.75, len: 2.8, y: 0.72, z: 0.3, d: 0.5 }
const V15 = 0.55
const ARCH_X = -0.3
const PAUSE = [7.0, 7.9] as const
const BTOT = V15 * (L15 - (PAUSE[1] - PAUSE[0]))
const DSP = BTOT / 4
const D_STOP = V15 * PAUSE[0] - 2 * DSP
const STOP_X = BELT.xs + D_STOP
const T15 = { alert: [6.15, 6.35, 7.75, 7.95] as const, point: [6.45, 6.8, 7.35, 7.7] as const, push: [7.15, 7.5] as const, drop: [7.5, 7.85] as const, sink: [1.0, 1.6] as const }
/** belt distance run since the loop began (it stands still while the flagged item is held) */
const beltB = (c: number) => (c < PAUSE[0] ? V15 * c : c < PAUSE[1] ? V15 * PAUSE[0] : V15 * (c - (PAUSE[1] - PAUSE[0])))
const itemD = (c: number, k: number) => mod(beltB(c) - k * DSP, BTOT)
/** the scan light: 0 idle, blue when a good item crosses the arch, orange for the flagged one */
const scanBlue = (c: number) => {
  let v = 0
  for (const k of [0, 1, 3]) {
    const d = itemD(c, k) - (ARCH_X - BELT.xs)
    v = Math.max(v, clamp01(1 - Math.abs(d) / 0.22))
  }
  return v
}
const scanOrange = (c: number) => hold(c, T15.alert[0], T15.alert[1], T15.alert[2], T15.alert[3])

const CAM15: V3 = [0.1, 2.05, 4.4]
const AT15: V3 = [0.0, 0.86, -0.3]
const FOV15 = 33
const WALL15 = -1.4
const GUARD = { x: 0.6, z: -0.72, h: 1.78 }
const POD = { x: 0.6, z: -0.36, w: 0.62, d: 0.32, h: 1.0 }
const LIST = { x: 1.2, y: 1.48, w: 0.5, h: 0.66 }
const BIN = { x: STOP_X, z: 0.98, w: 0.5, d: 0.42, h: 0.36 }

/** the list: three rows, each a drawn silhouette and a cross; the row of the stopped item lights orange */
const LW = 150
const LH = 200
function drawList(g: CanvasRenderingContext2D, lit: number, concept: boolean) {
  rr(g, 0, 0, LW, LH, 10, concept ? '#1F2E63' : '#FFFFFF')
  rr(g, 0, 0, LW, 30, 10, concept ? '#2D63FB' : '#E2502F')
  g.fillStyle = concept ? '#2D63FB' : '#E2502F'
  g.fillRect(0, 16, LW, 14)
  /* a stop mark in the header, never a word */
  g.strokeStyle = '#FFFFFF'
  g.lineWidth = 3.5
  g.beginPath()
  g.arc(LW / 2, 15, 8.5, 0, TAU)
  g.moveTo(LW / 2 - 6, 21)
  g.lineTo(LW / 2 + 6, 9)
  g.stroke()
  for (let r = 0; r < 3; r++) {
    const y = 40 + r * 52
    const on = lit > 0 && r === 0
    rr(g, 8, y, LW - 16, 44, 8, on ? 'rgba(255,138,61,0.28)' : concept ? '#2A3B78' : '#F2F5FB')
    if (on) {
      g.strokeStyle = ORANGE3
      g.lineWidth = 3
      g.beginPath()
      g.roundRect(8, y, LW - 16, 44, 8)
      g.stroke()
    }
    const cx = 40
    const cy = y + 22
    if (concept) {
      /* a block, and on the block the flaw it carries (a bug) */
      const col = ['#8B5CF6', '#14B8A6', '#F2B33D'][r]
      rr(g, cx - 16, cy - 16, 32, 32, 6, col)
      g.fillStyle = '#FF8A3D'
      g.beginPath()
      g.ellipse(cx, cy + 1, 6, 8, 0, 0, TAU)
      g.fill()
      g.strokeStyle = '#FF8A3D'
      g.lineWidth = 2
      for (const s of [-1, 1]) {
        g.beginPath()
        g.moveTo(cx + s * 5, cy - 3)
        g.lineTo(cx + s * 11, cy - 7)
        g.moveTo(cx + s * 6, cy + 3)
        g.lineTo(cx + s * 12, cy + 4)
        g.stroke()
      }
    } else if (r === 0) {
      /* a gas canister */
      rr(g, cx - 10, cy - 12, 20, 28, 6, '#E2502F')
      rr(g, cx - 4, cy - 19, 8, 8, 2, '#5B6575')
    } else if (r === 1) {
      /* a bottle of liquid */
      rr(g, cx - 8, cy - 8, 16, 24, 5, '#3EA6E8')
      rr(g, cx - 4, cy - 18, 8, 11, 2, '#3EA6E8')
    } else {
      /* scissors */
      g.strokeStyle = '#5B6575'
      g.lineWidth = 3.5
      g.beginPath()
      g.moveTo(cx - 10, cy - 14)
      g.lineTo(cx + 8, cy + 10)
      g.moveTo(cx + 10, cy - 14)
      g.lineTo(cx - 8, cy + 10)
      g.stroke()
      for (const s of [-1, 1]) {
        g.beginPath()
        g.arc(cx + s * 9, cy + 13, 5, 0, TAU)
        g.stroke()
      }
    }
    /* the cross: not allowed */
    const kx = LW - 38
    g.strokeStyle = on ? ORANGE3 : concept ? '#9DB4F5' : '#E2502F'
    g.lineWidth = 4.5
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(kx - 9, cy - 9)
    g.lineTo(kx + 9, cy + 9)
    g.moveTo(kx + 9, cy - 9)
    g.lineTo(kx - 9, cy + 9)
    g.stroke()
  }
}

/** the four items on the belt; [2] is the one the list forbids */
function items15(concept: boolean): THREE.Group[] {
  const out: THREE.Group[] = []
  const g0 = new THREE.Group()
  const g1 = new THREE.Group()
  const g2 = new THREE.Group()
  const g3 = new THREE.Group()
  if (!concept) {
    /* a hard suitcase */
    g0.add(box(0.4, 0.26, 0.26, mat('#2B3F86', { roughness: 0.35 }), [0, 0.13, 0], 0.04))
    for (const x of [-0.1, 0.1]) g0.add(flat(box(0.02, 0.27, 0.27, mat('#22346E'), [x, 0.13, 0])))
    g0.add(box(0.14, 0.04, 0.04, mat('#1B1F2E'), [0, 0.29, 0], 0.015))
    /* a backpack */
    g1.add(box(0.3, 0.34, 0.2, mat('#14B8A6', { roughness: 0.7 }), [0, 0.17, 0], 0.07))
    g1.add(box(0.22, 0.14, 0.06, mat('#0F9488', { roughness: 0.7 }), [0, 0.12, 0.11], 0.03))
    g1.add(flat(box(0.12, 0.03, 0.03, mat('#0B6F66'), [0, 0.355, 0], 0.01)))
    /* a gas canister */
    g2.add(cyl(0.1, 0.1, 0.3, mat('#E2502F', { roughness: 0.3, metalness: 0.2 }), [0, 0.15, 0]))
    const dome = sphere(0.1, mat('#E2502F', { roughness: 0.3, metalness: 0.2 }), [0, 0.3, 0])
    dome.scale.set(1, 0.4, 1)
    g2.add(dome)
    g2.add(cyl(0.035, 0.04, 0.08, mat('#5B6575', { metalness: 0.5, roughness: 0.3 }), [0, 0.36, 0]))
    g2.add(box(0.1, 0.03, 0.03, mat('#1B1F2E'), [0, 0.41, 0], 0.01))
    /* a parcel */
    g3.add(box(0.36, 0.24, 0.26, mat('#C99A63', { roughness: 0.85 }), [0, 0.12, 0], 0.015))
    g3.add(flat(box(0.37, 0.025, 0.08, mat('#E3C08E', { roughness: 0.7 }), [0, 0.24, 0])))
  } else {
    /* a package */
    g0.add(box(0.32, 0.3, 0.3, mat('#2D63FB', { roughness: 0.3 }), [0, 0.15, 0], 0.05))
    g0.add(flat(box(0.33, 0.04, 0.31, mat('#1F4FD8', { roughness: 0.3 }), [0, 0.22, 0], 0.01)))
    /* a container */
    g1.add(box(0.42, 0.24, 0.24, mat('#14B8A6', { roughness: 0.35, metalness: 0.2 }), [0, 0.12, 0], 0.02))
    for (let i = 0; i < 6; i++) g1.add(flat(box(0.015, 0.2, 0.25, mat('#0F9488'), [-0.17 + i * 0.068, 0.12, 0])))
    /* a library with a known flaw: a violet block carrying a bug on its face */
    g2.add(box(0.3, 0.3, 0.3, mat('#8B5CF6', { roughness: 0.3 }), [0, 0.15, 0], 0.05))
    const bug = canvasTex(64, 64, (g) => {
      g.fillStyle = '#FF8A3D'
      g.beginPath()
      g.ellipse(32, 34, 11, 15, 0, 0, TAU)
      g.fill()
      g.beginPath()
      g.arc(32, 16, 7, 0, TAU)
      g.fill()
      g.strokeStyle = '#FF8A3D'
      g.lineWidth = 4
      g.lineCap = 'round'
      for (const s of [-1, 1]) for (const y of [26, 36, 46]) {
        g.beginPath()
        g.moveTo(32 + s * 9, y)
        g.lineTo(32 + s * 21, y - 4 + (y - 36) * 0.3)
        g.stroke()
      }
    })
    g2.add(picture(bug, 0.19, 0.19, [0, 0.15, 0.152]))
    /* a stack of layers */
    const lc = ['#F2B33D', '#E4578F', '#3E6FD8']
    lc.forEach((c, i) => g3.add(box(0.36, 0.085, 0.28, mat(c, { roughness: 0.35 }), [0, 0.045 + i * 0.095, 0], 0.025)))
  }
  out.push(g0, g1, g2, g3)
  return out.map((g) => own(g) as THREE.Group)
}

function room15(scene: THREE.Scene, concept: boolean) {
  scene.background = new THREE.Color(concept ? '#EEF3FB' : '#F3EEE6')
  scene.add(floorPlane(12, 8, mat('#ffffff', { map: concept ? tileTex('#E3EAF8', '#CCD7EC', 4, [12, 8]) : tileTex('#E4DDD1', '#D2C7B5', 4, [12, 8]), roughness: 0.85 }), [0, 0, 1]))
  if (concept) {
    scene.add(flat(box(12, 4.4, 0.05, mat('#E3ECFC', { roughness: 0.95, emissive: new THREE.Color('#E3ECFC'), emissiveIntensity: 0.5 }), [0, 2.2, WALL15])))
    scene.add(flat(box(12, 0.1, 0.03, mat('#FFFFFF', { roughness: 0.6 }), [0, 0.05, WALL15 + 0.04])))
  } else {
    /* a lobby wall: stone base, warm paint, and the building's inner glass doors on the right */
    scene.add(flat(box(12, 0.9, 0.05, mat('#D9D2C4', { roughness: 0.8, emissive: new THREE.Color('#D9D2C4'), emissiveIntensity: 0.3 }), [0, 0.45, WALL15])))
    scene.add(flat(box(12, 3.5, 0.05, mat('#F1E4CC', { roughness: 0.95, emissive: new THREE.Color('#F1E4CC'), emissiveIntensity: 0.45 }), [0, 2.65, WALL15])))
    const frameM = mat('#5B6575', { roughness: 0.4, metalness: 0.4 })
    const glassM = new THREE.MeshStandardMaterial({ color: '#BFD6F5', transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.2, emissive: new THREE.Color('#DCEBFF'), emissiveIntensity: 0.35 })
    const DX = 1.62
    scene.add(flat(box(0.92, 1.9, 0.02, glassM, [DX, 0.95, WALL15 + 0.04])))
    for (const x of [DX - 0.46, DX, DX + 0.46]) scene.add(flat(box(0.05, 1.95, 0.06, frameM, [x, 0.975, WALL15 + 0.05])))
    scene.add(flat(box(0.98, 0.06, 0.06, frameM, [DX, 1.95, WALL15 + 0.05])))
    for (const s of [-1, 1]) scene.add(flat(box(0.03, 0.3, 0.04, mat('#C9D2DF', { metalness: 0.6, roughness: 0.3 }), [DX + s * 0.07, 1.0, WALL15 + 0.09])))
  }
}

function belt15(scene: THREE.Scene, concept: boolean) {
  const { xs, len, y, z, d } = BELT
  const xc = xs + len / 2
  const frameM = mat(concept ? '#C9D6F2' : '#B8C0CC', { roughness: 0.4, metalness: 0.3 })
  scene.add(box(len + 0.1, 0.12, d + 0.08, frameM, [xc, y - 0.07, z], 0.02))
  for (const x of [xs + 0.15, xc, xs + len - 0.15]) for (const s of [-1, 1]) scene.add(box(0.05, y - 0.12, 0.05, frameM, [x, (y - 0.12) / 2, z + s * (d / 2 - 0.02)]))
  const stripes = canvasTex(64, 64, (g) => {
    g.fillStyle = concept ? '#2A3B78' : '#2B3346'
    g.fillRect(0, 0, 64, 64)
    g.fillStyle = concept ? '#33478F' : '#343D52'
    for (let i = 0; i < 4; i++) g.fillRect(i * 16, 0, 6, 64)
  }, [len * 4, 1])
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(len, d), mat('#ffffff', { map: stripes, roughness: 0.7 }))
  surf.rotation.x = -Math.PI / 2
  surf.position.set(xc, y + 0.001, z)
  surf.receiveShadow = true
  scene.add(surf)
  return stripes
}

/** the walk-through scan arch over the belt, with its light sheet and the beacon on top */
function arch15(scene: THREE.Scene, concept: boolean) {
  const postM = mat(concept ? '#1F2E63' : '#D7DDE6', { roughness: 0.35, metalness: concept ? 0.2 : 0.4 })
  const z0 = BELT.z - BELT.d / 2 - 0.08
  const z1 = BELT.z + BELT.d / 2 + 0.08
  const TOP = 1.34
  for (const zz of [z0, z1]) scene.add(box(0.12, TOP, 0.1, postM, [ARCH_X, TOP / 2, zz], 0.02))
  scene.add(box(0.14, 0.14, z1 - z0 + 0.12, postM, [ARCH_X, TOP + 0.04, BELT.z], 0.03))
  const sheetM = new THREE.MeshBasicMaterial({ color: '#7FA4FF', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0 - 0.1, TOP - BELT.y - 0.05), sheetM)
  sheet.rotation.y = Math.PI / 2
  sheet.position.set(ARCH_X, (TOP + BELT.y) / 2, BELT.z)
  scene.add(sheet)
  /* the strip lights down each post (they glow blue on a pass, orange on a hold) */
  const stripM = glowM('#2D63FB', '#9DB4F5')
  for (const zz of [z0, z1]) scene.add(flat(box(0.03, TOP - 0.2, 0.02, stripM, [ARCH_X + 0.061, TOP / 2, zz])))
  const beaconM = glowM(ORANGE3, '#FFD9BF')
  scene.add(flat(sphere(0.07, beaconM, [ARCH_X, TOP + 0.17, BELT.z])))
  const bh = halo(ORANGE3, 0.5)
  bh.position.set(ARCH_X, TOP + 0.17, BELT.z + 0.05)
  scene.add(bh)
  return (c: number) => {
    const b = scanBlue(c)
    const o = scanOrange(c)
    const pulse = 0.65 + 0.35 * Math.sin(c * TAU * 2.2)
    stripM.emissive.set(o > 0.02 ? ORANGE3 : '#2D63FB')
    stripM.emissiveIntensity = Math.max(b * 1.4, o * 1.6 * pulse)
    sheetM.color.set(o > 0.02 ? ORANGE3 : '#7FA4FF')
    sheetM.opacity = 0.1 + 0.22 * Math.max(b, o * pulse)
    beaconM.emissiveIntensity = o * 2.2 * pulse
    setOp(bh, o * 0.9 * pulse)
  }
}

/** the push paddle behind the stop point, and the tray (everyday) / quarantine bin (concept) in front of the belt */
function divert15(scene: THREE.Scene, concept: boolean) {
  const pm = mat(concept ? '#1F2E63' : '#5B6575', { roughness: 0.4, metalness: 0.3 })
  const paddle = new THREE.Group()
  paddle.add(box(0.34, 0.16, 0.03, mat(concept ? '#FF8A3D' : '#F2B33D', { roughness: 0.4 }), [0, 0, 0], 0.01))
  const rod = box(0.03, 0.03, 0.4, pm, [0, 0, -0.2])
  paddle.add(rod)
  scene.add(paddle)
  scene.add(box(0.12, 0.2, 0.12, pm, [STOP_X, BELT.y + 0.06, BELT.z - BELT.d / 2 - 0.12], 0.02))
  const binM = mat(concept ? '#FFFFFF' : '#8FA3BF', { roughness: 0.5 })
  const rimM = mat(concept ? ORANGE3 : '#6E819C', { roughness: 0.45 })
  const { x, z, w, d, h } = BIN
  scene.add(box(w, 0.04, d, binM, [x, 0.02, z]))
  scene.add(box(w, h, 0.03, binM, [x, h / 2, z + d / 2]))
  scene.add(box(w, h, 0.03, binM, [x, h / 2, z - d / 2]))
  for (const s of [-1, 1]) scene.add(box(0.03, h, d, binM, [x + s * w / 2, h / 2, z]))
  scene.add(flat(box(w + 0.04, 0.035, 0.035, rimM, [x, h, z + d / 2])))
  scene.add(flat(box(w + 0.04, 0.035, 0.035, rimM, [x, h, z - d / 2])))
  for (const s of [-1, 1]) scene.add(flat(box(0.035, 0.035, d + 0.04, rimM, [x + s * w / 2, h, z])))
  return (c: number) => {
    const out = seg(c, T15.push[0], T15.push[1]) * (1 - seg(c, T15.drop[0], T15.drop[1] + 0.05))
    paddle.position.set(STOP_X, BELT.y + 0.1, BELT.z - BELT.d / 2 + 0.02 + out * 0.36)
  }
}

/** where an item is: on the belt (k), or for the flagged one, pushed off into the tray and sinking away */
function place15(o: THREE.Group, c: number, k: number) {
  const dd = itemD(c, k)
  const endFade = clamp01((BELT.len - dd) / 0.3) * clamp01(dd / 0.3)
  if (k !== 2) {
    o.position.set(BELT.xs + dd, BELT.y, BELT.z)
    fade(o, dd < BELT.len ? endFade : 0)
    return
  }
  if (dd < D_STOP - 1e-4 && !(c >= PAUSE[0] && c < 8)) {
    o.position.set(BELT.xs + dd, BELT.y, BELT.z)
    o.rotation.set(0, 0, 0)
    fade(o, endFade)
    return
  }
  /* held, pushed forward off the belt edge, dropped into the tray; it sinks away early in the next loop */
  const push = seg(c, T15.push[0], T15.push[1])
  const drop = seg(c, T15.drop[0], T15.drop[1])
  const inTray = c < PAUSE[0] ? 1 : drop
  const zEdge = BELT.z + BELT.d / 2 - 0.05
  const zz = c < PAUSE[0] ? BIN.z : lerp(lerp(BELT.z, zEdge, push), BIN.z, drop)
  const yy = c < PAUSE[0] ? 0.045 : lerp(BELT.y, 0.045, drop) + Math.sin(drop * Math.PI) * 0.08
  const sink = c < PAUSE[0] ? seg(c, T15.sink[0], T15.sink[1]) : 0
  o.position.set(STOP_X, yy - sink * 0.3, zz)
  o.rotation.set(inTray * 0.25 * (1 - sink), 0, -inTray * 0.12)
  fade(o, 1 - sink)
}

function setupT15Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM15, AT15, FOV15)
  lights(scene, [0, 0.9, -0.2])
  room15(scene, false)
  const stripes = belt15(scene, false)
  const archU = arch15(scene, false)
  const divU = divert15(scene, false)
  const its = items15(false)
  its.forEach((o) => scene.add(o))
  /* the list of prohibited items, framed on the wall beside the officer */
  const list = liveTex(LW, LH, (g, s) => drawList(g, s, false))
  scene.add(flat(box(LIST.w + 0.05, LIST.h + 0.05, 0.03, mat('#5B6575', { roughness: 0.4, metalness: 0.3 }), [LIST.x, LIST.y, WALL15 + 0.04])))
  scene.add(picture(list.tex, LIST.w, LIST.h, [LIST.x, LIST.y, WALL15 + 0.06], { transparent: false }))
  /* the officer's desk: a solid front panel (it hides his legs), a monitor turned to him */
  const deskM = mat('#2B3F86', { roughness: 0.5 })
  scene.add(box(POD.w, POD.h, POD.d, deskM, [POD.x, POD.h / 2, POD.z], 0.03))
  scene.add(box(POD.w + 0.06, 0.04, POD.d + 0.06, mat('#E9EEF6', { roughness: 0.4 }), [POD.x, POD.h + 0.02, POD.z], 0.01))
  scene.add(flat(box(0.03, 0.9, 0.01, mat('#F2B33D', { emissive: new THREE.Color('#F2B33D'), emissiveIntensity: 0.25 }), [POD.x - POD.w / 2 + 0.06, POD.h / 2, POD.z + POD.d / 2 + 0.005])))

  const gb = body(who(CAST_PRESETS.rohan, { name: 'Security Officer', skinTone: 'medium', hair: { style: 'short', color: '#1E1A1A' }, outfit: { top: 'shirt', topColor: '#3E56A6', bottom: 'trousers', bottomColor: '#1F2A4A', shoeColor: '#1C1F28' }, accessories: { glasses: 'none', beard: 'none', watch: true } }), [GUARD.x, 0, GUARD.z], GUARD.h)
  const toList = v3([LIST.x - 0.12, LIST.y + 0.12, WALL15 + 0.1])
  const poseGuard = (p: Pose, c: number) => {
    /* he watches the arch (his right, the viewer's left), checks the list when the canister is held, then nods */
    let arm = REST
    const pt = hold(c, T15.point[0], T15.point[1], T15.point[2], T15.point[3])
    if (pt > 0) arm = mixArm(REST, armAt(gb, 'R', toList, camera, 'out'), pt)
    setArms(p, { s: 6, e: 14 }, arm)
    pointHand(p, pt, 'R')
    lookAt(p, -0.75, 1, 0.25)
    lookAt(p, 0.85, hold(c, T15.point[0] - 0.15, T15.point[1] - 0.1, T15.point[2], T15.point[3]), -0.35)
    const n = hold(c, 7.75, 7.85, 8.15, 8.25) + hold(c, -0.25, -0.15, 0.15, 0.25)
    to(p, 'headNod', 0.28 + 0.14 * Math.sin(c * TAU * 2.4), n)
  }
  const HB = devHold(HOLD15)
  const gp = person({ config: gb.cfg, dress: guardDress, seed: 2315, faces: [[0, 'neutral'], [6.2, 'surprised'], [6.6, 'thinking'], [7.6, 'proud'], [8.0 - 0.01, 'neutral']], pose: poseGuard, loop: L15, height: gb.h, frames: F15, redraw, holdT: HB })
  gp.object.position.copy(gb.root)
  scene.add(gp.object)
  const clk = slideClock('S23T15', scene, HB, [gp])
  return (t: number) => {
    const c = mod(clk.time(t), L15)
    stripes.offset.x = -beltB(c) * 4
    its.forEach((o, k) => place15(o, c, k))
    archU(c)
    divU(c)
    list.paint(hold(c, T15.point[0], T15.point[1], T15.point[2], T15.point[3]) > 0.3 ? 1 : 0)
    gp.update(c, camera)
  }
}

function setupT15Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  setCam(camera, CAM15, AT15, FOV15)
  lights(scene, [0, 0.9, -0.2])
  room15(scene, true)
  const stripes = belt15(scene, true)
  const archU = arch15(scene, true)
  const divU = divert15(scene, true)
  const its = items15(true)
  its.forEach((o) => scene.add(o))
  /* the board of known flaws on its stand, where the officer stood */
  const list = liveTex(LW, LH, (g, s) => drawList(g, s, true))
  const bw = 0.62
  const bh = (bw * LH) / LW
  const by = 1.25
  scene.add(box(0.06, by - bh / 2 + 0.05, 0.06, mat('#1F2E63', { roughness: 0.35 }), [GUARD.x, (by - bh / 2) / 2, GUARD.z]))
  scene.add(box(0.36, 0.04, 0.3, mat('#1F2E63', { roughness: 0.35 }), [GUARD.x, 0.02, GUARD.z], 0.01))
  scene.add(box(bw + 0.06, bh + 0.06, 0.04, mat('#FFFFFF', { roughness: 0.35, emissive: new THREE.Color('#DCE6FF'), emissiveIntensity: 0.35 }), [GUARD.x, by, GUARD.z + 0.02], 0.02))
  const face = picture(list.tex, bw, bh, [GUARD.x, by, GUARD.z + 0.045], { transparent: false })
  scene.add(face)
  /* a link from the board to the gate: the gate checks against this list */
  const linkM = new THREE.MeshBasicMaterial({ color: '#7FA4FF', transparent: true, opacity: 0.55, toneMapped: false })
  const link = lightPath([v3([GUARD.x - bw / 2 - 0.03, by, GUARD.z + 0.02]), v3([ARCH_X, by, GUARD.z + 0.02]), v3([ARCH_X, 1.42, BELT.z - BELT.d / 2 - 0.08])], 0.12, 0.012, linkM)
  link.draw(1)
  scene.add(link.mesh)
  /* the deploy platform where the cleared blocks arrive, a server rack behind it */
  const PX = 1.38
  scene.add(box(0.62, 0.06, 0.62, glowM('#2D63FB', '#DCE6FF'), [PX, 0.03, BELT.z - 0.05], 0.03))
  const navy = mat('#1F2E63', { roughness: 0.32, metalness: 0.2 })
  scene.add(box(0.5, 1.2, 0.42, navy, [PX, 0.6, -0.55], 0.03))
  const leds: THREE.MeshStandardMaterial[] = []
  for (let u = 0; u < 5; u++) {
    scene.add(flat(box(0.42, 0.14, 0.012, mat('#2C3E7A', { roughness: 0.4 }), [PX, 0.2 + u * 0.2, -0.335], 0.01)))
    const m = glowM('#22C55E', '#3A4458')
    leds.push(m)
    scene.add(flat(sphere(0.014, m, [PX + 0.16, 0.2 + u * 0.2, -0.325])))
  }
  /* the belt runs off its end onto a short ramp down to the platform */
  scene.add(box(0.3, 0.04, BELT.d, mat('#C9D6F2', { roughness: 0.4, metalness: 0.3 }), [BELT.xs + BELT.len + 0.12, BELT.y - 0.03, BELT.z]).rotateZ(-0.35))
  const clk = slideClock('S23T15', scene, devHold(HOLD15C), [])
  return (t: number) => {
    const c = mod(clk.time(t), L15)
    stripes.offset.x = -beltB(c) * 4
    its.forEach((o, k) => place15(o, c, k))
    archU(c)
    divU(c)
    list.paint(hold(c, T15.point[0], T15.point[1], T15.point[2], T15.point[3]) > 0.3 ? 1 : 0)
    leds.forEach((m, i) => (m.emissiveIntensity = 0.6 + 0.6 * Math.max(0, Math.sin(c * TAU * 0.5 + i * 1.3))))
  }
}

/* ================================================================== T17 · the automatic train / automated deployment */

/*
 * SLIDE 36 · T17-AN (TR 17): "An automatic train system follows a predefined schedule and checks track signals before
 * allowing a train to proceed: just as automated deployment follows predefined steps and checks application health
 * before marking the deployment successful."
 *
 *   part                everyday: a driverless train at a station      concept: an artifact on the deployment track
 *   the schedule        the station clock and the departures board     the step pads lighting in their set order
 *   the train           three cars, no driver's cab                     the artifact on its carrier
 *   the signal          the track signal at the platform end           the health check lamp
 *   proceed             it leaves the platform on green                 it moves on to the live service, marked done
 *
 *   9 s: arrives 0-2.4 (slowing), waits on red 2.4-3.8, green 3.8, departs 4.6-8.4 (gathering speed), red again 8.2
 */

const L17 = 9
const HOLD17 = 4.3
const T17 = { arrive: [0, 2.4] as const, green: [3.8, 4.0] as const, depart: [4.6, 8.4] as const, red: [8.15, 8.35] as const }
const CAM17: V3 = [0.15, 1.7, 4.1]
const AT17: V3 = [0.1, 0.42, -0.3]
const FOV17 = 31
const TRK_Z = 0.35
const CAR = { L: 1.5, H: 0.44, W: 0.4, gap: 0.05 }
const TRAIN_L = 3 * CAR.L + 2 * CAR.gap
const NOSE_STOP = 0.95
const SIG_X = 1.25
/** the train's nose along the track: slowing into the platform, waiting, gathering speed away */
const nose17 = (c: number) => {
  if (c < T17.arrive[1]) {
    const k = clamp01(c / T17.arrive[1])
    return lerp(-2.0, NOSE_STOP, 1 - (1 - k) * (1 - k))
  }
  if (c < T17.depart[0]) return NOSE_STOP
  const k = clamp01((c - T17.depart[0]) / (T17.depart[1] - T17.depart[0]))
  return NOSE_STOP + k * k * 6.0
}
const green17 = (c: number) => seg(c, T17.green[0], T17.green[1]) * (1 - seg(c, T17.red[0], T17.red[1]))

function trainCar(front: boolean, tail: boolean) {
  const g = new THREE.Group()
  const paint = mat('#F7F8FB', { roughness: 0.3, metalness: 0.2 })
  const stripeM = mat('#2D63FB', { roughness: 0.35 })
  const glass = mat('#1F2E63', { roughness: 0.08, metalness: 0.4, emissive: new THREE.Color('#3E56A6'), emissiveIntensity: 0.25 })
  const { L, H, W } = CAR
  g.add(box(L, H, W, paint, [0, 0.12 + H / 2, 0], 0.07))
  g.add(flat(box(L + 0.005, 0.045, W + 0.005, stripeM, [0, 0.12 + H * 0.3, 0], 0.01)))
  /* a row of windows along the near side, and the sliding doors */
  for (let i = 0; i < 4; i++) g.add(flat(box(0.22, 0.13, 0.01, glass, [-L / 2 + 0.22 + i * 0.36, 0.12 + H * 0.68, W / 2 + 0.002], 0.02)))
  for (const x of [-L / 4, L / 4]) g.add(flat(box(0.16, H * 0.74, 0.008, mat('#DCE3EE', { roughness: 0.3 }), [x, 0.12 + H * 0.44, W / 2 + 0.004])))
  if (front) {
    /* a rounded driverless nose: a sloped glass front, a headlight */
    const nose = box(0.32, H * 0.88, W, paint, [L / 2 + 0.08, 0.12 + H * 0.44, 0], 0.12)
    g.add(nose)
    const shield = box(0.02, H * 0.36, W * 0.8, glass, [L / 2 + 0.235, 0.12 + H * 0.64, 0], 0.01)
    shield.rotation.z = -0.5
    g.add(shield)
    const hl = glowM('#FFF1C9', '#FFF6DE')
    hl.emissiveIntensity = 1.2
    g.add(flat(box(0.02, 0.04, 0.08, hl, [L / 2 + 0.235, 0.12 + H * 0.22, W * 0.25], 0.01)))
  }
  if (tail) g.add(flat(box(0.02, 0.05, 0.07, glowM('#E8433A', '#E8433A'), [-L / 2 - 0.005, 0.12 + H * 0.22, W * 0.25], 0.01)))
  /* bogies */
  for (const x of [-L * 0.32, L * 0.32]) {
    g.add(box(0.36, 0.08, W * 0.8, mat('#2B3346', { roughness: 0.6 }), [x, 0.08, 0], 0.02))
    for (const dx of [-0.1, 0.1]) {
      const w = cyl(0.05, 0.05, W * 0.85, mat('#1B1F2E', { roughness: 0.6 }), [x + dx, 0.055, 0], 16)
      w.rotation.x = Math.PI / 2
      g.add(w)
    }
  }
  return g
}

function station17(scene: THREE.Scene) {
  scene.background = new THREE.Color('#E5EEFB')
  scene.add(floorPlane(14, 10, mat('#ffffff', { map: tileTex('#C9CFD8', '#BBC2CD', 2, [14, 10]), roughness: 0.95 }), [0, 0, 0.5]))
  /* the track bed: ballast, sleepers, two rails */
  scene.add(flat(box(14, 0.03, 0.62, mat('#9CA3AE', { roughness: 1 }), [0, 0.015, TRK_Z])))
  for (let i = 0; i < 40; i++) scene.add(flat(box(0.06, 0.02, 0.52, mat('#7A5E48', { roughness: 0.9 }), [-6 + i * 0.3, 0.035, TRK_Z])))
  for (const s of [-1, 1]) scene.add(flat(box(14, 0.025, 0.025, mat('#B8C0CC', { metalness: 0.7, roughness: 0.3 }), [0, 0.055, TRK_Z + s * 0.14])))
  /* the platform behind the track, its yellow edge line */
  const PZ0 = -0.95
  const PZ1 = 0.0
  scene.add(box(14, 0.2, PZ1 - PZ0, mat('#ffffff', { map: tileTex('#EEF1F5', '#DCE1E8', 2, [28, 2]), roughness: 0.8 }), [0, 0.1, (PZ0 + PZ1) / 2]))
  scene.add(flat(box(14, 0.004, 0.04, mat('#F2C14E', { roughness: 0.6 }), [0, 0.202, PZ1 - 0.06])))
  /* the station wall: windows, the departures board and the clock */
  const WZ = -1.05
  scene.add(flat(box(14, 2.6, 0.05, mat('#F5EEDF', { roughness: 0.95, emissive: new THREE.Color('#F5EEDF'), emissiveIntensity: 0.45 }), [0, 1.3, WZ])))
  scene.add(flat(box(14, 0.08, 0.06, mat('#2B3F86', { roughness: 0.5 }), [0, 1.42, WZ + 0.03])))
  for (const x of [-1.9, -1.0, -0.1]) scene.add(flat(box(0.6, 0.5, 0.02, mat('#BFD6F5', { roughness: 0.1, emissive: new THREE.Color('#DCEBFF'), emissiveIntensity: 0.4 }), [x, 0.85, WZ + 0.03], 0.02)))
  return { WZ }
}

/** the departures board: rows of coloured time blocks, the top row's lamp turns green when the train may go */
function board17(go: number) {
  return (g: CanvasRenderingContext2D) => {
    rr(g, 0, 0, 200, 110, 10, '#1F2E63')
    const cols = ['#F2B33D', '#7FA4FF', '#7FA4FF']
    for (let r = 0; r < 3; r++) {
      const y = 14 + r * 32
      rr(g, 12, y, 22, 20, 4, cols[r])
      rr(g, 42, y + 4, 90, 12, 6, '#3E56A6')
      rr(g, 140, y + 4, 26, 12, 6, '#3E56A6')
      g.fillStyle = r === 0 ? (go ? '#22C55E' : '#E8433A') : '#5B6F9E'
      g.beginPath()
      g.arc(182, y + 10, 7, 0, TAU)
      g.fill()
    }
  }
}

function setupT17Everyday(kit: StageKit): Update {
  const { scene, camera } = kit
  setCam(camera, CAM17, AT17, FOV17)
  lights(scene, [0, 0.4, 0], 2.4, 4)
  const { WZ } = station17(scene)
  const board = liveTex(200, 110, (g, s) => board17(s)(g))
  scene.add(flat(box(0.66, 0.38, 0.03, mat('#14204A'), [0.95, 1.05, WZ + 0.04], 0.02)))
  scene.add(picture(board.tex, 0.6, 0.33, [0.95, 1.05, WZ + 0.06], { transparent: false }))
  /* the station clock on its post: a sweeping hand keeps the schedule */
  const CX = -0.55
  scene.add(cyl(0.025, 0.03, 1.05, mat('#5B6575', { metalness: 0.4, roughness: 0.4 }), [CX, 0.2 + 0.525, -0.5]))
  const dial = new THREE.Group()
  dial.add(cyl(0.15, 0.15, 0.05, mat('#2B3F86', { roughness: 0.4 }), [0, 0, 0], 32).rotateX(Math.PI / 2))
  const faceM = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.5, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.35 })
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.125, 32), faceM)
  face.position.z = 0.027
  dial.add(face)
  for (let i = 0; i < 12; i++) {
    const tk = flat(box(0.008, i % 3 ? 0.014 : 0.026, 0.004, mat('#1F2E63'), [Math.sin((i / 12) * TAU) * 0.105, Math.cos((i / 12) * TAU) * 0.105, 0.03]))
    tk.rotation.z = -(i / 12) * TAU
    dial.add(tk)
  }
  const hourH = new THREE.Group()
  hourH.add(flat(box(0.012, 0.06, 0.004, mat('#1F2E63'), [0, 0.03, 0])))
  hourH.position.z = 0.032
  hourH.rotation.z = -0.8
  dial.add(hourH)
  const sweep = new THREE.Group()
  sweep.add(flat(box(0.006, 0.1, 0.004, mat('#E8433A'), [0, 0.04, 0])))
  sweep.position.z = 0.036
  dial.add(sweep)
  dial.position.set(CX, 1.32, -0.5)
  scene.add(dial)
  /* the signal at the platform end: a red and a green lamp on a hooded head */
  scene.add(cyl(0.022, 0.028, 0.86, mat('#5B6575', { metalness: 0.4, roughness: 0.4 }), [SIG_X, 0.2 + 0.43, -0.12]))
  scene.add(box(0.13, 0.27, 0.08, mat('#1B1F2E', { roughness: 0.5 }), [SIG_X, 1.12, -0.12], 0.025))
  const redM = glowM('#E8433A', '#5A2A2A')
  const grnM = glowM('#22C55E', '#24412F')
  scene.add(flat(sphere(0.038, redM, [SIG_X, 1.18, -0.08])))
  scene.add(flat(sphere(0.038, grnM, [SIG_X, 1.07, -0.08])))
  const rh = halo('#E8433A', 0.28)
  rh.position.set(SIG_X, 1.18, -0.03)
  const gh = halo('#22C55E', 0.28)
  gh.position.set(SIG_X, 1.07, -0.03)
  scene.add(rh, gh)
  /* the train */
  const train = new THREE.Group()
  for (let i = 0; i < 3; i++) {
    const car = trainCar(i === 0, i === 2)
    car.position.x = -CAR.L / 2 - i * (CAR.L + CAR.gap)
    train.add(car)
  }
  for (let i = 0; i < 2; i++) train.add(box(CAR.gap + 0.04, CAR.H * 0.7, CAR.W * 0.7, mat('#2B3346'), [-CAR.L - CAR.gap / 2 - i * (CAR.L + CAR.gap), 0.12 + CAR.H * 0.4, 0]))
  scene.add(train)
  const clk = slideClock('S23T17', scene, devHold(HOLD17), [])
  return (t: number) => {
    const c = mod(clk.time(t), L17)
    train.position.set(nose17(c), 0.02, TRK_Z)
    const gr = green17(c)
    redM.emissiveIntensity = 1.6 * (1 - gr)
    grnM.emissiveIntensity = 1.6 * gr
    setOp(rh, 0.75 * (1 - gr))
    setOp(gh, 0.75 * gr)
    board.paint(gr > 0.5 ? 1 : 0)
    sweep.rotation.z = -(c / L17) * TAU
  }
}

function setupT17Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  setCam(camera, CAM17, AT17, FOV17)
  lights(scene, [0, 0.4, 0], 2.4, 4)
  scene.background = new THREE.Color('#EEF3FB')
  scene.add(floorPlane(14, 10, mat('#ffffff', { map: tileTex('#E3EAF8', '#CCD7EC', 4, [14, 10]), roughness: 0.85 }), [0, 0, 0.5]))
  scene.add(flat(box(14, 2.6, 0.05, mat('#E3ECFC', { roughness: 0.95, emissive: new THREE.Color('#E3ECFC'), emissiveIntensity: 0.5 }), [0, 1.3, -1.05])))
  /* the deployment track: a rail with the step pads in their set order */
  const railM = mat('#C9D6F2', { roughness: 0.4, metalness: 0.3 })
  scene.add(box(14, 0.06, 0.16, railM, [0, 0.03, TRK_Z], 0.02))
  const LX = 0.72
  const STOP_A = 0.2
  const PADS = [-1.35, -0.58, STOP_A]
  const PAD_OFF = new THREE.Color('#C3D2F2')
  const PAD_ON = new THREE.Color('#2D63FB')
  const padMs = PADS.map(() => glowM('#2D63FB', '#C3D2F2'))
  PADS.forEach((x, i) => scene.add(box(0.5, 0.05, 0.5, padMs[i], [x, 0.065, TRK_Z], 0.02)))
  /* the step markers behind the pads: what each step does, drawn as objects */
  const crate = new THREE.Group()
  crate.add(box(0.2, 0.2, 0.2, mat('#C99A63', { roughness: 0.8 }), [0, 0.1, 0], 0.02))
  crate.add(flat(box(0.21, 0.03, 0.21, mat('#E3C08E'), [0, 0.16, 0])))
  crate.position.set(PADS[0], 0.2, -0.55)
  const rocket = new THREE.Group()
  rocket.add(cyl(0.06, 0.07, 0.2, mat('#F7F8FB', { roughness: 0.3 }), [0, 0.1, 0]))
  rocket.add(mesh(new THREE.ConeGeometry(0.06, 0.12, 20), mat('#2D63FB', { roughness: 0.3 }), [0, 0.26, 0]))
  for (let i = 0; i < 3; i++) {
    const fin = box(0.1, 0.08, 0.015, mat('#2D63FB'), [Math.cos((i / 3) * TAU) * 0.06, 0.03, Math.sin((i / 3) * TAU) * 0.06])
    fin.rotation.y = -(i / 3) * TAU
    rocket.add(fin)
  }
  rocket.position.set(PADS[1], 0.2, -0.55)
  for (const o of [crate, rocket]) {
    scene.add(box(0.32, 0.2, 0.32, mat('#FFFFFF', { roughness: 0.4 }), [o.position.x, 0.1, o.position.z], 0.03))
    scene.add(o)
  }
  /* the health check lamp, where the signal stands */
  scene.add(cyl(0.022, 0.028, 0.86, mat('#1F2E63', { roughness: 0.4 }), [LX, 0.43, -0.12]))
  scene.add(box(0.13, 0.27, 0.08, mat('#1F2E63', { roughness: 0.5 }), [LX, 0.94, -0.12], 0.025))
  const redM = glowM('#E8433A', '#5A2A2A')
  const grnM = glowM('#22C55E', '#24412F')
  scene.add(flat(sphere(0.038, redM, [LX, 1.0, -0.08])))
  scene.add(flat(sphere(0.038, grnM, [LX, 0.89, -0.08])))
  const rh = halo('#E8433A', 0.28)
  rh.position.set(LX, 1.0, -0.03)
  const gh = halo('#22C55E', 0.28)
  gh.position.set(LX, 0.89, -0.03)
  scene.add(rh, gh)
  /* a heartbeat line on the lamp's face, the check it runs */
  const beat = canvasTex(64, 32, (g) => {
    g.strokeStyle = '#FFFFFF'
    g.lineWidth = 3
    g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(2, 18)
    g.lineTo(20, 18)
    g.lineTo(26, 6)
    g.lineTo(34, 28)
    g.lineTo(40, 18)
    g.lineTo(62, 18)
    g.stroke()
  })
  scene.add(picture(beat, 0.11, 0.055, [LX, 0.76, -0.075]))
  scene.add(box(0.13, 0.08, 0.06, mat('#2D63FB', { roughness: 0.4 }), [LX, 0.76, -0.12], 0.02))
  /* the live service: a server rack on its pad; it lights green when the deployment is marked done */
  const SX = 1.27
  const navy = mat('#1F2E63', { roughness: 0.32, metalness: 0.2 })
  scene.add(box(0.44, 1.0, 0.4, navy, [SX, 0.5, -0.45], 0.03))
  const leds: THREE.MeshStandardMaterial[] = []
  for (let u = 0; u < 4; u++) {
    scene.add(flat(box(0.37, 0.15, 0.012, mat('#2C3E7A', { roughness: 0.4 }), [SX, 0.2 + u * 0.21, -0.245], 0.01)))
    for (let k = 0; k < 2; k++) {
      const m = glowM('#22C55E', '#3A4458')
      leds.push(m)
      scene.add(flat(sphere(0.016, m, [SX + 0.15 - k * 0.05, 0.2 + u * 0.21, -0.235])))
    }
  }
  const okRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 12, 48), new THREE.MeshBasicMaterial({ color: '#22C55E', transparent: true, opacity: 0, toneMapped: false }))
  okRing.rotation.x = -Math.PI / 2
  okRing.position.set(SX, 0.02, -0.2)
  scene.add(okRing)
  /* the artifact on its carrier */
  const art = new THREE.Group()
  art.add(box(0.42, 0.06, 0.3, mat('#5B6575', { metalness: 0.4, roughness: 0.4 }), [0, 0.05, 0], 0.02))
  art.add(box(0.28, 0.28, 0.28, mat('#2D63FB', { roughness: 0.3 }), [0, 0.22, 0], 0.04))
  art.add(flat(box(0.29, 0.04, 0.29, mat('#1F4FD8', { roughness: 0.3 }), [0, 0.3, 0], 0.01)))
  own(art)
  scene.add(art)
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 10, 40), new THREE.MeshBasicMaterial({ color: '#22C55E', transparent: true, opacity: 0, toneMapped: false }))
  scanRing.rotation.x = -Math.PI / 2
  scene.add(scanRing)
  const clk = slideClock('S23T17', scene, devHold(HOLD17), [])
  return (t: number) => {
    const c = mod(clk.time(t), L17)
    /* the artifact moves as the train does: into the check, then on to the service, where it is taken in */
    const n = nose17(c)
    const x = c < T17.depart[0] ? n - (NOSE_STOP - STOP_A) : lerp(STOP_A, SX, seg(c, T17.depart[0], T17.depart[0] + 2.0))
    art.position.set(x, 0.06, TRK_Z)
    const done = seg(c, 6.6, 7.0)
    const inS = seg(c, 6.9, 7.6)
    art.position.z = lerp(TRK_Z, -0.2, done)
    art.scale.setScalar(1 - 0.35 * inS)
    const back = seg(c, 8.4, 8.9)
    fade(art, c < 8.4 ? 1 - inS : back)
    if (c >= 8.4) {
      art.position.set(-1.75 + 0 * back, 0.06, TRK_Z)
      art.scale.setScalar(1)
    }
    /* each pad lights as the artifact reaches it, in the set order; all go dark for the next run */
    PADS.forEach((px, i) => {
      const k = c < 8.0 ? clamp01((x - px + 0.25) / 0.2) : 1 - seg(c, 8.0, 8.6)
      padMs[i].color.lerpColors(PAD_OFF, PAD_ON, k)
      padMs[i].emissiveIntensity = 0.35 * k
    })
    const gr = green17(c)
    redM.emissiveIntensity = 1.6 * (1 - gr)
    grnM.emissiveIntensity = 1.6 * gr
    setOp(rh, 0.75 * (1 - gr))
    setOp(gh, 0.75 * gr)
    /* the check: a ring rises over the artifact while the lamp is red at the stop */
    const chk = hold(c, 2.3, 2.5, 3.8, 4.0)
    const ph = mod(c - 2.4, 0.7) / 0.7
    scanRing.position.set(STOP_A, 0.1 + ph * 0.32, TRK_Z)
    ;(scanRing.material as THREE.MeshBasicMaterial).color.set(gr > 0.5 ? '#22C55E' : '#E8433A')
    ;(scanRing.material as THREE.MeshBasicMaterial).opacity = chk * Math.sin(ph * Math.PI) * 0.9
    /* marked done: the service rack's lamps go green, a ring settles round its pad */
    const ok = hold(c, 6.9, 7.3, 8.3, 8.9)
    leds.forEach((m, i) => (m.emissiveIntensity = 0.25 + ok * (1.2 + 0.4 * Math.sin(c * TAU * 1.5 + i))))
    ;(okRing.material as THREE.MeshBasicMaterial).opacity = ok * 0.85
    okRing.scale.setScalar(0.9 + 0.1 * ok)
  }
}

/* ================================================================== T20 · the GPS route / the AI-drafted workflow */

/*
 * SLIDE 45 · T20-AN (TR 20): "A GPS suggests a route based on the destination, but the driver checks road conditions
 * and decides whether the route is safe to follow: just as an AI assistant drafts a pipeline workflow, but a developer
 * must verify it before using it."
 *
 *   part                everyday: the car at a fork                    concept: the developer at the drafted file
 *   the suggestion      the GPS lights, its route line draws ahead     the assistant's bubble types lines into the file
 *   the check           the driver looks at the GPS, then at the road  the developer runs a finger down the lines
 *   the condition       cones and a barrier on the suggested branch    one line flagged orange
 *   the decision        he takes the clear road on                     he corrects it; the file goes on into the pipeline
 *
 *   9 s: drive in 0-2.4, the GPS route draws 0.4-1.9, stopped 2.4-4.8 (GPS 2.5-3.1, the road 3.2-4.2, decides 4.2),
 *   drives on 4.8-8.4
 */

const L20 = 9
const F20 = 108
const HOLD20 = 3.7
const T20 = { suggest: [0.4, 1.9] as const, gps: [2.45, 2.7, 3.0, 3.2] as const, road: [3.1, 3.4, 4.1, 4.35] as const, decide: [4.2, 4.6] as const, go: [4.8, 8.4] as const, clear: [4.5, 5.1] as const }
const CAM20: V3 = [0.2, 3.5, 6.7]
const AT20: V3 = [0.35, 0.45, -0.5]
const FOV20 = 38
const ROAD_Z = 0.45
const FORK_X = 1.0
const BR_ANG = 38 * DEG
const CAR20 = { L: 3.0, W: 1.5 }
const NOSE20 = 0.55
const car20X = (c: number) => {
  if (c < 2.4) {
    const k = clamp01(c / 2.4)
    return lerp(-2.9, NOSE20, 1 - (1 - k) * (1 - k)) - CAR20.L / 2
  }
  if (c < T20.go[0]) return NOSE20 - CAR20.L / 2
  const k = clamp01((c - T20.go[0]) / (T20.go[1] - T20.go[0]))
  return NOSE20 + k * k * 6.2 - CAR20.L / 2
}
const brDir = new THREE.Vector3(Math.cos(BR_ANG), 0, -Math.sin(BR_ANG))
const brAt = (d: number, side = 0) => new THREE.Vector3(FORK_X, 0, ROAD_Z).addScaledVector(brDir, d).add(new THREE.Vector3(Math.sin(BR_ANG), 0, Math.cos(BR_ANG)).multiplyScalar(side))

function convertible() {
  const g = new THREE.Group()
  const paint = mat('#2D63FB', { roughness: 0.28, metalness: 0.35 })
  const dark = mat('#1B1F2E', { roughness: 0.7 })
  const seatM = mat('#F2EDE4', { roughness: 0.7 })
  const { L, W } = CAR20
  /* the tub (floor and sills) and the body: a hood in front, a deck behind, low doors round the open cockpit */
  g.add(box(L, 0.42, W, paint, [0, 0.42, 0], 0.16))
  g.add(box(0.95, 0.16, W - 0.04, paint, [L / 2 - 0.55, 0.68, 0], 0.08))
  g.add(box(0.75, 0.2, W - 0.04, paint, [-L / 2 + 0.42, 0.7, 0], 0.09))
  for (const s of [-1, 1]) g.add(box(1.4, 0.22, 0.08, paint, [-0.12, 0.72, s * (W / 2 - 0.04)], 0.04))
  /* the cockpit floor sits just above the tub's top face (level with it, the two z-fought into a striped dark patch) */
  g.add(flat(box(1.36, 0.02, W - 0.2, dark, [-0.12, 0.65, 0])))
  /* two seats, a windscreen in its frame, the steering wheel */
  for (const z of [-0.36, 0.36]) {
    g.add(box(0.42, 0.12, 0.44, seatM, [-0.32, 0.7, z], 0.04))
    const back = box(0.12, 0.5, 0.44, seatM, [-0.56, 0.95, z], 0.05)
    back.rotation.z = 0.15
    g.add(back)
  }
  /* a low windscreen frame (no glass: a tilted pane reads as a stray sheet at this size) */
  g.add(box(0.05, 0.05, W - 0.2, dark, [0.55, 0.86, 0], 0.02))
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 10, 32), dark)
  wheel.rotation.set(0, Math.PI / 2, 0.0)
  const wG = new THREE.Group()
  wG.add(wheel)
  wG.rotation.z = 0.5
  wG.position.set(0.12, 0.8, 0.36)
  g.add(wG)
  g.add(cyl(0.015, 0.015, 0.22, dark, [0.22, 0.74, 0.36]).rotateZ(1.0))
  /* lamps */
  g.add(flat(box(0.02, 0.07, 0.2, glowM('#FFF1C9', '#FFF6DE'), [L / 2 + 0.005, 0.5, 0.5], 0.01)))
  g.add(flat(box(0.02, 0.07, 0.2, glowM('#E8433A', '#E8433A'), [-L / 2 - 0.005, 0.52, 0.5], 0.01)))
  const wheels: THREE.Object3D[] = []
  for (const x of [-L / 2 + 0.55, L / 2 - 0.55]) for (const s of [-1, 1]) {
    const w = new THREE.Group()
    const tyre = cyl(0.3, 0.3, 0.22, mat('#1B1F2E', { roughness: 0.8 }), [0, 0, 0], 24)
    tyre.rotation.x = Math.PI / 2
    w.add(tyre)
    const rim = cyl(0.17, 0.17, 0.23, mat('#C9D2DF', { metalness: 0.6, roughness: 0.3 }), [0, 0, 0], 6)
    rim.rotation.x = Math.PI / 2
    w.add(rim)
    w.position.set(x, 0.3, s * (W / 2 - 0.05))
    g.add(w)
    wheels.push(w)
  }
  return { g, wheels }
}

/** the GPS screen: a little map, the route drawn in blue, the car's arrow; it brightens while suggesting */
function drawGps(g: CanvasRenderingContext2D, s: number) {
  rr(g, 0, 0, 160, 100, 12, '#1B1F2E')
  rr(g, 6, 6, 148, 88, 8, '#E9F1E4')
  g.strokeStyle = '#FFFFFF'
  g.lineWidth = 9
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(10, 66)
  g.lineTo(150, 66)
  g.moveTo(96, 66)
  g.lineTo(140, 22)
  g.stroke()
  if (s > 0) {
    g.strokeStyle = '#2D63FB'
    g.lineWidth = 5
    g.beginPath()
    g.moveTo(26, 66)
    g.lineTo(96, 66)
    g.lineTo(140, 22)
    g.stroke()
    g.fillStyle = '#E8433A'
    g.beginPath()
    g.arc(140, 22, 6, 0, TAU)
    g.fill()
  }
  g.fillStyle = '#2D63FB'
  g.beginPath()
  g.moveTo(32, 66)
  g.lineTo(18, 58)
  g.lineTo(22, 66)
  g.lineTo(18, 74)
  g.closePath()
  g.fill()
}

function cone(scene: THREE.Scene, p: THREE.Vector3) {
  const o = new THREE.Group()
  o.add(box(0.2, 0.025, 0.2, mat('#E8642B'), [0, 0.012, 0], 0.01))
  o.add(mesh(new THREE.ConeGeometry(0.075, 0.3, 20), mat('#FF8A3D', { roughness: 0.5 }), [0, 0.17, 0]))
  o.add(flat(cyl(0.052, 0.062, 0.05, mat('#FFFFFF'), [0, 0.15, 0], 20)))
  o.position.copy(p)
  scene.add(o)
}

function setupT20Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM20, AT20, FOV20)
  lights(scene, [0.3, 0.4, -0.3], 2.4, 5)
  scene.background = new THREE.Color('#DCE9FB')
  const grass = canvasTex(128, 128, (g) => {
    g.fillStyle = '#A9D39A'
    g.fillRect(0, 0, 128, 128)
    const r = rng(7)
    for (let i = 0; i < 500; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(80,150,80,0.18)' : 'rgba(255,255,255,0.12)'
      g.fillRect(r() * 128, r() * 128, 2, 2)
    }
  }, [16, 12])
  scene.add(floorPlane(30, 24, mat('#ffffff', { map: grass, roughness: 0.95 }), [0, 0, -3]))
  /* the main road (straight on) and the branch the GPS suggests, back to the right */
  const asph = mat('#6B7280', { roughness: 0.9 })
  const roadA = new THREE.Mesh(new THREE.PlaneGeometry(30, 1.9), asph)
  roadA.rotation.x = -Math.PI / 2
  roadA.position.set(0, 0.01, ROAD_Z)
  roadA.receiveShadow = true
  scene.add(roadA)
  const roadB = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.9), asph)
  roadB.rotation.set(-Math.PI / 2, 0, BR_ANG)
  roadB.position.copy(brAt(4.5)).setY(0.009)
  roadB.receiveShadow = true
  scene.add(roadB)
  const dash = mat('#FFFFFF', { roughness: 0.6 })
  for (let i = -12; i < 14; i++) scene.add(flat(box(0.36, 0.005, 0.06, dash, [i * 0.8, 0.014, ROAD_Z])))
  for (let i = 1; i < 9; i++) {
    const d = flat(box(0.36, 0.005, 0.06, dash, [0, 0.013, 0]))
    d.position.copy(brAt(0.4 + i * 0.8)).setY(0.013)
    d.rotation.y = BR_ANG
    scene.add(d)
  }
  /* the road condition on the suggested branch: cones and a striped barrier */
  for (const [d, s] of [[0.9, -0.45], [1.25, 0.0], [1.6, 0.45], [1.1, 0.42], [1.45, -0.4]] as const) cone(scene, brAt(d, s).setY(0.0))
  const stripeT = canvasTex(128, 16, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#FFFFFF' : '#FF8A3D'
      g.beginPath()
      g.moveTo(i * 16, 16)
      g.lineTo(i * 16 + 8, 0)
      g.lineTo(i * 16 + 24, 0)
      g.lineTo(i * 16 + 16, 16)
      g.fill()
    }
  })
  const bar = new THREE.Group()
  bar.add(box(1.5, 0.14, 0.04, mat('#ffffff', { map: stripeT }), [0, 0.42, 0], 0.01))
  for (const s of [-0.65, 0.65]) bar.add(box(0.05, 0.42, 0.05, mat('#5B6575'), [s, 0.21, 0]))
  bar.position.copy(brAt(2.05)).setY(0)
  bar.rotation.y = BR_ANG + Math.PI / 2
  scene.add(bar)
  /* a few trees and a hedge for the place */
  const tree = (x: number, z: number, s = 1) => {
    const t = new THREE.Group()
    t.add(cyl(0.06 * s, 0.08 * s, 0.6 * s, mat('#8A6A4F'), [0, 0.3 * s, 0], 10))
    t.add(sphere(0.38 * s, mat('#5DBB7A', { roughness: 0.9 }), [0, 0.85 * s, 0]))
    t.add(sphere(0.26 * s, mat('#4FA86A', { roughness: 0.9 }), [0.18 * s, 1.05 * s, -0.1 * s]))
    t.position.set(x, 0, z)
    scene.add(t)
  }
  tree(-2.2, -1.2)
  tree(-0.6, -1.6, 1.1)
  tree(0.6, -1.3, 0.9)
  tree(3.4, -2.6, 1.2)
  tree(-3.3, -2.2, 1.1)
  /* the suggested route, drawn on the road ahead: straight to the fork, then up the branch */
  const routeM = new THREE.MeshBasicMaterial({ color: '#2D63FB', transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false })
  const route = lightPath([v3([NOSE20 - 0.05, 0.03, ROAD_Z]), v3([FORK_X, 0.03, ROAD_Z]), brAt(2.6).setY(0.03)], 0.35, 0.05, routeM)
  route.mesh.renderOrder = 3
  scene.add(route.mesh)
  /* the car and its driver */
  const { g: carG, wheels } = convertible()
  scene.add(carG)
  const gps = liveTex(160, 100, (g, s) => drawGps(g, s))
  const gpsG = new THREE.Group()
  gpsG.add(box(0.3, 0.2, 0.025, mat('#1B1F2E', { roughness: 0.4 }), [0, 0, -0.014], 0.02))
  const gpsFace = picture(gps.tex, 0.28, 0.175, [0, 0, 0.001], { transparent: false })
  gpsG.add(gpsFace)
  gpsG.position.set(0.42, 0.98, 0.12)
  gpsG.rotation.set(-0.35, -0.75, 0)
  carG.add(gpsG)
  const gpsGlow = halo('#7FA4FF', 0.5)
  gpsGlow.position.set(0.42, 1.0, 0.2)
  carG.add(gpsGlow)
  const DRV = { x: -0.28, z: 0.36, h: 1.72, y: -0.42 }
  const db = body(who(CAST_PRESETS.arjun, { name: 'Driver', hair: { style: 'sidePart', color: '#2A2324' }, outfit: { top: 'shirt', topColor: '#14B8A6', bottom: 'trousers', bottomColor: '#232A3A', shoeColor: '#1C1F28' }, accessories: { watch: true, glasses: 'rect' } }), [0, DRV.y, ROAD_Z + DRV.z], DRV.h)
  const wheelGrip = new THREE.Vector3()
  const poseDriver = (p: Pose, c: number) => {
    /* one hand on the wheel (ahead of him, the viewer's right), the other on his lap below the door */
    const root = new THREE.Vector3(car20X(c) + DRV.x, DRV.y, ROAD_Z + DRV.z)
    wheelGrip.set(car20X(c) + 0.06, 0.9, ROAD_Z + DRV.z + 0.02)
    const b2 = { ...db, root }
    setArms(p, { s: 8, e: 40 }, armAt(b2, 'R', wheelGrip, camera, 'low'))
    grip(p, 'R', 1)
    /* he faces the road ahead (the viewer's right) at the rig's full head turn, never the viewer; at the stop his eyes
       drop to the GPS, then lift up the branch to the cones, then he decides */
    to(p, 'headTurn', 1, 1)
    to(p, 'lookX', 1, 1)
    to(p, 'twist', 8, 1)
    const g = hold(c, T20.gps[0], T20.gps[1], T20.gps[2], T20.gps[3])
    to(p, 'headNod', 0.22, g)
    to(p, 'lookY', 0.6, g)
    const r = hold(c, T20.road[0], T20.road[1], T20.road[2], T20.road[3])
    to(p, 'headNod', -0.12, r)
    to(p, 'lookY', -0.35, r)
    const n = hold(c, T20.decide[0], T20.decide[0] + 0.08, T20.decide[1] - 0.08, T20.decide[1])
    to(p, 'headNod', 0.25 * Math.sin(((c - T20.decide[0]) / (T20.decide[1] - T20.decide[0])) * TAU), n)
  }
  const HB = devHold(HOLD20)
  const dp = person({ config: db.cfg, seed: 2320, faces: [[0, 'happy'], [2.45, 'listening'], [3.15, 'thinking'], [3.7, 'skeptical'], [4.2, 'happy'], [8.5, 'happy']], pose: poseDriver, loop: L20, height: db.h, frames: F20, redraw, holdT: HB })
  scene.add(dp.object)
  const clk = slideClock('S23T20', scene, HB, [dp])
  return (t: number) => {
    const c = mod(clk.time(t), L20)
    const x = car20X(c)
    carG.position.set(x, 0, ROAD_Z)
    wheels.forEach((w) => (w.rotation.z = -x / 0.3))
    /* user 2026-12-16: he rides with the car every frame (only his pose is redrawn on the sprite's frames), so he no longer lags then snaps as the car moves */
    dp.object.position.set(x + DRV.x, DRV.y, ROAD_Z + DRV.z)
    dp.update(c, camera)
    const sug = seg(c, T20.suggest[0], T20.suggest[1])
    const off = seg(c, T20.clear[0], T20.clear[1])
    route.draw(c < T20.clear[0] ? sug : 1)
    routeM.opacity = 0.85 * (1 - off)
    route.mesh.visible = sug > 0.01 && off < 0.99
    gps.paint(sug > 0.1 && off < 0.9 ? 1 : 0)
    setOp(gpsGlow, 0.7 * hold(c, T20.suggest[0], T20.suggest[0] + 0.3, T20.suggest[1], T20.suggest[1] + 0.4))
  }
}

/** the drafted file: YAML-like lines (indent, key bar, value bar) typed in, checked row by row, one flagged then fixed */
const FW = 200
const FH = 160
function drawFile(g: CanvasRenderingContext2D, s: number) {
  const typed = s % 21
  const row = Math.floor(s / 21) % 6
  const flag = Math.floor(s / 126) % 3
  const fadeK = 1 - Math.floor(s / 378) / 8
  rr(g, 0, 0, FW, FH, 12, '#FFFFFF')
  rr(g, 0, 0, FW, 26, 12, '#1F2E63')
  g.fillStyle = '#1F2E63'
  g.fillRect(0, 14, FW, 12)
  for (let k = 0; k < 3; k++) {
    g.fillStyle = ['#FF8A3D', '#F2B33D', '#22C55E'][k]
    g.beginPath()
    g.arc(16 + k * 14, 13, 4, 0, TAU)
    g.fill()
  }
  const LINES = [
    [0, 60, 0],
    [1, 44, 50],
    [1, 38, 60],
    [1, 50, 40],
    [1, 42, 56],
  ]
  g.globalAlpha = fadeK
  let left = typed
  LINES.forEach(([ind, kw, vw], i) => {
    const y = 36 + i * 24
    const x0 = 14 + ind * 18
    if (row === i + 1) rr(g, 6, y - 3, FW - 12, 20, 5, 'rgba(45,99,251,0.14)')
    if (i === 2 && flag) rr(g, 6, y - 3, FW - 12, 20, 5, flag === 1 ? 'rgba(255,138,61,0.30)' : 'rgba(34,197,94,0.25)')
    const n = Math.min(4, left)
    left -= n
    if (n >= 1) rr(g, x0, y + 2, kw * Math.min(1, n / 2), 10, 5, '#2D63FB')
    if (n >= 3 && vw) rr(g, x0 + kw + 8, y + 2, vw * Math.min(1, (n - 2) / 2), 10, 5, i === 2 && flag === 1 ? '#FF8A3D' : i === 2 && flag === 2 ? '#22C55E' : '#9DB4F5')
  })
  g.globalAlpha = 1
}

function setupT20Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, [0.1, 2.1, 4.3], [0.1, 0.95, -0.4], 32)
  lights(scene, [0, 1.0, -0.4])
  scene.background = new THREE.Color('#EEF3FB')
  scene.add(floorPlane(12, 8, mat('#ffffff', { map: tileTex('#E3EAF8', '#CCD7EC', 4, [12, 8]), roughness: 0.85 }), [0, 0, 1]))
  scene.add(flat(box(12, 4.4, 0.05, mat('#E3ECFC', { roughness: 0.95, emissive: new THREE.Color('#E3ECFC'), emissiveIntensity: 0.5 }), [0, 2.2, -1.6])))
  /* the assistant: a chat bubble on a stand, its three dots bouncing while it drafts (where the GPS sits) */
  const BX = -1.12
  const bubble = new THREE.Group()
  const bubM = glowM('#2D63FB', '#2D63FB', { roughness: 0.25 })
  bubble.add(box(0.56, 0.38, 0.16, bubM, [0, 0, 0], 0.12))
  const tail = mesh(new THREE.ConeGeometry(0.07, 0.16, 16), bubM, [0.17, -0.22, 0])
  tail.rotation.z = 0.6
  bubble.add(tail)
  const dots: THREE.Mesh[] = []
  for (let i = 0; i < 3; i++) {
    const d = sphere(0.035, mat('#FFFFFF', { roughness: 0.3 }), [-0.12 + i * 0.12, 0, 0.085])
    dots.push(d)
    bubble.add(d)
  }
  const spark = mesh(new THREE.OctahedronGeometry(0.06), glowM('#F2B33D', '#F2B33D'), [-0.3, 0.24, 0.04])
  bubble.add(spark)
  bubble.position.set(BX, 1.28, -0.5)
  scene.add(bubble)
  scene.add(cyl(0.03, 0.04, 0.95, mat('#1F2E63', { roughness: 0.4 }), [BX, 0.475, -0.5]))
  scene.add(box(0.36, 0.04, 0.3, mat('#1F2E63', { roughness: 0.4 }), [BX, 0.02, -0.5], 0.01))
  /* the drafted file on its lectern */
  const FX = -0.3
  const file = liveTex(FW, FH, (g, s) => drawFile(g, s))
  const lect = new THREE.Group()
  lect.add(box(0.74, 0.6, 0.04, mat('#FFFFFF', { roughness: 0.35, emissive: new THREE.Color('#DCE6FF'), emissiveIntensity: 0.3 }), [0, 0, -0.025], 0.02))
  lect.add(picture(file.tex, 0.7, 0.56, [0, 0, 0.0], { transparent: false }))
  lect.position.set(FX, 1.12, -0.45)
  lect.rotation.x = -0.12
  scene.add(lect)
  scene.add(box(0.07, 0.82, 0.07, mat('#1F2E63', { roughness: 0.4 }), [FX, 0.41, -0.5]))
  scene.add(box(0.4, 0.04, 0.32, mat('#1F2E63', { roughness: 0.4 }), [FX, 0.02, -0.5], 0.01))
  /* the line the assistant's draft travels: bubble -> file */
  const draftM = new THREE.MeshBasicMaterial({ color: '#7FA4FF', transparent: true, opacity: 0.7, toneMapped: false })
  const draftLine = lightPath([v3([BX + 0.29, 1.28, -0.5]), v3([FX - 0.38, 1.28, -0.5])], 0.1, 0.014, draftM)
  scene.add(draftLine.mesh)
  /* the pipeline it goes into once checked: four stage blocks on a rail, back right */
  const RX = [0.86, 1.1, 1.34, 1.58]
  const RZ = -0.95
  scene.add(box(0.98, 0.05, 0.22, mat('#C9D6F2', { roughness: 0.4, metalness: 0.3 }), [1.22, 0.82, RZ], 0.02))
  for (const x of [0.76, 1.68]) scene.add(box(0.05, 0.8, 0.05, mat('#C9D6F2', { roughness: 0.4, metalness: 0.3 }), [x, 0.4, RZ]))
  const stM = RX.map((_, i) => { const col = ['#2D63FB', '#14B8A6', '#8B5CF6', '#F2B33D'][i]; return glowM(col, col, { roughness: 0.3 }) })
  RX.forEach((x, i) => scene.add(box(0.2, 0.2, 0.2, stM[i], [x, 0.95, RZ], 0.05)))
  const goM = new THREE.MeshBasicMaterial({ color: '#22C55E', transparent: true, opacity: 0.8, toneMapped: false })
  const goLine = lightPath([v3([FX + 0.37, 1.12, -0.45]), v3([0.7, 1.12, -0.45]), v3([0.7, 1.12, RZ]), v3([RX[3], 1.12, RZ])], 0.12, 0.014, goM)
  scene.add(goLine.mesh)
  const token = sphere(0.04, glowM('#22C55E', '#22C55E'), [0, 0, 0])
  ;(token.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.5
  flat(token)
  scene.add(token)
  /* the developer beside the file, checking it line by line with a finger */
  const DV = { x: 0.24, z: -0.12, h: 1.74 }
  const dvb = body(who(CAST_PRESETS.dev, { name: 'Developer', outfit: { top: 'hoodie', topColor: '#2D63FB', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#F2F2F5' }, accessories: { glasses: 'round', watch: true } }), [DV.x, 0, DV.z], DV.h)
  const rowY = (r: number) => 1.12 + 0.28 - (36 + (r - 1) * 24 + 8) / FH * 0.56
  /* the finger runs down the lines in one smooth sweep (rows 1 to 5), then glides back up to the flagged row 3 */
  const R0 = T20.road[0] + 0.05
  const fingerRow = (c: number) => (c <= T20.road[2] ? 1 + 4 * seg(c, R0, T20.road[2]) : lerp(5, 3, seg(c, T20.road[2], T20.road[2] + 0.4)))
  const fingerAt = (c: number) => v3([FX + 0.1 + 0.1 * seg(c, T20.road[2], T20.road[2] + 0.4), rowY(fingerRow(c)), -0.41])
  const checkRow = (c: number) => (c >= R0 && c <= T20.road[2] + 0.4 ? Math.round(fingerRow(c)) : 0)
  const flagOn = (c: number) => c >= R0 && (c > T20.road[2] || fingerRow(c) >= 2.6)
  const poseDev = (p: Pose, c: number) => {
    const pt = hold(c, T20.road[0] - 0.15, T20.road[0] + 0.1, T20.decide[1] - 0.1, T20.decide[1] + 0.15)
    let arm = REST
    if (pt > 0) {
      const tgt = fingerAt(c)
      arm = mixArm(REST, armAt(dvb, 'L', tgt, camera, 'low'), pt)
    }
    setArms(p, arm, { s: 6, e: 12 })
    pointHand(p, pt, 'L')
    /* he watches the assistant draft, reads the file, looks over to the pipeline as it runs */
    lookAt(p, -0.85, hold(c, -0.5, 0.2, 2.2, 2.5) + hold(c, 8.6, 8.8, 9.5, 9.7), 0.05)
    lookAt(p, -0.6, hold(c, 2.3, 2.6, T20.decide[1], T20.decide[1] + 0.25), 0.4)
    lookAt(p, 0.75, hold(c, 4.8, 5.1, 7.9, 8.3), -0.3)
  }
  const HB = devHold(HOLD20)
  const dvp = person({ config: dvb.cfg, seed: 2321, faces: [[0, 'neutral'], [2.4, 'listening'], [3.15, 'thinking'], [3.7, 'skeptical'], [4.2, 'happy'], [6.2, 'proud'], [8.4, 'neutral']], pose: poseDev, loop: L20, height: dvb.h, frames: F20, redraw, holdT: HB })
  dvp.object.position.copy(dvb.root)
  scene.add(dvp.object)
  const clk = slideClock('S23T20', scene, HB, [dvp])
  return (t: number) => {
    const c = mod(clk.time(t), L20)
    const sug = seg(c, T20.suggest[0], T20.suggest[1])
    const drafting = hold(c, T20.suggest[0] - 0.1, T20.suggest[0] + 0.1, T20.suggest[1], T20.suggest[1] + 0.2)
    dots.forEach((d, i) => (d.position.y = drafting * Math.max(0, Math.sin(c * TAU * 2 - i * 0.9)) * 0.05))
    bubM.emissiveIntensity = 0.15 + 0.35 * drafting
    spark.rotation.y = c * TAU * 0.5
    spark.position.y = 0.24 + Math.sin(c * TAU * 0.6) * 0.015
    draftLine.draw(sug)
    draftM.opacity = 0.7 * (1 - seg(c, T20.clear[0], T20.clear[1]))
    draftLine.mesh.visible = sug > 0.01 && c < T20.clear[1]
    const fadeS = Math.round(seg(c, 8.3, 8.85) * 8)
    const typed = c >= 8.85 ? 0 : Math.round(sug * 20)
    const flag = flagOn(c) && c < 8.85 ? (c >= T20.decide[0] ? 2 : 1) : 0
    file.paint(typed + 21 * (checkRow(c) + 6 * (flag + 3 * fadeS)))
    /* checked and corrected: the file runs into the pipeline, the stages light in turn */
    const run = seg(c, T20.go[0], 7.4)
    goLine.draw(run)
    goM.opacity = 0.8 * (1 - seg(c, 8.2, 8.8))
    goLine.mesh.visible = run > 0.01 && c < 8.8
    const pt = goLine.path.getPointAt(Math.max(0.001, run))
    token.position.copy(pt)
    token.visible = run > 0.01 && run < 0.999
    RX.forEach((_, i) => (stM[i].emissiveIntensity = (c < 8.2 ? seg(c, 5.6 + i * 0.55, 5.9 + i * 0.55) : 1 - seg(c, 8.2, 8.8)) * 0.45))
    dvp.update(c, camera)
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
  I_T15Everyday: card('S23T15', setupT15Everyday, devHold(HOLD15)),
  I_T15Concept: card('S23T15', setupT15Concept, devHold(HOLD15C)),
  I_T17Everyday: card('S23T17', setupT17Everyday, devHold(HOLD17)),
  I_T17Concept: card('S23T17', setupT17Concept, devHold(HOLD17)),
  I_T20Everyday: card('S23T20', setupT20Everyday, devHold(HOLD20)),
  I_T20Concept: card('S23T20', setupT20Concept, devHold(HOLD20)),
}
export const css = ''
