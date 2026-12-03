import { useEffect, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { castSprite, ThreeStage, mat, mesh, CAST_IDLE, CAST_PRESETS, castClip, type CharacterConfig, type Pose, type StageKit, type Timeline, type Update } from '@/engine/three-stage'
import { buildSkin } from '@/decks/figures/cast/skins/config'
import type { Skin } from '@/decks/figures/cast/skins/types'
import { useHeld } from '@/engine/figkit'


/**
 * BUILDER I · SESSION 26 (Deployment Strategies & Rollback) ANALOGIES, real-time 3D on the engine's
 * `@/engine/three-stage`, built the way Session 24's i.tsx is (its helpers are copied below unchanged: maths, textures,
 * the IK hands, the slide clock, the forearms-in-front overlay): a perspective camera on a real place; people are
 * Character Lab characters from the engine's `castSprite` (role clothing by `dress`, `adaptive` frames, no idle
 * breathing), expressions keyed to the action; NO TEXT on either card; ONE wall-clock loop per slide shared by both
 * cards beat for beat; each loop ends in the state it starts in; held frames (`?still`, thumbnails) draw the telling
 * moment. A hand on a held thing (a radio, a stamp) is drawn IN FRONT of it (standing correction 18: `frontArms`).
 * Dev only: `?it=<seconds>` with `?still` holds a chosen loop time.
 *
 * SLIDE 29 · T13-AN (TR 13): "An electrical panel has separate switches that turn power to one room on or off without
 * rewiring the house — just as a feature flag turns one feature on or off without redeploying the application."
 *
 *   everyday: a house cut open, three rooms          concept: one running application
 *   hallway    the homeowner at the panel, its light  the flag board: three slide switches (gold, teal, blue)
 *              always on (blue switch)
 *   living     lit by the teal switch                 the teal row of the app's screen
 *   bedroom    lit by the gold switch                 the gold row
 *   wires      one cable per switch, never changed    one cable per switch into its row; the server runs on
 *   0.35-1.4   he flips teal on, the living room      the teal switch slides on, a pulse runs, the row lights
 *   1.75-2.8   he flips gold on, the bedroom          the gold row lights
 *   2.8-4.2    he looks at the rooms, pleased         the app keeps running, nothing rebuilt
 *   4.3-5.9    he flips both off again                both rows dim again
 *
 * SLIDE 34 · T15-AN (TR 15): "A security team monitors CCTV cameras to detect unusual activity and responds when
 * something goes wrong — just as deployment monitoring tracks errors, latency, and health checks to detect a bad
 * release."
 *
 *   everyday: a security control room                concept: a monitoring room
 *   left       a wall of six CCTV screens             a wall of six metric screens, an alert beacon on top
 *   right      two guards behind their desk           two server racks, cables up to the wall
 *   0.0-2.5    calm feeds, both watch                 calm graphs, data flows up the cables
 *   2.5-4.9    the door feed flashes red: one guard   the error graph spikes red, the beacon turns and
 *              points at it, the other radios in      flashes, one rack's lights go red
 *   4.9-7.0    the door feed is calm again, relief    all green again
 *
 * SLIDE 42 · T19-AN (TR 19): "A product passes quality checks before being sent to stores for sale — just as a
 * software build must pass testing and approval checks before being promoted to production."
 *
 *   everyday: a packing line                          concept: a build pipeline
 *   left       a machine puts out a boxed product     a pipeline portal puts out a build package
 *   middle     a scanner arch, then the inspector     a scanning gate, then an approval stamp press
 *              who stamps it with a green check
 *   right      a roller ramp into the store's van     a track into the production server room
 *   0.0-1.4    the box rides through the scanner      the package rides through the gate
 *   1.4-3.1    she checks it and stamps it            the press stamps a green check on it
 *   3.1-5.4    it rolls into the van                  it rides into the server room, the racks light
 *   4.6-6.0    the next box comes out                 the next package comes out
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
function halo(color: string, size: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: haloTex(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }))
  m.renderOrder = 4
  return m
}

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
function person(o: { config: CharacterConfig; dress?: (s: Skin) => Skin; seed: number; faces: [number, string][]; pose: (p: Pose, c: number) => void; loop: number; height: number; frames: number; redraw: () => void; holdT: number; /** the frame's margin past the rig box, px (default 40; frontArms assumes 40) */ wide?: number }): Sprite {
  /* no blink in the half second around the held moment, so a ?still frame never shows closed eyes */
  const quiet = (c: number) => Math.abs(c - o.holdT) < 0.35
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
const pointHand = (p: Pose, w: number, side: 'L' | 'R') => {
  to(p, `f${side}1` as keyof Pose, 0, w)
  for (const k of [2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 1, w)
  to(p, `t${side}` as keyof Pose, 0.6, w)
  to(p, `spread${side}` as keyof Pose, 0, w)
  to(p, `palm${side}` as keyof Pose, 0.2, w)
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
/** the arm whose hand is `w` of the way from where `from` puts it to world point k: the HAND travels a straight line
 *  (blending joint angles instead swings the forearm across the chest on the way) */
function reachArm(b: Body, side: 'L' | 'R', from: Arm, k: THREE.Vector3, camera: THREE.Camera, w: number, mode: ArmMode = 'low'): Arm {
  if (w <= 0) return from
  const a0 = handPt(side, b.sh, from)
  const a1 = worldToRig(k, b.root, b.h, camera)
  const p = { x: lerp(a0.x, a1.x, w), y: lerp(a0.y, a1.y, w) }
  const a = ik2(side, b.sh, p, false)
  const d = ik2(side, b.sh, p, true)
  const ik = mode === 'low' ? (Math.cos(a.s * DEG) >= Math.cos(d.s * DEG) ? a : d) : mode === 'out' ? (Math.sin(a.s * DEG) >= Math.sin(d.s * DEG) ? a : d) : Math.abs(a.e) <= Math.abs(d.e) ? a : d
  /* the first few percent ease out of the given pose, so the start never jumps */
  return mixArm(from, ik, Math.min(1, w * 6))
}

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
  frontM.customProgramCacheKey = () => 's26i-front-' + key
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

/* ================================================================== T13 · the electrical panel / feature flags */

const L13 = 6.8
const F13 = 82
/* the teal switch just flipped: the living room lit, the bedroom still dark, the hallway always lit */
const HOLD13 = 1.62
const CAM13: V3 = [0, 1.78, 4.6]
const AT13: V3 = [0, 1.0, -0.5]
const FOV13 = 33
/* the house, cut open at the front: hallway, living room, bedroom */
const HS = { x0: -1.55, x1: 1.55, zb: -1.05, zf: -0.05, ceil: 1.92 }
const ROOMS = [
  { x0: -1.55, x1: -0.35, wall: '#EDF1F8' },
  { x0: -0.35, x1: 0.6, wall: '#F4EBDD' },
  { x0: 0.6, x1: 1.55, wall: '#E9EEF8' },
]
const WALL_F = HS.zb + 0.02 // the back wall's front face
const PANEL = { x: -0.85, y: 1.3, w: 0.38, h: 0.46, d: 0.07 }
const PANEL_F = WALL_F + PANEL.d // the panel's front face
/* switches left to right: gold (bedroom), teal (living room), blue (hallway, always on) */
const SW13 = [
  { x: -0.95, col: C.gold, room: 2, lamp: 1.08, wireY: 1.82 },
  { x: -0.85, col: C.teal, room: 1, lamp: 0.12, wireY: 1.76 },
  { x: -0.75, col: C.brand, room: 0, lamp: -0.52, wireY: 1.7 },
]
const LAMP_Y = 1.6
const T13 = {
  reachB: [0.35, 0.8, 0.95, 1.4] as const,
  onB: 0.85,
  reachA: [1.75, 2.2, 2.35, 2.8] as const,
  onA: 2.25,
  off: [4.3, 4.75, 5.35, 5.85] as const,
  offB: 4.8,
  slide: [4.85, 5.2] as const,
  offA: 5.25,
}
/** each switch's on level (0..1), the lever's travel */
const sw13 = (i: number, c: number) =>
  i === 0 ? seg(c, T13.onA, T13.onA + 0.12) * (1 - seg(c, T13.offA, T13.offA + 0.12)) : i === 1 ? seg(c, T13.onB, T13.onB + 0.12) * (1 - seg(c, T13.offB, T13.offB + 0.12)) : 1
/** each room's light (follows its switch a beat later) */
const light13 = (i: number, c: number) =>
  i === 0 ? seg(c, T13.onA + 0.06, T13.onA + 0.32) * (1 - seg(c, T13.offA + 0.04, T13.offA + 0.26)) : i === 1 ? seg(c, T13.onB + 0.06, T13.onB + 0.32) * (1 - seg(c, T13.offB + 0.04, T13.offB + 0.26)) : 1
/** a pulse along a switch's cable after it is turned on: 0..1, or -1 */
const pulse13 = (i: number, c: number) => {
  const t0 = i === 0 ? T13.onA : i === 1 ? T13.onB : -9
  return c >= t0 && c < t0 + 0.4 ? (c - t0) / 0.4 : -1
}
const WARM = '#FFD27A'

/** a wooden-plank house section: walls, partitions, floor, ceiling slab */
function house13(scene: THREE.Scene) {
  scene.background = new THREE.Color('#EAF1FB')
  scene.add(floorPlane(16, 12, mat('#E2E9F4', { roughness: 0.95 }), [0, 0, 1]))
  const w = HS.x1 - HS.x0
  const d = HS.zf - HS.zb
  const zc = (HS.zf + HS.zb) / 2
  scene.add(box(w + 0.16, 0.08, d + 0.1, mat('#B9C3D3', { roughness: 0.8 }), [0, 0.04, zc]))
  scene.add(floorPlane(w, d, mat('#ffffff', { map: plankTex('#D9BC92', '#C6A57A', [6, 2]), roughness: 0.8 }), [0, 0.081, zc]))
  const walls = ROOMS.map((r) => {
    const m = mat(r.wall, { roughness: 0.95, emissive: new THREE.Color(WARM), emissiveIntensity: 0 })
    scene.add(flat(box(r.x1 - r.x0, HS.ceil, 0.04, m, [(r.x0 + r.x1) / 2, HS.ceil / 2 + 0.08, HS.zb])))
    return m
  })
  const wallM = mat('#F7F9FD', { roughness: 0.9 })
  for (const x of [HS.x0 - 0.03, HS.x1 + 0.03]) scene.add(box(0.06, HS.ceil + 0.08, d + 0.04, wallM, [x, (HS.ceil + 0.08) / 2, zc]))
  for (const x of [-0.35, 0.6]) scene.add(box(0.06, HS.ceil, d, wallM, [x, HS.ceil / 2 + 0.08, zc]))
  /* the ceiling slab, a blue eave strip along its cut edge */
  scene.add(box(w + 0.16, 0.1, d + 0.1, mat('#FFFFFF', { roughness: 0.8 }), [0, HS.ceil + 0.13, zc]))
  scene.add(flat(box(w + 0.18, 0.04, 0.03, mat('#2B4FA8', { roughness: 0.5 }), [0, HS.ceil + 0.13, HS.zf + 0.06])))
  /* skirting along the back wall */
  scene.add(flat(box(w, 0.05, 0.015, mat('#FFFFFF', { roughness: 0.6 }), [0, 0.105, WALL_F + 0.008])))
  return walls
}

/** the living room's sofa, rug and plant; the bedroom's bed and side table; the hallway's shoe rack */
function furniture13(scene: THREE.Scene) {
  const blue = mat('#5B88FF', { roughness: 0.75 })
  const blueL = mat('#8FB0FF', { roughness: 0.8 })
  const sx = 0.11
  scene.add(box(0.66, 0.15, 0.34, blue, [sx, 0.2, -0.8], 0.03))
  scene.add(box(0.66, 0.3, 0.08, blue, [sx, 0.36, -0.95], 0.03))
  for (const k of [-1, 1]) scene.add(box(0.07, 0.24, 0.34, blue, [sx + k * 0.35, 0.24, -0.8], 0.025))
  for (const k of [-1, 1]) scene.add(box(0.28, 0.06, 0.28, blueL, [sx + k * 0.15, 0.3, -0.79], 0.025))
  scene.add(flat(box(0.82, 0.012, 0.36, mat('#E9C77A', { roughness: 0.9 }), [sx, 0.088, -0.4])))
  scene.add(cyl(0.06, 0.045, 0.14, mat('#C97B4A', { roughness: 0.6 }), [0.5, 0.15, -0.86]))
  for (const [dx, dy] of [[0, 0.34], [-0.05, 0.28], [0.05, 0.27]] as const) scene.add(sphere(0.075, mat('#3E9B4B', { roughness: 0.7 }), [0.5 + dx, dy, -0.86]))
  const wood = mat('#A8743F', { roughness: 0.55 })
  const bx = 1.05
  scene.add(box(0.66, 0.42, 0.05, wood, [bx, 0.3, -1.0], 0.015))
  scene.add(box(0.64, 0.16, 0.66, wood, [bx, 0.17, -0.66], 0.02))
  scene.add(box(0.6, 0.09, 0.62, mat('#FFFFFF', { roughness: 0.85 }), [bx, 0.29, -0.66], 0.03))
  scene.add(box(0.61, 0.04, 0.4, mat(C.teal, { roughness: 0.8 }), [bx, 0.34, -0.54], 0.015))
  scene.add(box(0.34, 0.06, 0.14, mat('#F3F6FB', { roughness: 0.8 }), [bx, 0.36, -0.88], 0.025))
  scene.add(box(0.16, 0.22, 0.18, wood, [1.45, 0.19, -0.9], 0.015))
  scene.add(box(0.1, 0.03, 0.12, mat(C.violet, { roughness: 0.6 }), [1.45, 0.315, -0.9], 0.006))
  /* hallway: a low shoe rack under the panel, a doormat */
  scene.add(box(0.4, 0.2, 0.2, mat('#C9A273', { roughness: 0.6 }), [-0.85, 0.18, -0.92], 0.01))
  for (const x of [-0.95, -0.75]) scene.add(box(0.12, 0.05, 0.08, mat('#2B3F86', { roughness: 0.6 }), [x, 0.3, -0.9], 0.01))
  scene.add(flat(box(0.42, 0.012, 0.26, mat('#8C97AE', { roughness: 0.9 }), [-1.2, 0.088, -0.2])))
}

/** the consumer unit on the hallway wall: a grey box, three breaker switches, an LED over each */
function panel13(scene: THREE.Scene) {
  scene.add(box(PANEL.w, PANEL.h, PANEL.d, mat('#D3DAE5', { roughness: 0.45 }), [PANEL.x, PANEL.y, WALL_F + PANEL.d / 2], 0.02))
  scene.add(flat(box(PANEL.w - 0.06, PANEL.h - 0.1, 0.004, mat('#9AA6B8', { roughness: 0.6 }), [PANEL.x, PANEL.y - 0.02, PANEL_F + 0.002])))
  scene.add(flat(box(PANEL.w - 0.06, 0.05, 0.006, mat('#2B3F86', { roughness: 0.5 }), [PANEL.x, PANEL.y + PANEL.h / 2 - 0.05, PANEL_F + 0.003])))
  return SW13.map((s) => {
    scene.add(flat(box(0.05, 0.12, 0.012, mat('#3A4458', { roughness: 0.5 }), [s.x, PANEL.y - 0.02, PANEL_F + 0.008])))
    const lever = new THREE.Group()
    lever.add(box(0.04, 0.05, 0.03, mat('#FFFFFF', { roughness: 0.35 }), [0, 0, 0], 0.008))
    lever.add(flat(box(0.042, 0.014, 0.032, mat(s.col, { roughness: 0.4 }), [0, 0.016, 0], 0.004)))
    lever.position.set(s.x, PANEL.y - 0.02, PANEL_F + 0.026)
    scene.add(lever)
    const led = glowM(s.col, '#E3E8F2')
    scene.add(flat(sphere(0.013, led, [s.x, PANEL.y + 0.085, PANEL_F + 0.006])))
    return { lever, led }
  })
}
const leverY = (on: number) => PANEL.y - 0.02 + lerp(-0.027, 0.027, on)

/** a wall sconce: a back plate, a shade, a warm halo on the wall when lit */
function sconce13(scene: THREE.Scene, x: number) {
  scene.add(flat(box(0.08, 0.05, 0.02, mat('#FFFFFF', { roughness: 0.4 }), [x, LAMP_Y + 0.03, WALL_F + 0.01])))
  const shade = glowM(WARM, '#FFFFFF', { roughness: 0.35 })
  scene.add(cyl(0.04, 0.075, 0.09, shade, [x, LAMP_Y - 0.02, WALL_F + 0.075]))
  const h = halo('rgba(255,206,120,0.9)', 0.95)
  h.position.set(x, LAMP_Y - 0.12, WALL_F + 0.012)
  scene.add(h)
  return { shade, halo: h }
}

/* ------------------------------------------------------------------ T13 everyday: the house and its panel */

function setupT13Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM13, AT13, FOV13)
  lights(scene, [0, 1.0, -0.5])
  const walls = house13(scene)
  furniture13(scene)
  const sw = panel13(scene)
  const lamps = SW13.map((s) => sconce13(scene, s.lamp))
  /* the cables: up from the panel, along the wall, down to each room's lamp; they never change */
  const zw = WALL_F + 0.02
  const cables = SW13.map((s) => {
    const m = new THREE.MeshStandardMaterial({ color: '#7D889C', roughness: 0.5, emissive: new THREE.Color(s.col), emissiveIntensity: 0 })
    const lp = lightPath([v3([s.x, PANEL.y + PANEL.h / 2, zw]), v3([s.x, s.wireY, zw]), v3([s.lamp, s.wireY, zw]), v3([s.lamp, LAMP_Y + 0.06, zw])], 0.04, 0.011, m)
    lp.draw(1)
    scene.add(lp.mesh)
    return { ...lp, m }
  })
  const bead = sphere(0.022, new THREE.MeshBasicMaterial({ color: '#FFF4D6', toneMapped: false }), [0, 0, 0])
  const beadGlow = halo('rgba(255,210,120,0.95)', 0.22)
  scene.add(bead, beadGlow)
  /* the dark of an unlit room: a veil over its open front */
  const veils = ROOMS.map((r) => {
    const v = new THREE.Mesh(new THREE.PlaneGeometry(r.x1 - r.x0 - 0.06, HS.ceil - 0.02), new THREE.MeshBasicMaterial({ color: '#18203A', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }))
    v.position.set((r.x0 + r.x1) / 2, HS.ceil / 2 + 0.09, HS.zf + 0.003)
    v.renderOrder = 5
    scene.add(v)
    return v
  })

  /* ---- the homeowner, left of the panel; his screen-right hand (rig R) works the switches ---- */
  const hb = body(who(CAST_PRESETS.rohan, { name: 'Homeowner', outfit: { top: 'shirt', topColor: '#9FC0FF', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { beard: 'stubble', watch: true } }), [-1.22, 0, -0.42], 1.68)
  const tmp = new THREE.Vector3()
  const swPt = (i: number, c: number, out: THREE.Vector3) => out.set(SW13[i].x, leverY(sw13(i, c)) - 0.005, PANEL_F + 0.04)
  /** the switch his hand is on: teal, gold, then teal sliding to gold while turning both off */
  const handOn = (c: number): { i: number; w: number; x: number } => {
    const wb = hold(c, ...T13.reachB)
    if (wb > 0) return { i: 1, w: wb, x: SW13[1].x }
    const wa = hold(c, ...T13.reachA)
    if (wa > 0) return { i: 0, w: wa, x: SW13[0].x }
    const wo = hold(c, ...T13.off)
    if (wo > 0) {
      const k = seg(c, T13.slide[0], T13.slide[1])
      return { i: k < 0.5 ? 1 : 0, w: wo, x: lerp(SW13[1].x, SW13[0].x, k) }
    }
    return { i: 1, w: 0, x: SW13[1].x }
  }
  const armL = (c: number): Arm => {
    const h = handOn(c)
    if (h.w <= 0) return REST
    swPt(h.i, c, tmp)
    /* between the two levers he lifts the hand a little, so it travels over the panel face */
    const lift = Math.sin(Math.PI * seg(c, T13.slide[0], T13.slide[1])) * 0.04
    tmp.x = h.x
    tmp.y += lift
    return reachArm(hb, 'R', REST, tmp, camera, h.w, 'low')
  }
  const lookRooms = (c: number) => Math.max(hold(c, 1.0, 1.3, 1.65, 1.8), hold(c, 2.45, 2.75, 4.05, 4.3))
  const poseHome = (p: Pose, c: number) => {
    setArms(p, { s: 6, e: 12 }, armL(c))
    pinch(p, 'R', handOn(c).w)
    const w = handOn(c).w
    lookAt(p, 0.75, w, -0.05)
    lookAt(p, 0.85, lookRooms(c), 0.05)
    to(p, 'lean', 3, w)
  }
  const HB = devHold(HOLD13)
  const hp = person({ config: hb.cfg, seed: 2613, faces: [[0, 'neutral'], [0.35, 'thinking'], [0.95, 'happy'], [1.75, 'thinking'], [2.35, 'happy'], [3.0, 'proud'], [4.3, 'thinking'], [5.5, 'neutral']], pose: poseHome, loop: L13, height: hb.h, frames: F13, redraw, holdT: HB })
  hp.object.position.copy(hb.root)
  scene.add(hp.object)
  const clk = slideClock('S26T13', scene, HB, [hp])
  return (t: number) => {
    const c = mod(clk.time(t), L13)
    hp.update(c, camera)
    sw.forEach((s, i) => {
      const on = sw13(i, c)
      s.lever.position.y = leverY(on)
      s.led.emissiveIntensity = 1.6 * on
      s.led.color.set(on > 0.5 ? '#FFFFFF' : '#E3E8F2')
    })
    let bk = -1
    SW13.forEach((s, i) => {
      const l = light13(i, c)
      lamps[i].shade.emissiveIntensity = 1.4 * l
      setOp(lamps[i].halo, 0.85 * l)
      lamps[i].halo.quaternion.set(0, 0, 0, 1)
      walls[s.room].emissiveIntensity = 0.12 * l
      setOp(veils[s.room], 0.42 * (1 - l))
      cables[i].m.emissiveIntensity = 0.35 * sw13(i, c)
      const pk = pulse13(i, c)
      if (pk >= 0) {
        bk = i
        cables[i].path.getPointAt(pk, bead.position)
      }
    })
    bead.visible = bk >= 0
    beadGlow.position.copy(bead.position)
    beadGlow.quaternion.copy(camera.quaternion)
    setOp(beadGlow, bk >= 0 ? 0.9 : 0)
  }
}

/* ------------------------------------------------------------------ T13 concept: the flag board and the running app */

const APP = { x: 0.52, y: 1.25, z: -0.78, w: 1.4, h: 0.9 }
const APP_TW = 280
const APP_TH = 180
/* the three rows of the app, top to bottom: gold, teal, blue (the board's switches, in the same order) */
const ROW_Y = [1.425, 1.175, 0.925]
const ROW_COL = [C.gold, C.teal, C.brand]
const BOARD = { x: -0.95, y: 1.175, z: -0.62, w: 0.52, h: 0.8 }

function drawApp(g: CanvasRenderingContext2D, s: number) {
  /* s = ((a * 9 + b) * 9) * 8 + beat: a, b the gold and teal rows' light 0..8, beat 0..7 */
  const beat = s % 8
  const b = Math.floor(s / 8) % 9
  const a = Math.floor(s / 72) % 9
  const lv = [a / 8, b / 8, 1]
  rr(g, 0, 0, APP_TW, APP_TH, 8, '#F4F7FD')
  rr(g, 0, 0, APP_TW, 30, 8, '#1F2E63')
  g.fillStyle = '#1F2E63'
  g.fillRect(0, 16, APP_TW, 14)
  /* the app is running: a heartbeat line and a green dot that pulses */
  g.fillStyle = C.green
  g.globalAlpha = 0.55 + 0.45 * Math.cos((beat / 8) * TAU)
  g.beginPath()
  g.arc(16, 15, 5.5, 0, TAU)
  g.fill()
  g.globalAlpha = 1
  g.strokeStyle = '#7FA4FF'
  g.lineWidth = 2
  g.beginPath()
  for (let x = 0; x <= 90; x += 2) {
    const ph = ((x + beat * 11) % 45) / 45
    const y = ph > 0.4 && ph < 0.5 ? 15 - 8 * Math.sin(((ph - 0.4) / 0.1) * Math.PI) : ph > 0.5 && ph < 0.56 ? 15 + 4 : 15
    if (x === 0) g.moveTo(30 + x, y)
    else g.lineTo(30 + x, y)
  }
  g.stroke()
  for (let k = 0; k < 3; k++) rr(g, APP_TW - 60 + k * 16, 11, 10, 8, 3, '#3E56A6')
  /* the three feature rows: an icon block and two content bars; an unlit row is greyed and faint */
  for (let i = 0; i < 3; i++) {
    const y0 = 30 + i * 50 + 6
    const k = lv[i]
    const grey = '#C9D0DB'
    g.globalAlpha = 0.45 + 0.55 * k
    rr(g, 10, y0, APP_TW - 20, 38, 8, '#FFFFFF')
    g.strokeStyle = k > 0.5 ? ROW_COL[i] : '#D5DBE6'
    g.lineWidth = 2
    g.beginPath()
    g.roundRect(11, y0 + 1, APP_TW - 22, 36, 8)
    g.stroke()
    const col = k > 0.5 ? ROW_COL[i] : grey
    rr(g, 18, y0 + 5, 28, 28, 6, col)
    g.fillStyle = '#FFFFFF'
    g.strokeStyle = '#FFFFFF'
    if (i === 0) for (let q = 0; q < 3; q++) g.fillRect(24 + q * 6, y0 + 26 - (q + 1) * 5, 4, (q + 1) * 5)
    if (i === 1) {
      g.beginPath()
      g.roundRect(24, y0 + 11, 16, 11, 3)
      g.fill()
      g.beginPath()
      g.moveTo(28, y0 + 22)
      g.lineTo(27, y0 + 27)
      g.lineTo(32, y0 + 22)
      g.fill()
    }
    if (i === 2) {
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(23, y0 + 12)
      g.lineTo(27, y0 + 12)
      g.lineTo(30, y0 + 23)
      g.lineTo(39, y0 + 23)
      g.lineTo(41, y0 + 15)
      g.lineTo(28, y0 + 15)
      g.stroke()
      g.beginPath()
      g.arc(31, y0 + 27, 1.8, 0, TAU)
      g.arc(38, y0 + 27, 1.8, 0, TAU)
      g.fill()
    }
    rr(g, 56, y0 + 9, 120 * (0.4 + 0.6 * k), 7, 3.5, k > 0.5 ? '#9FB2D8' : '#DCE1EA')
    rr(g, 56, y0 + 22, 84 * (0.4 + 0.6 * k), 6, 3, k > 0.5 ? '#C3CFE6' : '#E6E9EF')
    /* a small on-dot at the row's right end */
    g.fillStyle = k > 0.5 ? ROW_COL[i] : '#D5DBE6'
    g.beginPath()
    g.arc(APP_TW - 30, y0 + 19, 6, 0, TAU)
    g.fill()
    g.globalAlpha = 1
  }
}

function setupT13Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  setCam(camera, [0.2, 1.7, 4.6], [0.2, 0.98, -0.6], 29)
  lights(scene, [0, 1.0, -0.5])
  scene.background = new THREE.Color('#EEF3FB')
  scene.add(floorPlane(16, 12, mat('#ffffff', { map: tileTex('#E3EAF8', '#CCD7EC', 4, [16, 12]), roughness: 0.85 }), [0, 0, 1]))
  scene.add(flat(box(16, 4.4, 0.05, mat('#E3ECFC', { roughness: 0.95, emissive: new THREE.Color('#E3ECFC'), emissiveIntensity: 0.45 }), [0, 2.2, -1.75])))
  /* the flag board on its pedestal: three slide switches, an LED beside each */
  const metal = mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 })
  scene.add(cyl(0.05, 0.05, BOARD.y - BOARD.h / 2, metal, [BOARD.x, (BOARD.y - BOARD.h / 2) / 2, BOARD.z - 0.04]))
  scene.add(cyl(0.22, 0.24, 0.04, metal, [BOARD.x, 0.02, BOARD.z - 0.04]))
  scene.add(box(BOARD.w, BOARD.h, 0.08, mat('#FFFFFF', { roughness: 0.35, emissive: new THREE.Color('#DCE6FF'), emissiveIntensity: 0.3 }), [BOARD.x, BOARD.y, BOARD.z], 0.03))
  scene.add(flat(box(BOARD.w - 0.06, BOARD.h - 0.06, 0.006, mat('#1F2E63', { roughness: 0.45 }), [BOARD.x, BOARD.y, BOARD.z + 0.043], 0.02)))
  const bf = BOARD.z + 0.047
  const knobs = ROW_Y.map((y, i) => {
    scene.add(flat(box(0.24, 0.08, 0.02, mat('#3A4458', { roughness: 0.5 }), [BOARD.x + 0.04, y, bf + 0.01], 0.03)))
    const knob = box(0.11, 0.09, 0.05, mat(ROW_COL[i], { roughness: 0.35 }), [BOARD.x + 0.04, y, bf + 0.035], 0.025)
    scene.add(knob)
    const led = glowM(ROW_COL[i], '#3A4458')
    scene.add(flat(sphere(0.02, led, [BOARD.x - 0.16, y, bf + 0.012])))
    return { knob, led }
  })
  /* the running app: a monitor on its stand, a server beside it whose lights never stop */
  const app = liveTex(APP_TW, APP_TH, drawApp)
  scene.add(box(APP.w + 0.08, APP.h + 0.08, 0.06, mat('#1F2E63', { roughness: 0.4 }), [APP.x, APP.y, APP.z - 0.035], 0.03))
  scene.add(picture(app.tex, APP.w, APP.h, [APP.x, APP.y, APP.z + 0.001], { transparent: false }))
  scene.add(box(0.08, APP.y - APP.h / 2 - 0.04, 0.08, metal, [APP.x, (APP.y - APP.h / 2 - 0.04) / 2, APP.z - 0.06]))
  scene.add(box(0.5, 0.04, 0.3, metal, [APP.x, 0.02, APP.z - 0.04], 0.015))
  const SX = 1.42
  scene.add(box(0.28, 0.74, 0.42, mat('#1F2E63', { roughness: 0.32, metalness: 0.2 }), [SX, 0.37, -0.82], 0.03))
  const leds: THREE.MeshStandardMaterial[] = []
  for (let u = 0; u < 4; u++) {
    scene.add(flat(box(0.22, 0.12, 0.01, mat('#2C3E7A', { roughness: 0.4 }), [SX, 0.15 + u * 0.15, -0.605], 0.008)))
    for (let k = 0; k < 2; k++) {
      const m = glowM(C.green, '#3A4458')
      leds.push(m)
      scene.add(flat(sphere(0.013, m, [SX + 0.07 - k * 0.04, 0.15 + u * 0.15, -0.598])))
    }
  }
  /* one cable from each switch into its row; a pulse runs along it when the switch turns on */
  const cables = ROW_Y.map((y, i) => {
    const m = new THREE.MeshStandardMaterial({ color: '#9AA6BC', roughness: 0.5, emissive: new THREE.Color(ROW_COL[i]), emissiveIntensity: 0 })
    const lp = lightPath([v3([BOARD.x + BOARD.w / 2, y, BOARD.z]), v3([APP.x - APP.w / 2 - 0.04, y, APP.z])], 0.02, 0.013, m)
    lp.draw(1)
    scene.add(lp.mesh)
    return { ...lp, m }
  })
  const bead = sphere(0.024, new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), [0, 0, 0])
  const beadGlow = softGlow('rgba(91,136,255,0.9)', 0.22)
  scene.add(bead, beadGlow)
  /* board row i is everyday switch i (gold, teal, blue) */
  const clk = slideClock('S26T13', scene, devHold(HOLD13), [])
  return (t: number) => {
    const c = mod(clk.time(t), L13)
    const lv = [light13(0, c), light13(1, c)]
    app.paint((Math.round(lv[0] * 8) * 9 + Math.round(lv[1] * 8)) * 8 + (Math.floor(c * 4) % 8))
    let bk = -1
    knobs.forEach((k, i) => {
      const on = sw13(i, c)
      k.knob.position.x = BOARD.x + 0.04 + lerp(-0.06, 0.06, on)
      k.led.emissiveIntensity = 1.8 * on
      k.led.color.set(on > 0.5 ? '#FFFFFF' : '#3A4458')
      cables[i].m.emissiveIntensity = 0.45 * on
      const pk = pulse13(i, c)
      if (pk >= 0) {
        bk = i
        cables[i].path.getPointAt(pk, bead.position)
      }
    })
    bead.visible = bk >= 0
    beadGlow.position.copy(bead.position)
    beadGlow.quaternion.copy(camera.quaternion)
    setOp(beadGlow, bk >= 0 ? 0.9 : 0)
    leds.forEach((m, k) => {
      m.color.set('#FFFFFF')
      m.emissiveIntensity = 0.6 + 0.6 * Math.max(0, Math.sin(c * 5 + k * 1.9))
    })
  }
}

