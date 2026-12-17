/**
 * Session 23 (CI/CD Pipelines), builder H: the three 3D analogy pairs of the theory deck.
 *   slide 8  T02-AN  H_T02Everyday / H_T02Concept   a motion-sensor light / a pipeline idle until its trigger
 *   slide 12 T04-AN  H_T04Everyday / H_T04Concept   a written recipe / one workflow file
 *   slide 16 T07-AN  H_T07Everyday / H_T07Concept   a building inspector / linting before the code runs
 * Helpers carried from Session 24 custom/h.tsx. No text on any card.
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
/** a laptop bag on a strap (a visitor) */
const BAG = (strap: string, bag: string) => (
  <g data-part="bag">
    <path d="M 168 212 L 236 352" stroke={strap} strokeWidth={6} strokeLinecap="round" fill="none" />
    <rect x={222} y={344} width={40} height={32} rx={7} fill={bag} stroke={strap} strokeWidth={2.5} />
    <rect x={222} y={344} width={40} height={11} rx={5} fill={strap} opacity={0.6} />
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
/** a flat card (a picture on a thin white board) */
function cardMesh(tex: THREE.Texture, w: number, h: number) {
  const g = new THREE.Group()
  g.add(box(w + 0.012, h + 0.012, 0.008, mat('#FFFFFF', { roughness: 0.5 }), [0, 0, -0.005], 0.003))
  g.add(picture(tex, w, h, [0, 0, 0.0], { transparent: false }))
  return g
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

/** which way the camera sees a sprite at root (its plane's yaw) */
const yawTo = (root: THREE.Vector3, camera: THREE.Camera) => Math.atan2(camera.position.x - root.x, camera.position.z - root.z)

/* ================================================================== S23 shared */

/** the colour draw of a sprite (the depth draw is `plane`, the picture is its child) */
const faceM = (sp: Sprite) => ((sp as unknown as { plane: THREE.Mesh }).plane.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial
/** light on a person (a dark porch): the picture's colour scaled, alpha untouched */
const tint = (sp: Sprite, k: number) => faceM(sp).color.setScalar(k)
/** fade a person out (premultiplied: colour and opacity together); hidden once gone */
const fadeP = (sp: Sprite, o: number) => {
  const m = faceM(sp)
  m.color.setScalar(o)
  m.opacity = o
  sp.object.visible = o > 0.02
}
/** a point at world depth z on the camera's ray through p (a held thing sits at the depth of where it is put down) */
function atDepth(p: THREE.Vector3, camera: THREE.Camera, z: number, out: THREE.Vector3) {
  const c = camera.position
  const k = (z - c.z) / (p.z - c.z)
  return out.set(c.x + (p.x - c.x) * k, c.y + (p.y - c.y) * k, z)
}
/** a walk from x0 (at t0) to x1 (at t1), steady pace; `walking` 1 while on the way */
function walkX(c: number, t0: number, t1: number, x0: number, x1: number) {
  const k = clamp01((c - t0) / (t1 - t0))
  return { x: lerp(x0, x1, k), walking: c > t0 && c < t1 ? 1 : 0, dir: Math.sign(x1 - x0) }
}
/** arms swinging with a walk */
function walkArms(p: Pose, c: number, w: number) {
  const s = swing(c, w)
  p.shoulderL = 5 + s
  p.elbowL = 10
  p.shoulderR = 5 - s
  p.elbowR = 10
}
const lookAt = (p: Pose, x: number, w: number, y = 0) => {
  to(p, 'headTurn', x * 0.5, w)
  to(p, 'lookX', x, w)
  to(p, 'headNod', y * 0.25, w)
  to(p, 'lookY', y, w)
}

/* ================================================================== T02 · a motion-sensor light / a pipeline waits for its trigger */

/*
 * TR 2: "A motion-sensor light switches on only when movement is detected, never on its own — just as a pipeline stays
 * idle until its defined trigger event occurs."
 *
 *   everyday: a porch at dusk, a wall lamp with its      concept: a dark pipeline, a trigger pad at its start
 *   motion sensor under it
 *   0-0.3     dark, nobody                                dark, idle, no commit
 *   0.3-6.0   a person walks in left to right              a commit token rides in at the same pace
 *   1.6       the sensor blinks as the person passes it    the pad blinks as the token reaches it
 *   1.75-6.5  the lamp is on, the porch lit               the stages light one by one as the token passes
 *   6.5-6.9   the lamp goes off again                      every stage goes dark again
 */
const L02 = 7.6
const F02 = 152
const HOLD02 = 3.6
const CAM02: V3 = [0, 1.25, 5.6]
const AT02: V3 = [0, 1.05, -0.6]
const FOV02 = 32
const T02 = { enter: 0.3, exit: 6.0, x0: -2.55, x1: 2.55, sense: 1.6, on: [1.75, 2.0] as const, off: [6.5, 6.9] as const }
const PZ02 = -0.35
/** the sensor and the trigger pad stand where the walker / the token is at `sense` */
const SENSE_X = lerp(T02.x0, T02.x1, (T02.sense - T02.enter) / (T02.exit - T02.enter))
const LAMP_X = SENSE_X + 0.35
const lampOn = (c: number) => hold(c, T02.on[0], T02.on[1], T02.off[0], T02.off[1])
const ledBlink = (c: number) => hold(c, T02.sense - 0.05, T02.sense + 0.05, T02.sense + 0.35, T02.sense + 0.5)

const poolTex = () =>
  canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    r.addColorStop(0, 'rgba(255,214,150,0.85)')
    r.addColorStop(0.5, 'rgba(255,196,120,0.35)')
    r.addColorStop(1, 'rgba(255,190,110,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
  })

function setupT02Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#1E2B52')
  setCam(camera, CAM02, AT02, FOV02)
  /* dusk: a cool, low sky light and a faint moon key; the lamp is the light that matters */
  const hemi = new THREE.HemisphereLight(0x8aa3e0, 0x2a2f40, 0.55)
  scene.add(hemi)
  const moon = new THREE.DirectionalLight(0xbfd0ff, 0.45)
  moon.position.set(-4, 7, 6)
  moon.castShadow = true
  moon.shadow.mapSize.set(1024, 1024)
  scene.add(moon)
  /* the porch: stone floor, the house wall, a door, a window, a step, a planter */
  scene.add(floorPlane(12, 8, mat('#ffffff', { map: tileTex('#8E8A86', '#77736F', 2, [8, 5]), roughness: 0.9 }), [0, 0, 1.4]))
  scene.add(flat(box(12, 3.4, 0.12, mat('#D9C7A8', { roughness: 0.95 }), [0, 1.7, -1.26])))
  scene.add(flat(box(12, 0.14, 0.04, mat('#8E7A5C', { roughness: 0.7 }), [0, 0.07, -1.19])))
  const DX = 1.35
  scene.add(flat(box(0.98, 2.08, 0.06, mat('#6A4A33', { roughness: 0.6 }), [DX, 1.06, -1.19])))
  scene.add(box(0.86, 1.96, 0.05, mat('#8C5E3C', { roughness: 0.55 }), [DX, 1.03, -1.15], 0.01))
  for (const y of [0.6, 1.45]) scene.add(flat(box(0.66, 0.6, 0.02, mat('#7A5134', { roughness: 0.6 }), [DX, y, -1.12], 0.01)))
  scene.add(sphere(0.035, mat('#D9B24A', { metalness: 0.7, roughness: 0.3 }), [DX - 0.33, 1.0, -1.1]))
  scene.add(box(1.3, 0.1, 0.42, mat('#9B9690', { roughness: 0.9 }), [DX, 0.05, -1.0], 0.01))
  const winM = mat('#2D3D6E', { roughness: 0.2, metalness: 0.2, emissive: new THREE.Color('#1B2850'), emissiveIntensity: 0.4 })
  scene.add(flat(box(1.0, 0.9, 0.05, mat('#F2EEE6', { roughness: 0.6 }), [0.2, 1.5, -1.18])))
  scene.add(flat(box(0.88, 0.78, 0.04, winM, [0.2, 1.5, -1.15])))
  scene.add(flat(box(0.03, 0.78, 0.05, mat('#F2EEE6'), [0.2, 1.5, -1.13])))
  scene.add(flat(box(0.88, 0.03, 0.05, mat('#F2EEE6'), [0.2, 1.5, -1.13])))
  scene.add(box(0.5, 0.4, 0.4, mat('#B86A3E', { roughness: 0.8 }), [2.35, 0.2, -0.8], 0.04))
  for (let k = 0; k < 6; k++) {
    const leaf = sphere(0.14, mat('#3E8E50', { roughness: 0.8 }), [2.35 + Math.cos(k) * 0.12, 0.5 + (k % 3) * 0.08, -0.8 + Math.sin(k) * 0.1])
    leaf.scale.set(1, 1.3, 1)
    scene.add(leaf)
  }
  /* the lamp: a wall plate, an arm, a glass globe under a cap; the sensor: a white box with a dark dome below it */
  const LY = 2.05
  scene.add(box(0.16, 0.22, 0.04, mat('#2C3545', { roughness: 0.5 }), [LAMP_X, LY, -1.18], 0.01))
  scene.add(box(0.04, 0.04, 0.2, mat('#2C3545', { roughness: 0.5 }), [LAMP_X, LY + 0.04, -1.07]))
  const glassM = glowM('#FFC97A', '#E9E4DA', { roughness: 0.25, transparent: true, opacity: 0.95 })
  const globe = sphere(0.11, glassM, [LAMP_X, LY - 0.07, -0.96])
  globe.scale.set(1, 1.25, 1)
  scene.add(globe)
  scene.add(cyl(0.06, 0.13, 0.07, mat('#2C3545', { roughness: 0.45 }), [LAMP_X, LY + 0.08, -0.96]))
  const SY = 1.66
  scene.add(box(0.22, 0.15, 0.07, mat('#F4F6FA', { roughness: 0.5 }), [SENSE_X, SY, -1.17], 0.02))
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 12, 0, TAU, 0, Math.PI / 2), mat('#20263A', { roughness: 0.15, metalness: 0.3 }))
  dome.rotation.x = Math.PI / 2
  dome.position.set(SENSE_X, SY - 0.005, -1.14)
  scene.add(dome)
  const ledM = glowM('#4CD4FF', '#3A4258')
  scene.add(sphere(0.018, ledM, [SENSE_X + 0.075, SY + 0.04, -1.13]))
  const ledHalo = halo('#6FE0FF', 0.16)
  ledHalo.position.set(SENSE_X + 0.075, SY + 0.04, -1.11)
  scene.add(ledHalo)
  /* the light itself: a warm point light, a halo round the globe, a pool on the floor and the wall */
  const bulb = new THREE.PointLight('#FFC27A', 0, 6, 1.6)
  bulb.position.set(LAMP_X, LY - 0.1, -0.85)
  scene.add(bulb)
  const glow = halo('#FFD08A', 0.9)
  glow.position.set(LAMP_X, LY - 0.07, -0.92)
  scene.add(glow)
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }))
  pool.rotation.x = -Math.PI / 2
  pool.position.set(LAMP_X + 0.1, 0.006, -0.3)
  scene.add(pool)
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.6), new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }))
  wash.position.set(LAMP_X, LY - 0.4, -1.19)
  scene.add(wash)

  /* the walker: an adult on the way home, a bag on the shoulder; looks up when the light comes on, then walks on */
  const wb = body(who(CAST_PRESETS.dev, { name: 'Walker', hair: { style: 'short' }, outfit: { top: 'shirt', topColor: '#3B6FF0', bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', beard: 'none', watch: true } }), [T02.x0, 0, PZ02], 1.6)
  const pose = (p: Pose, c: number) => {
    const at = walkX(c, T02.enter, T02.exit, T02.x0, T02.x1)
    walkArms(p, c, at.walking)
    walkLegs(p, c, at.walking, at.dir)
    /* the light comes on: a glance up at it, then on along the way */
    const up = hold(c, T02.on[0] + 0.05, T02.on[0] + 0.35, T02.on[0] + 1.0, T02.on[0] + 1.4)
    to(p, 'headNod', -0.2, up)
    to(p, 'lookY', -0.9, up)
    to(p, 'lookX', 0.3, up)
  }
  const HB = devHold(HOLD02)
  const sp = person({ config: wb.cfg, dress: withTop(BAG('#2B3F86', '#5B88FF')), seed: 2302, faces: [[0, 'neutral'], [T02.sense, 'surprised'], [T02.on[0] + 0.6, 'happy'], [5.2, 'neutral']], pose, loop: L02, height: wb.h, frames: F02, redraw, holdT: HB })
  scene.add(sp.object)
  const clk = slideClock('S23T02', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L02)
    const at = walkX(c, T02.enter, T02.exit, T02.x0, T02.x1)
    sp.object.position.set(at.x, bob(at.walking, c), PZ02)
    sp.object.visible = c > T02.enter - 0.05 && c < T02.exit + 0.05
    sp.update(c, camera)
    const on = lampOn(c)
    bulb.intensity = 5.5 * on
    glassM.emissiveIntensity = 2.2 * on
    setOp(glow, 0.9 * on)
    glow.quaternion.copy(camera.quaternion)
    ;(pool.material as THREE.MeshBasicMaterial).opacity = 0.75 * on
    ;(wash.material as THREE.MeshBasicMaterial).opacity = 0.32 * on
    const led = ledBlink(c)
    ledM.emissiveIntensity = 2.4 * led
    setOp(ledHalo, led)
    ledHalo.quaternion.copy(camera.quaternion)
    /* the person is lit by the lamp too (a sprite carries no lighting of its own) */
    const d = Math.abs(at.x - LAMP_X)
    tint(sp, lerp(0.58, 1, on * (1 - clamp01((d - 0.8) / 1.8) * 0.45)))
  }
}

/** the commit: a small rounded block with a glowing face, riding the track */
function commitToken() {
  const g = new THREE.Group()
  const m = glowM('#5B8CFF', '#F4F7FF', { roughness: 0.3 })
  m.emissiveIntensity = 0.9
  g.add(box(0.2, 0.2, 0.2, m, [0, 0, 0], 0.04))
  const dot = box(0.08, 0.08, 0.02, glowM('#2D63FB', '#2D63FB'), [0, 0, 0.105], 0.02)
  ;(dot.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.2
  g.add(dot)
  const h = halo('#7FA6FF', 0.6)
  g.add(h)
  return { g, h }
}

function setupT02Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#22305E')
  setCam(camera, CAM02, AT02, FOV02)
  scene.add(new THREE.HemisphereLight(0x9fb4ee, 0x252a3a, 1.15))
  const key = new THREE.DirectionalLight(0xdfe7ff, 0.6)
  key.position.set(-3, 7, 6)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  scene.add(key)
  scene.add(floorPlane(12, 8, mat('#2B3966', { roughness: 0.9 }), [0, 0, 1.4]))
  scene.add(flat(box(12, 3.4, 0.12, mat('#2E3D73', { roughness: 0.95, emissive: new THREE.Color('#2E3D73'), emissiveIntensity: 0.35 }), [0, 1.7, -1.26])))
  /* the pipeline: a long track, the trigger pad where the token is at `sense`, four stage blocks after it */
  const TY = 0.3
  scene.add(box(5.6, 0.12, 0.62, mat('#33406B', { roughness: 0.6 }), [0, TY - 0.06, PZ02], 0.03))
  scene.add(flat(box(5.6, 0.02, 0.06, mat('#55628F', { roughness: 0.5 }), [0, TY + 0.01, PZ02])))
  const padM = glowM('#4CD4FF', '#3A4258', { roughness: 0.3 })
  scene.add(box(0.46, 0.08, 0.52, mat('#C9D3E6', { roughness: 0.5 }), [SENSE_X, TY + 0.04, PZ02], 0.025))
  const pd = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12, 0, TAU, 0, Math.PI / 2), mat('#20263A', { roughness: 0.15, metalness: 0.3 }))
  pd.position.set(SENSE_X, TY + 0.08, PZ02 - 0.06)
  scene.add(pd)
  scene.add(sphere(0.026, padM, [SENSE_X + 0.15, TY + 0.1, PZ02 + 0.1]))
  const padHalo = halo('#6FE0FF', 0.4)
  padHalo.position.set(SENSE_X, TY + 0.12, PZ02)
  scene.add(padHalo)
  const SX = [-0.6, 0.1, 0.8, 1.5]
  const stages = SX.map((x) => {
    const m = glowM('#2D63FB', '#4A5679', { roughness: 0.4 })
    const b = box(0.56, 0.5, 0.46, m, [x, TY + 0.25, PZ02 - 0.04], 0.07)
    scene.add(b)
    const top = glowM('#9CC0FF', '#5A6689')
    scene.add(box(0.36, 0.04, 0.05, top, [x, TY + 0.42, PZ02 + 0.2], 0.015))
    const h = halo('#5B8CFF', 1.2)
    h.position.set(x, TY + 0.3, PZ02 + 0.25)
    scene.add(h)
    const pl = new THREE.PointLight('#6E98FF', 0, 2.4, 1.6)
    pl.position.set(x, TY + 0.6, PZ02 + 0.4)
    scene.add(pl)
    return { m, top, h, pl, x }
  })
  const tok = commitToken()
  scene.add(tok.g)
  /* stage i lights when the token reaches it, and every stage goes dark together (the lamp going off) */
  const reach = (x: number) => T02.enter + ((x - T02.x0) / (T02.x1 - T02.x0)) * (T02.exit - T02.enter)
  const clk = slideClock('S23T02', scene, devHold(HOLD02), [])
  return (t: number) => {
    const c = mod(clk.time(t), L02)
    const at = walkX(c, T02.enter, T02.exit, T02.x0, T02.x1)
    tok.g.visible = c > T02.enter - 0.05 && c < T02.exit + 0.05
    tok.g.position.set(at.x, TY + 0.62 + 0.02 * Math.sin(c * 6), PZ02 + 0.02)
    tok.g.rotation.y = 0.35 + 0.15 * Math.sin(c * 2)
    setOp(tok.h, 0.55)
    tok.h.quaternion.copy(camera.quaternion)
    const led = ledBlink(c)
    padM.emissiveIntensity = 2.4 * led
    setOp(padHalo, led)
    padHalo.quaternion.copy(camera.quaternion)
    stages.forEach((s) => {
      const r = reach(s.x)
      const on = hold(c, r - 0.2, r + 0.05, T02.off[0], T02.off[1])
      s.m.emissiveIntensity = 0.75 * on
      s.top.emissiveIntensity = 1.6 * on
      setOp(s.h, 0.55 * on)
      s.h.quaternion.copy(camera.quaternion)
      s.pl.intensity = 1.6 * on
    })
  }
}

