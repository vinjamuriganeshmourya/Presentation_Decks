/**
 * Session 29 (Monitoring & AIOps): the four 3D analogy pairs. No words on any card.
 *   T01-AN  a courier finding city, street and house / a metric found by namespace, name and dimension
 *   T13-AN  a smoke detector and its set point / an alarm lamp and its threshold
 *   T15-AN  a shop's fixed daily target at the weekend / a server's fixed CPU line at the weekend
 *   T18-AN  a senior doctor turning a pile of charts into two lines / a night of logs turned into two lines
 * The helpers down to the first scene are Session 28's custom/h.tsx, unchanged.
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
  frontM.customProgramCacheKey = () => 's29h-front-' + key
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

/* ================================================================== T01 · city, street, house / namespace, name, dimension */
/* the three parts are found one after another (0.3, 1.1, 1.9 s) on both cards; only then is the parcel delivered and
   the graph drawn */
const L01 = 7.2
const F01 = 108
const HOLD01 = 5.2
const FIND = [0.3, 1.1, 1.9]
const found = (c: number, i: number) => (c > 6.4 ? 1 - seg(c, 6.4, 6.8) : pop(c, FIND[i]))

function house(scene: THREE.Scene, x: number, z: number, wall: string, roof: string, no: string) {
  scene.add(box(0.9, 0.98, 0.6, mat(wall, { roughness: 0.8 }), [x, 0.49, z], 0.02))
  const tri = new THREE.Shape()
  tri.moveTo(-0.56, 0); tri.lineTo(0.56, 0); tri.lineTo(0, 0.46); tri.closePath()
  const r = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.74, bevelEnabled: false }), mat(roof, { roughness: 0.7 }))
  r.position.set(x, 0.96, z - 0.37)
  r.castShadow = true
  scene.add(r)
  const f = z + 0.305
  scene.add(flat(box(0.27, 0.56, 0.03, mat('#8C5E3C', { roughness: 0.6 }), [x + 0.18, 0.29, f], 0.01)))
  scene.add(sphere(0.02, mat(C.gold), [x + 0.27, 0.29, f + 0.03]))
  const glass = glowM('#FFD98A', '#BFD6FF')
  scene.add(flat(box(0.27, 0.27, 0.03, mat('#FFFFFF'), [x - 0.2, 0.56, f], 0.01)), flat(box(0.21, 0.21, 0.035, glass, [x - 0.2, 0.56, f + 0.004], 0.005)))
  const plate = canvasTex(64, 64, (g) => { rr(g, 2, 2, 60, 60, 12, '#FFFFFF'); rr(g, 6, 6, 52, 52, 9, '#1F2E63'); g.fillStyle = '#FFFFFF'; g.font = '700 42px "DM Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(no, 32, 35) })
  scene.add(picture(plate, 0.2, 0.2, [x + 0.18, 0.75, f + 0.02]))
  return glass
}
function setupT01Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#CFE3FF')
  setCam(camera, [0, 1.75, 5.5], [0, 1.22, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  scene.add(floorPlane(16, 6, mat('#A9DBA0', { roughness: 1 }), [0, 0, -3]))
  scene.add(floorPlane(16, 0.95, mat('#E6EBF6', { roughness: 0.9 }), [0, 0.004, 0.02]))
  /* the city behind */
  const win = canvasTex(64, 128, (g) => { g.fillStyle = '#7FA2F2'; g.fillRect(0, 0, 64, 128); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) rr(g, 7 + x * 14, 8 + y * 15, 8, 9, 2, (x + y * 3) % 4 ? '#DCE8FF' : '#FFE3A6') })
  const cityM = new THREE.MeshStandardMaterial({ map: win, roughness: 0.8, emissive: new THREE.Color('#2D63FB'), emissiveIntensity: 0 })
  ;([[-2.7, 1.7], [-2.15, 2.25], [-1.6, 1.9], [-1.05, 2.45], [-0.45, 2.75], [0.12, 2.1], [0.68, 2.5], [1.25, 1.85], [1.8, 2.2], [2.4, 1.6]] as const).forEach(([x, h]) => scene.add(flat(box(0.5, h, 0.5, cityM, [x, h / 2, -3.4]))))
  const p1 = pin(0.5)
  p1.position.set(-0.45, 2.78, -3.2)
  /* the street: a road with its dashes, a sign on a post */
  const roadM = new THREE.MeshStandardMaterial({ color: '#6B7796', roughness: 0.95, })
  const road0 = new THREE.Color('#6B7796'), road1 = new THREE.Color('#FFB27D')
  scene.add(floorPlane(16, 1.0, roadM, [0, 0.006, 1.0]))
  for (let i = -6; i <= 6; i++) scene.add(floorPlane(0.34, 0.06, mat('#FFFFFF'), [i * 0.62, 0.012, 1.0]))
  scene.add(cyl(0.025, 0.025, 1.5, mat('#5B6C9E', { roughness: 0.4 }), [-1.5, 0.75, -0.42]))
  scene.add(box(0.46, 0.17, 0.03, mat('#169C47', { roughness: 0.5 }), [-1.5, 1.45, -0.4], 0.015))
  scene.add(flat(box(0.3, 0.035, 0.01, mat('#FFFFFF'), [-1.5, 1.45, -0.38], 0.004)))
  const p2 = pin(0.36)
  p2.position.set(-1.5, 1.56, -0.4)
  /* the houses */
  house(scene, -0.72, -1.05, '#FFE7C2', '#E08A5B', '1')
  house(scene, 0.24, -1.05, '#DCE8FF', '#6E8BE0', '2')
  const glass = house(scene, 1.2, -1.05, '#FFF6E6', '#D9695F', '3')
  const p3 = pin(0.4)
  p3.position.set(1.2, 1.46, -1.0)
  scene.add(p1, p2, p3)
  /* a bench by door 3, where the parcel is put down */
  const PUTX = 1.08
  scene.add(box(0.44, 0.05, 0.26, mat('#C98F57', { roughness: 0.6 }), [PUTX, 0.36, -0.4], 0.01))
  for (const s of [-1, 1]) scene.add(box(0.04, 0.35, 0.2, mat('#A9713F'), [PUTX + s * 0.18, 0.175, -0.4]))
  /* the courier */
  const STOP = 0.52
  const b = body(who(CAST_PRESETS.arjun, { name: 'Courier', outfit: { top: 'polo', topColor: '#2D63FB', bottom: 'trousers', bottomColor: '#22305E', shoeColor: '#FFFFFF' }, accessories: { glasses: 'none', beard: 'none' } }), [STOP, 0, 0], 1.36)
  const CARRY: Arm = { s: 28, e: 64 }
  const PUT = armAt(b, 'R', v3([PUTX - 0.06, 0.54, -0.2]), camera, 'low')
  const put = (c: number) => hold(c, 4.4, 4.9, 5.1, 5.4)
  const armR = (c: number) => (c < 4.4 ? CARRY : mixArm(c < 5.1 ? CARRY : REST, PUT, put(c)))
  const armL = (c: number) => mixArm(CARRY, REST, seg(c, 4.4, 4.8) * (1 - seg(c, 7.1, 7.2)))
  const xAt = (c: number) => (c < 5.6 ? walkX(c, 2.2, 4.2, -2.6, STOP) : walkX(c, 5.7, 7.1, STOP, 2.7))
  const pose = (p: Pose, c: number) => {
    const w = xAt(c)
    walkArms(p, c, c > 5.6 ? w.walking : 0)
    if (c < 5.6) setArms(p, armL(c), armR(c))
    walkLegs(p, c, w.walking, w.dir)
    if (c < 5.4) { grip(p, 'R', 1); grip(p, 'L', 1 - seg(c, 4.4, 4.8)) }
    lookAt(p, 0.6, hold(c, 4.2, 4.5, 5.1, 5.4), 0.5)
  }
  const HB = devHold(HOLD01)
  const sp = person({ config: b.cfg, dress: (k) => ({ ...k, hairFront: <>{k.hairFront}{COURIER_CAP}</> }), seed: 2901, faces: [[0, 'neutral'], [4.9, 'happy'], [6.9, 'neutral']], pose, loop: L01, height: b.h, frames: F01, redraw, holdT: HB })
  scene.add(sp.object)
  const front = frontArms(scene, sp, b, camera, 'courier', 0.28)
  const parcel = new THREE.Group()
  parcel.add(box(0.27, 0.21, 0.17, mat('#D9A566', { roughness: 0.8 }), [0, 0, 0], 0.012), flat(box(0.05, 0.214, 0.174, mat('#F2DDB4'), [0, 0, 0])))
  scene.add(parcel)
  const hl = new THREE.Vector3(), hr = new THREE.Vector3(), root = new THREE.Vector3(), end = v3([PUTX, 0.49, -0.38]), mid = new THREE.Vector3()
  const clk = slideClock('S29T01', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    const w = xAt(c)
    root.set(w.x, 0, 0)
    sp.object.position.set(w.x, 0.016 + bob(w.walking, c), 0)
    sp.object.visible = c > 2.2 && c < 7.1
    sp.update(c, camera)
    const f = frameT(c, L01, F01)
    const carrying = sp.object.visible && c < 5.4
    front(carrying && c < 4.8 ? armL(f) : null, carrying ? armR(f) : null)
    handWorld('L', b.sh, CARRY, b.h, root, camera, hl, 0.14)
    handWorld('R', b.sh, CARRY, b.h, root, camera, hr, 0.14)
    mid.copy(hl).add(hr).multiplyScalar(0.5)
    mid.y += 0.05 + bob(w.walking, c)
    handWorld('R', b.sh, armR(f), b.h, root, camera, hr, 0.1)
    hr.y -= 0.02; hr.x += 0.05
    const g = seg(c, 4.4, 4.9)
    parcel.position.copy(c < 4.4 ? mid : mid.lerp(c < 4.9 ? hr : end, g))
    if (c >= 4.9) parcel.position.copy(hr.lerp(end, seg(c, 4.86, 5.04)))
    parcel.visible = c > 2.2 && c < 6.8
    parcel.scale.setScalar(Math.max(0.001, 1 - seg(c, 6.4, 6.8)))
    showPin(p1, 0.5, found(c, 0), 2.78, c); showPin(p2, 0.36, found(c, 1), 1.56, c + 0.4); showPin(p3, 0.4, found(c, 2), 1.46, c + 0.8)
    cityM.emissiveIntensity = 0.42 * Math.min(1, found(c, 0))
    roadM.color.copy(road0).lerp(road1, Math.min(1, found(c, 1)))
    glass.emissiveIntensity = 0.9 * Math.min(1, found(c, 2))
  }
}

/** a line graph drawn point by point: state 0..40 */
const graph = (g: CanvasRenderingContext2D, s: number, H0: number, f: (k: number) => number, col = '#5B8CFF') => {
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = '#54659B'; g.lineWidth = 4
  g.beginPath(); g.moveTo(24, 18); g.lineTo(24, H0 - 22); g.lineTo(280, H0 - 22); g.stroke()
  if (s < 1) return
  g.strokeStyle = col; g.lineWidth = 7
  g.beginPath()
  for (let i = 0; i <= s; i++) { const k = i / 40; const x = 30 + k * 242, y = H0 - 30 - f(k) * (H0 - 60); if (i) g.lineTo(x, y); else g.moveTo(x, y) }
  g.stroke()
}
function setupT01Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#E6EFFF')
  setCam(camera, [0, 1.75, 5.5], [0, 1.22, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  room(scene, { wall: '#D5E2FF', floor: tileFloor(), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 })
  /* the groups: three cabinets, the middle one is the namespace that is picked */
  const RX = [-1.42, -0.83, -0.24]
  const racks = RX.map((x) => rack(scene, x, -0.95, 0.52, 1.62, 5))
  const frameM = new THREE.MeshBasicMaterial({ color: C.orange, transparent: true, opacity: 0, toneMapped: false })
  for (const [w, h, x, y] of [[0.6, 0.035, 0, 1.655], [0.035, 1.66, -0.285, 0.83], [0.035, 1.66, 0.285, 0.83]] as const) scene.add(flat(box(w, h, 0.03, frameM, [RX[1] + x, y, -0.62])))
  const p1 = pin(0.42); p1.position.set(RX[1], 1.7, -0.9)
  /* the names: three dials on a console, one of them is the number wanted */
  const DX = [0.58, 1.04, 1.5]
  scene.add(box(1.5, 0.52, 0.5, mat('#33427A', { roughness: 0.45 }), [1.04, 0.26, -0.75], 0.05))
  const dials = DX.map((x) => { const d = dial(0.185, true); d.g.position.set(x, 0.78, -0.62); scene.add(d.g); scene.add(box(0.06, 0.12, 0.06, mat('#26325C'), [x, 0.55, -0.68])); return d })
  const lit = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.022, 12, 56), frameM.clone())
  lit.position.set(DX[1], 0.78, -0.6)
  scene.add(lit)
  const p2 = pin(0.26); p2.position.set(DX[1], 1.0, -0.6)
  /* the dimension: one server comes out of the picked cabinet */
  const unit = racks[1][2]
  const p3 = pin(0.3)
  scene.add(p1, p2, p3)
  /* the graph of that server's number */
  const paint = screen(scene, 1.04, 1.86, -1.3, 1.3, 0.86, (g, s) => { rr(g, 0, 0, 300, 198, 8, '#111A3A'); graph(g, s, 198, (k) => 0.42 + 0.26 * Math.sin(k * 9) + 0.14 * Math.sin(k * 21 + 1)) })
  const cable = new THREE.CatmullRomCurve3([v3([RX[1] + 0.2, unit.y - 0.06, -0.14]), v3([-0.3, 0.3, 0.0]), v3([0.0, 0.06, -0.1]), v3([0.2, 0.22, -0.6]), v3([0.22, 0.9, -1.2]), v3([0.24, 1.6, -1.3]), v3([0.42, 1.8, -1.3])])
  const wire = new THREE.Mesh(new THREE.TubeGeometry(cable, 90, 0.02, 10), new THREE.MeshStandardMaterial({ color: '#2D63FB', roughness: 0.4, transparent: true, opacity: 0 }))
  scene.add(wire)
  const dm = glowM(C.orange, C.orange); dm.emissiveIntensity = 0.9
  const dots = [0, 1, 2].map(() => { const s = sphere(0.05, dm, [0, 0, 0]); scene.add(s); return s })
  const HB = devHold(HOLD01)
  const clk = slideClock('S29T01', scene, HB, [])
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    racks.forEach((r, i) => r.forEach((u, j) => blink(u.leds, c, L01, i * 5 + j)))
    frameM.opacity = Math.min(1, found(c, 0))
    ;(lit.material as THREE.MeshBasicMaterial).opacity = Math.min(1, found(c, 1))
    const out = seg(c, 1.75, 2.05) * (1 - seg(c, 6.5, 6.9))
    unit.g.position.z = -0.65 + 0.42 * out
    unit.face.color.set('#4A5D9C').lerp(new THREE.Color(C.orange), out)
    showPin(p1, 0.42, found(c, 0), 1.7, c); showPin(p2, 0.26, found(c, 1), 1.0, c + 0.4)
    p3.position.set(RX[1], 0, -0.36); showPin(p3, 0.3, found(c, 2), unit.y + unit.step / 2 - 0.02, c + 0.8)
    dials.forEach((d, i) => d.set(0.45 + 0.2 * Math.sin((TAU * c * (1 + i)) / L01 + i * 2)))
    ;(wire.material as THREE.MeshStandardMaterial).opacity = hold(c, 2.2, 2.6, 6.3, 6.6)
    dots.forEach((s, i) => { const k = (c - 2.6 - i * 0.5) / 1.1; s.visible = (k > 0 && k < 1) || (c > 3.6 && c < 6.2); s.position.copy(cable.getPointAt(k < 1 ? clamp01(k) : mod(c * 0.9 + i / 3, 1))) })
    paint(c > 6.4 ? Math.round(40 * (1 - seg(c, 6.4, 6.8))) : Math.round(40 * clamp01((c - 3.5) / 1.6)))
  }
}