/* ================================================================== T15 · CCTV control room / release monitoring */

const L15 = 7
const F15 = 84
/* the door feed red, one guard pointing at it, the other on the radio */
const HOLD15 = 3.95
const HOLD15C = 3.6
const CAM15: V3 = [0, 1.8, 4.5]
const AT15: V3 = [0, 1.1, -0.6]
const FOV15 = 33
const T15 = { alert: [2.5, 4.9] as const, point: [2.65, 3.05, 4.7, 5.15] as const, reach: [3.0, 3.35] as const, lift: [3.45, 3.85] as const, lower: [4.95, 5.4] as const, rest: [5.45, 5.85] as const }
const alert15 = (c: number) => c >= T15.alert[0] && c < T15.alert[1]
/* the monitor wall: two rows of three, turned to face the room */
const WALL15 = { x: -0.78, y: 1.42, z: -1.0, rot: 0.42, sw: 0.42, sh: 0.3, gx: 0.45, gy: 0.33 }
const FEED_W = 120
const FEED_H = 84
/* the screen that alerts: top row, middle */
const ALERT_I = 1
const DESK15 = { x0: 0.05, x1: 1.55, zf: 0.12, zb: -0.3, h: 0.86 }
/* the radio at the desk's right end, out at her side (under her shoulder, every reach to it folded her arm: 2026-12-03) */
const RADIO_AT: V3 = [1.45, DESK15.h, -0.08]

