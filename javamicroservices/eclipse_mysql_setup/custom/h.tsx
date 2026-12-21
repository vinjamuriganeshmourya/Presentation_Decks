/**
 * Java Microservices session 1 (Eclipse & MySQL Setup): the three 3D analogy pairs.
 *   T03-AN  J_T03Everyday / J_T03Concept   a kitchen with everything within reach / one IDE for every task
 *   T11-AN  J_T11Everyday / J_T11Concept   a number in your head vs a contacts app / app memory vs a database
 *   T19-AN  J_T19Everyday / J_T19Concept   a waiter and the kitchen staff / the controller and the repository
 * Helpers carried from Cloud Computing Session 23 custom/h.tsx (and Session 22's typist desk). No text on any card.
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
  frontM.customProgramCacheKey = () => 's23h-front-' + key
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
/** a texture redrawn on demand at its own supersampling (big screens: 2x keeps the upload small) */
function liveTexS(w: number, h: number, ss: number, draw: (g: CanvasRenderingContext2D, s: number) => void) {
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
/** a typing hand: fingers curled onto the keys (Session 22 h.tsx) */
function typingHand(p: Pose, side: 'L' | 'R', w: number, tap: number) {
  to(p, `f${side}1` as keyof Pose, 0.42 + 0.25 * tap, w)
  to(p, `f${side}2` as keyof Pose, 0.5 - 0.2 * tap, w)
  to(p, `f${side}3` as keyof Pose, 0.55, w)
  to(p, `f${side}4` as keyof Pose, 0.6, w)
  to(p, `t${side}` as keyof Pose, 0.45, w)
  to(p, `spread${side}` as keyof Pose, 0.15, w)
  to(p, `palm${side}` as keyof Pose, 0.05, w)
}
/* the three-quarter typing arms (Session 22): the near arm crosses in front of the body to the keys, the far arm's
   forearm reaches forward, its elbow bent the way a side view shows it */
const TWIST = 8
const TYPE_L: Arm = { s: -12, e: 66 }
const TYPE_R: Arm = { s: 6, e: -80 }
/** a hand flat under a plate (a waiter's carry) */
function palmUp(p: Pose, side: 'L' | 'R', w: number) {
  for (const k of [1, 2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 0.15, w)
  to(p, `t${side}` as keyof Pose, 0.3, w)
  to(p, `spread${side}` as keyof Pose, 0.35, w)
  to(p, `palm${side}` as keyof Pose, 0.85, w)
}

/* ================================================================== T03 · a kitchen within reach / one IDE */

/*
 * TR 3: "A kitchen keeps the stove, knives and ingredients within reach. An IDE does the same for coding, so you don't
 * move between separate places for each task."
 *
 *   everyday: one cook at one counter: bowl, board        concept: one developer at one screen: editor, run, debug
 *   with knife, stove; she never walks away
 *   0.3-1.35  takes a tomato from the bowl to the board   types the first lines into the editor
 *   1.5-3.3   picks up the knife and slices it            types two more lines
 *   3.65-4.45 scoops the slices into the pan               presses Run: the run button glows, output appears
 *   4.7-6.3   stirs the pan (steam)                        debugs: a breakpoint, the paused line, a step
 *   6.3-6.8   back to rest                                 back to rest
 *   6.9-7.2   the slices are cooked into the sauce          the new lines are saved away (the editor as at 0)
 */
const L03 = 7.2
const F03 = 144
const HOLD03 = 5.3
const CAM03: V3 = [0, 1.58, 2.25]
const AT03: V3 = [0, 1.2, -0.55]
const FOV03 = 31
const CT3 = 0.9
const CZ3 = -0.45
const X3 = { bowl: -0.56, board: -0.08, stove: 0.55 }
const T03 = { grab: 0.75, put: 1.3, knife: 1.75, cuts: [2.2, 2.65, 3.1], down: 3.55, scoop: 3.95, pan: 4.45, spoon: 4.7, stir: [4.75, 6.25] as const, rest: 6.75, gone: [6.0, 6.9] as const }

/** the slices' spread on the board after `cuts` cuts (0 a whole tomato) */
const cutsAt = (c: number) => T03.cuts.filter((t) => c >= t).length

function setupT03Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#E8EFF9')
  setCam(camera, CAM03, AT03, FOV03)
  lights(scene, [0, 1.0, -0.5], 1.9, 4)
  room(scene, { wall: '#F3F6FB', floor: tileTex('#E9E3D8', '#D9D1C2', 2, [8, 6]), trim: '#C9D3E6', wallZ: -1.4 })
  /* a tiled splashback with a knife rail: everything at arm's length */
  scene.add(flat(box(6, 0.66, 0.02, mat('#ffffff', { map: tileTex('#FFFFFF', '#D6E0EE', 4, [12, 2]), roughness: 0.4 }), [0, CT3 + 0.4, -1.33])))
  scene.add(flat(box(0.7, 0.03, 0.02, mat('#8E98AA', { metalness: 0.6, roughness: 0.3 }), [-0.62, CT3 + 0.5, -1.3])))
  ;[-0.84, -0.7, -0.56, -0.42].forEach((x, i) => {
    scene.add(flat(box(0.03, 0.12, 0.012, mat('#2C3545', { roughness: 0.5 }), [x, CT3 + 0.56, -1.29], 0.005)))
    scene.add(flat(box(0.035, 0.16 - i * 0.015, 0.006, mat('#D8DEE8', { metalness: 0.8, roughness: 0.2 }), [x, CT3 + 0.4, -1.29], 0.004)))
  })
  /* the counter */
  scene.add(box(2.6, 0.05, 0.7, mat('#F4F1EA', { roughness: 0.35 }), [0, CT3 - 0.025, CZ3 + 0.12], 0.01))
  scene.add(box(2.5, CT3 - 0.06, 0.62, mat('#3E6FD8', { roughness: 0.55 }), [0, (CT3 - 0.06) / 2, CZ3 + 0.1], 0.01))
  for (let i = -1; i <= 1; i++) {
    scene.add(flat(box(0.74, 0.58, 0.012, mat('#4B7CE2', { roughness: 0.5 }), [i * 0.8, 0.4, CZ3 + 0.42], 0.01)))
    scene.add(flat(box(0.14, 0.02, 0.02, mat('#E8ECF4', { metalness: 0.6, roughness: 0.3 }), [i * 0.8, 0.62, CZ3 + 0.44])))
  }
  /* the bowl of tomatoes (left), the board and knife (middle), the stove with a pan of sauce (right) */
  const tomM = mat('#E0463A', { roughness: 0.4 })
  const tom = (r: number) => {
    const g = new THREE.Group()
    const s = sphere(r, tomM, [0, 0, 0])
    s.scale.set(1, 0.86, 1)
    g.add(s)
    g.add(flat(cyl(0.004, 0.006, 0.014, mat('#3E8E50'), [0, r * 0.88, 0], 8)))
    return g
  }
  scene.add(cyl(0.15, 0.1, 0.09, mat('#F4F7FD', { roughness: 0.35 }), [X3.bowl, CT3 + 0.045, CZ3], 28))
  ;[[-0.05, 0.01], [0.05, -0.02], [0.0, 0.05], [-0.02, -0.06]].forEach(([dx, dz]) => {
    const t = tom(0.045)
    t.position.set(X3.bowl + dx, CT3 + 0.1, CZ3 + dz)
    scene.add(t)
  })
  scene.add(box(0.46, 0.025, 0.28, mat('#D9B27C', { roughness: 0.6 }), [X3.board, CT3 + 0.012, CZ3], 0.008))
  /* the stove: a black hob, a glowing ring under the pan, two knobs at the front */
  scene.add(box(0.5, 0.03, 0.42, mat('#1E2433', { roughness: 0.25, metalness: 0.3 }), [X3.stove, CT3 + 0.015, CZ3], 0.01))
  const ringM = glowM('#FF6A2B', '#4A2A22')
  const ring = mesh(new THREE.TorusGeometry(0.11, 0.012, 10, 40), ringM, [X3.stove, CT3 + 0.032, CZ3])
  ring.rotation.x = -Math.PI / 2
  scene.add(ring)
  for (const dx of [-0.12, 0.12]) scene.add(cyl(0.025, 0.025, 0.03, mat('#C9D1DE', { metalness: 0.5 }), [X3.stove + dx, CT3 + 0.04, CZ3 + 0.18], 16))
  const panM = mat('#3A4254', { metalness: 0.6, roughness: 0.35 })
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.07, 36, 1, true), panM)
  pan.position.set(X3.stove, CT3 + 0.07, CZ3)
  scene.add(pan)
  scene.add(cyl(0.13, 0.13, 0.008, panM, [X3.stove, CT3 + 0.038, CZ3], 36))
  const handle = box(0.24, 0.022, 0.035, mat('#2C3545', { roughness: 0.5 }), [X3.stove + 0.26, CT3 + 0.09, CZ3 + 0.05], 0.008)
  handle.rotation.y = -0.35
  scene.add(handle)
  scene.add(cyl(0.135, 0.135, 0.012, mat('#C8462F', { roughness: 0.3 }), [X3.stove, CT3 + 0.085, CZ3], 36))
  const steamM = new THREE.MeshBasicMaterial({ map: haloTex('rgba(255,255,255,0.9)'), transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })
  const steam = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), steamM.clone())
    scene.add(m)
    return m
  })

  /* the cook: one person, apron and cap, behind the counter */
  const cb = body(who(CAST_PRESETS.meera, { name: 'Cook', hair: { style: 'bun' }, outfit: { top: 'blouse', topColor: '#14B8A6', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', earrings: true, watch: false } }), [0, 0, -0.98], 1.7)
  const top = (x: number, dy = 0, dz = 0) => P(x, CT3 + dy, CZ3 + dz)
  const restL = top(-0.3, 0.03, -0.02)
  const restR = top(0.24, 0.015, 0.08)
  const bowlP = top(X3.bowl, 0.11, 0)
  const tomBoard = top(X3.board - 0.11, 0.05, 0)
  const holdL = top(X3.board - 0.16, 0.08, 0.01)
  const knifeRest = top(X3.board + 0.12, 0.03, 0.07)
  const chopUp = top(X3.board - 0.02, 0.15, 0.02)
  const scoopP = top(X3.board - 0.1, 0.05, 0)
  const panP = top(X3.stove - 0.02, 0.2, 0)
  const spoonP = top(X3.stove + 0.06, 0.24, 0.02)
  const handL = (c: number, out: THREE.Vector3) =>
    track(c, [[0.3, restL], [T03.grab, bowlP], [T03.grab + 0.08, bowlP], [T03.put, tomBoard], [T03.put + 0.15, holdL], [T03.down, holdL], [T03.down + 0.35, restL]], out)
  const chopY = (c: number) => {
    let y = 0
    for (const t of T03.cuts) y = Math.max(y, hold(c, t - 0.18, t - 0.02, t + 0.02, t + 0.2))
    return y
  }
  const handR = (c: number, out: THREE.Vector3) => {
    if (c >= T03.knife + 0.12 && c < T03.down - 0.15) {
      out.copy(chopUp)
      out.y -= 0.09 * chopY(c)
      out.x -= 0.03 * (cutsAt(c) - 1)
      return out
    }
    if (c >= T03.stir[0] && c < T03.stir[1]) {
      const a = ((c - T03.stir[0]) / (T03.stir[1] - T03.stir[0])) * TAU * 3
      return out.set(spoonP.x + Math.sin(a) * 0.05, spoonP.y, spoonP.z - (1 - Math.cos(a)) * 0.04)
    }
    return track(c, [[1.45, restR], [T03.knife, knifeRest], [T03.knife + 0.12, chopUp], [T03.down - 0.15, chopUp], [T03.down, knifeRest], [T03.down + 0.12, knifeRest], [T03.scoop, scoopP], [T03.pan, panP], [T03.spoon, spoonP], [T03.stir[1], spoonP], [T03.rest, restR]], out)
  }
  const look = (c: number) => {
    /* the eyes follow the working hand */
    if (c < 1.45) return { x: -0.7 * hold(c, 0.2, 0.45, 0.9, 1.1) - 0.15 * hold(c, 0.9, 1.1, 1.3, 1.5), y: 0.75 }
    if (c < T03.down + 0.3) return { x: -0.15, y: 0.85 }
    if (c < T03.rest) return { x: lerp(-0.15, 0.55, seg(c, T03.scoop + 0.1, T03.pan)), y: 0.7 }
    return { x: lerp(0.55, 0, seg(c, T03.rest - 0.2, T03.rest + 0.3)), y: lerp(0.7, 0.2, seg(c, T03.rest - 0.2, T03.rest + 0.3)) }
  }
  const wl = new THREE.Vector3()
  const wr = new THREE.Vector3()
  const arms = (c: number): [Arm, Arm] => [armAt(cb, 'L', handL(c, wl), camera, 'side'), armAt(cb, 'R', handR(c, wr), camera, 'side')]
  const pose = (p: Pose, c: number) => {
    const [l, r] = arms(c)
    setArms(p, l, r)
    grip(p, 'L', c > T03.grab - 0.05 && c < T03.put + 0.1 ? 0.85 : c >= T03.put + 0.1 && c < T03.down ? 0.55 : 0.2)
    grip(p, 'R', (c > T03.knife - 0.05 && c < T03.down) || (c > T03.spoon - 0.05 && c < T03.stir[1] + 0.05) ? 0.85 : c > T03.scoop - 0.1 && c < T03.pan ? 0.5 : 0.2)
    const lk = look(c)
    lookAt(p, lk.x, 1, lk.y)
  }
  const HB = devHold(HOLD03)
  const sp = person({ config: cb.cfg, dress: cookDress, seed: 3103, faces: [[0, 'neutral'], [0.5, 'thinking'], [1.6, 'neutral'], [T03.pan, 'happy'], [T03.rest, 'proud'], [7.0, 'neutral']], pose, loop: L03, height: cb.h, frames: F03, redraw, holdT: HB })
  sp.object.position.copy(cb.root)
  scene.add(sp.object)
  const front = frontArms(scene, sp, cb, camera, 'j03', 0.3, false)

  /* the moving things: the tomato in the hand, then on the board; its slices; the knife; the spoon */
  const whole = tom(0.045)
  scene.add(whole)
  const sliceM = mat('#E8564A', { roughness: 0.45 })
  const inner = mat('#F7B2A4', { roughness: 0.6 })
  const slices = [0, 1, 2, 3].map(() => {
    const g = new THREE.Group()
    const s = cyl(0.04, 0.04, 0.016, sliceM, [0, 0, 0], 22)
    s.rotation.z = Math.PI / 2
    g.add(s)
    const f = flat(cyl(0.032, 0.032, 0.018, inner, [0, 0, 0], 22))
    f.rotation.z = Math.PI / 2
    g.add(f)
    scene.add(g)
    return g
  })
  const knife = new THREE.Group()
  knife.add(box(0.1, 0.022, 0.024, mat('#2C3545', { roughness: 0.5 }), [0.05, 0, 0], 0.008))
  const blade = box(0.17, 0.05, 0.004, mat('#DDE3EC', { metalness: 0.85, roughness: 0.18 }), [-0.085, -0.012, 0], 0.003)
  knife.add(blade)
  scene.add(knife)
  const spoon = new THREE.Group()
  const woodM = mat('#B9874E', { roughness: 0.55 })
  spoon.add(cyl(0.009, 0.009, 0.3, woodM, [0, 0.15, 0], 10))
  const bowlS = sphere(0.03, woodM, [0, 0.0, 0])
  bowlS.scale.set(1, 0.5, 1.3)
  spoon.add(bowlS)
  scene.add(spoon)
  const panIn = P(X3.stove, CT3 + 0.095, CZ3)
  const clk = slideClock('J03', scene, HB, [sp])
  const hw = new THREE.Vector3()
  const tmp = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  return (t: number) => {
    const c = mod(clk.time(t), L03)
    sp.update(c, camera)
    const cq = frameT(c, L03, F03)
    const [al, ar] = arms(cq)
    front(al, ar)
    const flame = 0.75 + 0.25 * Math.sin(c * 9)
    ringM.emissiveIntensity = 1.4 * flame
    /* the tomato: in the bowl's hand, then on the board under the holding hand until the first cut */
    const n = cutsAt(cq)
    whole.visible = cq > T03.grab && n === 0
    if (cq > T03.grab && cq < T03.put) {
      handWorld('L', cb.sh, al, cb.h, cb.root, camera, hw, 0)
      atDepth(hw, camera, CZ3, tmp)
      whole.position.set(tmp.x, tmp.y - 0.03, tmp.z)
    } else whole.position.copy(tomBoard).setY(CT3 + 0.065)
    /* the slices: fanned on the board, then in the scooping hand, then into the sauce */
    slices.forEach((s, i) => {
      const onBoard = P(X3.board - 0.16 + i * 0.03 * (1 + 0.25 * n), CT3 + 0.065, CZ3)
      let k = 1
      if (cq < T03.cuts[0] || cq >= T03.gone[1]) k = 0
      if (cq >= T03.scoop && cq < T03.pan) {
        handWorld('R', cb.sh, ar, cb.h, cb.root, camera, hw, 0)
        atDepth(hw, camera, CZ3, tmp)
        s.position.set(tmp.x - 0.04 + i * 0.03, tmp.y - 0.035, tmp.z)
      } else if (cq >= T03.pan) {
        s.position.set(panIn.x - 0.06 + i * 0.04, panIn.y + 0.01, panIn.z + (i % 2 ? 0.03 : -0.03))
        k = 1 - seg(cq, T03.gone[0], T03.gone[1])
        s.rotation.y = i * 0.8
      } else {
        s.position.copy(onBoard)
        s.rotation.y = 0
      }
      s.visible = k > 0.01
      s.scale.setScalar(Math.max(0.001, k))
    })
    /* the knife: on the board, or in the right hand blade-down over the tomato */
    if (cq > T03.knife && cq < T03.down) {
      handWorld('R', cb.sh, ar, cb.h, cb.root, camera, hw, 0)
      atDepth(hw, camera, CZ3 + 0.02, tmp)
      knife.position.copy(tmp)
      knife.rotation.set(0, 0, 0.12)
    } else {
      knife.position.copy(knifeRest).setY(CT3 + 0.026)
      knife.rotation.set(0, 0.25, 0)
    }
    /* the spoon: its handle in the hand while stirring, its bowl in the sauce */
    let tipX = spoonP.x
    let tipZ = spoonP.z
    if (cq > T03.spoon && cq < T03.stir[1] + 0.05) {
      handWorld('R', cb.sh, ar, cb.h, cb.root, camera, hw, 0)
      atDepth(hw, camera, spoonP.z, tmp)
      tipX = tmp.x
      tipZ = tmp.z
    }
    const base = P(lerp(panIn.x, tipX, 0.25), panIn.y + 0.005, lerp(panIn.z, tipZ, 0.25))
    const dir = P(tipX - base.x, CT3 + 0.3 - base.y, tipZ - base.z).normalize()
    spoon.position.copy(base)
    spoon.quaternion.setFromUnitVectors(up, dir)
    /* steam over the pan, stronger while stirring */
    const st = 0.35 + 0.65 * hold(cq, T03.pan, T03.stir[0], T03.stir[1], T03.rest + 0.3)
    steam.forEach((m, i) => {
      const ph = mod(c / 1.8 + i / 3, 1)
      m.position.set(X3.stove - 0.05 + i * 0.05, CT3 + 0.14 + ph * 0.32, CZ3 - 0.02)
      m.scale.setScalar(0.6 + ph * 0.9)
      ;(m.material as THREE.MeshBasicMaterial).opacity = st * 0.55 * Math.sin(ph * Math.PI)
      m.quaternion.copy(camera.quaternion)
    })
  }
}

/* the IDE on the screen: a toolbar (run, debug), files at the left, the editor, the console under it. No words. */
const IDE_W = 330
const IDE_H = 206
/** the editor's lines: [indent, width, colour]; the first five are there from the start, the last three are typed */
const CODE_LINES: [number, number, string][] = [
  [0, 70, '#8FB4FF'], [0, 110, '#D2B4FF'], [12, 60, '#8FB4FF'], [12, 96, '#E8EEF8'], [0, 14, '#D2B4FF'],
  [0, 92, '#8FB4FF'], [12, 120, '#86EFAC'], [12, 74, '#FCA5A5'],
]
const BASE_LINES = 5
/** the screen's state: typed chunks (0..12), run 0..3 (glow, bars), debug 0..3 (dot, paused line, stepped) */
function ideDraw(g: CanvasRenderingContext2D, s: number) {
  const typed = s % 16
  const run = Math.floor(s / 16) % 8
  const dbg = Math.floor(s / 128) % 8
  rr(g, 0, 0, IDE_W, IDE_H, 8, '#0E1524')
  /* toolbar: the run button (green, a play triangle) and the debug button (a bug), the pause mark while paused */
  rr(g, 0, 0, IDE_W, 26, 8, '#1B2536')
  g.fillStyle = '#1B2536'
  g.fillRect(0, 14, IDE_W, 12)
  for (let k = 0; k < 3; k++) rr(g, 10 + k * 22, 8, 14, 10, 3, '#33415C')
  const glow = run >= 1 && run <= 3
  if (glow) {
    g.fillStyle = 'rgba(34,197,94,0.35)'
    g.beginPath()
    g.arc(250, 13, 14, 0, TAU)
    g.fill()
  }
  g.fillStyle = glow ? '#22C55E' : '#1E8E4A'
  g.beginPath()
  g.arc(250, 13, 9, 0, TAU)
  g.fill()
  g.fillStyle = '#FFFFFF'
  g.beginPath()
  g.moveTo(247, 8)
  g.lineTo(255, 13)
  g.lineTo(247, 18)
  g.closePath()
  g.fill()
  const paused = dbg >= 2
  g.fillStyle = paused ? '#FF8A3D' : '#B4642F'
  g.beginPath()
  g.arc(276, 13, 9, 0, TAU)
  g.fill()
  g.fillStyle = '#FFFFFF'
  g.beginPath()
  g.ellipse(276, 14, 3.5, 4.5, 0, 0, TAU)
  g.fill()
  g.strokeStyle = '#FFFFFF'
  g.lineWidth = 1.2
  for (const d of [-1, 1]) {
    g.beginPath()
    g.moveTo(276 + d * 3, 12)
    g.lineTo(276 + d * 7, 10)
    g.moveTo(276 + d * 3, 16)
    g.lineTo(276 + d * 7, 18)
    g.stroke()
  }
  if (paused) {
    rr(g, 296, 6, 24, 14, 4, 'rgba(255,138,61,0.25)')
    rr(g, 302, 8, 4, 10, 1.5, '#FF8A3D')
    rr(g, 310, 8, 4, 10, 1.5, '#FF8A3D')
  }
  /* files */
  rr(g, 0, 26, 64, IDE_H - 26, 0, '#141D2E')
  for (let k = 0; k < 6; k++) {
    rr(g, 8 + (k % 3 ? 8 : 0), 36 + k * 16, 9, 8, 2, k % 3 ? '#FF8A3D' : '#F2B33D')
    rr(g, 22 + (k % 3 ? 8 : 0), 38 + k * 16, 30 - (k % 3 ? 8 : 0), 4, 2, '#5D6B82')
  }
  /* the editor */
  const y0 = 36
  const lh = 12.5
  const shown = BASE_LINES + Math.ceil(typed / 4)
  const pausedLine = dbg >= 2 ? (dbg >= 3 ? 6 : 5) : -1
  for (let i = 0; i < Math.min(CODE_LINES.length, shown); i++) {
    const [ind, w, col] = CODE_LINES[i]
    const y = y0 + i * lh
    if (i === pausedLine) rr(g, 66, y - 3, IDE_W - 70, lh - 1, 2, 'rgba(242,179,61,0.3)')
    g.fillStyle = '#4A5873'
    g.fillRect(72, y + 1, 6, 3)
    let ww = w
    if (i >= BASE_LINES && i === shown - 1 && typed % 4) ww = (w * (typed % 4)) / 4
    rr(g, 88 + ind, y, ww, 5, 2.5, col)
    if (i >= BASE_LINES && i === shown - 1 && typed < 12) rr(g, 90 + ind + ww, y - 2, 2, 9, 1, '#E8EEF8')
  }
  if (dbg >= 1) {
    g.fillStyle = '#EF4444'
    g.beginPath()
    g.arc(70, y0 + 5 * lh + 2.5, 3.6, 0, TAU)
    g.fill()
  }
  /* the console */
  rr(g, 64, 148, IDE_W - 64, 58, 0, '#0A101C')
  g.fillStyle = '#1B2536'
  g.fillRect(64, 148, IDE_W - 64, 9)
  const bars = Math.min(3, run)
  for (let k = 0; k < bars; k++) rr(g, 76, 164 + k * 11, [140, 100, 120][k], 5, 2.5, k === 2 ? '#86EFAC' : '#A9B6C9')
  if (run >= 3) {
    g.fillStyle = '#22C55E'
    g.beginPath()
    g.arc(300, 186, 8, 0, TAU)
    g.fill()
    g.strokeStyle = '#FFFFFF'
    g.lineWidth = 2.2
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(296, 186)
    g.lineTo(299, 189)
    g.lineTo(304, 182)
    g.stroke()
  }
}
const ideState = (c: number) => {
  let typed = 0
  for (let k = 0; k < 3; k++) for (let j = 1; j <= 4; j++) if (c >= 0.45 + k * 0.95 + j * 0.2) typed = k * 4 + j
  let run = 0
  if (c >= 3.75) run = 1
  if (c >= 3.95) run = 2
  if (c >= 4.15) run = 3
  let dbg = 0
  if (c >= 4.85) dbg = 1
  if (c >= 5.05) dbg = 2
  if (c >= 5.65) dbg = 3
  if (c >= 6.3) dbg = 0
  if (c >= 6.95) {
    typed = 0
    run = 0
  }
  /* the run glow only while the program starts */
  const runS = run === 3 && c >= 4.6 ? 4 : run
  return typed + runS * 16 + dbg * 128
}

function setupT03Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, CAM03, AT03, FOV03)
  lights(scene, [0, 1.0, -0.5], 1.9, 4)
  room(scene, { wall: '#EEF2FA', floor: tileTex('#E3EAF8', '#C9D5EC', 2, [10, 8]), trim: '#1F2E63', wallZ: -1.4, glow: 0.45 })
  /* the developer stands at the left of a standing desk; one keyboard under both hands, one screen in front */
  const db = body(who(CAST_PRESETS.dev, { name: 'Developer', hair: { style: 'short' }, outfit: { top: 'polo', topColor: '#2D63FB', bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', beard: 'stubble', watch: true } }), [-0.62, 0, -0.9], 1.74)
  const hL = rigToWorld(handAt('L', db.sh, TYPE_L, TWIST), db.h, db.root, camera, new THREE.Vector3())
  const hR = rigToWorld(handAt('R', db.sh, TYPE_R, TWIST), db.h, db.root, camera, new THREE.Vector3())
  const kb = hL.clone().add(hR).multiplyScalar(0.5)
  towardCamera(kb, camera, 0.16)
  const deskH = kb.y - 0.03
  const rotY = -Math.PI / 2 + 1.0
  const back = new THREE.Vector3(0, 0, -0.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
  const mon = kb.clone().add(back)
  table(scene, (kb.x + mon.x) / 2 + 0.12, (kb.z + mon.z) / 2, 1.0, 0.66, deskH, '#FFFFFF', '#8E98AA')
  const kbG = new THREE.Group()
  kbG.add(box(0.4, 0.018, 0.14, mat('#C9D1DE', { metalness: 0.3, roughness: 0.4 }), [0, 0.009, 0], 0.006))
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) kbG.add(flat(box(0.03, 0.006, 0.03, mat('#F4F7FD', { roughness: 0.5 }), [-0.165 + k * 0.0367, 0.02, -0.042 + r * 0.04], 0.004)))
  kbG.position.set(kb.x, deskH, kb.z)
  kbG.rotation.y = rotY
  scene.add(kbG)
  /* the screen on its stand, turned to the developer */
  const ide = liveTexS(IDE_W, IDE_H, 3, ideDraw)
  const monG = new THREE.Group()
  monG.add(box(0.88, 0.57, 0.035, mat('#1F2E63', { roughness: 0.35, metalness: 0.2 }), [0, 0.42, -0.02], 0.015))
  monG.add(picture(ide.tex, 0.84, 0.525, [0, 0.42, 0.0], { transparent: false }))
  monG.add(box(0.05, 0.2, 0.04, mat('#5C6678', { metalness: 0.5, roughness: 0.35 }), [0, 0.1, -0.05]))
  monG.add(box(0.24, 0.015, 0.16, mat('#5C6678', { metalness: 0.5, roughness: 0.35 }), [0, 0.008, -0.04], 0.006))
  monG.position.set(mon.x, deskH, mon.z)
  monG.rotation.y = rotY + 0.18
  scene.add(monG)
  /* a mug and a plant: the desk is a place you stay at */
  scene.add(cyl(0.035, 0.032, 0.09, mat('#FF8A3D', { roughness: 0.4 }), [mon.x + 0.36, deskH + 0.045, mon.z + 0.12], 20))
  scene.add(cyl(0.06, 0.05, 0.1, mat('#F4F7FD', { roughness: 0.4 }), [mon.x + 0.42, deskH + 0.05, mon.z - 0.1], 20))
  for (let k = 0; k < 5; k++) {
    const leaf = sphere(0.05, mat('#3E8E50', { roughness: 0.8 }), [mon.x + 0.42 + Math.cos(k * 1.3) * 0.04, deskH + 0.14 + (k % 2) * 0.04, mon.z - 0.1 + Math.sin(k * 1.3) * 0.04])
    leaf.scale.set(1, 1.4, 1)
    scene.add(leaf)
  }
  /* the run glow and the debug glow on the screen's face */
  const runHalo = halo('rgba(34,197,94,0.9)', 0.11)
  const dbgHalo = halo('rgba(255,138,61,0.9)', 0.11)
  monG.add(runHalo, dbgHalo)
  runHalo.position.set(-0.84 / 2 + (250 / IDE_W) * 0.84, 0.42 + 0.525 / 2 - (13 / IDE_H) * 0.525, 0.01)
  dbgHalo.position.set(-0.84 / 2 + (310 / IDE_W) * 0.84, 0.42 + 0.525 / 2 - (13 / IDE_H) * 0.525, 0.01)

  const typingW = (c: number) => hold(c, 0.3, 0.45, 3.2, 3.35)
  const tapOf = (c: number, side: 0 | 1) => Math.max(0, Math.sin(c * 26 + side * Math.PI))
  /* a single key press for run (3.65), for the breakpoint (4.8) and the step (5.6) */
  const press = (c: number) => Math.max(hold(c, 3.55, 3.65, 3.7, 3.8), hold(c, 4.72, 4.8, 4.85, 4.95), hold(c, 5.5, 5.58, 5.63, 5.72))
  const arms = (c: number): [Arm, Arm] => {
    const ty = typingW(c)
    const tl = tapOf(c, 0) * ty
    const tr = tapOf(c, 1) * ty + press(c)
    return [{ s: TYPE_L.s, e: TYPE_L.e + 4 * tl }, { s: TYPE_R.s, e: TYPE_R.e - 4 * tr }]
  }
  const pose = (p: Pose, c: number) => {
    const [l, r] = arms(c)
    setArms(p, l, r)
    p.twist += TWIST
    const ty = typingW(c)
    typingHand(p, 'L', 1, tapOf(c, 0) * ty)
    typingHand(p, 'R', 1, tapOf(c, 1) * ty + press(c))
    to(p, 'headTurn', 0.42, 1)
    to(p, 'lookX', 0.85, 1)
    to(p, 'headNod', 0.12, 1)
    to(p, 'lookY', 0.2 + 0.25 * ty, 1)
  }
  const HB = devHold(HOLD03)
  const sp = person({ config: db.cfg, seed: 3104, faces: [[0, 'neutral'], [0.5, 'thinking'], [3.6, 'neutral'], [4.2, 'happy'], [4.85, 'thinking'], [5.7, 'happy'], [6.4, 'proud'], [7.0, 'neutral']], pose, loop: L03, height: db.h, frames: F03, redraw, holdT: HB })
  sp.object.position.copy(db.root)
  scene.add(sp.object)
  const front = frontArms(scene, sp, db, camera, 'j03c', 0.34)
  const clk = slideClock('J03', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L03)
    sp.update(c, camera)
    const cq = frameT(c, L03, F03)
    const [l, r] = arms(cq)
    front(l, r, TWIST)
    ide.paint(ideState(c))
    setOp(runHalo, 0.8 * hold(c, 3.7, 3.85, 4.45, 4.65) * (0.85 + 0.15 * Math.sin(c * 8)))
    setOp(dbgHalo, 0.8 * hold(c, 5.0, 5.15, 6.15, 6.35) * (0.85 + 0.15 * Math.sin(c * 6)))
  }
}

/* ================================================================== T11 · a number in your head / app memory vs a database */

/*
 * TR 11: "Numbers remembered in your head can be forgotten, but numbers saved in a contacts app stay there. A database
 * is that saved list for an application."
 *
 *   everyday: a person, a thought bubble of digits,      concept: an app whose memory holds three rows, a database
 *   a phone on a stand with the contacts list            cylinder holding the same rows
 *   0-1.1     the number is in the bubble                 the rows are in memory and in the database
 *   1.1-2.6   the digits fade one by one (forgotten)       the app restarts: its memory rows are lost
 *   3.0-4.5   she looks at the phone: the number is there the database's rows glow: still there
 *   4.7-6.4   the digits come back from the phone          the rows load back from the database into memory
 */
const L11 = 8
const F11 = 160
const HOLD11 = 3.55
const CAM11: V3 = [0, 1.5, 3.0]
const AT11: V3 = [-0.05, 1.28, -0.5]
const FOV11 = 32
const DIGITS = '98450 12376'
const NDIG = 10
const T11 = { fade: [1.1, 2.6] as const, look: [3.0, 4.6] as const, tap: [3.35, 3.7] as const, back: [4.7, 6.4] as const }
/** how much of digit k (0..9) is in the head at loop time c */
const digitIn = (c: number, k: number) => {
  const f = T11.fade[0] + (k / NDIG) * (T11.fade[1] - T11.fade[0])
  const b = T11.back[0] + (k / NDIG) * (T11.back[1] - T11.back[0] - 0.25)
  return c < b ? 1 - seg(c, f, f + 0.3) : seg(c, b, b + 0.25)
}
const bubbleDraw = (g: CanvasRenderingContext2D, s: number) => {
  const W = 240
  /* a cloud: overlapping circles, white, a soft blue rim */
  const puffs: [number, number, number][] = [[60, 76, 46], [110, 56, 52], [168, 64, 48], [196, 86, 38], [130, 96, 44], [70, 98, 36], [40, 88, 30]]
  g.fillStyle = '#C9D8F7'
  for (const [x, y, r] of puffs) {
    g.beginPath()
    g.arc(x, y, r + 3, 0, TAU)
    g.fill()
  }
  g.fillStyle = '#FFFFFF'
  for (const [x, y, r] of puffs) {
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.fill()
  }
  g.font = "700 26px 'DM Sans', system-ui, sans-serif"
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let k = 0
  const cw = 16
  const x0 = W / 2 - (DIGITS.length * cw) / 2 + cw / 2 - 2
  for (let i = 0; i < DIGITS.length; i++) {
    const ch = DIGITS[i]
    if (ch === ' ') continue
    const a = ((s >> (k * 3)) & 7) / 7
    g.fillStyle = `rgba(1,70,199,${a.toFixed(3)})`
    g.fillText(ch, x0 + i * cw, 80 + (1 - a) * 6)
    k++
  }
}
/** the bubble's state: three bits of opacity per digit */
const bubbleState = (c: number) => {
  let s = 0
  for (let k = 0; k < NDIG; k++) s |= Math.round(digitIn(c, k) * 7) << (k * 3)
  return s
}
const ROW_COL = ['#FF8A3D', '#2D63FB', '#14B8A6', '#E4578F']
const ROW_DIG = ['90011 45678', DIGITS, '81234 55120', '70456 98761']
const phoneDraw = (g: CanvasRenderingContext2D, s: number) => {
  const W = 120
  const H = 230
  rr(g, 0, 0, W, H, 14, '#FFFFFF')
  rr(g, 0, 0, W, 34, 14, '#2D63FB')
  g.fillStyle = '#2D63FB'
  g.fillRect(0, 20, W, 14)
  /* a person glyph in the header (the contacts app's mark) */
  g.fillStyle = '#FFFFFF'
  g.beginPath()
  g.arc(W / 2, 13, 5, 0, TAU)
  g.fill()
  g.beginPath()
  g.ellipse(W / 2, 25, 9, 5, 0, Math.PI, TAU)
  g.fill()
  for (let r = 0; r < 4; r++) {
    const y = 44 + r * 44
    const lit = r === 1 && s > 0
    rr(g, 6, y, W - 12, 38, 8, lit ? '#E3ECFF' : '#F6F8FC')
    if (lit) {
      g.strokeStyle = '#2D63FB'
      g.lineWidth = 2.5
      g.beginPath()
      g.roundRect(6, y, W - 12, 38, 8)
      g.stroke()
    }
    g.fillStyle = ROW_COL[r]
    g.beginPath()
    g.arc(22, y + 19, 10, 0, TAU)
    g.fill()
    g.fillStyle = '#FFFFFF'
    g.beginPath()
    g.arc(22, y + 16, 3.5, 0, TAU)
    g.fill()
    g.beginPath()
    g.ellipse(22, y + 25, 6, 3.5, 0, Math.PI, TAU)
    g.fill()
    rr(g, 38, y + 9, 44, 5, 2.5, '#C9D5EC')
    g.font = "700 10px 'DM Sans', system-ui, sans-serif"
    g.textAlign = 'left'
    g.textBaseline = 'middle'
    g.fillStyle = lit ? '#0146C7' : '#5B6B82'
    g.fillText(ROW_DIG[r], 38, y + 27)
  }
}

function setupT11Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EAF0FA')
  setCam(camera, CAM11, AT11, FOV11)
  lights(scene, [0, 1.0, -0.5], 1.9, 4)
  room(scene, { wall: '#F3F6FB', floor: tileTex('#E9E3D8', '#D9D1C2', 2, [8, 6]), trim: '#C9D3E6', wallZ: -1.4 })
  /* a window on the wall and a sofa edge: a living room */
  scene.add(flat(box(1.0, 0.8, 0.04, mat('#FFFFFF', { roughness: 0.5 }), [-1.3, 1.6, -1.36])))
  scene.add(flat(box(0.9, 0.7, 0.03, mat('#BFD6FF', { roughness: 0.2, emissive: new THREE.Color('#BFD6FF'), emissiveIntensity: 0.5 }), [-1.3, 1.6, -1.33])))
  /* the side table with the phone standing on it, its screen to the room */
  const TX = -0.04
  const TZ = -0.42
  const TH = 0.98
  scene.add(cyl(0.2, 0.2, 0.03, mat('#C9A273', { roughness: 0.5 }), [TX, TH - 0.015, TZ], 36))
  scene.add(cyl(0.03, 0.03, TH - 0.03, mat('#8E7A5C', { roughness: 0.5 }), [TX, (TH - 0.03) / 2, TZ], 16))
  scene.add(cyl(0.16, 0.18, 0.025, mat('#8E7A5C', { roughness: 0.5 }), [TX, 0.012, TZ], 30))
  const phoneT = liveTex(120, 230, phoneDraw)
  const phone = new THREE.Group()
  phone.add(box(0.17, 0.31, 0.014, mat('#1F2E63', { roughness: 0.3, metalness: 0.3 }), [0, 0, -0.008], 0.012))
  phone.add(picture(phoneT.tex, 0.155, 0.295, [0, 0, 0.0], { transparent: false }))
  phone.position.set(TX, TH + 0.17, TZ - 0.03)
  phone.rotation.set(-0.18, -0.28, 0)
  scene.add(phone)
  const stand = box(0.08, 0.04, 0.1, mat('#5C6678', { roughness: 0.4 }), [TX, TH + 0.02, TZ - 0.02], 0.01)
  scene.add(stand)
  /* the person */
  const pb = body(who(CAST_PRESETS.ananya, { name: 'Friend', outfit: { top: 'kurta', topColor: '#FF8A3D', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', earrings: true } }), [-0.5, 0, -0.5], 1.64)
  const screenPt = phone.localToWorld(new THREE.Vector3(0, 0.03, 0.02))
  const rest: [Arm, Arm] = [REST, REST]
  const tapA = armAt(pb, 'R', screenPt, camera, 'side')
  const arms = (c: number): [Arm, Arm] => [rest[0], mixArm(REST, tapA, hold(c, T11.tap[0] - 0.3, T11.tap[0], T11.tap[1], T11.tap[1] + 0.35))]
  const pose = (p: Pose, c: number) => {
    const [l, r] = arms(c)
    setArms(p, l, r)
    pointHand(p, hold(c, T11.tap[0] - 0.3, T11.tap[0], T11.tap[1], T11.tap[1] + 0.35), 'R')
    /* the head: up at the bubble, down and out to the phone, back up as the number returns */
    lookAt(p, 0.35, hold(c, -1, 0, 0.9, 1.1) + hold(c, 6.4, 6.7, 9, 9), -0.6)
    lookAt(p, 0.2, hold(c, 1.0, 1.3, 2.7, 3.0), -0.2)
    to(p, 'headTilt', 6, hold(c, 2.2, 2.5, 2.8, 3.0))
    lookAt(p, 0.95, hold(c, 3.0, 3.25, 4.5, 4.8), 0.55)
    lookAt(p, 0.5, hold(c, 4.8, 5.1, 6.2, 6.5), -0.5)
  }
  const HB = devHold(HOLD11)
  const sp = person({ config: pb.cfg, seed: 3111, faces: [[0, 'happy'], [1.2, 'thinking'], [2.0, 'worried'], [2.7, 'confused'], [3.2, 'surprised'], [3.8, 'happy'], [6.4, 'proud']], pose, loop: L11, height: pb.h, frames: F11, redraw, holdT: HB })
  sp.object.position.copy(pb.root)
  scene.add(sp.object)
  const front = frontArms(scene, sp, pb, camera, 'j11', 0.25)
  /* the thought bubble over the head, two small puffs leading to it */
  const bubT = liveTex(240, 140, bubbleDraw)
  const bub = picture(bubT.tex, 0.72, 0.42, [-0.22, 2.02, -0.45], { depthWrite: false })
  scene.add(bub)
  const puffM = mat('#FFFFFF', { roughness: 0.5, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.35 })
  const puffs = [sphere(0.026, puffM, [-0.42, 1.74, -0.45]), sphere(0.04, puffM, [-0.36, 1.81, -0.45])]
  puffs.forEach((m) => scene.add(m))
  /* the digits travelling back from the phone's row to the bubble */
  const dotM = new THREE.MeshBasicMaterial({ color: '#2D63FB', transparent: true, toneMapped: false })
  const dots = Array.from({ length: NDIG }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 10), dotM.clone())
    scene.add(m)
    return m
  })
  const rowPt = phone.localToWorld(new THREE.Vector3(0.0, 0.05, 0.02))
  const bubPt = (k: number) => P(-0.22 - 0.2 + (k / (NDIG - 1)) * 0.4, 2.02, -0.44)
  const clk = slideClock('J11', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L11)
    sp.update(c, camera)
    const cq = frameT(c, L11, F11)
    const r = arms(cq)[1]
    front(null, hold(cq, T11.tap[0] - 0.3, T11.tap[0], T11.tap[1], T11.tap[1] + 0.35) > 0.05 ? r : null)
    bubT.paint(bubbleState(c))
    bub.quaternion.copy(camera.quaternion)
    phoneT.paint(c >= T11.look[0] + 0.3 && c < T11.back[1] ? 1 : 0)
    dots.forEach((d, k) => {
      const b = T11.back[0] + (k / NDIG) * (T11.back[1] - T11.back[0] - 0.25)
      const u = (c - (b - 0.45)) / 0.45
      d.visible = u > 0 && u < 1
      if (!d.visible) return
      d.position.lerpVectors(rowPt, bubPt(k), sm(u))
      d.position.y += Math.sin(u * Math.PI) * 0.12
      ;(d.material as THREE.MeshBasicMaterial).opacity = Math.sin(u * Math.PI) * 0.9 + 0.1
    })
  }
}

/** the app's face: its window mark, dark while restarting */
const appFaceDraw = (g: CanvasRenderingContext2D, s: number) => {
  const dark = s === 1
  rr(g, 0, 0, 200, 250, 16, dark ? '#1A2238' : '#F7F9FD')
  rr(g, 40, 70, 120, 92, 12, dark ? '#2A3550' : '#2D63FB')
  rr(g, 40, 70, 120, 22, 12, dark ? '#33415C' : '#1F4FD8')
  rr(g, 52, 104, 42, 46, 6, dark ? '#33415C' : '#FFFFFF')
  rr(g, 102, 104, 46, 18, 5, dark ? '#33415C' : '#C9D8FF')
  rr(g, 102, 130, 46, 18, 5, dark ? '#33415C' : '#C9D8FF')
}
/** the memory board: a chip edge, three row slots; empty while restarting */
const memDraw = (g: CanvasRenderingContext2D, s: number) => {
  const W = 200
  const dark = s >= 100
  const rows = s % 10
  rr(g, 0, 0, W, 150, 10, dark ? '#222B42' : '#EAF0FB')
  g.fillStyle = dark ? '#33415C' : '#F2B33D'
  for (let k = 0; k < 9; k++) g.fillRect(12 + k * 21, 140, 12, 10)
  for (let r = 0; r < 3; r++) {
    const y = 12 + r * 42
    rr(g, 12, y, W - 24, 34, 7, dark ? '#283149' : '#FFFFFF')
    if (r < rows && !dark) {
      g.fillStyle = ROW_COL[r]
      g.beginPath()
      g.arc(32, y + 17, 9, 0, TAU)
      g.fill()
      rr(g, 50, y + 10, 90, 6, 3, '#8FA6D6')
      rr(g, 50, y + 20, 60, 6, 3, '#C9D5EC')
    }
  }
}
/** the database's label: the same three rows, glowing while they are read */
const dbDraw = (g: CanvasRenderingContext2D, s: number) => {
  const W = 200
  rr(g, 0, 0, W, 130, 12, 'rgba(255,255,255,0.96)')
  for (let r = 0; r < 3; r++) {
    const y = 12 + r * 38
    const lit = s === 1 || s === 2 + r
    rr(g, 14, y, W - 28, 30, 7, lit ? '#E3ECFF' : '#F4F7FC')
    if (lit) {
      g.strokeStyle = '#2D63FB'
      g.lineWidth = 2.5
      g.beginPath()
      g.roundRect(14, y, W - 28, 30, 7)
      g.stroke()
    }
    g.fillStyle = ROW_COL[r]
    g.beginPath()
    g.arc(34, y + 15, 8, 0, TAU)
    g.fill()
    rr(g, 50, y + 8, 80, 5, 2.5, '#8FA6D6')
    rr(g, 50, y + 17, 56, 5, 2.5, '#C9D5EC')
  }
}
const refreshTex = () =>
  canvasTex(64, 64, (g) => {
    g.strokeStyle = '#FFFFFF'
    g.lineWidth = 7
    g.lineCap = 'round'
    g.beginPath()
    g.arc(32, 32, 20, -0.4, Math.PI * 1.55)
    g.stroke()
    g.fillStyle = '#FFFFFF'
    g.beginPath()
    g.moveTo(50, 8)
    g.lineTo(54, 28)
    g.lineTo(34, 22)
    g.closePath()
    g.fill()
  })

function setupT11Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, CAM11, AT11, FOV11)
  lights(scene, [0, 1.0, -0.5], 1.9, 4)
  room(scene, { wall: '#EEF2FA', floor: tileTex('#E3EAF8', '#C9D5EC', 2, [10, 8]), trim: '#1F2E63', wallZ: -1.4, glow: 0.45 })
  /* the app: a tall cabinet where the person stands, its face the app; its memory on top, where her thoughts are */
  const AX = -0.5
  scene.add(box(0.62, 0.06, 0.44, mat('#C9D3E6', { roughness: 0.5 }), [AX, 0.03, -0.55], 0.015))
  scene.add(box(0.5, 1.5, 0.36, mat('#2D63FB', { roughness: 0.4 }), [AX, 0.06 + 0.75, -0.55], 0.04))
  const faceT = liveTex(200, 250, appFaceDraw)
  scene.add(picture(faceT.tex, 0.4, 0.5, [AX, 1.12, -0.368], { transparent: false }))
  for (let k = 0; k < 3; k++) scene.add(flat(box(0.36, 0.025, 0.01, mat('#1F4FD8', { roughness: 0.5 }), [AX, 0.3 + k * 0.12, -0.366], 0.005)))
  const lampM = glowM('#22C55E', '#C9D1DE')
  scene.add(sphere(0.03, lampM, [AX + 0.16, 0.55, -0.36]))
  /* the memory: a board standing on the cabinet, three row slots on it */
  const appT = liveTex(200, 150, memDraw)
  scene.add(box(0.6, 0.06, 0.12, mat('#1F4FD8', { roughness: 0.4 }), [AX + 0.25, 1.6, -0.5], 0.015))
  scene.add(box(0.06, 0.08, 0.06, mat('#5C6678', { roughness: 0.4 }), [AX + 0.1, 1.6, -0.5], 0.01))
  scene.add(box(0.74, 0.5, 0.03, mat('#1F4FD8', { roughness: 0.35 }), [AX + 0.28, 1.88, -0.5], 0.02))
  scene.add(picture(appT.tex, 0.68, 0.45, [AX + 0.28, 1.88, -0.483], { transparent: false }))
  const refresh = picture(refreshTex(), 0.16, 0.16, [AX, 1.12, -0.35], { depthTest: false })
  refresh.renderOrder = 6
  scene.add(refresh)
  /* the database: three stacked discs on a stand, where the phone is; its rows on a label in front */
  const DX = 0.08
  const DY = 0.62
  scene.add(cyl(0.2, 0.24, DY, mat('#C9D3E6', { roughness: 0.5 }), [DX, DY / 2, -0.55], 32))
  const dbM = glowM('#7FA6FF', '#3B6FF0', { roughness: 0.35 })
  for (let k = 0; k < 3; k++) {
    scene.add(cyl(0.25, 0.25, 0.19, dbM, [DX, DY + 0.1 + k * 0.21, -0.55], 40))
    scene.add(flat(cyl(0.255, 0.255, 0.018, mat('#2449B8', { roughness: 0.4 }), [DX, DY + 0.2 + k * 0.21, -0.55], 40)))
  }
  scene.add(cyl(0.25, 0.25, 0.03, mat('#5B88FF', { roughness: 0.3 }), [DX, DY + 0.64, -0.55], 40))
  const dbT = liveTex(200, 130, dbDraw)
  const label = picture(dbT.tex, 0.34, 0.22, [DX, DY + 0.33, -0.28], { transparent: true })
  scene.add(label)
  const dbHalo = halo('rgba(91,136,255,0.9)', 0.9)
  dbHalo.position.set(DX, DY + 0.35, -0.85)
  scene.add(dbHalo)
  /* the rows travelling back from the database into memory */
  const tokM = glowM('#5B8CFF', '#F4F7FF', { roughness: 0.3 })
  tokM.emissiveIntensity = 0.7
  const toks = [0, 1, 2].map((r) => {
    const g = new THREE.Group()
    g.add(box(0.16, 0.05, 0.04, tokM, [0, 0, 0], 0.012))
    g.add(flat(sphere(0.016, mat(ROW_COL[r]), [-0.05, 0, 0.022])))
    scene.add(g)
    return g
  })
  const fromP = (r: number) => P(DX, DY + 0.4 - r * 0.07, -0.25)
  const toP = (r: number) => P(AX + 0.28, 1.98 - r * 0.11, -0.45)
  const back0 = (r: number) => T11.back[0] + r * 0.5
  const clk = slideClock('J11', scene, devHold(HOLD11), [])
  return (t: number) => {
    const c = mod(clk.time(t), L11)
    /* restart 1.1-2.6: dark face, the arrow turning, the lamp off; memory rows lost; rows come back from the database */
    const restarting = c >= T11.fade[0] + 0.1 && c < T11.fade[1] + 0.1
    let rows = 3
    if (c >= T11.fade[0] + 0.1) rows = 0
    for (let r = 0; r < 3; r++) if (c >= back0(r) + 0.5) rows = r + 1
    if (c < T11.fade[0] + 0.1) rows = 3
    appT.paint((restarting ? 100 : 0) + rows)
    faceT.paint(restarting ? 1 : 0)
    refresh.visible = restarting
    refresh.rotation.z = -c * 5
    refresh.quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -c * 5))
    lampM.emissiveIntensity = restarting ? 0 : 1.6
    const look = hold(c, T11.look[0], T11.look[0] + 0.3, T11.look[1] - 0.2, T11.look[1])
    let lab = look > 0.5 ? 1 : 0
    for (let r = 0; r < 3; r++) if (c >= back0(r) - 0.05 && c < back0(r) + 0.5) lab = 2 + r
    dbT.paint(lab)
    dbM.emissiveIntensity = 0.5 * look
    setOp(dbHalo, 0.55 * look * (0.85 + 0.15 * Math.sin(c * 6)))
    dbHalo.quaternion.copy(camera.quaternion)
    toks.forEach((g, r) => {
      const u = (c - back0(r)) / 0.5
      g.visible = u > 0 && u < 1
      if (!g.visible) return
      g.position.lerpVectors(fromP(r), toP(r), sm(u))
      g.position.y += Math.sin(u * Math.PI) * 0.22
    })
  }
}

