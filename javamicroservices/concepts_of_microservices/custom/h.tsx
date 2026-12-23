/**
 * Java Microservices, Concepts of Microservices: the three 3D analogy pairs.
 *   T05-AN  T05Everyday / T05Concept   a one-person restaurant / one block that does every feature
 *   T13-AN  T13Everyday / T13Concept   a restaurant with a team / small services that pass messages
 *   T21-AN  T21Everyday / T21Concept   a file asked for at another department / a service asking for data
 * Helpers carried from Eclipse & MySQL Setup custom/h.tsx. No text on any card.
 * `figures` is what custom/index.tsx reads; `?still&ht=<seconds>` holds any loop time.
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

/* role clothing, rig body frame 400 x 600 (head-local for the hats: skull centre 0,0) */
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
type ArmMode = 'low' | 'out' | 'straight' | 'side'
/** the arm that puts this hand on world point k: 'low' the lower elbow, 'out' the elbow out at the side, 'straight' the
 *  least bend (a reach) */
function armAt(b: Body, side: 'L' | 'R', k: THREE.Vector3, camera: THREE.Camera, mode: ArmMode = 'low', twist = 0): Arm {
  const p = worldToRig(k, b.root, b.h, camera)
  const q = { x: p.x - twist, y: p.y }
  const a = ik2(side, b.sh, q, false)
  const d = ik2(side, b.sh, q, true)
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
 */
function frontArms(scene: THREE.Scene, sp: Sprite, b: Body, camera: THREE.Camera, key: string, d: number, depth = true) {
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
  frontM.customProgramCacheKey = () => 's2jh-front-' + key
  /* off: the hands are drawn over a worktop they rest on (a sprite stands behind the counter, its hands' depth is its own) */
  frontM.depthTest = depth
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

/* ================================================================== S23 shared: role clothing, tools */


/* ================================================================== S23 shared */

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
/** a hand's world point, keyed: [time, point] pairs eased one into the next (held before the first and after the last) */
function track(c: number, keys: [number, THREE.Vector3][], out: THREE.Vector3) {
  if (c <= keys[0][0]) return out.copy(keys[0][1])
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, pa] = keys[i]
    const [b, pb] = keys[i + 1]
    if (c <= b) return out.lerpVectors(pa, pb, sm((c - a) / Math.max(1e-6, b - a)))
  }
  return out.copy(keys[keys.length - 1][1])
}
const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
/** a hand flat under a plate (a waiter's carry) */
function palmUp(p: Pose, side: 'L' | 'R', w: number) {
  for (const k of [1, 2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 0.15, w)
  to(p, `t${side}` as keyof Pose, 0.3, w)
  to(p, `spread${side}` as keyof Pose, 0.35, w)
  to(p, `palm${side}` as keyof Pose, 0.85, w)
}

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

/* ================================================================== the restaurant both T05 and T13 stand in */

const CAMR: V3 = [0.06, 1.5, 4.55]
const ATR: V3 = [0.06, 1.0, -0.7]
const FOVR = 34
/** the restaurant is a little wider: clear wall between every two people */
const CAMK: V3 = [0.17, 1.5, 4.55]
const ATK: V3 = [0.17, 1.05, -0.7]
const FOVK = 37.2
const PZR = -1.0 // everybody who works here walks and stands on this line, behind the counter
const CTR = 0.9
const CZR = -0.5
const TTR = 0.74
/** left to right: the diner's table, where the order is taken, the counter's near end, the stove, the till */
const XR = { diner: -1.34, table: -1.27, order: -0.65, end: -0.04, cook: 0.42, pan: 0.81, bill: 1.52, till: 1.89 }
const TABLE_PLATE = P(-1.04, TTR + 0.002, -0.42)
const PAN = P(XR.pan, CTR + 0.095, CZR)
const SPOON = P(XR.pan + 0.05, CTR + 0.25, CZR + 0.02)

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
const reachAt = (b: Body, x: number, side: 'L' | 'R', k: THREE.Vector3, camera: THREE.Camera, mode: ArmMode = 'side') => armAt({ ...b, root: P(x, 0, b.root.z) }, side, k, camera, mode)

/** an arm that follows its hand: the hand is keyed through points (each with its own elbow, if given) and the arm is solved
 *  for every moment with one bend, eased to the bend of the next key, so the elbow never jumps from one side to the other */
const _hk = new THREE.Vector3()
type HandKey = [number, THREE.Vector3, ArmMode?]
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
  const solve = (p: THREE.Vector3) => ik2(side, b.sh, worldToRig(p, P(x, 0, b.root.z), b.h, camera), down)
  const a0 = solve(A[1])
  const z0 = solve(B[1])
  const m = solve(_hk.lerpVectors(A[1], B[1], k))
  return { s: m.s + turn(a0.s, a.s) * (1 - k) + turn(z0.s, z.s) * k, e: m.e + turn(a0.e, a.e) * (1 - k) + turn(z0.e, z.e) * k }
}
/** a point on a standing person (rig frame) as a world point */
const onBody = (b: Body, x: number, p: Pt, camera: THREE.Camera) => rigToWorld(p, b.h, P(x, 0, b.root.z), camera, new THREE.Vector3())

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
  const p = rigToWorld(handPt(side, b.sh, a), b.h, P(x, 0, b.root.z), camera, _hk)
  return atDepth(p, camera, CZR - 0.05, _hk).y > top - 0.03 ? a : null
}

function plateOf() {
  const g = new THREE.Group()
  g.add(cyl(0.14, 0.1, 0.02, mat('#FFFFFF', { roughness: 0.3 }), [0, 0.01, 0], 32))
  const food = new THREE.Group()
  const mound = sphere(0.075, mat('#F2C23D', { roughness: 0.6 }), [0, 0.03, 0])
  mound.scale.set(1, 0.5, 1)
  food.add(mound)
  food.add(sphere(0.026, mat('#E0463A', { roughness: 0.5 }), [0.04, 0.055, 0.02]))
  food.add(sphere(0.02, mat('#3E9E4E', { roughness: 0.5 }), [-0.04, 0.055, 0.02]))
  g.add(food)
  flat(g)
  return { g, food }
}
/** a sheet with written lines (an order slip, a pad) */
function sheet(w: number, h: number, lines = 3, paper = '#FFFFFF') {
  const g = new THREE.Group()
  g.add(box(w, h, 0.008, mat(paper, { roughness: 0.6, emissive: new THREE.Color(paper), emissiveIntensity: 0.15 }), [0, 0, 0], 0.003))
  for (let k = 0; k < lines; k++) g.add(box(w * 0.62, 0.006, 0.002, mat('#5B77C2'), [0, h * 0.24 - k * h * 0.22, 0.006]))
  return flat(g)
}