/* ================================================================== T04 · a written recipe / one workflow file */

/*
 * TR 4: "A written recipe gives any cook the same dish regardless of who is cooking — just as a workflow file runs the
 * same steps regardless of who triggered the pipeline."
 *
 *   everyday: a kitchen counter, one recipe card on a     concept: one workflow file on a stand, two runs
 *   stand in the middle, a cook on each side               started by two different triggers
 *   0.2/0.45  -                                            each side's trigger button is pressed (its cook's colour)
 *   S[k]      row k of the card lights; both cooks glance  row k of the file lights
 *   +0-1.1    each cook takes ingredient k from the tray   each run's stage k lights (at +1.1)
 *             and puts it on the plate
 *   6.2-7.6   two identical dishes, both cooks pleased     two identical results
 *   7.7-8.2   the plates clear                             the runs clear
 */
const L04 = 8.4
const F04 = 126
const HOLD04 = 6.8
const CAM04: V3 = [0, 1.72, 4.0]
const AT04: V3 = [0, 1.16, -0.5]
const FOV04 = 31
const S04 = [0.9, 2.7, 4.5]
const OFF04 = [0, 0.25]
const DONE04 = [6.2, 7.6] as const
const CLEAR04 = [7.7, 8.2] as const
const CTOP = 0.74
const CZ = -0.5
const COOK_Z = -0.74
const COOK_X = [-0.86, 0.86]
const ING_COL = ['#E0463A', '#3E9E4E', '#F2C23D']
const COOK_COL = ['#14B8A6', '#FF8A3D']

