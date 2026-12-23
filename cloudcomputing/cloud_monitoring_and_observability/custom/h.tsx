/**
 * Session 28 (Cloud Monitoring & Observability): the four 3D analogy pairs. No text on any card.
 *   T01-AN  a smoke alarm over a pan fire (Monitoring) / a firefighter searching for the cause (Observability)
 *   T04-AN  a car's speedometer changing / a server feeding the same kind of gauge
 *   T14-AN  a website's visitors / a counter, a gauge and a histogram counting them, on one clock
 *   T21-AN  a student's marks against the pass line / a service's latency against its goal line, on one clock
 * The helpers down to the first scene are Session 23's custom/h.tsx, unchanged.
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
  frontM.customProgramCacheKey = () => 's28h-front-' + key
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

/* ================================================================== T01 · a smoke alarm / a firefighter */
/* alarm: 0-1.2 calm, smoke climbs; 1.6 the alarm sounds, the cook turns to it, startled; 5.4 it clears and repeats.
   firefighter: the torch beam goes box, then heater, then the smoking socket; found at 3.4, a proud nod. */
const L01 = 6.4
const F01 = 96
const HOLD01 = 3.2

function setupT01Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#E8F0FF')
  setCam(camera, [0, 1.6, 5.3], [0, 1.28, -0.5], 31)
  lights(scene, [0, 1, -0.4], 1.8, 4)
  room(scene, { wall: '#DCE8FF', floor: plankTex('#E9D9BF', '#D8C29E', [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 })
  scene.add(flat(box(10, 0.12, 3.4, mat('#FFFFFF', { roughness: 0.9 }), [0, 2.62, -0.1])))
  /* the kitchen: a counter, a stove with a pan on fire, a hood-less wall with tiles and a shelf */
  scene.add(flat(box(2.3, 0.7, 0.03, mat('#ffffff', { map: tileTex('#F7FAFF', '#C9D8F5', 4, [5, 1.6]) }), [-0.75, 1.24, -1.37])))
  scene.add(box(2.3, 0.82, 0.7, mat('#4C78E8', { roughness: 0.5 }), [-0.75, 0.41, -0.98], 0.03))
  scene.add(box(2.4, 0.07, 0.78, mat('#F4F6FA', { roughness: 0.35 }), [-0.75, 0.86, -0.96], 0.02))
  for (const x of [-1.5, 0]) scene.add(flat(box(0.66, 0.56, 0.02, mat('#6E95F5', { roughness: 0.5 }), [x, 0.42, -0.62], 0.02)))
  scene.add(box(0.7, 0.62, 0.04, mat('#26304F', { roughness: 0.3 }), [-0.75, 0.42, -0.62], 0.02))
  scene.add(box(0.8, 0.03, 0.56, mat('#1C243E', { roughness: 0.25 }), [-0.75, 0.905, -0.92], 0.01))
  scene.add(cyl(0.21, 0.17, 0.09, mat('#39425E', { roughness: 0.4, metalness: 0.4 }), [-0.75, 0.97, -0.9], 36))
  scene.add(box(0.36, 0.035, 0.05, mat('#20263A'), [-0.42, 1.0, -0.78], 0.01))
  for (const [x, c] of [[-1.68, '#FF8A3D'], [-1.5, '#F2B33D'], [-1.32, '#14B8A6']] as const) scene.add(cyl(0.065, 0.065, 0.2, mat(c, { roughness: 0.5 }), [x, 1.0, -1.12]))
  const fl = flames(scene, [-0.75, 1.0, -0.9], 0.95)
  const fire = new THREE.PointLight('#FF9A4A', 2.4, 3.4, 1.8)
  fire.position.set(-0.75, 1.4, -0.4)
  scene.add(fire)
  const ps = puffs(scene, 9, 0.62)
  /* the alarm on the ceiling: a white disc, a grille ring, a red light, rings of sound */
  const A: V3 = [-0.45, 2.5, -0.55]
  scene.add(cyl(0.27, 0.23, 0.11, mat('#FFFFFF', { roughness: 0.4 }), A, 40))
  scene.add(cyl(0.18, 0.16, 0.05, mat('#C9D3E6', { roughness: 0.5 }), [A[0], A[1] - 0.07, A[2]], 36))
  const led = glowM('#FF3B30', '#7A2A2A')
  scene.add(sphere(0.05, led, [A[0] + 0.02, A[1] - 0.1, A[2] + 0.13]))
  const lh = halo('#FF5A4A', 0.75)
  lh.position.set(A[0], A[1] - 0.1, A[2] + 0.2)
  scene.add(lh)
  const rings = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.011, 10, 56), new THREE.MeshBasicMaterial({ color: '#F0503C', transparent: true, depthWrite: false, opacity: 0, toneMapped: false }))
    m.position.set(A[0], A[1] - 0.09, A[2] + 0.1)
    scene.add(m)
    return m
  })
  /* the person at the right, who turns to the alarm */
  const b = body(who(CAST_PRESETS.meera, { name: 'Resident', outfit: { top: 'blouse', topColor: '#FC963C' } }), [0.98, 0, -0.35], 1.66)
  const UP: Arm = { s: 34, e: -128 }
  const pose = (p: Pose, c: number) => {
    const w = hold(c, 1.75, 2.15, 5.3, 5.9)
    setArms(p, mixArm(REST, UP, w), mixArm(REST, UP, w))
    openHand(p, w, 'L'); openHand(p, w, 'R')
    lookAt(p, -0.85, w, -0.55)
  }
  const HB = devHold(HOLD01)
  const sp = person({ config: b.cfg, seed: 2801, faces: [[0, 'neutral'], [1.75, 'shocked'], [3.6, 'worried'], [5.6, 'neutral']], pose, loop: L01, height: b.h, frames: F01, redraw, holdT: HB, wide: 60 })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const clk = slideClock('S28T01', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    sp.update(c, camera)
    fl(c, L01)
    fire.intensity = 2.2 + 0.6 * Math.sin((TAU * c * 11) / L01)
    ps.forEach((m, i) => {
      const k = mod(c / (L01 / 2) + i / ps.length, 1)
      m.position.set(lerp(-0.75, -0.5, k) + 0.07 * Math.sin(k * 9 + i), lerp(1.28, 2.36, k), lerp(-0.88, -0.58, k))
      m.scale.setScalar(0.5 + k * 0.95)
      setOp(m, 0.9 * Math.sin(Math.PI * k))
      m.quaternion.copy(camera.quaternion)
    })
    const on = hold(c, 1.5, 1.6, 5.4, 5.6)
    const bl = on * (0.5 + 0.5 * Math.cos((c - 1.6) * TAU * 1.5))
    led.emissiveIntensity = 0.2 + 3 * bl
    setOp(lh, bl)
    lh.quaternion.copy(camera.quaternion)
    rings.forEach((m, i) => {
      const k = mod(c * 0.95 + i / 3, 1)
      m.scale.setScalar(0.9 + k * 1.15)
      ;(m.material as THREE.MeshBasicMaterial).opacity = on * (1 - k) * 0.8
      m.quaternion.copy(camera.quaternion)
    })
  }
}

