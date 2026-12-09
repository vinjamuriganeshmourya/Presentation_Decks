import { useEffect, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CAST_SOFT, castSprite, ThreeStage, mat, mesh, CAST_IDLE, CAST_PRESETS, castClip, type CharacterConfig, type Pose, type StageKit, type Timeline, type Update } from '@/engine/three-stage'
import { buildSkin } from '@/decks/figures/cast/skins/config'
import type { Skin } from '@/decks/figures/cast/skins/types'
import { useHeld } from '@/engine/figkit'

/**
 * BUILDER I · SESSION 27 (Multi-Cloud Deployment) ANALOGIES, real-time 3D on the engine's `@/engine/three-stage`, built
 * the way Session 26's i.tsx is (its helpers are copied below unchanged: maths, textures, the IK hands, the slide clock,
 * the forearms-in-front overlay; `handWorld` and the role clothing from Session 26's h.tsx): a perspective camera on a
 * real place; people are Character Lab characters from the engine's `castSprite` (role clothing by `dress`, `adaptive`
 * frames, no idle breathing), expressions keyed to the action; NO TEXT on either card; ONE wall-clock loop per slide
 * shared by both cards beat for beat; each loop ends in the state it starts in; held frames (`?still`, thumbnails) draw
 * the telling moment. A hand on a held thing (a ticket) is drawn IN FRONT of it (standing correction 18: `frontArms`).
 * Dev only: `?it=<seconds>` with `?still` holds a chosen loop time.
 *
 * SLIDE 22 · T08-AN (TR 8): "Writing in the same grammar in every country: sentence structure stays the same but the
 * local vocabulary must be learned — just as Terraform keeps its syntax across clouds while each cloud has its own
 * resource names."
 *
 *   everyday: a classroom board                         concept: one resource block
 *   the board's slot pattern: four slots, the joints    the block's frame: a type-plate slot and three argument
 *   between them, the marks under them (never change)   rails, the bracket down its side (never change)
 *   four word tiles: shapes and colours, no letters     the type plate and three argument tiles, the same colours
 *   the globe on its stand: one pin per country          three provider clouds above, one shape and colour each
 *   the teacher turns the globe, then presents the board  a pulse runs down from the provider cloud in use
 *   loop 7.2 s, three beats of 2.4 s, set 1 -> 2 -> 3 -> 1:
 *   0.05-0.55  she turns the globe to the next country   the next provider's cloud rises and lights, its pulse
 *              (her hand on it from 2.05 of the beat before)  runs down into the block
 *   0.45-1.85  the four tiles flip, left to right, to    the plate, then the three argument tiles flip, top to
 *              that country's words                      bottom, to that provider's shapes
 *   1.85-2.40  the new sentence stands                   the new block stands
 *   held at 1.15: two tiles swapped, two still to go (the frame the same throughout)
 *
 * SLIDE 32 · T13-AN (TR 13): "Two railway ticket counters open together, both selling tickets at the same time — just
 * as active-active keeps every provider live and sharing real traffic, not held in reserve."
 *
 *   everyday: a station hall, two ticket counters        concept: two cloud server stations
 *   counter A, counter B, each its green open lamp       station A, station B, each its green live lamp
 *   a clerk in each counter                              a server rack in each station
 *   a queue of three at each counter                     a queue of three requests on each lane
 *   the seat board on each counter, one cable between    the database at each station, one sync tube between
 *   loop 5.4 s, both counters on the same beat (review round 1, 2026-12-07: served, gone, and only then the line
 *   steps up; four travellers per counter take turns, so the everyday picture repeats every four loops, 21.6 s):
 *   0.25-1.25  each clerk prints a ticket and slides it   each station's server works on the front request;
 *              into the tray; the queue stays             the queue stays
 *   1.35-1.92  the front passenger picks it up            its response travels to it; it turns gold
 *   1.90-2.55  the sale lights a seat on its own board;   the write lights its database; a sync light runs each
 *              a light runs the cable, the other board    way along the tube and lights the other database
 *              lights the same seat
 *   2.30-3.05  she looks at it, then pockets it           (the served request waits, gold)
 *   3.30-4.15  she walks out toward the hall, fading      the served request leaves on an arc to its user, fading
 *   4.20-5.20  only then the two behind step up and the   only then the two behind step up and a new request
 *              next traveller walks in to the end         joins the end of the lane
 *   5.05-5.40  the boards clear for the next sale         the databases' write lights clear
 *   held at 2.6: both passengers holding a ticket, both boards showing both sales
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
/** a soft glow for a light background (normal blending: an additive glow turns white there) */
function softGlow(color: string, size: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: haloTex(color), transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }))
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
function person(o: { config: CharacterConfig; dress?: (s: Skin) => Skin; seed: number; faces: [number, string][]; pose: (p: Pose, c: number) => void; loop: number; height: number; frames: number; redraw: () => void; holdT: number | number[]; /** the frame's margin past the rig box, px (default 40; frontArms assumes 40) */ wide?: number }): Sprite {
  /* no blink in the half second around the held moment, so a ?still frame never shows closed eyes */
  const holds = Array.isArray(o.holdT) ? o.holdT : [o.holdT]
  const quiet = (c: number) => holds.some((h) => Math.abs(c - h) < 0.35)
  return castSprite({
    config: o.config,
    dress: o.dress,
    loop: o.loop,
    frames: o.frames,
    height: o.height,
    wide: o.wide ?? 40,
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
const pointHand = (p: Pose, w: number, side: 'L' | 'R') => {
  to(p, `f${side}1` as keyof Pose, 0, w)
  for (const k of [2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 1, w)
  to(p, `t${side}` as keyof Pose, 0.6, w)
  to(p, `spread${side}` as keyof Pose, 0, w)
  to(p, `palm${side}` as keyof Pose, 0.2, w)
}
type Body = { cfg: CharacterConfig; root: THREE.Vector3; h: number; sh: number }
const body = (cfg: CharacterConfig, root: V3, h: number): Body => ({ cfg, root: v3(root), h, sh: buildSkin(cfg).shoulderHalf })
const REST: Arm = { s: 5, e: 8 }
/** a walk on the spot for the sprite (its place is moved by the scene): knees in turn, arms swinging, weight w */
function walking(p: Pose, c: number, w: number) {
  if (w <= 0) return
  const stride = Math.sin(c * Math.PI * 4.4)
  to(p, 'kneeL', Math.max(0, stride) * 0.55, w)
  to(p, 'kneeR', Math.max(0, -stride) * 0.55, w)
  p.shoulderL = lerp(p.shoulderL, p.shoulderL + 10 * stride, w)
  p.shoulderR = lerp(p.shoulderR, p.shoulderR - 10 * stride, w)
}
/**
 * The forearms and hands of `sp` drawn again `d` metres nearer the camera (in front of a prop: a register, a form, a
 * receipt). Session 22 h.tsx `frontArms`: the same frame on a copy of the sprite plane scaled about the camera (the
 * same pixels, only nearer), keeping only an elbow-to-hand capsule and the skin round each hand. Call the returned
 * function every frame with the arms of the frame the sprite is showing; `null` hides that arm's copy.
 */
/** `fore0`: the forearm band's half width (0: the hand only); `clipY`: nothing below this rig row is drawn again (a hand
 *  rising from behind a counter: only the part above its edge comes forward; review round 2, 2026-12-09) */
function frontArms(scene: THREE.Scene, sp: Sprite, b: Body, camera: THREE.Camera, key: string, d: number, handR = 34, fore0 = 12.5, clipY = 9999) {
  const plane = (sp as unknown as { plane: THREE.Mesh }).plane
  const planeM = plane.material as THREE.MeshBasicMaterial
  const fore = { value: [new THREE.Vector4(), new THREE.Vector4()] }
  const hands = { value: [new THREE.Vector3(), new THREE.Vector3()] }
  /* the engine's soft, premultiplied edge (review round 2, 2026-12-07: the frame is uploaded premultiplied) */
  const frontM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, ...CAST_SOFT })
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
            if (length(pa - ba * u) < ${fore0.toFixed(1)}) keep = true;
            if (skin && distance(r, uHand[i].xy) < uHand[i].z) keep = true;
          }
          if (r.y > ${clipY.toFixed(1)}) keep = false;
          if (!keep) discard;
        }`,
      )
  }
  frontM.customProgramCacheKey = () => 's27i-front-' + key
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

/* ------------------------------------------------------------------ from Session 26 h.tsx: a hand's world point, role clothing */

/** the hand of the frame the sprite is showing, in the world (a prop in that hand goes here) */
function handWorld(side: 'L' | 'R', sh: number, arm: Arm, h: number, root: THREE.Vector3, camera: THREE.Camera, out: THREE.Vector3, near = 0.06) {
  rigToWorld(handPt(side, sh, arm), h, root, camera, out)
  return towardCamera(out, camera, near)
}
const BLAZER = (color: string, edge: string) => (
  <g data-part="blazer">
    <path d="M 150 212 L 186 210 L 200 300 L 172 360 L 150 360 Z" fill={color} stroke={edge} strokeWidth={2} strokeLinejoin="round" />
    <path d="M 250 212 L 214 210 L 200 300 L 228 360 L 250 360 Z" fill={color} stroke={edge} strokeWidth={2} strokeLinejoin="round" />
    <path d="M 186 210 L 176 246 L 192 258 Z M 214 210 L 224 246 L 208 258 Z" fill={edge} opacity={0.55} />
    <circle cx={204} cy={318} r={3.2} fill={edge} />
    <circle cx={204} cy={338} r={3.2} fill={edge} />
  </g>
)
const TIE = (col: string) => (
  <g data-part="tie">
    <path d="M 194 212 L 206 212 L 209 226 L 204 300 L 200 308 L 196 300 L 191 226 Z" fill={col} />
  </g>
)
/** a bag on a strap across the body (a traveller) */
const BAG = (strap: string, bag: string) => (
  <g data-part="bag">
    <path d="M 168 212 L 236 352" stroke={strap} strokeWidth={6} strokeLinecap="round" fill="none" />
    <rect x={222} y={344} width={40} height={32} rx={7} fill={bag} stroke={strap} strokeWidth={2.5} />
    <rect x={222} y={344} width={40} height={11} rx={5} fill={strap} opacity={0.6} />
  </g>
)
/** a bag on the other side (the mirrored queue) */
const BAG_L = (strap: string, bag: string) => (
  <g data-part="bag">
    <path d="M 232 212 L 164 352" stroke={strap} strokeWidth={6} strokeLinecap="round" fill="none" />
    <rect x={138} y={344} width={40} height={32} rx={7} fill={bag} stroke={strap} strokeWidth={2.5} />
    <rect x={138} y={344} width={40} height={11} rx={5} fill={strap} opacity={0.6} />
  </g>
)
/** backpack straps over both shoulders */
const STRAPS = (col: string) => (
  <g data-part="straps">
    <path d="M 160 214 L 166 330 M 240 214 L 234 330" stroke={col} strokeWidth={9} strokeLinecap="round" fill="none" />
  </g>
)
const both = (...fs: ((k: Skin) => Skin)[]) => (k: Skin): Skin => fs.reduce((a, f) => f(a), k)

/** the arm that puts the hand on rig point p, the elbow kept low */
const lowIk = (side: 'L' | 'R', sh: number, p: Pt): Arm => {
  const a = ik2(side, sh, p, false)
  const d = ik2(side, sh, p, true)
  return Math.cos(a.s * DEG) >= Math.cos(d.s * DEG) ? a : d
}

/** a white glyph (never a letter): the shapes the "words" and the provider plates are made of */
type Glyph = 'circle' | 'triangle' | 'diamond'
function glyph(g: CanvasRenderingContext2D, s: Glyph, cx: number, cy: number, r: number) {
  g.beginPath()
  if (s === 'circle') g.arc(cx, cy, r * 0.82, 0, TAU)
  else if (s === 'triangle') {
    g.moveTo(cx, cy - r * 0.92)
    g.lineTo(cx + r * 0.95, cy + r * 0.72)
    g.lineTo(cx - r * 0.95, cy + r * 0.72)
  } else {
    g.moveTo(cx, cy - r)
    g.lineTo(cx + r * 0.78, cy)
    g.lineTo(cx, cy + r)
    g.lineTo(cx - r * 0.78, cy)
  }
  g.closePath()
  g.fill()
}

/* ================================================================== T08 · the same grammar everywhere / IaC across providers */

const L08 = 7.2
const PH08 = 2.4
const F08 = 86
/* two tiles swapped, two still to go: the frame the same, the words changing */
const HOLD08 = 1.15
const FL = { lead: 0.45, gap: 0.36, dur: 0.32 }
/* the three "languages" (countries in the everyday card, providers in the concept card): a colour and a shape each */
const SET_COL = ['#2D63FB', '#14B8A6', '#F2A93B']
const SET_GLYPH: Glyph[] = ['circle', 'triangle', 'diamond']
/* how many shapes each word has, per set: the words differ in length, the slots never do */
const WORD_N = [
  [2, 1, 3, 2],
  [3, 1, 2, 2],
  [2, 2, 3, 1],
]

/** tile k at loop time c: the set it shows and its turn about y (edge-on at the swap, so the change is never seen) */
function flip08(k: number, c: number) {
  const cc = mod(c, L08)
  const p = Math.floor(cc / PH08)
  const u = cc - p * PH08
  const t0 = FL.lead + FL.gap * k
  if (u < t0) return { set: p % 3, ang: 0 }
  if (u >= t0 + FL.dur) return { set: (p + 1) % 3, ang: 0 }
  const q = (u - t0) / FL.dur
  return q < 0.5 ? { set: p % 3, ang: (Math.PI / 2) * sm(q * 2) } : { set: (p + 1) % 3, ang: -(Math.PI / 2) * (1 - sm((q - 0.5) * 2)) }
}
/** the globe's turn / the provider clouds' order: 0..3 over the loop, one eased step at the start of each beat */
const turn08 = (c: number) => {
  const cc = mod(c, L08)
  const p = Math.floor(cc / PH08)
  return p + seg(cc - p * PH08, 0.05, 0.55)
}
/** the slot the wave is on, 0..3 (where the teacher looks and presents) */
const pointer08 = (c: number) => {
  const u = mod(c, PH08)
  return 3 * clamp01((u - FL.lead - FL.dur / 2) / (3 * FL.gap))
}
/** her left hand on the globe: it reaches at the end of a beat, turns the globe at the start of the next, lets go */
const globeHand08 = (c: number) => hold(mod(c + 0.4, PH08), 0.05, 0.38, 1.0, 1.3)
const swipe08 = (c: number) => seg(mod(c + 0.4, PH08), 0.45, 0.95)
/** her right arm presents the board while the words change */
const present08 = (c: number) => hold(mod(c, PH08), 0.4, 0.7, 1.95, 2.25)

/** one word: n shapes of a set, white on the tile's colour (the tile's own colour is the box behind) */
function wordTex(set: number, n: number, w: number, h: number) {
  const pw = Math.round(w * 400)
  const ph = Math.round(h * 400)
  return canvasTex(pw, ph, (g) => {
    g.clearRect(0, 0, pw, ph)
    g.fillStyle = '#FFFFFF'
    const r = Math.min(ph * 0.36, pw / (n * 2.5))
    const step = pw / n
    for (let i = 0; i < n; i++) glyph(g, SET_GLYPH[set], step * (i + 0.5), ph / 2, r)
  })
}
/** a flip tile: a rounded block in the set's colour and its word on the front; `show(set, ang)` swaps and turns it */
function flipTile(w: number, h: number, d: number, n: (set: number) => number, big = false) {
  const g = new THREE.Group()
  const m = new THREE.MeshStandardMaterial({ color: SET_COL[0], roughness: 0.38, metalness: 0.05, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.06 })
  g.add(box(w, h, d, m, [0, 0, 0], Math.min(0.018, h * 0.18)))
  const tex = [0, 1, 2].map((s) => (big ? wordTex(s, 1, w - 0.04, h - 0.03) : wordTex(s, n(s), w - 0.03, h - 0.04)))
  const face = picture(tex[0], big ? w - 0.04 : w - 0.03, big ? h - 0.03 : h - 0.04, [0, 0, d / 2 + 0.002])
  g.add(face)
  let cur = -1
  const show = (set: number, ang: number) => {
    if (set !== cur) {
      cur = set
      m.color.set(SET_COL[set])
      ;(face.material as THREE.MeshBasicMaterial).map = tex[set]
      ;(face.material as THREE.MeshBasicMaterial).needsUpdate = true
    }
    g.rotation.y = ang
  }
  show(0, 0)
  return { g, show }
}

/* ------------------------------------------------------------------ T08 everyday: the classroom board */

const WALL08 = -1.5
const BD = { x: 0.22, y: 1.2, z: WALL08 + 0.035, w: 1.72, h: 0.84 }
const GLOBE = { x: -1.8, y: 1.0, z: -1.22, r: 0.19 }
/* review round 2 (user, 2026-12-09, "no awkward elbow bending"): she stands 0.115 m further right, halfway between
   the globe and the board's edge, so each hand meets its target with the elbow down at her side (at -1.22 the globe
   was at her left shoulder and the upper arm folded across her body) */
const TEACH08 = [-1.105, -0.92] as const
const CAM08: V3 = [-0.45, 1.42, 4.7]
const SLOT_W = [0.3, 0.2, 0.36, 0.26]
const SLOT_H = 0.17
const SLOT_GAP = 0.1
const ROW_Y = 0.07
/* the slots' centres along the board (its own x), the full stop after the last */
const SLOT_X = (() => {
  const total = SLOT_W.reduce((a, b) => a + b, 0) + 3 * SLOT_GAP + 0.08
  let x = -total / 2
  return SLOT_W.map((w) => {
    const c = x + w / 2
    x += w + SLOT_GAP
    return c
  })
})()
const BPX = 200
/** the board's face: the slot pattern (dashed outlines, the joints, the full stop, a mark under each slot); never changes */
function boardTex() {
  const pw = BD.w * BPX
  const ph = BD.h * BPX
  const X = (x: number) => (x + BD.w / 2) * BPX
  const Y = (y: number) => (BD.h / 2 - y) * BPX
  return canvasTex(pw, ph, (g) => {
    g.fillStyle = '#FCFDFF'
    g.fillRect(0, 0, pw, ph)
    const ink = '#2B3F86'
    g.strokeStyle = ink
    g.fillStyle = ink
    g.lineCap = 'round'
    SLOT_W.forEach((w, k) => {
      const x0 = X(SLOT_X[k] - w / 2 - 0.014)
      const y0 = Y(ROW_Y + SLOT_H / 2 + 0.014)
      g.setLineDash([7, 5])
      g.lineWidth = 2.2
      g.globalAlpha = 0.55
      g.beginPath()
      g.roundRect(x0, y0, (w + 0.028) * BPX, (SLOT_H + 0.028) * BPX, 6)
      g.stroke()
      g.setLineDash([])
      g.globalAlpha = 0.85
      /* the mark under each slot: one line, two lines, a wave, a dashed line */
      const ux0 = X(SLOT_X[k] - w / 2 + 0.01)
      const ux1 = X(SLOT_X[k] + w / 2 - 0.01)
      const uy = Y(ROW_Y - SLOT_H / 2 - 0.06)
      g.lineWidth = 3
      g.beginPath()
      if (k === 0) {
        g.moveTo(ux0, uy)
        g.lineTo(ux1, uy)
      } else if (k === 1) {
        g.moveTo(ux0, uy - 3)
        g.lineTo(ux1, uy - 3)
        g.moveTo(ux0, uy + 4)
        g.lineTo(ux1, uy + 4)
      } else if (k === 2) {
        for (let x = ux0; x <= ux1; x += 2) {
          const y = uy + 3.5 * Math.sin(((x - ux0) / 14) * TAU)
          if (x === ux0) g.moveTo(x, y)
          else g.lineTo(x, y)
        }
      } else {
        g.setLineDash([9, 7])
        g.moveTo(ux0, uy)
        g.lineTo(ux1, uy)
      }
      g.stroke()
      g.setLineDash([])
      /* the joint to the next slot */
      if (k < 3) {
        const jx = SLOT_X[k] + w / 2 + SLOT_GAP / 2
        g.lineWidth = 4.5
        g.beginPath()
        g.moveTo(X(jx - 0.018), Y(ROW_Y))
        g.lineTo(X(jx + 0.018), Y(ROW_Y))
        g.stroke()
      }
    })
    /* the full stop */
    g.beginPath()
    g.arc(X(SLOT_X[3] + SLOT_W[3] / 2 + 0.05), Y(ROW_Y - SLOT_H / 2 + 0.02), 5.5, 0, TAU)
    g.fill()
    /* the arcs that tie the slots into one sentence (the grammar), under the marks */
    g.globalAlpha = 0.4
    g.lineWidth = 2.2
    const ay = Y(ROW_Y - SLOT_H / 2 - 0.11)
    for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) {
      const xa = X(SLOT_X[a])
      const xb = X(SLOT_X[b])
      g.beginPath()
      g.moveTo(xa, ay)
      g.quadraticCurveTo((xa + xb) / 2, ay + 24, xb, ay)
      g.stroke()
    }
    g.globalAlpha = 1
  })
}

/** the globe's map: soft land shapes on a blue sea (equirectangular) */
const globeTex = () =>
  canvasTex(256, 128, (g) => {
    g.fillStyle = '#A9C8FF'
    g.fillRect(0, 0, 256, 128)
    g.fillStyle = '#A7D27F'
    const land: [number, number, number, number, number][] = [
      [40, 40, 26, 16, 0.3], [52, 62, 12, 22, -0.2], [70, 92, 14, 18, 0.2], [118, 38, 30, 14, 0.1], [128, 58, 14, 12, 0.4],
      [136, 84, 14, 18, -0.3], [178, 42, 34, 16, 0.0], [196, 64, 14, 10, 0.5], [214, 96, 18, 10, 0.2], [238, 36, 14, 8, 0.3], [12, 30, 12, 8, 0],
    ]
    for (const [x, y, rx, ry, a] of land) {
      g.beginPath()
      g.ellipse(x, y, rx, ry, a, 0, TAU)
      g.fill()
    }
    g.fillStyle = '#F2F6FF'
    g.fillRect(0, 0, 256, 7)
    g.fillRect(0, 121, 256, 7)
  })

function setupT08Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM08, [CAM08[0], 1.0, -0.95], 28)
  lights(scene, [-0.4, 1.0, -1.0], 2.2, 4)
  scene.background = new THREE.Color('#EEF3FB')
  scene.add(floorPlane(16, 12, mat('#ffffff', { map: plankTex('#E4D3B4', '#D2BD97', [10, 8]), roughness: 0.8 }), [0, 0, 1]))
  scene.add(flat(box(16, 4.4, 0.06, mat('#EEF2F9', { roughness: 0.95, emissive: new THREE.Color('#EEF2F9'), emissiveIntensity: 0.35 }), [0, 2.2, WALL08 - 0.03])))
  scene.add(flat(box(16, 0.1, 0.03, mat('#2B3F86', { roughness: 0.6 }), [0, 0.05, WALL08 + 0.015])))
  /* the board on the wall: aluminium frame, the slot pattern, a tray with three markers */
  const metal = mat('#AEB7C6', { roughness: 0.35, metalness: 0.35 })
  scene.add(box(BD.w + 0.07, BD.h + 0.07, 0.03, metal, [BD.x, BD.y, BD.z - 0.015], 0.012))
  scene.add(picture(boardTex(), BD.w, BD.h, [BD.x, BD.y, BD.z + 0.002], { transparent: false }))
  scene.add(box(BD.w * 0.6, 0.025, 0.07, metal, [BD.x, BD.y - BD.h / 2 - 0.045, BD.z + 0.03], 0.008))
  ;['#2B3F86', '#2D63FB', '#E4578F'].forEach((col, i) => {
    const mk = cyl(0.011, 0.011, 0.12, mat(col, { roughness: 0.4 }), [BD.x - 0.3 + i * 0.16, BD.y - BD.h / 2 - 0.02, BD.z + 0.035], 12)
    mk.rotation.z = Math.PI / 2
    scene.add(flat(mk))
  })
  /* the four word tiles in their slots */
  const tz = BD.z + 0.03
  const tiles = SLOT_W.map((w, k) => {
    const t = flipTile(w - 0.012, SLOT_H - 0.012, 0.035, (s) => WORD_N[s][k])
    t.g.position.set(BD.x + SLOT_X[k], BD.y + ROW_Y, tz)
    scene.add(t.g)
    return t
  })
  /* the globe on its floor stand, left of the teacher: one pin per country, the pin facing the room is the language on
     the board; she turns it at the start of each beat */
  const wood = mat('#B07D4E', { roughness: 0.55 })
  const brass = mat('#C9A24A', { roughness: 0.3, metalness: 0.6 })
  scene.add(cyl(0.17, 0.2, 0.03, wood, [GLOBE.x, 0.015, GLOBE.z]))
  scene.add(cyl(0.024, 0.03, GLOBE.y - GLOBE.r - 0.06, wood, [GLOBE.x, (GLOBE.y - GLOBE.r - 0.06) / 2, GLOBE.z], 14))
  scene.add(cyl(0.05, 0.03, 0.06, brass, [GLOBE.x, GLOBE.y - GLOBE.r - 0.05, GLOBE.z], 14))
  const tilt = new THREE.Group()
  tilt.position.set(GLOBE.x, GLOBE.y, GLOBE.z)
  tilt.rotation.z = 0.35
  scene.add(tilt)
  /* the meridian half-ring round its left side, from the stand to the top of the axis */
  const ring = new THREE.Mesh(new THREE.TorusGeometry(GLOBE.r + 0.022, 0.008, 8, 48, Math.PI), brass)
  ring.rotation.z = Math.PI / 2
  tilt.add(ring)
  const spin = new THREE.Group()
  tilt.add(spin)
  spin.add(mesh(new THREE.SphereGeometry(GLOBE.r, 44, 30), mat('#ffffff', { map: globeTex(), roughness: 0.45 })))
  const bearing = Math.atan2(CAM08[0] - GLOBE.x, CAM08[2] - GLOBE.z)
  const pins = [0, 1, 2].map((j) => {
    const phi = bearing + (TAU / 3) * j
    const lat = 0.3
    const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(lat), Math.sin(lat), Math.cos(phi) * Math.cos(lat))
    const pm = glowM(SET_COL[j], SET_COL[j], { roughness: 0.3 })
    const head = sphere(0.036, pm, [0, 0, 0])
    head.position.copy(dir.clone().multiplyScalar(GLOBE.r + 0.06))
    const stick = cyl(0.006, 0.006, 0.07, mat('#FFFFFF', { roughness: 0.4 }), [0, 0, 0], 8)
    stick.position.copy(dir.clone().multiplyScalar(GLOBE.r + 0.026))
    stick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    spin.add(flat(stick), head)
    return pm
  })
  /* ---- the teacher between the globe and the board ---- */
  const tb = body(who(CAST_PRESETS.meera, { name: 'Teacher', gender: 'female', skinTone: 'wheatish', hair: { style: 'bun', color: 'black' }, outfit: { top: 'blouse', topColor: '#B04A6B', bottom: 'trousers', bottomColor: '#2B3352', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', earrings: true, watch: true } }), [TEACH08[0], 0, TEACH08[1]], 1.66)
  const shR = { x: 200 + (tb.sh - 6), y: 205 }
  /* her presenting hand: an open palm just outside the board's left edge (it never covers a tile), the elbow down at
     her side and the forearm raised toward the board; it lifts a little as the change runs along the row (review
     round 2: the old pose aimed the whole arm along the row and stopped it short, bending the elbow back) */
  const edge = worldToRig(v3([BD.x - BD.w / 2 - 0.05, BD.y + ROW_Y, BD.z]), tb.root, tb.h, camera)
  const presentArm = (c: number): Arm => lowIk('R', tb.sh, { x: edge.x, y: shR.y + 52 - 14 * (pointer08(c) / 3) })
  /* the left hand: on the globe's right side, then along its front as it turns (the hand travels with the surface) */
  const gp = (a: number) => v3([GLOBE.x + Math.sin(a) * (GLOBE.r + 0.01), GLOBE.y + 0.02, GLOBE.z + Math.cos(a) * (GLOBE.r + 0.01)])
  const touch0 = worldToRig(gp(bearing + 1.05), tb.root, tb.h, camera)
  const touch1 = worldToRig(gp(bearing + 0.2), tb.root, tb.h, camera)
  const globeArm = (c: number): Arm => {
    const k = swipe08(c)
    return lowIk('L', tb.sh, { x: lerp(touch0.x, touch1.x, k), y: lerp(touch0.y, touch1.y, k) })
  }
  const poseT = (p: Pose, c: number) => {
    setArms(p, mixArm(REST, globeArm(c), globeHand08(c)), mixArm(REST, presentArm(c), present08(c)))
    pointHand(p, present08(c), 'R')
    /* she looks at the globe as she turns it, along the board while the words change, at the class between */
    lookAt(p, 0.15, 1, 0.05)
    lookAt(p, -0.85, globeHand08(c), -0.25)
    lookAt(p, 0.55 + 0.4 * (pointer08(c) / 3), present08(c), -0.05)
    to(p, 'lean', -2.5, globeHand08(c))
    to(p, 'lean', 2.5, present08(c))
  }
  const HB = devHold(HOLD08)
  const tp = person({ config: tb.cfg, seed: 2781, faces: [[0, 'thinking'], [0.6, 'happy'], [1.9, 'proud'], [2.3, 'thinking'], [3.0, 'happy'], [4.3, 'proud'], [4.7, 'thinking'], [5.4, 'happy'], [6.7, 'proud']], pose: poseT, loop: L08, height: tb.h, frames: F08, redraw, holdT: HB })
  tp.object.position.copy(tb.root)
  scene.add(tp.object)
  const clk = slideClock('S27T08', scene, HB, [tp])
  return (t: number) => {
    const c = mod(clk.time(t), L08)
    tp.update(c, camera)
    tiles.forEach((tl, k) => {
      const f = flip08(k, c)
      tl.show(f.set, f.ang)
    })
    const tr = turn08(c)
    spin.rotation.y = -(TAU / 3) * tr
    pins.forEach((pm, j) => {
      /* the pin facing the room glows */
      const d = Math.abs(((tr - j + 4.5) % 3) - 1.5)
      pm.emissiveIntensity = 0.9 * clamp01(1 - d * 1.6)
    })
  }
}

/* ------------------------------------------------------------------ T08 concept: one resource block, three providers */

const BLK = { x: 0, base: 0.12, w: 1.34, h: 1.0, d: 0.16, z: -1.0 }
const BLK_Y = BLK.base + BLK.h / 2
const BLK_F = BLK.z + BLK.d / 2
/* rows: the type plate, then three argument rails (y from the block's centre) */
const PLATE = { y: 0.28, w: 0.46, h: 0.2 }
const ARG_Y = [0.03, -0.17, -0.37]
const ARG_W = [SLOT_W[1], SLOT_W[2], SLOT_W[3]]
const ARG_X = 0.12
const CLOUDS: V3[] = [
  [-1.22, 1.62, -1.45],
  [0, 1.92, -1.7],
  [1.22, 1.62, -1.45],
]

function setupT08Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  setCam(camera, [0.0, 1.38, 4.6], [0.0, 0.98, -0.9], 29)
  lights(scene, [0, 1.0, -1.0], 2.2, 4)
  scene.background = new THREE.Color('#EEF3FB')
  scene.add(floorPlane(16, 12, mat('#ffffff', { map: tileTex('#E3EAF8', '#CCD7EC', 4, [16, 12]), roughness: 0.85 }), [0, 0, 1]))
  scene.add(flat(box(16, 4.4, 0.05, mat('#E3ECFC', { roughness: 0.95, emissive: new THREE.Color('#E3ECFC'), emissiveIntensity: 0.45 }), [0, 2.2, -2.1])))
  /* the plinth and the block's frame: navy, a lighter face, the bracket down its left side */
  scene.add(box(BLK.w + 0.24, BLK.base, 0.5, mat('#FFFFFF', { roughness: 0.4 }), [BLK.x, BLK.base / 2, BLK.z + 0.05], 0.03))
  scene.add(flat(box(BLK.w + 0.26, 0.018, 0.012, mat('#2D63FB', { roughness: 0.4 }), [BLK.x, BLK.base - 0.03, BLK.z + 0.302])))
  scene.add(box(BLK.w, BLK.h, BLK.d, mat('#1F2E63', { roughness: 0.38, metalness: 0.15 }), [BLK.x, BLK_Y, BLK.z], 0.04))
  scene.add(flat(box(BLK.w - 0.08, BLK.h - 0.08, 0.006, mat('#283C82', { roughness: 0.5 }), [BLK.x, BLK_Y, BLK_F + 0.002], 0.03)))
  const pale = mat('#9DB4F5', { roughness: 0.4, emissive: new THREE.Color('#9DB4F5'), emissiveIntensity: 0.25 })
  /* the braces: a bracket down each side of the body */
  const yTop = BLK_Y + PLATE.y + 0.02
  const yBot = BLK_Y + ARG_Y[2] - 0.08
  for (const sd of [-1, 1]) {
    const bx = BLK.x + sd * (BLK.w / 2 - 0.1)
    scene.add(flat(box(0.024, yTop - yBot, 0.02, pale, [bx, (yTop + yBot) / 2, BLK_F + 0.012], 0.008)))
    for (const y of [yTop, yBot]) scene.add(flat(box(0.07, 0.024, 0.02, pale, [bx - sd * 0.023, y, BLK_F + 0.012], 0.008)))
  }
  /* the fixed parts of each row: a key bar on the left, a joint, the slot's recess; the plate row has its name nub */
  const keyM = mat('#C9D6FA', { roughness: 0.45 })
  const recess = mat('#18245A', { roughness: 0.6 })
  scene.add(flat(box(0.15, 0.06, 0.02, keyM, [BLK.x - 0.37, BLK_Y + PLATE.y, BLK_F + 0.012], 0.02)))
  scene.add(flat(box(0.13, 0.06, 0.02, keyM, [BLK.x + 0.38, BLK_Y + PLATE.y, BLK_F + 0.012], 0.02)))
  scene.add(flat(box(PLATE.w + 0.03, PLATE.h + 0.03, 0.008, recess, [BLK.x + 0.01, BLK_Y + PLATE.y, BLK_F + 0.005], 0.02)))
  ARG_Y.forEach((y, i) => {
    scene.add(flat(box(0.18, 0.05, 0.02, keyM, [BLK.x - 0.3, BLK_Y + y, BLK_F + 0.012], 0.018)))
    scene.add(flat(box(0.04, 0.014, 0.016, pale, [BLK.x - 0.15, BLK_Y + y, BLK_F + 0.01], 0.006)))
    scene.add(flat(box(ARG_W[i] + 0.03, SLOT_H - 0.03 + 0.03, 0.008, recess, [BLK.x + ARG_X, BLK_Y + y, BLK_F + 0.005], 0.02)))
  })
  /* the four swapping parts: the type plate (one big shape) and the three argument tiles (the same words as the board) */
  const plate = flipTile(PLATE.w, PLATE.h, 0.04, () => 1, true)
  plate.g.position.set(BLK.x + 0.01, BLK_Y + PLATE.y, BLK_F + 0.026)
  scene.add(plate.g)
  const args = ARG_W.map((w, i) => {
    const t = flipTile(w, SLOT_H - 0.03, 0.035, (s) => WORD_N[s][i + 1])
    t.g.position.set(BLK.x + ARG_X, BLK_Y + ARG_Y[i], BLK_F + 0.024)
    scene.add(t.g)
    return t
  })
  const parts = [plate, ...args]
  /* the three provider clouds: soft white puffs, each with its shape on a badge; the one in use lifts and lights */
  const clouds = CLOUDS.map((p, j) => {
    const g = new THREE.Group()
    g.position.set(...p)
    const cm = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55, emissive: new THREE.Color(SET_COL[j]), emissiveIntensity: 0 })
    for (const [x, y, z, r] of [[-0.2, 0, 0, 0.14], [-0.04, 0.07, 0.02, 0.19], [0.15, 0.02, 0, 0.15], [0.29, -0.03, -0.02, 0.1], [-0.33, -0.04, -0.02, 0.09], [0.04, -0.05, 0.06, 0.14]] as const) g.add(flat(sphere(r, cm, [x, y, z])))
    const badgeTex = canvasTex(64, 64, (k) => {
      k.fillStyle = SET_COL[j]
      k.beginPath()
      k.arc(32, 32, 31, 0, TAU)
      k.fill()
      k.fillStyle = '#FFFFFF'
      glyph(k, SET_GLYPH[j], 32, 33, 17)
    })
    const badge = picture(badgeTex, 0.17, 0.17, [0, -0.03, 0.24], { depthWrite: false, depthTest: false })
    badge.renderOrder = 3
    g.add(badge)
    const glow = softGlow(SET_COL[j], 1.0)
    glow.position.set(0, 0, -0.25)
    g.add(glow)
    scene.add(g)
    return { g, cm, glow, base: v3(p) }
  })
  /* a light line from each cloud down to the block's top; the one in use carries a pulse into the plate */
  const lines = CLOUDS.map((p, j) => {
    const m = new THREE.MeshStandardMaterial({ color: '#B8C6E6', roughness: 0.5, emissive: new THREE.Color(SET_COL[j]), emissiveIntensity: 0 })
    const topY = BLK.base + BLK.h + 0.002
    const tx = BLK.x + (j - 1) * 0.36
    const zl = BLK.z - 0.02
    const pts = j === 1 ? [v3([p[0], p[1] - 0.16, zl]), v3([tx, topY, zl])] : [v3([p[0], p[1] - 0.14, zl]), v3([p[0], topY + 0.18, zl]), v3([tx, topY + 0.18, zl]), v3([tx, topY, zl])]
    const lp = lightPath(pts, 0.06, 0.009, m)
    lp.draw(1)
    scene.add(lp.mesh)
    return { ...lp, m }
  })
  const bead = sphere(0.026, new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), [0, 0, 0])
  const beadGlow = softGlow('rgba(91,136,255,0.9)', 0.26)
  scene.add(bead, beadGlow)
  const clk = slideClock('S27T08', scene, devHold(HOLD08), [])
  return (t: number) => {
    const c = mod(clk.time(t), L08)
    parts.forEach((pt, k) => {
      const f = flip08(k, c)
      pt.show(f.set, f.ang)
    })
    const tr = turn08(c)
    clouds.forEach((cl, j) => {
      const d = Math.abs(((tr - j + 4.5) % 3) - 1.5)
      const on = clamp01(1 - d * 1.6)
      cl.g.position.copy(cl.base)
      cl.g.position.y += 0.07 * on + 0.015 * Math.sin((c / L08) * TAU * 3 + j * 2.1)
      cl.cm.emissiveIntensity = 0.28 * on
      setOp(cl.glow, 0.55 * on)
      lines[j].m.emissiveIntensity = 0.7 * on
    })
    /* the pulse: from the cloud in use, down its line into the block, landing as the plate turns */
    const cc = mod(c, L08)
    const p = Math.floor(cc / PH08)
    const u = cc - p * PH08
    const k = (u - 0.12) / 0.45
    const on = k >= 0 && k <= 1
    bead.visible = on
    if (on) lines[(p + 1) % 3].path.getPointAt(sm(k), bead.position)
    beadGlow.position.copy(bead.position)
    beadGlow.quaternion.copy(camera.quaternion)
    setOp(beadGlow, on ? 0.9 : 0)
  }
}

/* ================================================================== T13 · two ticket counters open together / active-active */

const L13 = 5.4
const F13 = 66
/* both passengers holding their tickets, both seat boards showing both sales */
const HOLD13 = 2.62
const WALL13 = -1.75
const BX = [-0.68, 0.68]
const BOOTH = { w: 0.98, h: 2.05, zf: -0.74, zb: -1.5 }
const LEDGE = { y: 1.0, z0: -0.92, z1: -0.6 }
const TRAY_Z = -0.665
const TRAY_X = 0.3
const PRN_Z = -0.83
const HEAD_Y = 1.905
const BOOTH_COL = ['#2D63FB', '#14B8A6']
const T13 = {
  clerk: [[0, 0], [0.25, 0], [0.6, 1], [0.8, 1], [1.25, 2], [1.4, 2], [1.8, 0], [L13, 0]] as [number, number][],
  print: [0.5, 0.8] as const,
  carry: [0.8, 1.25] as const,
  take: 1.92,
  pocket: [2.93, 3.05] as const,
  sale: 1.92,
  sync: [1.97, 2.55] as const,
  clear: 5.12,
  /* review round 1 (user, 2026-12-07): the served one leaves, and only then does the line step up */
  exit: [3.3, 4.15] as const,
  fade: [3.6, 4.15] as const,
  move: [4.2, 5.2] as const,
}
/* the everyday card's people take turns: four per counter, so its loop is four cycles (the concept card's dots are all
   alike and loop every cycle; both read the one clock, beat for beat) */
const CYC13 = 4
/* a traveller's serve clip (stand, take, look, pocket, walk out) and step clip (one place along the line) */
const SERVE13 = 4.2
const F13S = 50
const MOVE13 = T13.move[1] - T13.move[0]
const F13M = 12
/** which way the counter's inside is (toward the hall's middle): +1 for A, -1 for B */
const inSide = (b: number) => (b === 0 ? 1 : -1)

/** an arm keyed in joint angles: keys [t, pose index] (eased between keys), so a move never jumps between the two
 *  elbow solutions of a reach */
function keyArm(keys: [number, number][], arms: Arm[], c: number): Arm {
  for (let i = 1; i < keys.length; i++) {
    if (c <= keys[i][0]) {
      const [t0, a] = keys[i - 1]
      const [t1, b] = keys[i]
      return mixArm(arms[a], arms[b], t1 > t0 ? sm((c - t0) / (t1 - t0)) : 1)
    }
  }
  return arms[keys[keys.length - 1][1]]
}
/** the seat board on a counter: two rows of four seats; bit 1 = its own sale lit, bit 2 = the other counter's */
const SEAT_A = 2
const SEAT_B = 5
function seatPaint(b: number) {
  return (g: CanvasRenderingContext2D, s: number) => {
    rr(g, 0, 0, 120, 46, 6, '#16214D')
    for (let i = 0; i < 8; i++) {
      const x = 10 + (i % 4) * 26
      const y = 7 + Math.floor(i / 4) * 18
      const own = (b === 0 ? SEAT_A : SEAT_B) === i && s & 1
      const other = (b === 0 ? SEAT_B : SEAT_A) === i && s & 2
      const col = own ? BOOTH_COL[b] : other ? BOOTH_COL[1 - b] : '#3A4D8F'
      rr(g, x, y, 22, 14, 3.5, col)
      if (own || other) rr(g, x + 3, y + 2.5, 16, 3, 1.5, 'rgba(255,255,255,0.55)')
    }
  }
}
const seatState = (c: number) => (c >= T13.sale && c < T13.clear ? 1 : 0) | (c >= T13.sync[1] && c < T13.clear ? 2 : 0)

/** a ticket: a pale card with a coloured band and a dashed tear line (no letters) */
const ticketTex = (b: number) =>
  canvasTex(80, 40, (g) => {
    rr(g, 0, 0, 80, 40, 5, '#FFE6A3')
    rr(g, 0, 0, 22, 40, 5, BOOTH_COL[b])
    g.fillStyle = BOOTH_COL[b]
    g.fillRect(16, 0, 6, 40)
    g.strokeStyle = '#C8A55A'
    g.setLineDash([3, 3])
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(58, 4)
    g.lineTo(58, 36)
    g.stroke()
    g.setLineDash([])
    rr(g, 28, 9, 24, 5, 2.5, '#E0C27C')
    rr(g, 28, 19, 18, 5, 2.5, '#E0C27C')
    rr(g, 28, 29, 22, 4, 2, '#EAD4A0')
  })
const TICKET = { w: 0.22, h: 0.11 }

/** the station hall: stone floor, the back wall with two tall windows and the departure board between them */
function hall13(scene: THREE.Scene) {
  scene.background = new THREE.Color('#EAF0F8')
  scene.add(floorPlane(18, 12, mat('#ffffff', { map: tileTex('#E6E9F0', '#D3D9E4', 2, [18, 12]), roughness: 0.75 }), [0, 0, 1]))
  scene.add(flat(box(18, 4.6, 0.06, mat('#EEF1F7', { roughness: 0.95, emissive: new THREE.Color('#EEF1F7'), emissiveIntensity: 0.35 }), [0, 2.3, WALL13 - 0.03])))
  scene.add(flat(box(18, 0.12, 0.03, mat('#2B3F86', { roughness: 0.6 }), [0, 0.06, WALL13 + 0.015])))
  /* two tall arched windows, sky behind the panes */
  const sky = canvasTex(60, 120, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 120)
    gr.addColorStop(0, '#CFE2FF')
    gr.addColorStop(1, '#F2F7FF')
    g.fillStyle = gr
    g.beginPath()
    g.moveTo(0, 120)
    g.lineTo(0, 30)
    g.arc(30, 30, 30, Math.PI, 0)
    g.lineTo(60, 120)
    g.fill()
    g.strokeStyle = '#FFFFFF'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(30, 0)
    g.lineTo(30, 120)
    g.moveTo(0, 62)
    g.lineTo(60, 62)
    g.moveTo(0, 92)
    g.lineTo(60, 92)
    g.stroke()
  })
  for (const x of [-1.95, 1.95]) {
    scene.add(flat(box(0.7, 1.4, 0.02, mat('#D9E0EC', { roughness: 0.6 }), [x, 2.12, WALL13 + 0.01], 0.02)))
    scene.add(picture(sky, 0.6, 1.2, [x, 2.12, WALL13 + 0.024]))
  }
}

/** a counter: lower wall, ledge, side posts, the header with its open lamp and seat board, the roof; the printer and tray */
function booth13(scene: THREE.Scene, b: number) {
  const x = BX[b]
  const s = inSide(b)
  const { w, h, zf, zb } = BOOTH
  const d = zf - zb
  const zc = (zf + zb) / 2
  const shell = mat('#F7F8FC', { roughness: 0.6 })
  const trim = mat('#22336B', { roughness: 0.45 })
  /* back and sides, the inside a soft blue */
  scene.add(flat(box(w, h, 0.04, mat('#DCE5F7', { roughness: 0.9 }), [x, h / 2, zb])))
  for (const k of [-1, 1]) scene.add(box(0.05, h, d, shell, [x + k * (w / 2 - 0.025), h / 2, zc]))
  /* the lower front wall with a band in the counter's colour */
  scene.add(box(w, LEDGE.y, 0.06, shell, [x, LEDGE.y / 2, zf]))
  scene.add(flat(box(w + 0.002, 0.07, 0.062, mat(BOOTH_COL[b], { roughness: 0.4 }), [x, 0.62, zf])))
  scene.add(flat(box(w, 0.06, 0.004, trim, [x, 0.08, zf + 0.032])))
  /* the ledge (out front and in), a dark tray let into it */
  scene.add(box(w + 0.06, 0.04, LEDGE.z1 - LEDGE.z0, mat('#C9D2E3', { roughness: 0.35 }), [x, LEDGE.y + 0.02, (LEDGE.z0 + LEDGE.z1) / 2], 0.01))
  /* the tray in front of the printer (review round 2, 2026-12-09: at 0.17 it sat at the clerk's shoulder, so his arm
     crossed his chest to reach it; level with the printer both his reaches keep the elbow down behind the counter) */
  scene.add(flat(box(0.26, 0.006, 0.1, mat('#5B6787', { roughness: 0.6 }), [x - s * TRAY_X, LEDGE.y + 0.041, TRAY_Z])))
  /* the window's posts and header */
  for (const k of [-1, 1]) scene.add(box(0.06, HEAD_Y - LEDGE.y, 0.06, trim, [x + k * (w / 2 - 0.03), (HEAD_Y + LEDGE.y) / 2, zf]))
  scene.add(box(w + 0.02, 0.3, 0.07, trim, [x, HEAD_Y, zf], 0.012))
  scene.add(flat(box(w + 0.022, 0.035, 0.072, mat(BOOTH_COL[b], { roughness: 0.4 }), [x, HEAD_Y - 0.15, zf])))
  scene.add(box(w + 0.08, 0.06, d + 0.1, shell, [x, h + 0.03, zc], 0.015))
  /* the open lamp at the outer end, the seat board at the inner end (the printer below, at the outer end of the ledge) */
  const lampM = glowM('#22C55E', '#BFF0D0', { roughness: 0.3 })
  lampM.emissiveIntensity = 1.4
  scene.add(flat(sphere(0.045, lampM, [x - s * 0.33, HEAD_Y + 0.01, zf + 0.05])))
  const lampGlow = softGlow('rgba(34,197,94,0.9)', 0.3)
  lampGlow.position.set(x - s * 0.33, HEAD_Y + 0.01, zf + 0.07)
  scene.add(lampGlow)
  const seats = liveTex(120, 46, seatPaint(b))
  scene.add(picture(seats.tex, 0.42, 0.161, [x + s * 0.13, HEAD_Y + 0.01, zf + 0.037], { transparent: false }))
  /* the ticket printer on the ledge, on the passenger's side */
  const px = x - s * 0.3
  scene.add(box(0.17, 0.12, 0.15, mat('#3A4458', { roughness: 0.4 }), [px, LEDGE.y + 0.1, PRN_Z - 0.02], 0.015))
  scene.add(flat(box(0.12, 0.012, 0.01, mat('#151A26'), [px, LEDGE.y + 0.12, PRN_Z + 0.056])))
  const prnLed = glowM('#22C55E', '#3A4458')
  scene.add(flat(sphere(0.011, prnLed, [px + 0.06, LEDGE.y + 0.14, PRN_Z + 0.057])))
  return { seats, lampM, lampGlow, prnLed, printer: v3([px, LEDGE.y + 0.12, PRN_Z + 0.07]), tray: v3([x - s * TRAY_X, LEDGE.y + 0.05, TRAY_Z]) }
}

/** the departure board on the wall between the windows: rows of coloured bars (no letters), one row blinking */
function departures(scene: THREE.Scene) {
  const lt = liveTex(160, 64, (g, s) => {
    rr(g, 0, 0, 160, 64, 6, '#16214D')
    const rows: [string, number, string][] = [['#F2B33D', 70, '#5B88FF'], ['#F2B33D', 52, '#14B8A6'], ['#F2B33D', 64, '#5B88FF'], ['#F2B33D', 46, '#E4578F']]
    rows.forEach(([a, len, p], i) => {
      const y = 8 + i * 13.5
      g.globalAlpha = i === 0 && s % 2 ? 0.35 : 1
      rr(g, 8, y, 22, 8, 2, a)
      rr(g, 36, y, len, 8, 2, '#DCE5FF')
      rr(g, 136, y, 14, 8, 2, p)
      g.globalAlpha = 1
    })
  })
  scene.add(box(1.0, 0.44, 0.05, mat('#22336B', { roughness: 0.4 }), [0, 2.48, WALL13 + 0.03], 0.02))
  scene.add(picture(lt.tex, 0.92, 0.37, [0, 2.48, WALL13 + 0.058], { transparent: false }))
  for (const x of [-0.4, 0.4]) scene.add(cyl(0.012, 0.012, 0.5, mat('#9AA4B4', { metalness: 0.4, roughness: 0.4 }), [x, 2.95, WALL13 + 0.03], 8))
  return lt
}

/** the cable between the two counters' seat boards, over their roofs */
function syncCable(scene: THREE.Scene, y0: number, z: number, x0: number, x1: number, lift: number) {
  const m = new THREE.MeshStandardMaterial({ color: '#7D889C', roughness: 0.5, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0 })
  const lp = lightPath([v3([x0, y0, z]), v3([x0, y0 + lift, z]), v3([x1, y0 + lift, z]), v3([x1, y0, z])], 0.06, 0.014, m)
  lp.draw(1)
  scene.add(lp.mesh)
  const beads = [0, 1].map((b) => {
    const s = sphere(0.03, new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), [0, 0, 0])
    const gl = softGlow(BOOTH_COL[b], 0.28)
    scene.add(s, gl)
    return { s, gl }
  })
  return { ...lp, m, beads }
}
function syncBeads(cable: ReturnType<typeof syncCable>, c: number, camera: THREE.Camera) {
  const k = (c - T13.sync[0]) / (T13.sync[1] - T13.sync[0])
  const on = k >= 0 && k <= 1
  cable.m.emissiveIntensity = on ? 0.25 * Math.sin(Math.PI * k) : 0
  cable.beads.forEach(({ s, gl }, b) => {
    s.visible = on
    if (on) cable.path.getPointAt(b === 0 ? sm(k) : 1 - sm(k), s.position)
    gl.position.copy(s.position)
    gl.quaternion.copy(camera.quaternion)
    setOp(gl, on ? 0.95 : 0)
  })
}

/* ------------------------------------------------------------------ T13 everyday: the station hall */

const CAM13: V3 = [0, 1.78, 7.0]
const AT13: V3 = [0, 1.1, -0.55]
const FOV13 = 36

function setupT13Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM13, AT13, FOV13)
  lights(scene, [0, 1.0, -0.6], 2.2, 5)
  hall13(scene)
  const board = departures(scene)
  const booths = [0, 1].map((b) => booth13(scene, b))
  const cable = syncCable(scene, BOOTH.h + 0.06, -1.1, -0.3, 0.3, 0.16)
  const HB = devHold(HOLD13)
  const people: Sprite[] = []
  const tickTex = [ticketTex(0), ticketTex(1)]
  /* per counter: the clerk (his outer hand prints and hands over), the front passenger (her hand on the tray side takes
     the ticket), two more waiting */
  const CLERK = [
    who(CAST_PRESETS.dev, { name: 'Clerk A', skinTone: 'medium', hair: { style: 'sidePart', color: 'black' }, outfit: { top: 'shirt', topColor: '#F4F7FD', bottom: 'trousers', bottomColor: '#22336B', shoeColor: '#2A2A30' }, accessories: { beard: 'stubble', glasses: 'none', watch: true } }),
    who(CAST_PRESETS.riya, { name: 'Clerk B', gender: 'female', skinTone: 'wheatish', hair: { style: 'bun', color: 'black' }, outfit: { top: 'shirt', topColor: '#F4F7FD', bottom: 'trousers', bottomColor: '#22336B', shoeColor: '#2A2A30' }, accessories: { earrings: true, glasses: 'none', watch: false } }),
  ]
  const FRONT = [
    who(CAST_PRESETS.ananya, { name: 'Traveller A1', gender: 'female', skinTone: 'fair', hair: { style: 'ponytail', color: 'darkBrown' }, outfit: { top: 'blouse', topColor: '#E4578F', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#F2F2F5' }, accessories: { glasses: 'none', earrings: true, watch: false } }),
    who(CAST_PRESETS.kabir, { name: 'Traveller B1', skinTone: 'dusky', hair: { style: 'short', color: 'black' }, outfit: { top: 'polo', topColor: '#2E9E6A', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#5A3A2A' }, accessories: { beard: 'short', glasses: 'none', watch: true } }),
  ]
  const WAIT = [
    [
      who(CAST_PRESETS.rohan, { name: 'Traveller A2', skinTone: 'deep', hair: { style: 'curly', color: 'black' }, outfit: { top: 'hoodie', topColor: '#F2B33D', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', watch: false } }),
      who(CAST_PRESETS.arjun, { name: 'Traveller A3', skinTone: 'wheatish', hair: { style: 'short', color: 'grey' }, outfit: { top: 'kurta', topColor: '#C9B27C', bottom: 'trousers', bottomColor: '#5A5048', shoeColor: '#4A3426' }, accessories: { beard: 'short', glasses: 'rect', watch: false } }),
    ],
    [
      who(CAST_PRESETS.meera, { name: 'Traveller B2', gender: 'female', skinTone: 'medium', hair: { style: 'bob', color: 'black' }, outfit: { top: 'tshirt', topColor: '#8B5CF6', bottom: 'jeans', bottomColor: '#1F4FD8', shoeColor: '#F2F2F5' }, accessories: { glasses: 'none', earrings: false, watch: false } }),
      who(CAST_PRESETS.riya, { name: 'Traveller B3', gender: 'female', skinTone: 'deep', hair: { style: 'long', color: 'black' }, outfit: { top: 'kurta', topColor: '#C4573A', bottom: 'salwar', bottomColor: '#F2E6D0', shoeColor: '#5A3A2A' }, accessories: { glasses: 'none', earrings: true, watch: false } }),
    ],
  ]
  /* a fourth traveller per counter: the queue turns over (one served and gone, the line steps up, one joins), so four
     people take turns; the one who just left comes back to the end of the line only a whole cycle later */
  const JOIN = [
    who(CAST_PRESETS.kabir, { name: 'Traveller A4', skinTone: 'medium', hair: { style: 'quiff', color: 'black' }, outfit: { top: 'shirt', topColor: '#5B88FF', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#2A2A30' }, accessories: { beard: 'none', glasses: 'none', watch: true } }),
    who(CAST_PRESETS.meera, { name: 'Traveller B4', gender: 'female', skinTone: 'fair', hair: { style: 'wavy', color: 'darkBrown' }, outfit: { top: 'blouse', topColor: '#F2E6D0', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#5A3A2A' }, accessories: { glasses: 'round', earrings: true, watch: false } }),
  ]
  /* places 2 and 3 a little further out (review round 1: neighbours touched at the arms) */
  /* review round 2 (2026-12-09): the front place 0.18 further out (the tray moved out to the printer) so her reach
     keeps the elbow at her side; the two behind moved with it, the same gaps on screen */
  const QUEUE: [number, number][] = [[0.68, -0.5], [1.06, 0.25], [1.4, 0.98]]
  /* where a newcomer walks in from (past the card's edge, level with the last place) and where the served one walks
     out to (two steps toward the hall, fading: no other person is crossed on the way) */
  const ENTRY: [number, number] = [2.36, 0.98]
  const EXIT: [number, number] = [0.42, 0.22]
  /* the stand frame of a serve clip: arms down, eyes on the counter, the listening face (the clip's 0..1.3) */
  const STAND = 0.6
  const sets = [0, 1].map((b) => {
    const out = -inSide(b)
    const side: 'L' | 'R' = b === 0 ? 'R' : 'L'
    /* the clerk works with his outer hand: the printer and the tray are on his passenger's side */
    const cs: 'L' | 'R' = b === 0 ? 'L' : 'R'
    const sg = side === 'L' ? -1 : 1
    const bt = booths[b]
    const place = (q: [number, number]) => new THREE.Vector3(BX[b] + out * q[0], 0, q[1])
    /* ---- the clerk ---- */
    const cb = body(CLERK[b], [BX[b], 0, -1.02], 1.62)
    /* his arm keyed in joint angles (review round 2: a hand path solved frame by frame flipped the elbow across his
       chest on the way to the tray); both reaches keep the elbow down behind the counter, the forearm up to the ledge */
    const cArms: Arm[] = [REST, lowIk(cs, cb.sh, worldToRig(bt.printer, cb.root, cb.h, camera)), lowIk(cs, cb.sh, worldToRig(bt.tray.clone().setY(LEDGE.y + 0.07), cb.root, cb.h, camera))]
    const clerkArm = (c: number): Arm => keyArm(T13.clerk, cArms, c)
    const atWork = (c: number) => hold(c, 0.22, 0.4, 0.8, 1.0)
    const poseC = (p: Pose, c: number) => {
      const a = clerkArm(c)
      if (cs === 'R') setArms(p, { s: 6, e: 12 }, a)
      else setArms(p, a, { s: 6, e: 12 })
      pinch(p, cs, hold(c, 0.72, 0.8, 1.25, 1.33))
      /* he looks at his passenger, at the printer while it prints */
      lookAt(p, 0.55 * out, 1, -0.1)
      lookAt(p, 0.6 * out, atWork(c), -0.45)
      to(p, 'lean', 3 * out, hold(c, 0.3, 0.7, 1.3, 1.7))
    }
    const cp = person({ config: CLERK[b], dress: both(withTop(BLAZER('#22336B', '#141F45')), withTop(TIE(BOOTH_COL[b]))), seed: 2731 + b, faces: [[0, 'happy'], [0.3, 'thinking'], [1.1, 'happy'], [2.2, 'grin'], [3.4, 'happy']], pose: poseC, loop: L13, height: cb.h, frames: F13, redraw, holdT: HB })
    cp.object.position.copy(cb.root)
    scene.add(cp.object)
    people.push(cp)
    /* the ledge's front edge in his frame: his hand is drawn again in front only above it (review round 2: his elbow
       now stays down behind the counter, so only the hand comes forward, clipped at the ledge, over the printer) */
    const ledge = worldToRig(v3([BX[b] - inSide(b) * 0.2, LEDGE.y + 0.04, LEDGE.z1]), cb.root, cb.h, camera).y
    const cFront = frontArms(scene, cp, cb, camera, `t13c${b}`, 0.36, 30, 0, ledge)
    /* ---- the four travellers: each has a serve clip (at the front: take, look, pocket, walk out) and a step clip
       (one place along the line, or in from the edge); standing in line shows the serve clip's stand frame ---- */
    const crowd = [
      { cfg: FRONT[b], h: b === 0 ? 1.6 : 1.7, dress: b === 0 ? withTop(BAG('#7A4B2A', '#A8693C')) : withTop(BAG_L('#2B3352', '#3E4A72')) },
      { cfg: WAIT[b][0], h: [1.74, 1.58][b], dress: b === 0 ? withTop(STRAPS('#2B3352')) : undefined },
      { cfg: WAIT[b][1], h: [1.66, 1.64][b], dress: undefined },
      { cfg: JOIN[b], h: [1.72, 1.6][b], dress: undefined },
    ]
    const q0 = place(QUEUE[0])
    const exitTo = place(EXIT)
    const tq = crowd.map((who, j) => {
      const fb = body(who.cfg, [q0.x, 0, q0.z], who.h)
      /* her arm keyed in joint angles (review round 2, 2026-12-09: the hand path through a point at her breastbone
         solved to an upper arm across her chest, and the solver flipped the elbow out and back in one frame at 2.3 and
         2.8): rest, the reach to the tray (elbow at her side, forearm up to the ledge), the ticket held out a little
         lower to read, the hand down at her pocket, rest */
      const fArms: Arm[] = [REST, lowIk(side, fb.sh, worldToRig(bt.tray.clone().setY(LEDGE.y + 0.06), fb.root, fb.h, camera)), { s: 12, e: -105 }, { s: 8, e: 16 }]
      const fKeys: [number, number][] = [[0, 0], [1.35, 0], [1.8, 1], [1.95, 1], [2.45, 2], [2.7, 2], [2.95, 3], [3.05, 3], [3.3, 0], [SERVE13, 0]]
      const frontArm = (c: number): Arm => keyArm(fKeys, fArms, c)
      const poseS = (p: Pose, c: number) => {
        const a = frontArm(c)
        if (side === 'R') setArms(p, { s: 5, e: 10 }, a)
        else setArms(p, a, { s: 5, e: 10 })
        pinch(p, side, hold(c, 1.82, 1.92, 2.98, 3.08))
        /* she watches the clerk, the tray as she reaches, the ticket while she holds it */
        lookAt(p, 0.75 * -out, 1, -0.05)
        lookAt(p, 0.45 * -out, hold(c, 1.3, 1.6, 1.9, 2.2), -0.5)
        lookAt(p, 0.5 * -out, hold(c, 2.3, 2.5, 2.7, 2.85), -0.3)
        /* then she walks out toward the hall */
        walking(p, c, hold(c, T13.exit[0], T13.exit[0] + 0.15, T13.exit[1] - 0.15, T13.exit[1]))
      }
      const serve = person({ config: who.cfg, dress: who.dress, seed: 2741 + b * 4 + j, faces: [[0, 'listening'], [1.3, 'happy'], [2.4, 'excited'], [2.95, 'happy'], [3.7, 'listening']], pose: poseS, loop: SERVE13, height: who.h, frames: F13S, redraw, holdT: [STAND, HB] })
      /* the step: the stand pose with the legs walking and the arms swinging (both ends are the stand frame exactly) */
      const poseM = (p: Pose, c: number) => {
        if (side === 'R') setArms(p, { s: 5, e: 10 }, REST)
        else setArms(p, REST, { s: 5, e: 10 })
        lookAt(p, 0.75 * -out, 1, -0.05)
        walking(p, c, hold(c, 0, 0.15, MOVE13 - 0.15, MOVE13))
      }
      const step = person({ config: who.cfg, dress: who.dress, seed: 2741 + b * 4 + j, faces: [[0, 'listening']], pose: poseM, loop: MOVE13, height: who.h, frames: F13M, redraw, holdT: 0.01 })
      for (const s of [serve, step]) {
        scene.add(s.object)
        people.push(s)
      }
      const sFront = frontArms(scene, serve, fb, camera, 't13f', 0.09)
      /* the served one fades as she walks out: the sprite, its alpha cut-off with it (or it would vanish at 0.35), its shadow */
      const fades = (s: Sprite) => {
        const ms: { m: THREE.MeshBasicMaterial; o: number; cut: number }[] = []
        s.object.traverse((n) => {
          const m = (n as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined
          if (m && 'opacity' in m) ms.push({ m, o: m.opacity, cut: m.alphaTest })
        })
        return (k: number) =>
          ms.forEach((e) => {
            e.m.opacity = e.o * k
            if (e.cut > 0) e.m.alphaTest = Math.max(0.002, e.cut * k)
            /* a premultiplied frame (the engine's soft draw) fades only if its colour fades with it */
            if (e.m.blending === THREE.CustomBlending) e.m.color.setScalar(k)
          })
      }
      return { fb, frontArm, serve, step, sFront, serveFade: fades(serve) }
    })
    /* ---- the ticket ---- */
    const tk = new THREE.Mesh(new THREE.PlaneGeometry(TICKET.w, TICKET.h), new THREE.MeshBasicMaterial({ map: tickTex[b], toneMapped: false, side: THREE.DoubleSide, transparent: true }))
    tk.renderOrder = 6
    scene.add(tk)
    const tmp = new THREE.Vector3()
    const ticket = (c: number, cq: number, cs2: number, f: (typeof tq)[number]) => {
      tk.visible = c >= T13.print[0] && c < T13.pocket[1]
      if (!tk.visible) return
      tk.scale.setScalar(1)
      tk.rotation.set(0, 0, 0)
      if (c < T13.print[1]) {
        /* out of the printer's slot */
        const k = seg(c, T13.print[0], T13.print[1])
        tk.position.copy(bt.printer)
        tk.position.z += 0.02 + 0.05 * k
        tk.rotation.x = -Math.PI / 2 + 0.5
        tk.scale.set(1, Math.max(0.05, k), 1)
      } else if (c < T13.carry[1] + 0.12) {
        /* in the clerk's fingers to the tray: where the hand is drawn, at the depth between printer and tray */
        const a = clerkArm(cq)
        handWorld(cs, cb.sh, a, cb.h, cb.root, camera, tmp, 0)
        const zt = lerp(bt.printer.z, TRAY_Z, seg(c, T13.carry[0], T13.carry[1]))
        const cam = camera.position
        const k = (zt - cam.z) / (tmp.z - cam.z)
        tk.position.set(cam.x + (tmp.x - cam.x) * k, cam.y + (tmp.y - cam.y) * k, zt)
        tk.rotation.x = -Math.PI / 2 + 0.5 * (1 - seg(c, T13.carry[0], T13.carry[1]))
      } else if (c < T13.take) {
        tk.position.copy(bt.tray).setY(LEDGE.y + 0.046)
        tk.rotation.x = -Math.PI / 2
      } else {
        /* in her fingers: just behind her drawn-again hand */
        const a = f.frontArm(cs2)
        handWorld(side, f.fb.sh, a, f.fb.h, f.fb.root, camera, tk.position, 0.05)
        const lift = seg(c, T13.take, 2.4)
        tk.rotation.x = lerp(-Math.PI / 2, -0.15, lift)
        tk.rotation.z = sg * lerp(0, 0.35, lift)
        tk.position.y += 0.06 * lift
        tk.position.x += sg * 0.03 * lift
        tk.scale.setScalar(1 - seg(c, T13.pocket[0], T13.pocket[1]) * 0.9)
      }
    }
    /** place every traveller for cycle n at cycle time c: role 0 is served and walks out, 1 and 2 wait and step up one
     *  place, 3 is away and walks in to the end of the line; nobody moves until the served one has gone */
    let nudge = 0
    const crowdAt = (n: number, c: number, held: boolean, out3: THREE.Vector3) => {
      /* a sprite whose time never changes builds only its one frame; a waiting one is told a time a hair apart each
         draw, so its other frames are built before it starts to move (never on held frames) */
      nudge = held ? 0 : nudge ? 0 : 1e-4
      const mv = seg(c, T13.move[0], T13.move[1])
      const mu = clamp01((c - T13.move[0]) / (T13.move[1] - T13.move[0])) * MOVE13
      const moving = c >= T13.move[0] && c < T13.move[1]
      tq.forEach((f, j) => {
        const r = mod(j - n, CYC13)
        let serveOn = true
        let stepOn = false
        let sT = STAND
        let k = 1
        if (r === 0) {
          sT = Math.min(c, SERVE13 - 0.01)
          const w = seg(c, T13.exit[0], T13.exit[1])
          f.serve.object.position.lerpVectors(q0, exitTo, w)
          k = 1 - seg(c, T13.fade[0], T13.fade[1])
          serveOn = c < T13.fade[1]
        } else {
          const from = r === 3 ? place(ENTRY) : place(QUEUE[r])
          const dest = r === 3 ? place(QUEUE[2]) : place(QUEUE[r - 1])
          out3.lerpVectors(from, dest, mv)
          stepOn = moving
          serveOn = !moving && (r !== 3 || c >= T13.move[1])
          f.serve.object.position.copy(c >= T13.move[1] ? dest : from)
          f.step.object.position.copy(out3)
        }
        f.serveFade(k)
        f.serve.object.visible = serveOn
        f.step.object.visible = stepOn
        f.serve.update(sT + (r === 0 ? 0 : nudge), camera)
        f.step.update((stepOn ? mu : 0.01) + (stepOn ? 0 : nudge), camera)
      })
    }
    return { bt, cp, cFront, clerkArm, ticket, side, cs, cb, ledge, tq, crowdAt }
  })
  const clk = slideClock('S27T13', scene, HB, people)
  const spot = new THREE.Vector3()
  return (t: number) => {
    const held = t === HB
    const C = mod(clk.time(t), L13 * CYC13)
    const n = Math.floor(C / L13)
    const c = C - n * L13
    const cq = frameT(c, L13, F13)
    const cs = frameT(c, SERVE13, F13S)
    sets.forEach((st) => st.cp.update(c, camera))
    sets.forEach((st) => {
      const ca = st.clerkArm(cq)
      const hp = handPt(st.cs, st.cb.sh, ca)
      const reaching = cq > 0.3 && cq < 1.75 && hp.y < st.ledge - 4
      if (st.cs === 'R') st.cFront(null, reaching ? ca : null)
      else st.cFront(reaching ? ca : null, null)
      st.crowdAt(n, c, held, spot)
      /* the served one's hand drawn again over the ticket; every other traveller's overlay draws nothing */
      st.tq.forEach((f, j) => {
        const fa = mod(j - n, CYC13) === 0 && cs > 1.4 && cs < 3.3 ? f.frontArm(cs) : null
        if (st.side === 'R') f.sFront(null, fa)
        else f.sFront(fa, null)
      })
      st.ticket(c, cq, cs, st.tq[mod(n, CYC13)])
      st.bt.seats.paint(seatState(c))
      st.bt.prnLed.emissiveIntensity = 1.5 * (c > T13.print[0] - 0.1 && c < T13.print[1] ? 1 : 0.25)
      const pulse = 1.2 + 0.3 * Math.sin((c / L13) * TAU * 3)
      st.bt.lampM.emissiveIntensity = pulse
      st.bt.lampGlow.quaternion.copy(camera.quaternion)
      setOp(st.bt.lampGlow, 0.55 + 0.15 * Math.sin((c / L13) * TAU * 3))
    })
    syncBeads(cable, c, camera)
    board.paint(Math.floor((c / L13) * 12) % 2)
  }
}

/* ------------------------------------------------------------------ T13 concept: two cloud server stations */

/* Session 26 h.tsx's server rack, unchanged */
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
  const ledNew = [new THREE.Color('#22C55E'), new THREE.Color('#7FA4FF'), new THREE.Color('#7FA4FF')]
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



const SX = [-0.74, 0.74]
const ST_Z = -1.05
/** each station's lane: from the users at the outer front, in to the station's front (the queue's line) */
const LANE_Y = 0.07
const LANE = (b: number) => ({ a: v3([SX[b] - inSide(b) * 1.5, LANE_Y + 0.06, 1.25]), e: v3([SX[b] - inSide(b) * 0.12, LANE_Y + 0.06, ST_Z + 0.62]) })
/* the three queue places along the lane (0 at the station), and where a new request comes from */
const Q_T = [0.1, 0.33, 0.56]
/* a served request: the response's colour */
const GOLD13 = new THREE.Color('#F2B33D')

function setupT13Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  setCam(camera, [0, 1.7, 5.5], [0, 0.86, -0.6], 33)
  lights(scene, [0, 1.0, -0.6], 2.2, 5)
  scene.background = new THREE.Color('#EEF3FB')
  scene.add(floorPlane(18, 12, mat('#ffffff', { map: tileTex('#E3EAF8', '#CCD7EC', 4, [18, 12]), roughness: 0.85 }), [0, 0, 1]))
  scene.add(flat(box(18, 4.6, 0.05, mat('#E3ECFC', { roughness: 0.95, emissive: new THREE.Color('#E3ECFC'), emissiveIntensity: 0.45 }), [0, 2.3, -2.3])))
  const RH = 1.15
  const stations = [0, 1].map((b) => {
    const s = inSide(b)
    const x = SX[b]
    /* the platform, a ring in the station's colour */
    scene.add(cyl(0.56, 0.58, 0.08, mat('#FFFFFF', { roughness: 0.4 }), [x, 0.04, ST_Z], 48))
    const ringM = mat(BOOTH_COL[b], { roughness: 0.4, emissive: new THREE.Color(BOOTH_COL[b]), emissiveIntensity: 0.25 })
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.565, 0.014, 8, 64), ringM)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, 0.08, ST_Z)
    scene.add(flat(ring))
    /* the server (the clerk's place), its live lamp on top */
    const rx = x - s * 0.12
    const rk = rack(scene, rx, ST_Z - 0.06, { h: RH, w: 0.46, d: 0.44 })
    rk.g.position.y = 0.08
    const lampM = glowM('#22C55E', '#BFF0D0', { roughness: 0.3 })
    scene.add(cyl(0.012, 0.012, 0.1, mat('#9AA4B4', { metalness: 0.4 }), [rx, 0.08 + RH + 0.05, ST_Z - 0.06], 8))
    scene.add(flat(sphere(0.055, lampM, [rx, 0.08 + RH + 0.14, ST_Z - 0.06])))
    const lampGlow = softGlow('rgba(34,197,94,0.9)', 0.4)
    lampGlow.position.set(rx, 0.08 + RH + 0.14, ST_Z - 0.01)
    scene.add(lampGlow)
    /* the database (the seat board's place): three discs; on its front two record lights, its own and the other's */
    const dx = x + s * 0.34
    const dz = ST_Z + 0.08
    const dbM = mat('#2B3F86', { roughness: 0.35, metalness: 0.15 })
    for (let k = 0; k < 3; k++) {
      scene.add(cyl(0.14, 0.14, 0.11, dbM, [dx, 0.15 + k * 0.135, dz], 36))
      scene.add(flat(cyl(0.142, 0.142, 0.016, mat('#7FA4FF', { roughness: 0.4 }), [dx, 0.205 + k * 0.135, dz], 36)))
    }
    const rec = [0, 1].map((o) => {
      const m = glowM(BOOTH_COL[o], '#46588F')
      const pill = box(0.095, 0.05, 0.02, m, [dx + (o === b ? 0.055 : -0.055) * s, 0.285, dz + 0.138], 0.014)
      scene.add(flat(pill))
      const gl = softGlow(BOOTH_COL[o], 0.3)
      gl.position.set(pill.position.x, 0.285, dz + 0.16)
      scene.add(gl)
      return { m, gl }
    })
    /* the cloud over the station */
    const cm = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55, emissive: new THREE.Color(BOOTH_COL[b]), emissiveIntensity: 0.1 })
    const cloud = new THREE.Group()
    cloud.position.set(x, 1.86, ST_Z - 0.2)
    for (const [cx, cy, cz, r] of [[-0.26, 0, 0, 0.17], [-0.06, 0.09, 0.02, 0.23], [0.18, 0.03, 0, 0.19], [0.36, -0.04, -0.02, 0.12], [-0.42, -0.05, -0.02, 0.11], [0.04, -0.07, 0.08, 0.17]] as const) cloud.add(flat(sphere(r, cm, [cx, cy, cz])))
    scene.add(cloud)
    /* the lane on the floor */
    const ln = LANE(b)
    const lane = lightPath([ln.a.clone().setY(LANE_Y), ln.e.clone().setY(LANE_Y)], 0.05, 0.022, mat('#C9D6F2', { roughness: 0.6 }))
    lane.draw(1)
    scene.add(flat(lane.mesh))
    return { rk, lampM, lampGlow, rec, cloud, x, s, ln }
  })
  /* the request dots (three queued per lane, a new one each loop) and the response dots (gold, the ticket's place) */
  const dotGeo = new THREE.SphereGeometry(0.05, 18, 12)
  const mk = (col: string) => {
    const d = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: col, toneMapped: false, transparent: true }))
    d.renderOrder = 6
    scene.add(d)
    return d
  }
  const lanes = stations.map(() => ({ dots: [0, 1, 2, 3].map(() => mk('#4F7BFF')), res: mk('#F2B33D'), resGlow: (() => { const g = softGlow('rgba(242,179,61,0.9)', 0.3); scene.add(g); return g })() }))
  /* the sync tube between the two databases */
  const cable = syncCable(scene, 0.52, ST_Z + 0.08, SX[0] + 0.34, SX[1] - 0.34, 0.2)
  const tmp = new THREE.Vector3()
  const clk = slideClock('S27T13', scene, devHold(HOLD13), [])
  return (t: number) => {
    const c = mod(clk.time(t), L13)
    stations.forEach((st, b) => {
      const L = lanes[b]
      /* review round 1 (user, 2026-12-07), as at the counters: the front request is served where it stands (the
         server works, its response comes to it), then it leaves for its user, and only then does the line step up */
      const mv = seg(c, T13.move[0], T13.move[1])
      const at = (q: number, out: THREE.Vector3) => out.lerpVectors(st.ln.e, st.ln.a, q)
      /* the response: from the server to the front request (the ticket into the tray), arriving as it is taken */
      const rk = (c - 1.25) / (T13.take - 1.25)
      const got = seg(c, T13.take - 0.08, T13.take + 0.08)
      /* the served request (gold now) leaves on an arc over the line to its user's end, fading as it arrives */
      const ek = clamp01((c - T13.exit[0]) / (T13.exit[1] - T13.exit[0]))
      L.dots.forEach((d, i) => {
        const m = d.material as THREE.MeshBasicMaterial
        m.opacity = 1
        m.color.set('#4F7BFF')
        d.scale.setScalar(1)
        d.visible = true
        if (i === 0) {
          at(Q_T[0], tmp)
          if (c < T13.exit[0]) d.position.copy(tmp)
          else {
            d.position.lerpVectors(tmp, st.ln.a.clone().setY(0.35), sm(ek))
            d.position.y += Math.sin(ek * Math.PI) * 0.35
          }
          m.color.lerp(GOLD13, got)
          m.opacity = 1 - seg(c, T13.fade[0], T13.fade[1])
          d.visible = c < T13.fade[1]
          return
        }
        if (i < 3) {
          /* the rest step up one place */
          at(lerp(Q_T[i], Q_T[i - 1], mv), d.position)
          return
        }
        /* the next request comes in from the users' end of the lane to the back of the queue */
        at(lerp(1, Q_T[2], mv), d.position)
        m.opacity = clamp01((c - T13.move[0]) / 0.2)
        d.visible = c >= T13.move[0]
      })
      /* the server works on it (lights burst) */
      const work = hold(c, 0.65, 0.75, 1.15, 1.35)
      st.rk.set(1, 0.75 + 0.6 * work, c * (1 + 2 * work))
      L.res.visible = rk >= 0 && rk < 1
      if (L.res.visible) {
        const a = st.rk.front(0.08 + RH * 0.45)
        L.res.position.lerpVectors(a, L.dots[0].position, sm(rk))
        L.res.position.y += Math.sin(rk * Math.PI) * 0.2
        ;(L.res.material as THREE.MeshBasicMaterial).opacity = Math.min(1, rk * 6)
        L.res.scale.setScalar(1 - 0.4 * seg(rk, 0.8, 1))
      }
      /* the gold glow: on the response while it travels, then on the served request until it has gone */
      L.resGlow.position.copy(L.res.visible ? L.res.position : L.dots[0].position)
      L.resGlow.quaternion.copy(camera.quaternion)
      setOp(L.resGlow, L.res.visible ? 0.8 : c >= T13.take && c < T13.fade[1] ? 0.8 * (1 - seg(c, T13.fade[0], T13.fade[1])) : 0)
      /* the database's record lights: its own write, then the other station's after the sync */
      const on = [c >= T13.sale && c < T13.clear, c >= T13.sync[1] && c < T13.clear]
      st.rec.forEach((r, o) => {
        const lit = o === b ? on[0] : on[1]
        r.m.emissiveIntensity = lit ? 1.8 : 0
        r.gl.quaternion.copy(camera.quaternion)
        setOp(r.gl, lit ? 0.7 : 0)
      })
      st.lampM.emissiveIntensity = 1.2 + 0.3 * Math.sin((c / L13) * TAU * 3)
      st.lampGlow.quaternion.copy(camera.quaternion)
      setOp(st.lampGlow, 0.55 + 0.15 * Math.sin((c / L13) * TAU * 3))
      st.cloud.position.y = 1.86 + 0.025 * Math.sin((c / L13) * TAU + b * Math.PI)
    })
    syncBeads(cable, c, camera)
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
  I_T08Everyday: card('S27T08', setupT08Everyday, devHold(HOLD08)),
  I_T08Concept: card('S27T08', setupT08Concept, devHold(HOLD08)),
  I_T13Everyday: card('S27T13', setupT13Everyday, devHold(HOLD13)),
  I_T13Concept: card('S27T13', setupT13Concept, devHold(HOLD13)),
}
export const css = ''
