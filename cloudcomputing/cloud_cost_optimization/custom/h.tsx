/**
 * Session 31 (Cloud Cost Optimization): the five 3D analogy pairs. No words on any card.
 *   T01-AN  a bank statement listing every purchase / a cloud bill listing every resource
 *   T06-AN  a gym: coins per visit against a membership / a server: coins per hour against a commitment
 *   T07-AN  a librarian labelling and shelving books / servers tagged and sorted into groups
 *   T11-AN  a water tank's float alarm / spend rising to its budget line
 *   T14-AN  a school canteen committee / a FinOps team: show the spend, trim it, review the bill
 * The helpers down to the first scene are Session 29's custom/h.tsx, unchanged.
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
function slideClock(key: string, scene: THREE.Scene, holdT: number, people: { ready: Promise<void> }[]) {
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
  /* a pair with no people in it (T04) has nobody to wait for: shown as soon as both scenes are set up */
  if (ck.scenes >= CARDS && ck.pending <= 0) Promise.resolve().then(() => ck.pending <= 0 && go(ck))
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
function ClockCard({ id, w, h, children }: { id: string; w: number; h: number; children: ReactNode }) {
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
  frontM.customProgramCacheKey = () => 's31h-front-' + key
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


/* ================================================================== S28 shared */

const plankTex = (a: string, b: string, rep: [number, number]) => tileTex(a, b, 2, rep)
/** soft grey smoke (normal blending) */
const smokeTex = () =>
  canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, 'rgba(96,104,124,0.75)')
    r.addColorStop(0.55, 'rgba(120,128,148,0.35)')
    r.addColorStop(1, 'rgba(140,148,168,0)')
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
  })