const COAT = (
  <g data-part="coat">
    <path d="M 142 212 L 184 206 L 200 226 L 216 206 L 258 212 L 262 448 L 138 448 Z" fill="#2F3A55" stroke="#1D2540" strokeWidth={3} strokeLinejoin="round" />
    <path d="M 139 336 H 261 V 354 H 139 Z M 138 404 H 262 V 422 H 138 Z" fill="#F4D646" stroke="#D3AE22" strokeWidth={1.5} />
    <path d="M 200 226 V 448" stroke="#F4D646" strokeWidth={6} />
  </g>
)
const FIRE_HAT = (
  <g data-part="firehat">
    <path d="M -64 -44 C -70 -122 70 -122 64 -44 Z" fill="#E5484D" stroke="#B22A33" strokeWidth={3} />
    <path d="M -90 -36 Q 0 -62 90 -36 L 86 -26 Q 0 -48 -86 -26 Z" fill="#E5484D" stroke="#B22A33" strokeWidth={3} strokeLinejoin="round" />
    <path d="M -17 -92 L 17 -92 L 15 -62 Q 0 -50 -15 -62 Z" fill="#F4D646" stroke="#D3AE22" strokeWidth={2} />
    <path d="M -46 -92 C -34 -104 -22 -108 -8 -110" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={6} fill="none" strokeLinecap="round" />
  </g>
)
const fireDress = (k: Skin): Skin => ({ ...k, hairFront: <>{k.hairFront}{FIRE_HAT}</>, top: <>{k.top}{COAT}</> })