function restaurant(kit: StageKit) {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#F3EDE4')
  setCam(camera, CAMK, ATK, FOVK)
  lights(scene, [0.1, 1.0, -0.7], 1.9, 5)
  room(scene, { wall: '#F6EFE6', floor: tileTex('#D9C2A3', '#C7AE8C', 2, [9, 6]), trim: '#B98B5C', wallZ: -1.95, glow: 0.25 })
  /* the kitchen wall behind the stove and the till: tiles and a hood; a framed plate over the diner's table */
  scene.add(flat(box(3, 1.35, 0.02, mat('#ffffff', { map: tileTex('#FFFFFF', '#D6E0EE', 4, [12, 5]), roughness: 0.4 }), [1.45, 1.35, -1.93])))
  scene.add(flat(box(3, 0.03, 0.05, mat('#B98B5C', { roughness: 0.5 }), [1.45, 2.03, -1.92])))
  const hood = mat('#C9D1DE', { metalness: 0.5, roughness: 0.35 })
  scene.add(flat(box(0.9, 0.12, 0.4, hood, [XR.pan, 2.0, -1.72], 0.01)), flat(box(0.36, 0.7, 0.26, hood, [XR.pan, 2.4, -1.78], 0.01)))
  scene.add(flat(box(0.42, 0.42, 0.03, mat('#B98B5C', { roughness: 0.5 }), [-1.0, 1.72, -1.92], 0.01)), flat(box(0.36, 0.36, 0.01, mat('#FFF9EF'), [-1.0, 1.72, -1.9])))
  const pic = cyl(0.12, 0.12, 0.01, mat('#2D63FB', { roughness: 0.5 }), [-1.0, 1.72, -1.89], 32)
  const pic2 = cyl(0.08, 0.08, 0.01, mat('#FFFFFF', { roughness: 0.5 }), [-1.0, 1.72, -1.884], 32)
  pic.rotation.x = pic2.rotation.x = Math.PI / 2
  scene.add(flat(pic), flat(pic2))
  /* the diner's table: a round top, a long cloth, a chair back */
  scene.add(cyl(0.4, 0.4, 0.03, mat('#FFFFFF', { roughness: 0.6 }), [XR.table, TTR - 0.015, CZR], 40))
  scene.add(cyl(0.4, 0.42, TTR - 0.03, mat('#F8F4EC', { roughness: 0.8 }), [XR.table, (TTR - 0.03) / 2, CZR], 40))
  scene.add(flat(cyl(0.425, 0.425, 0.05, mat('#2D63FB', { roughness: 0.6 }), [XR.table, 0.05, CZR], 40)))
  scene.add(box(0.46, 0.5, 0.05, mat('#9C6B43', { roughness: 0.6 }), [XR.diner, 0.88, -1.0], 0.02))
  scene.add(cyl(0.03, 0.03, 0.12, mat('#CFE0FF', { roughness: 0.2, transparent: true, opacity: 0.75 }), [XR.table - 0.1, TTR + 0.06, -0.3], 16))
  /* one counter: the stove in its middle, the till at its far end */
  const cw = 2.6
  const cx = -0.22 + cw / 2
  scene.add(box(cw, 0.05, 0.64, mat('#F4F1EA', { roughness: 0.35 }), [cx, CTR - 0.025, CZR], 0.01))
  scene.add(box(cw - 0.06, CTR - 0.06, 0.56, mat('#3E6FD8', { roughness: 0.55 }), [cx, (CTR - 0.06) / 2, CZR], 0.01))
  for (let i = 0; i < 3; i++) scene.add(flat(box(0.76, 0.58, 0.012, mat('#4B7CE2', { roughness: 0.5 }), [0.23 + i * 0.82, 0.42, CZR + 0.285], 0.01)))
  scene.add(box(0.46, 0.03, 0.42, mat('#1E2433', { roughness: 0.25, metalness: 0.3 }), [XR.pan, CTR + 0.015, CZR], 0.01))
  const ringM = glowM('#FF6A2B', '#4A2A22')
  const ring = mesh(new THREE.TorusGeometry(0.11, 0.012, 10, 40), ringM, [XR.pan, CTR + 0.032, CZR])
  ring.rotation.x = -Math.PI / 2
  scene.add(ring)
  const panM = mat('#3A4254', { metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide })
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.07, 36, 1, true), panM)
  pan.position.set(XR.pan, CTR + 0.07, CZR)
  scene.add(pan, cyl(0.13, 0.13, 0.008, panM, [XR.pan, CTR + 0.038, CZR], 36))
  scene.add(cyl(0.135, 0.135, 0.012, mat('#F2B52E', { roughness: 0.5 }), [XR.pan, CTR + 0.085, CZR], 36))
  const steamM = new THREE.MeshBasicMaterial({ map: haloTex('rgba(255,255,255,0.95)'), transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })
  const steam = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), steamM.clone())
    m.renderOrder = 8
    scene.add(m)
    return m
  })
  const spoon = new THREE.Group()
  const woodM = mat('#B9874E', { roughness: 0.55 })
  spoon.add(cyl(0.009, 0.009, 0.3, woodM, [0, 0.15, 0], 10))
  const sb = sphere(0.03, woodM, [0, 0, 0])
  sb.scale.set(1, 0.5, 1.3)
  spoon.add(sb)
  scene.add(spoon)
  const up = new THREE.Vector3(0, 1, 0)
  const base = new THREE.Vector3()
  const dir = new THREE.Vector3()
  /** the stove at loop time `s`: flame, steam (0..1), the spoon's grip point and how far its bowl is out of the pan */
  const stove = (s: number, busy: number, tip: THREE.Vector3, out: number, bowl: THREE.Vector3) => {
    ringM.emissiveIntensity = 0.5 + busy * (0.9 + 0.25 * Math.sin(s * 9))
    base.set(lerp(PAN.x, tip.x, 0.25), PAN.y + 0.005, lerp(PAN.z, tip.z, 0.25)).lerp(bowl, out)
    dir.copy(tip).sub(base)
    if (dir.length() < 0.05) dir.set(0.1, 1, 0)
    spoon.position.copy(base)
    spoon.quaternion.setFromUnitVectors(up, dir.normalize())
    steam.forEach((m, i) => {
      const ph = mod(s / 1.5 + i / 3, 1)
      m.position.set(XR.pan - 0.05 + i * 0.05, CTR + 0.14 + ph * 0.36, CZR - 0.02)
      m.scale.setScalar(0.6 + ph * 0.9)
      ;(m.material as THREE.MeshBasicMaterial).opacity = (0.15 + 0.85 * busy) * 0.7 * Math.sin(ph * Math.PI)
      m.quaternion.copy(camera.quaternion)
    })
  }
  /* the till: turned towards the person at it, so its keys and its drawer are seen from the side */
  const till = new THREE.Group()
  const tM = mat('#2C3A66', { roughness: 0.45 })
  till.add(box(0.36, 0.11, 0.34, tM, [0, 0.055, 0], 0.015))
  const deck = box(0.34, 0.09, 0.26, mat('#40528C', { roughness: 0.45 }), [0, 0.15, -0.02], 0.02)
  deck.rotation.x = 0.42
  till.add(deck)
  const keyM = [0, 1, 2].map((r) => [0, 1, 2].map((q) => glowM('#FF8A3D', r === 2 && q === 2 ? '#FF8A3D' : '#F2F6FF', { roughness: 0.4 })))
  keyM.forEach((row, r) => row.forEach((m, q) => {
    const k = box(0.055, 0.02, 0.042, m, [-0.08 + q * 0.08, 0.215 - r * 0.027, -0.05 + r * 0.06], 0.006)
    k.rotation.x = 0.42
    till.add(k)
  }))
  till.add(box(0.03, 0.12, 0.03, tM, [0, 0.27, -0.13]), box(0.26, 0.13, 0.03, tM, [0, 0.36, -0.13], 0.012))
  const scrM = glowM('#8FF0B8', '#1B3A3A', { roughness: 0.3 })
  till.add(box(0.21, 0.085, 0.006, scrM, [0, 0.36, -0.113]))
  const drawer = new THREE.Group()
  drawer.add(box(0.31, 0.075, 0.3, mat('#53669F', { roughness: 0.45 }), [0, 0.05, 0], 0.008))
  drawer.add(box(0.27, 0.01, 0.24, mat('#1E2850'), [0, 0.088, 0]))
  for (let i = 0; i < 3; i++) drawer.add(box(0.07, 0.012, 0.16, mat(['#8BD6A4', '#F2C86B', '#A9C0F6'][i], { roughness: 0.6 }), [-0.085 + i * 0.085, 0.096, 0.02], 0.004))
  till.add(drawer)
  till.position.set(XR.till, CTR, CZR - 0.02)
  till.rotation.y = -0.75
  flat(till)
  scene.add(till)
  const bill = sheet(0.09, 0.17, 4, '#FFE9A8')
  scene.add(bill)
  const billAt = P(XR.till - 0.05, CTR + 0.43, CZR - 0.08)
  /** `tap`: which key is down (0..), -1 none; `open` 0..1 drawer; `rise` 0..1 the printed bill; `out` its scale */
  const runTill = (tap: number, on: number, open: number, rise: number) => {
    keyM.forEach((row, r) => row.forEach((m, q) => (m.emissiveIntensity = tap === r * 3 + q ? 1.1 : 0)))
    scrM.emissiveIntensity = 0.25 + 0.75 * on
    drawer.position.z = 0.03 + 0.2 * open
    bill.visible = rise > 0.02
    bill.position.set(billAt.x, billAt.y + 0.06 * rise, billAt.z)
    bill.scale.set(1, Math.max(0.001, rise), 1)
    bill.rotation.y = -0.35
  }
  return { stove, runTill, billAt }
}
const KEYPAD = P(XR.till - 0.1, CTR + 0.24, CZR + 0.02)
/** the hand on the keys: small taps across the pad */
const tapPt = (c: number, out: THREE.Vector3) => out.set(KEYPAD.x + 0.035 * Math.sin(c * 7.3), KEYPAD.y + 0.03 * Math.abs(Math.sin(c * 11)), KEYPAD.z)
const tapKey = (c: number) => Math.floor(mod(c * 3.5, 9))
const stirPt = (c: number, a: number, b: number, turns: number, out: THREE.Vector3) => {
  const g = ((c - a) / (b - a)) * TAU * turns
  return out.set(SPOON.x + Math.sin(g) * 0.05, SPOON.y, SPOON.z - (1 - Math.cos(g)) * 0.04)
}