/** a person on a CCTV picture: head and body, in one light tone */
function camPerson(g: CanvasRenderingContext2D, x: number, y: number, s: number, col: string) {
  g.fillStyle = col
  g.beginPath()
  g.arc(x, y - s * 0.78, s * 0.2, 0, TAU)
  g.fill()
  g.beginPath()
  g.roundRect(x - s * 0.22, y - s * 0.56, s * 0.44, s * 0.56, s * 0.14)
  g.fill()
}
/** one CCTV feed (kind 0..5), at frame f (0..55), the door feed alerting when `al` */
function drawFeed(g: CanvasRenderingContext2D, kind: number, f: number, al: boolean, concept: boolean) {
  const W = FEED_W
  const H = FEED_H
  const ph = (f % 56) / 56
  if (concept) {
    /* metric panels on navy: a line chart, latency, health dots, bars, a gauge, a heartbeat */
    g.fillStyle = '#0E1A3A'
    g.fillRect(0, 0, W, H)
    g.strokeStyle = 'rgba(127,164,255,0.18)'
    g.lineWidth = 1
    for (let y = 20; y < H; y += 16) {
      g.beginPath()
      g.moveTo(6, y)
      g.lineTo(W - 6, y)
      g.stroke()
    }
    const line = (fn: (u: number) => number, col: string, w = 2.2) => {
      g.strokeStyle = col
      g.lineWidth = w
      g.lineJoin = 'round'
      g.beginPath()
      for (let x = 8; x <= W - 8; x += 3) {
        const y = fn((x - 8) / (W - 16))
        if (x === 8) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.stroke()
    }
    if (kind === 1) {
      /* the error rate: flat and low, then a spike that climbs while the alert runs */
      line((u) => {
        const base = 62 + 3 * Math.sin((u + ph) * 19)
        const sp = al ? Math.max(0, (u - 0.55) / 0.45) : 0
        return base - sp * sp * 46
      }, al ? '#FF5A5A' : '#5B88FF', 2.6)
      g.strokeStyle = al ? 'rgba(255,90,90,0.7)' : 'rgba(255,90,90,0.45)'
      g.setLineDash([4, 3])
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(6, 34)
      g.lineTo(W - 6, 34)
      g.stroke()
      g.setLineDash([])
    }
    if (kind === 0) line((u) => 50 + 10 * Math.sin((u * 2 + ph) * TAU) + 4 * Math.sin((u * 7 + ph * 3) * TAU), '#7FA4FF')
    if (kind === 2)
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i === 5 && al ? '#FF8A3D' : C.green
        g.beginPath()
        g.arc(14 + (i % 4) * 30, 30 + Math.floor(i / 4) * 28, 8, 0, TAU)
        g.fill()
      }
    if (kind === 3)
      for (let i = 0; i < 6; i++) {
        const v = 0.35 + 0.5 * Math.abs(Math.sin(i * 1.7 + ph * TAU))
        rr(g, 12 + i * 17, H - 10 - v * 56, 11, v * 56, 3, '#5B88FF')
      }
    if (kind === 4) {
      g.strokeStyle = '#2C3E7A'
      g.lineWidth = 9
      g.beginPath()
      g.arc(W / 2, H - 16, 34, Math.PI, TAU)
      g.stroke()
      g.strokeStyle = C.teal
      g.beginPath()
      g.arc(W / 2, H - 16, 34, Math.PI, Math.PI * (1.35 + 0.15 * Math.sin(ph * TAU)))
      g.stroke()
    }
    if (kind === 5) line((u) => {
      const q = (u * 3 + ph) % 1
      return 48 - (q > 0.42 && q < 0.5 ? 26 * Math.sin(((q - 0.42) / 0.08) * Math.PI) : 0) + (q > 0.5 && q < 0.55 ? 8 : 0)
    }, C.green)
  } else {
    /* CCTV pictures in grey-blue: a corridor, the door, a car park, the lobby, the stairs, the gate */
    g.fillStyle = '#3A4A60'
    g.fillRect(0, 0, W, H)
    const lite = '#7E92AE'
    const pale = '#C7D3E4'
    if (kind === 0) {
      g.fillStyle = '#4C5E78'
      g.beginPath()
      g.moveTo(0, H)
      g.lineTo(46, 34)
      g.lineTo(74, 34)
      g.lineTo(W, H)
      g.fill()
      g.strokeStyle = lite
      g.lineWidth = 1.5
      g.strokeRect(46, 14, 28, 20)
      const k = (ph * 2) % 1
      camPerson(g, 60 + 8 * k, 36 + 40 * k, 10 + 26 * k, pale)
    }
    if (kind === 1) {
      g.fillStyle = '#4C5E78'
      g.fillRect(0, H - 18, W, 18)
      g.fillStyle = '#2A3648'
      g.fillRect(44, 14, 34, 52)
      g.fillStyle = al ? '#121822' : '#5A6E8C'
      g.fillRect(al ? 46 : 46, 16, al ? 12 : 30, 50)
      g.fillStyle = pale
      g.fillRect(70, 40, 4, 4)
      if (al) camPerson(g, 62 + 3 * Math.sin(ph * TAU * 4), 66, 34, '#E8EEF7')
    }
    if (kind === 2) {
      g.strokeStyle = lite
      g.lineWidth = 1.5
      for (let x = 10; x < W; x += 26) {
        g.beginPath()
        g.moveTo(x, 34)
        g.lineTo(x - 8, H)
        g.stroke()
      }
      rr(g, 14, 50, 22, 14, 4, '#8FA3BF')
      rr(g, 66, 50, 22, 14, 4, '#6F86A6')
      rr(g, 8 + ((ph * 2) % 1) * 100, 18, 24, 13, 4, pale)
    }
    if (kind === 3) {
      rr(g, 20, 44, 60, 18, 3, '#5A6E8C')
      g.fillStyle = '#5E8A6A'
      g.beginPath()
      g.arc(98, 40, 10, 0, TAU)
      g.fill()
      rr(g, 94, 48, 8, 16, 2, '#6F86A6')
      camPerson(g, 48 + 2 * Math.sin(ph * TAU * 2), 46, 24, pale)
    }
    if (kind === 4) {
      g.fillStyle = '#4C5E78'
      for (let i = 0; i < 6; i++) g.fillRect(10 + i * 16, H - 12 - i * 11, W, 11)
      const k = (ph * 2) % 1
      camPerson(g, 18 + k * 76, H - 12 - k * 60, 22, pale)
    }
    if (kind === 5) {
      g.fillStyle = '#4C5E78'
      g.fillRect(0, H - 22, W, 22)
      rr(g, 14, 36, 8, 30, 2, '#8FA3BF')
      g.save()
      g.translate(18, 40)
      g.rotate(-Math.PI * 0.42 * Math.max(0, Math.sin(ph * TAU)))
      rr(g, 0, -3, 70, 6, 3, pale)
      g.restore()
      rr(g, 76 - 30 * Math.max(0, Math.sin(ph * TAU)), 56, 34, 16, 4, '#8FA3BF')
    }
    /* the recording dot (no letters) */
    if (f % 8 < 5) {
      g.fillStyle = '#FF5A5A'
      g.beginPath()
      g.arc(9, 8, 3.2, 0, TAU)
      g.fill()
    }
  }
  if (al && kind === ALERT_I) {
    g.strokeStyle = f % 4 < 2 ? '#FF4D4D' : '#FF8A8A'
    g.lineWidth = 6
    g.strokeRect(3, 3, W - 6, H - 6)
  }
}