/* ================================================================== T13 · a smoke detector / a CloudWatch alarm */
/* one level rises on both cards; the moment it passes the mark (CROSS) the detector sounds and the lamp turns red */
const L13 = 7.2
const F13 = 108
const HOLD13 = 4.2
const MARK = 0.6
const lev = (c: number) => 0.1 + 0.8 * (c < 5.8 ? clamp01((c - 0.3) / 3.6) ** 1.25 : 1 - seg(c, 5.8, 6.9))
const CROSS = 0.3 + 3.6 * ((MARK - 0.1) / 0.8) ** 0.8
const alarmOn = (c: number) => hold(c, CROSS, CROSS + 0.08, 6.0, 6.2)
const beat = (c: number) => 0.5 + 0.5 * Math.cos((c - CROSS) * TAU * 1.6)

function setupT13Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#F6EEDF')
  setCam(camera, [0, 1.6, 5.3], [0, 1.28, -0.5], 31)
  lights(scene, [0, 1, -0.4], 1.8, 4)
  room(scene, { wall: '#F3E4CB', floor: plankTex('#D9B98C', '#C4A06F', [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.6 })
  scene.add(flat(box(10, 0.12, 3.4, mat('#FFFFFF', { roughness: 0.9, emissive: new THREE.Color('#FFF6E6'), emissiveIntensity: 0.62 }), [0, 2.62, -0.1])))
  /* a sideboard with a toaster that burns its toast */
  scene.add(box(1.5, 0.74, 0.5, mat('#4C9A8F', { roughness: 0.55 }), [-0.45, 0.37, -1.05], 0.03))
  scene.add(box(1.58, 0.05, 0.56, mat('#FFFFFF', { roughness: 0.4 }), [-0.45, 0.765, -1.04], 0.015))
  for (const x of [-0.8, -0.1]) { scene.add(flat(box(0.62, 0.56, 0.02, mat('#63B3A7', { roughness: 0.5 }), [x, 0.38, -0.79], 0.015))); scene.add(sphere(0.025, mat(C.gold), [x + 0.22, 0.42, -0.77])) }
  const TX = -0.45
  scene.add(box(0.44, 0.27, 0.24, mat('#E5484D', { roughness: 0.3 }), [TX, 0.93, -0.98], 0.06))
  scene.add(flat(box(0.33, 0.015, 0.1, mat('#22304F'), [TX, 1.068, -0.98], 0.004)))
  scene.add(box(0.27, 0.13, 0.05, mat('#4A2E1E', { roughness: 0.9 }), [TX, 1.09, -0.98], 0.02))
  scene.add(box(0.04, 0.07, 0.05, mat('#22304F'), [TX + 0.24, 0.95, -0.94], 0.01))
  scene.add(cyl(0.08, 0.06, 0.17, mat('#FFFFFF', { roughness: 0.4 }), [0.12, 0.875, -1.0]))
  const ps = puffs(scene, 14, 0.62)
  const roof = puffs(scene, 7, 1.1)
  /* the detector on the ceiling */
  const A: V3 = [TX, 2.5, -0.6]
  scene.add(flat(cyl(0.29, 0.24, 0.11, mat('#FFFFFF', { roughness: 0.4, emissive: new THREE.Color('#FFFFFF'), emissiveIntensity: 0.25 }), A, 40)))
  scene.add(flat(cyl(0.19, 0.17, 0.05, mat('#C9D3E6', { roughness: 0.5 }), [A[0], A[1] - 0.07, A[2]], 36)))
  const led = glowM('#22C55E', '#FFFFFF')
  scene.add(flat(sphere(0.052, led, [A[0], A[1] - 0.1, A[2] + 0.15])))
  const lh = aura('240,54,43', 0.8)
  lh.position.set(A[0], A[1] - 0.1, A[2] + 0.22)
  scene.add(lh)
  const ring = sound(scene, [A[0], A[1] - 0.09, A[2] + 0.12], 0.3)
  /* how much smoke: a glass tube on the wall, the set point marked across it */
  const MX = -1.42, MY = 1.2, MH = 0.95
  scene.add(box(0.3, MH + 0.14, 0.05, mat('#26325C', { roughness: 0.4 }), [MX, MY + MH / 2, -1.36], 0.04))
  scene.add(flat(box(0.15, MH, 0.03, mat('#E3EBFB'), [MX, MY + MH / 2, -1.33], 0.01)))
  const fillM = mat('#8792AD', { roughness: 0.6 })
  const fill = flat(box(0.15, 1, 0.035, fillM, [MX, MY, -1.325]))
  scene.add(fill)
  scene.add(flat(box(0.36, 0.035, 0.03, new THREE.MeshBasicMaterial({ color: C.orange, toneMapped: false }), [MX, MY + MH * MARK, -1.29], 0.008)))
  /* the person, startled the moment it sounds */
  const b = body(who(CAST_PRESETS.ananya, { name: 'Resident', outfit: { topColor: '#7C6CF0' } }), [0.98, 0, -0.3], 1.62)
  /* hands over the ears, elbows out */
  const EL: Arm = { s: 109, e: -122 }, ER: Arm = { s: 109, e: -122 }
  const pose = (p: Pose, c: number) => {
    const w = hold(c, CROSS + 0.12, CROSS + 0.5, 5.9, 6.4)
    setArms(p, mixArm(REST, EL, w), mixArm(REST, ER, w))
    openHand(p, w, 'L'); openHand(p, w, 'R')
    lookAt(p, -0.85, w, -0.5)
  }
  const HB = devHold(HOLD13)
  const sp = person({ config: b.cfg, seed: 2911, faces: [[0, 'neutral'], [CROSS + 0.05, 'shocked'], [4.6, 'worried'], [6.2, 'neutral']], pose, loop: L13, height: b.h, frames: F13, redraw, holdT: HB, wide: 60 })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const clk = slideClock('S29T13', scene, HB, [sp])
  const g0 = new THREE.Color('#22C55E'), r0 = new THREE.Color('#FF3B30')
  return (t: number) => {
    const c = mod(clk.time(t), L13)
    sp.update(c, camera)
    const v = lev(c), on = alarmOn(c), bl = beat(c)
    ps.forEach((m, i) => {
      const k = mod(c / (L13 / 3) + i / ps.length, 1)
      m.position.set(TX + 0.06 * Math.sin(k * 9 + i), lerp(1.2, 2.36, k), lerp(-0.96, -0.62, k))
      m.scale.setScalar(0.4 + k * (0.5 + 0.6 * v))
      setOp(m, clamp01(0.12 + v) * 0.85 * Math.sin(Math.PI * k))
      m.quaternion.copy(camera.quaternion)
    })
    roof.forEach((m, i) => { m.position.set(TX + (i - 3) * 0.24 + 0.05 * Math.sin((TAU * c) / L13 + i), 2.32, -0.72); setOp(m, 0.42 * seg(v, 0.35, 0.9)); m.quaternion.copy(camera.quaternion) })
    led.emissive.copy(on > 0.5 ? r0 : g0)
    led.color.copy(led.emissive)
    led.emissiveIntensity = on > 0.5 ? 0.3 + 0.5 * bl : 0.5
    setOp(lh, on * bl)
    lh.quaternion.copy(camera.quaternion)
    ring(c, on, camera)
    const h = v * MH
    fill.scale.y = h; fill.position.y = MY + h / 2
    fillM.color.set(v > MARK ? '#F0503C' : '#8792AD')
  }
}
function setupT13Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#E6EFFF')
  setCam(camera, [0, 1.6, 5.3], [0, 1.28, -0.5], 31)
  lights(scene, [0, 1, -0.4], 1.8, 4)
  room(scene, { wall: '#D5E2FF', floor: tileFloor(), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 })
  /* the metric on a wall screen: it climbs to the dashed threshold */
  const SX = -0.62
  const paint = screen(scene, SX, 1.55, -1.28, 1.72, 1.02, (g, s) => {
    const H0 = 178
    rr(g, 0, 0, 300, H0, 8, '#111A3A')
    const y = H0 - 30 - MARK * (H0 - 60)
    graph(g, 0, H0, () => 0)
    g.strokeStyle = '#FF6A5A'; g.lineWidth = 5; g.setLineDash([14, 11])
    g.beginPath(); g.moveTo(30, y); g.lineTo(278, y); g.stroke(); g.setLineDash([])
    /* state 0..72: the loop time; the line follows the same level as the smoke */
    const n = Math.min(s, 50)
    const wob = (i: number) => 0.035 * Math.sin(i * 1.3) * (i > 2 ? 1 : 0)
    g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'
    let px = 0, py = 0
    for (let i = 0; i <= n; i++) { const v = lev((i / 50) * 5) + wob(i); const x = 32 + (i / 50) * 240, yy = H0 - 30 - v * (H0 - 60); if (i) { g.strokeStyle = v > MARK ? '#FF5A4A' : '#4ADE80'; g.beginPath(); g.moveTo(px, py); g.lineTo(x, yy); g.stroke() } px = x; py = yy }
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(px || 32, py || H0 - 50, 7, 0, TAU); g.fill()
  })
  const lamp = beacon(scene, [SX, 2.12, -1.2], 1.15)
  const ring = sound(scene, [SX, 2.3, -1.05], 0.22)
  /* a low cabinet of servers under the screen */
  const units = [-1.18, -0.62, -0.06].map((x) => {
    scene.add(box(0.52, 0.62, 0.42, mat('#26325C', { roughness: 0.45 }), [x, 0.31, -1.0], 0.03))
    return [0, 1].map((i) => { scene.add(flat(box(0.44, 0.23, 0.03, mat('#4A5D9C', { roughness: 0.4 }), [x, 0.18 + i * 0.27, -0.785], 0.012))); return [0, 1, 2].map((j) => { const m = glowM('#5BE39A', '#2A3868'); scene.add(flat(box(0.05, 0.05, 0.02, m, [x + 0.14 - j * 0.08, 0.18 + i * 0.27, -0.765], 0.006))); return m }) })
  }).flat()
  /* the engineer on call: the alarm turns their head */
  const b = body(who(CAST_PRESETS.kabir, { name: 'Engineer', outfit: { top: 'shirt', topColor: '#FC963C', bottom: 'trousers', bottomColor: '#2C3C81' } }), [0.98, 0, -0.3], 1.68)
  const CHIN: Arm = { s: 16, e: -120 }
  const pose = (p: Pose, c: number) => {
    const w = hold(c, CROSS + 0.12, CROSS + 0.5, 5.9, 6.4)
    setArms(p, mixArm(REST, CHIN, w), REST)
    pointHand(p, w, 'L')
    lookAt(p, -0.85, Math.max(0.55, w), -0.2)
  }
  const HB = devHold(HOLD13)
  const sp = person({ config: b.cfg, seed: 2912, faces: [[0, 'neutral'], [CROSS + 0.05, 'surprised'], [4.4, 'thinking'], [6.2, 'neutral']], pose, loop: L13, height: b.h, frames: F13, redraw, holdT: HB, wide: 60 })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const clk = slideClock('S29T13', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L13)
    sp.update(c, camera)
    paint(c < 5.8 ? Math.floor(c * 10) : Math.round(50 * (1 - seg(c, 5.8, 6.9))))
    lamp(alarmOn(c), beat(c), camera)
    ring(c, alarmOn(c), camera)
    units.forEach((u, i) => blink(u, c, L13, i))
  }
}