/* ================================================================== T19 · a waiter and the kitchen / the controller and the repository */

/*
 * TR 19: "In a restaurant, the waiter takes your order and the kitchen staff fetch the food. The controller takes the
 * request, and the repository fetches the data."
 *
 *   everyday: a diner at a table, a waiter, a kitchen    concept: a client, the controller, the repository with the
 *   pass with a cook behind it                           database behind it, on one path
 *   0.2-1.2   the diner orders, the waiter writes it      the request goes from the client to the controller
 *   1.3-3.3   the waiter walks to the kitchen pass        the controller passes the request on to the repository
 *   3.3-4.3   the cook puts the plate on the pass         the repository fetches rows from the database
 *   4.4-4.8   the waiter takes the plate                  the controller takes the result
 *   4.8-7.3   the waiter carries it back to the table     the response travels back to the client
 *   7.3-8.5   the diner is pleased                        the client shows the rows
 *   8.5-8.9   the plate clears                            the response clears
 */
const L19 = 9
const F19 = 162
const HOLD19 = 5.9
const CAM19: V3 = [-0.1, 1.42, 4.55]
const AT19: V3 = [-0.05, 1.0, -0.7]
const FOV19 = 34
const X19 = { table: -1.36, waiter: -0.42, stop: 0.36, pass: 1.2, wallZ: -1.06 }
const T19 = { order: [0.2, 1.2] as const, out: [1.3, 3.3] as const, plate: [3.3, 4.2] as const, take: [4.4, 4.8] as const, back: [4.85, 6.8] as const, set: [6.8, 7.3] as const, clear: [8.5, 8.9] as const }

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