/** the monitor wall: a navy frame on two legs, six screens; returns each screen's texture and the alert frame */
function monitorWall15(scene: THREE.Scene, concept: boolean) {
  const grp = new THREE.Group()
  grp.position.set(WALL15.x, WALL15.y, WALL15.z)
  grp.rotation.y = WALL15.rot
  scene.add(grp)
  const navy = mat('#1F2E63', { roughness: 0.4, metalness: 0.15 })
  grp.add(box(1.42, 0.72, 0.08, navy, [0, 0, -0.05], 0.02))
  const metal = mat('#9AA4B4', { roughness: 0.4, metalness: 0.3 })
  for (const x of [-0.5, 0.5]) {
    grp.add(box(0.06, WALL15.y - 0.36, 0.06, metal, [x, -(WALL15.y - 0.36) / 2 - 0.36, -0.06]))
    grp.add(box(0.1, 0.03, 0.4, metal, [x, -WALL15.y + 0.015, -0.06], 0.01))
  }
  const feeds = [0, 1, 2, 3, 4, 5].map((k) => {
    const tx = liveTex(FEED_W, FEED_H, (g, s) => drawFeed(g, k, s % 64, s >= 64, concept), 3)
    const col = k % 3
    const row = Math.floor(k / 3)
    const p = picture(tx.tex, WALL15.sw, WALL15.sh, [(col - 1) * WALL15.gx, row === 0 ? WALL15.gy / 2 : -WALL15.gy / 2, 0.0], { transparent: false })
    grp.add(p)
    return tx
  })
  /* the alert frame round the alerting screen: four red bars that glow */
  const redM = glowM('#FF3B3B', '#FFB3B3')
  const ax = 0
  const ay = WALL15.gy / 2
  for (const [w, h, x, y] of [
    [WALL15.sw + 0.04, 0.018, ax, ay + WALL15.sh / 2 + 0.009],
    [WALL15.sw + 0.04, 0.018, ax, ay - WALL15.sh / 2 - 0.009],
    [0.018, WALL15.sh, ax - WALL15.sw / 2 - 0.011, ay],
    [0.018, WALL15.sh, ax + WALL15.sw / 2 + 0.011, ay],
  ])
    grp.add(flat(box(w, h, 0.012, redM, [x, y, 0.004])))
  grp.updateMatrixWorld(true)
  const alertPt = grp.localToWorld(new THREE.Vector3(ax, ay, 0))
  return { grp, feeds, redM, alertPt }
}

function room15(scene: THREE.Scene) {
  scene.background = new THREE.Color('#E6ECF6')
  scene.add(floorPlane(16, 12, mat('#ffffff', { map: tileTex('#C9D3E6', '#B9C4DA', 3, [14, 10]), roughness: 0.9 }), [0, 0, 1]))
  scene.add(flat(box(16, 4.4, 0.05, mat('#E1E8F4', { roughness: 0.95, emissive: new THREE.Color('#E1E8F4'), emissiveIntensity: 0.3 }), [0, 2.2, -1.65])))
  scene.add(flat(box(16, 0.1, 0.03, mat('#2B3F86', { roughness: 0.6 }), [0, 0.05, -1.62])))
}

/* ------------------------------------------------------------------ T15 everyday: the security control room */