function setupT01Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#4A5A86')
  setCam(camera, [0, 1.6, 5.3], [0, 1.15, -0.5], 31)
  scene.add(new THREE.HemisphereLight(0xb9c8f0, 0x3a4058, 1.0))
  const key = new THREE.DirectionalLight(0xdfe8ff, 0.7)
  key.position.set(3, 7, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024)
  scene.add(key)
  room(scene, { wall: '#62739F', floor: plankTex('#8A8FA5', '#737993', [6, 5]), trim: '#97A6CC', wallZ: -1.4, glow: 0.15 })
  /* the room: stacked boxes, a heater, and the wall socket behind a table with a lamp's cable */
  for (const [x, y, s] of [[0.35, 0.22, 0.44], [0.35, 0.6, 0.32]] as const) {
    scene.add(box(s, s, s, mat('#C99A62', { roughness: 0.8 }), [x, y, -1.05], 0.015))
    scene.add(flat(box(s * 0.18, s * 1.002, s * 1.005, mat('#E6C791'), [x, y, -1.05])))
  }
  for (let i = 0; i < 6; i++) scene.add(box(0.075, 0.58, 0.12, mat('#DCE3F2', { roughness: 0.4 }), [0.86 + i * 0.09, 0.42, -1.2], 0.03))
  const SO: V3 = [1.62, 0.95, -1.36]
  scene.add(box(0.3, 0.3, 0.05, mat('#F7FAFF', { roughness: 0.4 }), SO, 0.02))
  for (const dx of [-0.05, 0.05]) scene.add(flat(cyl(0.02, 0.02, 0.06, mat('#22304F'), [SO[0] + dx, SO[1], SO[2] + 0.02]).rotateX(Math.PI / 2)))
  scene.add(flat(box(0.03, 0.8, 0.03, mat('#22304F'), [SO[0], 0.45, SO[2] + 0.02])))
  const spark = halo('#FFC44D', 0.75)
  spark.position.set(SO[0], SO[1], SO[2] + 0.12)
  scene.add(spark)
  const ps = puffs(scene, 8, 0.6)
  const found = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 12, 56), new THREE.MeshBasicMaterial({ color: C.orange, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }))
  found.position.set(SO[0], SO[1], SO[2] + 0.16)
  scene.add(found)
  /* the firefighter, a torch in the hand nearer the room; its beam stops at each thing in turn */
  const b = body(who(CAST_PRESETS.dev, { name: 'Firefighter', hair: { style: 'short' }, outfit: { top: 'shirt', topColor: '#2F3A55', bottom: 'trousers', bottomColor: '#2F3A55', shoeColor: '#1C2033' }, accessories: { glasses: 'none', beard: 'none', watch: false } }), [-0.95, 0, -0.25], 1.72)
  const TG = [v3([0.35, 0.5, -0.85]), v3([1.08, 0.45, -1.1]), v3([SO[0], SO[1], SO[2] + 0.03])]
  const aim = (c: number, o: THREE.Vector3) => {
    o.copy(TG[0]).lerp(TG[1], seg(c, 1.1, 1.6)).lerp(TG[2], seg(c, 2.6, 3.1))
    return o.lerp(TG[0], seg(c, 5.7, 6.3))
  }
  const near = v3([-0.42, 1.0, 0.0])
  const hi = v3([-0.4, 1.1, 0.0])
  const A0 = armAt(b, 'R', near, camera, 'low')
  const A1 = armAt(b, 'R', hi, camera, 'low')
  const armR = (c: number) => mixArm(A0, A1, hold(c, 2.6, 3.1, 5.7, 6.3))
  const pose = (p: Pose, c: number) => {
    setArms(p, REST, armR(c))
    grip(p, 'R', 1)
    lookAt(p, 0.75, 1, lerp(0.45, 0.1, hold(c, 2.6, 3.1, 5.7, 6.3)))
    to(p, 'headNod', 0.16, hold(c, 4.3, 4.5, 4.6, 4.9))
  }
  const HB = devHold(3.6)
  const sp = person({ config: b.cfg, dress: fireDress, seed: 2802, faces: [[0, 'thinking'], [3.1, 'surprised'], [4.1, 'proud'], [5.8, 'thinking']], pose, loop: L01, height: b.h, frames: F01, redraw, holdT: HB, wide: 40 })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const torch = new THREE.Group()
  const body0 = cyl(0.034, 0.034, 0.2, mat('#F2B33D', { roughness: 0.4 }), [0, 0, 0])
  const head0 = cyl(0.06, 0.036, 0.08, mat('#22304F', { roughness: 0.4 }), [0, 0.13, 0])
  torch.add(body0, head0)
  scene.add(torch)
  const beamM = new THREE.MeshBasicMaterial({ color: '#FFF0B8', transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.04, 1, 36, 1, true), beamM)
  beam.renderOrder = 5
  scene.add(beam)
  const spot = halo('#FFF1C2', 0.95)
  scene.add(spot)
  const lamp = new THREE.PointLight('#FFE9B0', 0.7, 1.8, 1.5)
  scene.add(lamp)
  const hw = new THREE.Vector3(), tg = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  const clk = slideClock('S28T01', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    sp.update(c, camera)
    handWorld('R', b.sh, armR(frameT(c, L01, F01)), b.h, b.root, camera, hw, 0.08)
    aim(c, tg)
    dir.copy(tg).sub(hw)
    const d = dir.length()
    dir.normalize()
    torch.position.copy(hw)
    torch.quaternion.setFromUnitVectors(up, dir)
    beam.scale.set(1, d - 0.16, 1)
    beam.quaternion.copy(torch.quaternion)
    beam.position.copy(hw).addScaledVector(dir, 0.16 + (d - 0.16) / 2)
    spot.position.copy(tg).addScaledVector(dir, -0.08)
    spot.quaternion.copy(camera.quaternion)
    setOp(spot, 0.3)
    lamp.position.copy(tg).addScaledVector(dir, -0.35)
    const f = hold(c, 3.0, 3.3, 5.5, 5.8)
    setOp(spark, 0.08 + 0.3 * Math.abs(Math.sin((TAU * c * 10) / L01)))
    spark.quaternion.copy(camera.quaternion)
    ;(found.material as THREE.MeshBasicMaterial).opacity = f
    found.scale.setScalar(1 + 0.07 * Math.sin((TAU * c * 6) / L01))
    ps.forEach((m, i) => {
      const k = mod(c / (L01 / 2) + i / ps.length, 1)
      m.position.set(SO[0] - k * 0.25 + 0.07 * Math.sin(k * 8 + i), lerp(SO[1] + 0.1, 2.3, k), SO[2] + 0.1)
      m.scale.setScalar(0.4 + k * 1.1)
      setOp(m, 0.75 * Math.sin(Math.PI * k))
      m.quaternion.copy(camera.quaternion)
    })
  }
}