const DINER = () => body(who(CAST_PRESETS.arjun, { name: 'Diner', outfit: { top: 'shirt', topColor: '#D5D8EB', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', beard: 'short', belt: true } }), [XR.diner, -0.4, -0.86], 1.66)
/** the pad at the chest, the pen beside it, the apron pocket the pad lives in */
const padArm = (b: Body) => ik2('L', b.sh, { x: 152, y: 335 }, false)
const penArm = (b: Body) => ik2('R', b.sh, { x: 198, y: 322 }, false)
const pocketArm = (b: Body) => ik2('L', b.sh, { x: 182, y: 350 }, false)
const carryArm = (b: Body) => ik2('L', b.sh, { x: 100, y: 268 }, true)
/** the pad in the left hand; `k` 0 (away in the pocket) to 1 */
function setPad(pad: THREE.Object3D, k: number, b: Body, arm: Arm, root: THREE.Vector3, camera: THREE.Camera, tmp: THREE.Vector3) {
  pad.visible = k > 0.03
  if (!pad.visible) return
  handWorld('L', b.sh, arm, b.h, root, camera, tmp, 0.05)
  pad.position.set(tmp.x + 0.02, tmp.y + 0.045 * k, tmp.z)
  pad.scale.setScalar(Math.max(0.001, k))
  pad.quaternion.copy(camera.quaternion)
}

/* ================================================================== T05 · one person, every job / one block, every feature */

/*
 * TR 5: "A one-person restaurant does every job in one place. In the same way, a monolith does every feature in one
 * application, so one limit affects everything."
 *
 *   everyday: one owner, four jobs                          concept: one solid block, four features on its face
 *   0.1-1.1   takes the order at the table                  the client's request goes in; the order feature works
 *   1.3-2.1   hurries to the stove
 *   2.3-4.1   cooks and fills the plate                     the product feature works
 *   4.2-5.4   carries it back and serves                    the user feature answers; the response goes out
 *   5.6-6.7   hurries to the till (the diner is waiting)
 *   6.9-7.9   rings up the bill                             the payment feature works, then fails: all four go dark
 *   8.0-9.0   hurries back to the table                     the block recovers
 */
const L05 = 9
const F05 = 162
const HOLD05 = 3.0
const T05 = { order: 1.1, pocket: 1.35, a: [1.35, 2.15] as const, stir: [2.4, 3.6] as const, fill: [3.75, 4.05] as const, b: [4.25, 5.05] as const, set: [5.05, 5.35] as const, d: [5.65, 6.7] as const, keys: [6.95, 7.75] as const, e: [8.0, 8.95] as const }

function setupT05Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  const R = restaurant(kit)
  const ow = body(who(CAST_PRESETS.meera, { name: 'Owner', hair: { style: 'bun' }, outfit: { top: 'blouse', topColor: '#14B8A6', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', earrings: true, watch: false } }), [XR.order, 0, PZR], 1.7)
  const dn = DINER()
  const at = (c: number) => walkKeys(c, [[0, XR.order], [T05.a[0], XR.order], [T05.a[1], XR.cook], [T05.b[0], XR.cook], [T05.b[1], XR.order], [T05.d[0], XR.order], [T05.d[1], XR.bill], [T05.e[0], XR.bill], [T05.e[1], XR.order], [L05, XR.order]])
  const pad = padArm(ow)
  const pen = penArm(ow)
  const pocket = pocketArm(ow)
  const carry = carryArm(ow)
  const onCounterL = reachAt(ow, XR.cook, 'L', P(0.14, CTR + 0.04, CZR), camera)
  const plateWait = P(XR.end + 0.02, CTR + 0.002, CZR)
  const grabL = reachAt(ow, XR.cook, 'L', plateWait.clone().add(P(0.04, 0.03, 0)), camera)
  const byPan = P(XR.pan - 0.26, CTR + 0.13, CZR)
  const byPanL = reachAt(ow, XR.cook, 'L', byPan.clone().add(P(-0.05, 0, 0)), camera)
  const putL = reachAt(ow, XR.order, 'L', TABLE_PLATE.clone().add(P(0.06, 0.04, 0)), camera, 'straight')
  const tillL = reachAt(ow, XR.bill, 'L', P(XR.bill - 0.26, CTR + 0.03, CZR), camera)
  const hp = new THREE.Vector3()
  const over = P(XR.pan - 0.2, CTR + 0.35, CZR)
  const spoonHand = (c: number, out: THREE.Vector3) => {
    if (c >= T05.stir[0] && c < T05.stir[1]) return stirPt(c, T05.stir[0], T05.stir[1], 2, out)
    return track(c, [[T05.stir[1], SPOON], [T05.fill[0], over], [T05.fill[1] - 0.08, over], [T05.fill[1] + 0.1, SPOON]], out)
  }
  const spoonOut = (c: number) => hold(c, T05.stir[1], T05.stir[1] + 0.1, T05.fill[1] - 0.06, T05.fill[1] + 0.08)
  const spoonAt = (c: number): Arm => reachAt(ow, XR.cook, 'R', spoonHand(c, hp), camera, 'low')
  const holdsSpoon = (c: number) => c >= T05.stir[0] - 0.05 && c < T05.fill[1] + 0.1
  const aL = (c: number): Arm =>
    armKeys(c, [[T05.order, pad], [T05.pocket, pocket], [1.6, REST], [2.1, REST], [2.35, onCounterL], [3.1, onCounterL], [3.35, grabL], [3.65, byPanL], [T05.fill[1], byPanL], [T05.b[0], carry], [T05.set[0], carry], [T05.set[1], putL], [T05.set[1] + 0.06, putL], [T05.d[0], REST], [T05.d[1], REST], [T05.keys[0], tillL], [7.85, tillL], [T05.e[0] + 0.1, REST], [8.4, REST], [8.65, pocket], [8.95, pad]])
  const aR = (c: number): Arm => {
    if (holdsSpoon(c)) return spoonAt(c)
    if (c >= T05.keys[0] && c < T05.keys[1]) return reachAt(ow, XR.bill, 'R', tapPt(c, hp), camera, 'low')
    return armKeys(c, [[T05.order, pen], [T05.pocket, REST], [2.1, REST], [T05.stir[0] - 0.05, spoonAt(T05.stir[0])], [T05.fill[1] + 0.1, spoonAt(T05.fill[1] + 0.1)], [T05.b[0] + 0.15, REST], [T05.d[1], REST], [T05.keys[0], reachAt(ow, XR.bill, 'R', tapPt(T05.keys[0], hp), camera, 'low')], [T05.keys[1], reachAt(ow, XR.bill, 'R', tapPt(T05.keys[1], hp), camera, 'low')], [T05.e[0], REST], [8.65, REST], [8.95, pen]])
  }
  const carrying = (c: number) => c >= 3.35 && c < T05.set[1]
  const pose = (p: Pose, c: number) => {
    const m = at(c)
    const l = aL(c)
    const r = aR(c)
    setArms(p, l, r)
    const busyL = carrying(c) || c < T05.pocket + 0.1 || c > 8.3
    if (!busyL) swingArm(p, 'L', c, m.w)
    if (c < 8.4) swingArm(p, 'R', c, m.w)
    walkLegs(p, c, m.w, m.dir)
    grip(p, 'R', holdsSpoon(c) || c < T05.order + 0.1 ? 0.8 : 0.25)
    if (c >= T05.keys[0] - 0.1 && c < T05.keys[1]) pointHand(p, 1, 'R')
    if (carrying(c)) palmUp(p, 'L', 1)
    else grip(p, 'L', c < T05.pocket || c > 8.6 ? 0.8 : 0.25)
    if (c < T05.order) p.elbowR += 4 * Math.sin(c * 30) * hold(c, 0.25, 0.35, 0.95, 1.05)
    lookAt(p, -0.8, hold(c, -1, 0, 0.3, 0.45) + hold(c, 8.9, 8.95, 9.5, 9.6), 0.1)
    lookAt(p, -0.2, hold(c, 0.35, 0.5, 0.95, 1.15), 0.8)
    lookAt(p, 0.4, hold(c, 2.2, 2.4, 3.1, 3.25), 0.75)
    lookAt(p, -0.25, hold(c, 3.15, 3.3, 4.1, 4.3), 0.75)
    lookAt(p, -0.6, hold(c, T05.set[0], T05.set[0] + 0.15, T05.set[1] + 0.1, T05.d[0]), 0.6)
    lookAt(p, 0.55, hold(c, 6.75, 6.95, 7.75, 7.95), 0.6)
  }
  const dPose = (p: Pose, c: number) => {
    const talk = hold(c, 0.1, 0.3, 0.9, 1.15)
    /* waiting for the bill: a raised hand nobody is free to answer */
    const call = hold(c, 6.5, 6.8, 7.95, 8.25)
    const eat = hold(c, 5.55, 5.75, 6.3, 6.5)
    setArms(p, REST, mixArm(mixArm(REST, { s: 34, e: 58 }, talk), { s: 34, e: 236 }, call))
    openHand(p, Math.max(talk, call), 'R')
    lookAt(p, 0.75, 1 - eat, -0.1)
    lookAt(p, 0.35, eat, 0.8)
  }
  const HB = devHold(HOLD05)
  const owner = person({ config: ow.cfg, dress: cookDress, seed: 5101, faces: [[0, 'listening'], [1.3, 'worried'], [2.4, 'thinking'], [4.2, 'worried'], [5.1, 'happy'], [5.7, 'worried'], [6.9, 'thinking'], [7.95, 'worried'], [8.8, 'listening']], pose, loop: L05, height: ow.h, frames: F05, redraw, holdT: HB })
  const diner = person({ config: dn.cfg, seed: 5102, faces: [[0, 'happy'], [1.4, 'neutral'], [2.6, 'bored'], [4.9, 'surprised'], [5.4, 'happy'], [6.5, 'worried'], [8.4, 'happy']], pose: dPose, loop: L05, height: dn.h, frames: F05, redraw, holdT: HB, wide: 60 })
  diner.object.position.copy(dn.root)
  scene.add(owner.object, diner.object)
  const front = frontArms(scene, owner, ow, camera, 't05', 0.3, false)
  const slip = sheet(0.085, 0.12)
  scene.add(slip)
  const pl = plateOf()
  scene.add(pl.g)
  const clk = slideClock('t05', scene, HB, [owner, diner])
  const root = P(XR.order, 0, PZR)
  const hw = new THREE.Vector3()
  const tip = new THREE.Vector3()
  const bowl = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L05)
    const cq = frameT(c, L05, F05)
    const m = at(cq)
    root.set(m.x, bob(m.w, cq), PZR)
    owner.object.position.copy(root)
    ow.root.copy(root)
    owner.update(c, camera)
    diner.update(c, camera)
    const l = aL(cq)
    const r = aR(cq)
    const atStove = cq > 2.2 && cq < T05.b[0]
    const atTill = cq > 6.8 && cq < T05.e[0]
    front(overTop(ow, m.x, 'L', (atStove && cq < 3.35) || atTill ? l : null, camera, CTR), overTop(ow, m.x, 'R', atStove || atTill ? r : null, camera, CTR))
    setPad(slip, cq < T05.order ? 1 : cq < T05.pocket ? 1 - seg(cq, T05.order + 0.1, T05.pocket) : seg(cq, 8.65, 8.9), ow, l, root, camera, hw)
    /* the plate: waiting on the counter, held by the pan while it is filled, carried, on the table, cleared */
    let k = 1
    if (cq < 3.35) pl.g.position.copy(plateWait)
    else if (carrying(cq)) {
      handWorld('L', ow.sh, l, ow.h, root, camera, hw, 0)
      atDepth(hw, camera, cq < T05.set[0] ? lerp(CZR, -0.84, seg(cq, T05.fill[1], T05.b[0])) : lerp(-0.84, TABLE_PLATE.z, seg(cq, T05.set[0], T05.set[1])), pl.g.position)
      pl.g.position.y += 0.014
    } else {
      pl.g.position.copy(TABLE_PLATE)
      k = 1 - seg(cq, 8.3, 8.6)
    }
    if (cq < 0.3) k = seg(cq, 0, 0.3)
    pl.g.visible = k > 0.01
    pl.g.scale.setScalar(Math.max(0.001, k))
    const f = cq < 3.35 ? 0 : seg(cq, T05.fill[0], T05.fill[1]) * (1 - 0.45 * seg(cq, 5.8, 6.3))
    pl.food.visible = f > 0.01
    pl.food.scale.setScalar(Math.max(0.001, f))
    /* stove and till */
    if (holdsSpoon(cq)) {
      handWorld('R', ow.sh, r, ow.h, root, camera, hw, 0)
      atDepth(hw, camera, SPOON.z, tip)
    } else tip.copy(SPOON)
    bowl.copy(tip).add(P(-0.02, -0.22, 0))
    R.stove(c, 0.25 + 0.75 * hold(cq, 2.2, 2.5, 3.6, 4.2), tip, spoonOut(cq), bowl)
    const keys = cq >= T05.keys[0] && cq < T05.keys[1]
    R.runTill(keys ? tapKey(cq) : -1, hold(cq, 6.9, 7.0, 7.9, 8.2), hold(cq, 7.5, 7.7, 8.0, 8.3), hold(cq, 7.35, 7.7, 8.3, 8.6))
  }
}

/* ------------------------------------------------------------------ the concept side: blocks, glyphs, a client, messages */

type Glyph = 'order' | 'product' | 'user' | 'payment'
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
  } else if (kind === 'user') {
    g.beginPath()
    g.arc(48, 34, 15, 0, TAU)
    g.fill()
    g.beginPath()
    g.moveTo(20, 77)
    g.bezierCurveTo(20, 48, 76, 48, 76, 77)
    g.closePath()
    g.fill()
  } else {
    /* a bank card */
    rr(g, 16, 28, 64, 42, 7, fg)
    g.fillStyle = cut
    g.fillRect(16, 38, 64, 9)
    rr(g, 24, 56, 18, 6, 3, cut)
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
/** put a message on its way: from a to b during [t0, t1], small at both ends */
function send(o: THREE.Object3D, c: number, a: THREE.Vector3, b: THREE.Vector3, t0: number, t1: number) {
  const k = hold(c, t0 - 0.15, t0 + 0.1, t1 - 0.05, t1 + 0.2)
  o.visible = k > 0.02
  if (!o.visible) return false
  o.position.lerpVectors(a, b, sm((c - t0) / (t1 - t0)))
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
  o.position.lerpVectors(pa, pb, sm((c - a) / (b - a)))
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

function setupT05Concept(kit: StageKit): Update {
  const { scene } = kit
  plainRoom(kit)
  const cli = client(scene, XR.table)
  /* one block, as wide as everything the owner walks between: four features cut into one piece, no way to part them */
  const X0 = -0.3
  const X1 = 1.72
  const BW = X1 - X0
  const BX = (X0 + X1) / 2
  const BH = 1.86
  const FZ = -0.42
  const stoneM = mat('#CFDDFB', { roughness: 0.75, emissive: new THREE.Color('#CFDDFB'), emissiveIntensity: 0.22 })
  scene.add(box(BW + 0.14, 0.1, 0.92, mat('#AEBFE4', { roughness: 0.6 }), [BX, 0.05, FZ - 0.4], 0.02))
  scene.add(box(BW, BH - 0.1, 0.8, stoneM, [BX, 0.1 + (BH - 0.1) / 2, FZ - 0.4], 0.07))
  const groove = mat('#B7C7EA', { roughness: 0.8 })
  scene.add(flat(box(BW - 0.18, 0.016, 0.01, groove, [BX, 0.98, FZ + 0.001])), flat(box(0.016, BH - 0.3, 0.01, groove, [BX, 0.98, FZ + 0.001])))
  link(scene, XR.table + 0.3, X0, LINKY, CZR - 0.1)
  const G = 0.56
  const dx = BW / 4
  const order = face(scene, 'order', G, [BX - dx, 1.4, FZ + 0.004])
  const product = face(scene, 'product', G, [BX + dx, 1.4, FZ + 0.004])
  const user = face(scene, 'user', G, [BX - dx, 0.56, FZ + 0.004])
  const payment = face(scene, 'payment', G, [BX + dx, 0.56, FZ + 0.004])
  const req = request()
  const res = answer()
  scene.add(req, res.g)
  const into = P(X0 - 0.02, LINKY + 0.2, FZ - 0.05)
  const lampOn = new THREE.Color('#CFDDFB')
  const lampOff = new THREE.Color('#98A3B8')
  const clk = slideClock('t05', scene, devHold(HOLD05), [])
  return (t: number) => {
    const c = mod(clk.time(t), L05)
    /* one at a time, never two; then payment breaks and the whole block goes dark */
    const broken = hold(c, 7.6, 7.75, 8.45, 8.7)
    const off = hold(c, 7.85, 8.05, 8.5, 8.8)
    order(hold(c, 0.3, 0.5, 1.2, 1.5), 0, off)
    product(hold(c, 2.2, 2.4, 3.9, 4.2), 0, off)
    user(hold(c, 4.2, 4.4, 5.3, 5.6), 0, off)
    payment(hold(c, 6.7, 6.95, 7.6, 7.75), broken, 0)
    stoneM.color.lerpColors(lampOn, lampOff, off)
    stoneM.emissiveIntensity = 0.22 * (1 - off)
    send(req, c, cli.port, into, 0.15, 0.95)
    route(res.g, c, [[4.4, 5.35, into, cli.port]], 5.45)
    cli.paint(c < 0.6 ? 1 : c > 5.5 && c < 7.95 ? 2 : c >= 7.95 && c < 8.65 ? 3 : 0)
  }
}

/* ================================================================== T13 · a team, one job each / small services that talk */

/*
 * TR 13: "A restaurant team splits one big job into separate roles that cooperate. In the same way, microservices split
 * one big application into small services that work independently but talk to each other."
 *
 *   everyday: waiter, chef, cashier                          concept: three small blocks, order, product, payment
 *   0.1-1.1  the waiter writes the order; the chef cooks;     the client's request reaches the first block; the second
 *            the cashier is on a break (a cup)                works; the third is paused
 *   1.2-2.3  the waiter puts the slip on the counter          a message goes to the second block
 *   2.4-4.0  and takes the ready plate to the table           its answer goes back, and on to the client
 *   2.6-3.6  the chef reads the slip, passes it on            a message goes on to the third block
 *   3.8-5.8  the cashier rings up the bill; the chef cooks    the third works; the second works on
 */
const L13 = 6.5
const F13 = 130
const HOLD13 = 4.05
const T13 = { order: 1.1, out: [1.25, 1.9] as const, slip: 2.25, take: 2.6, back: [2.75, 3.6] as const, set: 4.0, chefPick: 2.95, chefPass: 3.15, chefLay: 3.5, stir: 3.75, plateUp: 5.2, plateFill: [5.4, 5.65] as const, plateDown: 6.1, cashPick: 3.75, cashSet: 4.15, keys: [4.35, 5.2] as const, tear: 5.7 }
const SLIPA = P(0.09, CTR + 0.008, -0.56)
const SLIPB = P(1.14, CTR + 0.008, -0.56)

function setupT13Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  const R = restaurant(kit)
  const dn = DINER()
  const wb = body(who(CAST_PRESETS.kabir, { name: 'Waiter', hair: { style: 'sidePart' }, outfit: { top: 'shirt', topColor: '#FFFFFF', bottom: 'trousers', bottomColor: '#1F2E63', shoeColor: '#1A1A22' }, accessories: { glasses: 'none', beard: 'none' } }), [XR.order, 0, PZR], 1.72)
  const cb = body(who(CAST_PRESETS.rohan, { name: 'Chef', outfit: { top: 'tshirt', topColor: '#FF8A3D', bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', beard: 'short', watch: false } }), [XR.cook, 0, PZR], 1.76)
  const kb = body(who(CAST_PRESETS.ananya, { name: 'Cashier', hair: { style: 'bob' }, outfit: { top: 'shirt', topColor: '#7C5CE0', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', earrings: true } }), [XR.bill, 0, PZR], 1.66)
  const STOP = -0.52
  const plateHere = P(XR.end - 0.03, CTR + 0.002, -0.55)
  /* ---- the waiter */
  const wAt = (c: number) => walkKeys(c, [[0, XR.order], [T13.out[0], XR.order], [T13.out[1], STOP], [T13.back[0], STOP], [T13.back[1], XR.order], [L13, XR.order]])
  const pad = padArm(wb)
  const pen = penArm(wb)
  const pocket = pocketArm(wb)
  const bothL = ik2('L', wb.sh, { x: 164, y: 338 }, false)
  const slipHoldP = onBody(wb, STOP, { x: 262, y: 262 }, camera)
  const slipPut = SLIPA.clone().add(P(0, 0.03, 0))
  const plateR = plateHere.clone().add(P(0.02, 0.02, 0))
  const bothRP = onBody(wb, STOP, { x: 236, y: 338 }, camera)
  const slipHold = reachAt(wb, STOP, 'R', slipHoldP, camera)
  const bothR = reachAt(wb, STOP, 'R', bothRP, camera)
  const wPut = reachAt(wb, XR.order, 'L', TABLE_PLATE.clone().add(P(0.06, 0.04, 0)), camera, 'straight')
  const wL = (c: number) => armKeys(c, [[T13.order, pad], [1.3, pocket], [1.55, REST], [2.55, REST], [2.9, bothL], [T13.back[1], bothL], [T13.set, wPut], [T13.set + 0.06, wPut], [4.4, REST], [6.0, REST], [6.2, pocket], [6.45, pad]])
  const wR = (c: number) =>
    c > T13.out[1] && c < 2.9
      ? handKeys(c, wb, STOP, 'R', [[T13.out[1], slipHoldP], [T13.slip, slipPut], [T13.slip + 0.05, slipPut], [T13.take, plateR], [2.9, bothRP]], camera)
      : armKeys(c, [[T13.order, pen], [1.35, slipHold], [T13.out[1], slipHold], [2.9, bothR], [T13.back[1], bothR], [T13.set - 0.1, REST], [6.15, REST], [6.45, pen]])
  const wCarry = (c: number) => c >= T13.take && c < T13.set
  const wPose = (p: Pose, c: number) => {
    const m = wAt(c)
    setArms(p, wL(c), wR(c))
    if (m.dir > 0 && c > 1.5) swingArm(p, 'L', c, m.w)
    walkLegs(p, c, m.w, m.dir)
    grip(p, 'L', c < 1.3 || c > 6.1 ? 0.8 : 0.25)
    grip(p, 'R', c < T13.slip ? 0.75 : 0.25)
    if (wCarry(c)) {
      palmUp(p, 'R', 1)
      if (c > 2.8) palmUp(p, 'L', 1)
    }
    if (c < T13.order) p.elbowR += 4 * Math.sin(c * 30) * hold(c, 0.25, 0.35, 0.95, 1.05)
    lookAt(p, -0.8, hold(c, -1, 0, 0.3, 0.45) + hold(c, 4.5, 4.7, 6.45, 6.5), 0.1)
    lookAt(p, -0.2, hold(c, 0.35, 0.5, 0.95, 1.15), 0.8)
    lookAt(p, 0.5, hold(c, 1.85, 2.0, 2.65, 2.9), 0.6)
    lookAt(p, -0.55, hold(c, T13.back[1], T13.back[1] + 0.1, 4.2, 4.45), 0.6)
  }
  /* ---- the chef */
  const hp = new THREE.Vector3()
  const restL = onBody(cb, XR.cook, { x: 150, y: 384 }, camera)
  const slipL = SLIPA.clone().add(P(0, 0.03, 0))
  const readL = onBody(cb, XR.cook, { x: 178, y: 286 }, camera)
  const readR = onBody(cb, XR.cook, { x: 214, y: 286 }, camera)
  const layR = SLIPB.clone().add(P(-0.03, 0.03, 0))
  const byPan = P(XR.pan - 0.26, CTR + 0.13, CZR)
  const lowL = onBody(cb, XR.cook, { x: 156, y: 372 }, camera)
  const byPanL = byPan.clone().add(P(-0.05, 0, 0))
  const downL = plateHere.clone().add(P(0.06, 0.03, 0))
  const over = P(XR.pan - 0.08, CTR + 0.33, CZR)
  const sp0 = 2.8
  const spoonOnce = (c: number, out: THREE.Vector3) => {
    if (c >= T13.stir && c < 5.25) return stirPt(c, T13.stir, 5.25, 2, out)
    if (c >= 5.25 && c < 5.8) return track(c, [[5.25, SPOON], [T13.plateFill[0], over], [T13.plateFill[1] - 0.05, over], [5.8, SPOON]], out)
    return stirPt(c >= 5.8 ? c - L13 : c, 5.8 - L13, sp0, 4, out)
  }
  const spoonOut = (c: number) => hold(c, 5.25, 5.37, T13.plateFill[1] - 0.03, 5.78)
  const spoonAt = (c: number) => reachAt(cb, XR.cook, 'R', spoonOnce(c, hp), camera, 'low')
  const cooks = (c: number) => c < sp0 || c >= T13.stir
  const cL = (c: number) => handKeys(c, cb, XR.cook, 'L', [[2.45, restL], [T13.chefPick, slipL], [T13.chefPass, readL], [T13.chefPass + 0.1, readL], [T13.chefLay, restL], [4.7, restL], [4.95, lowL], [T13.plateUp, byPanL], [T13.plateFill[1], byPanL], [T13.plateDown - 0.08, downL], [T13.plateDown, downL], [6.4, restL]], camera, 'low')
  const cR = (c: number) => (cooks(c) ? spoonAt(c) : handKeys(c, cb, XR.cook, 'R', [[sp0, SPOON], [T13.chefPass, readR], [T13.chefPass + 0.08, readR], [T13.chefLay, layR], [T13.chefLay + 0.05, layR], [T13.stir, SPOON]], camera, 'low'))
  const cPlate = (c: number) => c >= 4.95 && c < T13.plateDown
  const cPose = (p: Pose, c: number) => {
    setArms(p, cL(c), cR(c))
    grip(p, 'R', cooks(c) ? 0.85 : 0.5)
    grip(p, 'L', c > T13.chefPick && c < T13.chefPass + 0.1 ? 0.6 : 0.25)
    if (cPlate(c)) palmUp(p, 'L', 1)
    lookAt(p, 0.4, cooks(c) ? 1 : 0, 0.75)
    lookAt(p, -0.35, hold(c, 2.4, 2.6, 2.8, 2.95), 0.75)
    lookAt(p, 0, hold(c, 2.9, 3.0, 3.15, 3.3), 0.65)
    lookAt(p, 0.7, hold(c, 3.2, 3.35, 3.5, 3.7), 0.4)
    lookAt(p, -0.3, hold(c, 5.0, 5.15, T13.plateDown, 6.3), 0.7)
  }
  /* ---- the cashier */
  const CUP = P(XR.bill - 0.09, CTR + 0.002, -0.58)
  const kRestL = onBody(kb, XR.bill, { x: 150, y: 384 }, camera)
  const kRestR = reachAt(kb, XR.bill, 'R', P(XR.bill + 0.16, CTR + 0.03, -0.58), camera)
  const cupL = CUP.clone().add(P(0, 0.05, 0))
  const sipL = onBody(kb, XR.bill, { x: 184, y: 190 }, camera)
  const slipK = SLIPB.clone().add(P(0.03, 0.03, 0))
  const readK = onBody(kb, XR.bill, { x: 176, y: 264 }, camera)
  const tearK = reachAt(kb, XR.bill, 'R', R.billAt.clone().add(P(-0.03, 0.02, 0)), camera)
  const showK = ik2('R', kb.sh, { x: 246, y: 262 }, false)
  const kL = (c: number) => handKeys(c, kb, XR.bill, 'L', [[0.15, kRestL], [0.4, cupL], [0.75, sipL], [1.9, sipL], [2.3, cupL], [2.55, kRestL], [3.5, kRestL], [T13.cashPick, slipK], [T13.cashSet, readK], [5.2, readK], [5.6, kRestL]], camera, 'low')
  const kR = (c: number) => {
    if (c >= T13.keys[0] && c < T13.keys[1]) return reachAt(kb, XR.bill, 'R', tapPt(c, hp), camera, 'low')
    return armKeys(c, [[4.05, kRestR], [T13.keys[0], reachAt(kb, XR.bill, 'R', tapPt(T13.keys[0], hp), camera, 'low')], [T13.keys[1], reachAt(kb, XR.bill, 'R', tapPt(T13.keys[1], hp), camera, 'low')], [T13.tear - 0.1, tearK], [T13.tear, tearK], [5.95, showK], [6.2, showK], [6.45, kRestR]])
  }
  const kPose = (p: Pose, c: number) => {
    setArms(p, kL(c), kR(c))
    grip(p, 'L', (c > 0.35 && c < 2.3) || (c > 3.7 && c < 5.3) ? 0.75 : 0.25)
    grip(p, 'R', c > T13.keys[1] && c < 6.3 ? 0.6 : 0.25)
    if (c > T13.keys[0] - 0.1 && c < T13.keys[1]) pointHand(p, 1, 'R')
    lookAt(p, -0.5, hold(c, 2.9, 3.1, 3.7, 3.9), 0.4)
    lookAt(p, -0.15, hold(c, 3.95, 4.1, 4.25, 4.4), 0.75)
    lookAt(p, 0.55, hold(c, 4.3, 4.45, 5.6, 5.8), 0.6)
    lookAt(p, 0.25, hold(c, 5.7, 5.9, 6.1, 6.3), 0.6)
  }
  const dPose = (p: Pose, c: number) => {
    const talk = hold(c, 0.1, 0.3, 0.9, 1.15)
    const eat = hold(c, 4.4, 4.6, 5.7, 5.95)
    setArms(p, REST, mixArm(REST, { s: 34, e: 58 }, talk))
    openHand(p, talk, 'R')
    lookAt(p, 0.75, 1 - eat, -0.1)
    lookAt(p, 0.35, eat, 0.8)
  }
  const HB = devHold(HOLD13)
  const mk = (b: Body, dress: ((s: Skin) => Skin) | undefined, seed: number, faces: [number, string][], pose: (p: Pose, c: number) => void) => person({ config: b.cfg, dress, seed, faces, pose, loop: L13, height: b.h, frames: F13, redraw, holdT: HB, ...(b === dn ? { wide: 60 } : {}) })
  const waiter = mk(wb, withTop(WAISTCOAT), 5131, [[0, 'listening'], [1.2, 'happy'], [2.6, 'proud'], [4.1, 'happy'], [5.6, 'listening']], wPose)
  const chef = mk(cb, cookDress, 5132, [[0, 'happy'], [2.7, 'thinking'], [3.3, 'happy'], [4.4, 'neutral'], [5.7, 'proud']], cPose)
  const cashier = mk(kb, undefined, 5133, [[0, 'happy'], [2.9, 'listening'], [4.0, 'thinking'], [5.5, 'happy']], kPose)
  const diner = mk(dn, undefined, 5134, [[0, 'happy'], [1.5, 'neutral'], [3.5, 'surprised'], [4.0, 'excited'], [5.0, 'happy']], dPose)
  chef.object.position.copy(cb.root)
  cashier.object.position.copy(kb.root)
  diner.object.position.copy(dn.root)
  scene.add(waiter.object, chef.object, cashier.object, diner.object)
  const fChef = frontArms(scene, chef, cb, camera, 't13c', 0.3, false)
  const fCash = frontArms(scene, cashier, kb, camera, 't13k', 0.3, false)
  const fWait = frontArms(scene, waiter, wb, camera, 't13w', 0.3, false)
  const padO = sheet(0.085, 0.12)
  const slip = sheet(0.095, 0.13, 3, '#FFE9A8')
  scene.add(padO, slip)
  const pl = plateOf()
  scene.add(pl.g)
  /* the plate on the table is a second one: the chef is already filling the next */
  const pl2 = plateOf()
  scene.add(pl2.g)
  const cup = new THREE.Group()
  const cupM = mat('#FFFFFF', { roughness: 0.3 })
  cup.add(cyl(0.036, 0.028, 0.075, cupM, [0, 0.0375, 0], 24), cyl(0.031, 0.031, 0.004, mat('#8A5A34'), [0, 0.074, 0], 24))
  const hnd = mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 18), cupM, [0.042, 0.038, 0])
  cup.add(hnd)
  scene.add(cup)
  const tornBill = sheet(0.09, 0.17, 4, '#FFE9A8')
  scene.add(tornBill)
  const clk = slideClock('t13', scene, HB, [waiter, chef, cashier, diner])
  const root = P(XR.order, 0, PZR)
  const hw = new THREE.Vector3()
  const hx = new THREE.Vector3()
  const tip = new THREE.Vector3()
  const bowl = new THREE.Vector3()
  const upright = (o: THREE.Object3D) => o.quaternion.copy(camera.quaternion)
  const lying = (o: THREE.Object3D) => o.rotation.set(-Math.PI / 2, 0, 0.12)
  return (t: number) => {
    const c = mod(clk.time(t), L13)
    const cq = frameT(c, L13, F13)
    const m = wAt(cq)
    root.set(m.x, bob(m.w, cq), PZR)
    waiter.object.position.copy(root)
    wb.root.copy(root)
    ;[waiter, chef, cashier, diner].forEach((s) => s.update(c, camera))
    const wl = wL(cq)
    const wr = wR(cq)
    const cl = cL(cq)
    const cr = cR(cq)
    const kl = kL(cq)
    const kr = kR(cq)
    fChef(overTop(cb, XR.cook, 'L', cPlate(cq) ? null : cl, camera, CTR), overTop(cb, XR.cook, 'R', cr, camera, CTR))
    fCash(overTop(kb, XR.bill, 'L', kl, camera, CTR), overTop(kb, XR.bill, 'R', kr, camera, CTR))
    fWait(null, overTop(wb, m.x, 'R', cq > 1.95 && cq < T13.take ? wr : null, camera, CTR))
    setPad(padO, cq < T13.order ? 1 : cq < 1.35 ? 1 - seg(cq, 1.15, 1.32) : seg(cq, 6.2, 6.42), wb, wl, root, camera, hw)
    /* the slip: waiter's right hand, the counter, the chef's left then right hand, the counter, the cashier's hand */
    let k = 1
    if (cq < 1.2 || cq > 5.5) k = 0
    else if (cq < T13.slip) {
      k = seg(cq, 1.2, 1.35)
      handWorld('R', wb.sh, wr, wb.h, root, camera, hw, 0.05)
      slip.position.set(hw.x, hw.y + 0.03, hw.z)
      upright(slip)
      if (cq > 1.9) {
        const q = seg(cq, 1.9, T13.slip)
        atDepth(hw, camera, lerp(hw.z, SLIPA.z, q), hx)
        slip.position.copy(hx).lerp(SLIPA, q * q)
      }
    } else if (cq < T13.chefPick) {
      slip.position.copy(SLIPA)
      lying(slip)
    } else if (cq < T13.chefLay) {
      const h = cq < T13.chefPass + 0.05
      handWorld(h ? 'L' : 'R', cb.sh, h ? cl : cr, cb.h, cb.root, camera, hw, 0.4)
      slip.position.set(hw.x + (h ? 0.02 : -0.01), hw.y + 0.04, hw.z)
      upright(slip)
    } else if (cq < T13.cashPick) {
      slip.position.copy(SLIPB)
      lying(slip)
    } else {
      handWorld('L', kb.sh, kl, kb.h, kb.root, camera, hw, 0.4)
      slip.position.set(hw.x + 0.02, hw.y + 0.04, hw.z)
      upright(slip)
      k = 1 - seg(cq, 5.2, 5.45)
    }
    slip.visible = k > 0.02
    slip.scale.setScalar(Math.max(0.001, k))
    /* the plate that goes out: on the counter, on the waiter's right palm, between both hands, on the table */
    k = 1
    if (cq < T13.take) pl.g.position.copy(plateHere)
    else if (cq < T13.set) {
      const both = seg(cq, 2.65, 2.9)
      const down = seg(cq, T13.back[1], T13.set)
      handWorld('R', wb.sh, wr, wb.h, root, camera, hw, 0)
      rigToWorld({ x: 200, y: 332 }, wb.h, root, camera, hx)
      hw.lerp(hx, both)
      handWorld('L', wb.sh, wl, wb.h, root, camera, hx, 0)
      hw.lerp(hx, down)
      atDepth(hw, camera, down > 0 ? lerp(-0.84, TABLE_PLATE.z, down) : lerp(plateHere.z, -0.84, seg(cq, T13.take, 2.9)), pl.g.position)
      pl.g.position.y += 0.012
    } else {
      pl.g.position.copy(TABLE_PLATE)
      k = 1 - seg(cq, 5.75, 6.0)
    }
    const f = 1 - 0.5 * seg(cq, 4.6, 5.7)
    pl.food.scale.setScalar(f)
    pl.g.visible = k > 0.01
    pl.g.scale.setScalar(Math.max(0.001, k))
    /* the next one: raised from under the counter, filled at the pan, left at the counter's end; at 6.5 it is the first */
    pl2.g.visible = cq >= 4.95
    if (pl2.g.visible) {
      if (cq < T13.plateDown) {
        handWorld('L', cb.sh, cl, cb.h, cb.root, camera, hw, 0)
        atDepth(hw, camera, cq < T13.plateUp ? lerp(-0.86, CZR, seg(cq, 4.95, T13.plateUp)) : lerp(CZR, plateHere.z, seg(cq, T13.plateFill[1], T13.plateDown)), pl2.g.position)
        pl2.g.position.y += 0.014
        pl2.g.position.lerp(plateHere, seg(cq, T13.plateDown - 0.12, T13.plateDown))
      } else pl2.g.position.copy(plateHere)
      const f2 = seg(cq, T13.plateFill[0], T13.plateFill[1])
      pl2.food.visible = f2 > 0.01
      pl2.food.scale.setScalar(Math.max(0.001, f2))
    }
    /* the cup */
    if (cq > 0.4 && cq < 2.3) {
      handWorld('L', kb.sh, kl, kb.h, kb.root, camera, hw, 0.36)
      const q = Math.min(seg(cq, 0.4, 0.55), 1 - seg(cq, 2.15, 2.3))
      cup.position.set(hw.x + 0.015, hw.y - 0.035, hw.z).lerp(CUP, 1 - q)
      cup.rotation.z = -0.35 * hold(cq, 0.8, 1.0, 1.5, 1.8)
    } else {
      cup.position.copy(CUP)
      cup.rotation.z = 0
    }
    /* stove, till, the torn bill */
    if (cooks(cq)) {
      handWorld('R', cb.sh, cr, cb.h, cb.root, camera, hw, 0)
      atDepth(hw, camera, SPOON.z, tip)
    } else tip.copy(SPOON)
    bowl.copy(tip).add(P(-0.02, -0.22, 0))
    R.stove(c, 1, tip, spoonOut(cq), bowl)
    const keys = cq >= T13.keys[0] && cq < T13.keys[1]
    R.runTill(keys ? tapKey(cq) : -1, hold(cq, 4.2, 4.35, 5.8, 6.1), hold(cq, 5.0, 5.2, 5.9, 6.2), cq < T13.tear ? seg(cq, 4.95, 5.3) : 0)
    tornBill.visible = cq >= T13.tear && cq < 6.42
    if (tornBill.visible) {
      handWorld('R', kb.sh, kr, kb.h, kb.root, camera, hw, 0.4)
      tornBill.position.set(hw.x, hw.y + 0.06, hw.z)
      upright(tornBill)
      tornBill.scale.setScalar(Math.max(0.001, 1 - seg(cq, 6.2, 6.4)))
    }
  }
}

/** a small service: its own block, its own glyph, its own lamp; `lit` works, `rest` pauses it (two bars over the glyph) */
const pauseTex = () =>
  canvasTex(96, 96, (g) => {
    rr(g, 0, 0, 96, 96, 20, 'rgba(110,122,146,0.94)')
    rr(g, 30, 26, 13, 44, 5, '#FFFFFF')
    rr(g, 53, 26, 13, 44, 5, '#FFFFFF')
  })
const SB = { w: 0.64, h: 1.42, d: 0.5 }
function service(scene: THREE.Scene, x: number, kind: Glyph) {
  const m = mat('#CFDDFB', { roughness: 0.7, emissive: new THREE.Color('#CFDDFB'), emissiveIntensity: 0.22 })
  scene.add(box(SB.w + 0.1, 0.07, SB.d + 0.1, mat('#AEBFE4', { roughness: 0.6 }), [x, 0.035, BZ], 0.015))
  scene.add(box(SB.w, SB.h - 0.07, SB.d, m, [x, 0.07 + (SB.h - 0.07) / 2, BZ], 0.05))
  const fz = BZ + SB.d / 2 + 0.004
  const f = face(scene, kind, 0.48, [x, 0.94, fz])
  const pz = picture(pauseTex(), 0.48, 0.48, [x, 0.94, fz + 0.016])
  pz.renderOrder = 6
  scene.add(pz)
  const lampM = glowM('#22C55E', '#7FD9A0', { roughness: 0.3 })
  scene.add(flat(box(0.24, 0.035, 0.012, lampM, [x, 0.4, fz], 0.012)))
  const a = new THREE.Color('#CFDDFB')
  const b = new THREE.Color('#B4BDCE')
  const g = new THREE.Color('#22C55E')
  const o = new THREE.Color('#8A93A6')
  return (work: number, rest = 0) => {
    f(work)
    setOp(pz, rest)
    m.color.lerpColors(a, b, rest)
    m.emissiveIntensity = 0.22 * (1 - rest)
    lampM.emissive.lerpColors(g, o, rest)
    lampM.emissiveIntensity = lerp(0.55 + 0.35 * work, 0.1, rest)
  }
}

function setupT13Concept(kit: StageKit): Update {
  const { scene } = kit
  plainRoom(kit)
  const cli = client(scene, XR.table)
  const X = [-0.42, 0.5, 1.42]
  const S = [service(scene, X[0], 'order'), service(scene, X[1], 'product'), service(scene, X[2], 'payment')]
  link(scene, XR.table + 0.3, X[0] - SB.w / 2, LINKY)
  link(scene, X[0] + SB.w / 2, X[1] - SB.w / 2)
  link(scene, X[1] + SB.w / 2, X[2] - SB.w / 2)
  /* messages travel over the blocks' tops, so each one is seen leaving one block and landing on the next */
  const TOP = SB.h + 0.17
  const at = X.map((x) => P(x, TOP, BZ + 0.12))
  const q1 = request()
  const q2 = request()
  const q3 = request()
  const res = answer()
  const res2 = answer()
  scene.add(q1, q2, q3, res.g, res2.g)
  const clk = slideClock('t13', scene, devHold(HOLD13), [])
  return (t: number) => {
    const c = mod(clk.time(t), L13)
    S[0](Math.max(hold(c, 0.8, 1.0, 2.3, 2.5), hold(c, 2.8, 3.0, 3.5, 3.8)))
    S[1](0.55 + 0.45 * Math.max(hold(c, 1.9, 2.1, 3.3, 3.5), hold(c, 4.0, 4.3, 5.9, 6.2)))
    S[2](hold(c, 3.6, 3.8, 5.8, 6.1), hold(c, 0.1, 0.35, 2.4, 2.7))
    send(q1, c, cli.port, at[0], 0.2, 1.0)
    send(q2, c, at[0], at[1], 1.25, 2.1)
    send(q3, c, at[1], at[2], 2.95, 3.7)
    route(res.g, c, [[2.45, 3.05, at[1], at[0]], [3.1, 3.95, at[0], cli.port]], 4.0)
    send(res2.g, c, at[2], at[1], 5.1, 5.85)
    cli.paint(c < 0.6 ? 1 : c > 4.0 && c < 6.1 ? 2 : 0)
  }
}

/* ================================================================== T21 · the file from that department / the data from that service */

/*
 * TR 21: "A bank clerk does not open another department's filing cabinet. They request the file from that department.
 * In the same way, one service asks another service for data instead of reading its database."
 *
 *   left to right: the clerk's own cabinet, the clerk, the counter, the officer of the other department, THEIR cabinet
 *                  the order database, the order service, the link, the product service, the product database
 *   0.1-1.2  the clerk asks at the counter                    a request goes from the order to the product service
 *   1.5-2.1  the officer goes to their cabinet                the product service asks its own database
 *   2.2-3.3  opens the drawer and lifts the file out          the rows rise out of it
 *   3.5-4.2  comes back                                       the answer is ready
 *   4.3-5.1  hands it over the counter                        and travels to the order service
 *   5.3-6.5  the clerk reads it                               which works with it
 */
const L21 = 7.6
const F21 = 144
const HOLD21 = 3.2
const X21 = { own: -1.42, clerk: -0.74, officer: 0.42, atCab: 0.84, cab: 1.4 }
const T21 = { ask: [0.1, 1.2] as const, go: [1.5, 2.05] as const, open: [2.3, 2.75] as const, lift: [2.8, 3.3] as const, shut: [3.35, 3.6] as const, back: [3.65, 4.2] as const, give: 4.65, take: 4.8, read: 5.35, stow: [6.3, 6.75] as const, fade: [6.8, 7.1] as const }

function setupT21Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF1F6')
  setCam(camera, CAMR, ATR, FOVR)
  lights(scene, [0.1, 1.0, -0.7], 1.9, 5)
  room(scene, { wall: '#EDF0F6', floor: tileTex('#DCE1EA', '#C3CBD9', 2, [8, 6]), trim: '#7A5A3C', wallZ: -1.95, glow: 0.3 })
  /* the bank: a wood dado and the vault door on the back wall */
  scene.add(flat(box(6, 0.95, 0.03, mat('#A57B52', { roughness: 0.6 }), [0, 0.475, -1.93])), flat(box(6, 0.05, 0.05, mat('#7A5A3C', { roughness: 0.5 }), [0, 0.97, -1.92])))
  const steel = mat('#C2CBD9', { metalness: 0.55, roughness: 0.35 })
  const steelD = mat('#8E9AAF', { metalness: 0.55, roughness: 0.4 })
  const disc = (r: number, d: number, m: THREE.Material, z: number) => {
    const o = cyl(r, r, d, m, [-0.16, 1.5, z], 56)
    o.rotation.x = Math.PI / 2
    scene.add(flat(o))
  }
  disc(0.52, 0.06, steelD, -1.91)
  disc(0.45, 0.09, steel, -1.88)
  disc(0.1, 0.13, steelD, -1.85)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    const o = cyl(0.022, 0.022, 0.02, steelD, [-0.16 + Math.cos(a) * 0.39, 1.5 + Math.sin(a) * 0.39, -1.83], 14)
    o.rotation.x = Math.PI / 2
    scene.add(flat(o))
  }
  for (let i = 0; i < 3; i++) {
    const o = box(0.56, 0.045, 0.04, mat('#E8EDF5', { metalness: 0.6, roughness: 0.25 }), [-0.16, 1.5, -1.79], 0.012)
    o.rotation.z = (i / 3) * Math.PI + 0.3
    scene.add(flat(o))
  }
  const wheel = mesh(new THREE.TorusGeometry(0.2, 0.022, 12, 48), mat('#E8EDF5', { metalness: 0.6, roughness: 0.25 }), [-0.16, 1.5, -1.78])
  scene.add(flat(wheel))
  /* the other department's counter: the clerk stands at its end, the officer behind it */
  const CT = 0.96
  scene.add(box(1.24, 0.05, 0.5, mat('#F4F1EA', { roughness: 0.35 }), [0.2, CT - 0.025, -0.52], 0.012))
  scene.add(box(1.16, CT - 0.05, 0.42, mat('#8A6240', { roughness: 0.55 }), [0.2, (CT - 0.05) / 2, -0.52], 0.012))
  for (let i = -1; i <= 1; i++) scene.add(flat(box(0.33, 0.6, 0.012, mat('#A57B52', { roughness: 0.55 }), [0.2 + i * 0.37, 0.46, -0.305], 0.01)))
  /* the two cabinets: the clerk's own, blue; the other department's, green, its top drawer on runners */
  const CH = 1.2
  const cabinet = (x: number, body_: string, front: string) => {
    const bM = mat(body_, { roughness: 0.45, metalness: 0.15 })
    const fM = mat(front, { roughness: 0.4, metalness: 0.15 })
    const hM = mat('#EEF2F8', { metalness: 0.6, roughness: 0.25 })
    const z = -0.95
    const D = 0.44
    scene.add(box(0.5, CH - 0.36, D, bM, [x, (CH - 0.36) / 2, z], 0.01))
    /* the top bay is a shell, so an open drawer leaves a real gap */
    scene.add(box(0.5, 0.03, D, bM, [x, CH - 0.015, z], 0.006), box(0.02, 0.36, D, bM, [x - 0.24, CH - 0.18, z]), box(0.02, 0.36, D, bM, [x + 0.24, CH - 0.18, z]), box(0.5, 0.36, 0.02, bM, [x, CH - 0.18, z - D / 2 + 0.01]))
    const face_ = (g: THREE.Object3D, y: number, zz: number) => {
      g.add(box(0.45, 0.3, 0.03, fM, [0, y, zz], 0.012))
      g.add(box(0.16, 0.025, 0.03, hM, [0, y - 0.02, zz + 0.028], 0.01))
      g.add(box(0.13, 0.05, 0.008, mat('#FFFFFF', { roughness: 0.6 }), [0, y + 0.07, zz + 0.018], 0.004))
    }
    const fixed = new THREE.Group()
    fixed.position.set(x, 0, z + D / 2)
    face_(fixed, 0.24, 0)
    face_(fixed, 0.6, 0)
    scene.add(fixed)
    const top = new THREE.Group()
    face_(top, CH - 0.2, 0)
    top.add(box(0.41, 0.02, 0.36, fM, [0, CH - 0.33, -0.19]), box(0.012, 0.2, 0.36, fM, [-0.2, CH - 0.24, -0.19]), box(0.012, 0.2, 0.36, fM, [0.2, CH - 0.24, -0.19]))
    for (let i = 0; i < 6; i++) top.add(box(0.34, 0.2, 0.012, mat(i % 2 ? '#F2D18A' : '#E9BE68', { roughness: 0.7 }), [0, CH - 0.2, -0.06 - i * 0.05], 0.004))
    top.position.copy(fixed.position)
    scene.add(top)
    return { top, z0: fixed.position.z, x }
  }
  cabinet(X21.own, '#2F5FD0', '#4B7CE2')
  const cab = cabinet(X21.cab, '#2B7E6B', '#3E9C86')

  /* the people */
  const kb = body(who(CAST_PRESETS.dev, { name: 'Clerk', outfit: { top: 'shirtTie', topColor: '#DDE8FF', bottom: 'trousers', bottomColor: '#1F2A4A', shoeColor: '#1A1A22', accentColor: '#2D63FB' }, accessories: { glasses: 'none', watch: true } }), [X21.clerk, 0, PZR + 0.05], 1.74)
  const ob = body(who(CAST_PRESETS.ananya, { name: 'Officer', hair: { style: 'bun', color: 'darkBrown' }, outfit: { top: 'blouse', topColor: '#14A08F', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', earrings: true } }), [X21.officer, 0, PZR], 1.68)
  const oAt = (c: number) => walkKeys(c, [[0, X21.officer], [T21.go[0], X21.officer], [T21.go[1], X21.atCab], [T21.back[0], X21.atCab], [T21.back[1], X21.officer], [L21, X21.officer]])
  const HAND = P(-0.17, CT + 0.2, -0.75) // where the file changes hands, over the counter's end
  const pullAt = (k: number) => P(X21.cab - 0.12, CH - 0.2, cab.z0 + 0.04 + 0.3 * k)
  const fileIn = P(X21.cab - 0.12, CH - 0.06, cab.z0 + 0.12)
  const fileUp = P(X21.cab - 0.16, CH + 0.16, cab.z0 + 0.1)
  const hp = new THREE.Vector3()
  const oArmAt = (k: THREE.Vector3, side: 'L' | 'R' = 'R') => reachAt(ob, side === 'R' ? X21.atCab : X21.officer, side, k, camera)
  const restCL = reachAt(ob, X21.officer, 'L', P(0.26, CT + 0.03, -0.62), camera)
  const restCR = reachAt(ob, X21.officer, 'R', P(0.58, CT + 0.03, -0.62), camera)
  const chestR = ik2('R', ob.sh, { x: 226, y: 258 }, false)
  const chestLP = onBody(ob, X21.officer, { x: 172, y: 262 }, camera)
  const chestL = reachAt(ob, X21.officer, 'L', chestLP, camera)
  const giveL = HAND.clone().add(P(0.09, 0, 0))
  const restLP = P(0.26, CT + 0.03, -0.62)
  const oR = (c: number): Arm => {
    if (c >= T21.open[0] && c < T21.open[1]) return oArmAt(hp.copy(pullAt(seg(c, T21.open[0], T21.open[1]))))
    return armKeys(c, [[1.35, restCR], [1.55, REST], [T21.go[1], REST], [T21.open[0], oArmAt(pullAt(0))], [T21.open[1], oArmAt(pullAt(1))], [T21.lift[0] + 0.1, oArmAt(fileIn)], [T21.lift[1], oArmAt(fileUp)], [T21.back[0], chestR], [T21.back[1], chestR], [T21.give, restCR]])
  }
  const oL = (c: number): Arm =>
    c > T21.back[1]
      ? handKeys(c, ob, X21.officer, 'L', [[T21.back[1], chestLP], [T21.give, giveL], [T21.take + 0.1, giveL], [5.3, restLP]], camera)
      : armKeys(c, [[1.35, restCL], [1.55, REST], [3.3, REST], [T21.back[0], chestL], [T21.back[1], chestL]])
  const oPose = (p: Pose, c: number) => {
    const m = oAt(c)
    setArms(p, oL(c), oR(c))
    if (c < 3) {
      swingArm(p, 'L', c, m.w)
      swingArm(p, 'R', c, m.w)
    }
    walkLegs(p, c, m.w, m.dir)
    grip(p, 'R', c > 2.2 && c < 4.4 ? 0.75 : 0.25)
    grip(p, 'L', c > 3.5 && c < T21.take ? 0.7 : 0.25)
    lookAt(p, -0.7, hold(c, -1, 0, 0.75, 0.85) + hold(c, 1.2, 1.25, 1.35, 1.5) + hold(c, 4.2, 4.4, 7.6, 7.7), 0)
    /* a nod: understood */
    lookAt(p, -0.6, hold(c, 0.8, 0.95, 1.0, 1.2), 0.75)
    lookAt(p, 0.6, hold(c, 2.05, 2.25, 3.35, 3.6), 0.55)
  }
  const kRest = REST
  const askR = ik2('R', kb.sh, { x: 306, y: 262 }, true)
  const getR = reachAt(kb, X21.clerk, 'R', HAND.clone().add(P(-0.07, -0.03, 0)), camera)
  const readR = ik2('R', kb.sh, { x: 232, y: 278 }, false)
  const kDown = onBody(kb, X21.clerk, handPt('L', kb.sh, REST), camera)
  const readL = onBody(kb, X21.clerk, { x: 166, y: 284 }, camera)
  const overL = P(X21.own + 0.24, CH + 0.26, -0.78)
  const stowL = P(X21.own + 0.2, CH + 0.13, -0.78)
  const kR = (c: number) => armKeys(c, [[0, kRest], [0.35, askR], [1.0, askR], [1.3, kRest], [T21.give - 0.35, kRest], [T21.take - 0.05, getR], [T21.take, getR], [T21.read, readR], [6.1, readR], [T21.stow[0] + 0.1, kRest]])
  const kL = (c: number) => (c < T21.take + 0.1 || c > 7.35 ? kRest : handKeys(c, kb, X21.clerk, 'L', [[T21.take + 0.1, kDown, 'side'], [T21.read, readL], [6.0, readL], [6.45, overL], [T21.stow[1], stowL], [T21.stow[1] + 0.08, stowL], [7.35, kDown, 'side']], camera, 'low'))
  const kPose = (p: Pose, c: number) => {
    setArms(p, kL(c), kR(c))
    openHand(p, hold(c, 0.15, 0.35, 1.0, 1.25), 'R')
    grip(p, 'R', c > T21.take - 0.1 && c < 6.2 ? 0.7 : 0.2)
    grip(p, 'L', c > 5.1 && c < 6.85 ? 0.7 : 0.2)
    lookAt(p, 0.8, hold(c, -1, 0, 5.0, 5.3) + hold(c, 7.2, 7.5, 7.7, 7.8), -0.05)
    lookAt(p, 0.05, hold(c, 5.1, 5.35, 6.0, 6.2), 0.75)
    lookAt(p, -0.7, hold(c, 6.1, 6.35, 6.9, 7.2), 0.35)
  }
  const HB = devHold(HOLD21)
  const clerk = person({ config: kb.cfg, seed: 5211, faces: [[0, 'happy'], [1.3, 'listening'], [4.3, 'happy'], [5.3, 'thinking'], [6.2, 'proud'], [7.3, 'happy']], pose: kPose, loop: L21, height: kb.h, frames: F21, redraw, holdT: HB })
  const officer = person({ config: ob.cfg, seed: 5212, faces: [[0, 'listening'], [1.2, 'happy'], [2.1, 'thinking'], [3.2, 'happy'], [5.4, 'listening']], pose: oPose, loop: L21, height: ob.h, frames: F21, redraw, holdT: HB })
  clerk.object.position.copy(kb.root)
  scene.add(clerk.object, officer.object)
  const front = frontArms(scene, officer, ob, camera, 't21o', 0.3, false)
  const frontK = frontArms(scene, clerk, kb, camera, 't21k', 0.35, false)
  /* the file: a manila folder with a tab */
  const file = new THREE.Group()
  file.add(box(0.2, 0.25, 0.012, mat('#E9BE68', { roughness: 0.7 }), [0, 0, 0], 0.006), box(0.18, 0.235, 0.008, mat('#FFFFFF'), [0.004, 0.008, 0.008], 0.003), box(0.2, 0.225, 0.008, mat('#F6D891', { roughness: 0.7 }), [0, -0.012, 0.016], 0.006), box(0.075, 0.035, 0.008, mat('#2B7E6B', { roughness: 0.5 }), [-0.05, 0.135, 0.002], 0.006), box(0.11, 0.05, 0.004, mat('#FFFFFF'), [0, 0.02, 0.022], 0.003))
  flat(file)
  scene.add(file)
  const clk = slideClock('t21', scene, HB, [clerk, officer])
  const root = P(X21.officer, 0, PZR)
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L21)
    const cq = frameT(c, L21, F21)
    const m = oAt(cq)
    root.set(m.x, bob(m.w, cq), PZR)
    officer.object.position.copy(root)
    ob.root.copy(root)
    clerk.update(c, camera)
    officer.update(c, camera)
    const l = oL(cq)
    const r = oR(cq)
    const atCab = cq > T21.open[0] - 0.15 && cq < T21.back[0]
    front(overTop(ob, m.x, 'L', cq < 1.5 || cq > T21.take + 0.1 ? l : null, camera, CT), atCab ? r : overTop(ob, m.x, 'R', cq < 1.5 || cq > 4.3 ? r : null, camera, CT))
    frontK(cq > 6.2 && cq < 7.2 ? kL(cq) : null, null)
    cab.top.position.z = cab.z0 + 0.3 * (cq < T21.shut[0] ? seg(cq, T21.open[0], T21.open[1]) : 1 - seg(cq, T21.shut[0], T21.shut[1]))
    /* the file: out of the drawer in the officer's hand, over the counter, in the clerk's hands, on the clerk's own cabinet */
    let k = 1
    if (cq < T21.lift[0] + 0.1) k = 0
    else if (cq < T21.lift[1] + 0.02) {
      handWorld('R', ob.sh, r, ob.h, root, camera, a, 0)
      atDepth(a, camera, cab.z0 + 0.12, file.position)
      file.position.y -= 0.07
    } else if (cq < T21.take) {
      const q = seg(cq, T21.lift[1], T21.back[0])
      handWorld('R', ob.sh, r, ob.h, root, camera, a, 0)
      atDepth(a, camera, cab.z0 + 0.12, b)
      b.y -= 0.07
      rigToWorld({ x: 199, y: 254 }, ob.h, root, camera, a)
      towardCamera(a, camera, 0.06)
      b.lerp(a, q)
      if (cq > T21.back[1]) {
        handWorld('L', ob.sh, l, ob.h, root, camera, a, 0.06)
        a.x -= 0.07
        b.lerp(a, seg(cq, T21.back[1], T21.give - 0.1))
      }
      file.position.copy(b)
    } else if (cq < T21.stow[1]) {
      handWorld('R', kb.sh, kR(cq), kb.h, kb.root, camera, a, 0.06)
      a.x += 0.07
      rigToWorld({ x: 199, y: 262 }, kb.h, kb.root, camera, b)
      towardCamera(b, camera, 0.06)
      a.lerp(b, seg(cq, T21.take, T21.read))
      if (cq > 6.0) {
        handWorld('L', kb.sh, kL(cq), kb.h, kb.root, camera, b, 0)
        atDepth(b, camera, lerp(-0.9, -0.76, seg(cq, 6.0, 6.3)), b)
        b.x -= 0.05
        a.lerp(b, seg(cq, 6.0, 6.2))
      }
      file.position.copy(a)
    } else {
      file.position.set(X21.own + 0.15, CH + 0.13, -0.76)
      k = 1 - seg(cq, T21.fade[0], T21.fade[1])
    }
    file.visible = k > 0.02
    file.scale.setScalar(Math.max(0.001, k))
    file.quaternion.copy(camera.quaternion)
  }
}

/** a database: three round shelves with a narrow gap between them, a light on each */
const DB = { r: 0.29, h: 0.29, gap: 0.05 }
const DB_TOP = 0.03 + 3 * DB.h + 2 * DB.gap
function database(scene: THREE.Scene, x: number, tint: string, light: string, glow: string) {
  const m = glowM(glow, tint, { roughness: 0.35 })
  const capM = mat(light, { roughness: 0.35, emissive: new THREE.Color(light), emissiveIntensity: 0.15 })
  scene.add(cyl(DB.r - 0.02, DB.r - 0.02, DB_TOP - 0.02, mat('#F4F7FF', { roughness: 0.5 }), [x, (DB_TOP - 0.02) / 2, BZ], 44))
  const dots: THREE.MeshStandardMaterial[] = []
  for (let k = 0; k < 3; k++) {
    const y = 0.03 + k * (DB.h + DB.gap)
    scene.add(cyl(DB.r, DB.r, DB.h - 0.012, m, [x, y + DB.h / 2 - 0.006, BZ], 48), cyl(DB.r - 0.01, DB.r, 0.012, capM, [x, y + DB.h - 0.006, BZ], 48))
    for (let i = 0; i < 2; i++) {
      const dm = glowM('#FFFFFF', '#FFFFFF')
      dm.emissiveIntensity = 0.5
      dots.push(dm)
      const a = -0.42 + i * 0.2
      scene.add(flat(sphere(0.02, dm, [x + Math.sin(a) * DB.r, y + DB.h * 0.5, BZ + Math.cos(a) * DB.r])))
    }
  }
  return (w: number) => (m.emissiveIntensity = 0.5 * w)
}

function setupT21Concept(kit: StageKit): Update {
  const { scene } = kit
  plainRoom(kit)
  const x = { odb: -1.4, order: -0.62, product: 0.66, pdb: 1.44 }
  const orderDb = database(scene, x.odb, '#3B6FF0', '#8FB2FF', '#5B8CFF')
  const productDb = database(scene, x.pdb, '#1FA18B', '#7FDCC9', '#25D9B4')
  const order = service(scene, x.order, 'order')
  const product = service(scene, x.product, 'product')
  link(scene, x.odb + DB.r, x.order - SB.w / 2, 0.42)
  link(scene, x.order + SB.w / 2, x.product - SB.w / 2, 0.42)
  link(scene, x.product + SB.w / 2, x.pdb - DB.r, 0.42)
  const TOP = SB.h + 0.16
  const oP = P(x.order, TOP, BZ + 0.12)
  const pP = P(x.product, TOP, BZ + 0.12)
  const dP = P(x.pdb, DB_TOP + 0.12, BZ + 0.05)
  const ask = request()
  const inner = request()
  const res = answer()
  scene.add(ask, inner, res.g)
  const rows = [0, 1, 2].map((r) => {
    const m = box(0.18, 0.04, 0.04, glowM(['#22C55E', '#2D63FB', '#FF9F43'][r], ['#22C55E', '#2D63FB', '#FF9F43'][r]), [0, 0, 0], 0.012)
    ;(m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.35
    flat(m)
    scene.add(m)
    return m
  })
  const p = new THREE.Vector3()
  const clk = slideClock('t21', scene, devHold(HOLD21), [])
  return (t: number) => {
    const c = mod(clk.time(t), L21)
    order(Math.max(hold(c, 0, 0.15, 0.6, 0.9), hold(c, 4.9, 5.2, 6.6, 7.0)))
    product(hold(c, 1.0, 1.2, 4.2, 4.5))
    productDb(hold(c, 1.9, 2.1, 3.3, 3.6))
    orderDb(0)
    send(ask, c, oP, pP, 0.2, 1.2)
    send(inner, c, pP, dP, 1.5, 2.05)
    rows.forEach((m, r) => {
      const u = (c - (2.45 + r * 0.22)) / 0.75
      m.visible = u > 0 && u < 1
      if (!m.visible) return
      p.lerpVectors(P(x.pdb, DB_TOP + 0.03, BZ), P(x.product, TOP + 0.055 - r * 0.055, BZ + 0.13), sm(u))
      m.position.copy(p)
      m.position.y += Math.sin(u * Math.PI) * 0.28
    })
    route(res.g, c, [[3.3, 4.2, pP, pP], [4.2, 5.05, pP, oP]], 6.7)
    res.rows.forEach((m, r) => (m.visible = c >= 3.12 + r * 0.22))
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
  T05Everyday: card('t05-one-person-restaurant', 't05', setupT05Everyday, devHold(HOLD05)),
  T05Concept: card('t05-monolith', 't05', setupT05Concept, devHold(HOLD05)),
  T13Everyday: card('t13-restaurant-team', 't13', setupT13Everyday, devHold(HOLD13)),
  T13Concept: card('t13-services', 't13', setupT13Concept, devHold(HOLD13)),
  T21Everyday: card('t21-bank-departments', 't21', setupT21Everyday, devHold(HOLD21)),
  T21Concept: card('t21-service-data', 't21', setupT21Concept, devHold(HOLD21)),
}
export const css = ''