function setupT15Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM15, AT15, FOV15)
  lights(scene, [0, 1.0, -0.6])
  room15(scene)
  const wall = monitorWall15(scene, false)
  /* a CCTV camera on its bracket, high on the back wall, its red light blinking */
  const cam = new THREE.Group()
  cam.add(box(0.06, 0.12, 0.04, mat('#D9DEE7', { roughness: 0.4 }), [0, 0.06, 0], 0.01))
  cam.add(box(0.06, 0.03, 0.16, mat('#D9DEE7', { roughness: 0.4 }), [0, 0.0, 0.07], 0.01))
  const body2 = new THREE.Group()
  body2.add(box(0.11, 0.09, 0.24, mat('#F4F6FA', { roughness: 0.35 }), [0, 0, 0], 0.03))
  body2.add(cyl(0.035, 0.035, 0.02, mat('#1F2E63', { roughness: 0.3 }), [0, 0, 0.125]).rotateX(Math.PI / 2))
  const recM = glowM('#FF3B3B', '#5A2A2A')
  body2.add(sphere(0.008, recM, [0.035, 0.03, 0.11]))
  body2.position.set(0, -0.05, 0.16)
  body2.rotation.set(0.35, -0.5, 0)
  cam.add(body2)
  cam.position.set(-0.05, 2.0, -1.6)
  scene.add(cam)
  /* the guards' desk: keyboard, mug, the radio standing at its right end */
  const dw = DESK15.x1 - DESK15.x0
  const dxc = (DESK15.x0 + DESK15.x1) / 2
  const dzc = (DESK15.zf + DESK15.zb) / 2
  const dd = DESK15.zf - DESK15.zb
  scene.add(box(dw, DESK15.h - 0.04, dd, mat('#7F8CA8', { roughness: 0.6 }), [dxc, (DESK15.h - 0.04) / 2, dzc]))
  scene.add(flat(box(dw - 0.1, 0.05, 0.01, mat('#2B3F86', { roughness: 0.5 }), [dxc, DESK15.h - 0.16, DESK15.zf + 0.005])))
  scene.add(box(dw + 0.04, 0.04, dd + 0.04, mat('#DDE3EE', { roughness: 0.5 }), [dxc, DESK15.h - 0.02, dzc], 0.012))
  scene.add(box(0.36, 0.02, 0.12, mat('#2A2F3A', { roughness: 0.5 }), [0.5, DESK15.h + 0.01, -0.04], 0.006))
  scene.add(cyl(0.035, 0.03, 0.09, mat('#FFFFFF', { roughness: 0.4 }), [0.16, DESK15.h + 0.045, 0.0]))
  scene.add(flat(box(0.03, 0.04, 0.01, mat('#2D63FB', { roughness: 0.4 }), [0.16, DESK15.h + 0.05, 0.036])))
  const radio = new THREE.Group()
  radio.add(box(0.07, 0.15, 0.04, mat('#2A2F3A', { roughness: 0.45 }), [0, 0.075, 0], 0.012))
  radio.add(cyl(0.008, 0.008, 0.09, mat('#2A2F3A', { roughness: 0.4 }), [0.022, 0.19, 0]))
  const rScreen = glowM(C.green, '#3A6B4A')
  radio.add(flat(box(0.045, 0.03, 0.004, rScreen, [0, 0.115, 0.021])))
  for (let k = 0; k < 3; k++) radio.add(flat(box(0.045, 0.005, 0.004, mat('#4A5160'), [0, 0.07 - k * 0.012, 0.021])))
  scene.add(radio)

  /* ---- the guards: A points at the screen (his rig L hand), B radios in (her rig R hand) ---- */
  const BADGE = (
    <g data-part="badge">
      <rect x={150} y={207} width={34} height={8} rx={3} fill="#1B2A5E" />
      <rect x={216} y={207} width={34} height={8} rx={3} fill="#1B2A5E" />
      <path d="M 222 250 L 236 246 L 250 250 L 248 268 C 245 276 240 280 236 282 C 232 280 227 276 224 268 Z" fill="#F2B33D" stroke="#B07D1E" strokeWidth={2} />
      <circle cx={236} cy={263} r={4} fill="#B07D1E" />
    </g>
  )
  const ga = body(who(CAST_PRESETS.dev, { name: 'Guard A', hair: { style: 'buzz', color: '#1E1E24' }, outfit: { top: 'shirt', topColor: '#2B3F86', bottom: 'trousers', bottomColor: '#1F2A4A', shoeColor: '#2A2A30' }, accessories: { beard: 'short', watch: true } }), [0.45, 0, -0.62], 1.74)
  const gb = body(who(CAST_PRESETS.riya, { name: 'Guard B', skinTone: 'dusky', hair: { style: 'ponytail', color: '#1E1E24' }, outfit: { top: 'shirt', topColor: '#2B3F86', bottom: 'trousers', bottomColor: '#1F2A4A', shoeColor: '#2A2A30' }, accessories: { earrings: false } }), [1.1, 0, -0.62], 1.64)
  const tmp = new THREE.Vector3()
  const pointW = (c: number) => hold(c, ...T15.point)
  /* review 2026-12-03: aimed AT the alert screen his reach ran past the 40 px margin of his own sprite frame, so the wrist
     and hand were cut off at the monitor. His arm now points along the line from his shoulder to the red screen, nearly
     straight, in front of the monitor's right-hand screens; his frame is widened (WIDE_A) so the hand and finger fit
     inside it (he has no drawn-again arm, which assumes the 40 px margin) */
  const alertR = worldToRig(wall.alertPt, ga.root, ga.h, camera)
  const shA = { x: 200 - (ga.sh - 6), y: 205 }
  const dir = { x: alertR.x - shA.x, y: alertR.y - 6 - shA.y }
  const dl = Math.hypot(dir.x, dir.y)
  /* the hand point (the knuckles) keeps 44 px inside the frame's edge for the pointing finger */
  const WIDE_A = 110
  const reachPx = Math.min(UA + FA - 12, ((shA.x - (-WIDE_A + 44)) * dl) / Math.max(1, -dir.x))
  const POINT_AT = { x: shA.x + (dir.x / dl) * reachPx, y: shA.y + (dir.y / dl) * reachPx }
  const pointArm = (() => {
    const u = ik2('L', ga.sh, POINT_AT, false)
    const v = ik2('L', ga.sh, POINT_AT, true)
    return Math.cos(u.s * DEG) >= Math.cos(v.s * DEG) ? u : v
  })()
  const armA = (c: number): Arm => mixArm(REST, pointArm, pointW(c))
  /* review 2026-12-03 ("the hand position is unnatural when she picks it up"): her fist closes round the radio's middle
     (it sat on top of the fist), her arm keeps its elbow DOWN all the way (it went out flat at chest height, and on the
     reach folded into a Z), and the radio comes up beside her jaw, its antenna by her cheek, the way a radio is spoken
     into; her hand is drawn again in front of it, so the fingers wrap round its front */
  const RADIO_MID = 0.075
  const grab = v3(RADIO_AT).add(new THREE.Vector3(0, RADIO_MID, 0))
  const lifted = grab.clone().add(new THREE.Vector3(0, 0.07, 0))
  const jaw = rigToWorld({ x: 200 + gb.sh * 0.8, y: 194 }, gb.h, gb.root, camera, new THREE.Vector3())
  /** the arm that puts her fist on world point k, of the two elbows the one nearer `guide` */
  const armNear = (k: THREE.Vector3, guide: Arm): Arm => {
    const pr = worldToRig(k, gb.root, gb.h, camera)
    const a = ik2('R', gb.sh, pr, false)
    const d = ik2('R', gb.sh, pr, true)
    return Math.abs(a.s - guide.s) + Math.abs(a.e - guide.e) <= Math.abs(d.s - guide.s) + Math.abs(d.e - guide.e) ? a : d
  }
  const lowOf = (k: THREE.Vector3): Arm => {
    const pr = worldToRig(k, gb.root, gb.h, camera)
    const a = ik2('R', gb.sh, pr, false)
    const d = ik2('R', gb.sh, pr, true)
    return Math.cos(a.s * DEG) >= Math.cos(d.s * DEG) ? a : d
  }
  /* the two end poses, both elbow down (her arm out and down to the radio on the desk; her fist at her jaw), and the
     fist lifted straight up off the desk between them; the rest of the way is a blend of the JOINTS, so the elbow
     swings smoothly down and in instead of flipping across her body or up to the side (review 2026-12-03) */
  const deskArm = lowOf(grab)
  const liftArm = armNear(lifted, deskArm)
  /* the jaw pose's angles taken the short way round from the lifted pose, so the forearm sweeps UP to the jaw (stored a
     turn away, the blend swung it down through the desk) */
  const unwrap = (v: number, ref: number) => v - 360 * Math.round((v - ref) / 360)
  const jaw0 = lowOf(jaw)
  const jawArm: Arm = { s: unwrap(jaw0.s, liftArm.s), e: unwrap(jaw0.e, liftArm.e) }
  /* how far her hand is to the radio on the desk, and up at her jaw */
  const reachW = (c: number) => hold(c, T15.reach[0], T15.reach[1], T15.lift[0], T15.lift[1]) + hold(c, T15.lower[0], T15.lower[1], T15.rest[0], T15.rest[1])
  const upW = (c: number) => hold(c, T15.lift[0], T15.lift[1], T15.lower[0], T15.lower[1])
  const held = (c: number) => c > T15.reach[1] - 0.05 && c < T15.rest[0] + 0.05
  const at = new THREE.Vector3()
  const armB = (c: number): Arm => {
    let a = REST
    const r = reachW(c)
    /* to the radio and back: the arm swings out and down to it (a plain blend of two elbow-down arms) */
    if (r > 0) a = mixArm(REST, deskArm, r)
    const u = upW(c)
    /* radio to jaw and back: the fist straight up off the desk, then the joints blend to the jaw pose */
    if (u > 0) a = u <= 0.25 ? armNear(at.copy(grab).lerp(lifted, u / 0.25), deskArm) : mixArm(liftArm, jawArm, (u - 0.25) / 0.75)
    return a
  }
  const watch = (p: Pose) => lookAt(p, -0.78, 1, -0.15)
  const poseA = (p: Pose, c: number) => {
    setArms(p, armA(c), { s: 6, e: 10 })
    pointHand(p, pointW(c), 'L')
    watch(p)
    to(p, 'lean', -4, pointW(c))
    to(p, 'bow', 0.08, pointW(c))
  }
  const poseB = (p: Pose, c: number) => {
    setArms(p, { s: 6, e: 10 }, armB(c))
    grip(p, 'R', held(c) ? 1 : 0)
    watch(p)
    /* she looks to the radio as she picks it up and puts it down */
    lookAt(p, 0.3, hold(c, T15.reach[0], T15.reach[0] + 0.15, T15.reach[1], T15.lift[0] + 0.1) + hold(c, T15.lower[0] + 0.15, T15.lower[1], T15.rest[0], T15.rest[0] + 0.15), 0.85)
  }
  const HB = devHold(HOLD15)
  const pa = person({ config: ga.cfg, dress: withTop(BADGE), seed: 2615, faces: [[0, 'neutral'], [2.55, 'surprised'], [3.3, 'worried'], [5.0, 'happy'], [6.3, 'neutral']], pose: poseA, loop: L15, height: ga.h, frames: F15, redraw, holdT: HB, wide: WIDE_A })
  const pb = person({ config: gb.cfg, dress: withTop(BADGE), seed: 2616, faces: [[0, 'neutral'], [2.7, 'worried'], [3.7, 'thinking'], [5.0, 'happy'], [6.3, 'neutral']], pose: poseB, loop: L15, height: gb.h, frames: F15, redraw, holdT: HB })
  pa.object.position.copy(ga.root)
  pb.object.position.copy(gb.root)
  scene.add(pa.object, pb.object)
  const front = frontArms(scene, pb, gb, camera, 't15b', 0.56)
  const clk = slideClock('S26T15', scene, HB, [pa, pb])
  const hw = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L15)
    const cq = frameT(c, L15, F15)
    pa.update(c, camera)
    pb.update(c, camera)
    const al = alert15(c)
    const f = Math.floor(c * 8) % 56
    wall.feeds.forEach((tx) => tx.paint(f + (al ? 64 : 0)))
    wall.redM.emissiveIntensity = al ? 1.2 + 1.0 * Math.max(0, Math.sin(c * TAU * 2.2)) : 0
    wall.redM.color.set(al ? '#FFFFFF' : '#3A4458')
    recM.emissiveIntensity = Math.floor(c * 2) % 2 ? 1.8 : 0.2
    /* her forearm drawn again in front of the desk only while the hand is up at the desk or holds the radio */
    front(null, held(cq) || reachW(cq) > 0.35 ? armB(cq) : null)
    /* the radio: on the desk, or in her hand (in front of her, behind her drawn-again hand) */
    if (held(cq)) {
      /* the radio's middle in her fist: drawn just behind her drawn-again hand (0.56), in front of her body */
      rigToWorld(handPt('R', gb.sh, armB(cq)), gb.h, gb.root, camera, hw)
      towardCamera(hw, camera, 0.5)
      radio.position.set(hw.x, hw.y - RADIO_MID, hw.z)
      radio.rotation.set(0, -0.2 * (1 - upW(cq)), 0.08 * upW(cq))
    } else {
      radio.position.set(...RADIO_AT)
      radio.rotation.set(0, -0.2, 0)
    }
    rScreen.emissiveIntensity = upW(c) > 0.5 ? 1.6 + 0.6 * Math.sin(c * 30) : 0.5
  }
}

/* ------------------------------------------------------------------ T15 concept: the monitoring wall and the racks */

