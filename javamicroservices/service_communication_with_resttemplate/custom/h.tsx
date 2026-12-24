/**
 * Java Microservices, Service Communication with RestTemplate: the three 3D analogy pairs.
 *   T03-AN  T03Everyday / T03Concept   a waiter asks the kitchen before replying / a service asks a service before replying
 *   T11-AN  T11Everyday / T11Concept   a number dialled key by key, every call / an address filled part by part, every call
 *   T39-AN  T39Everyday / T39Concept   two offices, one form, two printed copies / two services, one shape, two copies
 * Helpers, the restaurant look, the service blocks and the messages carried from Concepts of Microservices custom/h.tsx.
 * No text on any card. `figures` is what custom/index.tsx reads; `?still&ht=<seconds>` holds any loop time.
 */
import { useEffect, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { castSprite, ThreeStage, mat, mesh, CAST_IDLE, CAST_PRESETS, castClip, type CharacterConfig, type Pose, type StageKit, type Timeline, type Update } from '@/engine/three-stage'
import { buildSkin } from '@/decks/figures/cast/skins/config'
import type { Skin } from '@/decks/figures/cast/skins/types'
import { useHeld } from '@/engine/figkit'

const W = 470
const H = 390
/* dev only: `?ht=<seconds>` (with `?still`) holds a chosen loop time, to check every phase from a screenshot */
const devHold = (d: number) => {
  if (typeof window === 'undefined') return d
  const v = Number(new URLSearchParams(window.location.search).get('ht'))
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
function person(o: { config: CharacterConfig; dress?: (s: Skin) => Skin; seed: number; faces: [number, string][]; pose: (p: Pose, c: number) => void; loop: number; height: number; frames: number; redraw: () => void; holdT: number; wide?: number }): Sprite {
  /* no blink in the half second around the held moment, so a ?still frame never shows closed eyes */
  const quiet = (c: number) => Math.abs(c - o.holdT) < 0.35
  return castSprite({
    config: o.config,
    dress: o.dress,
    loop: o.loop,
    frames: o.frames,
    height: o.height,
    /* extra rig units each side of the body; a long reach needs more, or the hand is cut at the canvas edge */
    wide: o.wide ?? 40,
    px: PX,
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
function ik2(side: 'L' | 'R', sh: number, p: Pt, down: boolean, fa = FA): Arm {
  const sg = side === 'L' ? -1 : 1
  const px = 200 + sg * (sh - 6)
  let dx = (p.x - px) * sg
  let dy = p.y - 205
  let d = Math.hypot(dx, dy)
  const max = UA + fa - 3
  if (d > max) {
    dx *= max / d
    dy *= max / d
    d = max
  }
  d = Math.max(d, 8)
  const phi = Math.atan2(dx, dy)
  const a = Math.acos(Math.min(1, Math.max(-1, (UA * UA + d * d - fa * fa) / (2 * UA * d))))
  const s = down ? phi - a : phi + a
  const f = Math.atan2(dx - Math.sin(s) * UA, dy - Math.cos(s) * UA)
  return { s: s / DEG, e: (s - f) / DEG }
}
/** the short way round from one elbow angle to another: a bent arm folds past the shoulder, it never swings out straight */
const turn = (a: number, b: number) => mod(b - a + 180, 360) - 180
const mixArm = (a: Arm, b: Arm, k: number): Arm => ({ s: lerp(a.s, b.s, k), e: a.e + turn(a.e, b.e) * k })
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
const REST: Arm = { s: 5, e: 8 }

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
/** the rig point of an arm's elbow and hand, with the shoulders slid by `twist` px */
const elbowAt = (side: 'L' | 'R', sh: number, a: Arm, twist = 0): Pt => {
  const sg = side === 'L' ? -1 : 1
  return { x: 200 + sg * (sh - 6) + twist + sg * Math.sin(a.s * DEG) * UA, y: 205 + Math.cos(a.s * DEG) * UA }
}
const handAt = (side: 'L' | 'R', sh: number, a: Arm, twist = 0): Pt => {
  const p = handPt(side, sh, a)
  return { x: p.x + twist, y: p.y }
}
type ArmMode = 'low' | 'out' | 'straight' | 'side' | 'high'
/** the arm that puts this hand on world point k: 'low' the lower elbow, 'out' the elbow out at the side, 'straight' the
 *  least bend (a reach) */
function armAt(b: Body, side: 'L' | 'R', k: THREE.Vector3, camera: THREE.Camera, mode: ArmMode = 'low', twist = 0): Arm {
  const p = worldToRig(k, b.root, b.h, camera)
  const q = { x: p.x - twist, y: p.y }
  const a = ik2(side, b.sh, q, false)
  const d = ik2(side, b.sh, q, true)
  /* the forearm folding inwards, the elbow the higher one: the bend of a hand working on the desk, kept for a reach */
  if (mode === 'high') return a
  if (mode === 'low') return Math.cos(a.s * DEG) >= Math.cos(d.s * DEG) ? a : d
  if (mode === 'side') {
    /* the upper arm never swings across the chest: of the solutions with the elbow out at the side, the lower one */
    const ok = [a, d].filter((x) => x.s >= 0)
    if (!ok.length) return a.s >= d.s ? a : d
    return ok.reduce((m, x) => (x.s < m.s ? x : m))
  }
  if (mode === 'out') return Math.sin(a.s * DEG) >= Math.sin(d.s * DEG) ? a : d
  return Math.abs(a.e) <= Math.abs(d.e) ? a : d
}

/**
 * The forearms and hands of `sp` drawn again `d` metres nearer the camera (in front of a prop). Call the returned
 * function every frame with the arms of the frame the sprite is showing; `null` hides that arm's copy.
 * `bare`: a short sleeve, so only skin is copied (never a line of the shirt behind the forearm).
 */
function frontArms(scene: THREE.Scene, sp: Sprite, b: Body, camera: THREE.Camera, key: string, d: number, depth = true, bare = false, wide = 40) {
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
          vec2 r = vec2(vPlaneUv.x * ${(400 + 2 * wide).toFixed(1)} - ${wide.toFixed(1)}, (1.0 - vPlaneUv.y) * 600.0); // rig px (the sprite's own wide)
          vec3 k = diffuseColor.rgb;
          bool skin = k.r > ${bare ? '0.34' : '0.08'} && k.g > 0.38 * k.r && k.g < 0.97 * k.r && k.b < 0.95 * k.g;
          bool keep = false;
          for (int i = 0; i < 2; i++) {
            vec2 pa = r - uFore[i].xy;
            vec2 ba = uFore[i].zw - uFore[i].xy;
            float u = clamp(dot(pa, ba) / max(dot(ba, ba), 1.0), 0.0, 1.0);
            if (${bare ? 'skin && ' : ''}length(pa - ba * u) < ${bare ? '13.0' : '12.5'}) keep = true;
            if (skin && distance(r, uHand[i].xy) < uHand[i].z) keep = true;
          }
          if (!keep) discard;
        }`,
      )
  }
  frontM.customProgramCacheKey = () => 's3jh-front-' + key
  /* off: the hands are drawn over a worktop they rest on (a sprite stands behind the counter, its hands' depth is its own) */
  frontM.depthTest = depth
  const front = new THREE.Mesh(plane.geometry, frontM)
  front.matrixAutoUpdate = false
  front.renderOrder = 7
  scene.add(front)
  const camW = new THREE.Vector3()
  const scaleAbout = new THREE.Matrix4()
  const set = (i: number, side: 'L' | 'R', a: Arm | null, twist: number, rad: number) => {
    if (!a) {
      fore.value[i].set(-999, -999, -999, -999)
      hands.value[i].set(-999, -999, 0)
      return
    }
    const e = elbowAt(side, b.sh, a, twist)
    const h = handAt(side, b.sh, a, twist)
    fore.value[i].set(e.x, e.y, h.x, h.y)
    hands.value[i].set(h.x, h.y, rad)
  }
  return (armL: Arm | null, armR: Arm | null, radL = 34, radR = 34) => {
    if (frontM.map !== planeM.map) frontM.map = planeM.map
    set(0, 'L', armL, 0, radL)
    set(1, 'R', armR, 0, radR)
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

/** a point at world depth z on the camera's ray through p (a held thing sits at the depth of where it is put down) */
function atDepth(p: THREE.Vector3, camera: THREE.Camera, z: number, out: THREE.Vector3) {
  const c = camera.position
  const k = (z - c.z) / (p.z - c.z)
  return out.set(c.x + (p.x - c.x) * k, c.y + (p.y - c.y) * k, z)
}
const lookAt = (p: Pose, x: number, w: number, y = 0) => {
  to(p, 'headTurn', x * 0.5, w)
  to(p, 'lookX', x, w)
  to(p, 'headNod', y * 0.25, w)
  to(p, 'lookY', y, w)
}

/* ================================================================== J shared */

function table(scene: THREE.Scene, x: number, z: number, w: number, d: number, h: number, top: string, leg: string) {
  scene.add(box(w, 0.045, d, mat(top, { roughness: 0.45 }), [x, h - 0.022, z], 0.012))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) scene.add(box(0.04, h - 0.045, 0.04, mat(leg, { roughness: 0.55 }), [x + sx * (w / 2 - 0.05), (h - 0.045) / 2, z + sz * (d / 2 - 0.05)]))
}
const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** a waiter's waistcoat and bow tie, rig body frame */
const WAISTCOAT = (
  <g data-part="waistcoat">
    <path d="M 150 214 L 190 210 L 196 300 L 192 410 L 154 410 Z" fill="#1F2E63" stroke="#16224A" strokeWidth={2.5} strokeLinejoin="round" />
    <path d="M 250 214 L 210 210 L 204 300 L 208 410 L 246 410 Z" fill="#1F2E63" stroke="#16224A" strokeWidth={2.5} strokeLinejoin="round" />
    <circle cx={204} cy={318} r={3.5} fill="#F2B33D" />
    <circle cx={204} cy={350} r={3.5} fill="#F2B33D" />
    <path d="M 186 206 L 200 213 L 186 220 Z M 214 206 L 200 213 L 214 220 Z" fill="#C8462F" stroke="#9E3322" strokeWidth={1.5} strokeLinejoin="round" />
    <circle cx={200} cy={213} r={3.2} fill="#9E3322" />
  </g>
)

type Key = [number, Arm]
/** an arm, keyed over the loop: each pose eased into the next */
function armKeys(c: number, keys: Key[]): Arm {
  if (c <= keys[0][0]) return keys[0][1]
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, pa] = keys[i]
    const [b, pb] = keys[i + 1]
    if (c <= b) return mixArm(pa, pb, seg(c, a, b))
  }
  return keys[keys.length - 1][1]
}
/** a place on the walking line, keyed over the loop (steady walk, not eased) */
function walkKeys(c: number, keys: [number, number][]): { x: number; w: number; dir: number } {
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, xa] = keys[i]
    const [b, xb] = keys[i + 1]
    if (c <= b) {
      return { x: lerp(xa, xb, clamp01((c - a) / (b - a))), w: xa === xb ? 0 : clamp01(Math.min(c - a, b - c) / 0.16), dir: Math.sign(xb - xa) }
    }
  }
  return { x: keys[keys.length - 1][1], w: 0, dir: 0 }
}
/** the arm of a person standing at x that puts this hand on a world point */
const reachAt = (b: Body, x: number, side: 'L' | 'R', k: THREE.Vector3, camera: THREE.Camera, mode: ArmMode = 'side') => armAt({ ...b, root: P(x, b.root.y, b.root.z) }, side, k, camera, mode)

/** an arm that follows its hand: the hand is keyed through points (each with its own elbow, if given) and the arm is solved
 *  for every moment with one bend, eased to the bend of the next key, so the elbow never jumps from one side to the other */
const _hk = new THREE.Vector3()
/* `y`: how the height gets there (0..1 of the way at time k), and a rise on the way, when a thing is carried over another */
type HandKey = [number, THREE.Vector3, ArmMode?, ((k: number) => number)?, ((k: number) => number)?]
function handKeys(c: number, b: Body, x: number, side: 'L' | 'R', keys: HandKey[], camera: THREE.Camera, mode: ArmMode = 'side'): Arm {
  const at = (k: HandKey) => reachAt(b, x, side, k[1], camera, k[2] ?? mode)
  if (c <= keys[0][0]) return at(keys[0])
  const i = keys.findIndex((k) => c <= k[0])
  if (i < 0) return at(keys[keys.length - 1])
  const A = keys[i - 1]
  const B = keys[i]
  const a = at(A)
  const z = at(B)
  const k = seg(c, A[0], B[0])
  const down = (Math.abs(a.e) > Math.abs(z.e) ? a.e : z.e) < 0
  const solve = (p: THREE.Vector3) => ik2(side, b.sh, worldToRig(p, P(x, b.root.y, b.root.z), b.h, camera), down)
  const a0 = solve(A[1])
  const z0 = solve(B[1])
  _hk.lerpVectors(A[1], B[1], k)
  const kt = clamp01((c - A[0]) / (B[0] - A[0]))
  if (B[3]) _hk.y = lerp(A[1].y, B[1].y, B[3](kt))
  if (B[4]) _hk.y += B[4](kt)
  const m = solve(_hk)
  return { s: m.s + turn(a0.s, a.s) * (1 - k) + turn(z0.s, z.s) * k, e: m.e + turn(a0.e, a.e) * (1 - k) + turn(z0.e, z.e) * k }
}
/** a point on a standing person (rig frame) as a world point */
const onBody = (b: Body, x: number, p: Pt, camera: THREE.Camera) => rigToWorld(p, b.h, P(x, b.root.y, b.root.z), camera, new THREE.Vector3())

/** an arm swinging with the walk, eased in from whatever it was doing */
function swingArm(p: Pose, side: 'L' | 'R', c: number, w: number) {
  if (!w) return
  const a = mixArm({ s: p[`shoulder${side}`], e: p[`elbow${side}`] }, { s: 6 + (side === 'L' ? 1 : -1) * swing(c, 1), e: 14 }, w)
  p[`shoulder${side}`] = a.s
  p[`elbow${side}`] = a.e
}


/** the arm if its hand is over the worktop, else null: a hand going down behind the counter is not drawn in front of it */
function overTop(b: Body, x: number, side: 'L' | 'R', a: Arm | null, camera: THREE.Camera, top: number): Arm | null {
  if (!a) return null
  const p = rigToWorld(handPt(side, b.sh, a), b.h, P(x, b.root.y, b.root.z), camera, _hk)
  return atDepth(p, camera, CZR - 0.05, _hk).y > top - 0.03 ? a : null
}
/* ------------------------------------------------------------------ the concept side: blocks, glyphs, a client, messages */

type Glyph = 'order' | 'product' | 'code'
function drawGlyph(g: CanvasRenderingContext2D, kind: Glyph, bg: string, fg: string, cut: string) {
  rr(g, 0, 0, 96, 96, 20, bg)
  g.fillStyle = fg
  g.strokeStyle = cut
  g.lineCap = g.lineJoin = 'round'
  if (kind === 'order') {
    /* a written order */
    rr(g, 25, 20, 46, 58, 7, fg)
    rr(g, 37, 14, 22, 12, 5, fg)
    for (let k = 0; k < 3; k++) rr(g, 33, 38 + k * 12, [30, 22, 26][k], 5, 2.5, cut)
  } else if (kind === 'product') {
    /* a parcel */
    g.beginPath()
    g.moveTo(48, 16)
    g.lineTo(76, 31)
    g.lineTo(76, 64)
    g.lineTo(48, 80)
    g.lineTo(20, 64)
    g.lineTo(20, 31)
    g.closePath()
    g.fill()
    g.lineWidth = 4.5
    g.beginPath()
    g.moveTo(21, 32)
    g.lineTo(48, 47)
    g.lineTo(75, 32)
    g.moveTo(48, 47)
    g.lineTo(48, 78)
    g.moveTo(34, 24)
    g.lineTo(62, 39)
    g.stroke()
  } else {
    /* code: two chevrons and a slash */
    g.strokeStyle = fg
    g.lineWidth = 9
    g.beginPath()
    g.moveTo(33, 30)
    g.lineTo(16, 48)
    g.lineTo(33, 66)
    g.moveTo(63, 30)
    g.lineTo(80, 48)
    g.lineTo(63, 66)
    g.moveTo(54, 24)
    g.lineTo(42, 72)
    g.stroke()
  }
}
const glyphTex = (kind: Glyph, bg: string, fg: string, cut: string) => canvasTex(96, 96, (g) => drawGlyph(g, kind, bg, fg, cut))
/** a feature's face: quiet, at work (blue, a glow round it), broken (red), and dark */
function face(scene: THREE.Object3D, kind: Glyph, size: number, pos: V3) {
  const mk = (tex: THREE.Texture, dz: number) => {
    const m = picture(tex, size, size, [pos[0], pos[1], pos[2] + dz])
    m.renderOrder = 3 + dz * 100
    scene.add(m)
    return m
  }
  const quiet = mk(glyphTex(kind, '#B9CCF5', '#FFFFFF', '#8FABE6'), 0.004)
  const on = mk(glyphTex(kind, '#2D63FB', '#FFFFFF', '#2D63FB'), 0.007)
  const bad = mk(glyphTex(kind, '#E5484D', '#FFFFFF', '#E5484D'), 0.01)
  const dark = mk(glyphTex(kind, '#7C879C', '#B4BDCC', '#7C879C'), 0.012)
  const h = halo('rgba(80,130,255,0.9)', size * 1.9)
  h.position.set(pos[0], pos[1], pos[2] + 0.002)
  h.renderOrder = 2
  scene.add(h)
  return (work: number, broken = 0, off = 0) => {
    setOp(quiet, 1)
    setOp(on, work)
    setOp(bad, broken)
    setOp(dark, off)
    setOp(h, 0.55 * work * (1 - off))
    const k = 1 + 0.08 * work * (1 - off)
    for (const m of [quiet, on, bad, dark]) m.scale.setScalar(k)
  }
}
/** the client's screen: 0 the shop, 1 the request is sent, 2 the answer is shown, 3 nothing comes back */
const clientDraw = (g: CanvasRenderingContext2D, s: number) => {
  if (s === 3) {
    rr(g, 0, 0, 120, 76, 4, '#59637A')
    g.strokeStyle = '#FF8A8D'
    g.lineWidth = 7
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(48, 26)
    g.lineTo(72, 50)
    g.moveTo(72, 26)
    g.lineTo(48, 50)
    g.stroke()
    return
  }
  rr(g, 0, 0, 120, 76, 4, '#1F2E63')
  rr(g, 8, 8, 70, 12, 3, '#33415C')
  rr(g, 84, 8, 28, 12, 3, s === 1 ? '#FF8A3D' : '#2D63FB')
  g.fillStyle = '#FFFFFF'
  g.beginPath()
  g.moveTo(94, 10)
  g.lineTo(102, 14)
  g.lineTo(94, 18)
  g.closePath()
  g.fill()
  for (let r = 0; r < 3; r++) rr(g, 10, 29 + r * 14, s === 2 ? [80, 64, 72][r] : 90, 7, 3.5, s === 2 ? ['#86EFAC', '#8FB4FF', '#FFD08A'][r] : '#2B3A6E')
}
/** the client stands where the diner sits: a laptop on a table */
function client(scene: THREE.Scene, x: number) {
  table(scene, x, CZR, 0.6, 0.5, TTR, '#FFFFFF', '#8E98AA')
  const cli = liveTex(120, 76, clientDraw)
  const lap = new THREE.Group()
  const lb = mat('#C9D1DE', { metalness: 0.4, roughness: 0.35 })
  lap.add(box(0.44, 0.018, 0.28, lb, [0, 0.009, 0], 0.006), box(0.36, 0.004, 0.13, mat('#8E98AA'), [0, 0.02, -0.03]))
  const lid = new THREE.Group()
  lid.add(box(0.44, 0.28, 0.014, lb, [0, 0.14, 0], 0.006), picture(cli.tex, 0.41, 0.255, [0, 0.143, 0.0085], { transparent: false }))
  lid.position.set(0, 0.018, -0.13)
  lid.rotation.x = -0.2
  lap.add(lid)
  lap.position.set(x, TTR, CZR)
  lap.rotation.y = 0.22
  scene.add(lap)
  return { paint: cli.paint, port: P(x + 0.12, TTR + 0.2, CZR + 0.14) }
}
/** a request: a small sealed message; an answer: a card with rows */
function request() {
  const g = new THREE.Group()
  const m = glowM('#FF8A3D', '#FFF3EA', { roughness: 0.3 })
  m.emissiveIntensity = 0.55
  g.add(box(0.16, 0.11, 0.025, m, [0, 0, 0], 0.012))
  const edge = mat('#C2410C')
  for (const s of [-1, 1]) {
    const f = box(0.092, 0.009, 0.008, edge, [s * 0.037, 0.016, 0.016])
    f.rotation.z = s * 0.6
    g.add(f)
  }
  return flat(g)
}
function answer() {
  const g = new THREE.Group()
  g.add(box(0.2, 0.15, 0.02, mat('#FFFFFF', { roughness: 0.4, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.2 }), [0, 0, 0], 0.012))
  const rows = [0, 1, 2].map((r) => {
    const m = box([0.15, 0.12, 0.135][r], 0.022, 0.006, mat(['#22C55E', '#2D63FB', '#FF9F43'][r], { roughness: 0.4 }), [0, 0.042 - r * 0.042, 0.013], 0.003)
    g.add(m)
    return m
  })
  return { g: flat(g), rows }
}
/** the way of a message: a climb is done before the block it climbs to, a fall only after it, so it never cuts a corner */
function fly(o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, k: number) {
  o.position.lerpVectors(a, b, k)
  o.position.y = lerp(a.y, b.y, b.y > a.y ? 1 - Math.pow(1 - k, 2.8) : Math.pow(k, 2.8))
}
/** put a message on its way: from a to b during [t0, t1], small at both ends */
function send(o: THREE.Object3D, c: number, a: THREE.Vector3, b: THREE.Vector3, t0: number, t1: number) {
  const k = hold(c, t0 - 0.15, t0 + 0.1, t1 - 0.05, t1 + 0.2)
  o.visible = k > 0.02
  if (!o.visible) return false
  fly(o, a, b, sm((c - t0) / (t1 - t0)))
  o.position.y += 0.012 * Math.sin(c * 7)
  o.scale.setScalar(k * 1.35)
  return true
}
/** an answer over several legs; it stays whole between them */
function route(o: THREE.Object3D, c: number, legs: [number, number, THREE.Vector3, THREE.Vector3][], out: number) {
  const k = hold(c, legs[0][0] - 0.3, legs[0][0], out, out + 0.25)
  o.visible = k > 0.02
  if (!o.visible) return
  let i = 0
  for (let j = 0; j < legs.length; j++) if (c >= legs[j][0]) i = j
  const [a, b, pa, pb] = legs[i]
  fly(o, pa, pb, sm((c - a) / (b - a)))
  o.position.y += 0.012 * Math.sin(c * 6)
  o.scale.setScalar(k * 1.3)
}
const plainRoom = (kit: StageKit) => {
  kit.scene.background = new THREE.Color('#EEF3FB')
  setCam(kit.camera, CAMR, ATR, FOVR)
  lights(kit.scene, [0.1, 1.0, -0.7], 1.9, 5)
  room(kit.scene, { wall: '#EEF2FA', floor: tileTex('#E3EAF8', '#C9D5EC', 2, [10, 8]), trim: '#1F2E63', wallZ: -1.95, glow: 0.45 })
}
const BZ = -0.75 // the blocks' centre line
const LINKY = 0.62 // the height a message travels at
const linkM = () => mat('#8FAAE3', { roughness: 0.4 })
/** a link between two edges, with a collar at each end */
function link(scene: THREE.Scene, x0: number, x1: number, y = LINKY, z = BZ) {
  scene.add(box(x1 - x0, 0.05, 0.05, linkM(), [(x0 + x1) / 2, y, z], 0.02))
  for (const [x, s] of [[x0, 1], [x1, -1]]) scene.add(box(0.03, 0.14, 0.14, mat('#5B7FD6', { roughness: 0.4 }), [x + s * 0.012, y, z], 0.01))
}

const SB = { w: 0.7, h: 1.58, d: 0.5 }
/** a small service: its own block, its own glyph, its own lamp */
function service(scene: THREE.Scene, x: number, kind: Glyph) {
  const m = mat('#CFDDFB', { roughness: 0.7, emissive: new THREE.Color('#CFDDFB'), emissiveIntensity: 0.22 })
  scene.add(box(SB.w + 0.1, 0.07, SB.d + 0.1, mat('#AEBFE4', { roughness: 0.6 }), [x, 0.035, BZ], 0.015))
  scene.add(box(SB.w, SB.h - 0.07, SB.d, m, [x, 0.07 + (SB.h - 0.07) / 2, BZ], 0.05))
  const fz = BZ + SB.d / 2 + 0.004
  const f = face(scene, kind, 0.52, [x, 1.06, fz])
  const lampM = glowM('#22C55E', '#7FD9A0', { roughness: 0.3 })
  scene.add(flat(box(0.24, 0.035, 0.012, lampM, [x, 0.44, fz], 0.012)))
  return (work: number) => {
    f(work)
    lampM.emissiveIntensity = 0.55 + 0.35 * work
  }
}

/* ================================================================== the new shared parts: talk, bubbles */

/** a mouth that talks: small, uneven openings while `w` is up */
function talk(p: Pose, c: number, w: number) {
  if (w <= 0) return
  const m = 0.3 + 0.34 * Math.abs(Math.sin(c * 12.4)) + 0.2 * Math.sin(c * 7.3)
  to(p, 'mouthOpen', Math.max(0.05, m), w)
  to(p, 'browL', 0.25, w * 0.6)
  to(p, 'browR', 0.25, w * 0.6)
}
type Mark = 'pizza' | 'coin' | 'tick'
function drawMark(g: CanvasRenderingContext2D, k: Mark, x: number, y: number, s: number) {
  g.save()
  g.translate(x, y)
  g.scale(s, s)
  g.lineJoin = g.lineCap = 'round'
  if (k === 'pizza') {
    /* one slice: crust on top, cheese, three rounds of pepperoni, a leaf */
    g.fillStyle = '#F6B93B'
    g.beginPath()
    g.moveTo(-17, -9)
    g.quadraticCurveTo(0, -17, 17, -9)
    g.lineTo(1, 21)
    g.closePath()
    g.fill()
    g.strokeStyle = '#B9722F'
    g.lineWidth = 7
    g.beginPath()
    g.moveTo(-18, -11)
    g.quadraticCurveTo(0, -20, 18, -11)
    g.stroke()
    g.fillStyle = '#D9402F'
    for (const [px, py, r] of [[-6, -4, 4], [6, -2, 4], [0, 8, 3.4]]) {
      g.beginPath()
      g.arc(px, py, r, 0, TAU)
      g.fill()
    }
  } else if (k === 'coin') {
    g.fillStyle = '#D98A12'
    g.beginPath()
    g.arc(0, 1.5, 15, 0, TAU)
    g.fill()
    g.fillStyle = '#FFC93D'
    g.beginPath()
    g.arc(0, -1, 14.5, 0, TAU)
    g.fill()
    g.strokeStyle = '#E09B1C'
    g.lineWidth = 2.6
    g.beginPath()
    g.arc(0, -1, 9.5, 0, TAU)
    g.stroke()
  } else {
    g.fillStyle = '#22A85A'
    g.beginPath()
    g.arc(0, 0, 13, 0, TAU)
    g.fill()
    g.strokeStyle = '#FFFFFF'
    g.lineWidth = 4.4
    g.beginPath()
    g.moveTo(-6, 0.5)
    g.lineTo(-1.5, 5.5)
    g.lineTo(6.5, -4.5)
    g.stroke()
  }
  g.restore()
}
/** a speech bubble with pictures in it, its tail at (x, y); `edge` orange asks, green answers */
function bubble(scene: THREE.Scene, marks: Mark[], edge: string, tail: number) {
  const w = marks.length * 40 + 18
  const h = 74
  const tex = canvasTex(w, h, (g) => {
    g.fillStyle = '#FFFFFF'
    g.strokeStyle = edge
    g.lineWidth = 3.5
    g.lineJoin = 'round'
    const tx = w * tail
    g.beginPath()
    g.moveTo(16, 3)
    g.lineTo(w - 16, 3)
    g.quadraticCurveTo(w - 3, 3, w - 3, 16)
    g.lineTo(w - 3, 44)
    g.quadraticCurveTo(w - 3, 57, w - 16, 57)
    g.lineTo(tx + 9, 57)
    g.lineTo(tx, 71)
    g.lineTo(tx - 9, 57)
    g.lineTo(16, 57)
    g.quadraticCurveTo(3, 57, 3, 44)
    g.lineTo(3, 16)
    g.quadraticCurveTo(3, 3, 16, 3)
    g.closePath()
    g.fill()
    g.stroke()
    marks.forEach((k, i) => drawMark(g, k, 29 + i * 40, 30, k === 'tick' ? 1.05 : 0.98))
  })
  const u = 0.0052
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * u, h * u).translate((0.5 - tail) * w * u, (h * u) / 2, 0), basic(tex))
  m.renderOrder = 9
  scene.add(m)
  return (x: number, y: number, z: number, k: number, camera: THREE.Camera) => {
    m.visible = k > 0.02
    if (!m.visible) return
    m.position.set(x, y, z)
    m.scale.setScalar(k)
    m.quaternion.copy(camera.quaternion)
  }
}

/* ================================================================== T03 · the waiter asks the kitchen / order-service asks product-service */

/*
 * TR 3: "A waiter asks the kitchen whether pizza is available and what it costs before replying to the customer. In the
 * same way, order-service asks product-service for product details before replying to the client."
 *
 *   left to right: the customer, the waiter, the chef            the client, order-service, product-service
 *   0.1-1.2  the customer asks the waiter                        a request goes from the client to order
 *   1.3-2.7  the waiter goes to the kitchen and asks             a second request goes from order to product
 *   2.7-4.1  the chef nods, lifts the pizza, gives a price slip  product works, its answer goes back to order
 *   4.2-4.9  the waiter goes back with the slip                  order works with it
 *   5.0-6.5  and replies to the customer                         and answers the client
 */
const CAMR: V3 = [0.06, 1.5, 4.55]
const ATR: V3 = [0.06, 1.0, -0.7]
const FOVR = 35.5
const PZR = -1.0 // the waiter and the chef stand on this line
const CTR = 0.9
const CZR = -0.5
const TTR = 0.74
const X03 = { diner: -1.36, table: -1.3, order: -0.53, stop: -0.2, end: 0.34, chef: 0.9 }
const L03 = 7.4
const F03 = 133
const HOLD03 = 3.71
const T03 = { go: [1.3, 1.95] as const, ask: [2.0, 2.65] as const, show: [2.95, 3.3, 4.2, 4.55] as const, slip: 3.05, give: 3.55, take: 3.75, back: [4.25, 4.95] as const, offer: 5.4, tell: 6.35, stow: 6.8 }

const DINER = () => body(who(CAST_PRESETS.arjun, { name: 'Diner', outfit: { top: 'shirt', topColor: '#D5D8EB', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', beard: 'short', belt: true } }), [X03.diner, -0.27, -0.86], 1.66)

/** a pizza on a long-handled wooden peel; the origin is the grip, the disc lies on +x, its face up */
function pizzaPeel() {
  const g = new THREE.Group()
  const wood = mat('#C99355', { roughness: 0.55 })
  g.add(box(0.3, 0.018, 0.045, wood, [0.1, 0, 0], 0.008))
  g.add(cyl(0.205, 0.205, 0.016, wood, [0.4, 0, 0], 48))
  g.add(cyl(0.175, 0.18, 0.022, mat('#C98A3C', { roughness: 0.7 }), [0.4, 0.018, 0], 48))
  const crust = mesh(new THREE.TorusGeometry(0.163, 0.018, 12, 56), mat('#D9994A', { roughness: 0.7 }), [0.4, 0.032, 0])
  crust.rotation.x = Math.PI / 2
  g.add(crust)
  g.add(cyl(0.155, 0.155, 0.008, mat('#FFC846', { roughness: 0.55 }), [0.4, 0.033, 0], 48))
  const pep = mat('#D13B2A', { roughness: 0.5 })
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * TAU
    const r = i === 6 ? 0 : 0.1
    g.add(cyl(0.029, 0.029, 0.008, pep, [0.4 + Math.cos(a) * r, 0.039, Math.sin(a) * r], 20))
  }
  const leaf = mat('#3E9E4E', { roughness: 0.6 })
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.5
    const l = sphere(0.013, leaf, [0.4 + Math.cos(a) * 0.055, 0.039, Math.sin(a) * 0.055])
    l.scale.set(1.5, 0.4, 0.8)
    g.add(l)
  }
  return flat(g)
}
/** the price slip: a white card with the answer's three coloured rows */
function priceSlip(w: number, h: number) {
  const g = new THREE.Group()
  g.add(box(w, h, 0.01, mat('#FFFFFF', { roughness: 0.5, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.2 }), [0, 0, 0], 0.005))
  for (let r = 0; r < 3; r++) g.add(box(w * [0.74, 0.58, 0.66][r], h * 0.15, 0.004, mat(['#22C55E', '#2D63FB', '#FF9F43'][r], { roughness: 0.4 }), [0, h * (0.27 - r * 0.27), 0.007], 0.002))
  return flat(g)
}
/** a brick oven on the back wall: a dome, an arched mouth, the fire in it */
function oven(scene: THREE.Scene, x: number, z: number) {
  const brick = mat('#ffffff', {
    roughness: 0.85,
    map: canvasTex(128, 128, (g) => {
      g.fillStyle = '#C9785A'
      g.fillRect(0, 0, 128, 128)
      for (let r = 0; r < 8; r++) for (let q = -1; q < 4; q++) rr(g, q * 34 + (r % 2) * 17 + 1, r * 16 + 1, 31, 13.5, 2, ['#D98A6A', '#D18160', '#DD9375'][(r * 3 + q + 1) % 3])
    }),
  })
  const stone = mat('#E8D8C2', { roughness: 0.8 })
  scene.add(flat(box(1.0, 0.95, 0.6, brick, [x, 0.475, z], 0.01)), flat(box(1.08, 0.06, 0.68, stone, [x, 0.97, z], 0.01)))
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.48, 40, 20, 0, TAU, 0, Math.PI / 2), brick)
  dome.position.set(x, 1.0, z)
  dome.scale.set(1, 1.28, 0.66)
  scene.add(dome)
  scene.add(flat(cyl(0.09, 0.1, 0.6, mat('#8E98AA', { metalness: 0.4, roughness: 0.4 }), [x, 1.85, z - 0.05], 24)))
  /* the mouth: an arch of stone round a dark hole, a fire inside */
  const arch = (r: number, h: number) => {
    const s = new THREE.Shape()
    s.moveTo(-r, 0)
    s.lineTo(-r, h)
    s.absarc(0, h, r, Math.PI, 0, true)
    s.lineTo(r, 0)
    s.closePath()
    return new THREE.ShapeGeometry(s, 24)
  }
  const at = (geo: THREE.BufferGeometry, m: THREE.Material, dz: number) => {
    const o = new THREE.Mesh(geo, m)
    o.position.set(x, 1.0, z + 0.33 + dz)
    scene.add(o)
    return o
  }
  at(arch(0.26, 0.14), stone, 0)
  at(arch(0.205, 0.13), mat('#3A1D16', { roughness: 1 }), 0.004)
  /* tongues of flame, big and red behind, small and yellow in front */
  const tongue = (w: number, h: number) => {
    const s = new THREE.Shape()
    s.moveTo(0, h)
    s.bezierCurveTo(w * 0.2, h * 0.62, w, h * 0.5, w, h * 0.22)
    s.bezierCurveTo(w, -h * 0.06, -w, -h * 0.06, -w, h * 0.22)
    s.bezierCurveTo(-w, h * 0.46, -w * 0.25, h * 0.6, 0, h)
    return new THREE.ShapeGeometry(s, 16)
  }
  const fire = [0, 1, 2, 3, 4].map((i) => {
    const f = new THREE.Mesh(tongue([0.07, 0.085, 0.07, 0.045, 0.045][i], [0.19, 0.27, 0.2, 0.13, 0.12][i]), new THREE.MeshBasicMaterial({ color: ['#F2552C', '#FF7A2B', '#F2552C', '#FFC83D', '#FFC83D'][i], toneMapped: false }))
    f.position.set(x + [-0.1, 0, 0.1, -0.045, 0.05][i], 1.015, z + 0.34 + i * 0.002)
    scene.add(f)
    return f
  })
  const h = halo('rgba(255,150,60,0.9)', 0.8)
  h.position.set(x, 1.1, z + 0.36)
  scene.add(h)
  return (c: number, L: number) => {
    /* whole numbers of flickers in the loop, so the fire meets itself at the end */
    const w = TAU / L
    fire.forEach((f, i) => f.scale.set(1, 1 + 0.16 * Math.sin(c * w * (9 + i * 2) + i * 1.7), 1))
    setOp(h, 0.42 + 0.06 * Math.sin(c * w * 8))
  }
}

function setupT03Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#F3EDE4')
  setCam(camera, CAMR, ATR, FOVR)
  lights(scene, [0.1, 1.0, -0.7], 1.9, 5)
  room(scene, { wall: '#F6EFE6', floor: tileTex('#D9C2A3', '#C7AE8C', 2, [9, 6]), trim: '#B98B5C', wallZ: -1.95, glow: 0.25 })
  /* the kitchen half of the back wall is tiled, the oven stands in it */
  scene.add(flat(box(3, 1.35, 0.02, mat('#ffffff', { map: tileTex('#FFFFFF', '#D6E0EE', 4, [12, 5]), roughness: 0.4 }), [1.86, 1.35, -1.93])))
  scene.add(flat(box(3, 0.03, 0.05, mat('#B98B5C', { roughness: 0.5 }), [1.86, 2.03, -1.92])))
  const fire = oven(scene, 1.72, -1.6)
  /* the customer's table */
  scene.add(cyl(0.4, 0.4, 0.03, mat('#FFFFFF', { roughness: 0.6 }), [X03.table, TTR - 0.015, CZR], 40))
  scene.add(cyl(0.4, 0.42, TTR - 0.03, mat('#F8F4EC', { roughness: 0.8 }), [X03.table, (TTR - 0.03) / 2, CZR], 40))
  scene.add(flat(cyl(0.425, 0.425, 0.05, mat('#2D63FB', { roughness: 0.6 }), [X03.table, 0.05, CZR], 40)))
  scene.add(box(0.46, 0.6, 0.05, mat('#9C6B43', { roughness: 0.6 }), [X03.diner, 0.9, -1.0], 0.02))
  scene.add(cyl(0.035, 0.03, 0.12, mat('#CFE0FF', { roughness: 0.2, transparent: true, opacity: 0.75 }), [X03.table - 0.18, TTR + 0.06, -0.33], 16))
  /* the kitchen counter */
  const cw = 1.38
  const cx = X03.end + cw / 2
  scene.add(box(cw, 0.05, 0.64, mat('#F4F1EA', { roughness: 0.35 }), [cx, CTR - 0.025, CZR], 0.01))
  scene.add(box(cw - 0.06, CTR - 0.06, 0.56, mat('#3E6FD8', { roughness: 0.55 }), [cx, (CTR - 0.06) / 2, CZR], 0.01))
  for (let i = 0; i < 3; i++) scene.add(flat(box(0.39, 0.58, 0.012, mat('#4B7CE2', { roughness: 0.5 }), [cx - 0.42 + i * 0.42, 0.42, CZR + 0.285], 0.01)))

  const dn = DINER()
  const wb = body(who(CAST_PRESETS.kabir, { name: 'Waiter', hair: { style: 'sidePart' }, outfit: { top: 'shirt', topColor: '#FFFFFF', bottom: 'trousers', bottomColor: '#1F2E63', shoeColor: '#1A1A22' }, accessories: { glasses: 'none', beard: 'none' } }), [X03.order, 0, PZR], 1.72)
  const cb = body(who(CAST_PRESETS.rohan, { name: 'Chef', outfit: { top: 'tshirt', topColor: '#FF8A3D', bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', beard: 'short', watch: false } }), [X03.chef, 0, PZR], 1.76)

  /* ---- the waiter */
  const wAt = (c: number) => walkKeys(c, [[0, X03.order], [T03.go[0], X03.order], [T03.go[1], X03.stop], [T03.back[0], X03.stop], [T03.back[1], X03.order], [L03, X03.order]])
  const waitL = ik2('L', wb.sh, { x: 187, y: 362 }, false)
  const waitR = ik2('R', wb.sh, { x: 211, y: 362 }, false)
  const askR: Arm = { s: 4, e: -138 }
  const getR: Arm = { s: 5, e: -115 } // over the counter's near end, to the chef's hand
  /* between a hand at the chest and a hand held out, the arm goes down past the hip, never folded up by the face */
  const LOW: Arm = { s: 5, e: 18 }
  const chestR = ik2('R', wb.sh, { x: 222, y: 280 }, false)
  const chestL = ik2('L', wb.sh, { x: 176, y: 284 }, false)
  const showL: Arm = { s: 3, e: -106 }
  const wR = (c: number) => armKeys(c, [[1.25, waitR], [1.5, REST], [1.85, REST], [2.1, askR], [2.6, askR], [2.95, REST], [T03.give - 0.35, REST], [T03.take - 0.05, getR], [T03.take + 0.02, getR], [4.0, LOW], [T03.back[0], chestR], [T03.back[1], chestR], [T03.offer, REST], [T03.stow, REST], [L03 - 0.1, waitR]])
  const wL = (c: number) => armKeys(c, [[1.25, waitL], [1.5, REST], [T03.take, REST], [T03.back[0], chestL], [T03.back[1], chestL], [5.14, LOW], [T03.offer, showL], [T03.tell, showL], [T03.stow, REST], [T03.stow + 0.12, REST], [L03 - 0.05, waitL]])
  const wPose = (p: Pose, c: number) => {
    const m = wAt(c)
    setArms(p, wL(c), wR(c))
    if (c < 2.2) {
      swingArm(p, 'L', c, m.w)
      swingArm(p, 'R', c, m.w)
    }
    walkLegs(p, c, m.w, m.dir)
    openHand(p, hold(c, 1.95, 2.1, 2.6, 2.85), 'R')
    grip(p, 'R', hold(c, T03.take - 0.15, T03.take, 5.0, 5.2) * 0.75)
    grip(p, 'L', hold(c, 4.1, 4.25, 6.75, 6.95) * 0.75)
    const ask = hold(c, 2.0, 2.1, 2.6, 2.7)
    const tell = hold(c, 5.1, 5.25, 6.2, 6.35)
    talk(p, c, Math.max(ask, tell))
    lookAt(p, -0.75, hold(c, -1, 0, 1.2, 1.4) + hold(c, 4.85, 5.0, 7.4, 7.5), 0.2)
    lookAt(p, 0.75, hold(c, 1.9, 2.05, 3.5, 3.65), 0)
    lookAt(p, 0.55, hold(c, 3.5, 3.65, 3.85, 4.05), 0.5)
    /* a nod at the end of the question: heard */
    to(p, 'headNod', 0.55, hold(c, 0.85, 1.0, 1.02, 1.2))
  }
  /* ---- the chef: one hand on the peel, one for the slip */
  const GRIP = P(1.03, CTR + 0.035, CZR + 0.02)
  const GRIPUP = P(1.05, CTR + 0.17, CZR + 0.02)
  const hp = new THREE.Vector3()
  const up = (c: number) => hold(c, ...T03.show)
  const cR = (c: number) => reachAt(cb, X03.chef, 'R', hp.lerpVectors(GRIP, GRIPUP, up(c)), camera, 'side')
  const restL = reachAt(cb, X03.chef, 'L', P(0.58, CTR + 0.045, CZR - 0.08), camera, 'side')
  const giveL: Arm = { s: 6, e: -112 }
  /* on the way up from the shelf the hand stays behind the counter, never round its end */
  const UNDER: Arm = { s: -14, e: -62 }
  const RISE: Arm = { s: -6, e: -102 }
  /* the slip comes from the shelf under the counter: the hand goes down for it and comes up with it, held out */
  const cL = (c: number) => armKeys(c, [[2.7, restL], [2.95, REST], [T03.slip, REST], [3.25, UNDER], [3.4, RISE], [T03.give, giveL], [T03.take + 0.05, giveL], [3.95, RISE], [4.1, UNDER], [4.25, REST], [4.55, restL]])
  const cPose = (p: Pose, c: number) => {
    setArms(p, cL(c), cR(c))
    grip(p, 'R', 0.85)
    grip(p, 'L', c > T03.slip - 0.1 && c < T03.take ? 0.7 : 0.25)
    lookAt(p, 0.3, hold(c, -1, 0, 1.6, 1.8) + hold(c, 4.6, 4.8, 7.4, 7.5), 0.65)
    lookAt(p, -0.75, hold(c, 1.75, 1.95, 2.85, 3.0) + hold(c, 3.3, 3.5, 4.4, 4.6), 0)
    lookAt(p, -0.1, hold(c, 2.9, 3.05, 3.25, 3.4), 0.7)
    /* yes, twice */
    to(p, 'headNod', 0.6, hold(c, 2.5, 2.6, 2.62, 2.72) + hold(c, 2.72, 2.82, 2.84, 2.95))
    talk(p, c, hold(c, 3.25, 3.35, 3.75, 3.9))
  }
  const together = ik2('L', dn.sh, { x: 186, y: 316 }, false)
  const togetherR = ik2('R', dn.sh, { x: 212, y: 316 }, false)
  const askD: Arm = { s: 3, e: -152 }
  const dPose = (p: Pose, c: number) => {
    const ask = hold(c, 0.1, 0.35, 1.0, 1.3)
    setArms(p, together, mixArm(togetherR, askD, ask))
    openHand(p, ask, 'R')
    talk(p, c, hold(c, 0.12, 0.25, 1.0, 1.12))
    lookAt(p, 0.8, 1, -0.15)
    lookAt(p, 0.6, hold(c, 5.2, 5.4, 6.3, 6.5), 0.15)
    to(p, 'headNod', 0.45, hold(c, 6.35, 6.5, 6.52, 6.7))
  }
  const HB = devHold(HOLD03)
  const mk = (b: Body, dress: ((s: Skin) => Skin) | undefined, seed: number, faces: [number, string][], pose: (p: Pose, c: number) => void) => person({ config: b.cfg, dress, seed, faces, pose, loop: L03, height: b.h, frames: F03, redraw, holdT: HB, ...(b === dn ? { wide: 60 } : {}) })
  const waiter = mk(wb, withTop(WAISTCOAT), 3031, [[0, 'listening'], [1.25, 'neutral'], [2.8, 'listening'], [3.3, 'happy'], [5.0, 'happy'], [6.9, 'listening']], wPose)
  const chef = mk(cb, cookDress, 3032, [[0, 'neutral'], [1.8, 'listening'], [2.6, 'happy'], [3.1, 'proud'], [4.6, 'happy'], [6.4, 'neutral']], cPose)
  const diner = mk(dn, undefined, 3033, [[0, 'happy'], [1.2, 'listening'], [3.0, 'neutral'], [4.9, 'listening'], [5.6, 'excited'], [6.7, 'happy']], dPose)
  chef.object.position.copy(cb.root)
  diner.object.position.copy(dn.root)
  scene.add(waiter.object, chef.object, diner.object)
  const fChef = frontArms(scene, chef, cb, camera, 't03c', 0.3, false, true)
  const peel = pizzaPeel()
  const slip = priceSlip(0.14, 0.18)
  scene.add(peel, slip)
  const askB = bubble(scene, ['pizza', 'coin'], '#FF8A3D', 0.34)
  const askW = bubble(scene, ['pizza', 'coin'], '#FF8A3D', 0.5)
  const tellW = bubble(scene, ['pizza', 'tick', 'coin'], '#22A85A', 0.6)
  const clk = slideClock('t03', scene, HB, [waiter, chef, diner])
  const root = P(X03.order, 0, PZR)
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L03)
    const cq = frameT(c, L03, F03)
    const m = wAt(cq)
    root.set(m.x, bob(m.w, cq), PZR)
    waiter.object.position.copy(root)
    wb.root.copy(root)
    ;[waiter, chef, diner].forEach((s) => s.update(c, camera))
    const cl = cL(cq)
    const cr = cR(cq)
    fChef(overTop(cb, X03.chef, 'L', cl, camera, CTR), cr, 29, 29)
    /* the peel follows the hand on its handle, turning its face to the room */
    handWorld('R', cb.sh, cr, cb.h, cb.root, camera, a, 0)
    atDepth(a, camera, CZR + 0.02, peel.position)
    const u = up(cq)
    peel.position.y -= 0.004
    peel.rotation.set(1.12 * u, 0, 0.12 * u)
    /* the slip: out of the chef's apron pocket, over the counter, to the waiter's chest, before the customer, away */
    let k = 0
    if (cq >= T03.slip && cq < T03.stow + 0.05) {
      k = 1 - seg(cq, T03.stow - 0.1, T03.stow + 0.04)
      if (cq < T03.take) {
        handWorld('L', cb.sh, cl, cb.h, cb.root, camera, a, lerp(0.02, 0.42, seg(cq, 3.3, 3.42)))
        slip.position.set(a.x - 0.05, a.y + 0.095, a.z)
      } else {
        handWorld('R', wb.sh, wR(cq), wb.h, root, camera, a, 0.08)
        a.x += 0.03
        a.y += 0.085
        handWorld('L', wb.sh, wL(cq), wb.h, root, camera, b, 0.08)
        b.x -= 0.03
        b.y += 0.085
        a.lerp(b, seg(cq, T03.back[0] - 0.1, T03.back[0] + 0.15))
        slip.position.copy(a)
      }
    }
    slip.visible = k > 0.02
    slip.scale.setScalar(Math.max(0.001, k))
    slip.quaternion.copy(camera.quaternion)
    askB(X03.diner + 0.02, 1.47, -0.84, hold(c, 0.08, 0.28, 1.1, 1.3), camera)
    askW(m.x, 1.76, -0.98, hold(c, 1.95, 2.15, 2.65, 2.85), camera)
    tellW(m.x - 0.02, 1.76, -0.98, hold(c, 5.05, 5.25, 6.3, 6.5), camera)
    fire(c, L03)
  }
}

function setupT03Concept(kit: StageKit): Update {
  const { scene } = kit
  plainRoom(kit)
  const cli = client(scene, X03.table)
  const X = [-0.22, 1.16]
  const order = service(scene, X[0], 'order')
  const product = service(scene, X[1], 'product')
  link(scene, X03.table + 0.3, X[0] - SB.w / 2)
  link(scene, X[0] + SB.w / 2, X[1] - SB.w / 2)
  const TOP = SB.h + 0.17
  const at = X.map((x) => P(x, TOP, BZ + 0.12))
  const q1 = request()
  const q2 = request()
  const res = answer()
  scene.add(q1, q2, res.g)
  const clk = slideClock('t03', scene, devHold(HOLD03), [])
  return (t: number) => {
    const c = mod(clk.time(t), L03)
    /* order starts its answer only after product's has come back: it stays lit, waiting, in between */
    order(Math.max(0.45 * hold(c, 0.9, 1.1, 5.1, 5.4), hold(c, 0.9, 1.1, 1.5, 1.8), hold(c, 4.1, 4.3, 5.1, 5.4)))
    product(hold(c, 2.4, 2.6, 3.6, 3.9))
    send(q1, c, cli.port, at[0], 0.2, 1.05)
    send(q2, c, at[0], at[1], 1.4, 2.45)
    route(res.g, c, [[3.3, 4.15, at[1], at[0]], [4.95, 5.7, at[0], cli.port]], 5.72)
    cli.paint(c < 0.6 ? 1 : c > 5.65 && c < 7.0 ? 2 : 0)
  }
}

/* ================================================================== T11 · a number dialled by hand / an address filled in, every call */

/*
 * TR 11: "RestTemplate is like dialling a phone number by hand. You type the full number (the URL) every time you call."
 *
 *   left to right: the caller at a desk with a phone, the shop's phone   the Java application under its address, product-service
 *   0.1-0.6  lifts the handset
 *   0.7-3.2  presses eight keys; a dot fills at each press        a part of the address fills at each press
 *   3.2-3.9  the call runs along the cable                        the request goes to product-service
 *   3.9-5.2  the shop's phone rings and lights                    it works
 *   5.2-5.9  the shop answers, the caller is glad                 its answer comes back
 *   6.5-7.2  puts the handset back; the dots go out               the address goes blank: the next call starts from nothing
 */
const L11 = 7.6
const F11 = 144
const HOLD11 = 2.72
const N11 = 8
const T11 = { over: [0.54, 3.3] as const, lift: [0.12, 0.62] as const, key0: 0.8, step: 0.3, go: [3.25, 3.95] as const, ring: [3.95, 5.15] as const, back: [5.2, 5.85] as const, down: [6.45, 7.05] as const, clear: [7.05, 7.3] as const }
/** the moment key i goes down; how far the finger is pressed at c (0..1); how many presses are done */
const keyAt = (i: number) => T11.key0 + i * T11.step
const pressed = (c: number) => {
  let n = 0
  while (n < N11 && c >= keyAt(n) - 0.001) n++
  return n
}
const ADDR = ['#FF9F43', '#FF9F43', '#2D63FB', '#2D63FB', '#2D63FB', '#22C55E', '#22C55E', '#22C55E']
/** which of the twelve keys, in order: the same eight every loop */
const NUMBER = [1, 4, 8, 5, 10, 7, 3, 6]
const TIPR = 129 // elbow to the tip of a pointing finger, rig px

/* modelled at one size, drawn at `k`: a phone about as wide as her shoulders, its handset as long as her face */
const PH = { w: 0.6, d: 0.4, front: 0.04, back: 0.2, k: 0.66 }
/** a push-button desk phone: a wedge whose sloped face carries the cradle (left), a dot display and twelve keys (right) */
function deskPhone(bodyC: string, deckC: string, handC: string) {
  const g = new THREE.Group()
  const bM = mat(bodyC, { roughness: 0.42 })
  const s = new THREE.Shape()
  s.moveTo(PH.d / 2, 0)
  s.lineTo(PH.d / 2, PH.front)
  s.lineTo(-PH.d / 2, PH.back)
  s.lineTo(-PH.d / 2 - 0.03, 0)
  s.closePath()
  const geo = new THREE.ExtrudeGeometry(s, { depth: PH.w - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 })
  geo.translate(0, 0, -(PH.w - 0.02) / 2)
  geo.rotateY(-Math.PI / 2)
  const shell = new THREE.Mesh(geo, bM)
  shell.castShadow = shell.receiveShadow = true
  g.add(shell)
  /* the sloped face: x right, y up the slope, z out of it */
  const f = new THREE.Group()
  const slope = Math.atan2(PH.back - PH.front, PH.d)
  f.position.set(0, (PH.back + PH.front) / 2 + 0.01, 0)
  f.rotation.x = -(Math.PI / 2 - slope)
  g.add(f)
  const dM = mat(deckC, { roughness: 0.5 })
  f.add(box(0.33, 0.415, 0.012, dM, [0.115, 0, 0.004], 0.005))
  const live = liveTex(132, 40, (cx, n) => {
    rr(cx, 0, 0, 132, 40, 7, '#0F1B33')
    for (let i = 0; i < N11; i++) rr(cx, 7 + i * 15, 13, 13, 14, 5, i < n ? ADDR[i] : '#33456B')
  })
  f.add(box(0.31, 0.1, 0.02, mat('#0F1B33', { roughness: 0.35 }), [0.115, 0.155, 0.01], 0.008))
  f.add(picture(live.tex, 0.3, 0.091, [0.115, 0.155, 0.0215]))
  const keys: { o: THREE.Mesh; m: THREE.MeshStandardMaterial; at: THREE.Vector3 }[] = []
  for (let r = 0; r < 4; r++)
    for (let q = 0; q < 3; q++) {
      const m = glowM('#FF8A3D', '#F4F7FF', { roughness: 0.4 })
      const o = box(0.078, 0.056, 0.028, m, [0.115 + (q - 1) * 0.096, 0.058 - r * 0.072, 0.018], 0.008)
      f.add(o)
      keys.push({ o, m, at: new THREE.Vector3() })
    }
  /* the handset, across the left of the face: two pads and a bar */
  const cradle = new THREE.Object3D()
  cradle.position.set(-0.18, 0, 0.05)
  f.add(cradle)
  for (const y of [-0.13, 0.13]) f.add(box(0.11, 0.09, 0.02, dM, [-0.18, y, 0.008], 0.008))
  const hs = new THREE.Group()
  const hM = mat(handC, { roughness: 0.38 })
  hs.add(box(0.062, 0.36, 0.044, hM, [0, 0, 0.02], 0.02))
  for (const y of [-0.14, 0.14]) {
    const p = cyl(0.046, 0.054, 0.066, hM, [0, y, -0.012], 28)
    p.rotation.x = -Math.PI / 2
    hs.add(p)
  }
  flat(hs)
  g.scale.setScalar(PH.k)
  hs.scale.setScalar(PH.k)
  return { g, f, cradle, hs, keys, paint: live.paint }
}

function setupT11Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF1F8')
  /* from a little above, so the keys of a phone that faces the caller are still seen */
  setCam(camera, [0.06, 2.42, 3.72], [0.08, 0.9, -0.7], 36.5)
  lights(scene, [0.1, 1.0, -0.7], 1.9, 5)
  const DT = 0.74
  room(scene, { wall: '#EAF0FB', floor: tileTex('#D9C7AF', '#C6B195', 2, [8, 7]), trim: '#8E7BC6', wallZ: -1.95, glow: 0.35 })
  /* the shop at the other end: its own wall, a post between the two places */
  const PX11 = 0.66
  scene.add(flat(box(4, 3.2, 0.02, mat('#FFF1DC', { roughness: 0.95, emissive: new THREE.Color('#FFF1DC'), emissiveIntensity: 0.3 }), [PX11 + 0.13 + 2, 1.6, -1.93])))
  scene.add(flat(box(0.09, 3.2, 1.0, mat('#CBD6EC', { roughness: 0.7 }), [PX11 + 0.1, 1.6, -1.45])))
  /* a window behind the caller, parcels on a shelf in the shop */
  const frameM = mat('#FFFFFF', { roughness: 0.5 })
  scene.add(flat(box(0.86, 0.74, 0.04, frameM, [0.1, 1.72, -1.93], 0.01)), flat(box(0.36, 0.64, 0.02, mat('#BFDDFB', { roughness: 0.3, emissive: new THREE.Color('#BFDDFB'), emissiveIntensity: 0.35 }), [-0.1, 1.72, -1.91])), flat(box(0.36, 0.64, 0.02, mat('#BFDDFB', { roughness: 0.3, emissive: new THREE.Color('#BFDDFB'), emissiveIntensity: 0.35 }), [0.3, 1.72, -1.91])))
  const shelfM = mat('#B98B5C', { roughness: 0.55 })
  scene.add(flat(box(0.98, 0.04, 0.26, shelfM, [1.36, 1.5, -1.78], 0.008)))
  const parcel = (x: number, y: number, s: number, c: string) => {
    scene.add(flat(box(s, s * 0.82, s * 0.8, mat(c, { roughness: 0.7 }), [x, y + s * 0.41, -1.76], 0.006)))
    scene.add(flat(box(s * 0.2, s * 0.83, s * 0.81, mat('#F6E3C4', { roughness: 0.6 }), [x, y + s * 0.415, -1.758], 0.003)))
  }
  parcel(1.06, 1.52, 0.24, '#D19A5B')
  parcel(1.36, 1.52, 0.3, '#C2874A')
  parcel(1.66, 1.52, 0.22, '#DDAA6C')
  /* the caller's desk */
  const DX = -0.6
  const DW = 1.62
  const topM = mat('#F7F3EA', { roughness: 0.4 })
  const deskM = mat('#A9794D', { roughness: 0.55 })
  scene.add(box(DW, 0.05, 0.72, topM, [DX, DT - 0.025, -0.42], 0.012))
  scene.add(box(DW - 0.1, DT - 0.05, 0.6, deskM, [DX, (DT - 0.05) / 2, -0.42], 0.012))
  for (let i = -1; i <= 1; i += 2) scene.add(flat(box(DW / 2 - 0.12, 0.54, 0.012, mat('#BD8B5B', { roughness: 0.55 }), [DX + (i * (DW - 0.1)) / 4, 0.35, -0.113], 0.01)))
  /* the shop's small table */
  const SX = 1.2
  table(scene, SX, -0.45, 0.72, 0.56, DT, '#FFFFFF', '#8E98AA')
  /* the two phones */
  const mine = deskPhone('#2D4FB8', '#3E63D6', '#1F2E63')
  /* beside her and turned to her: its keys and its display face the caller, its back is to the shop */
  mine.g.position.set(-0.4, DT, -0.4)
  mine.g.rotation.y = -1.62
  const theirs = deskPhone('#1C9A86', '#2BB39C', '#0F5F53')
  theirs.g.position.set(SX, DT, -0.44)
  theirs.g.rotation.y = -0.2
  scene.add(mine.g, theirs.g, mine.hs, theirs.hs)
  mine.g.updateMatrixWorld(true)
  theirs.g.updateMatrixWorld(true)
  const nrm = P(0, 0, 1).transformDirection(mine.f.matrixWorld)
  mine.keys.forEach((k) => k.o.getWorldPosition(k.at).addScaledVector(nrm, 0.012))
  const cradleQ = mine.cradle.getWorldQuaternion(new THREE.Quaternion())
  const cradleP = mine.cradle.getWorldPosition(P(0, 0, 0))
  const theirP = theirs.cradle.getWorldPosition(P(0, 0, 0))
  const theirQ = theirs.cradle.getWorldQuaternion(new THREE.Quaternion())
  /* a bell lamp on the shop's phone, and the ring drawn as arcs on both sides of it */
  const lampM = glowM('#FF5A4D', '#FFB8B0', { roughness: 0.25 })
  const lamp = sphere(0.042, lampM, [0.115, 0.265, 0.0])
  theirs.f.add(flat(lamp))
  const lampH = halo('rgba(255,84,70,0.95)', 0.18)
  ;(lampH.material as THREE.MeshBasicMaterial).blending = THREE.NormalBlending
  scene.add(lampH)
  const lampP = lamp.getWorldPosition(P(0, 0, 0))
  lampH.position.copy(lampP).add(P(0, 0, 0.05))
  const arcs = [-1, 1].flatMap((s) =>
    [0, 1].map((i) => {
      const m = new THREE.MeshBasicMaterial({ color: '#FF7A3D', transparent: true, opacity: 0, toneMapped: false })
      const o = new THREE.Mesh(new THREE.TorusGeometry(0.1 + i * 0.06, 0.011, 8, 28, 0.95), m)
      o.position.copy(lampP).add(P(0, 0.01, 0.06))
      o.rotation.z = s > 0 ? -0.475 + 0.45 : Math.PI - 0.475 - 0.45
      scene.add(o)
      return { m, i }
    }),
  )
  /* the cable from one phone to the other, along the floor; the call is a light that runs in it */
  const path = new THREE.CatmullRomCurve3([P(-0.28, DT + 0.03, -0.39), P(-0.04, DT + 0.014, -0.34), P(0.23, DT + 0.01, -0.18), P(0.27, DT - 0.12, -0.08), P(0.3, 0.3, -0.06), P(0.42, 0.03, -0.04), P(0.66, 0.02, 0.0), P(0.8, 0.05, -0.06), P(0.85, 0.36, -0.1), P(0.87, DT - 0.06, -0.12), P(0.94, DT + 0.02, -0.24), P(1.04, DT + 0.03, -0.42)], false, 'centripetal')
  scene.add(mesh(new THREE.TubeGeometry(path, 160, 0.013, 10), mat('#3A4766', { roughness: 0.5 }), [0, 0, 0]))
  const pulse = [0, 1, 2, 3, 4].map((i) => {
    const m = new THREE.MeshBasicMaterial({ color: '#FF8A3D', transparent: true, toneMapped: false })
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.034 - i * 0.004, 18, 12), m)
    scene.add(o)
    return { o, m }
  })

  /* the caller, seated behind the desk */
  const X = -0.7
  const KEY_OFF = new THREE.Color('#F4F7FF')
  const KEY_ON = new THREE.Color('#FF8A3D')
  const kb = body(who(CAST_PRESETS.meera, { name: 'Caller', outfit: { top: 'blouse', topColor: '#F4A63A', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { earrings: false } }), [X, -0.06, PZR], 1.68)
  scene.add(box(0.5, 0.62, 0.06, mat('#4A5A86', { roughness: 0.6 }), [X, 0.98, -1.14], 0.03))
  const EAR = { x: 141, y: 140 } // the hand on the handset at the ear, rig px
  /* up beside the shoulder with the elbow out, so the handset never crosses the face */
  const earL = ik2('L', kb.sh, EAR, true)
  const midL: Arm = { s: 58, e: 142 }
  const cradleL = reachAt(kb, X, 'L', cradleP, camera, 'side')
  const kL = (c: number) => {
    return armKeys(c, [[T11.lift[0], cradleL], [0.38, midL], [T11.lift[1], earL], [T11.down[0], earL], [6.72, midL], [T11.down[1], cradleL]])
  }
  const tip = new THREE.Vector3()
  const tipArm = (q: THREE.Vector3): Arm => {
    const r = worldToRig(q, P(X, 0, PZR).setY(kb.root.y), kb.h, camera)
    const a = ik2('R', kb.sh, r, false, TIPR)
    const b = ik2('R', kb.sh, r, true, TIPR)
    return a.s >= b.s ? a : b
  }
  const ready = mine.keys[NUMBER[0]].at.clone().add(P(-0.04, 0.08, 0))
  const dialPt = (c: number, out: THREE.Vector3) => {
    const i = Math.min(N11 - 1, Math.max(0, Math.floor((c - T11.key0 + T11.step * 0.62) / T11.step)))
    const u = c - keyAt(i)
    const from = i === 0 ? ready : mine.keys[NUMBER[i - 1]].at
    out.lerpVectors(from, mine.keys[NUMBER[i]].at, seg(u, -T11.step * 0.62, -0.03))
    /* off the keys on the way, on the key while it is down */
    return out.addScaledVector(nrm, i === 0 && u < -0.05 ? 0.01 : 0.045 * hold(u, -T11.step * 0.62, -0.13, -0.09, -0.02))
  }
  const dialEnd = keyAt(N11 - 1) + 0.16
  /* between calls the hand is down behind the desk; it comes up over the desk's edge and goes back the same way */
  const REST_R: Arm = { s: 10, e: 34 }
  const over = tipArm(P(-0.42, DT + 0.07, -0.66))
  const kR = (c: number): Arm => {
    if (c >= T11.key0 - 0.12 && c <= dialEnd) return tipArm(dialPt(c, tip))
    return armKeys(c, [[0.3, REST_R], [T11.over[0], over], [T11.key0 - 0.12, tipArm(dialPt(T11.key0 - 0.12, tip))], [dialEnd, tipArm(dialPt(dialEnd, tip))], [T11.over[1], over], [T11.over[1] + 0.3, REST_R]])
  }
  const pose = (p: Pose, c: number) => {
    setArms(p, kL(c), kR(c))
    grip(p, 'L', 0.9)
    const dial = hold(c, 0.5, 0.7, dialEnd, dialEnd + 0.25)
    grip(p, 'R', 0.25)
    pointHand(p, dial, 'R')
    lookAt(p, 0.55, 1, 0.85)
    lookAt(p, 0.45, hold(c, 3.2, 3.5, 6.4, 6.7), -0.05)
    talk(p, c, hold(c, 5.95, 6.05, 6.35, 6.45))
    to(p, 'headTilt', -5, hold(c, 0.4, 0.62, 6.45, 6.7))
  }
  const HB = devHold(HOLD11)
  const caller = person({ config: kb.cfg, seed: 3111, faces: [[0, 'neutral'], [0.7, 'thinking'], [3.25, 'listening'], [5.5, 'happy'], [7.0, 'neutral']], pose, loop: L11, height: kb.h, frames: F11, redraw, holdT: HB })
  caller.object.position.copy(kb.root)
  scene.add(caller.object)
  const front = frontArms(scene, caller, kb, camera, 't11', 0.45, false, true)
  const clk = slideClock('t11', scene, HB, [caller])
  const a = new THREE.Vector3()
  const hq = new THREE.Quaternion()
  /* the ear and mouth pads turned to her head, the lower end a little in towards the mouth */
  const earQ = new THREE.Quaternion().setFromAxisAngle(P(0, 0, 1), 0.24).multiply(new THREE.Quaternion().setFromAxisAngle(P(0, 1, 0), -1.2))
  const run = (c: number, t0: number, t1: number, dir: number, color: string) => {
    const u = (c - t0) / (t1 - t0)
    if (u <= -0.02 || u >= 1.02) return false
    pulse.forEach(({ o, m }, i) => {
      const q = clamp01(sm(clamp01(u)) - i * 0.022)
      path.getPointAt(dir > 0 ? q : 1 - q, o.position)
      m.color.set(color)
      m.opacity = 1 - i * 0.15
      o.visible = true
    })
    return true
  }
  return (t: number) => {
    const c = mod(clk.time(t), L11)
    const cq = frameT(c, L11, F11)
    caller.update(c, camera)
    const l = kL(cq)
    const r = kR(cq)
    front(l, cq > T11.over[0] && cq < T11.over[1] ? r : null, 17, 30)
    /* the handset: on its cradle, in the hand, at the ear */
    handWorld('L', kb.sh, l, kb.h, kb.root, camera, a, 0.02)
    const near = cq < 1 ? 1 - seg(cq, T11.lift[0], T11.lift[0] + 0.12) : seg(cq, T11.down[1] - 0.12, T11.down[1])
    atDepth(a, camera, lerp(-0.8, cradleP.z, near), mine.hs.position)
    mine.hs.position.lerp(cradleP, near)
    const ear = cq < 3 ? seg(cq, T11.lift[0], T11.lift[1]) : 1 - seg(cq, T11.down[0], T11.down[1])
    mine.hs.quaternion.copy(hq.copy(cradleQ).slerp(earQ, ear))
    /* keys, dots */
    const n = pressed(cq)
    mine.paint(cq > T11.clear[0] ? Math.max(0, Math.round(N11 * (1 - (cq - T11.clear[0]) / (T11.clear[1] - T11.clear[0])))) : n)
    const u = n ? cq - keyAt(n - 1) : 9
    mine.keys.forEach((k, i) => {
      const on = n && NUMBER[n - 1] === i ? 1 - seg(u, 0.12, 0.2) : 0
      k.m.emissiveIntensity = 0.35 * on
      k.m.color.lerpColors(KEY_OFF, KEY_ON, on)
      k.o.position.z = 0.018 - 0.01 * on
    })
    /* the call and its answer */
    pulse.forEach(({ o }) => (o.visible = false))
    if (!run(c, T11.go[0], T11.go[1], 1, '#FF8A3D')) run(c, T11.back[0], T11.back[1], -1, '#22C55E')
    /* the ring: two bursts */
    const ring = Math.max(hold(c, 3.95, 4.02, 4.4, 4.5), hold(c, 4.62, 4.7, 5.08, 5.18))
    const got = hold(c, 5.15, 5.25, 6.6, 6.8)
    lampM.emissive.set(got > 0.02 ? '#22C55E' : '#FF5A4D')
    lampM.emissiveIntensity = Math.max(1.5 * ring, 1.2 * got)
    setOp(lampH, Math.max(0.8 * ring, 0))
    arcs.forEach(({ m, i }) => (m.opacity = ring * (0.75 + 0.25 * Math.sin(c * 34 - i * 1.6))))
    theirs.hs.position.copy(theirP).add(P(0, 0.012 * ring * Math.abs(Math.sin(c * 42)), 0))
    theirs.hs.quaternion.copy(theirQ)
    theirs.hs.rotateZ(0.05 * ring * Math.sin(c * 42))
  }
}

function setupT11Concept(kit: StageKit): Update {
  const { scene } = kit
  plainRoom(kit)
  const X = { app: -0.86, product: 1.2 }
  const app = service(scene, X.app, 'code')
  const product = service(scene, X.product, 'product')
  link(scene, X.app + SB.w / 2, X.product - SB.w / 2)
  /* the address: a long strip on two posts over the application, eight parts, blank at every start */
  const AX = -0.72
  const AW = 1.72
  const AY = 1.97
  const AZ = BZ + 0.12
  const post = mat('#8FAAE3', { roughness: 0.4 })
  for (const s of [-1, 1]) scene.add(box(0.035, 0.3, 0.035, post, [X.app + s * 0.2, SB.h + 0.12, AZ - 0.02]))
  const barM = mat('#FFFFFF', { roughness: 0.4, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.25 })
  scene.add(box(AW + 0.05, 0.31, 0.06, mat('#2D63FB', { roughness: 0.45 }), [AX, AY, AZ], 0.028), box(AW, 0.26, 0.07, barM, [AX, AY, AZ + 0.004], 0.024))
  const SEG = AW / N11 - 0.018
  const offC = new THREE.Color('#DCE5F6')
  const parts = ADDR.map((col, i) => {
    const m = mat('#DCE5F6', { roughness: 0.45, emissive: new THREE.Color(col), emissiveIntensity: 0 })
    const o = flat(box(SEG - 0.02, 0.15, 0.03, m, [AX - AW / 2 + 0.024 + SEG / 2 + i * (AW - 0.03) / N11, AY, AZ + 0.045], 0.014))
    scene.add(o)
    return { m, o, on: new THREE.Color(col) }
  })
  const q = request()
  const res = answer()
  scene.add(q, res.g)
  const from = P(AX + AW / 2 + 0.16, AY, BZ + 0.16)
  const pP = P(X.product, SB.h + 0.17, BZ + 0.16)
  const back = P(X.app + SB.w / 2 + 0.24, 1.36, BZ + 0.34)
  const clk = slideClock('t11', scene, devHold(HOLD11), [])
  return (t: number) => {
    const c = mod(clk.time(t), L11)
    const clear = seg(c, T11.clear[0], T11.clear[1] + 0.1)
    parts.forEach((p, i) => {
      const u = c - keyAt(i)
      const on = seg(u, -0.02, 0.1) * (1 - seg(clear, (N11 - 1 - i) / N11, (N11 - i) / N11))
      p.m.color.lerpColors(offC, p.on, on)
      p.m.emissiveIntensity = on * (0.18 + 0.5 * hold(u, -0.02, 0.05, 0.12, 0.3))
      p.o.scale.setScalar(1 + 0.16 * hold(u, -0.04, 0.05, 0.1, 0.26))
    })
    /* the application waits, half lit, until its answer is back */
    app(Math.max(hold(c, 0.6, 0.8, 3.2, 3.5), 0.45 * hold(c, 0.6, 0.8, 6.5, 6.9), hold(c, 5.75, 5.95, 6.5, 6.9)))
    product(hold(c, 3.8, 4.0, 5.1, 5.4))
    send(q, c, from, pP, 3.2, 3.95)
    route(res.g, c, [[5.1, 5.85, pP, back]], 6.45)
  }
}

/* ================================================================== T39 · one form, two printed copies / one shape, two copies of the class */

/*
 * TR 39: "Two offices exchange forms with the same printed field labels, though each prints its own copy. Likewise, each
 * service keeps its own copy of the class, and the JSON field names are the shared form."
 *
 *   left to right: an office, its form, the hatch in the wall, the form that arrives, the other office's own form
 *                  product-service, its class, the link, the data, order-service's own class
 *   0.3-1.8  the first clerk fills the four fields               four values appear in product's copy
 *   1.9-3.3  the sheet goes through the hatch to the other desk  the data travels to order-service
 *   3.6-5.3  the second clerk copies them, field by field        order's four slots light, one by one
 *   5.5-6.8  he files his sheet; the next blank is the same     both copies are blank again, the same shape
 */
const L39 = 8.0
const F39 = 144
const HOLD39 = 4.95
const FIELDS = ['#2D63FB', '#22C55E', '#FF9F43', '#8B5CF6']
const T39 = { a0: 0.3, aStep: 0.38, b0: 3.6, bStep: 0.44, put: 1.98, lift: 2.14, gap: 2.76, take: 2.84, hold: 3.5, grab: 6.1, file: 6.8 }
/** how many quarter-fields are written at c, for a writer who starts at t0 */
const written = (c: number, t0: number, step: number) => {
  let n = 0
  for (let i = 0; i < 4; i++) n += Math.floor(clamp01((c - t0 - i * step) / (step * 0.72)) * 4 + 0.001)
  return n
}
/** the form: four coloured label bars, four fields; `n` quarter-fields are filled in */
const formDraw = (g: CanvasRenderingContext2D, n: number) => {
  rr(g, 0, 0, 152, 164, 7, '#FFFFFF')
  rr(g, 8, 8, 136, 11, 4, '#26356B')
  for (let i = 0; i < 4; i++) {
    const y = 27 + i * 34
    rr(g, 8, y, 50, 26, 6, FIELDS[i])
    rr(g, 62, y, 82, 26, 6, '#E7EDF8')
    const k = Math.min(4, Math.max(0, n - i * 4)) / 4
    if (k > 0) rr(g, 69, y + 8, Math.max(10, [66, 50, 60, 44][i] * k), 10, 5, '#26356B')
  }
}
const FW = 0.45
const FH = 0.484
/** a sheet of the form: thin paper, its print redrawn as it is filled */
function formSheet(w = FW) {
  const h = (w * FH) / FW
  const live = liveTex(152, 164, formDraw)
  const g = new THREE.Group()
  g.add(box(w, h, 0.006, mat('#FFFFFF', { roughness: 0.6 }), [0, 0, 0], 0.002))
  const pic = picture(live.tex, w, h, [0, 0, 0.0045])
  g.add(pic)
  return { g: flat(g), paint: live.paint, pic }
}
/** the centre of field i on a sheet, in the sheet's own frame (`u` 0..1 along the field) */
const fieldPt = (i: number, u: number, out: THREE.Vector3) => out.set((69 + [66, 50, 60, 44][i] * u - 76) * (FW / 152), (82 - (27 + i * 34 + 13)) * (FH / 164), 0.01)

const X39 = { mat: 0.36, board: 0.89, box: 1.45, man: 0.84 }
const Z39 = -0.8 // the clerks sit close to their desks

function setupT39Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF1F8')
  /* from above the desks: the pages lie flat and face their writers, and are still seen from here */
  setCam(camera, [0, 2.94, 3.34], [0, 0.85, -0.6], 38)
  lights(scene, [0, 1.0, -0.6], 1.9, 5)
  room(scene, { wall: '#E4EDFC', floor: tileTex('#DCE1EA', '#C3CBD9', 2, [8, 6]), trim: '#5B7FD6', wallZ: -1.95, glow: 0.35 })
  /* the second office has its own wall colour */
  scene.add(flat(box(5, 3.2, 0.02, mat('#FDF0DF', { roughness: 0.95, emissive: new THREE.Color('#FDF0DF'), emissiveIntensity: 0.3 }), [2.5, 1.6, -1.93])), flat(box(5, 0.1, 0.03, mat('#D9A05B', { roughness: 0.6 }), [2.5, 0.05, -1.9])))
  /* the wall between them, with a hatch a sheet goes through, a sill under it */
  const wallM = mat('#C6D1E6', { roughness: 0.7 })
  const GY0 = 0.86
  const GY1 = 1.52
  const WD = 1.55
  const wz = -1.95 + WD / 2
  scene.add(box(0.09, GY0, WD, wallM, [0, GY0 / 2, wz]), flat(box(0.09, 1.7, WD, wallM, [0, GY1 + 0.85, wz])))
  scene.add(box(0.14, 0.03, WD + 0.04, mat('#8E98AA', { roughness: 0.5 }), [0, GY0, wz], 0.008), box(0.14, 0.03, WD + 0.02, mat('#8E98AA', { roughness: 0.5 }), [0, GY1, wz], 0.008))

  /* an office: a desk, a pad on a flat writing board, a tray, a printer of its own on a cabinet, a sign */
  const DT = 0.74
  const DZ = -0.42
  const PZ = -0.45 // the middle of every page on a desk
  /* a page lying flat, the right way up for the person behind the desk: its top edge is away from them, towards us */
  const qPage = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(P(-1, 0, 0), P(0, 0, 1), P(0, 1, 0)))
  const boardC = (s: number) => P(s * X39.board, DT + 0.026, PZ)
  const matC = P(X39.mat, DT + 0.018, PZ)
  const trayC = (s: number) => P(s * X39.box, DT + 0.034, PZ)
  const office = (s: number, deskC: string, panelC: string, sign: Glyph) => {
    const cx = s * 0.91
    scene.add(box(1.62, 0.05, 0.7, mat('#F7F3EA', { roughness: 0.4 }), [cx, DT - 0.025, DZ], 0.012))
    scene.add(box(1.54, DT - 0.05, 0.6, mat(deskC, { roughness: 0.55 }), [cx, (DT - 0.05) / 2, DZ], 0.012))
    for (const q of [-1, 1]) scene.add(flat(box(0.67, 0.52, 0.012, mat(panelC, { roughness: 0.55 }), [cx + q * 0.385, 0.36, DZ + 0.307], 0.01)))
    /* the board, its clip at the top of the page, and the pad of blank forms on it */
    const bM = mat('#8A6240', { roughness: 0.55 })
    scene.add(box(FW + 0.05, 0.016, FH + 0.06, bM, [s * X39.board, DT + 0.008, PZ + 0.008], 0.006))
    scene.add(flat(box(0.13, 0.016, 0.028, mat('#8E98AA', { metalness: 0.4, roughness: 0.4 }), [s * X39.board, DT + 0.026, PZ + FH / 2 + 0.018], 0.006)))
    const page = (at: THREE.Vector3, n: number) => {
      const f = formSheet()
      f.g.position.copy(at)
      f.g.quaternion.copy(qPage)
      f.paint(n)
      scene.add(f.g)
      return f
    }
    const pad = page(boardC(s), 0)
    /* the tray: a low rim round a pile of this office's own prints. The second office files its finished sheets here,
       so the page on top is the same before and after one more is laid on it */
    const fM = mat(s < 0 ? '#4B7CE2' : '#E39A45', { roughness: 0.5 })
    const bx = s * X39.box
    scene.add(box(FW + 0.05, 0.012, FH + 0.05, fM, [bx, DT + 0.006, PZ]))
    for (const q of [-1, 1]) scene.add(flat(box(0.014, 0.034, FH + 0.05, fM, [bx + q * (FW / 2 + 0.02), DT + 0.017, PZ], 0.004)), flat(box(FW + 0.05, 0.034, 0.014, fM, [bx, DT + 0.017, PZ + q * (FH / 2 + 0.02)], 0.004)))
    scene.add(flat(box(FW, 0.018, FH, mat('#F1F4FA', { roughness: 0.6 }), [bx, DT + 0.021, PZ])))
    page(trayC(s), s < 0 ? 0 : 16)
    /* the printer, on a cabinet against the back wall: the same form comes out of each */
    const px = s * 1.62
    scene.add(flat(box(0.62, 1.02, 0.5, mat(deskC, { roughness: 0.6 }), [px, 0.51, -1.62], 0.012)))
    const pB = mat('#F4F6FB', { roughness: 0.4 })
    scene.add(flat(box(0.52, 0.2, 0.36, pB, [px, 1.12, -1.6], 0.025)), flat(box(0.4, 0.025, 0.08, mat('#2C3A66', { roughness: 0.5 }), [px, 1.215, -1.56], 0.006)), flat(box(0.36, 0.07, 0.01, mat('#2C3A66', { roughness: 0.5 }), [px, 1.09, -1.417], 0.006)))
    const led = glowM('#22C55E', '#7FE0A5')
    led.emissiveIntensity = 0.8
    scene.add(flat(box(0.05, 0.02, 0.01, led, [px + 0.19, 1.17, -1.417], 0.004)))
    const out = formSheet(0.32)
    out.g.position.set(px, 1.36, -1.57)
    out.g.rotation.x = -0.12
    scene.add(out.g)
    /* what this office is for */
    scene.add(picture(glyphTex(sign, '#2D63FB', '#FFFFFF', '#2D63FB'), 0.32, 0.32, [s * 0.36, 1.72, -1.9]))
    return { pad, page }
  }
  const { pad: padA, page } = office(-1, '#5E7FC9', '#7C99DA', 'product')
  const { pad: padB } = office(1, '#B07C48', '#C99560', 'order')
  /* where the first office's sheets land: the last one that came is still there, the next is laid on it */
  scene.add(flat(box(FW + 0.04, 0.008, FH + 0.04, mat('#B9C6DE', { roughness: 0.7 }), [X39.mat, DT + 0.004, PZ], 0.003)))
  page(matC, 16)
  const loose = formSheet() // the sheet that travels
  const mineB = formSheet() // the second clerk's finished sheet, on its way to the tray
  for (const f of [loose, mineB]) {
    f.paint(16)
    f.g.quaternion.copy(qPage)
    scene.add(f.g)
  }

  const penOf = (col: string) => {
    const g = new THREE.Group()
    g.add(cyl(0.011, 0.011, 0.17, mat(col, { roughness: 0.4 }), [0, 0.125, 0], 14), cyl(0.011, 0.002, 0.04, mat('#F2D9B0', { roughness: 0.5 }), [0, 0.02, 0], 14))
    /* over the hand that holds it (the hands are drawn after the scene); lying on the desk it is an ordinary thing,
       and a page carried over it hides it */
    g.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined
      if (m) m.transparent = true
      o.renderOrder = 8
    })
    g.userData.held = (on: boolean) =>
      g.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | undefined
        if (m) m.depthTest = !on
      })
    scene.add(flat(g))
    return g
  }
  const penA = penOf('#1F2E63')
  const penB = penOf('#C2410C')

  const ka = body(who(CAST_PRESETS.ananya, { name: 'First clerk', hair: { style: 'bob' }, outfit: { top: 'blouse', topColor: '#14A08F', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', earrings: true } }), [-X39.man, -0.18, Z39], 1.68)
  const kb = body(who(CAST_PRESETS.dev, { name: 'Second clerk', outfit: { top: 'shirtTie', topColor: '#E9EEF9', bottom: 'trousers', bottomColor: '#1F2A4A', shoeColor: '#1A1A22', accentColor: '#C8462F' }, accessories: { glasses: 'none', watch: false } }), [X39.man, -0.22, Z39], 1.74)

  const onBoard = (s: number, i: number, u: number, out: THREE.Vector3) => fieldPt(i, u, out).applyQuaternion(qPage).add(boardC(s))
  const gapP = P(0, GY0 + 0.075, -0.8)
  /** the hand is up and back from the pen's tip, on the writer's side; the pen runs from the tip into the hand */
  const PEN = P(0.05, 0.085, -0.03)
  const pt = new THREE.Vector3()
  const writeAt = (c: number, s: number, t0: number, step: number, out: THREE.Vector3) => {
    const i = Math.min(3, Math.max(0, Math.floor((c - t0) / step)))
    const u = clamp01((c - t0 - i * step) / (step * 0.72))
    onBoard(s, i, u, out)
    if (i < 3) {
      const v = (c - t0 - i * step - step * 0.72) / (step * 0.28)
      if (v > 0) out.lerp(onBoard(s, i + 1, 0, new THREE.Vector3()), sm(v)).add(P(0, 0.02 * Math.sin(Math.PI * clamp01(v)), 0))
    }
    return out
  }
  const penHand = (c: number, s: number, t0: number, step: number) => writeAt(c, s, t0, step, pt).add(PEN)

  /* a sheet is carried by the corner nearest its clerk; hand and sheet follow one path, so neither slips on the other.
     Going up it rises first, coming down it is lowered last, so it is clear of the sill */
  const GRIP = P(0.16, 0.012, -0.19)
  const gripAt = (at: THREE.Vector3, side: number) => at.clone().add(P(side * GRIP.x, GRIP.y, GRIP.z))
  const UP = (k: number) => sm(k / 0.6)
  const DOWN = (k: number) => sm((k - 0.5) / 0.5)
  const ARC = (h: number) => (k: number) => h * Math.sin(Math.PI * sm(k))
  const along = (c: number, t0: number, t1: number, A: THREE.Vector3, B: THREE.Vector3, y: (k: number) => number, out: THREE.Vector3) => {
    const k = clamp01((c - t0) / (t1 - t0))
    out.lerpVectors(A, B, sm(k))
    out.y = lerp(A.y, B.y, y(k))
    return out
  }
  const padTopA = boardC(-1).add(P(0, 0.004, 0))
  const padTopB = boardC(1).add(P(0, 0.004, 0))
  const matTop = matC.clone().add(P(0, 0.004, 0))
  const trayTop = trayC(1).add(P(0, 0.004, 0))
  const liftB = ARC(0.13)

  /* ---- the first clerk: one hand steadies the pad, the one on the hatch's side writes and passes */
  const restPenA = P(-0.625, DT + 0.014, -0.34)
  const aEnd = T39.a0 + 4 * T39.aStep - 0.1
  const reachA = (q: THREE.Vector3, side: 'L' | 'R' = 'R', mode: ArmMode = 'side') => reachAt(ka, -X39.man, side, q, camera, mode)
  const holdPenA = restPenA.clone().add(PEN)
  const edgeA = gripAt(padTopA, -1)
  const gapA = gripAt(gapP, -1)
  const aR = (c: number): Arm => {
    if (c >= T39.a0 && c <= aEnd) return reachA(penHand(c, -1, T39.a0, T39.aStep))
    return handKeys(c < T39.a0 ? c + L39 : c, ka, -X39.man, 'R', [[aEnd, penHand(aEnd, -1, T39.a0, T39.aStep).clone()], [T39.put - 0.08, holdPenA], [T39.lift, edgeA], [T39.gap, gapA, 'high', UP], [T39.take, gapA, 'high'], [3.4, holdPenA], [L39 - 0.3, holdPenA], [L39 + T39.a0, writeAt(T39.a0, -1, T39.a0, T39.aStep, pt).add(PEN).clone()]], camera, 'side')
  }
  const steadyA = reachA(boardC(-1).add(P(-FW / 2 - 0.005, 0.02, -0.12)), 'L')
  const aPose = (p: Pose, c: number) => {
    setArms(p, steadyA, aR(c))
    grip(p, 'L', 0.25)
    grip(p, 'R', 0.7)
    lookAt(p, 0.05, 1, 0.9)
    lookAt(p, 0.75, hold(c, 2.05, 2.35, 6.8, 7.2), 0.2)
    to(p, 'headNod', 0.45, hold(c, 5.35, 5.5, 5.52, 5.7))
  }
  /* ---- the second clerk: the hand on the hatch's side takes the sheet, then steadies his pad; the other writes and files */
  const reachB = (q: THREE.Vector3, side: 'L' | 'R', mode: ArmMode = 'side') => reachAt(kb, X39.man, side, q, camera, mode)
  const restPenB = P(1.165, DT + 0.014, -0.34)
  const holdPenB = restPenB.clone().add(PEN)
  const bEnd = T39.b0 + 4 * T39.bStep - 0.12
  const gapB = gripAt(gapP, 1)
  const matB = gripAt(matTop, 1)
  const steadyB = boardC(1).add(P(-FW / 2 - 0.005, 0.02, -0.12))
  const edgeB = gripAt(padTopB, 1)
  const trayB = gripAt(trayTop, 1)
  const bL = (c: number): Arm => handKeys(c, kb, X39.man, 'L', [[2.1, steadyB], [T39.gap, gapB, 'high', UP], [T39.take, gapB, 'high'], [T39.hold, matB, , DOWN], [T39.hold + 0.06, matB], [3.95, steadyB]], camera, 'side')
  const bR = (c: number): Arm => {
    if (c >= T39.b0 && c <= bEnd) return reachB(penHand(c, 1, T39.b0, T39.bStep), 'R')
    return handKeys(c, kb, X39.man, 'R', [[3.2, holdPenB], [T39.b0, writeAt(T39.b0, 1, T39.b0, T39.bStep, pt).add(PEN).clone()], [bEnd, penHand(bEnd, 1, T39.b0, T39.bStep).clone()], [5.7, holdPenB], [5.78, holdPenB], [T39.grab, edgeB], [T39.file, trayB, , sm, liftB], [T39.file + 0.08, trayB], [7.4, holdPenB]], camera, 'side')
  }
  const bPose = (p: Pose, c: number) => {
    setArms(p, bL(c), bR(c))
    grip(p, 'L', hold(c, 2.6, 2.75, T39.hold, T39.hold + 0.2) * 0.5 + 0.25)
    grip(p, 'R', 0.7)
    lookAt(p, -0.75, 1, 0.1)
    lookAt(p, -0.6, hold(c, 2.95, 3.25, 3.5, 3.6), 0.6)
    /* the eyes go from the sheet that came to his own, field by field */
    for (let i = 0; i < 4; i++) {
      const t0 = T39.b0 + i * T39.bStep
      lookAt(p, 0, hold(c, t0 - 0.04, t0 + 0.06, t0 + T39.bStep * 0.62, t0 + T39.bStep * 0.8), 0.85)
      lookAt(p, -0.35, hold(c, t0 + T39.bStep * 0.62, t0 + T39.bStep * 0.8, t0 + T39.bStep * 0.9, t0 + T39.bStep), 0.75)
    }
    lookAt(p, -0.1, hold(c, bEnd, bEnd + 0.15, 6.1, 6.35), 0.8)
    lookAt(p, 0.5, hold(c, 6.1, 6.35, 7.0, 7.35), 0.7)
  }
  const HB = devHold(HOLD39)
  const first = person({ config: ka.cfg, seed: 3911, faces: [[0, 'thinking'], [1.9, 'happy'], [3.4, 'listening'], [5.3, 'proud'], [7.1, 'neutral']], pose: aPose, loop: L39, height: ka.h, frames: F39, redraw, holdT: HB, wide: 90 })
  const second = person({ config: kb.cfg, seed: 3912, faces: [[0, 'neutral'], [2.1, 'happy'], [3.5, 'thinking'], [5.4, 'proud'], [7.2, 'neutral']], pose: bPose, loop: L39, height: kb.h, frames: F39, redraw, holdT: HB, wide: 90 })
  first.object.position.copy(ka.root)
  second.object.position.copy(kb.root)
  scene.add(first.object, second.object)
  const fA = frontArms(scene, first, ka, camera, 't39a', 0.75, false, true, 90)
  const fB = frontArms(scene, second, kb, camera, 't39b', 0.75, false, false, 90)
  const clk = slideClock('t39', scene, HB, [first, second])
  const a = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  /* lying on the desk between the pages, its point towards us */
  const flatPen = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.02, 0, 0))
  /** the pen: `held`, its tip hangs under the hand; `up_` 0..1 how far it has been picked up from lying on the desk */
  const setPen = (g: THREE.Object3D, held: number, up_: number, who_: Body, side: 'L' | 'R', arm: Arm, rest: THREE.Vector3) => {
    ;(g.userData.held as (on: boolean) => void)(held > 0)
    if (held) {
      handWorld(side, who_.sh, arm, who_.h, who_.root, camera, a, 0)
      atDepth(a, camera, lerp(rest.z, PZ, up_) + PEN.z, g.position).sub(PEN)
      g.position.lerpVectors(rest, g.position, up_)
    } else g.position.copy(rest)
    g.quaternion.setFromUnitVectors(up, a.copy(PEN).normalize()).slerp(flatPen, 1 - (held ? up_ : 0))
  }
  return (t: number) => {
    const c = mod(clk.time(t), L39)
    const cq = frameT(c, L39, F39)
    first.update(c, camera)
    second.update(c, camera)
    const ar = aR(cq)
    const bl = bL(cq)
    const br = bR(cq)
    /* the hands are over the desks the whole loop: forearms and hands are drawn again in front of them */
    fA(steadyA, ar, 26, 26)
    fB(bl, br, 26, 26)
    /* pens: each in the hand that writes (its tip under the hand), else on the desk */
    setPen(penA, cq > L39 - 0.3 || cq < T39.put - 0.08 ? 1 : 0, cq > L39 - 0.3 ? seg(cq, L39 - 0.3, L39 - 0.12) : 1 - seg(cq, T39.put - 0.24, T39.put - 0.08), ka, 'R', ar, restPenA)
    setPen(penB, cq > 3.2 && cq < 5.7 ? 1 : 0, Math.min(seg(cq, 3.2, 3.38), 1 - seg(cq, 5.54, 5.7)), kb, 'R', br, restPenB)
    /* the first pad: filled, then its top sheet leaves and the same blank is under it */
    padA.paint(cq < T39.lift ? written(cq, T39.a0, T39.aStep) : 0)
    /* the sheet that travels: the first pad, the hatch, the second desk */
    loose.g.visible = cq >= T39.lift && cq < T39.hold
    if (cq < T39.take) along(cq, T39.lift, T39.gap, padTopA, gapP, UP, loose.g.position)
    else along(cq, T39.take, T39.hold, gapP, matTop, DOWN, loose.g.position)
    /* the second clerk's own sheet: his pad, his tray */
    padB.paint(cq < T39.grab ? written(cq, T39.b0, T39.bStep) : 0)
    mineB.g.visible = cq >= T39.grab && cq < T39.file
    along(cq, T39.grab, T39.file, padTopB, trayTop, sm, mineB.g.position)
    mineB.g.position.y += liftB(clamp01((cq - T39.grab) / (T39.file - T39.grab)))
  }
}

/** the class a service keeps: a panel with four coloured names and four slots; `fill` lights slot i */
function classCard(scene: THREE.Object3D, w: number, pos: V3, frame: string) {
  const g = new THREE.Group()
  const h = w * 1.0
  g.add(box(w + 0.03, h + 0.03, 0.03, mat(frame, { roughness: 0.45 }), [0, 0, -0.01], 0.02), box(w, h, 0.034, mat('#FFFFFF', { roughness: 0.45, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.2 }), [0, 0, -0.004], 0.016))
  const off = new THREE.Color('#DCE5F6')
  const row = h / 4.35
  const vals = FIELDS.map((col, i) => {
    const y = h / 2 - row * (0.68 + i)
    g.add(box(w * 0.32, row * 0.62, 0.012, mat(col, { roughness: 0.4, emissive: new THREE.Color(col), emissiveIntensity: 0.12 }), [-w * 0.29, y, 0.016], 0.005))
    const m = mat('#DCE5F6', { roughness: 0.4, emissive: new THREE.Color(col), emissiveIntensity: 0 })
    const o = box(w * 0.5, row * 0.62, 0.014, m, [w * 0.185, y, 0.016], 0.006)
    g.add(o)
    return { m, o, on: new THREE.Color(col).lerp(new THREE.Color('#FFFFFF'), 0.12) }
  })
  g.position.set(...pos)
  flat(g)
  scene.add(g)
  return {
    g,
    fill: (i: number, k: number, flash = 0) => {
      vals[i].m.color.lerpColors(off, vals[i].on, k)
      vals[i].m.emissiveIntensity = 0.12 * k + 0.6 * flash
      vals[i].o.scale.setScalar(1 + 0.1 * flash)
    },
  }
}

function setupT39Concept(kit: StageKit): Update {
  const { scene } = kit
  plainRoom(kit)
  const BX = 1.12
  const BW = 0.86
  const BH = 1.86
  const D = 0.5
  const fz = BZ + D / 2
  const CW = 0.66
  const CY = 0.56
  const block = (s: number, kind: Glyph) => {
    scene.add(box(BW + 0.1, 0.07, D + 0.1, mat('#AEBFE4', { roughness: 0.6 }), [s * BX, 0.035, BZ], 0.015))
    scene.add(box(BW, BH - 0.07, D, mat('#CFDDFB', { roughness: 0.7, emissive: new THREE.Color('#CFDDFB'), emissiveIntensity: 0.22 }), [s * BX, 0.07 + (BH - 0.07) / 2, BZ], 0.05))
    return { on: face(scene, kind, 0.5, [s * BX, 1.42, fz + 0.004]), card: classCard(scene, CW, [s * BX, CY, fz + 0.03], '#5B7FD6') }
  }
  const product = block(-1, 'product')
  const order = block(1, 'order')
  link(scene, -BX + BW / 2, BX - BW / 2, 0.3)
  const data = classCard(scene, 0.54, [0, 0, 0], '#FF8A3D')
  for (let i = 0; i < 4; i++) data.fill(i, 1)
  const Z = fz + 0.12
  const from = P(-BX, CY, Z)
  const mid = P(0, 1.02, Z)
  const near = P(0.24, CY + 0.12, Z)
  const p = new THREE.Vector3()
  const clk = slideClock('t39', scene, devHold(HOLD39), [])
  return (t: number) => {
    const c = mod(clk.time(t), L39)
    product.on(hold(c, 0.1, 0.35, 2.5, 2.8))
    order.on(hold(c, 3.1, 3.4, 5.9, 6.3))
    const clearA = seg(c, T39.lift + 0.1, T39.lift + 0.4)
    const clearB = seg(c, 6.05, 6.5)
    for (let i = 0; i < 4; i++) {
      const u = c - (T39.a0 + i * T39.aStep)
      product.card.fill(i, seg(u, 0, 0.2) * (1 - clearA), hold(u, 0, 0.1, 0.16, 0.36))
      const v = c - (T39.b0 + i * T39.bStep)
      order.card.fill(i, seg(v, 0, 0.2) * (1 - clearB), hold(v, 0, 0.1, 0.16, 0.36))
      data.fill(i, 1, 0.8 * hold(v, -0.08, 0, 0.14, 0.34))
    }
    /* the data leaves product's copy and stops beside order's; when order has it, it is gone */
    const k = hold(c, T39.lift - 0.12, T39.lift + 0.1, 5.75, 6.05)
    data.g.visible = k > 0.02
    if (!data.g.visible) return
    const u = clamp01((c - T39.lift) / (T39.hold - T39.lift))
    if (u < 0.55) p.lerpVectors(from, mid, sm(u / 0.55))
    else p.lerpVectors(mid, near, sm((u - 0.55) / 0.45))
    p.y += 0.01 * Math.sin(c * 5) * seg(u, 0.9, 1)
    data.g.position.copy(p)
    data.g.scale.setScalar(k)
  }
}
/* ------------------------------------------------------------------ exports */

type Fig = { step?: number }
const card = (k: string, id: string, setup: (k: StageKit) => Update, holdT: number) => {
  const F = ({ step = 0 }: Fig) => (
    <div data-k={k} style={{ width: W, height: H }}>
      <ClockCard id={id} w={W} h={H}>
        <ThreeStage w={W} h={H} step={step} holdT={holdT} setup={setup} />
      </ClockCard>
    </div>
  )
  return F as unknown as (p: Record<string, unknown>) => ReactNode
}


export const figures: Record<string, (p: Record<string, unknown>) => ReactNode> = {
  T03Everyday: card('t03-waiter-asks-kitchen', 't03', setupT03Everyday, devHold(HOLD03)),
  T03Concept: card('t03-order-asks-product', 't03', setupT03Concept, devHold(HOLD03)),
  T11Everyday: card('t11-dialling-by-hand', 't11', setupT11Everyday, devHold(HOLD11)),
  T11Concept: card('t11-address-every-call', 't11', setupT11Concept, devHold(HOLD11)),
  T39Everyday: card('t39-two-offices', 't39', setupT39Everyday, devHold(HOLD39)),
  T39Concept: card('t39-two-copies', 't39', setupT39Concept, devHold(HOLD39)),
}
export const css = ''