function setupT19Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#F3EDE4')
  setCam(camera, CAM19, AT19, FOV19)
  lights(scene, [0, 1.0, -0.7], 1.9, 5)
  room(scene, { wall: '#F6EFE6', floor: tileTex('#D9C2A3', '#C7AE8C', 2, [9, 6]), trim: '#B98B5C', wallZ: -1.95, glow: 0.25 })
  /* the kitchen behind the pass: tiles, a hood, a stove top */
  scene.add(flat(box(2.0, 1.0, 0.02, mat('#ffffff', { map: tileTex('#FFFFFF', '#D6E0EE', 4, [8, 4]), roughness: 0.4 }), [1.25, 1.35, -1.92])))
  scene.add(box(0.8, 0.3, 0.4, mat('#C9D1DE', { metalness: 0.6, roughness: 0.3 }), [1.25, 2.05, -1.72], 0.02))
  scene.add(box(1.6, 0.9, 0.5, mat('#AFB9C9', { metalness: 0.5, roughness: 0.35 }), [1.25, 0.45, -1.68], 0.02))
  /* the partition with the pass window and its shelf */
  const wallM = mat('#E7D3B8', { roughness: 0.9 })
  const WZ = X19.wallZ
  scene.add(flat(box(0.3, 2.4, 0.12, wallM, [0.58, 1.2, WZ])))
  scene.add(flat(box(0.45, 2.4, 0.12, wallM, [1.98, 1.2, WZ])))
  scene.add(flat(box(1.25, 0.98, 0.12, wallM, [1.28, 0.49, WZ])))
  scene.add(flat(box(1.25, 0.66, 0.12, wallM, [1.28, 2.07, WZ])))
  const shelfY = 1.0
  scene.add(box(1.35, 0.04, 0.3, mat('#B98B5C', { roughness: 0.5 }), [1.28, shelfY, WZ + 0.06], 0.01))
  /* the diner's table: a round top, a long cloth, a chair back behind */
  const TT = 0.74
  scene.add(cyl(0.4, 0.4, 0.03, mat('#FFFFFF', { roughness: 0.6 }), [X19.table, TT - 0.015, -0.5], 40))
  scene.add(cyl(0.4, 0.42, TT - 0.03, mat('#F8F4EC', { roughness: 0.8 }), [X19.table, (TT - 0.03) / 2, -0.5], 40))
  scene.add(flat(cyl(0.425, 0.425, 0.05, mat('#2D63FB', { roughness: 0.6 }), [X19.table, 0.05, -0.5], 40)))
  scene.add(box(0.46, 0.5, 0.05, mat('#9C6B43', { roughness: 0.6 }), [X19.table - 0.05, 0.88, -1.0], 0.02))
  scene.add(cyl(0.03, 0.03, 0.14, mat('#E9EEF6', { roughness: 0.2, transparent: true, opacity: 0.6 }), [X19.table - 0.18, TT + 0.07, -0.38], 16))
  scene.add(box(0.03, 0.005, 0.16, mat('#C9D1DE', { metalness: 0.7 }), [X19.table + 0.19, TT + 0.004, -0.4]))
  const plateM = mat('#FFFFFF', { roughness: 0.3 })
  const food = new THREE.Group()
  food.add(cyl(0.14, 0.1, 0.02, plateM, [0, 0.01, 0], 32))
  const mound = sphere(0.075, mat('#F2C23D', { roughness: 0.6 }), [0, 0.03, 0])
  mound.scale.set(1, 0.45, 1)
  food.add(mound)
  food.add(flat(sphere(0.025, mat('#E0463A', { roughness: 0.5 }), [0.04, 0.05, 0.02])))
  food.add(flat(sphere(0.02, mat('#3E9E4E', { roughness: 0.5 }), [-0.04, 0.05, -0.01])))
  flat(food)
  scene.add(food)
  const plateOnTable = P(X19.table + 0.05, TT + 0.002, -0.33)
  const plateOnShelf = P(0.86, shelfY + 0.022, WZ + 0.06)

  /* the people */
  const dinerB = body(who(CAST_PRESETS.arjun, { name: 'Diner', outfit: { top: 'shirt', topColor: '#D5D8EB', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', beard: 'short', belt: true } }), [X19.table - 0.06, -0.4, -0.85], 1.66)
  const wRoot = P(X19.waiter, 0, -0.3)
  const waiterB = body(who(CAST_PRESETS.kabir, { name: 'Waiter', hair: { style: 'sidePart' }, outfit: { top: 'shirt', topColor: '#FFFFFF', bottom: 'trousers', bottomColor: '#1F2E63', shoeColor: '#1A1A22' }, accessories: { glasses: 'none', beard: 'none' } }), [X19.waiter, 0, -0.3], 1.72)
  const chefB = body(who(CAST_PRESETS.rohan, { name: 'Cook', gender: 'male', hair: { style: 'short' }, outfit: { top: 'tshirt', topColor: '#FF8A3D', bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', beard: 'short', watch: true } }), [1.22, 0, -1.42], 1.74)

  /* waiter: the pad in the left hand at the chest, the pen hand beside it; the plate carried flat on the right palm */
  const padL = ik2('L', waiterB.sh, { x: 150, y: 345 }, false)
  const penR = ik2('R', waiterB.sh, { x: 196, y: 330 }, false)
  const carryR = ik2('R', waiterB.sh, { x: 300, y: 318 }, true)
  const wx = (c: number) => {
    if (c < T19.out[0]) return X19.waiter
    if (c < T19.out[1]) return lerp(X19.waiter, X19.stop, (c - T19.out[0]) / (T19.out[1] - T19.out[0]))
    if (c < T19.back[0]) return X19.stop
    if (c < T19.back[1]) return lerp(X19.stop, X19.waiter, (c - T19.back[0]) / (T19.back[1] - T19.back[0]))
    return X19.waiter
  }
  const walking = (c: number) => (c > T19.out[0] && c < T19.out[1]) || (c > T19.back[0] && c < T19.back[1]) ? 1 : 0
  /** the waiter's right arm at loop time c, for a root at x */
  const wArmR = (c: number, x: number): Arm => {
    const root = P(x, 0, -0.3)
    const bb = { ...waiterB, root }
    if (c < T19.order[1] + 0.1) return mixArm(REST, penR, hold(c, 0.05, 0.25, T19.order[1] - 0.1, T19.order[1] + 0.1))
    if (c >= T19.take[0] - 0.35 && c < T19.take[1]) {
      const reach = armAt(bb, 'R', plateOnShelf.clone().add(P(0.06, 0.02, 0)), camera, 'side')
      return c < T19.take[0] ? mixArm(REST, reach, seg(c, T19.take[0] - 0.35, T19.take[0])) : mixArm(reach, carryR, seg(c, T19.take[0] + 0.05, T19.take[1]))
    }
    if (c >= T19.take[1] && c < T19.set[0]) return carryR
    if (c >= T19.set[0] && c < T19.set[1] + 0.35) {
      const put = armAt(bb, 'R', plateOnTable.clone().add(P(0.0, 0.03, 0)), camera, 'side')
      return c < T19.set[1] ? mixArm(carryR, put, seg(c, T19.set[0], T19.set[1])) : mixArm(put, REST, seg(c, T19.set[1], T19.set[1] + 0.35))
    }
    return REST
  }
  const carrying = (c: number) => c >= T19.take[0] + 0.05 && c < T19.set[1]
  const wPose = (p: Pose, c: number) => {
    const w = walking(c)
    const r = wArmR(c, wx(c))
    setArms(p, padL, r)
    if (w && !carrying(c)) {
      p.shoulderR = 5 - swing(c, w)
      p.elbowR = 10
    }
    walkLegs(p, c, w, c < 4 ? 1 : -1)
    grip(p, 'L', 0.8)
    if (carrying(c)) palmUp(p, 'R', 1)
    else grip(p, 'R', c < T19.order[1] ? 0.7 : 0.25)
    /* writing: a small scribble of the pen hand */
    if (c < T19.order[1]) p.elbowR += 4 * Math.sin(c * 30) * hold(c, 0.3, 0.4, 1.0, 1.1)
    lookAt(p, -0.85, hold(c, -1, 0, 0.3, 0.45), 0.1)
    lookAt(p, -0.2, hold(c, 0.35, 0.5, 1.0, 1.2), 0.85)
    lookAt(p, 0.8, hold(c, 3.3, 3.5, 4.75, 4.95), -0.1)
    lookAt(p, -0.4, hold(c, 6.8, 7.0, 7.6, 7.9), 0.5)
    lookAt(p, -0.85, hold(c, 7.8, 8.1, 9, 9), 0.1)
  }
  /* the cook passes the plate up through the window onto the shelf */
  const chefHand = (c: number, out: THREE.Vector3) => track(c, [[T19.plate[0], P(1.12, 0.92, -1.3)], [T19.plate[0] + 0.5, P(1.0, shelfY + 0.08, -1.12)], [T19.plate[1], plateOnShelf.clone().add(P(0.06, 0.05, 0))], [T19.plate[1] + 0.4, P(1.25, 0.95, -1.3)]], out)
  const ch = new THREE.Vector3()
  const chefArm = (c: number) => (c >= T19.plate[0] && c < T19.plate[1] + 0.4 ? armAt(chefB, 'R', chefHand(c, ch), camera, 'side') : REST)
  const chefHolds = (c: number) => c >= T19.plate[0] + 0.05 && c < T19.plate[1]
  const cPose = (p: Pose, c: number) => {
    setArms(p, REST, chefArm(c))
    if (chefHolds(c)) palmUp(p, 'R', 1)
    lookAt(p, -0.6, hold(c, T19.plate[0], T19.plate[0] + 0.3, T19.plate[1], T19.plate[1] + 0.3), 0.5)
    lookAt(p, -0.9, hold(c, T19.plate[1] + 0.3, T19.plate[1] + 0.5, T19.take[1], T19.take[1] + 0.3), 0.1)
  }
  const dPose = (p: Pose, c: number) => {
    /* ordering: an open hand toward the waiter; served: a look down at the plate */
    const talk = hold(c, 0.15, 0.35, 0.95, 1.2)
    setArms(p, REST, mixArm(REST, { s: 34, e: 58 }, talk))
    openHand(p, talk, 'R')
    lookAt(p, 0.85, hold(c, -1, 0, 1.2, 1.5) + hold(c, 6.6, 6.9, 9, 9) * (1 - hold(c, 7.3, 7.5, 8.3, 8.5)), -0.15)
    lookAt(p, 0.3, hold(c, 7.3, 7.5, 8.3, 8.5), 0.8)
    lookAt(p, 0.8, hold(c, 1.5, 1.8, 6.5, 6.8), -0.05)
  }
  const HB = devHold(HOLD19)
  const waiter = person({ config: waiterB.cfg, dress: withTop(WAISTCOAT), seed: 3191, faces: [[0, 'listening'], [1.3, 'happy'], [3.4, 'neutral'], [4.6, 'happy'], [7.3, 'proud'], [8.6, 'listening']], pose: wPose, loop: L19, height: waiterB.h, frames: F19, redraw, holdT: HB })
  const chef = person({ config: chefB.cfg, dress: cookDress, seed: 3192, faces: [[0, 'thinking'], [T19.plate[0], 'happy'], [T19.plate[1] + 0.2, 'proud'], [6.0, 'thinking']], pose: cPose, loop: L19, height: chefB.h, frames: F19, redraw, holdT: HB })
  const diner = person({ config: dinerB.cfg, seed: 3193, faces: [[0, 'happy'], [1.4, 'neutral'], [3.0, 'thinking'], [6.7, 'surprised'], [7.2, 'excited'], [8.0, 'happy']], pose: dPose, loop: L19, height: dinerB.h, frames: F19, redraw, holdT: HB, wide: 60 })
  chef.object.position.copy(chefB.root)
  diner.object.position.copy(dinerB.root)
  scene.add(waiter.object, chef.object, diner.object)
  /* the pad in the waiter's hand */
  const pad = new THREE.Group()
  pad.add(box(0.08, 0.11, 0.008, mat('#FFFFFF', { roughness: 0.6 }), [0, 0, 0], 0.004))
  for (let k = 0; k < 3; k++) pad.add(flat(box(0.05, 0.005, 0.002, mat('#8FA6D6'), [0, 0.025 - k * 0.022, 0.006])))
  flat(pad)
  scene.add(pad)
  const clk = slideClock('J19', scene, HB, [waiter, chef, diner])
  const hw = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L19)
    const cq = frameT(c, L19, F19)
    const x = wx(cq)
    wRoot.set(x, bob(walking(cq), cq), -0.3)
    waiter.object.position.copy(wRoot)
    ;[waiter, chef, diner].forEach((s) => s.update(c, camera))
    handWorld('L', waiterB.sh, padL, waiterB.h, wRoot, camera, hw, 0.05)
    pad.position.set(hw.x + 0.01, hw.y + 0.04, hw.z)
    pad.quaternion.copy(camera.quaternion)
    /* the plate: rising in the cook's hand, on the shelf, on the waiter's palm, on the table, then cleared */
    let k = 1
    if (cq < T19.plate[0] + 0.05) k = 0
    else if (chefHolds(cq)) {
      handWorld('R', chefB.sh, chefArm(cq), chefB.h, chefB.root, camera, hw, 0)
      food.position.set(hw.x, hw.y + 0.005, lerp(-1.3, WZ + 0.06, seg(cq, T19.plate[0], T19.plate[1])))
    } else if (cq < T19.take[0] + 0.05) food.position.copy(plateOnShelf)
    else if (carrying(cq)) {
      handWorld('R', waiterB.sh, wArmR(cq, x), waiterB.h, wRoot, camera, hw, 0)
      const z = cq < T19.take[1] ? lerp(WZ + 0.06, -0.24, seg(cq, T19.take[0], T19.take[1])) : cq >= T19.set[0] ? lerp(-0.24, plateOnTable.z, seg(cq, T19.set[0], T19.set[1])) : -0.24
      atDepth(hw, camera, z, food.position)
      food.position.y += 0.012
    } else {
      food.position.copy(plateOnTable)
      k = 1 - seg(cq, T19.clear[0], T19.clear[1])
    }
    food.visible = k > 0.01
    food.scale.setScalar(Math.max(0.001, k))
  }
}

/* the concept: glyphs on the blocks (no words) */
const glyphTex = (kind: 'route' | 'layers') =>
  canvasTex(96, 96, (g) => {
    rr(g, 0, 0, 96, 96, 18, '#2D63FB')
    g.strokeStyle = '#FFFFFF'
    g.fillStyle = '#FFFFFF'
    g.lineWidth = 6
    g.lineCap = 'round'
    g.lineJoin = 'round'
    if (kind === 'route') {
      /* a request in, handed on: an arrow in, a node, an arrow on */
      g.beginPath()
      g.moveTo(16, 48)
      g.lineTo(40, 48)
      g.moveTo(56, 48)
      g.lineTo(80, 48)
      g.moveTo(70, 38)
      g.lineTo(80, 48)
      g.lineTo(70, 58)
      g.stroke()
      g.beginPath()
      g.arc(48, 48, 9, 0, TAU)
      g.fill()
    } else {
      for (let k = 0; k < 3; k++) {
        const y = 30 + k * 16
        g.beginPath()
        g.moveTo(48, y - 10)
        g.lineTo(76, y)
        g.lineTo(48, y + 10)
        g.lineTo(20, y)
        g.closePath()
        g.globalAlpha = k === 0 ? 1 : 0.75
        g.fill()
        g.globalAlpha = 1
      }
    }
  })
/** the client's screen: a request row with a send button, then the rows of the response */
const clientDraw = (g: CanvasRenderingContext2D, s: number) => {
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
  if (s === 2) for (let r = 0; r < 3; r++) rr(g, 10, 28 + r * 14, [80, 64, 72][r], 7, 3.5, ['#86EFAC', '#8FB4FF', '#D2B4FF'][r])
}

function setupT19Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, CAM19, AT19, FOV19)
  lights(scene, [0, 1.0, -0.7], 1.9, 5)
  room(scene, { wall: '#EEF2FA', floor: tileTex('#E3EAF8', '#C9D5EC', 2, [10, 8]), trim: '#1F2E63', wallZ: -1.95, glow: 0.45 })
  /* the client: a laptop on the diner's table */
  const TT = 0.74
  table(scene, X19.table, -0.5, 0.62, 0.5, TT, '#FFFFFF', '#8E98AA')
  const cli = liveTex(120, 76, clientDraw)
  const lap = new THREE.Group()
  const lb = mat('#C9D1DE', { metalness: 0.4, roughness: 0.35 })
  lap.add(box(0.42, 0.018, 0.28, lb, [0, 0.009, 0], 0.006))
  const lid = new THREE.Group()
  lid.add(box(0.42, 0.27, 0.014, lb, [0, 0.135, 0], 0.006))
  lid.add(picture(cli.tex, 0.39, 0.245, [0, 0.138, 0.0085], { transparent: false }))
  lid.position.set(0, 0.018, -0.13)
  lid.rotation.x = -0.2
  lap.add(lid)
  lap.position.set(X19.table, TT, -0.5)
  lap.rotation.y = 0.25
  scene.add(lap)
  /* the controller: a pillar where the waiter stands; the repository: a pillar at the pass; a rail joins their tops at
     the height the plate is carried; the database stands behind the repository, where the kitchen is */
  const PY = 1.08
  const PZ = -0.5
  const pillar = (x: number, kind: 'route' | 'layers') => {
    const m = glowM('#5B8CFF', '#E8EEFA', { roughness: 0.4 })
    scene.add(box(0.5, 0.06, 0.4, mat('#C9D3E6', { roughness: 0.5 }), [x, 0.03, PZ], 0.015))
    scene.add(box(0.4, PY - 0.08, 0.3, m, [x, 0.06 + (PY - 0.08) / 2, PZ], 0.04))
    scene.add(picture(glyphTex(kind), 0.24, 0.24, [x, PY - 0.3, PZ + 0.155], { transparent: false }))
    return m
  }
  const CX = X19.waiter + 0.12
  const ctlM = pillar(CX, 'route')
  const repM = pillar(X19.pass, 'layers')
  scene.add(box(X19.pass - CX, 0.025, 0.06, mat('#9DB5E6', { roughness: 0.4 }), [(X19.pass + CX) / 2, PY - 0.0, PZ], 0.01))
  const DBX = X19.pass + 0.42
  const DBZ = -1.35
  const dbM = glowM('#7FA6FF', '#3B6FF0', { roughness: 0.35 })
  for (let k = 0; k < 3; k++) {
    scene.add(cyl(0.28, 0.28, 0.24, dbM, [DBX, 0.14 + k * 0.27, DBZ], 40))
    scene.add(flat(cyl(0.285, 0.285, 0.02, mat('#2449B8', { roughness: 0.4 }), [DBX, 0.27 + k * 0.27, DBZ], 40)))
  }
  scene.add(cyl(0.28, 0.28, 0.03, mat('#5B88FF', { roughness: 0.3 }), [DBX, 0.84, DBZ], 40))
  /* the request: a small envelope-like token; the response: a card that fills with three rows */
  const reqM = glowM('#FF8A3D', '#FFF3EA', { roughness: 0.3 })
  reqM.emissiveIntensity = 0.6
  const req = new THREE.Group()
  req.add(box(0.14, 0.1, 0.03, reqM, [0, 0, 0], 0.012))
  const flap = box(0.1, 0.01, 0.01, mat('#C2410C'), [0, 0.02, 0.017])
  req.add(flap)
  scene.add(req)
  const res = new THREE.Group()
  res.add(box(0.2, 0.15, 0.02, mat('#FFFFFF', { roughness: 0.4 }), [0, 0, 0], 0.012))
  const resRows = [0, 1, 2].map((r) => {
    const m = box(0.14, 0.022, 0.006, mat(['#22C55E', '#2D63FB', '#8A3FD1'][r], { roughness: 0.4 }), [0, 0.042 - r * 0.042, 0.013], 0.006)
    res.add(m)
    return m
  })
  scene.add(res)
  const rowsUp = [0, 1, 2].map(() => {
    const m = box(0.16, 0.035, 0.035, glowM('#5B8CFF', '#F4F7FF'), [0, 0, 0], 0.01)
    ;(m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.8
    scene.add(m)
    return m
  })
  const cliP = P(X19.table + 0.08, TT + 0.2, -0.35)
  const ctlP = P(CX, PY + 0.09, PZ)
  const repP = P(X19.pass, PY + 0.09, PZ)
  const glowAt = (c: number, a: number, b: number) => hold(c, a - 0.15, a, b, b + 0.2)
  const clk = slideClock('J19', scene, devHold(HOLD19), [])
  return (t: number) => {
    const c = mod(clk.time(t), L19)
    /* the request: client to controller, controller to repository */
    req.visible = c > T19.order[0] && c < T19.plate[0] + 0.2
    if (c < T19.out[0]) req.position.lerpVectors(cliP, ctlP, seg(c, T19.order[0] + 0.15, T19.order[1]))
    else req.position.lerpVectors(ctlP, repP, clamp01((c - T19.out[0]) / (T19.out[1] - T19.out[0])))
    req.position.y += 0.015 * Math.sin(c * 8)
    req.scale.setScalar(Math.max(0.001, 1 - seg(c, T19.plate[0], T19.plate[0] + 0.2)))
    cli.paint(c > 0.15 && c < 0.6 ? 1 : c > T19.set[1] && c < T19.clear[1] ? 2 : 0)
    ctlM.emissiveIntensity = 0.55 * Math.max(glowAt(c, T19.order[1] - 0.1, T19.out[0] + 0.2), glowAt(c, T19.back[1] - 0.1, T19.set[0] + 0.2))
    repM.emissiveIntensity = 0.55 * glowAt(c, T19.plate[0], T19.take[1])
    dbM.emissiveIntensity = 0.5 * glowAt(c, T19.plate[0] + 0.1, T19.plate[1])
    /* the rows rise from the database into the repository's result card */
    rowsUp.forEach((m, r) => {
      const a = T19.plate[0] + 0.1 + r * 0.25
      const u = (c - a) / 0.45
      m.visible = u > 0 && u < 1
      if (!m.visible) return
      m.position.lerpVectors(P(DBX, 0.86, DBZ), P(X19.pass, PY + 0.13 - r * 0.042, PZ), sm(u))
      m.position.y += Math.sin(u * Math.PI) * 0.25
    })
    /* the response: filled at the repository, carried back to the controller, then to the client, then cleared */
    let k = 1
    if (c < T19.plate[0] + 0.3) k = 0
    else if (c < T19.back[0]) res.position.copy(repP)
    else if (c < T19.back[1]) res.position.lerpVectors(repP, ctlP, (c - T19.back[0]) / (T19.back[1] - T19.back[0]))
    else if (c < T19.set[1]) res.position.lerpVectors(ctlP, cliP, seg(c, T19.back[1], T19.set[1]))
    else {
      res.position.copy(cliP)
      k = 1 - seg(c, T19.set[1] + 0.1, T19.set[1] + 0.4)
    }
    resRows.forEach((m, r) => (m.visible = c >= T19.plate[0] + 0.55 + r * 0.25))
    res.position.y += 0.012 * Math.sin(c * 6)
    res.visible = k > 0.01
    res.scale.setScalar(Math.max(0.001, k))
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
  J_T03Everyday: card('t03-kitchen', 'J03', setupT03Everyday, devHold(HOLD03)),
  J_T03Concept: card('t03-ide', 'J03', setupT03Concept, devHold(HOLD03)),
  J_T11Everyday: card('t11-head-vs-contacts', 'J11', setupT11Everyday, devHold(HOLD11)),
  J_T11Concept: card('t11-memory-vs-database', 'J11', setupT11Concept, devHold(HOLD11)),
  J_T19Everyday: card('t19-waiter-and-kitchen', 'J19', setupT19Everyday, devHold(HOLD19)),
  J_T19Concept: card('t19-controller-and-repository', 'J19', setupT19Concept, devHold(HOLD19)),
}
export const css = ''