function setupT15Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  setCam(camera, CAM15, AT15, FOV15)
  lights(scene, [0, 1.0, -0.6])
  room15(scene)
  const wall = monitorWall15(scene, true)
  /* the alert beacon on the wall's top: a red dome that lights, a beam that turns */
  const top = wall.grp.localToWorld(new THREE.Vector3(0, 0.36, -0.05))
  scene.add(cyl(0.07, 0.08, 0.05, mat('#3A4458', { roughness: 0.4 }), [top.x, top.y + 0.025, top.z]))
  const domeM = glowM('#FF3B3B', '#F2B8B8', { transparent: true, opacity: 0.92 })
  const dome = mesh(new THREE.SphereGeometry(0.075, 24, 16, 0, TAU, 0, Math.PI / 2), domeM, [top.x, top.y + 0.05, top.z])
  scene.add(dome)
  const beamM = new THREE.MeshBasicMaterial({ map: haloTex('rgba(255,60,60,0.85)'), transparent: true, depthWrite: false, toneMapped: false, opacity: 0, side: THREE.DoubleSide })
  const beam = new THREE.Group()
  for (const r of [0, Math.PI / 2]) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.16), beamM)
    pl.rotation.y = r
    beam.add(pl)
  }
  beam.position.set(top.x, top.y + 0.09, top.z)
  scene.add(beam)
  const bglow = softGlow('rgba(255,70,70,0.75)', 0.55)
  bglow.position.set(top.x, top.y + 0.09, top.z + 0.02)
  scene.add(bglow)
  /* two racks where the guards stood; cables from their tops to the wall */
  const RX = [0.55, 1.18]
  const RZ = -1.18
  const RHt = 1.5
  const navy = mat('#1F2E63', { roughness: 0.32, metalness: 0.2 })
  const leds: { m: THREE.MeshStandardMaterial; rack: number; k: number }[] = []
  RX.forEach((x, i) => {
    scene.add(box(0.5, RHt, 0.46, navy, [x, RHt / 2, RZ], 0.03))
    for (let u = 0; u < 6; u++) {
      scene.add(flat(box(0.4, 0.16, 0.012, mat('#2C3E7A', { roughness: 0.4 }), [x, 0.22 + u * 0.21, RZ + 0.236], 0.01)))
      for (let k = 0; k < 2; k++) {
        const m = glowM(C.green, '#3A4458')
        leds.push({ m, rack: i, k: u * 2 + k })
        scene.add(flat(sphere(0.014, m, [x + 0.14 - k * 0.045, 0.22 + u * 0.21, RZ + 0.245])))
      }
    }
  })
  const corner = wall.grp.localToWorld(new THREE.Vector3(0.71, 0.36, -0.05))
  const cableM = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: '#8FA0BF', roughness: 0.5, emissive: new THREE.Color('#5B88FF'), emissiveIntensity: 0.25 }))
  const paths = [
    lightPath([v3([RX[0], RHt, RZ]), v3([RX[0], 1.9, RZ]), v3([corner.x - 0.05, 1.9, RZ]), v3([corner.x - 0.05, 1.9, corner.z + 0.02]), v3([corner.x - 0.05, corner.y + 0.02, corner.z + 0.02])], 0.05, 0.014, cableM[0]),
    lightPath([v3([RX[1], RHt, RZ]), v3([RX[1], 1.98, RZ]), v3([corner.x - 0.16, 1.98, RZ]), v3([corner.x - 0.16, 1.98, corner.z + 0.06]), v3([corner.x - 0.16, corner.y + 0.03, corner.z + 0.06])], 0.05, 0.014, cableM[1]),
  ]
  paths.forEach((p) => {
    p.draw(1)
    scene.add(p.mesh)
  })
  const beads = paths.map(() => {
    const b = sphere(0.022, new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), [0, 0, 0])
    const g = softGlow('rgba(91,136,255,0.85)', 0.16)
    scene.add(b, g)
    return { b, g }
  })
  const clk = slideClock('S26T15', scene, devHold(HOLD15C), [])
  return (t: number) => {
    const c = mod(clk.time(t), L15)
    const al = alert15(c)
    const f = Math.floor(c * 8) % 56
    wall.feeds.forEach((tx) => tx.paint(f + (al ? 64 : 0)))
    const flash = al ? 0.5 + 0.5 * Math.sin(c * TAU * 2.2) : 0
    wall.redM.emissiveIntensity = al ? 1.2 + flash : 0
    wall.redM.color.set(al ? '#FFFFFF' : '#3A4458')
    domeM.emissiveIntensity = al ? 1.4 + 1.2 * flash : 0.05
    beam.rotation.y = c * TAU * 1.1
    beamM.opacity = al ? 0.75 : 0
    bglow.quaternion.copy(camera.quaternion)
    setOp(bglow, al ? 0.5 + 0.4 * flash : 0)
    leds.forEach(({ m, rack, k }) => {
      const bad = al && rack === 0
      m.color.set('#FFFFFF')
      m.emissive.set(bad ? '#FF3B3B' : k % 2 ? '#7FA4FF' : C.green)
      m.emissiveIntensity = bad ? (Math.floor(c * 6 + k) % 2 ? 2.2 : 0.4) : 0.8 + 0.4 * Math.max(0, Math.sin(c * 5 + k * 1.7))
    })
    cableM[0].emissive.set(al ? '#FF3B3B' : '#5B88FF')
    cableM[0].emissiveIntensity = al ? 0.6 + 0.4 * flash : 0.25
    beads.forEach(({ b, g }, i) => {
      const k = mod(c / 1.4 + i * 0.5, 1)
      paths[i].path.getPointAt(k, b.position)
      g.position.copy(b.position)
      g.quaternion.copy(camera.quaternion)
      ;(b.material as THREE.MeshBasicMaterial).color.set(al && i === 0 ? '#FFB3B3' : '#FFFFFF')
      setOp(g, 0.8)
    })
  }
}

/* ================================================================== T19 · quality checks before the stores / promotion gates */

const L19 = 6
const F19 = 72
/* the stamp just lifted off the box, its green check on it */
const HOLD19 = 2.72
const HOLD19C = 2.95
const CAM19: V3 = [-0.12, 1.82, 4.35]
const AT19: V3 = [-0.12, 0.88, -0.8]
const FOV19 = 31
const BELT = { x0: -1.12, x1: 0.5, z: -0.35, w: 0.42, top: 0.745 }
const TURN_X = 0.68
const VAN_Z = -1.95 // the van's open back
const RAMP = { z0: -0.56, z1: -1.95, y1: 0.6 }
const SCAN_X = -0.5
const STOP_X = 0.0
const BOXS = { w: 0.3, h: 0.26, d: 0.28 }
const T19 = { ride: [0, 1.4] as const, scan: [0.42, 1.0] as const, look: [1.3, 1.6, 3.0, 3.2] as const, stamp: [2.05, 2.4, 2.62, 3.0] as const, press: 2.46, out: [3.1, 3.8] as const, ramp: [3.8, 5.0] as const, gone: [5.0, 5.4] as const, next: [4.6, 6.0] as const }

/** the checked box's place: along the belt, stopped at the inspector, off the end, down the ramp into the van */
function boxPath(c: number, out: THREE.Vector3) {
  const y = BELT.top + BOXS.h / 2
  if (c < T19.ride[1]) return out.set(lerp(-0.88, STOP_X, seg(c, T19.ride[0], T19.ride[1])), y, BELT.z)
  if (c < T19.out[0]) return out.set(STOP_X, y, BELT.z)
  if (c < T19.ramp[0]) return out.set(lerp(STOP_X, TURN_X, seg(c, T19.out[0], T19.out[1])), y, BELT.z)
  const z = lerp(BELT.z, -2.45, seg(c, T19.ramp[0], T19.ramp[1]))
  const k = clamp01((-z - -RAMP.z0) / (RAMP.z0 - RAMP.z1))
  return out.set(TURN_X, lerp(BELT.top, RAMP.y1, k) + BOXS.h / 2, z)
}
/** the next box coming out of the machine */
const nextX = (c: number) => lerp(-1.42, -0.88, seg(c, T19.next[0], T19.next[1]))
/** how far the belt has moved (the stripes are 0.1 apart; a whole loop moves it 2.1, 21 stripes, so it is seamless) */
const beltRun = (c: number) => 0.88 * seg(c, T19.ride[0], T19.ride[1]) + 0.68 * seg(c, T19.out[0], T19.out[1]) + 0.54 * seg(c, T19.next[0], T19.next[1])
const marked19 = (c: number) => c >= T19.press && c < T19.gone[1] + 0.1

/** a green check in a ring, as stamp ink */
const checkTex = () =>
  canvasTex(64, 64, (g) => {
    g.strokeStyle = 'rgba(22,163,74,0.95)'
    g.lineWidth = 5
    g.beginPath()
    g.arc(32, 32, 25, 0, TAU)
    g.stroke()
    g.lineWidth = 7
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(19, 33)
    g.lineTo(28, 43)
    g.lineTo(46, 22)
    g.stroke()
  })

/** a carton with tape over its top and a check decal (hidden until stamped) */
function carton(check: THREE.Texture) {
  const g = new THREE.Group()
  const m = mat('#C9955B', { roughness: 0.75, transparent: true })
  const tape = mat('#E7C48F', { roughness: 0.5, transparent: true })
  g.add(box(BOXS.w, BOXS.h, BOXS.d, m, [0, 0, 0], 0.012))
  g.add(flat(box(BOXS.w + 0.004, 0.004, 0.06, tape, [0, BOXS.h / 2 + 0.001, 0])))
  g.add(flat(box(0.004, BOXS.h * 0.4, 0.06, tape, [BOXS.w / 2 + 0.001, BOXS.h * 0.3, 0])))
  const deco = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), basic(check, { opacity: 0 }))
  deco.rotation.x = -Math.PI / 2
  deco.position.set(0.06, BOXS.h / 2 + 0.004, 0.04)
  g.add(deco)
  return { g, mats: [m, tape], deco }
}