/* ================================================================== T04 · a car's dashboard / a server's gauge */
/* one value v(c) drives both cards: the needle, the number, the road's speed, the rack's load */
const L04 = 7.2
const HOLD04 = 3.0
const val = (c: number) => 0.46 + 0.24 * Math.sin((TAU * c) / L04 - 1.1) + 0.11 * Math.sin((TAU * 2 * c) / L04 + 0.6)
/** the integral of the road's speed over a loop, whole stripes per loop so the restart is seamless */
const road = (c: number) => (c / L04) * 12 - 1.4 * Math.cos((TAU * c) / L04 - 1.1) - 0.3 * Math.cos((TAU * 2 * c) / L04 + 0.6)

function setupT04Everyday(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#BFDcFF')
  setCam(camera, [0, 1.5, 2.6], [0, 1.12, 0], 38)
  lights(scene, [0, 1, 0], 1.7, 4)
  /* outside: grass, a road running away, stripes, trees */
  scene.add(floorPlane(60, 60, mat('#8FCF8B', { roughness: 1 }), [0, -0.3, -24]))
  scene.add(floorPlane(5.4, 60, mat('#5B6684', { roughness: 0.95 }), [0, -0.28, -24]))
  const stripes = Array.from({ length: 12 }, () => { const m = floorPlane(0.16, 1.5, mat('#FFFFFF'), [0, -0.26, 0]); scene.add(m); return m })
  const trees = Array.from({ length: 10 }, (_, i) => {
    const g = new THREE.Group()
    g.add(cyl(0.12, 0.16, 1.1, mat('#8C5E3C'), [0, 0.25, 0], 12))
    const s = sphere(0.75, mat(i % 2 ? '#3E9E5E' : '#54B273', { roughness: 0.9 }), [0, 1.35, 0]); s.scale.y = 1.2
    g.add(s)
    flat(g)
    g.position.x = (i % 2 ? 1 : -1) * (4.2 + (i % 3) * 0.6)
    scene.add(g)
    return g
  })
  /* the car, from the driver's seat: pillars, the dashboard, the hood over the cluster, the wheel */
  const dark = mat('#26325C', { roughness: 0.55 })
  const soft = mat('#33427A', { roughness: 0.6 })
  for (const s of [-1, 1]) { const p = box(0.13, 2.4, 0.12, dark, [s * 1.38, 1.85, 0.2], 0.03); p.rotation.z = s * 0.2; scene.add(p) }
  scene.add(box(3.6, 0.16, 0.2, dark, [0, 2.32, 0.2], 0.05))
  scene.add(box(3.6, 0.86, 0.7, dark, [0, 0.58, 0.1], 0.1))
  scene.add(box(3.4, 0.08, 0.66, soft, [0, 1.02, 0.08], 0.03))
  scene.add(box(1.62, 0.96, 0.4, soft, [0, 1.14, 0.3], 0.16))
  scene.add(box(1.46, 0.8, 0.03, mat('#111A3A', { roughness: 0.4 }), [0, 1.14, 0.505], 0.08))
  for (const s of [-1, 1]) { scene.add(box(0.4, 0.2, 0.04, mat('#111A3A'), [s * 1.2, 0.8, 0.46], 0.02)); for (let i = 0; i < 3; i++) scene.add(flat(box(0.36, 0.014, 0.02, mat('#6C7DB0'), [s * 1.2, 0.74 + i * 0.06, 0.49]))) }
  const d = dial(0.33, true)
  d.g.position.set(-0.27, 1.16, 0.55)
  scene.add(d.g)
  const num = digitsTex(120, 84, '#18244C', '#FFFFFF', 62, (s) => String(s))
  scene.add(picture(num.tex, 0.44, 0.31, [0.4, 1.18, 0.53]))
  const wheel = new THREE.Group()
  const rimM = mat('#151D3D', { roughness: 0.45 })
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.048, 16, 64), rimM)
  ring.castShadow = true
  wheel.add(ring, box(1.12, 0.07, 0.04, rimM, [0, -0.05, 0], 0.02), box(0.09, 0.56, 0.04, rimM, [0, -0.32, 0], 0.02), box(0.3, 0.2, 0.07, mat('#2D63FB', { roughness: 0.4 }), [0, -0.08, 0.01], 0.05))
  wheel.position.set(0, 0.26, 0.98)
  wheel.rotation.x = -0.3
  scene.add(wheel)
  const clk = slideClock('S28T04', scene, devHold(HOLD04), [])
  return (t: number) => {
    const c = mod(clk.time(t), L04)
    const v = val(c)
    d.set(v)
    num.paint(Math.round(v * 120))
    const go = road(c) * 3
    stripes.forEach((m, i) => (m.position.z = -mod(i * 3 - go, 36) + 0.5))
    trees.forEach((g, i) => (g.position.z = -mod(i * 3.6 - go, 36) - 2))
    wheel.rotation.z = 0.07 * Math.sin((TAU * c) / L04)
  }
}

