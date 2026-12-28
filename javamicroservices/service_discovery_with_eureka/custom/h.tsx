/**
 * Java Microservices, Service Discovery with Eureka: the 3D analogy pair of TR 4.
 *   T04-AN  T04Everyday / T04Concept   a contact whose number updates itself, then a call by name / the same with a registry
 * Helpers, the rooms, the service blocks and the messages carried from Service Communication with Feign custom/h.tsx.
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
  frontM.customProgramCacheKey = () => 's4jh-front-' + key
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

/** a mouth that talks: small, uneven openings while `w` is up */
function talk(p: Pose, c: number, w: number) {
  if (w <= 0) return
  const m = 0.3 + 0.34 * Math.abs(Math.sin(c * 12.4)) + 0.2 * Math.sin(c * 7.3)
  to(p, 'mouthOpen', Math.max(0.05, m), w)
  to(p, 'browL', 0.25, w * 0.6)
  to(p, 'browR', 0.25, w * 0.6)
}

const CAMR: V3 = [0.06, 1.5, 4.55]
const ATR: V3 = [0.06, 1.0, -0.7]
const FOVR = 35.5
const TIPR = 129 // elbow to the tip of a pointing finger, rig px
const DT = 0.74 // a desk top
const PZ = -0.45 // the middle of everything lying on a desk
/* a page or a phone lying flat, the right way up for the person behind the desk: its top edge is away from them, towards us */
const qPage = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(P(-1, 0, 0), P(0, 0, 1), P(0, 1, 0)))
/** the arm that puts the tip of a pointing finger on q, its elbow out at the side */
function tipArm(b: Body, side: 'L' | 'R', q: THREE.Vector3, camera: THREE.Camera): Arm {
  const r = worldToRig(q, b.root, b.h, camera)
  const a = ik2(side, b.sh, r, false, TIPR)
  const d = ik2(side, b.sh, r, true, TIPR)
  return a.s >= d.s ? a : d
}
/** a point keyed through places, eased from one to the next, lifted on the way by `up` */
function pathAt(c: number, keys: [number, THREE.Vector3, number?][], out: THREE.Vector3) {
  if (c <= keys[0][0]) return out.copy(keys[0][1])
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, pa] = keys[i]
    const [b, pb, up] = keys[i + 1]
    if (c <= b) {
      const k = seg(c, a, b)
      out.lerpVectors(pa, pb, k)
      out.y += (up ?? 0) * Math.sin(Math.PI * k)
      return out
    }
  }
  return out.copy(keys[keys.length - 1][1])
}
function desk(scene: THREE.Scene, x: number, w: number, front: string, panel: string) {
  scene.add(box(w, 0.05, 0.7, mat('#F7F3EA', { roughness: 0.4 }), [x, DT - 0.025, -0.42], 0.012))
  scene.add(box(w - 0.08, DT - 0.05, 0.6, mat(front, { roughness: 0.55 }), [x, (DT - 0.05) / 2, -0.42], 0.012))
  for (const q of [-1, 1]) scene.add(flat(box((w - 0.28) / 2, 0.52, 0.012, mat(panel, { roughness: 0.55 }), [x + (q * (w - 0.08)) / 4, 0.36, -0.113], 0.01)))
}
/** a mobile phone lying on the desk; its screen is redrawn by `draw(state)` */
const PW = 0.3
const PL = 0.6
function mobile(scene: THREE.Scene, x: number, body_: string, draw: (g: CanvasRenderingContext2D, s: number) => void) {
  const g = new THREE.Group()
  const live = liveTex(120, 246, draw)
  g.add(box(PW, PL, 0.026, mat(body_, { roughness: 0.3, metalness: 0.2 }), [0, 0, 0], 0.012), picture(live.tex, PW - 0.022, PL - 0.026, [0, 0, 0.0145]))
  g.position.set(x, DT + 0.014, PZ)
  g.quaternion.copy(qPage)
  scene.add(g)
  return { g, paint: live.paint }
}
/** a place on a lying phone's screen (texture px) as a world point */
const onPhone = (x: number, tx: number, ty: number) => P((tx - 60) * ((PW - 0.022) / 120), (123 - ty) * ((PL - 0.026) / 246), 0.02).applyQuaternion(qPage).add(P(x, DT + 0.02, PZ))
const disc = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  g.fill()
}
/** a head and shoulders in a circle: a contact */
const avatar = (g: CanvasRenderingContext2D, x: number, y: number, r: number, bg: string) => {
  disc(g, x, y, r, bg)
  g.save()
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  g.clip()
  disc(g, x, y - r * 0.2, r * 0.38, '#FFFFFF')
  disc(g, x, y + r * 0.92, r * 0.68, '#FFFFFF')
  g.restore()
}
const handset = (g: CanvasRenderingContext2D, x: number, y: number, s: number, a: number) => {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.strokeStyle = '#FFFFFF'
  g.lineCap = 'round'
  g.lineWidth = 5 * s
  g.beginPath()
  g.arc(0, 5 * s, 9 * s, Math.PI * 1.12, Math.PI * 1.88)
  g.stroke()
  for (const q of [-1, 1]) rr(g, q * 8.6 * s - 3.6 * s, 0, 7.2 * s, 7 * s, 2.4 * s, '#FFFFFF')
  g.restore()
}
/** a run of small lights along a curve: a call, a registration */
function pulseRun(scene: THREE.Scene, path: THREE.CatmullRomCurve3) {
  const dots = [0, 1, 2, 3, 4].map((i) => {
    const m = new THREE.MeshBasicMaterial({ color: '#FF8A3D', transparent: true, toneMapped: false, depthTest: false })
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.036 - i * 0.004, 18, 12), m)
    o.renderOrder = 9
    scene.add(o)
    return { o, m }
  })
  const hide = () => dots.forEach(({ o }) => (o.visible = false))
  const run = (c: number, t0: number, t1: number, dir: number, color: string) => {
    const u = (c - t0) / (t1 - t0)
    if (u <= 0 || u >= 1.12) return
    dots.forEach(({ o, m }, i) => {
      const q = clamp01(sm(clamp01(u)) - i * 0.03 * (1 - seg(u, 0.95, 1.1)))
      path.getPointAt(dir > 0 ? q : 1 - q, o.position)
      m.color.set(color)
      m.opacity = (1 - i * 0.15) * (1 - seg(u, 1, 1.12))
      o.visible = true
    })
  }
  return { hide, run }
}
/* ================================================================== T04 · contacts that update themselves / a registry that updates itself */