/** the belt, the turn and the roller ramp; the machine with its strip curtain; the scanner arch */
function line19(scene: THREE.Scene, concept: boolean) {
  const frame = mat(concept ? '#1F2E63' : '#5E6675', { roughness: 0.5, metalness: 0.2 })
  const bw = BELT.x1 - BELT.x0
  const bxc = (BELT.x0 + BELT.x1) / 2
  scene.add(box(bw, 0.12, BELT.w, frame, [bxc, BELT.top - 0.07, BELT.z], 0.015))
  for (const x of [BELT.x0 + 0.1, BELT.x1 - 0.1])
    for (const dz of [-0.16, 0.16]) scene.add(box(0.05, BELT.top - 0.12, 0.05, frame, [x, (BELT.top - 0.12) / 2, BELT.z + dz]))
  const stripes = canvasTex(64, 16, (g) => {
    g.fillStyle = concept ? '#16224A' : '#2E333D'
    g.fillRect(0, 0, 64, 16)
    g.fillStyle = concept ? '#5B88FF' : '#3E444F'
    g.fillRect(0, 0, 10, 16)
  })
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping
  stripes.repeat.set(bw / 0.1, 1)
  const beltTop = new THREE.Mesh(new THREE.PlaneGeometry(bw, BELT.w - 0.04), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.7, emissive: new THREE.Color(concept ? '#2D63FB' : '#000000'), emissiveIntensity: concept ? 0.25 : 0 }))
  beltTop.rotation.x = -Math.PI / 2
  beltTop.position.set(bxc, BELT.top + 0.001, BELT.z)
  scene.add(beltTop)
  /* the turn: a square of rollers at the belt's end */
  scene.add(box(0.44, 0.12, 0.44, frame, [TURN_X, BELT.top - 0.07, BELT.z], 0.015))
  const roller = mat(concept ? '#9FB2D8' : '#B8C0CC', { roughness: 0.3, metalness: 0.5 })
  for (let k = 0; k < 4; k++) scene.add(cyl(0.022, 0.022, 0.4, roller, [TURN_X - 0.15 + k * 0.1, BELT.top - 0.01, BELT.z]).rotateX(Math.PI / 2))
  scene.add(box(0.05, BELT.top - 0.12, 0.05, frame, [TURN_X + 0.16, (BELT.top - 0.12) / 2, BELT.z + 0.16]))
  /* the ramp back to the van, sloping a little, rollers across it */
  const rl = RAMP.z0 - RAMP.z1
  const slope = Math.atan2(BELT.top - RAMP.y1, rl)
  const ramp = new THREE.Group()
  ramp.add(box(0.44, 0.08, rl, frame, [0, -0.05, 0], 0.012))
  for (let k = 0; k < 11; k++) ramp.add(cyl(0.02, 0.02, 0.4, roller, [0, 0.0, -rl / 2 + 0.07 + k * 0.125]).rotateZ(Math.PI / 2))
  ramp.position.set(TURN_X, (BELT.top + RAMP.y1) / 2 - 0.02, (RAMP.z0 + RAMP.z1) / 2)
  ramp.rotation.x = -slope
  scene.add(ramp)
  for (const z of [-0.95, -1.6]) scene.add(box(0.05, 0.6, 0.05, frame, [TURN_X + 0.18, 0.3, z]))
  /* the machine the products come out of, with a strip curtain over its mouth */
  const MX = -1.34
  const body2 = mat(concept ? '#1F2E63' : C.brand, { roughness: 0.4 })
  scene.add(box(0.46, 1.12, 0.62, body2, [MX, 0.56, BELT.z], 0.04))
  scene.add(flat(box(0.3, 0.2, 0.004, mat(concept ? '#2C3E7A' : '#DCE6FF', { roughness: 0.4 }), [MX, 0.9, BELT.z + 0.312], 0.02)))
  const runLed = glowM(C.green, '#3A4458')
  scene.add(flat(sphere(0.02, runLed, [MX + 0.1, 0.9, BELT.z + 0.316])))
  const strips: THREE.Mesh[] = []
  if (!concept) {
    const stripM = mat('#CFE0FF', { roughness: 0.2, transparent: true, opacity: 0.55 })
    for (let k = 0; k < 5; k++) {
      const s = box(0.008, 0.32, 0.075, stripM, [0, -0.16, 0])
      const piv = new THREE.Group()
      piv.add(s)
      piv.position.set(MX + 0.235, BELT.top + 0.34, BELT.z - 0.16 + k * 0.08)
      scene.add(piv)
      strips.push(piv as unknown as THREE.Mesh)
    }
  } else {
    /* the pipeline's outlet: a glowing ring on the machine's mouth */
    const ring = mesh(new THREE.TorusGeometry(0.17, 0.018, 12, 40), glowM('#5B88FF', '#DCE6FF'), [MX + 0.235, BELT.top + 0.17, BELT.z])
    ring.rotation.y = Math.PI / 2
    ;(ring.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.4
    scene.add(ring)
  }
  /* the scanner arch: two posts and a beam, a light sheet that sweeps the passing box, a lamp that turns green */
  const archM = mat(concept ? '#2D63FB' : '#2B3F86', { roughness: 0.4 })
  for (const dz of [-0.24, 0.24]) scene.add(box(0.05, 0.62, 0.05, archM, [SCAN_X, BELT.top + 0.31, BELT.z + dz], 0.01))
  scene.add(box(0.07, 0.06, 0.54, archM, [SCAN_X, BELT.top + 0.64, BELT.z], 0.012))
  const sheetM = new THREE.MeshBasicMaterial({ color: '#7FC4FF', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.03), sheetM)
  sheet.rotation.y = Math.PI / 2
  sheet.position.set(SCAN_X, BELT.top + 0.05, BELT.z)
  scene.add(sheet)
  const lampM = glowM(C.green, '#3A4458')
  scene.add(sphere(0.03, lampM, [SCAN_X, BELT.top + 0.7, BELT.z]))
  return { beltTop, stripes, strips, sheet, sheetM, lampM, runLed }
}
function scanState(c: number, s: ReturnType<typeof line19>) {
  const sc = hold(c, T19.scan[0], T19.scan[0] + 0.06, T19.scan[1] - 0.06, T19.scan[1])
  s.sheet.position.y = BELT.top + 0.05 + 0.5 * (0.5 - 0.5 * Math.cos(((c - T19.scan[0]) / 0.29) * Math.PI))
  s.sheetM.opacity = 0.85 * sc
  s.lampM.emissiveIntensity = 1.8 * hold(c, T19.scan[1], T19.scan[1] + 0.1, 1.55, 1.75)
  s.lampM.color.set(s.lampM.emissiveIntensity > 0.2 ? '#FFFFFF' : '#3A4458')
  s.stripes.offset.x = -beltRun(c) * 10
  s.runLed.emissiveIntensity = 0.8 + 0.6 * Math.max(0, Math.sin(c * 6))
  /* the curtain strips swing aside as a box pushes out through them */
  const push = Math.max(hold(c, T19.next[0] + 0.5, T19.next[0] + 0.9, T19.next[1] - 0.2, T19.next[1] + 0.2), hold(c, -0.2, 0, 0.1, 0.4))
  s.strips.forEach((p, k) => ((p as unknown as THREE.Group).rotation.z = -0.55 * push * (0.8 + 0.2 * Math.sin(k * 1.3 + c * 9))))
}

/* ------------------------------------------------------------------ T19 everyday: the packing line, the inspector, the van */

function setupT19Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, CAM19, AT19, FOV19)
  lights(scene, [0, 1.0, -0.8], 2.4, 6)
  scene.background = new THREE.Color('#F1ECE3')
  scene.add(floorPlane(16, 12, mat('#ffffff', { map: tileTex('#D8D3C9', '#C8C2B6', 2, [12, 9]), roughness: 0.9 }), [0, 0, 1]))
  /* a yellow safety line on the floor in front of the line */
  scene.add(flat(box(3.2, 0.004, 0.04, mat('#F2B33D', { roughness: 0.6 }), [-0.12, 0.002, 0.05])))
  /* the back wall with the loading door, the store's van backed up to it */
  const wallM = mat('#E8E2D6', { roughness: 0.95, emissive: new THREE.Color('#E8E2D6'), emissiveIntensity: 0.25 })
  const WZ = -2.05
  const D0 = 0.05
  const D1 = 1.31
  const DH = 1.8
  scene.add(flat(box(3.2, 3.2, 0.06, wallM, [D0 - 1.6, 1.6, WZ])))
  scene.add(flat(box(2.4, 3.2, 0.06, wallM, [D1 + 1.2, 1.6, WZ])))
  scene.add(flat(box(D1 - D0, 3.2 - DH, 0.06, wallM, [(D0 + D1) / 2, DH + (3.2 - DH) / 2, WZ])))
  scene.add(flat(box(D1 - D0 + 0.12, 0.16, 0.12, mat('#9AA4B4', { roughness: 0.5, metalness: 0.3 }), [(D0 + D1) / 2, DH + 0.06, WZ + 0.04])))
  for (const x of [D0 - 0.03, D1 + 0.03]) scene.add(flat(box(0.06, DH, 0.08, mat('#F2B33D', { roughness: 0.6 }), [x, DH / 2, WZ + 0.03])))
  const van = new THREE.Group()
  const white = mat('#FAFBFD', { roughness: 0.4 })
  const inner = mat('#3B414E', { roughness: 0.8 })
  const VW = 1.1
  const VL = 2.4
  const vz = VAN_Z - VL / 2
  van.add(box(VW, 0.06, VL, white, [0, 1.55, vz]))
  van.add(box(VW, 0.07, VL, mat('#B0896A', { roughness: 0.8 }), [0, 0.57, vz]))
  for (const s of [-1, 1]) {
    van.add(box(0.05, 1.0, VL, white, [s * (VW / 2 - 0.025), 1.05, vz]))
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(VL, 0.98), inner)
    pl.rotation.y = s * -Math.PI / 2
    pl.position.set(s * (VW / 2 - 0.052), 1.05, vz)
    van.add(pl)
  }
  van.add(box(VW, 1.0, 0.05, inner, [0, 1.05, VAN_Z - VL + 0.05]))
  van.add(box(VW + 0.04, 0.12, 0.12, mat('#3A3F4A', { roughness: 0.6 }), [0, 0.47, VAN_Z + 0.02], 0.02))
  for (const s of [-1, 1]) van.add(box(0.06, 0.14, 0.03, glowM('#FF3B3B', '#C0392B'), [s * (VW / 2 - 0.04), 0.78, VAN_Z + 0.01], 0.01))
  /* its rear doors swung wide, a blue stripe across each */
  for (const s of [-1, 1]) {
    const piv = new THREE.Group()
    piv.position.set(s * (VW / 2), 1.05, VAN_Z)
    const door = box(VW / 2 - 0.01, 0.98, 0.035, white, [-s * (VW / 4), 0, 0], 0.01)
    const stripe = flat(box(VW / 2 - 0.02, 0.1, 0.038, mat(C.brand, { roughness: 0.5 }), [-s * (VW / 4), 0.12, 0]))
    piv.add(door, stripe)
    piv.rotation.y = s * 1.72
    van.add(piv)
  }
  /* boxes already loaded, deep inside */
  const crate = mat('#BB8A52', { roughness: 0.75 })
  for (const [x, y, z] of [[-0.3, 0.74, -3.9], [0.0, 0.74, -3.95], [0.3, 0.74, -3.9], [-0.15, 1.0, -3.95], [0.18, 1.0, -3.9]] as const) van.add(box(0.28, 0.25, 0.27, crate, [x, y, z], 0.012))
  for (const s of [-1, 1]) van.add(cyl(0.17, 0.17, 0.12, mat('#23262E', { roughness: 0.7 }), [s * (VW / 2 - 0.08), 0.17, VAN_Z - 0.45]).rotateZ(Math.PI / 2))
  van.position.x = TURN_X
  scene.add(van)
  const line = line19(scene, false)
  const check = checkTex()
  const boxA = carton(check)
  const boxB = carton(check)
  scene.add(boxA.g, boxB.g)

  /* ---- the inspector behind the belt; her screen-right hand (rig R) holds the stamp ---- */
  const LABCOAT = (
    <g data-part="labcoat">
      <path d="M 148 212 C 162 206 176 205 188 208 L 194 300 L 186 474 L 146 474 C 140 380 142 290 148 212 Z" fill="#FFFFFF" stroke="#C9D3E6" strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M 252 212 C 238 206 224 205 212 208 L 206 300 L 214 474 L 254 474 C 260 380 258 290 252 212 Z" fill="#FFFFFF" stroke="#C9D3E6" strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M 188 208 L 198 252 L 193 300 M 212 208 L 202 252 L 207 300" fill="none" stroke="#C9D3E6" strokeWidth={2} />
      <rect x={218} y={258} width={26} height={22} rx={4} fill="#FFFFFF" stroke="#C9D3E6" strokeWidth={2} />
      <rect x={224} y={250} width={4} height={14} rx={2} fill="#2D63FB" />
    </g>
  )
  const ib = body(who(CAST_PRESETS.ananya, { name: 'Inspector', skinTone: 'medium', hair: { style: 'bun', color: '#2E1E1A' }, outfit: { top: 'tshirt', topColor: '#5B88FF', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', watch: true } }), [-0.14, 0, -0.95], 1.66)
  const STAMP_H = 0.15
  const stamp = new THREE.Group()
  stamp.add(sphere(0.032, mat('#8C5E31', { roughness: 0.45 }), [0, 0.0, 0]))
  stamp.add(cyl(0.016, 0.02, 0.09, mat('#A8743F', { roughness: 0.45 }), [0, -0.06, 0]))
  stamp.add(box(0.1, 0.03, 0.08, mat('#2B3F86', { roughness: 0.4 }), [0, -0.115, 0], 0.008))
  stamp.add(box(0.096, 0.012, 0.076, mat('#16A34A', { roughness: 0.6 }), [0, -0.135, 0], 0.004))
  scene.add(stamp)
  /* her arm bent at rest, the stamp held up in front of her waist */
  const HOLDING: Arm = { s: 14, e: 96 }
  const tmp = new THREE.Vector3()
  const stampW = (c: number) => hold(c, ...T19.stamp)
  const press = (c: number) => hold(c, T19.press - 0.1, T19.press - 0.02, T19.press + 0.06, T19.press + 0.14)
  const top = new THREE.Vector3(STOP_X + 0.06, BELT.top + BOXS.h + STAMP_H, BELT.z + 0.04)
  const armR = (c: number): Arm => {
    const w = stampW(c)
    if (w <= 0) return HOLDING
    tmp.copy(top)
    tmp.y += 0.05 * (1 - seg(c, T19.stamp[0] + 0.15, T19.stamp[1])) - 0.012 * press(c)
    return reachArm(ib, 'R', HOLDING, tmp, camera, w, 'low')
  }
  const poseInsp = (p: Pose, c: number) => {
    setArms(p, { s: 5, e: 8 }, armR(c))
    grip(p, 'R', 1)
    /* she watches the box come out and ride in, looks down at it, then watches it go to the van */
    const inW = Math.max(hold(c, -1, 0, 0.9, 1.3), hold(c, T19.next[0], T19.next[0] + 0.3, 7, 8))
    lookAt(p, -0.6, inW, 0.45)
    const lk = hold(c, ...T19.look)
    lookAt(p, 0.25, lk, 0.95)
    to(p, 'bow', 0.1, lk)
    const outW = hold(c, 3.1, 3.4, 4.3, 4.6)
    lookAt(p, 0.85, outW, 0.4)
  }
  const HB = devHold(HOLD19)
  const ip = person({ config: ib.cfg, dress: withTop(LABCOAT), seed: 2619, faces: [[0, 'neutral'], [1.3, 'thinking'], [2.5, 'happy'], [3.1, 'proud'], [4.4, 'neutral']], pose: poseInsp, loop: L19, height: ib.h, frames: F19, redraw, holdT: HB })
  ip.object.position.copy(ib.root)
  scene.add(ip.object)
  const front = frontArms(scene, ip, ib, camera, 't19i', 0.72)
  const clk = slideClock('S26T19', scene, HB, [ip])
  const hw = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L19)
    const cq = frameT(c, L19, F19)
    ip.update(c, camera)
    scanState(c, line)
    boxPath(c, boxA.g.position)
    const fade = 1 - seg(c, T19.gone[0], T19.gone[1])
    boxA.g.visible = fade > 0.01
    boxA.mats.forEach((m) => (m.opacity = fade))
    setOp(boxA.deco, marked19(c) ? fade * Math.min(1, (c - T19.press) / 0.08) : 0)
    boxB.g.visible = c >= T19.next[0]
    boxB.g.position.set(nextX(c), BELT.top + BOXS.h / 2, BELT.z)
    front(null, armR(cq))
    /* the stamp in her hand: at the box's depth while she stamps, just in front of her otherwise */
    rigToWorld(handPt('R', ib.sh, armR(cq)), ib.h, ib.root, camera, hw)
    towardCamera(hw, camera, lerp(0.12, 0.62, stampW(cq)))
    stamp.position.copy(hw)
    stamp.rotation.set(0, 0, 0)
  }
}

/* ------------------------------------------------------------------ T19 concept: the build, the gate, the press, production */

/** a build package: a white rounded cube with code chevrons on its faces */
function buildPkg(check: THREE.Texture) {
  const face = canvasTex(64, 64, (g) => {
    rr(g, 0, 0, 64, 64, 10, '#FFFFFF')
    g.strokeStyle = C.brand
    g.lineWidth = 6
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(24, 20)
    g.lineTo(12, 32)
    g.lineTo(24, 44)
    g.moveTo(40, 20)
    g.lineTo(52, 32)
    g.lineTo(40, 44)
    g.stroke()
  })
  const g = new THREE.Group()
  const m = mat('#FFFFFF', { roughness: 0.35, transparent: true, emissive: new THREE.Color('#DCE6FF'), emissiveIntensity: 0.25 })
  g.add(box(0.26, 0.26, 0.26, m, [0, 0, 0], 0.03))
  const fm = basic(face, { opacity: 1 })
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), fm)
  f1.position.z = 0.131
  const f2 = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), fm)
  f2.rotation.y = Math.PI / 2
  f2.position.x = 0.131
  g.add(f1, f2)
  const deco = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), basic(check, { opacity: 0 }))
  deco.rotation.x = -Math.PI / 2
  deco.position.y = 0.132
  g.add(deco)
  const glow = softGlow('rgba(91,136,255,0.55)', 0.5)
  return { g, mats: [m, fm], deco, glow }
}