/** the recipe card: three rows, each an ingredient picture and an arrow to the plate; the active row ringed, done ones ticked */
const recipeTex = () =>
  liveTex(180, 240, (g, s) => {
    rr(g, 0, 0, 180, 240, 14, '#FFFDF7')
    g.strokeStyle = '#E4DCCB'
    g.lineWidth = 3
    g.beginPath()
    g.roundRect(1.5, 1.5, 177, 237, 13)
    g.stroke()
    /* a dish picture on top (the result the recipe gives) */
    g.fillStyle = '#EEF2F8'
    g.beginPath()
    g.ellipse(90, 38, 46, 20, 0, 0, TAU)
    g.fill()
    g.fillStyle = ING_COL[0]
    g.beginPath()
    g.arc(78, 36, 9, 0, TAU)
    g.fill()
    g.fillStyle = ING_COL[1]
    g.beginPath()
    g.ellipse(98, 34, 11, 6, -0.4, 0, TAU)
    g.fill()
    g.fillStyle = ING_COL[2]
    g.fillRect(86, 40, 12, 10)
    const active = Math.floor(s / 10) - 1
    const done = s % 10
    for (let k = 0; k < 3; k++) {
      const y = 78 + k * 52
      const on = k === active
      rr(g, 12, y, 156, 44, 10, on ? '#E3ECFF' : '#F6F3EC')
      if (on) {
        g.strokeStyle = '#2D63FB'
        g.lineWidth = 3.5
        g.beginPath()
        g.roundRect(12, y, 156, 44, 10)
        g.stroke()
      }
      /* step order as dots, the ingredient, an arrow to a plate */
      for (let d = 0; d <= k; d++) {
        g.fillStyle = '#8A97B3'
        g.beginPath()
        g.arc(26, y + 12 + d * 10, 3.5, 0, TAU)
        g.fill()
      }
      g.fillStyle = ING_COL[k]
      g.beginPath()
      if (k === 0) g.arc(56, y + 22, 12, 0, TAU)
      else if (k === 1) g.ellipse(56, y + 22, 15, 8, -0.4, 0, TAU)
      else g.roundRect(45, y + 12, 22, 20, 3)
      g.fill()
      g.strokeStyle = '#8A97B3'
      g.lineWidth = 3
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(80, y + 22)
      g.lineTo(108, y + 22)
      g.moveTo(100, y + 15)
      g.lineTo(108, y + 22)
      g.lineTo(100, y + 29)
      g.stroke()
      g.fillStyle = '#E6EBF3'
      g.beginPath()
      g.ellipse(132, y + 24, 18, 9, 0, 0, TAU)
      g.fill()
      if (k < done) {
        g.fillStyle = C.green
        g.beginPath()
        g.arc(156, y + 12, 8, 0, TAU)
        g.fill()
        g.strokeStyle = '#FFFFFF'
        g.lineWidth = 2.5
        g.beginPath()
        g.moveTo(152, y + 12)
        g.lineTo(155, y + 15)
        g.lineTo(160, y + 8)
        g.stroke()
      }
    }
  })
/** card / file state: active row (1-based, 0 none) * 10 + rows done */
function rowState(c: number) {
  let active = 0
  let done = 0
  S04.forEach((s, k) => {
    if (c >= s - 0.45 && c < s + 1.25) active = k + 1
    if (c >= s + 1.1 + OFF04[1]) done = k + 1
  })
  if (c >= CLEAR04[0]) done = 0
  return active * 10 + done
}
/** an ingredient: a tomato slice, a leaf, a cheese cube */
function ingredient(k: number) {
  const m = mat(ING_COL[k], { roughness: 0.5 })
  if (k === 0) {
    const o = cyl(0.05, 0.05, 0.022, m, [0, 0, 0], 22)
    return o
  }
  if (k === 1) {
    const o = sphere(0.055, m, [0, 0, 0])
    o.scale.set(1, 0.28, 0.62)
    return o
  }
  return box(0.06, 0.05, 0.06, m, [0, 0, 0], 0.01)
}
/** where ingredient k lies on a plate (the same arrangement on both plates) */
const ON_PLATE: V3[] = [[-0.045, 0.026, 0.01], [0.04, 0.03, -0.015], [0.0, 0.04, 0.045]]