function puffs(scene: THREE.Scene, n: number, size: number) {
  const tex = smokeTex()
  return Array.from({ length: n }, () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }))
    m.renderOrder = 3
    scene.add(m)
    return m
  })
}
/** flames: a few cones that flicker */
function flames(scene: THREE.Scene, at: V3, s: number) {
  const g = new THREE.Group()
  const cs: THREE.Mesh[] = []
  ;([[0, 0, 0.11, 0.34, '#FF7A2A'], [-0.08, 0.03, 0.07, 0.22, '#FF8A3D'], [0.09, 0.02, 0.07, 0.24, '#FF8A3D'], [0, 0.05, 0.06, 0.2, '#FFD25A']] as const).forEach(([x, z, r, h, c]) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92, toneMapped: false }))
    m.geometry.translate(0, h / 2, 0)
    m.position.set(x, 0, z)
    cs.push(m)
    g.add(m)
  })
  g.position.set(...at)
  g.scale.setScalar(s)
  scene.add(g)
  return (c: number, L: number) => cs.forEach((m, i) => m.scale.set(1 + 0.1 * Math.sin((TAU * c * (9 + i)) / L), 1 + 0.2 * Math.sin((TAU * c * (13 + i * 3)) / L + i), 1))
}
const digitsTex = (w: number, h: number, bg: string, fg: string, size: number, text: (s: number) => string) =>
  liveTex(w, h, (g, s) => {
    rr(g, 0, 0, w, h, 10, bg)
    g.fillStyle = fg
    g.font = `700 ${size}px "DM Sans", system-ui, sans-serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text(s), w / 2, h / 2 + size * 0.06)
  })
/** a round dial face: an arc of ticks, blue then orange */
const dialTex = (dark: boolean) =>
  canvasTex(256, 256, (g) => {
    g.fillStyle = dark ? '#18244C' : '#FFFFFF'
    g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill()
    g.lineWidth = 14; g.lineCap = 'round'
    g.strokeStyle = '#4F86FF'; g.beginPath(); g.arc(128, 128, 98, 0.75 * Math.PI, 1.8 * Math.PI); g.stroke()
    g.strokeStyle = C.orange; g.beginPath(); g.arc(128, 128, 98, 1.86 * Math.PI, 2.25 * Math.PI); g.stroke()
    g.lineWidth = 5; g.strokeStyle = dark ? '#DCE6FF' : '#53648F'
    for (let i = 0; i <= 10; i++) {
      const a = (0.75 + i * 0.15) * Math.PI
      g.beginPath(); g.moveTo(128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82); g.lineTo(128 + Math.cos(a) * (i % 2 ? 74 : 66), 128 + Math.sin(a) * (i % 2 ? 74 : 66)); g.stroke()
    }
  })
/** a dial with a needle; `set(k)` 0..1 */
function dial(r: number, dark: boolean) {
  const g = new THREE.Group()
  const rim = cyl(r * 1.08, r * 1.08, 0.05, mat(dark ? '#5B6C9E' : '#33457C', { roughness: 0.35, metalness: 0.3 }), [0, 0, -0.03], 48)
  rim.rotation.x = Math.PI / 2
  g.add(rim, picture(dialTex(dark), r * 2, r * 2, [0, 0, 0.002]))
  const n = new THREE.Group()
  n.add(flat(box(r * 0.07, r * 0.72, 0.012, mat(C.orange, { roughness: 0.4, emissive: new THREE.Color(C.orange), emissiveIntensity: 0.35 }), [0, r * 0.3, 0], 0.004)))
  n.position.z = 0.02
  const cap = cyl(r * 0.12, r * 0.12, 0.03, mat(dark ? '#FFFFFF' : C.navy, { roughness: 0.3 }), [0, 0, 0.03])
  cap.rotation.x = Math.PI / 2
  g.add(n, cap)
  return { g, set: (k: number) => (n.rotation.z = (135 - 270 * k) * DEG) }
}

/* ================================================================== S29 shared */

const COURIER_CAP = (
  <g data-part="cap">
    <path d="M -58 -44 C -62 -108 62 -108 58 -44 Z" fill="#2D63FB" stroke="#0146C7" strokeWidth={3} />
    <path d="M -60 -46 Q 0 -66 60 -46 L 74 -30 Q 0 -52 -74 -30 Z" fill="#0146C7" />
    <circle cx={0} cy={-74} r={9} fill="#FFFFFF" />
  </g>
)
/** an open white lab coat (Session 11's custom/h.tsx) */
const LAB_COAT = (shirt: string) => (
  <g data-part="labcoat">
    <path d="M 186 203 L 214 203 L 200 292 Z" fill={shirt} />
    <path d="M 134 214 C 140 206 168 202 186 202 L 198 300 L 198 478 L 132 478 C 130 400 128 300 134 214 Z" fill="#FFFFFF" stroke="#D4DDEC" strokeWidth={2.5} />
    <path d="M 266 214 C 260 206 232 202 214 202 L 202 300 L 202 478 L 268 478 C 270 400 272 300 266 214 Z" fill="#FFFFFF" stroke="#D4DDEC" strokeWidth={2.5} />
    <path d="M 186 202 L 172 240 L 192 262 Z M 214 202 L 228 240 L 208 262 Z" fill="#F1F5FB" stroke="#D4DDEC" strokeWidth={2} />
    <rect x={146} y={378} width={34} height={28} rx={4} fill="none" stroke="#D4DDEC" strokeWidth={2.5} />
    <rect x={220} y={378} width={34} height={28} rx={4} fill="none" stroke="#D4DDEC" strokeWidth={2.5} />
  </g>
)
const STETHOSCOPE = (
  <g data-part="stethoscope" fill="none" strokeLinecap="round">
    <path d="M 184 204 C 170 236 170 278 186 304" stroke="#33415F" strokeWidth={5} />
    <path d="M 216 204 C 230 232 232 256 226 272" stroke="#33415F" strokeWidth={5} />
    <circle cx={190} cy={314} r={10} fill="#C9D3E6" stroke="#33415F" strokeWidth={4} />
    <circle cx={226} cy={278} r={4} fill="#33415F" />
  </g>
)
const doctorDress = (shirt: string, steth: boolean) => (k: Skin): Skin => ({ ...k, top: <>{k.top}{LAB_COAT(shirt)}</>, neckExtras: <>{k.neckExtras}{steth && STETHOSCOPE}</> })

/** a coloured glow for a light room (normal blending, so it keeps its colour on a pale wall) */
function aura(rgb: string, size: number) {
  const tex = canvasTex(64, 64, (g) => {
    const q = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    q.addColorStop(0, `rgba(${rgb},0.75)`); q.addColorStop(0.45, `rgba(${rgb},0.3)`); q.addColorStop(1, `rgba(${rgb},0)`)
    g.fillStyle = q; g.fillRect(0, 0, 64, 64)
  })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }))
  m.renderOrder = 4
  return m
}
/** a map pin standing on its tip */
function pin(s: number) {
  const g = new THREE.Group()
  const m = mat(C.orange, { roughness: 0.3, emissive: new THREE.Color(C.orange), emissiveIntensity: 0.25 })
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.62, 32), m)
  cone.rotation.x = Math.PI
  cone.position.y = 0.31
  const ball = sphere(0.315, m, [0, 0.72, 0])
  const eye = sphere(0.14, mat('#FFFFFF', { roughness: 0.3 }), [0, 0.74, 0.21])
  g.add(cone, ball, eye)
  flat(g)
  g.scale.setScalar(s)
  g.visible = false
  return g
}
const showPin = (g: THREE.Group, s: number, k: number, y: number, c: number) => {
  g.visible = k > 0.01
  g.scale.setScalar(Math.max(0.001, s * k))
  g.position.y = y + 0.03 * Math.abs(Math.sin(c * 3.1))
}
/** an orange warning triangle (a symbol, not a word) */
const warnTex = () =>
  canvasTex(64, 64, (g) => {
    g.lineJoin = 'round'
    g.fillStyle = g.strokeStyle = '#F0503C'
    g.lineWidth = 10
    g.beginPath(); g.moveTo(32, 12); g.lineTo(54, 50); g.lineTo(10, 50); g.closePath(); g.stroke(); g.fill()
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.lineCap = 'round'
    g.beginPath(); g.moveTo(32, 24); g.lineTo(32, 37); g.stroke()
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(32, 47, 3.6, 0, TAU); g.fill()
  })
/** a server cabinet: n units, each with its own lights; `front[i]` is unit i's face, `slide[i]` moves it out */
function rack(scene: THREE.Scene, x: number, z: number, w: number, h: number, n: number) {
  scene.add(box(w, h, 0.6, mat('#26325C', { roughness: 0.45 }), [x, h / 2, z], 0.035))
  const step = (h - 0.16) / n
  return Array.from({ length: n }, (_, i) => {
    const y = 0.08 + step * (i + 0.5)
    const g = new THREE.Group()
    const face = mat('#4A5D9C', { roughness: 0.4 })
    g.add(box(w - 0.1, step - 0.05, 0.5, face, [0, 0, -0.22], 0.015))
    const leds = Array.from({ length: 3 }, (_, j) => {
      const m = glowM('#5BE39A', '#2A3868')
      g.add(flat(box(0.045, 0.05, 0.02, m, [w * 0.5 - 0.12 - j * 0.075, 0, 0.035], 0.006)))
      return m
    })
    for (let k = 0; k < 3; k++) g.add(flat(box(0.022, step * 0.42, 0.015, mat('#26325C'), [-w * 0.5 + 0.11 + k * 0.045, 0, 0.034])))
    g.position.set(x, y, z + 0.3)
    scene.add(g)
    return { g, leds, y, face, step }
  })
}
const blink = (leds: THREE.MeshStandardMaterial[], c: number, L: number, i: number, k = 1) =>
  leds.forEach((m, j) => (m.emissiveIntensity = k * (0.95 + 0.75 * Math.sin((TAU * c * (4 + ((i + j) % 4))) / L + i * 1.7 + j))))
/** a wall screen; draw(g, state) on a 300 x 200 page */
function screen(scene: THREE.Scene, x: number, y: number, z: number, w: number, h: number, draw: (g: CanvasRenderingContext2D, s: number) => void, frame = '#26325C') {
  scene.add(box(w + 0.1, h + 0.1, 0.08, mat(frame, { roughness: 0.4 }), [x, y, z - 0.05], 0.03))
  const t = liveTex(300, Math.round((300 * h) / w), draw)
  scene.add(picture(t.tex, w, h, [x, y, z]))
  return t.paint
}
/** a lamp on a foot, green or red */
function beacon(scene: THREE.Scene, at: V3, s = 1) {
  scene.add(cyl(0.11 * s, 0.13 * s, 0.07 * s, mat('#26325C', { roughness: 0.4 }), [at[0], at[1] + 0.035 * s, at[2]], 32))
  const m = new THREE.MeshStandardMaterial({ color: '#22C55E', emissive: new THREE.Color('#22C55E'), emissiveIntensity: 0.6, roughness: 0.25 })
  const dome = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 * s, 0.09 * s, 10, 28), m)
  dome.position.set(at[0], at[1] + 0.17 * s, at[2])
  scene.add(dome)
  const g = aura('34,197,94', 0.62 * s), r = aura('240,54,43', 0.95 * s)
  for (const h of [g, r]) { h.position.set(at[0], at[1] + 0.17 * s, at[2] - 0.02); scene.add(h) }
  const green = new THREE.Color('#22C55E'), red = new THREE.Color('#F0362B')
  return (on: number, beat: number, camera: THREE.Camera) => {
    m.color.copy(green).lerp(red, on)
    m.emissive.copy(m.color)
    m.emissiveIntensity = lerp(0.35, 0.2 + 0.4 * beat, on)
    setOp(g, 0.5 * (1 - on)); setOp(r, on * (0.35 + 0.65 * beat))
    g.quaternion.copy(camera.quaternion); r.quaternion.copy(camera.quaternion)
  }
}
/** rings of sound leaving a point */
function sound(scene: THREE.Scene, at: V3, r = 0.28) {
  const ms = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.011, 10, 56), new THREE.MeshBasicMaterial({ color: '#F0503C', transparent: true, depthWrite: false, opacity: 0, toneMapped: false }))
    m.position.set(...at)
    scene.add(m)
    return m
  })
  return (c: number, on: number, camera: THREE.Camera) => ms.forEach((m, i) => {
    const k = mod(c * 0.95 + i / 3, 1)
    m.scale.setScalar(0.9 + k * 1.05)
    ;(m.material as THREE.MeshBasicMaterial).opacity = on * (1 - k) * 0.8
    m.quaternion.copy(camera.quaternion)
  })
}
const tileFloor = () => tileTex('#EEF3FF', '#CFDCF7', 2, [6, 5])


/* ================================================================== S31 shared */

const goldM = () => mat('#F2B33D', { roughness: 0.32, metalness: 0.35, emissive: new THREE.Color('#F2A020'), emissiveIntensity: 0.18 })
const rimM = () => mat('#D8922A', { roughness: 0.4, metalness: 0.35 })
/** a coin lying flat, its middle at the origin */
function coin(r: number, h = 0.05, top = goldM(), rim = rimM()) {
  const g = new THREE.Group()
  g.add(cyl(r, r, h, rim, [0, 0, 0], 32), cyl(r * 0.84, r * 0.84, h * 1.12, top, [0, 0, 0], 32))
  return g
}
/** a coin standing up, facing the room, with its dollar sign */
const coinFace = () => canvasTex(96, 96, (g) => {
  g.fillStyle = '#D8922A'; g.beginPath(); g.arc(48, 48, 47, 0, TAU); g.fill()
  g.fillStyle = '#FFD06A'; g.beginPath(); g.arc(48, 48, 39, 0, TAU); g.fill()
  g.fillStyle = '#9A6310'; g.font = '700 58px "DM Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 48, 52)
})
function flyCoins(scene: THREE.Scene, n: number, size: number) {
  const tex = coinFace()
  return Array.from({ length: n }, () => { const m = picture(tex, size, size, [0, 0, 0]); m.visible = false; m.renderOrder = 6; scene.add(m); return m })
}
/** k 0..1 on an arc from a to b */
const arc = (m: THREE.Object3D, a: V3, b: V3, k: number, up: number, camera: THREE.Camera) => {
  m.visible = k > 0.001 && k < 0.999
  const e = sm(k)
  m.position.set(lerp(a[0], b[0], e), lerp(a[1], b[1], e) + up * Math.sin(Math.PI * e), lerp(a[2], b[2], e))
  m.scale.setScalar(Math.min(1, k * 7, (1 - k) * 7))
  m.quaternion.copy(camera.quaternion)
}
const wood = () => plankTex('#D9B98C', '#C4A06F', [6, 5])
const techRoom = (scene: THREE.Scene) => { scene.background = new THREE.Color('#E6EFFF'); return room(scene, { wall: '#D5E2FF', floor: tileFloor(), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 }) }
const stage = (kit: StageKit) => { setCam(kit.camera, [0, 1.65, 5.5], [0, 1.24, -0.5], 32); lights(kit.scene, [0, 1, 0], 1.8, 4) }

/* ================================================================== T01 · a bank statement / a cloud bill */
/* four things used one after another (0.5 s, then every 0.85 s); each sends its coin to its own line; the total comes last */
const L01 = 7.4
const F01 = 74
const HOLD01 = 5.4
const USE = (i: number) => 0.5 + i * 0.85
const rows01 = (c: number) => (c > 6.7 ? 0 : [0, 1, 2, 3].filter((i) => c > USE(i) + 0.62).length + (c > 4.5 ? 1 : 0))
type Glyph = (g: CanvasRenderingContext2D) => void
/** the four small pictures of a page's lines, drawn on a 24 x 24 box */
const SHOP: Glyph[] = [
  (g) => { rr(g, 3, 7, 14, 14, 3, '#C4703A'); g.strokeStyle = '#C4703A'; g.lineWidth = 3; g.beginPath(); g.arc(18, 13, 4, -1.4, 1.4); g.stroke() },
  (g) => { rr(g, 3, 8, 18, 14, 2, '#22A95B'); g.strokeStyle = '#22A95B'; g.lineWidth = 2.6; g.beginPath(); g.arc(12, 8, 5, Math.PI, 0); g.stroke() },
  (g) => { rr(g, 4, 2, 16, 20, 2, '#2D63FB'); rr(g, 8, 6, 9, 3, 1, '#FFFFFF') },
  (g) => { rr(g, 1, 5, 22, 13, 3, '#E5484D'); rr(g, 4, 8, 16, 4, 1, '#FFFFFF'); g.fillStyle = '#22304F'; for (const x of [7, 17]) { g.beginPath(); g.arc(x, 19, 3, 0, TAU); g.fill() } },
]
const CLOUD: Glyph[] = [
  (g) => { for (let i = 0; i < 3; i++) { rr(g, 2, 2 + i * 7, 20, 6, 2, '#7CA4FF'); rr(g, 16, 4 + i * 7, 3, 2, 1, '#4ADE80') } },
  (g) => { g.fillStyle = '#7ED3C6'; g.fillRect(3, 6, 18, 12); for (const y of [18, 12, 6]) { g.beginPath(); g.ellipse(12, y, 9, 3.4, 0, 0, TAU); g.fillStyle = y === 6 ? '#D4F5EF' : '#4FBDAE'; g.fill() } },
  (g) => { g.strokeStyle = '#FFB27D'; g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(8, 6); g.lineTo(2, 12); g.lineTo(8, 18); g.moveTo(16, 6); g.lineTo(22, 12); g.lineTo(16, 18); g.stroke() },
  (g) => { g.strokeStyle = '#8FB2FF'; g.lineWidth = 3.6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(12, 21); g.lineTo(12, 4); g.moveTo(5, 11); g.lineTo(12, 4); g.lineTo(19, 11); g.stroke() },
]
/** the page: four lines, then a rule and the total; state 0..5 */
const pageDraw = (dark: boolean, gl: Glyph[]) => (g: CanvasRenderingContext2D, s: number) => {
  rr(g, 0, 0, 220, 250, 10, dark ? '#111A3A' : '#FFFFFF')
  rr(g, 0, 0, 220, 30, 10, dark ? '#2D63FB' : '#22A95B')
  rr(g, 14, 11, 84, 8, 4, 'rgba(255,255,255,0.85)')
  for (let i = 0; i < 4; i++) {
    const y = 42 + i * 39
    rr(g, 10, y, 200, 33, 7, dark ? '#1C2850' : '#F1F5FD')
    if (s <= i) continue
    g.save(); g.translate(19, y + 5); gl[i](g); g.restore()
    rr(g, 56, y + 12, [82, 66, 92, 58][i], 9, 4.5, dark ? '#9DB8F5' : '#8FA3CC')
    rr(g, 164, y + 9, [34, 22, 28, 38][i], 15, 6, '#F2A93B')
  }
  if (s > 4) { rr(g, 10, 202, 200, 3, 1.5, dark ? '#7CA4FF' : '#22304F'); rr(g, 14, 217, 60, 14, 6, dark ? '#DCE6FF' : '#22304F'); rr(g, 122, 213, 84, 22, 8, '#FF8A3D') }
}
/** the open shelf with four places, and where each place's thing stands */
const CUB: V3[] = [[-1.42, 1.2, -0.72], [-0.82, 1.2, -0.72], [-1.42, 0.46, -0.72], [-0.82, 0.46, -0.72]]
function cubby(scene: THREE.Scene, col: string, back: string) {
  const m = mat(col, { roughness: 0.55 })
  scene.add(box(1.28, 1.62, 0.04, mat(back, { roughness: 0.8 }), [-1.12, 1.06, -0.98], 0.01))
  for (const x of [-1.76, -1.12, -0.48]) scene.add(box(0.05, 1.66, 0.52, m, [x, 1.05, -0.74], 0.012))
  for (const y of [0.43, 1.17, 1.88]) scene.add(box(1.33, 0.05, 0.54, m, [-1.12, y, -0.74], 0.012))
  scene.add(box(1.33, 0.4, 0.5, m, [-1.12, 0.2, -0.74], 0.012))
}
const shopThings = () => {
  const cup = new THREE.Group()
  const cupM = mat('#FFFFFF', { roughness: 0.35 })
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 10, 28), cupM); h.position.set(0.15, 0.15, 0)
  cup.add(cyl(0.14, 0.105, 0.27, cupM, [0, 0.135, 0]), cyl(0.12, 0.12, 0.012, mat('#6B3F22'), [0, 0.268, 0]), h, flat(cyl(0.137, 0.121, 0.09, mat('#C4703A'), [0, 0.13, 0])))
  const bag = new THREE.Group()
  const loop1 = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 24, Math.PI), mat('#157A40')); loop1.position.set(0, 0.32, 0.06)
  bag.add(box(0.34, 0.34, 0.2, mat('#22A95B', { roughness: 0.7 }), [0, 0.17, 0], 0.02), loop1, box(0.12, 0.12, 0.012, mat('#E5484D'), [0, 0.17, 0.104], 0.03))
  const book = new THREE.Group()
  book.add(box(0.28, 0.38, 0.09, mat('#2D63FB', { roughness: 0.5 }), [0, 0.19, 0], 0.012), box(0.25, 0.35, 0.07, mat('#FFFFFF'), [0.022, 0.19, 0]), flat(box(0.15, 0.05, 0.01, mat('#FFFFFF'), [0, 0.28, 0.048], 0.01)))
  const bus = new THREE.Group()
  bus.add(box(0.44, 0.2, 0.2, mat('#E5484D', { roughness: 0.35 }), [0, 0.17, 0], 0.03), flat(box(0.36, 0.075, 0.205, mat('#CFE3FF', { roughness: 0.2 }), [0, 0.2, 0], 0.01)))
  for (const x of [-0.13, 0.13]) { const w = cyl(0.05, 0.05, 0.22, mat('#22304F'), [x, 0.06, 0]); w.rotation.x = Math.PI / 2; bus.add(w) }
  return [cup, bag, book, bus]
}
const cloudThings = () => {
  const srv = new THREE.Group()
  for (let i = 0; i < 3; i++) srv.add(box(0.42, 0.11, 0.24, mat('#33427A', { roughness: 0.4 }), [0, 0.06 + i * 0.125, 0], 0.015), flat(sphere(0.016, mat('#4ADE80', { emissive: new THREE.Color('#4ADE80'), emissiveIntensity: 0.8 }), [0.15, 0.06 + i * 0.125, 0.125])), flat(box(0.16, 0.02, 0.01, mat('#8FB2FF'), [-0.09, 0.06 + i * 0.125, 0.122])))
  const disk = new THREE.Group()
  for (let i = 0; i < 3; i++) disk.add(cyl(0.17, 0.17, 0.1, mat('#14A08F', { roughness: 0.35 }), [0, 0.055 + i * 0.12, 0], 40), cyl(0.172, 0.172, 0.016, mat('#D4F5EF'), [0, 0.11 + i * 0.12, 0], 40))
  const api = new THREE.Group()
  const br = canvasTex(120, 100, (g) => { rr(g, 0, 0, 120, 100, 10, '#FFFFFF'); rr(g, 0, 0, 120, 20, 10, '#FF8A3D'); g.strokeStyle = '#E8762B'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(44, 40); g.lineTo(24, 58); g.lineTo(44, 76); g.moveTo(76, 40); g.lineTo(96, 58); g.lineTo(76, 76); g.stroke() })
  api.add(box(0.44, 0.36, 0.05, mat('#33427A', { roughness: 0.4 }), [0, 0.21, 0], 0.02), picture(br, 0.39, 0.32, [0, 0.21, 0.028]), box(0.2, 0.03, 0.16, mat('#33427A'), [0, 0.015, 0], 0.01))
  const out = new THREE.Group()
  const cm = mat('#5B8CFF', { roughness: 0.35 })
  for (const [x, y, r] of [[-0.12, 0.13, 0.11], [0.02, 0.2, 0.14], [0.14, 0.13, 0.1], [0, 0.1, 0.1]] as const) out.add(sphere(r, cm, [x, y, 0]))
  const up = mat('#FFFFFF', { roughness: 0.4 })
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.1, 3), up); tip.position.set(0.01, 0.25, 0.16); tip.scale.z = 0.3
  out.add(flat(box(0.045, 0.13, 0.02, up, [0.01, 0.15, 0.16], 0.008)), flat(tip))
  return [srv, disk, api, out]
}
function setupT01(kit: StageKit, cloud: boolean): Update {
  const { scene, camera, redraw } = kit
  stage(kit)
  if (cloud) techRoom(scene)
  else { scene.background = new THREE.Color('#EAF5EE'); room(scene, { wall: '#DDF0E4', floor: tileTex('#F6FAF7', '#D6E8DC', 2, [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 }) }
  cubby(scene, cloud ? '#B9CCF8' : '#D9A872', cloud ? '#8DA8EC' : '#C08C55')
  const things = cloud ? cloudThings() : shopThings()
  things.forEach((g, i) => { g.position.set(...CUB[i]); scene.add(g) })
  /* the page on the wall */
  const PX0 = 1.06, PY = 1.7, PW = 1.32, PH = 1.5
  scene.add(box(PW + 0.12, PH + 0.12, 0.07, mat(cloud ? '#26325C' : '#A9713F', { roughness: 0.5 }), [PX0, PY, -1.34], 0.03))
  const t0 = liveTex(220, 250, pageDraw(cloud, cloud ? CLOUD : SHOP))
  scene.add(picture(t0.tex, PW, PH, [PX0, PY, -1.295]))
  const coins = flyCoins(scene, 4, 0.2)
  const lineY = (i: number) => PY + PH / 2 - ((42 + i * 39 + 16) / 250) * PH
  const b = cloud
    ? body(who(CAST_PRESETS.meera, { name: 'Engineer', outfit: { topColor: '#FC963C' } }), [-0.06, 0, 0.1], 1.5)
    : body(who(CAST_PRESETS.arjun, { name: 'Customer', outfit: { top: 'polo', topColor: '#5B8CFF' } }), [-0.06, 0, 0.1], 1.54)
  const POINT = armAt(b, 'R', v3([0.42, 1.12, -0.1]), camera, 'straight')
  const pose = (p: Pose, c: number) => {
    const w = hold(c, 4.5, 4.9, 6.4, 6.8)
    setArms(p, REST, mixArm(REST, POINT, w)); pointHand(p, w, 'R')
    const read = c > 4.3 && c < 6.7
    const k = c < USE(0) + 0.3 || read ? 0 : 0.5 + 0.5 * Math.cos((c - USE(0)) * (TAU / 0.85))
    lookAt(p, c > 6.7 || c < 0.4 ? -0.6 : read ? 0.8 : lerp(0.8, -0.8, k), 1, read ? -0.25 : -0.1)
  }
  const HB = devHold(HOLD01)
  const sp = person({ config: b.cfg, seed: cloud ? 3102 : 3101, faces: [[0, 'neutral'], [1.2, 'thinking'], [4.6, 'happy'], [6.9, 'neutral']], pose, loop: L01, height: b.h, frames: F01, redraw, holdT: HB })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const clk = slideClock('S31T01', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    sp.update(c, camera)
    things.forEach((g, i) => { const k = clamp01((c - USE(i) + 0.1) / 0.55); g.position.y = CUB[i][1] + 0.1 * Math.sin(Math.PI * k); g.rotation.y = 0.3 * Math.sin(TAU * k) })
    coins.forEach((m, i) => arc(m, [CUB[i][0], CUB[i][1] + 0.4, -0.35], [PX0 + PW * 0.28, lineY(i), -1.2], (c - USE(i)) / 0.72, 0.34, camera))
    t0.paint(rows01(c))
  }
}

/* ================================================================== T06 · a gym membership / a commitment */
/* ten uses, one coin each; the block beside the coins is the fixed price, six coins high: from the seventh use it is cheaper */
const L06 = 7.8
const F06 = 78
const HOLD06 = 5.8
const VISIT = (i: number) => 0.45 + i * 0.5
const CH = 0.105
const PAID = 6
const wins = (c: number) => hold(c, VISIT(PAID) + 0.3, VISIT(PAID) + 0.6, 6.8, 7.1)
/** a wall board of ten boxes, ticked one by one; state 0..10 */
const tenDraw = (dark: boolean) => (g: CanvasRenderingContext2D, s: number) => {
  rr(g, 0, 0, 300, 132, 10, dark ? '#111A3A' : '#FFFFFF')
  for (let i = 0; i < 10; i++) {
    const x = 14 + (i % 5) * 56, y = 12 + Math.floor(i / 5) * 56
    rr(g, x, y, 48, 50, 9, i < s ? (i < PAID ? '#5B8CFF' : '#22A95B') : dark ? '#1C2850' : '#E8EEFB')
    if (i < s) { g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + 13, y + 26); g.lineTo(x + 21, y + 34); g.lineTo(x + 36, y + 16); g.stroke() }
  }
}
/** the comparison: a coin pile that grows on one plinth, the fixed price on the other, a line at its height */
function compare(scene: THREE.Scene, card: THREE.Object3D, tone: string) {
  const XA = 0.72, XB = 1.36, TY = 0.56, Z = -0.35
  scene.add(box(1.4, TY - 0.05, 0.56, mat(tone, { roughness: 0.5 }), [1.04, (TY - 0.05) / 2, Z], 0.04), box(1.46, 0.05, 0.62, mat('#FFFFFF', { roughness: 0.35 }), [1.04, TY - 0.025, Z], 0.015))
  const top = goldM(), rim = rimM()
  const pile = Array.from({ length: 10 }, (_, i) => { const m = coin(0.2, CH - 0.02, top, rim); m.position.set(XA + 0.012 * Math.sin(i * 7), 0, Z + 0.012 * Math.cos(i * 5)); scene.add(m); return m })
  scene.add(box(0.42, PAID * CH, 0.36, mat('#2D63FB', { roughness: 0.3 }), [XB, TY + (PAID * CH) / 2, Z], 0.03))
  card.position.set(XB, TY + PAID * CH + 0.17, Z)
  scene.add(card)
  const lineM = new THREE.MeshBasicMaterial({ color: C.orange, toneMapped: false })
  for (let i = 0; i < 6; i++) scene.add(flat(box(0.07, 0.02, 0.02, lineM, [XA - 0.27 + i * 0.112, TY + PAID * CH, Z + 0.24], 0.004)))
  const tick = badge(tickTex(), 0.26)
  scene.add(tick)
  return (c: number, camera: THREE.Camera) => {
    const back = seg(c, 7.0, 7.5)
    pile.forEach((m, i) => { const k = clamp01((c - VISIT(i)) / 0.3); m.visible = k > 0 && back < 1; m.position.y = TY + CH * (i + 0.5) + 0.75 * (1 - sm(k)) ** 2; m.scale.setScalar(Math.max(0.001, 1 - back)) })
    const w = wins(c)
    card.position.y = TY + PAID * CH + 0.17 + 0.03 * w * Math.abs(Math.sin((c - VISIT(PAID)) * 4))
    tick.position.set(XB + 0.24, TY + PAID * CH + 0.34, Z + 0.3)
    showBadge(tick, c > 6.7 ? w : pop(c, VISIT(PAID) + 0.3), camera)
  }
}
function setupT06Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  stage(kit)
  scene.background = new THREE.Color('#FFF1DC')
  room(scene, { wall: '#FBE6C8', floor: tileTex('#7F8BA8', '#6B7796', 2, [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.6 })
  const paint = screen(scene, 0.95, 2.2, -1.28, 1.42, 0.625, tenDraw(false), '#A9713F')
  /* a mirror and a rack of dumbbells behind the runner */
  scene.add(box(1.5, 1.3, 0.04, mat('#FFFFFF'), [-0.95, 1.78, -1.36], 0.02), flat(box(1.4, 1.2, 0.02, mat('#CFE3FF', { roughness: 0.15, emissive: new THREE.Color('#BBD6FF'), emissiveIntensity: 0.4 }), [-0.95, 1.78, -1.33])))
  for (const y of [0.42, 0.8]) {
    scene.add(box(1.3, 0.05, 0.24, mat('#33427A'), [-0.95, y, -1.15], 0.01))
    for (let i = 0; i < 4; i++) { const x = -1.42 + i * 0.32; const m = mat(['#E5484D', '#FF8A3D', '#14A08F', '#2D63FB'][i], { roughness: 0.4 }); for (const s of [-1, 1]) { const d = cyl(0.075, 0.075, 0.06, m, [x + s * 0.075, y + 0.1, -1.12], 24); d.rotation.z = Math.PI / 2; scene.add(d) } const bar = cyl(0.022, 0.022, 0.12, mat('#C9D3E6'), [x, y + 0.1, -1.12]); bar.rotation.z = Math.PI / 2; scene.add(bar) }
  }
  /* the exercise mat, and the two dumbbells in the hands */
  const TX = -0.95, TZ = 0.1
  scene.add(box(1.2, 0.03, 0.62, mat('#2D63FB', { roughness: 0.9 }), [TX, 0.015, TZ], 0.01))
  const bells = [0, 1].map(() => {
    const g = new THREE.Group(), bar = cyl(0.02, 0.02, 0.2, mat('#C9D3E6', { roughness: 0.3 }), [0, 0, 0]), dm = mat('#FF8A3D', { roughness: 0.4 })
    bar.rotation.z = Math.PI / 2; g.add(bar)
    for (const q of [-1, 1]) { const d = cyl(0.075, 0.075, 0.07, dm, [q * 0.095, 0, 0], 28); d.rotation.z = Math.PI / 2; g.add(d) }
    scene.add(g)
    return g
  })
  /* the membership: a card with a picture on it */
  const card = cardMesh(canvasTex(120, 76, (g) => { rr(g, 0, 0, 120, 76, 8, '#1F2E63'); rr(g, 0, 0, 120, 20, 8, '#FF8A3D'); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(27, 42, 9, 0, TAU); g.fill(); rr(g, 14, 53, 26, 13, 6, '#FFFFFF'); rr(g, 52, 34, 54, 8, 4, '#9DB8F5'); rr(g, 52, 50, 38, 8, 4, '#9DB8F5') }), 0.46, 0.29)
  const step = compare(scene, card, '#E8B98A')
  const HB = devHold(HOLD06)
  const b = body(who(CAST_PRESETS.ananya, { name: 'Member', outfit: { top: 'tshirt', topColor: '#E5484D', bottom: 'trousers', bottomColor: '#22305E', shoeColor: '#FFFFFF' } }), [TX, 0.03, TZ], 1.58)
  /* one lift per visit, the arms in turn */
  const curl = (c: number, side: number): Arm => { const k = Math.max(0, Math.sin((c * TAU * 8) / L06 + side * Math.PI)); return { s: 14 + 6 * k, e: -4 - 126 * k } }
  const hd = new THREE.Vector3()
  const pose = (p: Pose, c: number) => {
    setArms(p, curl(c, 0), curl(c, 1))
    grip(p, 'L', 1); grip(p, 'R', 1)
    lookAt(p, 0.75, Math.max(0.35, wins(c)), -0.1)
  }
  const sp = person({ config: b.cfg, seed: 3110, faces: [[0, 'neutral'], [1.6, 'happy'], [VISIT(PAID) + 0.3, 'excited'], [7.1, 'neutral']], pose, loop: L06, height: b.h, frames: F06, redraw, holdT: HB })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const clk = slideClock('S31T06', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L06)
    sp.update(c, camera)
    const f = frameT(c, L06, F06)
    bells.forEach((g, i) => { handWorld(i ? 'R' : 'L', b.sh, curl(f, i), b.h, b.root, camera, hd, 0.25); g.position.copy(hd) })
    paint(c > 7.1 ? 0 : Math.min(10, Math.max(0, Math.floor((c - VISIT(0)) / 0.5 + 0.7))))
    step(c, camera)
  }
}
function setupT06Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  stage(kit)
  techRoom(scene)
  const paint = screen(scene, 0.95, 2.2, -1.28, 1.42, 0.625, tenDraw(true))
  const units = rack(scene, -1.25, -0.75, 0.84, 1.72, 6)
  /* the hours: a wall clock whose hand turns once an hour */
  const face = canvasTex(160, 160, (g) => { g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(80, 80, 78, 0, TAU); g.fill(); g.strokeStyle = '#2D63FB'; g.lineWidth = 9; g.beginPath(); g.arc(80, 80, 73, 0, TAU); g.stroke(); g.fillStyle = '#53648F'; for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; g.beginPath(); g.arc(80 + 58 * Math.sin(a), 80 - 58 * Math.cos(a), i % 3 ? 3 : 5.5, 0, TAU); g.fill() } })
  scene.add(picture(face, 0.56, 0.56, [-0.35, 2.2, -1.33]))
  const hand = new THREE.Group()
  hand.add(flat(box(0.028, 0.22, 0.012, mat(C.orange), [0, 0.1, 0], 0.005)))
  hand.position.set(-0.35, 2.2, -1.31)
  scene.add(hand)
  /* the commitment: a signed page with its seal */
  const card = cardMesh(canvasTex(100, 90, (g) => { rr(g, 0, 0, 100, 90, 7, '#FFFFFF'); [12, 26, 40].forEach((y, i) => rr(g, 12, y, [74, 62, 70][i], 7, 3.5, '#9DB8F5')); g.fillStyle = '#FF8A3D'; g.beginPath(); g.arc(74, 68, 13, 0, TAU); g.fill(); g.strokeStyle = '#22304F'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(12, 72); g.quadraticCurveTo(20, 56, 28, 70); g.quadraticCurveTo(36, 82, 48, 64); g.stroke() }), 0.37, 0.33)
  const step = compare(scene, card, '#9DB6EE')
  const HB = devHold(HOLD06)
  const b = body(who(CAST_PRESETS.dev, { name: 'Engineer', outfit: { top: 'hoodie', topColor: '#14A08F' } }), [-0.2, 0, 0], 1.58)
  const CHIN: Arm = { s: 12, e: 152 }
  const pose = (p: Pose, c: number) => {
    const w = 1 - Math.max(wins(c), 1 - seg(c, 0.1, 0.5), seg(c, 7.2, 7.7))
    setArms(p, mixArm(REST, CHIN, w), REST); grip(p, 'L', w * 0.6)
    lookAt(p, 0.75, 1, -0.05)
    to(p, 'headNod', 0.2, hold(c, 5.4, 5.55, 5.65, 5.9))
  }
  const sp = person({ config: b.cfg, seed: 3111, faces: [[0, 'neutral'], [0.6, 'thinking'], [VISIT(PAID) + 0.3, 'happy'], [7.1, 'neutral']], pose, loop: L06, height: b.h, frames: F06, redraw, holdT: HB, wide: 60 })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const clk = slideClock('S31T06', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L06)
    sp.update(c, camera)
    units.forEach((u, i) => blink(u.leds, c, L06, i))
    hand.rotation.z = -TAU * (c < VISIT(0) ? 0 : Math.min(10, (c - VISIT(0)) / 0.5))
    paint(c > 7.1 ? 0 : Math.min(10, Math.max(0, Math.floor((c - VISIT(0)) / 0.5 + 0.7))))
    step(c, camera)
  }
}

/* ================================================================== T07 · a library's subject codes / tagged servers */
/* three times: a plain one is taken (u 0), gets its coloured label (u 0.42), goes to the row of that colour (u 0.62 on) */
const L07 = 7.8
const F07 = 104
const HOLD07 = 3.75
const ROUND = 2.3
const START07 = 0.3
const at07 = (c: number) => { const i = Math.min(2, Math.max(0, Math.floor((c - START07) / ROUND))); return { i, u: (c - START07) / ROUND - i } }
const done07 = (c: number, i: number) => c > START07 + ROUND * (i + 1)
const back07 = (c: number) => seg(c, 7.35, 7.7)
const CODE = ['#2D63FB', '#FF8A3D', '#14A08F']
const ROWY = [1.36, 0.88, 0.4]
const SX0 = 0.62

/** the codes agreed in advance, on the wall: a colour and its name line, three times */
const codes = (dark: boolean) => (g: CanvasRenderingContext2D) => {
  rr(g, 0, 0, 300, 132, 10, dark ? '#111A3A' : '#FFFFFF')
  CODE.forEach((col, i) => {
    const x = 26 + i * 92
    if (dark) { g.fillStyle = col; g.beginPath(); g.moveTo(x, 30); g.lineTo(x + 44, 30); g.lineTo(x + 62, 54); g.lineTo(x + 44, 78); g.lineTo(x, 78); g.closePath(); g.fill(); g.fillStyle = '#111A3A'; g.beginPath(); g.arc(x + 45, 54, 5, 0, TAU); g.fill() }
    else { rr(g, x + 10, 20, 42, 60, 5, col); rr(g, x + 10, 56, 42, 9, 0, '#FFFFFF') }
    rr(g, x + 2, 96, 56, 10, 5, dark ? '#9DB8F5' : '#8FA3CC')
  })
}
function setupT07Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  stage(kit)
  scene.background = new THREE.Color('#F6EEDF')
  room(scene, { wall: '#F3E4CB', floor: wood(), trim: '#FFFFFF', wallZ: -1.4, glow: 0.6 })
  screen(scene, -0.75, 2.22, -1.28, 1.34, 0.59, codes(false), '#A9713F')(1)
  /* the shelf: a coloured plate for every row, books of one colour in it, the first place free */
  const wm = mat('#B9824E', { roughness: 0.6 }), SZ = -0.42
  scene.add(box(1.36, 1.82, 0.05, mat('#9A6737', { roughness: 0.8 }), [1.14, 0.95, SZ - 0.2], 0.01))
  for (const x of [0.46, 1.82]) scene.add(box(0.06, 1.86, 0.4, wm, [x, 0.93, SZ], 0.012))
  for (const y of [...ROWY, 1.84]) scene.add(box(1.4, 0.05, 0.42, wm, [1.14, y - 0.025, SZ], 0.01))
  scene.add(box(1.36, 0.34, 0.38, wm, [1.14, 0.17, SZ], 0.01))
  ROWY.forEach((y, r) => {
    scene.add(flat(box(0.3, 0.075, 0.02, mat(CODE[r], { roughness: 0.4 }), [1.14, y - 0.03, SZ + 0.22], 0.01)))
    for (let i = 0; i < 7; i++) { const h = 0.32 + ((i * 5 + r * 3) % 4) * 0.02; scene.add(box(0.1, h, 0.26, mat(CODE[r], { roughness: 0.55 }), [SX0 + 0.2 + i * 0.135, y + h / 2, SZ], 0.01), flat(box(0.102, 0.045, 0.262, mat('#FFFFFF'), [SX0 + 0.2 + i * 0.135, y + h * 0.3, SZ + 0.002]))) }
  })
  /* the desk with the unlabelled books */
  const TY = 0.76, TZ = 0.28
  scene.add(box(1.2, 0.05, 0.46, mat('#8C5E3C', { roughness: 0.5 }), [-1.02, TY - 0.025, TZ], 0.015))
  for (const x of [-1.54, -0.5]) scene.add(box(0.06, TY - 0.05, 0.4, mat('#A9713F'), [x, (TY - 0.05) / 2, TZ], 0.01))
  const blank = mat('#EDE7DA', { roughness: 0.7 }), pages = mat('#FFFFFF')
  const PA = -1.28
  const pile = Array.from({ length: 6 }, (_, i) => { const g = new THREE.Group(); g.add(box(0.34, 0.075, 0.25, blank, [0, 0, 0], 0.01), box(0.33, 0.05, 0.22, pages, [0.012, 0, 0.02])); g.position.set(PA + 0.015 * Math.sin(i * 5), TY + 0.04 + i * 0.08, TZ - 0.03); g.rotation.y = 0.09 * Math.sin(i * 3.1); scene.add(g); return g })
  /* the pots of coloured labels */
  CODE.forEach((col, i) => scene.add(cyl(0.065, 0.065, 0.045, mat(col, { roughness: 0.35 }), [-0.78 + i * 0.15, TY + 0.025, TZ + 0.12], 28)))
  /* the book being worked on */
  const book = new THREE.Group()
  const cover = mat('#EDE7DA', { roughness: 0.6 }), lab = mat('#FFFFFF', { roughness: 0.4 })
  const label = flat(box(0.255, 0.09, 0.105, lab, [0, -0.07, 0], 0.006))
  book.add(box(0.25, 0.34, 0.09, cover, [0, 0, 0], 0.012), box(0.235, 0.31, 0.07, pages, [0.014, 0, 0]), label)
  scene.add(book)
  const put = CODE.map((col, i) => { const g = new THREE.Group(); g.add(box(0.1, 0.34, 0.26, mat(col, { roughness: 0.55 }), [0, 0.17, 0], 0.01), flat(box(0.102, 0.045, 0.262, mat('#FFFFFF'), [0, 0.1, 0.002]))); g.position.set(SX0 + 0.02, ROWY[i], SZ); g.visible = false; scene.add(g); return g })
  const HB = devHold(HOLD07)
  const b = body(who(CAST_PRESETS.riya, { name: 'Librarian', outfit: { top: 'blouse', topColor: '#7C6CF0', bottom: 'trousers', bottomColor: '#33427A' }, accessories: { glasses: 'round' } }), [-0.34, 0, -0.14], 1.62)
  const wz = TZ - 0.08
  const TAKE = armAt(b, 'L', v3([PA + 0.24, TY + 0.36, wz]), camera, 'side'), CL = armAt(b, 'L', v3([-0.46, 1.02, wz]), camera, 'side'), CR = armAt(b, 'R', v3([-0.2, 1.02, wz]), camera, 'side')
  const PUT = ROWY.map((y) => armAt(b, 'R', v3([0.36, y + 0.16, -0.12]), camera, 'side'))
  const arms = (c: number): [Arm, Arm] => {
    if (c < START07) { const k = seg(c, 0, START07); return [mixArm(REST, CL, k), mixArm(REST, CR, k)] }
    if (c >= START07 + 3 * ROUND) { const k = seg(c, START07 + 3 * ROUND, 7.75); return [mixArm(CL, REST, k), mixArm(CR, REST, k)] }
    const { i, u } = at07(c)
    return [mixArm(CL, TAKE, hold(u, 0, 0.13, 0.16, 0.32)), mixArm(CR, PUT[i], hold(u, 0.6, 0.78, 0.84, 0.99))]
  }
  const pose = (p: Pose, c: number) => {
    const [l, r] = arms(c)
    setArms(p, l, r)
    grip(p, 'L', 0.8); grip(p, 'R', 0.8)
    const { u } = at07(c)
    lookAt(p, -0.6, hold(u, 0, 0.08, 0.2, 0.3), 0.6); lookAt(p, 0, hold(u, 0.28, 0.36, 0.52, 0.62), 0.75); lookAt(p, 0.75, hold(u, 0.58, 0.68, 0.92, 1), 0.1)
  }
  const sp = person({ config: b.cfg, seed: 3120, faces: [[0, 'neutral'], [START07 + ROUND * 0.7, 'happy'], [START07 + ROUND, 'thinking'], [START07 + ROUND * 1.7, 'happy'], [START07 + ROUND * 2, 'thinking'], [START07 + ROUND * 2.7, 'happy']], pose, loop: L07, height: b.h, frames: F07, redraw, holdT: HB })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const front = frontArms(scene, sp, b, camera, 'librarian', 0.55)
  const hl = new THREE.Vector3(), hr = new THREE.Vector3(), q = new THREE.Vector3(), slot = new THREE.Vector3()
  const clk = slideClock('S31T07', scene, HB, [sp])
  const grey = new THREE.Color('#EDE7DA'), col = CODE.map((x) => new THREE.Color(x))
  return (t: number) => {
    const c = mod(clk.time(t), L07)
    sp.update(c, camera)
    const f = frameT(c, L07, F07)
    const [l, r] = arms(f)
    front(l, r)
    const { i, u } = at07(f)
    const on = f >= START07 && f < START07 + 3 * ROUND
    handWorld('L', b.sh, l, b.h, b.root, camera, hl, 0.45); handWorld('R', b.sh, r, b.h, b.root, camera, hr, 0.45)
    hl.x += 0.12; hr.x -= 0.12
    q.copy(hl).lerp(hr, seg(u, 0.34, 0.6)); q.y += 0.08
    slot.set(SX0 + 0.02, ROWY[i] + 0.17, SZ + 0.05)
    const go = seg(u, 0.8, 0.96)
    book.visible = on && u > 0.14 && u < 0.965
    book.position.copy(q).lerp(slot, go)
    book.rotation.y = lerp(0.12, Math.PI / 2, go)
    const k = seg(u, 0.4, 0.48)
    cover.color.copy(grey).lerp(col[i], k)
    label.visible = k > 0.02
    label.scale.setScalar(0.4 + 0.6 * k)
    const taken = f < START07 ? 0 : !on ? 3 : i + (u > 0.14 ? 1 : 0)
    const bk = back07(c)
    pile.forEach((m, j) => (m.visible = j < 6 - taken * (bk > 0.5 ? 0 : 1)))
    put.forEach((g, j) => { g.visible = (done07(f, j) || (i === j && on && u >= 0.96)) && bk < 0.98; g.scale.setScalar(Math.max(0.001, 1 - bk)) })
  }
}
function setupT07Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  stage(kit)
  techRoom(scene)
  screen(scene, -0.75, 2.3, -1.28, 1.34, 0.59, codes(true))(1)
  const SZ = -0.42, fm = mat('#26325C', { roughness: 0.45 })
  scene.add(box(1.36, 1.82, 0.05, mat('#1B2650', { roughness: 0.8 }), [1.14, 0.95, SZ - 0.2], 0.01))
  for (const x of [0.46, 1.82]) scene.add(box(0.06, 1.86, 0.4, fm, [x, 0.93, SZ], 0.012))
  for (const y of [...ROWY, 1.84]) scene.add(box(1.4, 0.05, 0.42, fm, [1.14, y - 0.025, SZ], 0.01))
  scene.add(box(1.36, 0.34, 0.38, fm, [1.14, 0.17, SZ], 0.01))
  /* a server: a face, two lights, its tag */
  const server = (w: number, col: string) => {
    const g = new THREE.Group()
    const face = mat(col, { roughness: 0.4 })
    g.add(box(w, 0.26, 0.3, face, [0, 0.13, 0], 0.02))
    const led = glowM('#5BE39A', '#CFF6DF'); led.emissiveIntensity = 0.8
    for (const k of [0, 1]) g.add(flat(box(0.035, 0.035, 0.02, led, [w / 2 - 0.05 - k * 0.055, 0.2, 0.152], 0.006)))
    for (const k of [0, 1]) g.add(flat(box(w * 0.42, 0.018, 0.012, mat('#26325C'), [-w * 0.16, 0.19 - k * 0.04, 0.152])))
    return { g, face }
  }
  const tagShape = () => {
    const s = new THREE.Shape(); s.moveTo(-0.07, -0.05); s.lineTo(0.05, -0.05); s.lineTo(0.085, 0); s.lineTo(0.05, 0.05); s.lineTo(-0.07, 0.05); s.closePath()
    const h = new THREE.Path(); h.absarc(0.045, 0, 0.012, 0, TAU, true); s.holes.push(h)
    return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false })
  }
  const tagG = tagShape()
  ROWY.forEach((y, r) => {
    scene.add(flat(box(0.3, 0.075, 0.02, mat(CODE[r], { roughness: 0.4 }), [1.14, y - 0.03, SZ + 0.22], 0.01)))
    for (let i = 0; i < 2; i++) { const v = server(0.36, '#5E74BC'); v.g.position.set(SX0 + 0.5 + i * 0.4, y, SZ); const tg = new THREE.Mesh(tagG, mat(CODE[r], { roughness: 0.35 })); tg.position.set(0, 0.075, 0.16); v.g.add(flat(tg)); scene.add(v.g) }
  })
  /* the belt, and the arch that puts the tag on */
  const BY = 0.72, BZ = 0.1
  scene.add(box(1.95, 0.1, 0.46, mat('#33427A', { roughness: 0.5 }), [-0.93, BY - 0.05, BZ], 0.04), flat(box(1.9, 0.015, 0.38, mat('#6B7CB4', { roughness: 0.9 }), [-0.93, BY + 0.004, BZ])))
  for (const x of [-1.66, -0.22]) scene.add(box(0.08, BY - 0.1, 0.36, mat('#9DB6EE'), [x, (BY - 0.1) / 2, BZ], 0.015))
  const rolls = Array.from({ length: 7 }, () => { const m = flat(box(0.03, 0.006, 0.36, mat('#A9BBEC'), [0, BY + 0.014, BZ])); scene.add(m); return m })
  const AX = -0.85
  for (const x of [-0.36, 0.36]) scene.add(box(0.08, BY + 0.86, 0.08, mat('#FFFFFF', { roughness: 0.35 }), [AX + x, (BY + 0.86) / 2, BZ - 0.34], 0.02))
  scene.add(box(0.86, 0.14, 0.5, mat('#FFFFFF', { roughness: 0.35 }), [AX, BY + 0.86, BZ - 0.12], 0.04))
  const lampM = new THREE.MeshStandardMaterial({ color: '#FFFFFF', emissive: new THREE.Color('#2D63FB'), emissiveIntensity: 0.4, roughness: 0.3 })
  scene.add(sphere(0.075, lampM, [AX, BY + 0.98, BZ + 0.1]))
  const stampG = new THREE.Group()
  const stampM = mat('#FFFFFF', { roughness: 0.35 })
  stampG.add(cyl(0.03, 0.03, 0.34, mat('#9DB6EE'), [0, 0.2, 0]), box(0.17, 0.07, 0.17, stampM, [0, 0, 0], 0.015))
  scene.add(stampG)
  const live1 = server(0.4, '#B8C2DA')
  const tagM = mat('#FFFFFF', { roughness: 0.35 })
  const tg = flat(new THREE.Mesh(tagG, tagM)); tg.position.set(0, 0.075, 0.16); live1.g.add(tg)
  scene.add(live1.g)
  /* the lift between the belt and the rows */
  const LX = 0.24
  scene.add(box(0.05, 1.8, 0.05, mat('#9DB6EE', { roughness: 0.35 }), [LX, 0.9, -0.52], 0.01))
  const plate = box(0.42, 0.04, 0.36, mat(C.gold, { roughness: 0.35 }), [LX, BY, -0.2], 0.01)
  scene.add(plate)
  const put = CODE.map((_, i) => { const v = server(0.36, '#5E74BC'); v.g.position.set(SX0 + 0.09, ROWY[i], SZ); const g2 = new THREE.Mesh(tagG, mat(CODE[i], { roughness: 0.35 })); g2.position.set(0, 0.075, 0.16); v.g.add(flat(g2)); v.g.visible = false; scene.add(v.g); return v.g })
  const HB = devHold(HOLD07)
  const clk = slideClock('S31T07', scene, HB, [])
  const plain = new THREE.Color('#B8C2DA'), fin = new THREE.Color('#5E74BC')
  return (t: number) => {
    const c = mod(clk.time(t), L07)
    const { i, u } = at07(c)
    const on = c >= START07 && c < START07 + 3 * ROUND
    const g = live1.g
    const x = u < 0.42 ? lerp(-2.15, AX, seg(u, 0, 0.32)) : lerp(AX, LX, seg(u, 0.48, 0.66))
    const lift = seg(u, 0.67, 0.82), push = seg(u, 0.83, 0.97)
    const z = lerp(BZ, -0.2, seg(u, 0.56, 0.66))
    g.visible = on && u < 0.975
    g.position.set(lerp(x, SX0 + 0.09, push), lerp(BY + 0.015, ROWY[i], lift) + 0.012, lerp(z, SZ, push))
    const st = hold(u, 0.33, 0.4, 0.42, 0.48)
    stampG.position.set(AX, BY + lerp(0.62, 0.32, st), BZ)
    const k = seg(u, 0.4, 0.43)
    stampM.color.set(CODE[i]); lampM.emissive.set(CODE[i]); lampM.color.set(CODE[i]); lampM.emissiveIntensity = 0.25 + 0.7 * st
    tagM.color.set(CODE[i]); tg.visible = k > 0.02; tg.scale.setScalar(Math.max(0.01, k))
    live1.face.color.copy(plain).lerp(fin, k)
    plate.position.y = (u < 0.66 ? lerp(i ? ROWY[i - 1] : BY, BY, seg(u, 0.05, 0.3)) : lerp(BY, ROWY[i], lift)) - 0.012
    const mv = u < 0.33 || (u > 0.48 && u < 0.67)
    rolls.forEach((m, j) => (m.position.x = -1.86 + mod(j / 7 + (mv ? c * 0.7 : 0), 1) * 1.86))
    const bk = back07(c)
    put.forEach((p, j) => { p.visible = (done07(c, j) || (i === j && on && u >= 0.97)) && bk < 0.98; p.scale.setScalar(Math.max(0.001, 1 - bk)) })
  }
}

/* ================================================================== T11 · a water tank's float alarm / a budget */
const L11 = 7.4
const F11 = 74
const HOLD11 = 4.5
const LINE = 0.76
const lev = (c: number) => 0.14 + 0.74 * (c < 5.6 ? clamp01((c - 0.2) / 4.0) : 1 - seg(c, 5.7, 7.2))
const CROSS = 0.2 + 4.0 * ((LINE - 0.14) / 0.74)
const alarmOn = (c: number) => hold(c, CROSS, CROSS + 0.08, 5.9, 6.1)
const beat = (c: number) => 0.5 + 0.5 * Math.cos((c - CROSS) * TAU * 1.6)
const TKX = -0.52, TKB = 0.72, TKH = 1.18, TKR = 0.52, TKZ = -0.5
/** the clear tank on its stand, a red line near its rim */
function tank(scene: THREE.Scene, leg: string) {
  for (const [x, z] of [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]]) scene.add(box(0.08, TKB - 0.08, 0.08, mat(leg, { roughness: 0.5 }), [TKX + x, (TKB - 0.08) / 2, TKZ + z], 0.01))
  scene.add(box(1.16, 0.09, 0.96, mat(leg, { roughness: 0.5 }), [TKX, TKB - 0.045, TKZ], 0.02))
  const glass = new THREE.MeshStandardMaterial({ color: '#DDEBFF', transparent: true, opacity: 0.26, roughness: 0.08, depthWrite: false, side: THREE.DoubleSide })
  const g = flat(cyl(TKR, TKR, TKH, glass, [TKX, TKB + TKH / 2, TKZ], 48)); g.renderOrder = 5
  scene.add(g)
  for (const y of [0.012, TKH]) { const r = new THREE.Mesh(new THREE.TorusGeometry(TKR, 0.024, 12, 64), mat('#FFFFFF', { roughness: 0.35 })); r.rotation.x = Math.PI / 2; r.position.set(TKX, TKB + y, TKZ); scene.add(r) }
  const line = new THREE.Mesh(new THREE.TorusGeometry(TKR + 0.012, 0.014, 10, 64), new THREE.MeshBasicMaterial({ color: '#F0503C', toneMapped: false }))
  line.rotation.x = Math.PI / 2; line.position.set(TKX, TKB + LINE * TKH, TKZ)
  scene.add(line)
}
function setupT11Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, [0, 1.75, 5.5], [0, 1.3, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  scene.background = new THREE.Color('#CFE7FF')
  /* the terrace: a parapet, the sky, neighbouring roofs */
  scene.add(floorPlane(12, 5, mat('#E9D8C0', { roughness: 0.95, map: tileTex('#F1E2CC', '#DCC6A6', 2, [7, 4]) }), [0, 0, 0.4]))
  scene.add(box(12, 0.56, 0.16, mat('#F7EBD8', { roughness: 0.9 }), [0, 0.28, -1.5], 0.01), box(12, 0.06, 0.24, mat('#D9A872', { roughness: 0.8 }), [0, 0.59, -1.5], 0.01))
  ;([[-2.6, 1.0, '#F2C9A0'], [1.0, 0.9, '#B9D2F5'], [2.2, 1.35, '#F6DDA8']] as const).forEach(([x, h, col]) => { scene.add(flat(box(1.1, h, 0.6, mat(col, { roughness: 0.9 }), [x, h / 2, -3.2]))); for (const k of [-0.25, 0.25]) scene.add(flat(box(0.2, 0.2, 0.02, mat('#FFFFFF'), [x + k, h - 0.24, -2.88]))) })
  const cl = mat('#FFFFFF', { roughness: 1, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.5 })
  for (const [x, y, r] of [[1.0, 2.55, 0.2], [1.25, 2.6, 0.26], [1.52, 2.54, 0.18], [-2.2, 2.75, 0.2], [-1.95, 2.72, 0.15]] as const) scene.add(flat(sphere(r, cl, [x, y, -4])))
  tank(scene, '#8C6A4A')
  /* the water */
  const water = flat(cyl(TKR - 0.03, TKR - 0.03, 1, new THREE.MeshStandardMaterial({ color: '#3E8BFF', transparent: true, opacity: 0.78, roughness: 0.12 }), [TKX, 0, TKZ], 48))
  scene.add(water)
  /* the inlet pipe and its stream */
  const pm = mat('#7C8BB0', { roughness: 0.35, metalness: 0.4 }), PXX = TKX - 0.28
  scene.add(cyl(0.045, 0.045, 2.2, pm, [TKX - 0.72, 1.1, TKZ]), box(0.5, 0.09, 0.09, pm, [TKX - 0.5, 2.18, TKZ], 0.03), cyl(0.05, 0.05, 0.16, pm, [PXX, 2.1, TKZ]))
  const stream = flat(cyl(0.032, 0.036, 1, new THREE.MeshStandardMaterial({ color: '#6FB0FF', transparent: true, opacity: 0.85, roughness: 0.1 }), [PXX, 0, TKZ], 16))
  scene.add(stream)
  /* the float on its arm, and the alarm above it */
  const float = sphere(0.105, mat('#FF8A3D', { roughness: 0.3 }), [TKX + 0.12, 0, TKZ + 0.22])
  const PIV = v3([TKX + 0.5, TKB + TKH + 0.1, TKZ + 0.22])
  const arm = flat(box(1, 0.026, 0.026, mat('#53648F', { metalness: 0.4, roughness: 0.3 }), [0, 0, 0], 0.008))
  scene.add(float, arm, box(0.2, 0.26, 0.2, mat('#26325C', { roughness: 0.4 }), [PIV.x + 0.04, PIV.y + 0.05, PIV.z], 0.03))
  const lamp = beacon(scene, [PIV.x + 0.04, PIV.y + 0.18, PIV.z], 1.15)
  const ring = sound(scene, [PIV.x + 0.04, PIV.y + 0.38, PIV.z + 0.1], 0.22)
  const HB = devHold(HOLD11)
  const b = body(who(CAST_PRESETS.rohan, { name: 'Householder', outfit: { topColor: '#14A08F' } }), [0.98, 0, 0.05], 1.62)
  const EAR: Arm = { s: 109, e: -122 }
  const pose = (p: Pose, c: number) => {
    const w = hold(c, CROSS + 0.12, CROSS + 0.45, 5.8, 6.3)
    setArms(p, mixArm(REST, EAR, w), mixArm(REST, EAR, w)); openHand(p, w, 'L'); openHand(p, w, 'R')
    lookAt(p, -0.8, Math.max(0.5, w), -0.35)
  }
  const sp = person({ config: b.cfg, seed: 3130, faces: [[0, 'neutral'], [CROSS + 0.05, 'shocked'], [CROSS + 1.0, 'worried'], [6.1, 'happy'], [7.1, 'neutral']], pose, loop: L11, height: b.h, frames: F11, redraw, holdT: HB, wide: 60 })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const clk = slideClock('S31T11', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L11)
    sp.update(c, camera)
    const h = lev(c) * TKH, y = TKB + h
    water.scale.y = h; water.position.y = TKB + h / 2
    const run = c > 0.1 && c < 5.0 ? 1 : 0
    const sl = 2.04 - y
    stream.visible = !!run; stream.scale.set(1 + 0.12 * Math.sin(c * 38), sl, 1); stream.position.y = y + sl / 2
    float.position.y = y + 0.035 + 0.014 * Math.sin(c * 6)
    const dx = PIV.x - float.position.x, dy = PIV.y - float.position.y, d = Math.hypot(dx, dy)
    arm.scale.x = d; arm.position.set(float.position.x + dx / 2, float.position.y + dy / 2, PIV.z); arm.rotation.z = Math.atan2(dy, dx)
    lamp(alarmOn(c), beat(c), camera); ring(c, alarmOn(c), camera)
  }
}
function setupT11Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  setCam(camera, [0, 1.75, 5.5], [0, 1.3, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  techRoom(scene)
  tank(scene, '#33427A')
  const units = rack(scene, -1.52, -0.85, 0.56, 1.7, 6)
  /* the spend: coins lying in layers, as high as the loop's level */
  const N = 13, top = goldM(), rim = rimM(), step = TKH / N
  const layers = Array.from({ length: N }, (_, k) => { const g = new THREE.Group(); for (let j = 0; j < 6; j++) { const a = (j * TAU) / 6 + k * 0.5; const m = coin(0.155, step * 0.82, top, rim); m.position.set(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32); m.rotation.z = 0.05 * Math.sin(j * 3 + k); g.add(m) } g.position.set(TKX, TKB + step * (k + 0.5), TKZ); scene.add(g); return g })
  const drops = flyCoins(scene, 5, 0.19)
  const lamp = beacon(scene, [TKX + TKR + 0.12, TKB + TKH + 0.02, TKZ + 0.1], 1.2)
  scene.add(box(0.3, 0.07, 0.3, mat('#26325C', { roughness: 0.4 }), [TKX + TKR + 0.12, TKB + TKH - 0.02, TKZ + 0.1], 0.02), box(0.06, TKB + TKH - 0.05, 0.06, mat('#5B6C9E', { roughness: 0.4 }), [TKX + TKR + 0.18, (TKB + TKH - 0.05) / 2, TKZ + 0.1], 0.01))
  const ring = sound(scene, [TKX + TKR + 0.12, TKB + TKH + 0.24, TKZ + 0.2], 0.22)
  const HB = devHold(HOLD11)
  const b = body(who(CAST_PRESETS.kabir, { name: 'Engineer', outfit: { top: 'shirt', topColor: '#FC963C', bottom: 'trousers', bottomColor: '#2C3C81' } }), [1.04, 0, 0.05], 1.6)
  const CHIN: Arm = { s: 16, e: -120 }
  const pose = (p: Pose, c: number) => {
    const w = hold(c, CROSS + 0.12, CROSS + 0.45, 5.8, 6.3)
    setArms(p, mixArm(REST, CHIN, w), REST); pointHand(p, w, 'L')
    lookAt(p, -0.8, Math.max(0.5, w), -0.25)
  }
  const sp = person({ config: b.cfg, seed: 3131, faces: [[0, 'neutral'], [CROSS + 0.05, 'surprised'], [CROSS + 0.9, 'worried'], [6.1, 'happy'], [7.1, 'neutral']], pose, loop: L11, height: b.h, frames: F11, redraw, holdT: HB, wide: 60 })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const clk = slideClock('S31T11', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L11)
    sp.update(c, camera)
    const n = lev(c) * N
    layers.forEach((g, k) => { const v = clamp01(n - k); g.visible = v > 0.04; g.scale.setScalar(Math.max(0.001, 0.7 + 0.3 * v)) })
    const run = c > 0.1 && c < 5.0
    drops.forEach((m, i) => arc(m, [-1.4, 1.72, -0.5], [TKX, TKB + lev(c) * TKH + 0.1, TKZ + 0.1], run ? mod(c * 1.2 + i / 5, 1) : 0, 0.55, camera))
    units.forEach((u, i) => blink(u.leds, c, L11, i))
    lamp(alarmOn(c), beat(c), camera); ring(c, alarmOn(c), camera)
  }
}

/* ================================================================== T14 · a canteen committee / a FinOps team */
/* the same three acts: 0.4 the spend goes up on the board, 2.6 two surplus items are taken off, 5.6 the bill is ticked */
const L14 = 8.6
const F14 = 86
const HOLD14 = 6.9
const TAKE14 = [2.7, 4.0]
const SPEND = [0.62, 0.92, 0.5]
/** the board: a bar for each class or team; state 0..40 bars rising, then 100 + n surplus items gone (the tall bar drops) */
const boardDraw = (dark: boolean) => (g: CanvasRenderingContext2D, s: number) => {
  rr(g, 0, 0, 300, 176, 10, dark ? '#111A3A' : '#27584B')
  rr(g, 20, 150, 260, 5, 2.5, dark ? '#54659B' : '#8CC4B0')
  const up = clamp01(s >= 100 ? 1 : s / 40), cut = s >= 100 ? s - 100 : 0
  SPEND.forEach((v, i) => {
    const k = v - (i === 1 ? cut * 0.16 : 0), h = 116 * k * clamp01(up * 1.6 - i * 0.3)
    if (h > 3) rr(g, 44 + i * 78, 149 - h, 54, h, 7, ['#5B8CFF', i === 1 && cut < 2 ? '#FF8A3D' : '#4ADE80', '#F2B33D'][i])
  })
}
/** the bill: lines, a total, and the tick when it has been read; state 0 hidden, 1 page, 2 read */
const billDraw = (g: CanvasRenderingContext2D, s: number) => {
  if (!s) return
  rr(g, 0, 0, 130, 176, 9, '#FFFFFF'); rr(g, 0, 0, 130, 24, 9, '#2D63FB')
  for (let i = 0; i < 4; i++) { rr(g, 14, 40 + i * 20, [58, 46, 64, 40][i], 8, 4, '#9DB0D6'); rr(g, 92, 38 + i * 20, 24, 11, 4, '#F2B33D') }
  rr(g, 14, 122, 102, 3, 1.5, '#22304F')
  if (s > 1) { g.fillStyle = C.green; g.beginPath(); g.arc(65, 150, 19, 0, TAU); g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(56, 150); g.lineTo(63, 157); g.lineTo(75, 143); g.stroke() }
}
const board14 = (c: number) => (c > 8.1 ? 0 : c < 2.4 ? Math.round(40 * clamp01((c - 0.4) / 1.4)) : 100 + TAKE14.filter((t0) => c > t0 + 0.95).length)
const bill14 = (c: number) => (c < 5.5 || c > 8.1 ? 0 : c < 6.6 ? 1 : 2)
/** where everyone looks: the board, the shelf, the bill */
const eyes14 = (p: Pose, c: number, x: number) => {
  const a = hold(c, 0.2, 0.5, 2.3, 2.6), b = hold(c, 2.4, 2.7, 5.2, 5.5), d = hold(c, 5.4, 5.7, 8.1, 8.5)
  const dir = (tx: number) => Math.max(-0.9, Math.min(0.9, (tx - x) * 0.8))
  lookAt(p, dir(0.05), a, -0.5); lookAt(p, dir(-1.4), b, 0.1); lookAt(p, dir(1.38), d, -0.5)
}
function setupT14(kit: StageKit, cloud: boolean): Update {
  const { scene, camera, redraw } = kit
  stage(kit)
  if (cloud) techRoom(scene)
  else { scene.background = new THREE.Color('#FFF4DF'); room(scene, { wall: '#FBEBCB', floor: tileTex('#FFFFFF', '#F2D9AE', 2, [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.6 }) }
  const frame = cloud ? '#26325C' : '#A9713F'
  const paint = screen(scene, 0.05, 2.2, -1.28, 1.36, 0.798, boardDraw(cloud), frame)
  /* the bill, put up on its own small board */
  scene.add(box(0.68, 0.88, 0.05, mat(cloud ? '#5B6FB5' : '#C98F57', { roughness: 0.6 }), [1.34, 2.22, -1.36], 0.02))
  const bt = liveTex(130, 176, billDraw)
  const bill = picture(bt.tex, 0.576, 0.78, [1.34, 2.22, -1.31])
  scene.add(bill)
  /* the stock (or the servers): two of them are surplus, an orange face, on the shelf the first person can reach */
  const SHX = -1.42, ys = [0.4, 0.86, 1.32], goods: THREE.Object3D[] = []
  const sm0 = mat(cloud ? '#26325C' : '#B9824E', { roughness: 0.55 })
  for (const x of [SHX - 0.4, SHX + 0.4]) scene.add(box(0.05, 1.8, 0.4, sm0, [x, 0.9, -0.72], 0.01))
  for (const y of [...ys, 1.78]) scene.add(box(0.84, 0.045, 0.42, sm0, [SHX, y - 0.022, -0.72], 0.01))
  const thing = (hot: boolean, i: number) => {
    const g = new THREE.Group()
    if (cloud) {
      g.add(box(0.34, 0.24, 0.28, mat(hot ? '#FF8A3D' : '#5E74BC', { roughness: 0.4 }), [0, 0, 0], 0.02))
      const led = glowM(hot ? '#FFFFFF' : '#5BE39A', '#CFF6DF'); led.emissiveIntensity = 0.7
      for (const k of [0, 1, 2]) g.add(flat(box(0.03, 0.03, 0.02, led, [0.12 - k * 0.05, 0.06, 0.142], 0.006)))
      for (const k of [0, 1]) g.add(flat(box(0.22, 0.02, 0.01, mat('#26325C'), [-0.02, -0.02 - k * 0.045, 0.142])))
    } else {
      g.add(box(0.34, 0.2, 0.28, mat(hot ? '#FF8A3D' : '#D9A566', { roughness: 0.8 }), [0, -0.02, 0], 0.012))
      const fm = mat(['#E5484D', '#4DB86A', '#F2B33D'][i % 3], { roughness: 0.4 })
      for (const [x, z] of [[-0.09, 0.05], [0.02, 0.08], [0.1, 0.02], [-0.03, -0.05]]) g.add(sphere(0.062, fm, [x, 0.09, z]))
    }
    return g
  }
  ys.forEach((y, r) => [0, 1].forEach((k) => { if (r === 1 || (r === 2 && k === 1)) return; const g = thing(false, r * 2 + k); g.position.set(SHX - 0.19 + k * 0.38, y + 0.12, -0.66); scene.add(g); goods.push(g) }))
  const from: V3[] = [[SHX + 0.19, ys[2] + 0.12, -0.64], [SHX + 0.19, ys[1] + 0.12, -0.64]]
  const keep = thing(false, 4); keep.position.set(SHX - 0.19, ys[1] + 0.12, -0.66); scene.add(keep)
  const spare = from.map((_, i) => { const g = thing(true, i + 1); scene.add(g); return g })
  /* the trolley the surplus goes on */
  const CX = -0.98, CY = 0.36, CZ = 0.34
  scene.add(box(0.86, 0.05, 0.36, mat('#C9D3E6', { roughness: 0.35, metalness: 0.3 }), [CX, CY - 0.025, CZ], 0.015))
  for (const x of [-0.34, 0.34]) { const w = cyl(0.07, 0.07, 0.05, mat('#22304F'), [CX + x, 0.07, CZ + 0.14]); w.rotation.x = Math.PI / 2; scene.add(w, box(0.04, CY - 0.1, 0.04, mat('#8FA3CC'), [CX + x, CY / 2 + 0.04, CZ + 0.1])) }
  const land: V3[] = [[CX - 0.2, CY + 0.12, CZ], [CX + 0.2, CY + 0.12, CZ]]
  const HB = devHold(HOLD14)
  /* the three: the first one takes the surplus down */
  const crew3: [CharacterConfig, V3, number, ((k: Skin) => Skin) | undefined][] = cloud
    ? [[who(CAST_PRESETS.arjun, { name: 'Engineer', outfit: { top: 'hoodie', topColor: '#2D63FB', bottom: 'jeans', bottomColor: '#22305E' } }), [-0.46, 0, -0.05], 1.58, undefined],
      [who(CAST_PRESETS.meera, { name: 'Finance', outfit: { top: 'blouse', topColor: '#14A08F' }, accessories: { glasses: 'round' } }), [0.42, 0, 0], 1.5, undefined],
      [who(CAST_PRESETS.rohan, { name: 'Business', outfit: { top: 'shirt', topColor: '#FFFFFF', bottom: 'trousers', bottomColor: '#3E3D45' } }), [1.24, 0, 0], 1.54, undefined]]
    : [[who(CAST_PRESETS.kabir, { name: 'Cook', outfit: { top: 'shirt', topColor: '#FFFFFF', bottom: 'trousers', bottomColor: '#3E4A6E' } }), [-0.46, 0, -0.05], 1.56, cookDress],
      [who(CAST_PRESETS.riya, { name: 'Teacher', outfit: { topColor: '#7C6CF0' }, accessories: { glasses: 'round' } }), [0.42, 0, 0], 1.54, undefined],
      [who(CAST_PRESETS.dev, { name: 'Parent', outfit: { top: 'polo', topColor: '#E86A4A' }, accessories: { glasses: 'none', beard: 'short' } }), [1.24, 0, 0], 1.54, undefined]]
  const bs = crew3.map(([cfg, r, h]) => body(cfg, r, h))
  const b = bs[0]
  const REACH = from.map((q) => armAt(b, 'L', v3([q[0] + 0.12, q[1], q[2] + 0.2]), camera, 'straight'))
  const DOWN = land.map((q) => armAt(b, 'L', v3([q[0] + 0.05, q[1] + 0.12, q[2]]), camera, 'straight'))
  const armL = (c: number): Arm => {
    for (let i = 0; i < 2; i++) { const u = c - TAKE14[i]; if (u > 0 && u < 1.25) return u < 0.35 ? mixArm(REST, REACH[i], seg(u, 0, 0.32)) : u < 0.95 ? mixArm(REACH[i], DOWN[i], seg(u, 0.4, 0.9)) : mixArm(DOWN[i], REST, seg(u, 0.95, 1.25)) }
    return REST
  }
  const tell = (c: number) => hold(c, 6.4, 6.8, 7.9, 8.3)
  const RAISE = armAt(bs[2], 'L', v3([0.96, 1.42, -0.2]), camera, 'side')
  const sps = crew3.map(([cfg, , h, dress], i) => person({
    config: cfg, dress, seed: 3140 + i + (cloud ? 10 : 0),
    faces: [[0, 'neutral'], [1.1 + i * 0.15, i === 1 ? 'surprised' : 'worried'], [2.6, i ? 'listening' : 'thinking'], [5.0 + i * 0.1, 'thinking'], [6.7 + i * 0.12, 'happy'], [8.3, 'neutral']],
    pose: (p, c) => {
      if (i === 0) { setArms(p, armL(c), REST); grip(p, 'L', c > TAKE14[0] && c < TAKE14[1] + 1.2 ? 0.8 : 0) }
      else if (i === 2) { const w = tell(c); setArms(p, mixArm(REST, RAISE, w), REST); pointHand(p, w, 'L') }
      else { const w = hold(c, 1.0, 1.4, 4.9, 5.3); setArms(p, REST, mixArm(REST, { s: 12, e: 152 } as Arm, w)); grip(p, 'R', w * 0.6) }
      eyes14(p, c, bs[i].root.x)
      to(p, 'headNod', 0.22, hold(c, 6.9 + i * 0.2, 7.05 + i * 0.2, 7.15 + i * 0.2, 7.4 + i * 0.2))
    },
    loop: L14, height: h, frames: F14, redraw, holdT: HB, wide: 60,
  }))
  sps.forEach((s, i) => { s.object.position.copy(bs[i].root); scene.add(s.object) })
  const hand = new THREE.Vector3(), a0 = new THREE.Vector3(), b0 = new THREE.Vector3()
  const clk = slideClock('S31T14', scene, HB, sps)
  return (t: number) => {
    const c = mod(clk.time(t), L14)
    sps.forEach((s) => s.update(c, camera))
    paint(board14(c)); bt.paint(bill14(c))
    bill.visible = bill14(c) > 0
    const k0 = c > 8.1 ? 1 - seg(c, 8.1, 8.4) : pop(c, 5.5)
    bill.scale.setScalar(Math.max(0.001, k0))
    const f = frameT(c, L14, F14), back = seg(c, 8.05, 8.45)
    handWorld('L', b.sh, armL(f), b.h, b.root, camera, hand, 0.3)
    spare.forEach((g, i) => {
      const u = f - TAKE14[i]
      a0.set(...from[i]); b0.set(...land[i])
      if (u < 0.35) g.position.copy(a0)
      else if (u < 0.95) { g.position.copy(hand); g.position.x -= 0.1; g.position.lerp(a0, 1 - seg(u, 0.35, 0.5)); g.position.lerp(b0, seg(u, 0.75, 0.93)) }
      else g.position.copy(b0)
      if (c > 8.05) { g.position.copy(back < 0.5 ? b0 : a0); g.scale.setScalar(Math.max(0.001, Math.abs(1 - 2 * back))) } else g.scale.setScalar(1)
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
  T01Everyday: card('S31T01', (k) => setupT01(k, false), devHold(HOLD01)),
  T01Concept: card('S31T01', (k) => setupT01(k, true), devHold(HOLD01)),
  T06Everyday: card('S31T06', setupT06Everyday, devHold(HOLD06)),
  T06Concept: card('S31T06', setupT06Concept, devHold(HOLD06)),
  T07Everyday: card('S31T07', setupT07Everyday, devHold(HOLD07)),
  T07Concept: card('S31T07', setupT07Concept, devHold(HOLD07)),
  T11Everyday: card('S31T11', setupT11Everyday, devHold(HOLD11)),
  T11Concept: card('S31T11', setupT11Concept, devHold(HOLD11)),
  T14Everyday: card('S31T14', (k) => setupT14(k, false), devHold(HOLD14)),
  T14Concept: card('S31T14', (k) => setupT14(k, true), devHold(HOLD14)),
}