function setupT19Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  setCam(camera, CAM19, AT19, FOV19)
  lights(scene, [0, 1.0, -0.8], 2.4, 6)
  scene.background = new THREE.Color('#EEF3FB')
  scene.add(floorPlane(16, 12, mat('#ffffff', { map: tileTex('#E3EAF8', '#CCD7EC', 4, [16, 12]), roughness: 0.85 }), [0, 0, 1]))
  scene.add(flat(box(16, 4.4, 0.05, mat('#E3ECFC', { roughness: 0.95, emissive: new THREE.Color('#E3ECFC'), emissiveIntensity: 0.45 }), [0, 2.2, -3.2])))
  const line = line19(scene, true)
  /* the production server room: a frosted glass room at the back, a sliding door, three racks inside */
  const R = { x0: 0.0, x1: 1.36, zf: -1.95, zb: -2.95, h: 1.7 }
  const rxc = (R.x0 + R.x1) / 2
  const rzc = (R.zf + R.zb) / 2
  scene.add(box(R.x1 - R.x0 + 0.1, 0.06, R.zf - R.zb + 0.1, mat('#C9D3E6', { roughness: 0.6 }), [rxc, 0.03, rzc]))
  const navy = mat('#1F2E63', { roughness: 0.32, metalness: 0.2 })
  const leds: { m: THREE.MeshStandardMaterial; k: number }[] = []
  for (const x of [0.3, 0.68, 1.06]) {
    scene.add(box(0.3, 1.3, 0.34, navy, [x, 0.71, R.zb + 0.3], 0.02))
    for (let u = 0; u < 5; u++)
      for (let k = 0; k < 2; k++) {
        const m = glowM(C.green, '#3A4458')
        leds.push({ m, k: u * 2 + k + Math.round(x * 10) })
        scene.add(flat(sphere(0.012, m, [x + 0.08 - k * 0.04, 0.28 + u * 0.22, R.zb + 0.475])))
      }
  }
  const glass = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.15, transparent: true, opacity: 0.32, depthWrite: false })
  const frameM = mat('#2D63FB', { roughness: 0.4 })
  scene.add(box(R.x1 - R.x0, 0.05, R.zf - R.zb, frameM, [rxc, R.h, rzc]))
  for (const x of [R.x0, R.x1]) {
    scene.add(box(0.04, R.h, 0.04, frameM, [x, R.h / 2, R.zf]))
    const side = new THREE.Mesh(new THREE.PlaneGeometry(R.zf - R.zb, R.h), glass)
    side.rotation.y = Math.PI / 2
    side.position.set(x, R.h / 2, rzc)
    scene.add(side)
  }
  /* the front: glass either side of the door, two door panels that slide apart */
  const DW = 0.56
  const dl = TURN_X - DW / 2
  const dr = TURN_X + DW / 2
  for (const [a, b] of [[R.x0, dl], [dr, R.x1]] as const) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(b - a, R.h), glass)
    p.position.set((a + b) / 2, R.h / 2, R.zf)
    scene.add(p)
  }
  scene.add(box(DW + 0.06, 0.06, 0.06, frameM, [TURN_X, 1.2, R.zf]))
  const doorM = new THREE.MeshStandardMaterial({ color: '#DCE6FF', roughness: 0.2, transparent: true, opacity: 0.55, depthWrite: false })
  const doors = [-1, 1].map((s) => {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(DW / 2, 1.15), doorM)
    d.position.set(TURN_X + (s * DW) / 4, 0.6, R.zf + 0.02)
    scene.add(d)
    return { d, s }
  })
  /* the approval press over the belt: two posts, a beam, a piston and a stamp head that leaves a green check */
  const pM = mat('#2B3F86', { roughness: 0.4 })
  for (const dz of [-0.26, 0.26]) scene.add(box(0.05, 0.86, 0.05, pM, [STOP_X, BELT.top + 0.43, BELT.z + dz], 0.01))
  scene.add(box(0.12, 0.08, 0.6, pM, [STOP_X, BELT.top + 0.86, BELT.z], 0.015))
  const piston = cyl(0.025, 0.025, 1, mat('#9AA4B4', { roughness: 0.3, metalness: 0.6 }), [STOP_X, 0, BELT.z])
  const head = new THREE.Group()
  head.add(box(0.2, 0.06, 0.2, mat(C.brand, { roughness: 0.35 }), [0, 0, 0], 0.012))
  head.add(box(0.19, 0.012, 0.19, mat(C.green, { roughness: 0.5 }), [0, -0.034, 0], 0.004))
  scene.add(piston, head)
  const flash = softGlow('rgba(34,197,94,0.75)', 0.45)
  scene.add(flash)
  const check = checkTex()
  const pA = buildPkg(check)
  const pB = buildPkg(check)
  scene.add(pA.g, pB.g, pA.glow, pB.glow)
  const HEAD_UP = BELT.top + 0.74
  const HEAD_DN = BELT.top + 0.26 + 0.04
  const clk = slideClock('S26T19', scene, devHold(HOLD19C), [])
  const p = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L19)
    scanState(c, line)
    boxPath(c, p)
    p.y = BELT.top + 0.13
    if (c >= T19.ramp[0]) {
      const k = clamp01((-p.z - -RAMP.z0) / (RAMP.z0 - RAMP.z1))
      p.y = lerp(BELT.top, RAMP.y1, k) + 0.13
    }
    pA.g.position.copy(p)
    const fade = 1 - seg(c, T19.gone[0], T19.gone[1])
    pA.g.visible = fade > 0.01
    pA.mats.forEach((m) => (m.opacity = fade))
    setOp(pA.deco, marked19(c) ? fade * Math.min(1, (c - T19.press) / 0.08) : 0)
    pB.g.visible = c >= T19.next[0]
    pB.g.position.set(nextX(c), BELT.top + 0.13, BELT.z)
    for (const q of [pA, pB]) {
      q.glow.position.copy(q.g.position)
      q.glow.quaternion.copy(camera.quaternion)
      setOp(q.glow, q.g.visible ? 0.45 * (q === pA ? fade : 1) : 0)
    }
    /* the press comes down on the stopped package, holds, lifts */
    const dn = hold(c, T19.stamp[0] + 0.15, T19.press, T19.stamp[2], T19.stamp[3])
    const hy = lerp(HEAD_UP, HEAD_DN, dn)
    head.position.set(STOP_X, hy, BELT.z)
    const top = BELT.top + 0.82
    piston.scale.y = Math.max(0.01, top - hy - 0.03)
    piston.position.y = (top + hy + 0.03) / 2
    flash.position.set(STOP_X, BELT.top + 0.3, BELT.z + 0.1)
    flash.quaternion.copy(camera.quaternion)
    setOp(flash, 0.8 * hold(c, T19.press, T19.press + 0.08, T19.press + 0.3, T19.press + 0.6))
    /* the door slides open for the package and closes behind it; the racks light as it arrives */
    const open = hold(c, 3.55, 3.95, 5.0, 5.4)
    doors.forEach(({ d, s }) => (d.position.x = TURN_X + (s * DW) / 4 + s * open * (DW / 2 - 0.02)))
    const arrive = hold(c, 4.7, 4.85, 5.4, 5.8)
    leds.forEach(({ m, k }) => {
      m.color.set('#FFFFFF')
      m.emissiveIntensity = 0.8 + 0.4 * Math.max(0, Math.sin(c * 5 + k * 1.7)) + 1.6 * arrive * (Math.floor(c * 10 + k) % 2)
    })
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
  I_T13Everyday: card('S26T13', setupT13Everyday, devHold(HOLD13)),
  I_T13Concept: card('S26T13', setupT13Concept, devHold(HOLD13)),
  I_T15Everyday: card('S26T15', setupT15Everyday, devHold(HOLD15)),
  I_T15Concept: card('S26T15', setupT15Concept, devHold(HOLD15C)),
  I_T19Everyday: card('S26T19', setupT19Everyday, devHold(HOLD19)),
  I_T19Concept: card('S26T19', setupT19Concept, devHold(HOLD19C)),
}
export const css = ''