function setupT04Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#E6EEF8')
  setCam(camera, CAM04, AT04, FOV04)
  lights(scene, [0, 0.9, -0.5], 1.9, 4)
  room(scene, { wall: '#F3F6FB', floor: tileTex('#E9E3D8', '#D9D1C2', 2, [8, 6]), trim: '#C9D3E6', wallZ: -1.35 })
  /* a tiled splashback, a shelf with jars */
  scene.add(flat(box(6, 0.7, 0.02, mat('#ffffff', { map: tileTex('#FFFFFF', '#D6E0EE', 4, [12, 2]), roughness: 0.4 }), [0, 1.3, -1.28])))
  scene.add(flat(box(2.2, 0.04, 0.22, mat('#C9A273', { roughness: 0.6 }), [0, 1.98, -1.2])))
  ;['#2D63FB', '#F2B33D', '#14B8A6', '#E4578F'].forEach((col, i) => scene.add(flat(cyl(0.06, 0.06, 0.16, mat(col, { roughness: 0.4 }), [-0.75 + i * 0.5, 2.08, -1.2], 18))))
  /* the counter: worktop, cabinet front with doors */
  scene.add(box(5.2, 0.05, 0.7, mat('#F4F1EA', { roughness: 0.35 }), [0, CTOP - 0.025, CZ + 0.2], 0.01))
  scene.add(box(5.1, CTOP - 0.06, 0.62, mat('#3E6FD8', { roughness: 0.55 }), [0, (CTOP - 0.06) / 2, CZ + 0.18], 0.01))
  for (let i = -3; i <= 3; i++) scene.add(flat(box(0.62, 0.5, 0.012, mat('#4B7CE2', { roughness: 0.5 }), [i * 0.72, 0.36, CZ + 0.5], 0.01)))
  for (let i = -3; i <= 3; i++) scene.add(flat(box(0.12, 0.02, 0.02, mat('#E8ECF4', { metalness: 0.6, roughness: 0.3 }), [i * 0.72, 0.56, CZ + 0.52])))
  /* the recipe card on its stand, in the middle */
  const rec = recipeTex()
  const card = cardMesh(rec.tex, 0.42, 0.56)
  card.position.set(0, CTOP + 0.36, CZ - 0.05)
  card.rotation.x = -0.12
  scene.add(card)
  const stand = box(0.06, 0.3, 0.04, mat('#A9824F', { roughness: 0.6 }), [0, CTOP + 0.15, CZ - 0.2], 0.01)
  stand.rotation.x = 0.3
  scene.add(stand)
  scene.add(box(0.3, 0.025, 0.14, mat('#A9824F', { roughness: 0.6 }), [0, CTOP + 0.012, CZ - 0.02], 0.008))

  /* each cook: a plate in front, a tray of three bowls at the outer side */
  const plateM = mat('#FFFFFF', { roughness: 0.3 })
  const side = (i: number): 'L' | 'R' => (i === 0 ? 'L' : 'R')
  const out = (i: number) => (i === 0 ? -1 : 1)
  const platePt = COOK_X.map((x, i) => new THREE.Vector3(x - out(i) * 0.1, CTOP + 0.02, CZ))
  const bowlPt = COOK_X.map((x, i) => [0, 1, 2].map((k) => new THREE.Vector3(x + out(i) * 0.36, CTOP + 0.06, CZ - 0.12 + k * 0.12)))
  COOK_X.forEach((_, i) => {
    scene.add(cyl(0.16, 0.12, 0.022, plateM, [platePt[i].x, CTOP + 0.011, CZ], 32))
    scene.add(box(0.26, 0.025, 0.44, mat('#C9A273', { roughness: 0.6 }), [bowlPt[i][1].x, CTOP + 0.012, CZ], 0.01))
    bowlPt[i].forEach((p, k) => {
      const bowl = cyl(0.07, 0.05, 0.05, mat('#F4F7FD', { roughness: 0.35 }), [p.x, CTOP + 0.05, p.z], 22)
      scene.add(bowl)
      /* a few of that ingredient in the bowl */
      for (let n = 0; n < 3; n++) {
        const it = ingredient(k)
        it.scale.multiplyScalar(0.7)
        it.position.set(p.x + (n - 1) * 0.03, CTOP + 0.08 + (n % 2) * 0.01, p.z + ((n % 2) - 0.5) * 0.02)
        scene.add(it)
      }
    })
  })

  /* the cooks: two different people, same apron and cap */
  const cfgs = [
    who(CAST_PRESETS.meera, { name: 'Cook', hair: { style: 'bun' }, outfit: { top: 'blouse', topColor: COOK_COL[0] as `#${string}`, bottom: 'trousers', bottomColor: '#3E3D45', shoeColor: '#2A2A30' }, accessories: { glasses: 'none', earrings: true, watch: false } }),
    who(CAST_PRESETS.rohan, { name: 'Cook', gender: 'male', hair: { style: 'short' }, outfit: { top: 'tshirt', topColor: COOK_COL[1] as `#${string}`, bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', beard: 'short', watch: true } }),
  ]
  const bodies = COOK_X.map((x, i) => body(cfgs[i], [x, 0, COOK_Z], i === 0 ? 1.68 : 1.76))
  /* at rest both hands lie on the worktop: the working hand beside the plate on the tray side, the other hand on the card side */
  const onTop = (x: number) => new THREE.Vector3(x, CTOP + 0.012, CZ - 0.1)
  const RESTS: Arm[] = bodies.map((b, i) => armAt(b, side(i), onTop(COOK_X[i] + out(i) * 0.3), camera, 'side'))
  const OTHER: Arm[] = bodies.map((b, i) => armAt(b, i === 0 ? 'R' : 'L', onTop(COOK_X[i] - out(i) * 0.3), camera, 'side'))
  const trayArm = bodies.map((b, i) => bowlPt[i].map((p) => armAt(b, side(i), p.clone().setY(p.y + 0.06), camera, 'side')))
  const plateArm = bodies.map((b, i) => ON_PLATE.map((o) => armAt(b, side(i), platePt[i].clone().add(new THREE.Vector3(o[0] * out(i), o[1] + 0.05, o[2])), camera, 'side')))
  /** the working arm at loop time c, and whether ingredient k is in the hand */
  const workArm = (i: number, c: number): { a: Arm; carry: number; k: number; mix: number } => {
    for (let k = 0; k < 3; k++) {
      const s = S04[k] + OFF04[i]
      if (c < s || c >= s + 1.6) continue
      const toTray = seg(c, s, s + 0.5)
      const toPlate = seg(c, s + 0.6, s + 1.1)
      const back = seg(c, s + 1.2, s + 1.55)
      let a: Arm
      if (back > 0) a = mixArm(plateArm[i][k], RESTS[i], back)
      else if (c >= s + 0.6) a = mixArm(trayArm[i][k], plateArm[i][k], toPlate)
      else a = mixArm(RESTS[i], trayArm[i][k], toTray)
      const carry = c >= s + 0.5 && c < s + 1.1 ? 1 : 0
      return { a, carry, k, mix: toPlate }
    }
    return { a: RESTS[i], carry: 0, k: -1, mix: 0 }
  }
  const poses = COOK_X.map((_, i) => (p: Pose, c: number) => {
    const w = workArm(i, c)
    const other = OTHER[i]
    if (i === 0) setArms(p, w.a, other)
    else setArms(p, other, w.a)
    grip(p, side(i), w.carry ? 0.85 : 0.2)
    /* each step: a glance at the card first, then the hand's work */
    S04.forEach((s0) => {
      const s = s0 + OFF04[i]
      lookAt(p, i === 0 ? 0.8 : -0.8, hold(c, s - 0.45, s - 0.25, s - 0.05, s + 0.1), 0.2)
      lookAt(p, i === 0 ? -0.5 : 0.5, hold(c, s + 0.05, s + 0.25, s + 0.5, s + 0.65), 0.7)
      lookAt(p, i === 0 ? 0.1 : -0.1, hold(c, s + 0.65, s + 0.8, s + 1.15, s + 1.35), 0.8)
    })
    /* done: a look at the plate, then a pleased nod toward the other cook's identical dish */
    lookAt(p, i === 0 ? 0.1 : -0.1, hold(c, DONE04[0], DONE04[0] + 0.2, DONE04[0] + 0.6, DONE04[0] + 0.8), 0.8)
    lookAt(p, i === 0 ? 0.9 : -0.9, hold(c, DONE04[0] + 0.8, DONE04[0] + 1.0, DONE04[1] - 0.2, DONE04[1]), 0.15)
    to(p, 'headNod', 0.12, hold(c, DONE04[0] + 1.1, DONE04[0] + 1.2, DONE04[0] + 1.3, DONE04[0] + 1.45))
  })
  const HB = devHold(HOLD04)
  const sps = bodies.map((b, i) => {
    const sp = person({ config: b.cfg, dress: cookDress, seed: 2304 + i, faces: [[0, 'neutral'], [S04[0] - 0.4, 'thinking'], [S04[0] + 0.4, 'neutral'], [S04[1] - 0.4, 'thinking'], [S04[1] + 0.4, 'neutral'], [S04[2] - 0.4, 'thinking'], [S04[2] + 0.4, 'neutral'], [DONE04[0], 'happy'], [DONE04[0] + 0.9, 'proud'], [CLEAR04[0], 'neutral']], pose: poses[i], loop: L04, height: b.h, frames: F04, redraw, holdT: HB })
    sp.object.position.copy(b.root)
    scene.add(sp.object)
    return sp
  })
  const fronts = bodies.map((b, i) => frontArms(scene, sps[i], b, camera, 't04c' + i, 0.3, false))
  /* the ingredients that travel: one per step per cook, in the hand, then on the plate */
  const moving = COOK_X.map(() => [0, 1, 2].map((k) => {
    const it = ingredient(k)
    it.userData.base = it.scale.clone()
    scene.add(it)
    return it
  }))
  const clk = slideClock('S23T04', scene, HB, sps)
  const hw = new THREE.Vector3()
  const tmp = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L04)
    rec.paint(rowState(c))
    sps.forEach((sp) => sp.update(c, camera))
    const cq = frameT(c, L04, F04)
    const clear = 1 - seg(c, CLEAR04[0], CLEAR04[1])
    bodies.forEach((b, i) => {
      const w = workArm(i, cq)
      fronts[i](i === 0 ? w.a : OTHER[i], i === 1 ? w.a : OTHER[i])
      for (let k = 0; k < 3; k++) {
        const it = moving[i][k]
        const s = S04[k] + OFF04[i]
        const onPlate = platePt[i].clone().add(new THREE.Vector3(ON_PLATE[k][0] * out(i), ON_PLATE[k][1], ON_PLATE[k][2]))
        if (cq < s + 0.5 || cq >= CLEAR04[1]) {
          it.visible = false
          continue
        }
        it.visible = true
        if (w.k === k && w.carry) {
          handWorld(side(i), b.sh, w.a, b.h, b.root, camera, hw, 0)
          atDepth(hw, camera, lerp(bowlPt[i][k].z, onPlate.z, w.mix), tmp)
          it.position.set(tmp.x, tmp.y - 0.02, tmp.z)
        } else {
          it.position.copy(onPlate)
        }
        const base = it.userData.base as THREE.Vector3
        it.scale.copy(base).multiplyScalar(Math.max(0.001, cq >= CLEAR04[0] ? clear : 1))
      }
    })
  }
}