function setupT04Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#E6EFFF')
  setCam(camera, [0, 1.5, 4.7], [0, 1.12, -0.4], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  room(scene, { wall: '#D5E2FF', floor: tileTex('#EEF3FF', '#CFDCF7', 2, [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 })
  /* the rack: a dark cabinet, five servers, each with a strip of load lights */
  const RX = -0.85
  scene.add(box(0.98, 2.04, 0.76, mat('#26325C', { roughness: 0.45 }), [RX, 1.02, -0.8], 0.04))
  const leds: { m: THREE.MeshStandardMaterial; i: number; j: number }[] = []
  for (let i = 0; i < 5; i++) {
    const y = 0.32 + i * 0.35
    scene.add(box(0.84, 0.28, 0.05, mat('#4A5D9C', { roughness: 0.4 }), [RX, y, -0.4], 0.02))
    for (let k = 0; k < 4; k++) scene.add(flat(box(0.035, 0.16, 0.02, mat('#26325C'), [RX - 0.35 + k * 0.06, y, -0.37])))
    for (let j = 0; j < 5; j++) {
      const m = glowM(j > 3 ? C.orange : '#5BE39A', '#2A3868')
      leds.push({ m, i, j })
      scene.add(flat(box(0.055, 0.075, 0.02, m, [RX - 0.02 + j * 0.085, y, -0.37], 0.008)))
    }
  }
  /* the gauge on its stand: one number, as on the car's dashboard */
  const GX = 0.78
  scene.add(cyl(0.3, 0.34, 0.06, mat('#26325C', { roughness: 0.4 }), [GX, 0.03, -0.5], 40))
  scene.add(cyl(0.045, 0.045, 0.7, mat('#5B6C9E', { roughness: 0.3, metalness: 0.4 }), [GX, 0.4, -0.5]))
  scene.add(box(1.16, 1.42, 0.12, mat('#33427A', { roughness: 0.45 }), [GX, 1.4, -0.5], 0.08))
  scene.add(box(1.04, 1.3, 0.02, mat('#111A3A', { roughness: 0.4 }), [GX, 1.4, -0.43], 0.06))
  const d = dial(0.41, true)
  d.g.position.set(GX, 1.56, -0.4)
  scene.add(d.g)
  const num = digitsTex(150, 64, '#18244C', '#FFFFFF', 52, (s) => `${s}%`)
  scene.add(picture(num.tex, 0.62, 0.265, [GX, 0.95, -0.41]))
  /* the link: a cable on the floor, readings running along it */
  const curve = new THREE.CatmullRomCurve3([v3([RX + 0.46, 0.1, -0.35]), v3([-0.05, 0.05, 0.0]), v3([0.42, 0.05, -0.15]), v3([GX - 0.1, 0.08, -0.4])])
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.026, 12), mat('#2D63FB', { roughness: 0.4 })))
  const dots = [0, 1, 2, 3].map(() => { const m = glowM(C.orange, C.orange); m.emissiveIntensity = 0.9; const s = sphere(0.055, m, [0, 0, 0]); scene.add(s); return s })
  const clk = slideClock('S28T04', scene, devHold(HOLD04), [])
  return (t: number) => {
    const c = mod(clk.time(t), L04)
    const v = val(c)
    d.set(v)
    num.paint(Math.round(v * 100))
    leds.forEach(({ m, i, j }) => (m.emissiveIntensity = 1.5 * clamp01(v * 5.6 + 0.35 * Math.sin((TAU * c * (3 + i)) / L04 + i * 2) - j)))
    dots.forEach((s, i) => s.position.copy(curve.getPointAt(mod((c * 5) / L04 + i / 4, 1))))
  }
}

/* ================================================================== T14 · a website's visitors / three instruments */
/* visitor i walks in at IN[i] and leaves at OUT[i]; the counter goes up at each arrival and never comes down, the gauge
   follows who is there now, and each page load drops a ball in a bucket by how long it took */
const L14 = 9
const F14 = 144
const HOLD14 = 5.0
const IN14 = [0.3, 1.5, 2.7]
const OUT14 = [6.0, 6.6, 7.2]
const AT14 = [0.92, 0, -0.92]
const WALK14 = 1.3
const LOAD14 = [0.5, 1.7, 0.6]
const arrived = (c: number, i: number) => seg(c, IN14[i] + WALK14 - 0.15, IN14[i] + WALK14 + 0.15)
const here = (c: number, i: number) => arrived(c, i) * (1 - seg(c, OUT14[i], OUT14[i] + 0.4))