/*
 * TR 4: "A contacts app lets you call anyone by name without knowing the number. In the same way, a service registry lets one
 * service call another by name without knowing its address." Friend saves their number / service registers its address; number
 * changes, contact updated / address changes, registry updated.
 *
 *   left to right: the caller with the contacts app, the friend   order-service, the registry, product-service
 *   each half of the loop (the number changes twice, so the end is the start):
 *   0.42      the friend's number changes                         product-service gets a new address
 *   0.5-1.4   the contact in the caller's phone changes by itself the registry's entry changes by itself
 *   1.5-2.3   the caller taps the name, whatever the number is    order-service asks for the name, the address comes back
 *   2.3-3.1   the call goes out, the phone rings, it is answered  order-service calls product-service directly
 *   3.1-4.1   they talk                                           its answer comes back
 */
const HALF = 4.5
const L04 = HALF * 2
const F04 = 180
const HOLD04 = 1.36
const NUMS = [['#2D63FB', '#22C55E', '#FF9F43', '#8B5CF6'], ['#FF9F43', '#8B5CF6', '#2D63FB', '#22C55E']]
const T04 = { tap: 0.42, news: [0.5, 1.0] as const, flip: [0.95, 1.35] as const, press: 1.95, go: [2.05, 2.55] as const, pick: 3.08, end: 4.12 }
/** which half of the loop, the time in it, the number before and after the change */
const halfOf = (c: number) => {
  const h = c < HALF ? 0 : 1
  return { u: c - h * HALF, old: h, now: 1 - h }
}
const strip4 = (g: CanvasRenderingContext2D, num: number, x: number, y: number, w: number, h: number) => NUMS[num].forEach((col, i) => rr(g, x + (i * w) / 4, y, w / 4 - 3, h, 4, col))