/** the workflow file: a page with three step rows, the active one ringed, done ones ticked */
const fileTex = () =>
  liveTex(180, 240, (g, s) => {
    rr(g, 0, 0, 180, 240, 12, '#FFFFFF')
    g.fillStyle = '#E3ECFF'
    g.beginPath()
    g.moveTo(140, 0)
    g.lineTo(180, 40)
    g.lineTo(140, 40)
    g.closePath()
    g.fill()
    g.strokeStyle = '#C9D3E6'
    g.lineWidth = 3
    g.beginPath()
    g.roundRect(1.5, 1.5, 177, 237, 11)
    g.stroke()
    rr(g, 16, 18, 90, 12, 6, '#2D63FB')
    rr(g, 16, 40, 60, 8, 4, '#C9D3E6')
    const active = Math.floor(s / 10) - 1
    const done = s % 10
    for (let k = 0; k < 3; k++) {
      const y = 70 + k * 54
      const on = k === active
      rr(g, 12, y, 156, 44, 9, on ? '#E3ECFF' : '#F4F7FD')
      if (on) {
        g.strokeStyle = '#2D63FB'
        g.lineWidth = 3.5
        g.beginPath()
        g.roundRect(12, y, 156, 44, 9)
        g.stroke()
      }
      for (let d = 0; d <= k; d++) {
        g.fillStyle = '#8A97B3'
        g.beginPath()
        g.arc(26, y + 12 + d * 10, 3.5, 0, TAU)
        g.fill()
      }
      rr(g, 40, y + 12, 70 - k * 8, 8, 4, '#5B8CFF')
      rr(g, 40, y + 26, 96 - k * 14, 7, 3.5, '#C9D3E6')
      if (k < done) {
        g.fillStyle = C.green
        g.beginPath()
        g.arc(156, y + 12, 8, 0, TAU)
        g.fill()
        g.strokeStyle = '#FFFFFF'
        g.lineWidth = 2.5
        g.beginPath()
        g.moveTo(152, y + 12)
        g.lineTo(155, y + 15)
        g.lineTo(160, y + 8)
        g.stroke()
      }
    }
  })

function setupT04Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#E6EEF8')
  setCam(camera, CAM04, AT04, FOV04)
  lights(scene, [0, 0.9, -0.5], 1.9, 4)
  room(scene, { wall: '#EEF3FB', floor: tileTex('#E2E8F2', '#D3DBE8', 2, [8, 6]), trim: '#C9D3E6', wallZ: -1.35 })
  /* the platform the two runs sit on (where the counter is) */
  scene.add(box(5.2, 0.05, 0.7, mat('#F4F7FD', { roughness: 0.35 }), [0, CTOP - 0.025, CZ + 0.2], 0.01))
  scene.add(box(5.1, CTOP - 0.06, 0.62, mat('#2F4A9A', { roughness: 0.55 }), [0, (CTOP - 0.06) / 2, CZ + 0.18], 0.01))
  const f = fileTex()
  const page = cardMesh(f.tex, 0.42, 0.56)
  page.position.set(0, CTOP + 0.36, CZ - 0.05)
  page.rotation.x = -0.12
  scene.add(page)
  const stand = box(0.06, 0.3, 0.04, mat('#8A97B3', { roughness: 0.5 }), [0, CTOP + 0.15, CZ - 0.2], 0.01)
  stand.rotation.x = 0.3
  scene.add(stand)
  scene.add(box(0.3, 0.025, 0.14, mat('#8A97B3', { roughness: 0.5 }), [0, CTOP + 0.012, CZ - 0.02], 0.008))
  const out = (i: number) => (i === 0 ? -1 : 1)
  /* each run: its trigger button at the outer side (in its cook's colour), three stage blocks, then the result */
  const runs = COOK_X.map((x, i) => {
    const bx = x + out(i) * 0.36
    scene.add(cyl(0.11, 0.13, 0.06, mat('#33406B', { roughness: 0.5 }), [bx, CTOP + 0.03, CZ - 0.02], 26))
    const btnM = glowM(COOK_COL[i], COOK_COL[i], { roughness: 0.35 })
    const btn = cyl(0.08, 0.08, 0.05, btnM, [bx, CTOP + 0.085, CZ - 0.02], 26)
    scene.add(btn)
    const blocks = [0, 1, 2].map((k) => {
      const m = glowM('#22C55E', '#D7DEEA', { roughness: 0.4 })
      const b = box(0.15, 0.15, 0.15, m, [x - out(i) * 0.1 + (k - 1) * 0.17 * out(i) * -1, CTOP + 0.08, CZ + 0.02], 0.03)
      scene.add(b)
      return { b, m }
    })
    const res = new THREE.Group()
    const rm = glowM('#2D63FB', '#5B8CFF', { roughness: 0.3 })
    res.add(box(0.22, 0.18, 0.22, rm, [0, 0, 0], 0.05))
    res.add(box(0.1, 0.03, 0.1, mat('#FFFFFF', { roughness: 0.3 }), [0, 0.1, 0], 0.01))
    res.position.set(x - out(i) * 0.1, CTOP + 0.4, CZ + 0.02)
    scene.add(res)
    const h = halo('#7FA6FF', 0.7)
    h.position.copy(res.position)
    scene.add(h)
    return { btn, btnM, blocks, res, rm, h }
  })
  const PRESS = [0.2, 0.45]
  const OFFC = new THREE.Color('#D7DEEA')
  const ONC = new THREE.Color('#22C55E')
  const clk = slideClock('S23T04', scene, devHold(HOLD04), [])
  return (t: number) => {
    const c = mod(clk.time(t), L04)
    f.paint(rowState(c))
    const clear = 1 - seg(c, CLEAR04[0], CLEAR04[1])
    runs.forEach((r, i) => {
      const pr = hold(c, PRESS[i], PRESS[i] + 0.12, PRESS[i] + 0.2, PRESS[i] + 0.4)
      r.btn.position.y = CTOP + 0.085 - 0.025 * pr
      r.btnM.emissiveIntensity = 0.2 + 1.2 * pr
      r.blocks.forEach((bl, k) => {
        const s = S04[k] + OFF04[i] + 1.1
        const on = c >= s && c < CLEAR04[1] ? pop(c, s) * (c >= CLEAR04[0] ? clear : 1) : 0
        bl.m.emissiveIntensity = 0.6 * on
        bl.m.color.lerpColors(OFFC, ONC, clamp01(on))
        bl.b.scale.setScalar(1 + 0.08 * on * (1 - seg(c, s + 0.3, s + 0.6)))
      })
      const rk = c >= DONE04[0] + OFF04[i] && c < CLEAR04[1] ? pop(c, DONE04[0] + OFF04[i]) * (c >= CLEAR04[0] ? clear : 1) : 0
      r.res.visible = rk > 0.01
      r.res.scale.setScalar(Math.max(0.001, rk))
      r.res.rotation.y = c * 0.8
      r.rm.emissiveIntensity = 0.5
      setOp(r.h, 0.5 * rk)
      r.h.quaternion.copy(camera.quaternion)
    })
  }
}

/* ================================================================== T07 · a building inspector / linting before running */

/*
 * TR 7: "A building inspector checks a building's structure and safety before people start using it — just as linting
 * checks code for potential issues before it is executed."
 *
 *   everyday: a new shop, a tape across its steps,        concept: a code file, a bar across the run block,
 *   two people waiting                                     two run tokens waiting
 *   0.6-2.0   the inspector checks the corner pillar: tick  the linter's lens checks the top lines: tick
 *   2.3-3.6   checks the stair rail: tick                   checks the lower lines: tick
 *   3.9-4.7   ticks the clipboard                           -
 *   4.9-5.6   unhooks the tape                              the bar drops
 *   5.5-6.1   the door opens                                the run block lights
 *   6.0-8.3   the two walk in                               the two tokens ride into the run block
 *   8.4-9.0   all back as at the start                      all back as at the start
 */
const L07 = 9
const F07 = 135
const HOLD07 = 6.6
const CAM07: V3 = [0, 1.3, 5.3]
const AT07: V3 = [0, 0.95, -0.6]
const FOV07 = 32
const T07 = { c1: [0.6, 1.0, 1.9, 2.2] as const, t1: 1.5, c2: [2.3, 2.6, 3.5, 3.8] as const, t2: 3.2, write: [3.9, 4.2, 4.6, 4.8] as const, t3: 4.45, unhook: [4.9, 5.2, 5.35, 5.6] as const, drop: [5.2, 5.6] as const, door: [5.5, 6.1] as const, walk: [6.0, 8.0] as const, enter: [7.6, 8.1] as const, reset: [8.4, 8.95] as const }
const FAC_Z = -1.0
const DOOR_X = -0.2
const RAIL_X = 0.3
const PILLAR_X = 1.02
const INS: V3 = [1.42, 0, -0.18]
const VIS_X = [-1.12, -1.56]
const VIS_Z = [-0.15, 0.05]