/* ================================================================== T15 · one daily target / one CPU line, through a week */
/* the same seven days on both cards: five quiet days under the line, then a busy weekend over it, flagged each time */
const L15 = 7.8
const F15 = 104
const HOLD15 = 6.0
const DAY = (i: number) => 0.3 + i * 0.7
const WEEK = [0.42, 0.47, 0.4, 0.46, 0.5, 0.84, 0.9]
const LINE15 = 0.64
const day15 = (c: number, i: number) => seg(c, DAY(i), DAY(i) + 0.5) * (1 - seg(c, 7.1, 7.5))
function weekBoard(scene: THREE.Scene, camera: THREE.Camera, x: number, y: number, z: number, w: number, h: number, frame: string, face: string, band: string) {
  scene.add(box(w + 0.12, h + 0.12, 0.07, mat(frame, { roughness: 0.5 }), [x, y, z], 0.03))
  scene.add(flat(box(w, h, 0.02, mat(face, { roughness: 0.85 }), [x, y, z + 0.04])))
  const y0 = y - h / 2 + 0.08, H0 = h - 0.16, sx = (w - 0.16) / 7
  const X = (i: number) => x + (i - 3) * sx
  scene.add(flat(box(sx * 2 - 0.02, h - 0.08, 0.012, mat(band, { roughness: 0.85 }), [X(5.5), y, z + 0.05], 0.004)))
  const bars = WEEK.map((_, i) => { const b = box(sx * 0.6, 1, 0.06, mat(i > 4 ? '#FFB066' : '#5B8CFF', { roughness: 0.4 }), [X(i), y0, z + 0.08]); scene.add(b); return b })
  for (let i = 0; i < 13; i++) scene.add(flat(box((w - 0.1) / 13 - 0.04, 0.026, 0.02, new THREE.MeshBasicMaterial({ color: '#F0503C', toneMapped: false }), [x - (w - 0.1) / 2 + ((i + 0.5) * (w - 0.1)) / 13, y0 + LINE15 * H0, z + 0.135])))
  const flags = [5, 6].map((i) => { const b = badge(warnTex(), 0.25); b.position.set(X(i), y0 + WEEK[i] * H0 * 0.42, z + 0.2); scene.add(b); return b })
  return (c: number) => {
    bars.forEach((b, i) => { const k = Math.max(0.004, WEEK[i] * H0 * day15(c, i)); b.visible = k > 0.01; b.scale.y = k; b.position.y = y0 + k / 2 })
    flags.forEach((b, i) => showBadge(b, c > 7 ? 1 - seg(c, 7.0, 7.3) : pop(c, DAY(5 + i) + 0.4) * (1 + 0.07 * Math.sin(c * 9)), camera))
  }
}
function setupT15Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#FFF1DC')
  setCam(camera, [0, 1.65, 5.5], [0, 1.24, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  room(scene, { wall: '#FBE6C8', floor: plankTex('#D9B98C', '#C4A06F', [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.6 })
  const paint = weekBoard(scene, camera, 0.12, 2.06, -1.32, 2.3, 0.86, '#A9713F', '#27584B', '#2F6B5B')
  /* shelves of goods behind the customers */
  for (const y of [0.42, 0.86, 1.3]) scene.add(box(2.15, 0.04, 0.26, mat('#C98F57', { roughness: 0.6 }), [0.62, y, -1.22], 0.008))
  const goods = ['#2D63FB', '#FF8A3D', '#14B8A6', '#F2B33D', '#E5484D', '#7C6CF0']
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const h = 0.16 + ((i * 7 + r * 3) % 4) * 0.035, x = -0.34 + i * 0.24, y = [0.0, 0.44, 0.88][r]; scene.add((i + r) % 3 ? box(0.15, h, 0.15, mat(goods[(i + r * 2) % 6], { roughness: 0.55 }), [x, y + h / 2, -1.2], 0.012) : cyl(0.065, 0.065, h, mat(goods[(i * 2 + r) % 6], { roughness: 0.5 }), [x, y + h / 2, -1.2])) }
  /* the counter and its till; the shopkeeper behind it */
  scene.add(box(0.95, 0.72, 0.42, mat('#4C78E8', { roughness: 0.5 }), [-1.25, 0.36, -0.1], 0.03))
  scene.add(box(1.02, 0.05, 0.48, mat('#FFFFFF', { roughness: 0.35 }), [-1.25, 0.745, -0.1], 0.015))
  scene.add(box(0.26, 0.15, 0.22, mat('#26325C', { roughness: 0.4 }), [-0.98, 0.845, -0.08], 0.02))
  const HB = devHold(HOLD15)
  const kb = body(who(CAST_PRESETS.riya, { name: 'Shopkeeper', outfit: { topColor: '#FFFFFF' } }), [-1.25, 0, -0.55], 1.5)
  const keeper = person({
    config: kb.cfg, dress: (k) => ({ ...k, top: <>{k.top}{APRON('#14A08F', '#0E7C6F')}</> }), seed: 2920,
    faces: [[0, 'neutral'], [1.4, 'happy'], [DAY(5) + 0.45, 'surprised'], [DAY(6) + 0.45, 'confused'], [7.1, 'neutral']],
    pose: (p, c) => { setArms(p, REST, REST); const w = hold(c, DAY(5) + 0.3, DAY(5) + 0.6, 7.0, 7.4); lookAt(p, 0.75, Math.max(0.5, w), lerp(0.1, -0.5, w)) },
    loop: L15, height: kb.h, frames: F15, redraw, holdT: HB,
  })
  keeper.object.position.copy(kb.root)
  scene.add(keeper.object)
  /* one customer on a weekday; at the weekend two more walk in */
  const IN = [-1, 2.9, 3.5], AT = [-0.28, 0.52, 1.26], OUT = [99, 6.3, 6.0]
  const cfg = [
    who(CAST_PRESETS.rohan, { name: 'Customer', outfit: { topColor: '#7FA6FF' } }),
    who(CAST_PRESETS.meera, { name: 'Customer', outfit: { topColor: '#E86A8A' } }),
    who(CAST_PRESETS.dev, { name: 'Customer', outfit: { topColor: '#F2B33D' } }),
  ]
  const xAt = (c: number, i: number) => (i === 0 ? { x: AT[0], walking: 0, dir: 1 } : c < OUT[i] ? walkX(c, IN[i], IN[i] + 1.1, 2.6, AT[i]) : walkX(c, OUT[i], OUT[i] + 1.2, AT[i], 2.7))
  const sps = cfg.map((q, i) => {
    const sp = person({
      config: q, dress: withTop(BAG(['#22304F', '#8C3B55', '#5B4A3A'][i], ['#5B8CFF', '#F6B7C8', '#C98F57'][i])), seed: 2921 + i,
      faces: [[0, 'neutral'], [2 + i * 0.4, 'happy'], [6.8, 'neutral']],
      pose: (p, c) => { const w = xAt(c, i); walkArms(p, c, w.walking); walkLegs(p, c, w.walking, w.dir); lookAt(p, -0.7, 1 - w.walking, 0) },
      loop: L15, height: [1.44, 1.36, 1.46][i], frames: F15, redraw, holdT: HB,
    })
    scene.add(sp.object)
    return sp
  })
  const clk = slideClock('S29T15', scene, HB, [keeper, ...sps])
  return (t: number) => {
    const c = mod(clk.time(t), L15)
    paint(c)
    keeper.update(c, camera)
    sps.forEach((sp, i) => { const w = xAt(c, i); sp.object.position.set(w.x, bob(w.walking, c), 0.05 + i * 0.05); sp.object.visible = i === 0 || (c > IN[i] && c < OUT[i] + 1.2); sp.update(c, camera) })
  }
}
function setupT15Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#E6EFFF')
  setCam(camera, [0, 1.65, 5.5], [0, 1.24, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  room(scene, { wall: '#D5E2FF', floor: tileFloor(), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 })
  const paint = weekBoard(scene, camera, 0.42, 2.02, -1.32, 2.1, 0.9, '#26325C', '#111A3A', '#1D2A58')
  /* the server, where the shopkeeper stands */
  const RX = -1.22
  const units = rack(scene, RX, -0.75, 0.86, 1.5, 5)
  const lamp = beacon(scene, [RX, 1.5, -0.6], 1.2)
  const ring = sound(scene, [RX, 1.7, -0.45], 0.22)
  /* the people using it, as their laptops: one on a weekday, all three at the weekend */
  scene.add(box(2.15, 0.06, 0.5, mat('#FFFFFF', { roughness: 0.4 }), [0.55, 0.66, -0.55], 0.015))
  for (const x of [-0.42, 1.52]) scene.add(box(0.06, 0.63, 0.42, mat('#9DB6EE'), [x, 0.32, -0.55], 0.01))
  const LX = [-0.12, 0.55, 1.22]
  const laps = LX.map((x, i) => {
    scene.add(box(0.46, 0.03, 0.3, mat('#C9D3E6', { roughness: 0.3, metalness: 0.2 }), [x, 0.705, -0.48], 0.01))
    const g = new THREE.Group()
    g.add(box(0.46, 0.32, 0.02, mat('#33427A', { roughness: 0.4 }), [0, 0.16, 0], 0.012))
    const pg = pageLive(i)
    g.add(picture(pg.tex, 0.42, 0.28, [0, 0.16, 0.013]))
    g.position.set(x, 0.715, -0.64)
    g.rotation.x = -0.2
    scene.add(g)
    return pg.paint
  })
  /* requests: along the floor cable into the server, more of them at the weekend */
  const curves = LX.map((x) => new THREE.CatmullRomCurve3([v3([x, 0.62, -0.25]), v3([x - 0.05, 0.2, 0.0]), v3([x - 0.3, 0.05, 0.12]), v3([lerp(x, RX, 0.6), 0.05, 0.1]), v3([RX + 0.25, 0.14, -0.35])]))
  curves.forEach((q) => scene.add(new THREE.Mesh(new THREE.TubeGeometry(q, 48, 0.02, 10), mat('#2D63FB', { roughness: 0.4 }))))
  const dm = [glowM(C.brand, '#5B8CFF'), glowM(C.orange, C.orange)]
  dm.forEach((m) => (m.emissiveIntensity = 0.8))
  const busy = (c: number, i: number) => (i === 0 ? 1 : seg(c, DAY(5) - 0.3 + i * 0.15, DAY(5) + 0.1 + i * 0.15) * (1 - seg(c, 6.7, 7.1)))
  const dots = curves.flatMap((q, i) => [0, 1, 2, 3].map((j) => { const s = sphere(0.055, dm[i ? 1 : 0], [0, 0, 0]); scene.add(s); return { s, q, i, j } }))
  const HB = devHold(HOLD15)
  const clk = slideClock('S29T15', scene, HB, [])
  return (t: number) => {
    const c = mod(clk.time(t), L15)
    paint(c)
    const we = hold(c, DAY(5), DAY(5) + 0.3, 6.8, 7.2)
    units.forEach((u, i) => { blink(u.leds, c, L15, i, i === 0 ? 1 : 0.25 + 0.95 * we); u.face.color.set('#4A5D9C').lerp(new THREE.Color('#6E8BE8'), we) })
    lamp(hold(c, DAY(5) + 0.4, DAY(5) + 0.5, 6.9, 7.1), 0.5 + 0.5 * Math.cos(c * TAU * 1.6), camera)
    ring(c, hold(c, DAY(5) + 0.4, DAY(5) + 0.5, 6.9, 7.1), camera)
    laps.forEach((f, i) => f(busy(c, i) > 0.5 ? 1 : 0))
    dots.forEach(({ s, q, i, j }) => { const k = mod((c * 6) / L15 + j / 4 + i * 0.09, 1); s.position.copy(q.getPointAt(k)); const o = busy(c, i) * (i === 0 && j % 2 ? we : 1) * Math.min(1, k * 8, (1 - k) * 8); s.visible = o > 0.02; s.scale.setScalar(Math.max(0.001, o)) })
  }
}
/** a laptop's page: dark while unused, a small web page while in use */
function pageLive(k: number) {
  return liveTex(210, 140, (g, s) => {
    rr(g, 0, 0, 210, 140, 8, s ? '#FFFFFF' : '#1C2747')
    if (!s) return
    rr(g, 0, 0, 210, 20, 8, '#DCE8FF')
    rr(g, 12, 30, 186, 50, 7, ['#5B8CFF', '#14B8A6', '#FF8A3D'][k])
    for (let i = 0; i < 3; i++) rr(g, 12 + i * 64, 90, 58, 36, 6, '#E3EBFB')
  })
}

/* ================================================================== T18 · a doctor's briefing / an LLM's summary */
/* 0.3 to 3.6 the pile is read (three charts, three bursts of log lines); 4.0 two lines appear for the people waiting */
const L18 = 8.4
const F18 = 126
const HOLD18 = 5.9
const SHEET = (i: number) => 0.35 + i * 1.1
const LINES18 = [4.2, 4.9]
const lines18 = (c: number) => (c > 7.6 ? 0 : LINES18.reduce((a, t0) => a + Math.round(12 * clamp01((c - t0) / 0.5)), 0))
const twoLines = (dark: boolean) => (g: CanvasRenderingContext2D, s: number) => {
  const H0 = 150
  rr(g, 0, 0, 300, H0, 8, dark ? '#111A3A' : '#FFFFFF')
  ;[0, 1].forEach((i) => {
    const k = clamp01((s - i * 12) / 12)
    if (k <= 0) return
    g.fillStyle = [C.orange, C.brand][i]
    g.beginPath(); g.arc(38, 50 + i * 50, 10, 0, TAU); g.fill()
    rr(g, 62, 42 + i * 50, Math.max(16, [200, 164][i] * k), 16, 8, dark ? '#DCE6FF' : '#33457C')
  })
}
const chartTex = () =>
  canvasTex(120, 156, (g) => {
    rr(g, 0, 0, 120, 156, 6, '#FFFFFF')
    rr(g, 0, 0, 120, 22, 6, '#2D63FB')
    g.strokeStyle = '#E5484D'; g.lineWidth = 4; g.lineJoin = 'round'
    g.beginPath(); g.moveTo(12, 62); g.lineTo(34, 62); g.lineTo(44, 40); g.lineTo(56, 82); g.lineTo(66, 62); g.lineTo(108, 62); g.stroke()
    for (let i = 0; i < 4; i++) rr(g, 12, 98 + i * 13, [92, 74, 86, 52][i], 6, 3, '#B9C9EE')
  })
function setupT18Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EAF6F6')
  setCam(camera, [0, 1.65, 5.5], [0, 1.24, -0.5], 32)
  lights(scene, [0, 1, 0], 1.8, 4)
  room(scene, { wall: '#D8EFEE', floor: tileTex('#F4FAFA', '#D5E8E8', 2, [6, 5]), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 })
  /* morning: a window with the sun, a green cross on the wall */
  scene.add(box(0.86, 0.72, 0.05, mat('#FFFFFF'), [-1.2, 2.1, -1.37], 0.02))
  scene.add(flat(box(0.76, 0.62, 0.02, new THREE.MeshBasicMaterial({ color: '#BFE3FF', toneMapped: false }), [-1.2, 2.1, -1.33])))
  scene.add(flat(sphere(0.12, new THREE.MeshBasicMaterial({ color: '#FFD25A', toneMapped: false }) as unknown as THREE.Material, [-1.05, 2.18, -1.33])))
  scene.add(flat(box(0.03, 0.62, 0.03, mat('#FFFFFF'), [-1.2, 2.1, -1.31])))
  const paint = screen(scene, 0.78, 2.04, -1.28, 1.5, 0.75, twoLines(false), '#9DB2C9')
  /* the doctor's table: the pile of the night's charts, and the pile already read */
  const TY = 0.76, TZ = 0.28
  scene.add(box(1.5, 0.05, 0.46, mat('#FFFFFF', { roughness: 0.4 }), [-0.78, TY - 0.025, TZ], 0.015))
  for (const x of [-1.46, -0.1]) scene.add(box(0.05, TY - 0.05, 0.4, mat('#8FB5C6'), [x, (TY - 0.05) / 2, TZ], 0.01))
  scene.add(box(1.36, 0.04, 0.36, mat('#CFE3EA'), [-0.78, 0.26, TZ], 0.01))
  const PA = -1.24, PB = -0.32
  const paper = [mat('#FFFFFF'), mat('#DCE6F7')]
  const pile = (x: number) => Array.from({ length: 9 }, (_, i) => { const m = box(0.26, 0.02, 0.3, paper[i % 2], [x + 0.012 * Math.sin(i * 5), TY + 0.012 + i * 0.022, TZ], 0.003); m.rotation.y = 0.1 * Math.sin(i * 3.3); scene.add(m); return m })
  const pa = pile(PA), pb = pile(PB)
  const cT = chartTex()
  const sheet = cardMesh(cT, 0.22, 0.286)
  scene.add(sheet)
  const b = body(who(CAST_PRESETS.riya, { name: 'Senior doctor', hair: { style: 'bun', color: 'grey' }, outfit: { top: 'blouse', topColor: '#F7F9FC', bottom: 'trousers', bottomColor: '#2E3A55', shoeColor: '#2A2A30' }, accessories: { glasses: 'round', earrings: true } }), [-0.78, 0, -0.12], 1.62)
  const wz = TZ - 0.06
  const LA = armAt(b, 'L', v3([PA + 0.08, TY + 0.2, wz]), camera, 'side'), LC = armAt(b, 'L', v3([-0.9, 0.95, wz]), camera, 'side')
  const RC = armAt(b, 'R', v3([-0.66, 0.95, wz]), camera, 'side'), RB = armAt(b, 'R', v3([PB - 0.08, TY + 0.18, wz]), camera, 'side')
  const TEAM: Arm = armAt(b, 'R', v3([-0.12, 1.36, -0.1]), camera, 'straight')
  /* one chart, u 0..1: left pile to the chest, read, chest to the right pile */
  const at = (c: number) => { const i = Math.min(2, Math.max(0, Math.floor((c - SHEET(0)) / 1.1))); return { i, u: (c - SHEET(i)) / 1.1 } }
  const arms = (c: number): [Arm, Arm] => {
    const { u } = at(c)
    if (c < SHEET(0)) return [mixArm(REST, LA, seg(c, 0, 0.32)), mixArm(REST, RC, seg(c, 0, 0.32))]
    if (c > SHEET(3)) { const k = hold(c, 3.75, 4.15, 7.3, 7.7); const d = seg(c, 3.65, 4.0); return [mixArm(LA, REST, d), mixArm(mixArm(RC, REST, d), TEAM, k)] }
    return [mixArm(LA, LC, hold(u, 0.0, 0.32, 0.62, 0.95)), mixArm(RC, RB, hold(u, 0.55, 0.82, 0.86, 1))]
  }
  const pose = (p: Pose, c: number) => {
    const [l, r] = arms(c)
    setArms(p, l, r)
    const work = hold(c, 0.05, 0.3, 3.6, 3.9), tell = hold(c, 3.8, 4.1, 7.4, 7.8)
    grip(p, 'L', work * 0.8); grip(p, 'R', work * 0.8); openHand(p, tell, 'R')
    lookAt(p, 0.0, work, 0.75)
    lookAt(p, 0.8, tell, 0)
  }
  const HB = devHold(HOLD18)
  const doc = person({ config: b.cfg, dress: doctorDress('#2BA3B8', true), seed: 2930, faces: [[0, 'neutral'], [0.4, 'thinking'], [3.8, 'happy'], [7.7, 'neutral']], pose, loop: L18, height: b.h, frames: F18, redraw, holdT: HB })
  doc.object.position.copy(b.root)
  scene.add(doc.object)
  const front = frontArms(scene, doc, b, camera, 'doctor', 0.55)
  /* the team, waiting for two lines */
  const team = ([['ananya', 0.62, 1.42, '#14A08F', false], ['kabir', 1.32, 1.5, '#5B8CFF', true]] as const).map(([who0, x, h, col, coat], i) => {
    const sp = person({
      config: who(CAST_PRESETS[who0], { name: 'Team', outfit: { top: 'tshirt', topColor: col, bottom: 'trousers', bottomColor: coat ? '#2C3C81' : '#0E7C6F' } }), dress: coat ? doctorDress('#5B8CFF', false) : undefined, seed: 2931 + i,
      faces: [[0, i ? 'worried' : 'neutral'], [4.3 + i * 0.2, 'surprised'], [5.3 + i * 0.2, 'happy'], [7.8, i ? 'worried' : 'neutral']],
      pose: (p, c) => { setArms(p, REST, REST); lookAt(p, -0.8, 1, 0); to(p, 'headNod', 0.2, hold(c, 5.4 + i * 0.25, 5.6 + i * 0.25, 5.7 + i * 0.25, 6.0 + i * 0.25)) },
      loop: L18, height: h, frames: F18, redraw, holdT: HB,
    })
    sp.object.position.set(x, 0, 0)
    scene.add(sp.object)
    return sp
  })
  const hl = new THREE.Vector3(), hr = new THREE.Vector3(), q = new THREE.Vector3()
  const clk = slideClock('S29T18', scene, HB, [doc, ...team])
  return (t: number) => {
    const c = mod(clk.time(t), L18)
    doc.update(c, camera)
    team.forEach((s) => s.update(c, camera))
    const f = frameT(c, L18, F18)
    const [l, r] = arms(f)
    front(c < 3.95 || c > 8.2 ? l : null, c < 3.95 || c > 8.2 ? r : null)
    const { i, u } = at(f)
    const on = f >= SHEET(0) && f < SHEET(3)
    handWorld('L', b.sh, l, b.h, b.root, camera, hl, 0.45); handWorld('R', b.sh, r, b.h, b.root, camera, hr, 0.45)
    hl.x += 0.11; hr.x -= 0.11
    q.copy(hl).lerp(hr, seg(u, 0.35, 0.6))
    q.y += 0.05
    sheet.visible = on && u > 0.02 && u < 0.86
    sheet.position.copy(q)
    sheet.rotation.x = -0.25
    const read = c < SHEET(0) ? 0 : c > SHEET(3) ? 3 : i + (u > 0.84 ? 1 : 0), taken = c < SHEET(0) ? 0 : c > SHEET(3) ? 3 : i + 1
    const back = seg(c, 7.6, 8.2)
    pa.forEach((m, k) => (m.visible = k < 9 - 3 * taken * (1 - Math.round(back))))
    pb.forEach((m, k) => (m.visible = k < 3 * read * (1 - Math.round(back))))
    paint(c > 7.6 ? 0 : lines18(c))
  }
}
function setupT18Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#DCE7FF')
  setCam(camera, [0, 1.65, 5.5], [0, 1.24, -0.5], 32)
  lights(scene, [0, 1, 0], 1.7, 4)
  room(scene, { wall: '#C6D6FB', floor: tileFloor(), trim: '#FFFFFF', wallZ: -1.4, glow: 0.5 })
  /* the night the logs come from */
  scene.add(box(0.86, 0.72, 0.05, mat('#FFFFFF'), [-1.2, 2.1, -1.37], 0.02))
  scene.add(flat(box(0.76, 0.62, 0.02, new THREE.MeshBasicMaterial({ color: '#1B2650', toneMapped: false }), [-1.2, 2.1, -1.33])))
  scene.add(flat(sphere(0.11, new THREE.MeshBasicMaterial({ color: '#FFF1C2', toneMapped: false }) as unknown as THREE.Material, [-1.04, 2.2, -1.33])))
  ;([[-1.45, 2.3], [-1.3, 2.02], [-1.42, 1.95], [-1.0, 1.95]] as const).forEach(([x, y]) => scene.add(flat(sphere(0.014, new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }) as unknown as THREE.Material, [x, y, -1.3]))))
  scene.add(flat(box(0.03, 0.62, 0.03, mat('#FFFFFF'), [-1.2, 2.1, -1.3])))
  const RX = -1.28
  const units = rack(scene, RX, -0.7, 0.66, 1.44, 5)
  /* the model: a glossy block with a spark on its face */
  const CX = -0.3, CY = 1.12, CZ = -0.35
  scene.add(cyl(0.24, 0.3, 0.62, mat('#33427A', { roughness: 0.4 }), [CX, 0.31, CZ], 40))
  scene.add(cyl(0.3, 0.3, 0.05, mat('#FFFFFF', { roughness: 0.3 }), [CX, 0.645, CZ], 40))
  const core = new THREE.Group()
  const coreM = new THREE.MeshStandardMaterial({ color: '#2D63FB', roughness: 0.18, metalness: 0.1, emissive: new THREE.Color('#2D63FB'), emissiveIntensity: 0.25 })
  core.add(box(0.56, 0.56, 0.56, coreM, [0, 0, 0], 0.13))
  const spark = canvasTex(128, 128, (g) => { g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(64, 10); g.quadraticCurveTo(70, 58, 118, 64); g.quadraticCurveTo(70, 70, 64, 118); g.quadraticCurveTo(58, 70, 10, 64); g.quadraticCurveTo(58, 58, 64, 10); g.fill() })
  const star = picture(spark, 0.36, 0.36, [0, 0, 0.292])
  core.add(star)
  core.position.set(CX, CY, CZ)
  scene.add(core)
  const glow = aura('91,140,255', 1.25)
  glow.position.set(CX, CY, CZ - 0.34)
  scene.add(glow)
  /* a night of log lines flying in, a few of them errors */
  const lineM = [mat('#5B7BE0', { roughness: 0.5 }), mat('#8FB2FF', { roughness: 0.5 }), mat(C.orange, { roughness: 0.5 })]
  const N = 21
  const logs = Array.from({ length: N }, (_, i) => { const m = flat(box(0.17 + ((i * 5) % 4) * 0.035, 0.032, 0.02, lineM[i % 7 === 3 ? 2 : i % 2], [0, 0, 0], 0.008)); scene.add(m); return m })
  const paint = screen(scene, 0.78, 2.04, -1.28, 1.5, 0.75, twoLines(true))
  /* the summary leaves as one page */
  const page = cardMesh(canvasTex(120, 90, (g) => { rr(g, 0, 0, 120, 90, 6, '#FFFFFF'); [0, 1].forEach((i) => { g.fillStyle = [C.orange, C.brand][i]; g.beginPath(); g.arc(20, 32 + i * 28, 6, 0, TAU); g.fill(); rr(g, 34, 27 + i * 28, [70, 56][i], 10, 5, '#33457C') }) }), 0.32, 0.24)
  scene.add(page)
  const way = new THREE.CatmullRomCurve3([v3([CX + 0.3, CY, CZ + 0.1]), v3([0.15, 1.5, -0.4]), v3([0.45, 1.85, -0.9]), v3([0.78, 2.04, -1.2])])
  const b = body(who(CAST_PRESETS.dev, { name: 'Engineer', outfit: { top: 'hoodie', topColor: '#FC963C' } }), [1.0, 0, 0], 1.5)
  const CHIN: Arm = { s: 16, e: -120 }
  const pose = (p: Pose, c: number) => {
    const w = hold(c, 0.4, 0.8, 3.8, 4.2)
    setArms(p, mixArm(REST, CHIN, w), REST)
    grip(p, 'L', w * 0.6)
    lookAt(p, -0.8, 1, lerp(0, -0.4, hold(c, 4.1, 4.4, 7.4, 7.8)))
    to(p, 'headNod', 0.2, hold(c, 5.6, 5.8, 5.9, 6.2))
  }
  const HB = devHold(HOLD18)
  const sp = person({ config: b.cfg, seed: 2935, faces: [[0, 'neutral'], [0.5, 'worried'], [4.2, 'surprised'], [5.2, 'happy'], [7.8, 'neutral']], pose, loop: L18, height: b.h, frames: F18, redraw, holdT: HB, wide: 60 })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  const clk = slideClock('S29T18', scene, HB, [sp])
  const A = v3([RX + 0.38, 0, -0.3])
  return (t: number) => {
    const c = mod(clk.time(t), L18)
    sp.update(c, camera)
    units.forEach((u, i) => blink(u.leds, c, L18, i))
    const work = hold(c, 0.4, 0.8, 3.7, 4.2)
    logs.forEach((m, i) => {
      const t0 = 0.3 + (i / N) * 2.7, k = (c - t0) / 0.85
      m.visible = k > 0 && k < 1
      const y0 = 0.3 + ((i * 7) % 10) * 0.115
      m.position.set(lerp(A.x, CX - 0.24, sm(k)), lerp(y0, CY + 0.12 * Math.sin(i * 2.4), sm(k)), lerp(A.z, CZ + 0.12, k))
      m.scale.setScalar(Math.max(0.001, Math.min(1, k * 6, (1 - k) * 3)))
    })
    coreM.emissiveIntensity = 0.25 + work * (0.3 + 0.2 * Math.sin(c * 11))
    setOp(glow, 0.25 + 0.5 * work)
    core.rotation.y = 0.16 * Math.sin((TAU * 2 * c) / L18)
    core.position.y = CY + 0.025 * Math.sin((TAU * 3 * c) / L18)
    const g = (c - 3.55) / 0.75
    page.visible = g > 0 && g < 1
    if (page.visible) { page.position.copy(way.getPointAt(sm(g))); page.scale.setScalar(Math.max(0.001, Math.min(1, g * 5) * lerp(1, 1.6, g))) }
    paint(lines18(c))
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
  T01Everyday: card('S29T01', setupT01Everyday, devHold(HOLD01)),
  T01Concept: card('S29T01', setupT01Concept, devHold(HOLD01)),
  T13Everyday: card('S29T13', setupT13Everyday, devHold(HOLD13)),
  T13Concept: card('S29T13', setupT13Concept, devHold(HOLD13)),
  T15Everyday: card('S29T15', setupT15Everyday, devHold(HOLD15)),
  T15Concept: card('S29T15', setupT15Concept, devHold(HOLD15)),
  T18Everyday: card('S29T18', setupT18Everyday, devHold(HOLD18)),
  T18Concept: card('S29T18', setupT18Concept, devHold(HOLD18)),
}