function pageTex(k: number) {
  return liveTex(240, 176, (g, s) => {
    rr(g, 0, 0, 240, 176, 12, '#FFFFFF')
    rr(g, 0, 0, 240, 26, 12, '#DCE8FF')
    ;['#FF8A3D', '#F2B33D', '#22C55E'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(16 + i * 15, 13, 4.5, 0, TAU); g.fill() })
    rr(g, 70, 6, 156, 14, 7, '#FFFFFF')
    if (s < 10) {
      /* loading: a bar filling */
      rr(g, 40, 92, 160, 14, 7, '#E3EBFB')
      if (s > 0) rr(g, 40, 92, 16 * s, 14, 7, C.orange)
    } else {
      rr(g, 14, 38, 212, 62, 8, ['#5B8CFF', '#14B8A6', '#7C6CF0'][k])
      g.fillStyle = 'rgba(255,255,255,0.9)'
      g.beginPath(); g.moveTo(130, 100); g.lineTo(168, 56); g.lineTo(206, 100); g.fill()
      rr(g, 26, 52, 78, 10, 5, 'rgba(255,255,255,0.95)'); rr(g, 26, 70, 54, 8, 4, 'rgba(255,255,255,0.7)')
      for (let i = 0; i < 3; i++) { rr(g, 14 + i * 73, 110, 66, 40, 6, '#EAF0FD'); rr(g, 20 + i * 73, 156, 44, 7, 3, '#C6D5F6') }
    }
  })
}
function setupT14Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#E6EFFF')
  setCam(camera, [0, 1.75, 5.35], [0, 1.24, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  room(scene, { wall: '#CFDEFF', floor: tileTex('#F1F5FF', '#D3DFF8', 2, [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 })
  /* one website, on one long screen: a page for each visitor standing in front of it */
  scene.add(box(3.15, 1.02, 0.1, mat('#26325C', { roughness: 0.4 }), [0, 2.02, -1.28], 0.05))
  const pages = AT14.map((x, i) => { const p = pageTex(i); scene.add(picture(p.tex, 0.94, 0.7, [x * 1.08, 2.04, -1.22])); return p })
  const cfg = [
    who(CAST_PRESETS.kabir, { name: 'Visitor' }),
    who(CAST_PRESETS.ananya, { name: 'Visitor' }),
    who(CAST_PRESETS.rohan, { name: 'Visitor', outfit: { top: 'shirt', topColor: '#7FD1C4' } }),
  ]
  const HB = devHold(HOLD14)
  const xAt = (c: number, i: number) => {
    const a = walkX(c, IN14[i], IN14[i] + WALK14, -2.5, AT14[i]), b = walkX(c, OUT14[i] + 0.1, OUT14[i] + 0.1 + WALK14, AT14[i], 2.5)
    return c < OUT14[i] ? a : b
  }
  const sps = cfg.map((q, i) => {
    const pose = (p: Pose, c: number) => {
      const w = xAt(c, i)
      walkArms(p, c, w.walking)
      walkLegs(p, c, w.walking, w.dir)
      const ld = hold(c, IN14[i] + WALK14, IN14[i] + WALK14 + 0.3, OUT14[i] - 0.3, OUT14[i])
      lookAt(p, 0.1, ld, -0.8)
    }
    const done = IN14[i] + WALK14 + LOAD14[i]
    const sp = person({ config: q, seed: 2814 + i, faces: [[0, 'neutral'], [IN14[i] + WALK14, i === 1 ? 'bored' : 'neutral'], [done + 0.1, 'happy'], [OUT14[i], 'neutral']], pose, loop: L14, height: 1.42 + (i % 2) * 0.06, frames: F14, redraw, holdT: HB })
    scene.add(sp.object)
    return sp
  })
  const clk = slideClock('S28T14', scene, HB, sps)
  return (t: number) => {
    const c = mod(clk.time(t), L14)
    sps.forEach((sp, i) => {
      const w = xAt(c, i)
      sp.object.position.set(w.x, bob(w.walking, c), -0.1 + i * 0.12)
      sp.object.visible = c > IN14[i] && c < OUT14[i] + 0.1 + WALK14
      sp.update(c, camera)
      const t0 = IN14[i] + WALK14
      pages[i].paint(c >= OUT14[i] + 0.4 || c < t0 ? 0 : Math.min(10, Math.floor(((c - t0) / LOAD14[i]) * 10)))
    })
  }
}
function setupT14Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#E6EFFF')
  setCam(camera, [0, 1.6, 4.7], [0, 0.98, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  room(scene, { wall: '#CFDEFF', floor: tileTex('#F1F5FF', '#D3DFF8', 2, [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 })
  const X = [-1.06, 0, 1.06]
  X.forEach((x) => {
    scene.add(box(0.9, 0.6, 0.72, mat('#5B8CFF', { roughness: 0.45 }), [x, 0.3, -0.6], 0.06))
    scene.add(box(0.96, 0.06, 0.78, mat('#FFFFFF', { roughness: 0.35 }), [x, 0.63, -0.6], 0.02))
  })
  /* the counter: four number wheels in a case, never turning back */
  scene.add(box(0.88, 0.56, 0.36, mat('#26325C', { roughness: 0.4 }), [X[0], 0.95, -0.6], 0.06))
  const wheels = [0, 1, 2].map((i) => {
    const d = digitsTex(56, 92, '#FFFFFF', '#1F2E63', 66, (s) => String(s))
    const m = picture(d.tex, 0.22, 0.36, [X[0] - 0.25 + i * 0.25, 0.95, -0.41])
    scene.add(m)
    return { d, m }
  })
  const lamp = glowM(C.orange, '#8A5A36')
  scene.add(cyl(0.07, 0.08, 0.07, mat('#26325C'), [X[0], 1.26, -0.6]))
  scene.add(sphere(0.08, lamp, [X[0], 1.33, -0.6]))
  /* the gauge */
  scene.add(box(0.12, 0.2, 0.12, mat('#26325C'), [X[1], 0.74, -0.6]))
  const d = dial(0.42, false)
  d.g.position.set(X[1], 1.26, -0.5)
  scene.add(d.g)
  /* the histogram: four clear tubes of balls; the slow page lands in the last one */
  const COLS = 4
  const bx = (k: number) => X[2] - 0.33 + k * 0.22
  scene.add(box(0.94, 0.05, 0.3, mat('#26325C'), [X[2], 0.685, -0.55], 0.02))
  for (let k = 0; k <= COLS; k++) scene.add(box(0.018, 0.86, 0.24, mat('#8FB2FF', { roughness: 0.2, transparent: true, opacity: 0.75 }), [bx(k) - 0.11, 1.13, -0.55]))
  const ballM = [mat('#2D63FB', { roughness: 0.3 }), mat(C.orange, { roughness: 0.3 })]
  ;[2, 3, 1, 0].forEach((n, k) => { for (let j = 0; j < n; j++) scene.add(sphere(0.095, ballM[0], [bx(k), 0.8 + j * 0.185, -0.55])) })
  const INTO: [number, number][] = [[0, 2], [3, 0], [1, 3]]
  const balls = INTO.map((_, i) => { const s = sphere(0.095, ballM[i === 1 ? 1 : 0], [0, 0, 0]); scene.add(s); return s })
  const clk = slideClock('S28T14', scene, devHold(HOLD14), [])
  return (t: number) => {
    const T = clk.time(t)
    const c = mod(T, L14)
    const total = 126 + Math.floor(T / L14) * 3 + [0, 1, 2].filter((i) => arrived(c, i) > 0.5).length
    const s = String(total % 1000).padStart(3, '0')
    wheels.forEach((w, i) => w.d.paint(Number(s[i])))
    lamp.emissiveIntensity = 2 * Math.max(...[0, 1, 2].map((i) => hold(c, IN14[i] + WALK14 - 0.1, IN14[i] + WALK14, IN14[i] + WALK14 + 0.25, IN14[i] + WALK14 + 0.6)))
    d.set(0.12 + 0.25 * [0, 1, 2].reduce((a, i) => a + here(c, i), 0))
    balls.forEach((m, i) => {
      const t0 = IN14[i] + WALK14 + LOAD14[i]
      const k = clamp01((c - t0) / 0.5)
      m.visible = c >= t0
      m.position.set(bx(INTO[i][0]), lerp(1.95, 0.8 + INTO[i][1] * 0.185, k * k), -0.55)
      m.scale.setScalar(Math.max(0.001, 1 - seg(c, 8.5, 8.9)))
    })
  }
}

/* ================================================================== T21 · marks and a pass line / latency and its goal */
/* four readings, one after another. The student's marks climb to the pass line; the service's latency comes down to its
   goal line. The line itself never moves: it is chosen, the bars are measured. */
const L21 = 7.6
const F21 = 114
const HOLD21 = 5.6
const S21 = [0.4, 1.6, 2.8, 4.0]
const grow21 = (c: number, i: number) => seg(c, S21[i], S21[i] + 0.7) * (1 - seg(c, 7.0, 7.4))
/** a framed board with four bars and a dashed line; `hs` heights, `line` the line's height, `good(i)` a bar's colour */
function barBoard(scene: THREE.Scene, x: number, y: number, z: number, o: { w: number; h: number; frame: string; face: string; hs: number[]; line: number; good: (i: number) => boolean }) {
  scene.add(box(o.w + 0.14, o.h + 0.14, 0.07, mat(o.frame, { roughness: 0.5 }), [x, y, z], 0.03))
  scene.add(flat(box(o.w, o.h, 0.02, mat(o.face, { roughness: 0.8 }), [x, y, z + 0.04])))
  const y0 = y - o.h / 2 + 0.12
  scene.add(flat(box(o.w - 0.2, 0.02, 0.02, mat('#C9D7F5'), [x, y0 - 0.01, z + 0.06])))
  const bars = o.hs.map((_, i) => {
    const m = mat(o.good(i) ? C.green : '#5B8CFF', { roughness: 0.4 })
    const b = box(0.2, 1, 0.07, m, [x + (i - 1.5) * ((o.w - 0.3) / 4), y0, z + 0.08])
    scene.add(b)
    return b
  })
  const n = 11
  for (let i = 0; i < n; i++) scene.add(flat(box((o.w - 0.1) / n - 0.045, 0.03, 0.02, new THREE.MeshBasicMaterial({ color: C.orange, toneMapped: false }), [x - (o.w - 0.1) / 2 + ((i + 0.5) * (o.w - 0.1)) / n, y0 + o.line, z + 0.14])))
  return (c: number) => bars.forEach((b, i) => { const h = Math.max(0.004, o.hs[i] * grow21(c, i)); b.visible = h > 0.01; b.scale.y = h; b.position.y = y0 + h / 2 })
}
function setupT21Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#F3EDE0')
  setCam(camera, [0, 1.55, 5.0], [0, 1.18, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  room(scene, { wall: '#F4E8D2', floor: plankTex('#D9B98C', '#C4A06F', [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 })
  const paint = barBoard(scene, 0.5, 1.6, -1.3, { w: 1.75, h: 1.2, frame: '#A9824F', face: '#27584B', hs: [0.34, 0.5, 0.62, 0.92], line: 0.76, good: (i) => i === 3 })
  scene.add(box(1.75, 0.05, 0.12, mat('#A9824F'), [0.5, 0.9, -1.22], 0.01))
  /* a desk with the test paper and books */
  scene.add(box(1.2, 0.06, 0.56, mat('#C98F57', { roughness: 0.5 }), [0.75, 0.68, -0.5], 0.02))
  for (const [x, z] of [[0.22, -0.28], [1.28, -0.28], [0.22, -0.72], [1.28, -0.72]] as const) scene.add(box(0.06, 0.66, 0.06, mat('#A9713F'), [x, 0.33, z]))
  ;(['#2D63FB', '#FF8A3D', '#14B8A6'] as const).forEach((c, i) => scene.add(box(0.36 - i * 0.03, 0.06, 0.26, mat(c, { roughness: 0.6 }), [1.06, 0.742 + i * 0.062, -0.52], 0.01)))
  const paper = box(0.3, 0.008, 0.38, mat('#FFFFFF'), [0.5, 0.716, -0.46]); paper.rotation.y = 0.2
  scene.add(paper)
  const b = body(who(CAST_PRESETS.kabir, { name: 'Student', outfit: { top: 'tshirt', topColor: '#FCC82B' } }), [-0.98, 0, -0.2], 1.6)
  const FIST: Arm = { s: 118, e: -42 }
  const CHIN: Arm = { s: 16, e: -120 }
  const pose = (p: Pose, c: number) => {
    const yes = hold(c, 4.6, 4.95, 6.6, 7.0)
    const think = hold(c, 0.5, 0.9, 4.2, 4.6)
    setArms(p, REST, mixArm(mixArm(REST, CHIN, think), FIST, yes))
    grip(p, 'R', Math.max(yes, think * 0.6))
    lookAt(p, 0.8, hold(c, 0.3, 0.6, 6.9, 7.3), -0.3)
  }
  const HB = devHold(HOLD21)
  const sp = person({ config: b.cfg, seed: 2821, faces: [[0, 'neutral'], [0.6, 'worried'], [2.8, 'thinking'], [4.6, 'excited'], [7.0, 'neutral']], pose, loop: L21, height: b.h, frames: F21, redraw, holdT: HB, wide: 90 })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const clk = slideClock('S28T21', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L21)
    paint(c)
    sp.update(c, camera)
  }
}
function setupT21Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#E6EFFF')
  setCam(camera, [0, 1.55, 5.0], [0, 1.18, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  room(scene, { wall: '#D5E2FF', floor: tileTex('#EEF3FF', '#CFDCF7', 2, [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 })
  const paint = barBoard(scene, 0.5, 1.5, -0.9, { w: 1.75, h: 1.2, frame: '#26325C', face: '#111A3A', hs: [0.96, 0.8, 0.68, 0.4], line: 0.54, good: (i) => i === 3 })
  scene.add(box(0.1, 0.8, 0.08, mat('#33427A'), [0.5, 0.5, -0.95]))
  scene.add(box(0.9, 0.06, 0.44, mat('#33427A', { roughness: 0.4 }), [0.5, 0.03, -0.9], 0.02))
  /* the service: a server tower, a request going in and its answer coming back, quicker each time */
  const RX = -0.98
  scene.add(box(0.8, 1.6, 0.7, mat('#26325C', { roughness: 0.45 }), [RX, 0.8, -0.8], 0.04))
  const leds: THREE.MeshStandardMaterial[] = []
  for (let i = 0; i < 4; i++) {
    const y = 0.28 + i * 0.35
    scene.add(box(0.68, 0.28, 0.05, mat('#4A5D9C', { roughness: 0.4 }), [RX, y, -0.43], 0.02))
    const m = glowM('#5BE39A', '#2A3868')
    leds.push(m)
    for (let j = 0; j < 3; j++) scene.add(flat(box(0.06, 0.06, 0.02, m, [RX + 0.08 + j * 0.09, y, -0.4], 0.01)))
  }
  const ticks = badge(tickTex(), 0.42)
  ticks.position.set(1.28, 2.02, -0.7)
  scene.add(ticks)
  const link = new THREE.CatmullRomCurve3([v3([RX + 0.38, 0.45, -0.4]), v3([-0.3, 0.2, -0.25]), v3([0.1, 0.08, -0.5]), v3([0.42, 0.14, -0.85])])
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(link, 48, 0.024, 12), mat('#2D63FB', { roughness: 0.4 })))
  const dm = glowM(C.orange, C.orange); dm.emissiveIntensity = 0.9
  const dot = sphere(0.055, dm, [0, 0, 0])
  scene.add(dot)
  const HB = devHold(HOLD21)
  const clk = slideClock('S28T21', scene, HB, [])
  return (t: number) => {
    const c = mod(clk.time(t), L21)
    paint(c)
    leds.forEach((m, i) => (m.emissiveIntensity = 0.9 + 0.7 * Math.sin((TAU * c * (4 + i)) / L21 + i)))
    const i = S21.findIndex((s) => c >= s - 0.35 && c < s + 0.2)
    dot.visible = i >= 0
    if (i >= 0) dot.position.copy(link.getPointAt(clamp01((c - S21[i] + 0.35) / 0.55)))
    showBadge(ticks, c > 6.9 ? 1 - seg(c, 6.9, 7.3) : pop(c, 4.8), camera)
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
  T01Everyday: card('S28T01', setupT01Everyday, devHold(HOLD01)),
  T01Concept: card('S28T01', setupT01Concept, devHold(3.6)),
  T04Everyday: card('S28T04', setupT04Everyday, devHold(HOLD04)),
  T04Concept: card('S28T04', setupT04Concept, devHold(HOLD04)),
  T14Everyday: card('S28T14', setupT14Everyday, devHold(HOLD14)),
  T14Concept: card('S28T14', setupT14Concept, devHold(HOLD14)),
  T21Everyday: card('S28T21', setupT21Everyday, devHold(HOLD21)),
  T21Concept: card('S28T21', setupT21Concept, devHold(HOLD21)),
}