const contactsDraw = (g: CanvasRenderingContext2D, s: number) => {
  /* s = mode * 10 + number; 0 the contacts, 1 the contact just updated, 2 the contact pressed, 3 calling, 4 connected */
  const mode = Math.floor(s / 10)
  const num = s % 10
  if (mode < 3) {
    rr(g, 0, 0, 120, 246, 14, '#FFFFFF')
    rr(g, 10, 12, 100, 20, 9, '#DCE6FB')
    disc(g, 21, 22, 5, '#5B7FD6')
    for (const [y, c] of [[42, '#F2B33D'], [178, '#8B5CF6']] as [number, string][]) {
      rr(g, 7, y, 106, 50, 11, '#F0F4FC')
      avatar(g, 29, y + 25, 15, c)
      rr(g, 51, y + 13, 44, 8, 4, '#A9B8D6')
      rr(g, 51, y + 29, 54, 9, 4, '#CFD9EC')
    }
    rr(g, 5, 98, 110, 74, 13, ['#2D63FB', '#22C55E', '#FF8A3D'][mode])
    rr(g, 9, 102, 102, 66, 10, mode === 2 ? '#FFE7D3' : '#F4F8FF')
    avatar(g, 28, 122, 14, '#1C9A86')
    rr(g, 49, 117, 52, 10, 5, '#26356B')
    strip4(g, num, 14, 143, 95, 18)
    return
  }
  rr(g, 0, 0, 120, 246, 14, mode === 3 ? '#1F2E63' : '#0F5F53')
  disc(g, 60, 88, 43, mode === 3 ? '#33457F' : '#2BB39C')
  avatar(g, 60, 88, 33, '#1C9A86')
  rr(g, 32, 146, 56, 10, 5, '#FFFFFF')
  disc(g, 60, 204, 20, '#E5484D')
  handset(g, 60, 202, 1, 0)
}
const friendDraw = (g: CanvasRenderingContext2D, s: number) => {
  /* 0 their own number, 1 it changes, 2 ringing, 3 connected */
  const mode = Math.floor(s / 10)
  const num = s % 10
  if (mode < 2) {
    const hot = mode === 1
    rr(g, 0, 0, 120, 246, 14, '#EEF3FF')
    avatar(g, 60, 58, 32, '#1C9A86')
    rr(g, 6, 108, 108, 58, 12, hot ? '#FF8A3D' : '#C5D5F8')
    rr(g, 9, 111, 102, 52, 10, '#FFFFFF')
    strip4(g, num, 14, 120, 95, 34)
    disc(g, 60, 204, 21, hot ? '#FF8A3D' : '#2D63FB')
    g.strokeStyle = '#FFFFFF'
    g.lineWidth = 5
    g.lineCap = 'round'
    g.beginPath()
    g.arc(60, 204, 9.5, -0.6, 3.9)
    g.stroke()
    return
  }
  rr(g, 0, 0, 120, 246, 14, mode === 2 ? '#1F2E63' : '#0F5F53')
  disc(g, 60, 84, 43, mode === 2 ? '#33457F' : '#2BB39C')
  avatar(g, 60, 84, 33, '#6E9BFF')
  rr(g, 32, 142, 56, 9, 4.5, '#FFFFFF')
  if (mode === 2) {
    disc(g, 30, 200, 19, '#E5484D')
    handset(g, 30, 198, 0.9, 0)
    disc(g, 90, 200, 19, '#22C55E')
    handset(g, 90, 198, 0.9, -2.3)
  } else {
    disc(g, 60, 200, 20, '#E5484D')
    handset(g, 60, 198, 1, 0)
  }
}
/** four coloured parts side by side, a number or an address; `set` shows one of the two, part by part */
function numberStrip(parent: THREE.Object3D, w: number, h: number, pos: V3) {
  const g = new THREE.Group()
  const sw = w / 4
  const cols = NUMS.map((n) => n.map((c) => new THREE.Color(c)))
  const parts = [0, 1, 2, 3].map((i) => {
    const m = mat('#FFFFFF', { roughness: 0.42, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0 })
    const o = flat(box(sw * 0.84, h, 0.026, m, [(i - 1.5) * sw, 0, 0], 0.01))
    g.add(o)
    return { o, m }
  })
  g.position.set(...pos)
  parent.add(g)
  return {
    g,
    set: (num: number, on: (i: number) => number, glow = 0) =>
      parts.forEach(({ o, m }, i) => {
        const k = clamp01(on(i))
        o.visible = k > 0.02
        o.scale.set(1, Math.max(0.02, k), 1)
        m.color.copy(cols[num][i])
        m.emissive.copy(cols[num][i])
        m.emissiveIntensity = 0.2 + 0.7 * glow
      }),
  }
}