function setupT07Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#D9EAF8')
  setCam(camera, CAM07, AT07, FOV07)
  lights(scene, [0, 0.8, -0.6], 2.0, 4.5)
  /* a paved street, a strip of grass behind, the new shop */
  scene.add(floorPlane(12, 9, mat('#ffffff', { map: tileTex('#D8D4CC', '#C6C0B5', 2, [9, 6]), roughness: 0.9 }), [0, 0, 1.4]))
  scene.add(floorPlane(12, 2.4, mat('#A9CF8E', { roughness: 0.95 }), [0, 0.002, -2.4]))
  const wallM = mat('#F6F1E8', { roughness: 0.85 })
  scene.add(box(2.3, 1.75, 0.5, wallM, [0, 0.875 + 0.05, FAC_Z - 0.25], 0.01))
  scene.add(box(2.5, 0.12, 0.7, mat('#2D63FB', { roughness: 0.5 }), [0, 1.86, FAC_Z - 0.2], 0.02))
  scene.add(box(2.3, 0.1, 0.55, mat('#B7C1CF', { roughness: 0.8 }), [0, 0.05, FAC_Z - 0.2], 0.01))
  /* the corner pillars (the inspector checks the right one) */
  for (const x of [-1.08, PILLAR_X]) scene.add(box(0.16, 1.8, 0.16, mat('#E2D6C2', { roughness: 0.8 }), [x, 0.9, FAC_Z + 0.02], 0.02))
  /* a shop window, an awning stripe */
  scene.add(flat(box(0.7, 0.75, 0.04, mat('#BFD6F5', { roughness: 0.15, metalness: 0.2 }), [0.6, 1.05, FAC_Z + 0.01])))
  scene.add(flat(box(0.78, 0.83, 0.03, mat('#2C3545', { roughness: 0.5 }), [0.6, 1.05, FAC_Z - 0.005])))
  scene.add(flat(box(0.5, 0.55, 0.04, mat('#BFD6F5', { roughness: 0.15, metalness: 0.2 }), [-0.78, 1.15, FAC_Z + 0.01])))
  /* the door: a dark frame, a panel hinged on its left edge (it swings in) */
  scene.add(flat(box(0.66, 1.3, 0.02, mat('#2C3545', { roughness: 0.5 }), [DOOR_X, 0.8, FAC_Z + 0.006])))
  scene.add(flat(box(0.58, 1.22, 0.02, mat('#FFE7B0', { roughness: 0.9, emissive: new THREE.Color('#FFE0A0'), emissiveIntensity: 0.5 }), [DOOR_X, 0.79, FAC_Z + 0.018])))
  const hinge = new THREE.Group()
  hinge.position.set(DOOR_X - 0.29, 0.79, FAC_Z + 0.04)
  scene.add(hinge)
  const leaf = box(0.58, 1.22, 0.035, mat('#3E6FD8', { roughness: 0.5 }), [0.29, 0, 0], 0.008)
  hinge.add(leaf)
  hinge.add(box(0.03, 0.12, 0.03, mat('#E8ECF4', { metalness: 0.6, roughness: 0.3 }), [0.5, 0, 0.03], 0.008))
  /* two steps up to the door, a hand rail on their right */
  const stepM = mat('#C9C2B4', { roughness: 0.85 })
  scene.add(box(0.8, 0.09, 0.26, stepM, [DOOR_X, 0.045, FAC_Z + 0.36], 0.01))
  scene.add(box(0.8, 0.18, 0.22, stepM, [DOOR_X, 0.09, FAC_Z + 0.13], 0.01))
  const railM = mat('#2C3545', { metalness: 0.5, roughness: 0.35 })
  /* two equal upright posts and a level bar: a sloped bar on uneven posts read as a crooked stick at this size */
  for (const z of [FAC_Z + 0.45, FAC_Z + 0.05]) scene.add(cyl(0.015, 0.015, 0.7, railM, [RAIL_X, 0.35, z], 12))
  const bar = cyl(0.016, 0.016, 0.44, railM, [RAIL_X, 0.7, FAC_Z + 0.25], 12)
  bar.rotation.x = Math.PI / 2
  scene.add(bar)
  /* the tape: two posts in front of the steps, a blue-and-white tape between them, hooked on the right post */
  const tapeTex = canvasTex(64, 8, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#FFFFFF' : '#2D63FB'
      g.fillRect(i * 8, 0, 8, 8)
    }
  })
  const postM = mat('#9AA3B2', { metalness: 0.4, roughness: 0.4 })
  const PX0 = DOOR_X - 0.5
  const PX1 = DOOR_X + 0.42
  const PZT = FAC_Z + 0.62
  for (const x of [PX0, PX1]) {
    scene.add(cyl(0.02, 0.02, 0.72, postM, [x, 0.36, PZT], 12))
    scene.add(cyl(0.07, 0.07, 0.03, postM, [x, 0.015, PZT], 16))
  }
  const tapeG = new THREE.Group()
  tapeG.position.set(PX0, 0.66, PZT)
  scene.add(tapeG)
  const TL = PX1 - PX0
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(TL, 0.05), new THREE.MeshStandardMaterial({ map: tapeTex, side: THREE.DoubleSide, roughness: 0.6 }))
  tape.position.set(TL / 2, 0, 0)
  tapeG.add(tape)
  /* tick badges at the two checked places */
  const tk = tickTex()
  const tick1 = badge(tk, 0.2)
  tick1.position.set(PILLAR_X, 1.25, FAC_Z + 0.2)
  const tick2 = badge(tk, 0.2)
  tick2.position.set(RAIL_X + 0.04, 0.95, FAC_Z + 0.3)
  scene.add(tick1, tick2)

  /* the inspector: hard hat, hi-vis vest, a clipboard in the screen-right hand */
  const ib = body(who(CAST_PRESETS.arjun, { name: 'Inspector', hair: { style: 'sidePart' }, outfit: { top: 'shirt', topColor: '#F2F5FA', bottom: 'trousers', bottomColor: '#3E4A66', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', watch: true, beard: 'stubble' } }), INS, 1.6)
  /* set pointing arms (the solver raised the elbow above the shoulder for these far targets, the hand hanging off it):
     the arm swings out from the side, elbow nearly straight, so every in-between frame is a natural arc */
  const point1: Arm = { s: 72, e: 8 }
  const point2: Arm = { s: 52, e: 6 }
  const unhookA: Arm = { s: 44, e: 10 }
  /* the clipboard is in the screen-right hand, held at the chest; the screen-left hand points, writes and unhooks */
  const clipHold: Arm = { s: 14, e: 96 }
  const clipWorld = new THREE.Vector3()
  handWorld('R', ib.sh, clipHold, ib.h, ib.root, camera, clipWorld, 0.05)
  const writeA = armAt(ib, 'L', clipWorld.clone().add(new THREE.Vector3(0.02, 0.02, 0)), camera, 'low')
  const insArmL = (c: number): Arm => {
    let a = REST
    a = mixArm(a, point1, hold(c, T07.c1[0], T07.c1[1], T07.c1[2], T07.c1[3]))
    a = mixArm(a, point2, hold(c, T07.c2[0], T07.c2[1], T07.c2[2], T07.c2[3]))
    a = mixArm(a, writeA, hold(c, T07.write[0], T07.write[1], T07.write[2], T07.write[3]))
    a = mixArm(a, unhookA, hold(c, T07.unhook[0], T07.unhook[1], T07.unhook[2], T07.unhook[3]))
    /* welcome: an open hand toward the door */
    a = mixArm(a, { s: 40, e: 18 }, hold(c, T07.door[0], T07.door[1], T07.walk[1] - 0.4, T07.walk[1]))
    return a
  }
  const insPose = (p: Pose, c: number) => {
    const L = insArmL(c)
    /* a small writing jiggle */
    const wr = hold(c, T07.write[1], T07.write[1] + 0.05, T07.write[2] - 0.05, T07.write[2])
    setArms(p, { s: L.s + 2 * Math.sin(c * 30) * wr, e: L.e + 3 * Math.sin(c * 30 + 1) * wr }, clipHold)
    grip(p, 'R', 0.9)
    const pt = Math.max(hold(c, T07.c1[0], T07.c1[1], T07.c1[2], T07.c1[3]), hold(c, T07.c2[0], T07.c2[1], T07.c2[2], T07.c2[3]))
    pointHand(p, pt, 'L')
    to(p, 'wristL', 0, Math.max(pt, hold(c, T07.unhook[0], T07.unhook[1], T07.unhook[2], T07.unhook[3])))
    grip(p, 'L', hold(c, T07.write[0], T07.write[1], T07.write[2], T07.write[3]) * 0.6 + hold(c, T07.unhook[0], T07.unhook[1], T07.unhook[2], T07.unhook[3]) * 0.8)
    openHand(p, hold(c, T07.door[0], T07.door[1], T07.walk[1] - 0.4, T07.walk[1]), 'L')
    lookAt(p, -0.3, hold(c, T07.c1[0] - 0.2, T07.c1[0], T07.c1[2], T07.c1[3]), -0.4)
    lookAt(p, -0.9, hold(c, T07.c2[0] - 0.2, T07.c2[0], T07.c2[2], T07.c2[3]), 0.5)
    lookAt(p, 0.15, hold(c, T07.write[0], T07.write[1], T07.write[2], T07.write[3]), 0.9)
    lookAt(p, -0.8, hold(c, T07.unhook[0], T07.unhook[1], T07.unhook[2], T07.unhook[3]), 0.6)
    lookAt(p, -1, hold(c, T07.door[0], T07.door[1], T07.walk[1] - 0.4, T07.walk[1]), 0.1)
  }
  /* the two waiting people: they watch him work, then walk to the door and go in */
  const vcfg = [
    who(CAST_PRESETS.riya, { name: 'Visitor', hair: { style: 'bob' }, outfit: { top: 'blouse', topColor: '#E4578F', bottom: 'skirt', bottomColor: '#1B3F80', shoeColor: '#1B3F80' }, accessories: { glasses: 'none', earrings: true } }),
    who(CAST_PRESETS.kabir, { name: 'Visitor', hair: { style: 'curly' }, outfit: { top: 'polo', topColor: '#F2B33D', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', beard: 'short', watch: true } }),
  ]
  const vb = vcfg.map((cfg, i) => body(cfg, [VIS_X[i], 0, VIS_Z[i]], i === 0 ? 1.5 : 1.62))
  const visAt = (i: number, c: number) => {
    const t0 = T07.walk[0] + i * 0.35
    const k = clamp01((c - t0) / (T07.walk[1] - t0))
    const x = lerp(VIS_X[i], DOOR_X + (i === 0 ? -0.1 : 0.1), k)
    const z = lerp(VIS_Z[i], FAC_Z + 0.5 + (i ? 0.12 : 0), k)
    return { x, z, walking: c > t0 && c < T07.walk[1] ? 1 : 0, op: 1 - seg(c, T07.enter[0] + i * 0.2, T07.enter[1] + i * 0.2) }
  }
  const visPose = (i: number) => (p: Pose, c: number) => {
    const at = visAt(i, c)
    walkArms(p, c, at.walking)
    walkLegs(p, c, at.walking, 1)
    /* while waiting: they watch the inspector (to their right), then the door */
    lookAt(p, 0.9, 1 - at.walking, 0.1)
    lookAt(p, 0.5, hold(c, T07.door[0], T07.door[1], 9, 9.5), 0)
  }
  const HB = devHold(HOLD07)
  const ins = person({ config: ib.cfg, dress: crew('#FFFFFF', '#B7C1CF'), seed: 2307, faces: [[0, 'neutral'], [T07.c1[0], 'thinking'], [T07.t1, 'happy'], [T07.c2[0], 'thinking'], [T07.t2, 'happy'], [T07.write[0], 'neutral'], [T07.door[0], 'proud'], [T07.reset[0], 'neutral']], pose: insPose, loop: L07, height: ib.h, frames: F07, redraw, holdT: HB, wide: 110 })
  ins.object.position.copy(ib.root)
  scene.add(ins.object)
  const vis = vb.map((b, i) => {
    const sp = person({ config: b.cfg, dress: i === 1 ? withTop(BAG('#2B3F86', '#5B88FF')) : undefined, seed: 2308 + i, faces: [[0, 'neutral'], [T07.t2, 'happy'], [T07.door[0], 'excited'], [T07.reset[0], 'neutral']], pose: visPose(i), loop: L07, height: b.h, frames: F07, redraw, holdT: HB })
    scene.add(sp.object)
    return sp
  })
  /* the clipboard in his right hand, his hands drawn again in front of it */
  const clip = new THREE.Group()
  clip.add(box(0.2, 0.27, 0.012, mat('#A9824F', { roughness: 0.6 }), [0, 0, 0], 0.01))
  const clipTex = liveTex(80, 100, (g, s) => {
    rr(g, 0, 0, 80, 100, 4, '#FFFFFF')
    for (let k = 0; k < 4; k++) rr(g, 10, 18 + k * 18, 44, 5, 2.5, '#C9D3E6')
    const marks = [s >= 1, s >= 2, s >= 3]
    marks.forEach((m, k) => {
      if (!m) return
      g.strokeStyle = C.greenDark
      g.lineWidth = 3.5
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(60, 20 + k * 18)
      g.lineTo(64, 24 + k * 18)
      g.lineTo(71, 15 + k * 18)
      g.stroke()
    })
  })
  clip.add(picture(clipTex.tex, 0.17, 0.215, [0, -0.015, 0.008], { transparent: false }))
  clip.add(box(0.07, 0.025, 0.02, mat('#9AA3B2', { metalness: 0.5, roughness: 0.3 }), [0, 0.13, 0.012], 0.005))
  flat(clip)
  scene.add(clip)
  const insFront = frontArms(scene, ins, ib, camera, 't07i', 0.16)
  const clk = slideClock('S23T07', scene, HB, [ins, ...vis])
  const hw = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L07)
    const cq = frameT(c, L07, F07)
    ins.update(c, camera)
    vis.forEach((sp, i) => {
      const at = visAt(i, c)
      sp.object.position.set(at.x, bob(at.walking, c), at.z)
      sp.update(c, camera)
      fadeP(sp, Math.min(at.op, seg(c, T07.reset[0], T07.reset[1]) + (c < T07.reset[0] ? 1 : 0)))
    })
    /* reset: the two reappear at their places */
    const re = seg(c, T07.reset[0], T07.reset[1])
    if (c >= T07.reset[0]) vis.forEach((sp, i) => {
      sp.object.position.set(VIS_X[i], 0, VIS_Z[i])
      fadeP(sp, re)
    })
    const back = 1 - re
    showBadge(tick1, c >= T07.t1 ? pop(c, T07.t1) * (c >= T07.reset[0] ? back : 1) : 0, camera)
    showBadge(tick2, c >= T07.t2 ? pop(c, T07.t2) * (c >= T07.reset[0] ? back : 1) : 0, camera)
    clipTex.paint(c >= T07.reset[0] + 0.3 ? 0 : (c >= T07.t1 ? 1 : 0) + (c >= T07.t2 ? 1 : 0) + (c >= T07.t3 ? 1 : 0))
    /* the tape: unhooked from the right post it swings down on the left one; back up at the reset */
    const dr = seg(c, T07.drop[0], T07.drop[1]) * back
    tapeG.rotation.z = -dr * 1.45
    /* the door swings in, closes again at the reset */
    hinge.rotation.y = seg(c, T07.door[0], T07.door[1]) * back * 1.35
    handWorld('R', ib.sh, clipHold, ib.h, ib.root, camera, hw, 0.05)
    clip.position.set(hw.x, hw.y + 0.06, hw.z)
    clip.rotation.set(-0.2, yawTo(ib.root, camera), -0.15)
    insFront(hold(cq, T07.write[0], T07.write[1], T07.write[2], T07.write[3]) > 0.02 ? insArmL(cq) : null, clipHold)
  }
}

/** the code file: a page of code lines (bars), two groups the lens checks */
const codeTex = () =>
  canvasTex(300, 220, (g) => {
    rr(g, 0, 0, 300, 220, 14, '#FFFFFF')
    rr(g, 0, 0, 300, 30, 14, '#E3ECFF')
    g.fillRect(0, 16, 300, 14)
    for (const [i, col] of ['#FF8A3D', '#F2B33D', '#22C55E'].entries()) {
      g.fillStyle = col
      g.beginPath()
      g.arc(18 + i * 16, 15, 5, 0, TAU)
      g.fill()
    }
    const lines: [number, number, string][] = [[20, 120, '#2D63FB'], [40, 160, '#14B8A6'], [40, 110, '#8B5CF6'], [20, 90, '#2D63FB'], [40, 150, '#E4578F'], [40, 120, '#14B8A6'], [20, 70, '#2D63FB']]
    lines.forEach(([x, w, col], k) => {
      const y = 44 + k * 24
      rr(g, 12, y + 2, 10, 8, 3, '#C9D3E6')
      rr(g, 30 + x, y, w, 12, 6, col)
      rr(g, 36 + x + w, y, 40, 12, 6, '#D6E0EE')
    })
  })

function setupT07Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#D9EAF8')
  setCam(camera, CAM07, AT07, FOV07)
  lights(scene, [0, 0.8, -0.6], 2.0, 4.5)
  scene.add(floorPlane(12, 9, mat('#E2E8F2', { roughness: 0.9 }), [0, 0, 1.4]))
  scene.add(floorPlane(12, 2.4, mat('#C9D6EC', { roughness: 0.95 }), [0, 0.002, -2.4]))
  /* the code file stands where the shop is */
  const panel = new THREE.Group()
  panel.position.set(0, 1.0, FAC_Z - 0.1)
  scene.add(panel)
  panel.add(box(2.3, 1.72, 0.08, mat('#C9D3E6', { roughness: 0.6 }), [0, 0, -0.05], 0.04))
  panel.add(picture(codeTex(), 2.2, 1.62, [0, 0, 0.0], { transparent: false }))
  scene.add(box(0.6, 0.12, 0.4, mat('#8A97B3', { roughness: 0.5 }), [0, 0.06, FAC_Z - 0.1], 0.02))
  /* the two checked groups: a glow band over each, a tick at its right end */
  const bandA = halo('#5B8CFF', 1)
  bandA.scale.set(2.0, 0.45, 1)
  bandA.position.set(0.1, 1.33, FAC_Z - 0.02)
  const bandB = halo('#5B8CFF', 1)
  bandB.scale.set(2.0, 0.45, 1)
  bandB.position.set(0.1, 0.78, FAC_Z - 0.02)
  scene.add(bandA, bandB)
  const tk = tickTex()
  const tick1 = badge(tk, 0.2)
  tick1.position.set(PILLAR_X, 1.33, FAC_Z + 0.1)
  const tick2 = badge(tk, 0.2)
  tick2.position.set(PILLAR_X, 0.78, FAC_Z + 0.1)
  scene.add(tick1, tick2)
  /* the linter's lens, where the inspector stands: a ring with a handle on a stand, it swings to each group */
  const lensG = new THREE.Group()
  lensG.position.set(INS[0], 0, INS[2])
  scene.add(lensG)
  lensG.add(cyl(0.025, 0.025, 1.0, mat('#2C3545', { roughness: 0.4 }), [0, 0.5, 0], 12))
  lensG.add(cyl(0.16, 0.18, 0.04, mat('#2C3545', { roughness: 0.4 }), [0, 0.02, 0], 24))
  const arm = new THREE.Group()
  arm.position.set(0, 1.0, 0)
  lensG.add(arm)
  const ringM = mat('#2D63FB', { roughness: 0.3, metalness: 0.2 })
  const ring = mesh(new THREE.TorusGeometry(0.17, 0.03, 16, 40), ringM, [-0.42, 0, 0])
  arm.add(ring)
  const glass = mesh(new THREE.CircleGeometry(0.16, 40), new THREE.MeshStandardMaterial({ color: '#CFE0FF', transparent: true, opacity: 0.45, roughness: 0.05 }), [-0.42, 0, 0])
  arm.add(glass)
  const stick = cyl(0.02, 0.02, 0.26, mat('#2C3545', { roughness: 0.4 }), [-0.13, 0, 0], 10)
  stick.rotation.z = Math.PI / 2
  arm.add(stick)
  /* the run block (where the door is), a bar across in front of it (the tape) */
  const runM = glowM('#22C55E', '#DDE5F0', { roughness: 0.35 })
  const RUN_OFF = new THREE.Color('#DDE5F0')
  const RUN_ON = new THREE.Color('#22C55E')
  const run = box(0.6, 0.6, 0.34, runM, [DOOR_X, 0.42, FAC_Z + 0.32], 0.08)
  scene.add(run)
  scene.add(box(0.7, 0.12, 0.44, mat('#8A97B3', { roughness: 0.5 }), [DOOR_X, 0.06, FAC_Z + 0.32], 0.02))
  const playS = new THREE.Shape()
  playS.moveTo(-0.08, -0.1)
  playS.lineTo(0.12, 0)
  playS.lineTo(-0.08, 0.1)
  playS.closePath()
  const playM = glowM('#FFFFFF', '#2D63FB')
  const play = mesh(new THREE.ShapeGeometry(playS), playM, [DOOR_X, 0.44, FAC_Z + 0.495])
  scene.add(play)
  const runHalo = halo('#7FE0A0', 1.3)
  runHalo.position.set(DOOR_X, 0.45, FAC_Z + 0.55)
  scene.add(runHalo)
  const postM = mat('#9AA3B2', { metalness: 0.4, roughness: 0.4 })
  const PX0 = DOOR_X - 0.5
  const PX1 = DOOR_X + 0.42
  const PZT = FAC_Z + 0.62
  for (const x of [PX0, PX1]) {
    scene.add(cyl(0.02, 0.02, 0.72, postM, [x, 0.36, PZT], 12))
    scene.add(cyl(0.07, 0.07, 0.03, postM, [x, 0.015, PZT], 16))
  }
  const barG = new THREE.Group()
  barG.position.set(PX0, 0.66, PZT)
  scene.add(barG)
  const barB = box(PX1 - PX0, 0.06, 0.04, mat('#2D63FB', { roughness: 0.4 }), [(PX1 - PX0) / 2, 0, 0], 0.02)
  barG.add(barB)
  /* the two run tokens where the visitors wait */
  const toks = VIS_X.map((x, i) => {
    const tok = commitToken()
    tok.g.scale.setScalar(0.9)
    tok.g.position.set(x, 0.45, VIS_Z[i])
    scene.add(tok.g)
    return tok
  })
  /* the lens aims: rest (level), group A (up-left), group B (down-left), the bar (down) */
  const aimA = 0.45
  const aimB = -0.15
  const aimBar = -0.6
  const clk = slideClock('S23T07', scene, devHold(HOLD07), [])
  return (t: number) => {
    const c = mod(clk.time(t), L07)
    const re = seg(c, T07.reset[0], T07.reset[1])
    const back = 1 - re
    const a1 = hold(c, T07.c1[0], T07.c1[1], T07.c1[2], T07.c1[3])
    const a2 = hold(c, T07.c2[0], T07.c2[1], T07.c2[2], T07.c2[3])
    const a3 = hold(c, T07.unhook[0], T07.unhook[1], T07.unhook[2], T07.unhook[3])
    arm.rotation.z = -(aimA * a1 + aimB * a2 + aimBar * a3) * -1
    arm.position.y = 1.0 + 0.25 * a1 - 0.18 * a2 - 0.25 * a3
    lensG.rotation.y = -0.25 * (a1 + a2 + a3)
    setOp(bandA, 0.55 * hold(c, T07.c1[1] - 0.1, T07.c1[1] + 0.1, T07.c1[2], T07.c1[3]))
    setOp(bandB, 0.55 * hold(c, T07.c2[1] - 0.1, T07.c2[1] + 0.1, T07.c2[2], T07.c2[3]))
    bandA.quaternion.copy(camera.quaternion)
    bandB.quaternion.copy(camera.quaternion)
    showBadge(tick1, c >= T07.t1 ? pop(c, T07.t1) * (c >= T07.reset[0] ? back : 1) : 0, camera)
    showBadge(tick2, c >= T07.t2 ? pop(c, T07.t2) * (c >= T07.reset[0] ? back : 1) : 0, camera)
    barG.rotation.z = -seg(c, T07.drop[0], T07.drop[1]) * back * 1.45
    const on = seg(c, T07.door[0], T07.door[1]) * back
    runM.emissiveIntensity = 0.45 * on
    runM.color.lerpColors(RUN_OFF, RUN_ON, on)
    playM.emissiveIntensity = 0.3 + 0.9 * on
    setOp(runHalo, 0.6 * on * (0.85 + 0.15 * Math.sin(c * 5)))
    runHalo.quaternion.copy(camera.quaternion)
    toks.forEach((tok, i) => {
      const t0 = T07.walk[0] + i * 0.35
      const k = sm(clamp01((c - t0) / (T07.walk[1] - t0)))
      const end = new THREE.Vector3(DOOR_X + (i === 0 ? -0.1 : 0.1), 0.6, FAC_Z + 0.5)
      const start = new THREE.Vector3(VIS_X[i], 0.45, VIS_Z[i])
      tok.g.position.lerpVectors(start, end, k)
      tok.g.position.y += Math.sin(k * Math.PI) * 0.35 + 0.02 * Math.sin(c * 5 + i)
      const op = Math.min(1 - seg(c, T07.enter[0] + i * 0.2, T07.enter[1] + i * 0.2), c >= T07.reset[0] ? re : 1)
      const s = Math.max(0.001, 0.9 * (c >= T07.reset[0] ? re : op))
      tok.g.scale.setScalar(s)
      if (c >= T07.reset[0]) tok.g.position.copy(start)
      setOp(tok.h, 0.5 * s)
      tok.h.quaternion.copy(camera.quaternion)
    })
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
  H_T02Everyday: card('S23T02', setupT02Everyday, devHold(HOLD02)),
  H_T02Concept: card('S23T02', setupT02Concept, devHold(HOLD02)),
  H_T04Everyday: card('S23T04', setupT04Everyday, devHold(HOLD04)),
  H_T04Concept: card('S23T04', setupT04Concept, devHold(HOLD04)),
  H_T07Everyday: card('S23T07', setupT07Everyday, devHold(HOLD07)),
  H_T07Concept: card('S23T07', setupT07Concept, devHold(HOLD07)),
}
export const css = ''