function setupT04Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF1F8')
  /* from above the desks: the phones lie flat and face their owners, and are still seen from here */
  setCam(camera, [0, 2.94, 3.34], [0, 0.85, -0.6], 38)
  lights(scene, [0, 1.0, -0.6], 1.9, 5)
  room(scene, { wall: '#E4EDFC', floor: tileTex('#DCE1EA', '#C3CBD9', 2, [8, 6]), trim: '#5B7FD6', wallZ: -1.95, glow: 0.35 })
  /* the friend's place has its own wall colour; a wall stands between the two */
  scene.add(flat(box(5, 3.2, 0.02, mat('#EAF6EE', { roughness: 0.95, emissive: new THREE.Color('#EAF6EE'), emissiveIntensity: 0.3 }), [2.5, 1.6, -1.93])), flat(box(5, 0.1, 0.03, mat('#5DAE7E', { roughness: 0.6 }), [2.5, 0.05, -1.9])))
  scene.add(box(0.09, 1.5, 1.55, mat('#C6D1E6', { roughness: 0.7 }), [0, 0.75, -1.175]))
  desk(scene, -0.91, 1.62, '#5E7FC9', '#7C99DA')
  desk(scene, 0.91, 1.62, '#4F9A78', '#6DB692')
  for (const s of [-1, 1]) {
    scene.add(flat(cyl(0.12, 0.09, 0.2, mat(s < 0 ? '#FFFFFF' : '#E39A45', { roughness: 0.5 }), [s * 1.62, 0.1, -1.6])))
    for (let i = 0; i < 6; i++) {
      const l = sphere(0.13, mat(i % 2 ? '#3E9E5E' : '#57B877', { roughness: 0.7 }), [s * 1.62 + Math.cos(i * 1.05) * 0.1, 0.34 + (i % 3) * 0.12, -1.6 + Math.sin(i * 1.05) * 0.08])
      l.scale.set(0.8, 1.15, 0.8)
      scene.add(flat(l))
    }
  }
  const XA = -0.86
  const XB = 0.86
  const mine = mobile(scene, XA, '#1F2E63', contactsDraw)
  const theirs = mobile(scene, XB, '#0F5F53', friendDraw)
  const ring = (x: number, color: string) => [0, 1].map((i) => {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, toneMapped: false })
    const o = new THREE.Mesh(new THREE.TorusGeometry(0.4 + i * 0.09, 0.012, 10, 60), m)
    o.rotation.x = -Math.PI / 2
    o.scale.set(0.62, 1, 1)
    o.position.set(x, DT + 0.01, PZ)
    scene.add(o)
    return m
  })
  const ringB = ring(XB, '#FF7A3D')
  const ringA = ring(XA, '#22C55E')
  const way = pulseRun(scene, new THREE.CatmullRomCurve3([P(XA, DT + 0.06, PZ + 0.1), P(-0.5, 1.2, PZ + 0.1), P(0, 1.62, PZ + 0.05), P(0.5, 1.2, PZ + 0.1), P(XB, DT + 0.06, PZ + 0.1)]))

  const ka = body(who(CAST_PRESETS.dev, { name: 'Caller', outfit: { top: 'tshirt', topColor: '#2D63FB', bottom: 'trousers', bottomColor: '#1F2A4A', shoeColor: '#1A1A22' }, accessories: { glasses: 'rect', watch: false } }), [XA, -0.2, -0.8], 1.72)
  const kb = body(who(CAST_PRESETS.ananya, { name: 'Friend', hair: { style: 'bob' }, outfit: { top: 'blouse', topColor: '#1C9A86', bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', earrings: true } }), [XB, -0.18, -0.8], 1.68)
  const contact = onPhone(XA, 66, 122)
  const change = onPhone(XB, 60, 204)
  const pickUp = onPhone(XB, 90, 200)
  const lift = P(0, 0.05, 0)
  const over = (p: THREE.Vector3) => p.clone().add(lift)
  const restA = P(XA + 0.27, DT + 0.03, PZ + 0.02)
  const restB = P(XB - 0.29, DT + 0.03, PZ + 0.02)
  const tA = new THREE.Vector3()
  const tB = new THREE.Vector3()
  const aR = (c: number) => tipArm(ka, 'R', pathAt(halfOf(c).u, [[1.32, restA], [1.82, over(contact), 0.05], [T04.press - 0.03, contact], [2.06, contact], [2.24, over(contact)], [2.75, restA, 0.04]], tA), camera)
  const bL = (c: number) => {
    /* the change is at the start of a half, so the reach to it begins at the end of the half before */
    const u = halfOf(c).u
    const v = u > 4.05 ? u - HALF : u
    return tipArm(kb, 'L', pathAt(v, [[-0.4, restB], [0.28, over(change), 0.04], [T04.tap - 0.03, change], [0.52, change], [0.7, over(change)], [1.3, restB, 0.04], [2.5, restB], [2.95, over(pickUp), 0.04], [T04.pick - 0.03, pickUp], [3.16, pickUp], [3.32, over(pickUp)], [3.9, restB, 0.04]], tB), camera)
  }
  const steadyA = tipArm(ka, 'L', P(XA - 0.29, DT + 0.03, PZ + 0.02), camera)
  const steadyB = tipArm(kb, 'R', P(XB + 0.29, DT + 0.03, PZ + 0.02), camera)
  const HB = devHold(HOLD04)
  const poseA = (p: Pose, c: number) => {
    const u = halfOf(c).u
    setArms(p, steadyA, aR(c))
    grip(p, 'L', 0.3)
    grip(p, 'R', 0.3)
    pointHand(p, hold(u, 1.45, 1.7, 2.24, 2.6), 'R')
    lookAt(p, 0, 1, 0.85)
    lookAt(p, 0.5, hold(u, 2.5, 2.8, 4.0, 4.3), 0.1)
    talk(p, u, hold(u, 3.2, 3.27, 3.6, 3.67))
  }
  const poseB = (p: Pose, c: number) => {
    const u = halfOf(c).u
    setArms(p, bL(c), steadyB)
    grip(p, 'L', 0.3)
    grip(p, 'R', 0.3)
    pointHand(p, Math.max(1 - seg(u, 0.75, 1.1), seg(u, 4.2, 4.45), hold(u, 2.6, 2.85, 3.3, 3.7)), 'L')
    lookAt(p, 0, 1, 0.85)
    lookAt(p, -0.45, hold(u, 1.2, 1.5, 2.4, 2.6), 0.1)
    lookAt(p, -0.5, hold(u, 3.3, 3.5, 4.05, 4.3), 0.1)
    talk(p, u, hold(u, 3.68, 3.75, 4.02, 4.1))
  }
  const twice = (f: [number, string][]) => [...f, ...f.map(([t, n]) => [t + HALF, n] as [number, string])]
  const first = person({ config: ka.cfg, seed: 511, faces: twice([[0, 'neutral'], [1.0, 'happy'], [2.1, 'listening'], [3.1, 'happy'], [4.2, 'neutral']]), pose: poseA, loop: L04, height: ka.h, frames: F04, redraw, holdT: HB, wide: 90 })
  const second = person({ config: kb.cfg, seed: 512, faces: twice([[0, 'neutral'], [0.7, 'happy'], [2.5, 'surprised'], [3.1, 'happy'], [4.2, 'neutral']]), pose: poseB, loop: L04, height: kb.h, frames: F04, redraw, holdT: HB, wide: 90 })
  first.object.position.copy(ka.root)
  second.object.position.copy(kb.root)
  scene.add(first.object, second.object)
  const fA = frontArms(scene, first, ka, camera, 't04a', 0.75, false, true, 90)
  const fB = frontArms(scene, second, kb, camera, 't04b', 0.75, false, true, 90)
  const clk = slideClock('t04', scene, HB, [first, second])
  return (t: number) => {
    const c = mod(clk.time(t), L04)
    const cq = frameT(c, L04, F04)
    first.update(c, camera)
    second.update(c, camera)
    fA(steadyA, aR(cq), 30, 30)
    fB(bL(cq), steadyB, 30, 30)
    const { u, old, now } = halfOf(c)
    const talkOn = u >= T04.pick && u < T04.end
    mine.paint(talkOn ? 40 + now : u >= 2.12 && u < T04.pick ? 30 + now : u >= T04.press - 0.03 && u < 2.12 ? 20 + now : u >= 1.05 && u < 1.6 ? 10 + now : u < 1.05 ? old : now)
    theirs.paint(talkOn ? 30 + now : u >= T04.go[1] && u < T04.pick ? 20 + now : (u >= T04.tap - 0.04 && u < 0.95 ? 10 : 0) + (u < T04.tap ? old : now))
    way.hide()
    way.run(u, T04.news[0], T04.news[1], -1, '#22C55E')
    way.run(u, T04.go[0], T04.go[1], 1, '#FF8A3D')
    way.run(u, 3.22, 3.62, 1, '#22C55E')
    way.run(u, 3.7, 4.08, -1, '#22C55E')
    const r = hold(u, 2.55, 2.62, 3.0, 3.08)
    ringB.forEach((m, i) => (m.opacity = r * (0.7 + 0.3 * Math.sin(u * 30 - i * 1.8))))
    const g = hold(u, 1.0, 1.1, 1.4, 1.65)
    ringA.forEach((m, i) => (m.opacity = g * (i ? 0.45 : 0.8)))
    theirs.g.position.x = XB + 0.006 * r * Math.sin(u * 58)
  }
}

/** the registry: a tall board of entries, each with its own picture and address; the third is product-service's, and it changes by itself */
function registry(scene: THREE.Scene, w: number, h: number, pos: V3) {
  const g = new THREE.Group()
  g.add(box(w + 0.07, h + 0.07, 0.07, mat('#2D63FB', { roughness: 0.45 }), [0, 0, -0.02], 0.035), box(w, h, 0.07, mat('#FFFFFF', { roughness: 0.45, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.22 }), [0, 0, -0.008], 0.022))
  const rh = h / 3
  const rowM = glowM('#22C55E', '#EDF3FF')
  let strip!: ReturnType<typeof numberStrip>
  ;(['order', 'product', 'code'] as Glyph[]).forEach((k, i) => {
    const y = h / 2 - rh * (i + 0.5)
    const on = i === 1
    const col = on ? '#2D63FB' : '#8FA6DA'
    g.add(picture(glyphTex(k, col, '#FFFFFF', col), 0.26, 0.26, [-w / 2 + rh * 0.45, y, on ? 0.04 : 0.034]))
    if (on) {
      g.add(flat(box(w - 0.04, rh * 0.92, 0.012, rowM, [0, y, 0.027], 0.005)))
      strip = numberStrip(g, w - rh * 1.02, rh * 0.5, [rh * 0.4, y, 0.046])
    } else for (let q = 0; q < 4; q++) g.add(flat(box(((w - rh * 1.02) / 4) * 0.84, rh * 0.4, 0.014, mat(['#A9BDE8', '#C3D1F0'][(i + q) % 2], { roughness: 0.5 }), [rh * 0.4 + ((q - 1.5) * (w - rh * 1.02)) / 4, y, 0.034], 0.006)))
  })
  g.position.set(...pos)
  scene.add(g)
  return (u: number, old: number, now: number) => {
    const mid = (T04.flip[0] + T04.flip[1]) / 2
    const k = u < mid ? 1 - seg(u, T04.flip[0], mid) : seg(u, mid, T04.flip[1])
    const glow = Math.max(hold(u, T04.flip[0], T04.flip[0] + 0.15, 1.35, 1.6), 0.9 * hold(u, 1.8, 1.9, 2.1, 2.3))
    strip.set(u < mid ? old : now, () => k, 0.5 * glow)
    rowM.emissiveIntensity = 0.55 * glow
  }
}

function setupT04Concept(kit: StageKit): Update {
  const { scene } = kit
  plainRoom(kit)
  const X = 1.24
  const order = service(scene, -X, 'order')
  const product = service(scene, X, 'product')
  const post = mat('#8FAAE3', { roughness: 0.4 })
  const board = (x: number, w: number, rim: THREE.Material) => {
    for (const s of [-1, 1]) scene.add(box(0.03, 0.16, 0.03, post, [x + s * w * 0.24, SB.h + 0.06, BZ + 0.08]))
    scene.add(box(w + 0.06, 0.31, 0.05, rim, [x, 1.83, BZ + 0.1], 0.024), box(w, 0.25, 0.06, mat('#FFFFFF', { roughness: 0.4, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.25 }), [x, 1.83, BZ + 0.104], 0.02))
  }
  /* product-service carries its address; order-service only knows the name: product-service's picture */
  const rimP = glowM('#FF8A3D', '#5B7FD6')
  const rimO = glowM('#FF8A3D', '#5B7FD6')
  board(X, 0.77, rimP)
  board(-X, 0.36, rimO)
  const real = numberStrip(scene, 0.72, 0.17, [X, 1.83, BZ + 0.146])
  scene.add(picture(glyphTex('product', '#2D63FB', '#FFFFFF', '#2D63FB'), 0.21, 0.21, [-X, 1.83, BZ + 0.14]))
  const reg = registry(scene, 0.98, 1.16, [0, 0.96, BZ])
  scene.add(box(0.7, 0.36, 0.3, mat('#AEBFE4', { roughness: 0.6 }), [0, 0.18, BZ - 0.02], 0.02))
  link(scene, -X + SB.w / 2, -0.53, 0.62)
  link(scene, 0.53, X - SB.w / 2, 0.62)
  /* the direct way, over the registry */
  const path = new THREE.CatmullRomCurve3([P(-X + 0.1, 2.06, BZ + 0.12), P(-X * 0.55, 2.24, BZ + 0.12), P(0, 2.3, BZ + 0.12), P(X * 0.55, 2.24, BZ + 0.12), P(X - 0.1, 2.06, BZ + 0.12)])
  const tubeM = new THREE.MeshBasicMaterial({ color: '#9DB6EE', transparent: true, opacity: 0.5, toneMapped: false })
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, 60, 0.011, 8), tubeM))
  const news = request()
  const ask = request()
  const call = request()
  const res = answer()
  /* the address on its way back to order-service */
  const card = new THREE.Group()
  card.add(box(0.36, 0.15, 0.02, mat('#FFFFFF', { roughness: 0.4, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.25 }), [0, 0, 0], 0.01))
  const small = numberStrip(card, 0.32, 0.09, [0, 0, 0.02])
  scene.add(news, ask, call, res.g, card)
  const along = (o: THREE.Object3D, u: number, t0: number, t1: number, back: boolean, size: number) => {
    const k = hold(u, t0 - 0.12, t0 + 0.08, t1 - 0.05, t1 + 0.15)
    o.visible = k > 0.02
    if (!o.visible) return
    const q = sm(clamp01((u - t0) / (t1 - t0)))
    path.getPointAt(back ? 1 - q : q, o.position)
    o.position.z += 0.1
    o.scale.setScalar(k * size)
  }
  const pA = P(X - 0.36, 0.86, BZ + 0.36)
  const pB = P(0.42, 0.86, BZ + 0.3)
  const oA = P(-X + 0.36, 0.86, BZ + 0.36)
  const oB = P(-0.42, 0.86, BZ + 0.3)
  const clk = slideClock('t04', scene, devHold(HOLD04), [])
  return (t: number) => {
    const c = mod(clk.time(t), L04)
    const { u, old, now } = halfOf(c)
    const flip = u < T04.tap ? 1 - seg(u, T04.tap - 0.16, T04.tap) : seg(u, T04.tap, T04.tap + 0.16)
    real.set(u < T04.tap ? old : now, () => flip, hold(u, 0.3, 0.42, 0.9, 1.3))
    rimP.emissiveIntensity = 0.8 * hold(u, 0.3, 0.42, 0.9, 1.3)
    rimO.emissiveIntensity = 0.8 * hold(u, 1.3, 1.45, 1.9, 2.1)
    send(news, u, pA, pB, T04.news[0], T04.news[1])
    reg(u, old, now)
    send(ask, u, oA, oB, 1.45, 1.8)
    small.set(now, () => 1, 0.2)
    if (send(card, u, oB, oA, 1.92, 2.26)) card.scale.multiplyScalar(0.95)
    along(call, u, 2.4, 2.98, false, 1.35)
    along(res.g, u, 3.4, 3.98, true, 1.15)
    order(Math.max(hold(u, 1.3, 1.5, 2.6, 2.9), hold(u, 3.95, 4.1, 4.25, 4.45)))
    product(Math.max(hold(u, 0.2, 0.42, 1.1, 1.4), hold(u, 2.95, 3.1, 3.5, 3.8)))
    tubeM.opacity = 0.35 + 0.45 * hold(u, 2.3, 2.45, 3.95, 4.15)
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
  T04Everyday: card('t04-contacts', 't04', setupT04Everyday, devHold(HOLD04)),
  T04Concept: card('t04-registry', 't04', setupT04Concept, devHold(HOLD04)),
}
