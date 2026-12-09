import { useEffect, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CAST_SOFT, castSprite, ThreeStage, mat, mesh, CAST_IDLE, CAST_PRESETS, castClip, type CharacterConfig, type Pose, type StageKit, type Timeline, type Update } from '@/engine/three-stage'
import { buildSkin } from '@/decks/figures/cast/skins/config'
import type { Skin } from '@/decks/figures/cast/skins/types'
import { useHeld } from '@/engine/figkit'
import ec2Mark from '../images/aws-ec2.svg'
import azureVmMark from '../images/azure-virtual-machine.svg'
import gceMark from '../images/gcp-compute-engine.svg'
import eksMark from '../images/aws-eks.svg'
import aksMark from '../images/azure-kubernetes-services.svg'
import gkeMark from '../images/gcp-google-kubernetes-engine.svg'

/**
 * BUILDER H · SESSION 27 (Multi-Cloud Deployment) ANALOGIES, real-time 3D on the engine's `@/engine/three-stage`,
 * built the way Session 26's h.tsx is (its helpers are copied below unchanged: maths, textures, the IK hands, the slide
 * clock, the forearms-in-front overlay, the walk): a perspective camera on a real place, Character Lab people from
 * `castSprite` (`adaptive` frames, role clothing by `dress`, no idle breathing), expressions keyed to the action, NO
 * TEXT on either card, ONE wall-clock loop per slide shared by both cards beat for beat (`slideClock`), every loop
 * ending in the state it starts in and restarting within 0.3 s, held frames (`?still`, thumbnails) at the telling
 * moment. A hand on a held thing (a card, a SIM) is drawn IN FRONT of it (standing correction 18: `frontArms`).
 * Official marks (EC2, Virtual Machines, Compute Engine; EKS, AKS, GKE) sit on white tiles. Dev only:
 * `?ht=<seconds>` with `?still` holds a chosen loop time.
 *
 *   SLIDE 7  · T01-AN  one document on a laptop, a tablet and a phone / one workload on three clouds (7.5 s)
 *   SLIDE 13 · T04-AN  one gym card at two gates and a locker row / one badge at three resource doors (9 s)
 *   SLIDE 19 · T07-AN  one SIM in three phones / one container image in three clusters (9 s)
 *
 * Each slide's TR sentence and beat table is with its scenes below.
 */
/*HEADER*/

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
/** an angular speed near `w` rad/s that turns a whole number of times in an `L`-second loop, so a bob, a pulse or a
 *  gear on it is where it started when the loop restarts (review round 1, 2026-12-07: they jumped at every restart) */
const wl = (w: number, L: number) => (Math.max(1, Math.round((w * L) / TAU)) * TAU) / L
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
/** an official mark on a white rounded tile (the mark itself never moves) */
const markCache = new Map<string, THREE.CanvasTexture>()
function markTex(url: string, redraw: () => void, px = 384): THREE.CanvasTexture {
  const key = url + px
  const hit = markCache.get(key)
  if (hit && (hit.userData as { ok?: boolean }).ok) return hit
  const c = document.createElement('canvas')
  c.width = c.height = px
  const g0 = c.getContext('2d')!
  g0.fillStyle = '#FFFFFF'
  g0.beginPath()
  g0.roundRect(0, 0, px, px, px * 0.18)
  g0.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  const img = new Image()
  img.onload = () => {
    const pad = px * 0.13
    const r = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1
    const s = px - 2 * pad
    const dw = r >= 1 ? s : s * r
    const dh = r >= 1 ? s / r : s
    g0.drawImage(img, (px - dw) / 2, (px - dh) / 2, dw, dh)
    t.needsUpdate = true
    ;(t.userData as { ok?: boolean }).ok = true
    redraw()
  }
  img.src = url
  markCache.set(key, t)
  return t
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
/** a dotted path from a to b (rising by `lift` in the middle, or bowing by a vector) that fills in as k goes 0 -> 1 */
function dotArc(scene: THREE.Scene, a: THREE.Vector3, b: THREE.Vector3, lift: number | THREE.Vector3, color: string, n = 9, r = 0.016) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false })
  const geo = new THREE.SphereGeometry(r, 10, 8)
  const pts: THREE.Mesh[] = []
  const at = (k: number, out: THREE.Vector3) => {
    out.lerpVectors(a, b, k)
    if (typeof lift === 'number') out.y += Math.sin(k * Math.PI) * lift
    else out.addScaledVector(lift, Math.sin(k * Math.PI))
    return out
  }
  for (let i = 1; i < n; i++) {
    const d = new THREE.Mesh(geo, m)
    at(i / n, d.position)
    d.visible = false
    scene.add(d)
    pts.push(d)
  }
  return {
    at,
    m,
    set: (k: number, o: number) => {
      m.opacity = o
      pts.forEach((d, i) => (d.visible = o > 0.01 && (i + 1) / n <= k + 1e-6))
    },
  }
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
/* every person: frames built at the size they are drawn on this screen (`adaptive`, crisp at 4K), no idle breathing */
function person(o: { config: CharacterConfig; dress?: (s: Skin) => Skin; seed: number; faces: [number, string][]; pose: (p: Pose, c: number) => void; loop: number; height: number; frames: number; redraw: () => void; holdT: number }): Sprite {
  /* no blink in the half second around the held moment, so a ?still frame never shows closed eyes */
  const quiet = (c: number) => Math.abs(c - o.holdT) < 0.35
  return castSprite({
    config: o.config,
    dress: o.dress,
    loop: o.loop,
    frames: o.frames,
    height: o.height,
    wide: 40,
    adaptive: true,
    shadow: 0.2,
    onReady: o.redraw,
    timeline: (c) => ({ seed: o.seed, idle: { ...CAST_IDLE, saccades: false, sway: false, breath: false, blink: !quiet(c) }, life: 0, ...faceAt(c, o.faces, o.loop) }),
    pose: o.pose,
  })
}

/* role clothing, rig body frame 400 x 600 */
/** a staff ID on a lanyard (invigilators, the receptionist) */
const LANYARD = (strap: string) => (
  <g data-part="lanyard">
    <path d="M 186 206 L 196 290 M 214 206 L 204 290" stroke={strap} strokeWidth={4} fill="none" strokeLinecap="round" />
    <rect x={184} y={288} width={32} height={40} rx={4} fill="#FFFFFF" stroke={strap} strokeWidth={2.5} />
    <circle cx={200} cy={302} r={6} fill={strap} opacity={0.65} />
    <rect x={190} y={312} width={20} height={4} rx={2} fill={strap} opacity={0.55} />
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
const setArms = (p: Pose, l: Arm, r: Arm) => {
  p.shoulderL = l.s
  p.elbowL = l.e
  p.shoulderR = r.s
  p.elbowR = r.e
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
/** a table: top + four legs */
function table(scene: THREE.Scene, x: number, z: number, w: number, d: number, h: number, top: string, leg: string) {
  scene.add(box(w, 0.045, d, mat(top, { roughness: 0.45 }), [x, h - 0.022, z], 0.012))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) scene.add(box(0.04, h - 0.045, 0.04, mat(leg, { roughness: 0.55 }), [x + sx * (w / 2 - 0.05), (h - 0.045) / 2, z + sz * (d / 2 - 0.05)]))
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
type ArmMode = 'low' | 'out' | 'straight'
/** the arm that puts this hand on world point k: 'low' the lower elbow, 'out' the elbow out at the side, 'straight' the
 *  least bend (a reach) */
function armAt(b: Body, side: 'L' | 'R', k: THREE.Vector3, camera: THREE.Camera, mode: ArmMode = 'low', twist = 0): Arm {
  const p = worldToRig(k, b.root, b.h, camera)
  const q = { x: p.x - twist, y: p.y }
  const a = ik2(side, b.sh, q, false)
  const d = ik2(side, b.sh, q, true)
  if (mode === 'low') return Math.cos(a.s * DEG) >= Math.cos(d.s * DEG) ? a : d
  if (mode === 'out') return Math.sin(a.s * DEG) >= Math.sin(d.s * DEG) ? a : d
  return Math.abs(a.e) <= Math.abs(d.e) ? a : d
}

/**
 * The forearms and hands of `sp` drawn again `d` metres nearer the camera (in front of a prop). Call the returned
 * function every frame with the arms of the frame the sprite is showing; `null` hides that arm's copy.
 */
/** `o.whole`: keep EVERY drawn pixel within `o.hand` rig px of the hand (no skin test) and a forearm `o.fore` wide; for a
 *  hand held flat against a turned prop, where the skin test dropped the knuckle shading and the wrist (S26 slide 16, round 6) */
function frontArms(scene: THREE.Scene, sp: Sprite, b: Body, camera: THREE.Camera, key: string, d: number, o: { whole?: boolean; hand?: number; fore?: number; all?: boolean } = {}) {
  const plane = (sp as unknown as { plane: THREE.Mesh }).plane
  const planeM = plane.material as THREE.MeshBasicMaterial
  const fore = { value: [new THREE.Vector4(), new THREE.Vector4()] }
  const hands = { value: [new THREE.Vector3(), new THREE.Vector3()] }
  const upper = { value: [new THREE.Vector4(), new THREE.Vector4()] }
  /* the engine's soft, premultiplied edge (review round 2, 2026-12-07: the frame is uploaded premultiplied) */
  const frontM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, ...CAST_SOFT })
  frontM.map = planeM.map
  frontM.onBeforeCompile = (shd) => {
    shd.uniforms.uFore = fore
    shd.uniforms.uHand = hands
    shd.uniforms.uUpper = upper
    shd.vertexShader = shd.vertexShader.replace('void main() {', 'varying vec2 vPlaneUv;\nvoid main() {\n  vPlaneUv = uv;')
    shd.fragmentShader = shd.fragmentShader
      .replace('void main() {', 'uniform vec4 uFore[2];\nuniform vec4 uUpper[2];\nuniform vec3 uHand[2];\nvarying vec2 vPlaneUv;\nvoid main() {')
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
            if (length(pa - ba * u) < ${(o.fore ?? 12.5).toFixed(1)}) keep = true;
            if (${o.whole ? 'true' : 'skin'} && distance(r, uHand[i].xy) < uHand[i].z) keep = true;
            ${o.whole ? `vec2 qa = r - uUpper[i].xy; vec2 qb = uUpper[i].zw - uUpper[i].xy; float v = clamp(dot(qa, qb) / max(dot(qb, qb), 1.0), 0.0, 1.0); if (length(qa - qb * v) < ${(o.fore ?? 12.5).toFixed(1)}) keep = true;` : ''}
          }
          ${o.all ? 'keep = true; // the whole figure (o.all)' : ''}
          if (!keep) discard;
        }`,
      )
  }
  frontM.customProgramCacheKey = () => 's27h-front-' + key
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
      upper.value[i].set(-999, -999, -999, -999)
      return
    }
    const e = elbowAt(side, b.sh, a, twist)
    const h = handAt(side, b.sh, a, twist)
    fore.value[i].set(e.x, e.y, h.x, h.y)
    hands.value[i].set(h.x, h.y, o.hand ?? 34)
    /* the upper arm, shoulder to elbow (used with o.whole): elbowAt's shoulder */
    const sg = side === 'L' ? -1 : 1
    upper.value[i].set(200 + sg * (b.sh - 6) + twist, 205, e.x, e.y)
  }
  /* `fade` (0..1): the copy faded in, colour and alpha together (the frame is premultiplied) and its alpha cut-off with
     them, so the hand is drawn over a held prop only once it is clear of everything nearer the camera (T07) */
  return (armL: Arm | null, armR: Arm | null, twist = 0, fade = 1) => {
    if (frontM.map !== planeM.map) frontM.map = planeM.map
    frontM.color.setScalar(fade)
    frontM.opacity = fade
    frontM.alphaTest = Math.max(0.002, CAST_SOFT.alphaTest * fade)
    set(0, 'L', armL, twist)
    set(1, 'R', armR, twist)
    plane.updateWorldMatrix(true, false)
    camera.getWorldPosition(camW)
    const dist = camW.distanceTo(b.root.clone().setY(b.h * 0.55))
    const k = 1 - d / dist
    scaleAbout.makeTranslation(camW.x, camW.y, camW.z).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-camW.x, -camW.y, -camW.z))
    front.matrix.copy(scaleAbout).multiply(plane.matrixWorld)
    front.matrixWorldNeedsUpdate = true
    front.visible = plane.visible && fade > 0.003
  }
}
/** a hand closed round something held (a brick) */
function grip(p: Pose, side: 'L' | 'R', w: number) {
  for (const k of [1, 2, 3, 4]) to(p, `f${side}${k}` as keyof Pose, 0.82, w)
  to(p, `t${side}` as keyof Pose, 0.65, w)
  to(p, `spread${side}` as keyof Pose, 0.1, w)
  to(p, `palm${side}` as keyof Pose, 0.15, w)
}
/** which way the camera sees a sprite at root (its plane's yaw) */
const yawTo = (root: THREE.Vector3, camera: THREE.Camera) => Math.atan2(camera.position.x - root.x, camera.position.z - root.z)
/** place a held prop at the hand the sprite is drawing, in the sprite's plane, turned by `roll` in that plane */
function holdProp(o: THREE.Object3D, side: 'L' | 'R', b: Body, arm: Arm, camera: THREE.Camera, near: number, roll: number, out: THREE.Vector3, z?: number) {
  handWorld(side, b.sh, arm, b.h, b.root, camera, out, near)
  /* seen at the hand, but at the depth of the thing it works on (the pan, the plate), so its far end lands there */
  if (z !== undefined) {
    const cam = camera.position
    const k = (z - cam.z) / (out.z - cam.z)
    out.set(cam.x + (out.x - cam.x) * k, cam.y + (out.y - cam.y) * k, z)
  }
  o.position.copy(out)
  o.rotation.set(0, 0, 0)
  o.rotateY(yawTo(b.root, camera))
  o.rotateZ(roll)
}

/** a walk between keyed places: keys [time, x, z][]; returns the place at c and how much the person is walking */
function walkPath(keys: [number, number, number][]) {
  return (c: number, out: THREE.Vector3) => {
    let w = 0
    out.set(keys[0][1], 0, keys[0][2])
    for (let i = 1; i < keys.length; i++) {
      const [t0, x0, z0] = keys[i - 1]
      const [t1, x1, z1] = keys[i]
      if (c >= t1) {
        out.set(x1, 0, z1)
        continue
      }
      if (c > t0) {
        const k = (c - t0) / (t1 - t0)
        out.set(lerp(x0, x1, k), 0, lerp(z0, z1, k))
        if (Math.hypot(x1 - x0, z1 - z0) > 0.01) w = Math.min(1, Math.min(c - t0, t1 - c) / 0.18)
      }
      break
    }
    return w
  }
}
/** the walking legs and arm swing of a person on the move (dir: +1 to the right, -1 to the left) */
function walking(p: Pose, c: number, w: number, dir: number) {
  if (w <= 0) return
  walkLegs(p, c, w, dir)
  p.shoulderL = lerp(p.shoulderL, 5 + swing(c, 1), w)
  p.shoulderR = lerp(p.shoulderR, 5 - swing(c, 1), w)
}

/* ================================================================== S27 shared: screens, pages, clouds, marks */

/** the document every device opens (one page, the same everywhere): a blue title band, a picture, lines as bars */
function drawPage(g: CanvasRenderingContext2D, w: number, h: number) {
  rr(g, 0, 0, w, h, 6, '#FFFFFF')
  rr(g, 0, 0, w, h * 0.16, 6, C.brand)
  g.fillRect(0, h * 0.1, w, h * 0.06)
  rr(g, w * 0.1, h * 0.05, w * 0.5, h * 0.05, 3, '#FFFFFF')
  /* the picture: a sky, a sun and two hills */
  rr(g, w * 0.1, h * 0.22, w * 0.8, h * 0.3, 5, '#DCE8FF')
  g.fillStyle = C.gold
  g.beginPath()
  g.arc(w * 0.72, h * 0.3, h * 0.045, 0, TAU)
  g.fill()
  g.fillStyle = '#5B88FF'
  g.beginPath()
  g.moveTo(w * 0.1, h * 0.52)
  g.lineTo(w * 0.38, h * 0.31)
  g.lineTo(w * 0.62, h * 0.52)
  g.fill()
  g.fillStyle = C.brandDark
  g.beginPath()
  g.moveTo(w * 0.42, h * 0.52)
  g.lineTo(w * 0.62, h * 0.38)
  g.lineTo(w * 0.9, h * 0.52)
  g.fill()
  /* the text, as bars */
  const rows = [0.62, 0.69, 0.76, 0.83, 0.9]
  rows.forEach((y, k) => rr(g, w * 0.1, h * y, w * (k === 4 ? 0.48 : k % 2 ? 0.72 : 0.8), h * 0.035, 2, '#9FB0CC'))
}
const pageTex = () => canvasTex(120, 160, (g) => drawPage(g, 120, 160))
/** a home screen: a soft wallpaper and a few app dots (the device before the file opens) */
const homeTex = (w: number, h: number, tone: string) =>
  canvasTex(w, h, (g) => {
    const gr = g.createLinearGradient(0, 0, w, h)
    gr.addColorStop(0, tone)
    gr.addColorStop(1, '#1F2E63')
    g.fillStyle = gr
    g.fillRect(0, 0, w, h)
    const n = w > h ? 6 : 4
    const s = Math.min(w, h) / (n + 3)
    const cols = ['#7FA4FF', '#F2B33D', '#5EDB8E', '#FFFFFF', '#14B8A6', '#E4578F']
    for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) rr(g, s * 1.2 + k * s * 1.4, s * 1.2 + r * s * 1.5, s * 0.8, s * 0.8, s * 0.22, cols[(k + r * 2) % cols.length])
  })
/** a document viewer behind the page (a grey panel), so a wide screen shows the same upright page */
const viewerTex = () => canvasTex(32, 32, (g) => rr(g, 0, 0, 32, 32, 2, '#E3E8F1'))

/** a device's screen: home picture, viewer and the page laid over it; `open(k)` 0 home .. 1 the page */
function screenStack(parent: THREE.Object3D, sw: number, sh: number, home: THREE.Texture, page: THREE.Texture) {
  parent.add(picture(home, sw, sh, [0, 0, 0], { transparent: false }))
  const view = picture(viewerTex(), sw, sh, [0, 0, 0.002], { opacity: 0 })
  parent.add(view)
  /* the page: upright 3:4, as large as the screen allows */
  const ph = Math.min(sh * 0.92, (sw * 0.92) / 0.75)
  const pw = ph * 0.75
  const pg = picture(page, pw, ph, [0, 0, 0.004], { opacity: 0 })
  parent.add(pg)
  return (k: number) => {
    setOp(view, k)
    setOp(pg, Math.min(1, k * 1.6))
    pg.scale.setScalar(Math.max(0.001, lerp(0.18, 1, sm(k))))
    pg.visible = view.visible = k > 0.005
  }
}

/** a document file: a page with a folded corner, a thin white back (the same page the screens show) */
function docFile(s = 0.14) {
  const g = new THREE.Group()
  const cut = canvasTex(60, 80, (q) => {
    q.save()
    q.beginPath()
    q.moveTo(0, 0)
    q.lineTo(42, 0)
    q.lineTo(60, 18)
    q.lineTo(60, 80)
    q.lineTo(0, 80)
    q.closePath()
    q.clip()
    drawPage(q, 60, 80)
    q.restore()
    q.fillStyle = '#C9D5EC'
    q.beginPath()
    q.moveTo(42, 0)
    q.lineTo(42, 18)
    q.lineTo(60, 18)
    q.closePath()
    q.fill()
  })
  const face = picture(cut, s * 0.75, s, [0, 0, 0.002], { side: THREE.DoubleSide })
  const back = picture(canvasTex(60, 80, (q) => rr(q, 0, 0, 60, 80, 4, '#EEF3FB')), s * 0.75 * 0.98, s * 0.98, [0, 0, -0.002], { side: THREE.DoubleSide })
  g.add(back, face)
  g.traverse((n) => (n.renderOrder = 6))
  return g
}

/** a puffy cloud of spheres, flattened underneath */
function cloudPuff(color: string, scale = 1) {
  const g = new THREE.Group()
  const m = mat(color, { roughness: 0.8, emissive: new THREE.Color(color), emissiveIntensity: 0.42 })
  const puffs: [number, number, number, number][] = [[0, 0.08, 0, 0.3], [-0.3, 0, 0.02, 0.22], [0.3, 0.01, 0.01, 0.24], [-0.15, 0.17, -0.04, 0.2], [0.16, 0.18, -0.03, 0.22], [-0.48, -0.06, 0.04, 0.15], [0.5, -0.05, 0.03, 0.16]]
  for (const [x, y, z, r] of puffs) {
    const s = sphere(r, m, [x * scale, y * scale, z * scale])
    s.scale.setScalar(scale)
    s.scale.y = scale * 0.82
    g.add(s)
  }
  return g
}

/** an official mark on a white rounded tile, standing (the tile is a thin box, the mark a plane on its face) */
function markTile(url: string, redraw: () => void, s: number) {
  const g = new THREE.Group()
  g.add(box(s, s, 0.02, mat('#FFFFFF', { roughness: 0.35 }), [0, 0, 0], s * 0.16))
  g.add(picture(markTex(url, redraw), s * 0.94, s * 0.94, [0, 0, 0.0115], { transparent: true }))
  return g
}

/* ================================================================== T01 · one document, three devices / one workload, three clouds */

/*
 * SLIDE 7 · T01-AN (TR 1): "A document saved in a standard format like PDF can be opened using different applications.
 * Similarly, a workload built using open standards can be moved between cloud providers with less rework."
 *
 *   everyday: a study desk                           concept: three cloud platforms
 *   left       a laptop, the document open on it     the AWS cloud (EC2 mark), the workload running on it
 *   middle     a tablet on a stand                    the Azure cloud (Virtual Machines mark)
 *   right      a phone on a stand; the owner stands   the Google Cloud cloud (Compute Engine mark)
 *              behind the desk and watches
 *   0.30-0.65  the file lifts out of the laptop       a copy of the workload lifts off the AWS cloud
 *   0.65-1.55  it flies to the tablet (a dot trail)   it flies to the Azure cloud (a dot trail)
 *   1.55-1.90  the tablet opens the same page         it is set down there and starts running
 *   2.50-2.85  the file lifts out of the laptop again a second copy lifts off the AWS cloud
 *   2.85-3.85  it flies to the phone                  it flies to the Google Cloud cloud
 *   3.85-4.20  the phone opens the same page          it is set down and starts running
 *   4.20-6.60  three devices, one page (held 5.4)     three clouds, one workload running on each
 *   6.60-7.25  tablet and phone go back home          the two copies fade from the Azure and Google clouds
 *   7.25-7.50  the start again (0.25 s)
 */
const L01 = 7.5
const F01 = 90
const HOLD01 = 5.4
const B01 = { out: [[0.3, 0.65], [2.5, 2.85]], fly: [[0.65, 1.55], [2.85, 3.85]], land: [[1.55, 1.9], [3.85, 4.2]], close: [6.6, 7.25] } as const
/** a copy's travel at c: 0 before it leaves, 0..1 lifting, 1..2 flying, 2..3 landing, then 3 (arrived) until the close */
const trip01 = (c: number, k: 0 | 1) => {
  const o = B01.out[k]
  const f = B01.fly[k]
  const l = B01.land[k]
  if (c < o[0]) return 0
  if (c < o[1]) return (c - o[0]) / (o[1] - o[0])
  if (c < f[1]) return 1 + (c - f[0]) / (f[1] - f[0])
  if (c < l[1]) return 2 + (c - l[0]) / (l[1] - l[0])
  return 3
}
/** how open / how running a target is at c (0 before its copy lands, 1 after, 0 again after the close) */
const on01 = (c: number, k: 0 | 1) => seg(c, B01.land[k][0] + 0.12, B01.land[k][1] + 0.05) * (1 - seg(c, B01.close[0], B01.close[1]))
/** the trail of a trip: drawn as the copy flies, then fading */
const trail01 = (c: number, k: 0 | 1) => {
  const f = B01.fly[k]
  return { fill: seg(c, f[0], f[1]), op: (c < f[0] ? 0 : 1) * (1 - seg(c, B01.land[k][1], B01.land[k][1] + 0.7)) }
}

const DESK01 = { x: 0.0, z: -0.05, w: 1.75, d: 0.62, h: 0.74 }
const DEV01 = { lap: -0.36, tab: 0.05, ph: 0.34 }
function setupT01Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EAF1FB')
  setCam(camera, [0.1, 1.45, 3.2], [0.1, 1.06, -0.2], 22)
  lights(scene, [0, 1.0, -0.3], 2.0, 4)
  room(scene, { wall: '#EEF2FA', floor: plankTex('#D9BE98', '#C4A47C', [6, 5]), trim: '#C9D3E6', wallZ: -1.3, glow: 0.4 })
  /* a window and a shelf on the wall: a study */
  const win = new THREE.Group()
  win.add(box(0.9, 0.7, 0.04, mat('#FFFFFF', { roughness: 0.5 }), [0, 0, 0], 0.01))
  win.add(picture(canvasTex(90, 70, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 70)
    gr.addColorStop(0, '#BFD6FF')
    gr.addColorStop(1, '#E8F1FF')
    g.fillStyle = gr
    g.fillRect(0, 0, 90, 70)
    g.fillStyle = '#FFFFFF'
    g.fillRect(43, 0, 4, 70)
    g.fillRect(0, 33, 90, 4)
  }), 0.82, 0.62, [0, 0, 0.022], { transparent: false }))
  win.position.set(-0.55, 1.62, -1.26)
  scene.add(win)
  scene.add(box(0.7, 0.03, 0.18, mat('#C49A6C', { roughness: 0.6 }), [0.62, 1.55, -1.2], 0.008))
  const bookCols = ['#2D63FB', '#F2B33D', '#14B8A6', '#E4578F', '#1F2E63']
  bookCols.forEach((col, k) => scene.add(box(0.05, 0.2 + (k % 2) * 0.04, 0.14, mat(col, { roughness: 0.6 }), [0.38 + k * 0.065, 1.665 + (k % 2) * 0.02, -1.2], 0.006)))
  scene.add(flat(cyl(0.11, 0.09, 0.18, mat('#F4F7FD', { roughness: 0.5 }), [0.92, 1.655, -1.2], 18)))
  for (let k = 0; k < 5; k++) scene.add(flat(sphere(0.07, mat('#3E9B4F', { roughness: 0.6 }), [0.92 + Math.cos(k * 1.3) * 0.06, 1.8 + (k % 2) * 0.05, -1.2 + Math.sin(k * 1.3) * 0.05])))
  /* the desk */
  table(scene, DESK01.x, DESK01.z, DESK01.w, DESK01.d, DESK01.h, '#FFFFFF', '#8E98AA')
  /* the desk's front panel (her legs are behind it) */
  const panel = box(DESK01.w - 0.06, 0.36, 0.02, mat('#FFFFFF', { roughness: 0.7, emissive: new THREE.Color('#EEF3FB'), emissiveIntensity: 0.55 }), [DESK01.x, DESK01.h - 0.23, DESK01.z + DESK01.d / 2 - 0.06], 0.006)
  panel.receiveShadow = false
  scene.add(panel)
  const top = DESK01.h
  const page = pageTex()
  /* the laptop: base, keyboard, the lid leaning back a little */
  const lap = new THREE.Group()
  const shell = mat('#C9D1DE', { metalness: 0.4, roughness: 0.35 })
  lap.add(box(0.46, 0.018, 0.3, shell, [0, 0.009, 0], 0.006))
  lap.add(flat(box(0.38, 0.003, 0.15, mat('#5C6678', { roughness: 0.6 }), [0, 0.019, 0.04])))
  const lid = new THREE.Group()
  lid.add(box(0.46, 0.3, 0.014, shell, [0, 0.15, 0], 0.006))
  const lapScr = new THREE.Group()
  lapScr.position.set(0, 0.152, 0.0085)
  lid.add(lapScr)
  lid.position.set(0, 0.018, -0.14)
  lid.rotation.x = -0.16
  lap.add(lid)
  lap.position.set(DEV01.lap, top, DESK01.z + 0.02)
  scene.add(lap)
  const lapOpen = screenStack(lapScr, 0.42, 0.26, homeTex(168, 104, '#3B6FF0'), page)
  /* the tablet and the phone, each on a small stand, leaning back */
  const onStand = (x: number, bw: number, bh: number, body: string, scrTone: string, r: number) => {
    const g = new THREE.Group()
    const stand = mat('#5C6678', { roughness: 0.5 })
    g.add(box(bw * 0.7, 0.012, 0.12, stand, [0, 0.006, -0.01], 0.004))
    g.add(box(bw * 0.5, bh * 0.55, 0.01, stand, [0, bh * 0.26, -0.07], 0.003).rotateX(-0.35))
    const dev = new THREE.Group()
    dev.add(box(bw, bh, 0.012, mat(body, { roughness: 0.3, metalness: 0.2 }), [0, 0, 0], r))
    const scr = new THREE.Group()
    scr.position.set(0, 0, 0.0075)
    dev.add(scr)
    dev.position.set(0, bh / 2 + 0.03, -0.02)
    dev.rotation.x = -0.2
    g.add(dev)
    g.position.set(x, top, DESK01.z + 0.04)
    scene.add(g)
    const sw = bw - 0.022
    const sh = bh - 0.03
    const open = screenStack(scr, sw, sh, homeTex(Math.round(sw * 400), Math.round(sh * 400), scrTone), page)
    return { scr, open }
  }
  const tab = onStand(DEV01.tab, 0.26, 0.34, '#2C3545', '#14B8A6', 0.016)
  const ph = onStand(DEV01.ph, 0.11, 0.21, '#1F2E63', '#8B5CF6', 0.014)
  /* a mug and a notebook on the desk */
  scene.add(flat(cyl(0.035, 0.032, 0.09, mat('#FF8A3D', { roughness: 0.5 }), [DEV01.ph + 0.2, top + 0.045, DESK01.z + 0.12], 18)))
  scene.add(box(0.16, 0.012, 0.22, mat('#2D63FB', { roughness: 0.6 }), [DEV01.lap - 0.38, top + 0.006, DESK01.z + 0.12], 0.004).rotateY(0.25))

  /* the screens' centres in the world, for the file's flight */
  scene.updateMatrixWorld(true)
  const lapC = lapScr.localToWorld(new THREE.Vector3(0, 0, 0.03))
  const tabC = tab.scr.localToWorld(new THREE.Vector3(0, 0, 0.03))
  const phC = ph.scr.localToWorld(new THREE.Vector3(0, 0, 0.03))
  const ends = [tabC, phC]
  const lifted = (k: number) => lapC.clone().add(new THREE.Vector3(0.02, 0.1 + 0.02 * k, 0.12))
  const arcs = ends.map((e, k) => dotArc(scene, lifted(k), e.clone().add(new THREE.Vector3(0, 0, 0.06)), 0.16 + 0.1 * k, C.brand, 12, 0.009))
  const files = [docFile(0.14), docFile(0.14)]
  files.forEach((f) => scene.add(f))

  /* the owner: behind the desk on the right, watching the file go; she shows each device as it opens */
  const ob = body(who(CAST_PRESETS.meera, { name: 'Owner', gender: 'female', skinTone: 'wheatish', hair: { style: 'wavy', color: 'darkBrown' }, outfit: { top: 'blouse', topColor: '#F2B33D', bottom: 'jeans', bottomColor: '#2C3C81', shoeColor: '#2A2A30' }, accessories: { earrings: true, glasses: 'none', watch: true } }), [0.64, 0, -0.66], 1.62)
  /** where her eyes go at c: the laptop, the flying file, the device it opened on */
  const fx = (c: number) => {
    const a = trip01(c, 0)
    const b = trip01(c, 1)
    const x0 = DEV01.lap
    if (c < B01.out[1][0]) return a < 1 ? x0 : a < 2 ? lerp(x0, DEV01.tab, sm(a - 1)) : DEV01.tab
    if (c < B01.close[0]) return b < 1 ? lerp(DEV01.tab, x0, sm(b)) : b < 2 ? lerp(x0, DEV01.ph, sm(b - 1)) : DEV01.ph
    return lerp(DEV01.ph, x0, seg(c, B01.close[0], 7.5))
  }
  /* her open hand shows the devices: up once the phone opens, held over the three, down at the close */
  const show = (c: number) => hold(c, 4.15, 4.6, 6.4, 6.9)
  /* review round 2 (user, 2026-12-09, "no awkward elbow bending"): the old show pose raised the hand over the tablet
     with the upper arm swung 38 deg out and the forearm kinked back up from it; now the elbow stays at her side and
     the forearm lifts an open palm toward the devices, the hand just above the tablet's corner (never behind it) */
  const SHOW: Arm = { s: 10, e: -116 }
  const oPose = (p: Pose, c: number) => {
    const x = clamp01((ob.root.x - fx(c) + 0.35) / 1.2)
    to(p, 'headTurn', -0.5 * x, 1)
    to(p, 'lookX', -0.95 * x, 1)
    to(p, 'headNod', 0.22, 1)
    to(p, 'lookY', 0.35, 1)
    const s = show(c)
    setArms(p, mixArm(REST, SHOW, s), REST)
    openHand(p, s, 'L')
    to(p, 'headTilt', -3, s)
  }
  const HB = devHold(HOLD01)
  const op = person({ config: ob.cfg, seed: 2701, faces: [[0, 'neutral'], [0.4, 'thinking'], [1.85, 'happy'], [2.55, 'thinking'], [4.15, 'excited'], [5.0, 'proud'], [6.6, 'happy'], [7.2, 'neutral']], pose: oPose, loop: L01, height: ob.h, frames: F01, redraw, holdT: HB })
  op.object.position.copy(ob.root)
  scene.add(op.object)
  const clk = slideClock('S27T01', scene, HB, [op])
  const tmp = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    op.update(c, camera)
    lapOpen(1)
    tab.open(on01(c, 0))
    ph.open(on01(c, 1))
    for (const k of [0, 1] as const) {
      const f = files[k]
      const tr = trip01(c, k)
      const a = trail01(c, k)
      arcs[k].set(a.fill, a.op)
      f.visible = tr > 0 && tr < 3
      if (!f.visible) continue
      if (tr < 1) {
        tmp.lerpVectors(lapC, lifted(k), sm(tr))
        f.scale.setScalar(Math.max(0.001, sm(tr)))
      } else if (tr < 2) {
        arcs[k].at(sm(tr - 1), tmp)
        f.scale.setScalar(1)
      } else {
        tmp.copy(ends[k]).add(new THREE.Vector3(0, 0, 0.06 * (1 - (tr - 2))))
        f.scale.setScalar(Math.max(0.001, 1 - sm(tr - 2)))
      }
      f.position.copy(tmp)
      f.rotation.set(0, 0.35 * Math.sin(c * wl(5, L01) + k), 0.08 * Math.sin(c * wl(4, L01)))
    }
  }
}

/* ------------------------------------------------------------------ T01 concept: one workload, three cloud platforms */

/** a workload block: a glossy blue rounded cube with a code mark on its faces, a gear on top, a ring under it */
function workload() {
  const face = canvasTex(64, 64, (g) => {
    rr(g, 0, 0, 64, 64, 12, '#FFFFFF')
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
  const bodyM = mat(C.brand, { roughness: 0.3, metalness: 0.1, transparent: true, emissive: new THREE.Color('#1D4BD8'), emissiveIntensity: 0.25 })
  const S = 0.3
  g.add(box(S, S, S, bodyM, [0, S / 2, 0], 0.045))
  const fm = basic(face, { opacity: 1 })
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(S * 0.66, S * 0.66), fm)
  f1.position.set(0, S / 2, S / 2 + 0.002)
  const f2 = new THREE.Mesh(new THREE.PlaneGeometry(S * 0.66, S * 0.66), fm)
  f2.rotation.y = Math.PI / 2
  f2.position.set(S / 2 + 0.002, S / 2, 0)
  g.add(f1, f2)
  /* the gear that turns while it runs */
  const gear = new THREE.Group()
  const gm = mat('#FFFFFF', { roughness: 0.35, transparent: true })
  gear.add(cyl(0.055, 0.055, 0.03, gm, [0, 0, 0], 24))
  for (let k = 0; k < 8; k++) {
    const tooth = box(0.03, 0.03, 0.03, gm, [Math.cos((k / 8) * TAU) * 0.065, 0, Math.sin((k / 8) * TAU) * 0.065])
    tooth.rotation.y = -(k / 8) * TAU
    gear.add(tooth)
  }
  /* the hub fades with the rest (it stayed solid, a lone dot over a copy fading at the close: review round 1) */
  const hubM = mat(C.brand, { roughness: 0.4, transparent: true })
  gear.add(cyl(0.022, 0.022, 0.034, hubM, [0, 0, 0], 16))
  gear.position.y = S + 0.03
  g.add(gear)
  return { g, gear, mats: [bodyM, fm, gm, hubM] as THREE.Material[] }
}
const setMatsOp = (ms: THREE.Material[], o: number) => ms.forEach((m) => ((m as THREE.MeshStandardMaterial).opacity = o))

/** the three clouds: x, y, z (the middle one floats lower and nearer) */
const CL01: V3[] = [[-1.0, 0.62, -0.35], [0, 0.18, 0.3], [1.0, 0.62, -0.35]]
function setupT01Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EAF1FB')
  setCam(camera, [0, 1.75, 4.25], [0, 0.74, 0], 33)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfdcf5, 1.6))
  const sun = new THREE.DirectionalLight(0xfff6ea, 1.5)
  sun.position.set(2, 6, 5)
  scene.add(sun)
  const marks = [ec2Mark, azureVmMark, gceMark]
  const tints = ['#F7FAFF', '#F2F7FF', '#F7FAFF']
  const rims = [C.brand, '#0078D4', C.teal]
  const decks: { rimM: THREE.MeshStandardMaterial; ring: THREE.Mesh; top: THREE.Vector3 }[] = []
  CL01.forEach(([x, y, z], i) => {
    const cl = cloudPuff(tints[i], 0.92)
    cl.position.set(x, y, z)
    scene.add(cl)
    /* the platform deck on the cloud: a rounded disc, its rim glows while a workload runs on it */
    const rimM = glowM(rims[i], '#FFFFFF')
    scene.add(cyl(0.34, 0.34, 0.06, rimM, [x, y + 0.22, z + 0.02], 40))
    scene.add(cyl(0.31, 0.31, 0.065, mat('#F4F7FD', { roughness: 0.4 }), [x, y + 0.225, z + 0.02], 40))
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.24, 48), new THREE.MeshBasicMaterial({ color: rims[i], transparent: true, opacity: 0, toneMapped: false, depthWrite: false }))
    ring.rotation.x = -Math.PI / 2
    ring.position.set(x, y + 0.261, z + 0.02)
    scene.add(ring)
    const tile = markTile(marks[i], redraw, 0.24)
    tile.position.set(x, y - 0.04, z + 0.4)
    tile.rotation.x = -0.12
    scene.add(tile)
    decks.push({ rimM, ring, top: new THREE.Vector3(x, y + 0.26, z + 0.02) })
  })
  /* the workload on AWS, and the two copies */
  const blocks = [workload(), workload(), workload()]
  blocks.forEach((b) => scene.add(b.g))
  blocks[0].g.position.copy(decks[0].top)
  /* each copy rises off the AWS cloud, then flies: down to Azure, high over Azure to Google Cloud */
  const RISE = [0.42, 0.28]
  const lifted = (k: number) => decks[0].top.clone().add(new THREE.Vector3(0.04, RISE[k], 0.06))
  const bows = [new THREE.Vector3(0, 0.22, 0.1), new THREE.Vector3(0, 0.26, 0)]
  const arcs = [1, 2].map((d, k) => dotArc(scene, lifted(k).add(new THREE.Vector3(0, 0.15, 0)), decks[d].top.clone().add(new THREE.Vector3(0, RISE[k] + 0.05, 0)), bows[k], C.brand, 14, 0.014))
  const clk = slideClock('S27T01', scene, devHold(HOLD01), [])
  const tmp = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    /* the first workload always runs on AWS */
    const run = [1, on01(c, 0), on01(c, 1)]
    const gw = wl(2.4, L01)
    blocks[0].gear.rotation.y = c * gw
    for (const k of [0, 1] as const) {
      const b = blocks[k + 1]
      const tr = trip01(c, k)
      const a = trail01(c, k)
      arcs[k].set(a.fill, a.op)
      const dest = decks[k + 1].top
      const fade = 1 - seg(c, B01.close[0], B01.close[1])
      b.g.visible = tr > 0 && fade > 0.01
      if (!b.g.visible) continue
      /* the copy grows out of the block's top: smaller than it while inside it, so no face of the two ever lies in the
         same plane (they flickered there, review round 1, 2026-12-07); inside, the block hides it, so it needs no fade */
      b.g.scale.setScalar(tr < 1 ? 0.62 + 0.38 * sm(tr) : 1)
      if (tr < 1) tmp.lerpVectors(decks[0].top, lifted(k), sm(tr))
      else if (tr < 2) {
        arcs[k].at(sm(tr - 1), tmp)
        tmp.y -= 0.15
      } else tmp.lerpVectors(dest.clone().add(new THREE.Vector3(0, RISE[k] - 0.1, 0)), dest, sm(Math.min(1, tr - 2)))
      b.g.position.copy(tmp)
      setMatsOp(b.mats, fade)
      b.g.rotation.y = tr < 3 ? 0.4 * Math.sin((tr / 3) * Math.PI) : 0
      /* its gear starts turning as it lands and keeps turning while it fades (time x run spun it backwards at the close) */
      b.gear.rotation.y = gw * Math.max(0, c - B01.land[k][0])
    }
    decks.forEach((d, i) => {
      const r = run[i]
      d.rimM.emissiveIntensity = 1.1 * r * (0.75 + 0.25 * Math.sin(c * wl(5, L01) + i))
      /* a ring spreading from the block while it runs */
      const ph = mod(c * 0.8 + i * 0.3, 1)
      d.ring.scale.setScalar(1 + ph * 0.6)
      /* it fades in as it leaves the rim (it began each ripple at full strength: a blink) */
      ;(d.ring.material as THREE.MeshBasicMaterial).opacity = r * 0.7 * Math.min(1, ph / 0.15) * (1 - ph)
    })
  }
}

/* ================================================================== T04 · one gym card / one identity, scoped access */

/*
 * SLIDE 13 · T04-AN (TR 4): "A multi-branch gym issues one membership card that opens every branch gate but only the
 * lockers that member paid for — just as a cloud identity service grants one credential rights scoped to specific
 * resources, not blanket access."
 *
 *   everyday: a gym with two branches and a locker room  concept: a corridor of three resource doors
 *   left       branch one's gate (blue wall)              door one: a server room
 *   middle     branch two's gate (teal wall)              door two: a database room
 *   right      a bank of lockers                          door three: a locked vault, a padlock on it
 *   0.0-0.55   the member walks in, her card in her hand  the identity badge glides in
 *   0.85-1.40  she taps gate one: green, it opens         the badge taps door one: green, it slides open
 *   2.55-3.10  she taps gate two: green, it opens         door two: green, it slides open
 *   4.30-4.90  she taps the locker next to hers: red,     door three: red, the padlock rattles, the door
 *              it rattles and stays shut                  stays shut
 *   5.55-6.30  she taps her own locker: green, it opens   the badge glows; the two open rooms work
 *   7.6-9.0    she walks on; the gates and the locker     the badge glides on; the doors close
 *              close behind her
 */
const L04 = 9
const F04 = 108
const HOLD04 = 6.9
/** the taps: when the card meets each reader (the same moments on both cards) */
const TAP04 = [0.95, 2.65, 4.4, 5.65]
const T04 = { closeLock: [7.3, 7.9] as const, closeGates: [8.15, 8.75] as const }
/** a reader's light: 0 idle, then green (k = 1) or red (k = -1) from its tap until the close */
const lit04 = (c: number, i: number, end: number) => (c >= TAP04[i] ? Math.min(1, (c - TAP04[i]) / 0.08) * (1 - seg(c, end, end + 0.5)) : 0)
/** the rattle of a refused door: a short shake after the tap */
const rattle04 = (c: number) => (c > TAP04[2] && c < TAP04[2] + 0.5 ? Math.sin((c - TAP04[2]) * 70) * (1 - (c - TAP04[2]) / 0.5) : 0)

/** a membership card / identity badge face: a photo circle, a chip, two lines as bars (no words) */
const idTex = (base: string) =>
  canvasTex(86, 54, (g) => {
    rr(g, 0, 0, 86, 54, 7, base)
    rr(g, 0, 40, 86, 14, 0, C.brandDark)
    g.fillStyle = '#FFFFFF'
    g.beginPath()
    g.arc(19, 20, 11, 0, TAU)
    g.fill()
    g.fillStyle = '#9FB8F5'
    g.beginPath()
    g.arc(19, 17, 4.5, 0, TAU)
    g.fill()
    g.beginPath()
    g.ellipse(19, 28, 7.5, 4.5, 0, Math.PI, 0)
    g.fill()
    rr(g, 38, 10, 38, 6, 3, '#FFFFFF')
    rr(g, 38, 21, 26, 5, 2.5, '#C9D8FF')
    rr(g, 60, 26, 16, 11, 2.5, C.gold)
    g.strokeStyle = C.goldDark
    g.lineWidth = 1
    g.strokeRect(63, 28.5, 10, 6)
  })
/** a dumbbell, the gym's emblem (the same on both branches' walls) */
function dumbbell(color: string) {
  const g = new THREE.Group()
  const m = mat(color, { roughness: 0.35, metalness: 0.2 })
  g.add(cyl(0.022, 0.022, 0.5, mat('#C9D1DE', { metalness: 0.6, roughness: 0.3 }), [0, 0, 0], 16).rotateZ(Math.PI / 2))
  for (const s of [-1, 1]) {
    g.add(cyl(0.1, 0.1, 0.06, m, [s * 0.17, 0, 0], 28).rotateZ(Math.PI / 2))
    g.add(cyl(0.08, 0.08, 0.05, m, [s * 0.225, 0, 0], 28).rotateZ(Math.PI / 2))
  }
  return g
}
/** a card reader: a dark pad with a light that goes green or red */
function reader(parent: THREE.Object3D, pos: V3, rotX = 0) {
  const g = new THREE.Group()
  g.add(box(0.09, 0.12, 0.025, mat('#2C3545', { roughness: 0.4 }), [0, 0, 0], 0.01))
  const lightM = glowM('#FFFFFF', '#5C6678')
  const lamp = flat(box(0.064, 0.022, 0.01, lightM, [0, 0.034, 0.014], 0.005))
  g.add(lamp)
  /* a soft glow round the lamp when it lights */
  const glowG = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: haloTex('rgba(255,255,255,0.9)'), transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }))
  glowG.position.set(0, 0.034, 0.02)
  glowG.renderOrder = 5
  g.add(glowG)
  g.add(flat(box(0.05, 0.04, 0.006, mat('#46536B', { roughness: 0.3 }), [0, -0.015, 0.014], 0.006)))
  g.position.set(...pos)
  g.rotation.x = rotX
  parent.add(g)
  const green = new THREE.Color(C.green)
  const red = new THREE.Color('#EF4444')
  /** k > 0 green, k < 0 red, 0 off */
  const set = (k: number) => {
    lightM.color.set(k === 0 ? '#5C6678' : '#FFFFFF')
    lightM.emissive.copy(k >= 0 ? green : red)
    lightM.emissiveIntensity = Math.abs(k) * 1.8
    const gm = glowG.material as THREE.MeshBasicMaterial
    gm.color.copy(k >= 0 ? green : red)
    gm.opacity = Math.abs(k) * 0.85
  }
  set(0)
  /** the reader's face in the world (read once the scene is placed) */
  const at = () => {
    parent.updateMatrixWorld(true)
    return g.localToWorld(new THREE.Vector3(0, 0, 0.03))
  }
  return { set, at }
}

const G04 = [-1.0, -0.05]
const GZ04 = -0.22
const LOCK04 = { x0: 0.46, w: 0.3, z: -0.45, d: 0.36 }
const WALK_Z04 = 0.12
function setupT04Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, [-0.04, 1.4, 5.7], [-0.04, 0.95, -0.3], 31)
  lights(scene, [0, 1.0, -0.3], 2.0, 5)
  scene.add(floorPlane(10, 8, mat('#ffffff', { map: tileTex('#E4E9F2', '#D2DAE8', 2, [10, 8]), roughness: 0.85 }), [0, 0, 1.4]))
  /* the back wall in three parts: branch one (blue), branch two (teal), the locker room; pillars between */
  const WALL_Z = -0.75
  const parts: [number, number, string][] = [[-3.2, -0.62, '#5B88FF'], [-0.62, 0.36, '#3CC4B4'], [0.36, 3.2, '#E8EDF6']]
  for (const [a, b, col] of parts) scene.add(flat(box(b - a, 3, 0.08, mat(col, { roughness: 0.9, emissive: new THREE.Color(col), emissiveIntensity: 0.18 }), [(a + b) / 2, 1.5, WALL_Z])))
  for (const x of [-0.62, 0.36]) scene.add(box(0.16, 3, 0.2, mat('#F4F7FD', { roughness: 0.6 }), [x, 1.5, WALL_Z + 0.06], 0.02))
  scene.add(flat(box(6.4, 0.12, 0.03, mat('#1F2E63', { roughness: 0.6 }), [0, 0.06, WALL_Z + 0.055])))
  /* the same emblem on both branches' walls */
  for (const [x, col] of [[G04[0], '#FFFFFF'], [G04[1], '#FFFFFF']] as const) {
    const d = dumbbell(col)
    d.position.set(x, 1.95, WALL_Z + 0.12)
    d.rotation.z = 0.18
    scene.add(d)
  }
  /* the two gates: two pedestals, two glass flaps that swing open, a reader on the left pedestal */
  const glassM = new THREE.MeshStandardMaterial({ color: '#9FBEFF', transparent: true, opacity: 0.72, roughness: 0.1, metalness: 0.1, emissive: new THREE.Color('#9FBEFF'), emissiveIntensity: 0.25 })
  const gates = G04.map((gx) => {
    const ped = mat('#C9D1DE', { metalness: 0.45, roughness: 0.3 })
    for (const s of [-1, 1]) {
      scene.add(box(0.11, 0.96, 0.46, ped, [gx + s * 0.26, 0.48, GZ04], 0.02))
      scene.add(flat(box(0.1, 0.02, 0.44, mat('#2D63FB', { roughness: 0.4, emissive: new THREE.Color('#2D63FB'), emissiveIntensity: 0.5 }), [gx + s * 0.26, 0.97, GZ04], 0.006)))
    }
    const flaps = [-1, 1].map((s) => {
      const hinge = new THREE.Group()
      hinge.position.set(gx + s * 0.205, 0.66, GZ04 + 0.05)
      const f = box(0.2, 0.42, 0.015, glassM, [-s * 0.1, 0, 0], 0.02)
      f.castShadow = false
      hinge.add(f)
      scene.add(hinge)
      return { hinge, s }
    })
    const rd = reader(scene, [gx - 0.26, 1.03, GZ04 + 0.12], -0.5)
    return { flaps, rd }
  })
  /* the locker bank: four tall lockers; hers is the third, the one she tries first is the second */
  const L = LOCK04
  const lockBody = mat('#2C3E7A', { roughness: 0.5 })
  const LH = 1.56
  /* a hollow cabinet: back, top, bottom, and the sides and dividers between the four lockers */
  const midX = L.x0 + L.w * 2
  scene.add(flat(box(L.w * 4 + 0.06, LH + 0.06, 0.02, mat('#1B2550', { roughness: 0.8 }), [midX, (LH + 0.06) / 2, L.z - L.d / 2 + 0.01])))
  scene.add(box(L.w * 4 + 0.06, 0.06, L.d, lockBody, [midX, 0.03, L.z], 0.006))
  scene.add(box(L.w * 4 + 0.06, 0.03, L.d, lockBody, [midX, LH + 0.045, L.z], 0.006))
  for (let k = 0; k <= 4; k++) scene.add(box(k === 0 || k === 4 ? 0.03 : 0.02, LH, L.d, lockBody, [L.x0 + L.w * k + (k === 0 ? -0.015 : k === 4 ? 0.015 : 0), LH / 2 + 0.03, L.z], 0.004))
  scene.add(box(L.w * 4 + 0.1, 0.05, L.d + 0.04, mat('#1F2E63', { roughness: 0.5 }), [L.x0 + L.w * 2, LH + 0.085, L.z], 0.01))
  const doorM = [mat('#3B6FF0', { roughness: 0.45 }), mat('#5B88FF', { roughness: 0.45 })]
  const lockers: { hinge: THREE.Group; rd: ReturnType<typeof reader> }[] = []
  for (let k = 0; k < 4; k++) {
    const x = L.x0 + L.w * (k + 0.5)
    const y = LH / 2 + 0.04
    /* hinged on its right edge, so it swings open to the right, away from her */
    const hinge = new THREE.Group()
    hinge.position.set(x + L.w / 2 - 0.02, y, L.z + L.d / 2 + 0.008)
    hinge.add(box(L.w - 0.04, LH - 0.04, 0.02, doorM[k % 2], [-(L.w / 2 - 0.02), 0, 0], 0.01))
    for (let v = 0; v < 4; v++) hinge.add(flat(box(0.16, 0.012, 0.004, mat('#1F2E63', { roughness: 0.6 }), [-(L.w / 2 - 0.02), 0.62 - v * 0.03, 0.012])))
    hinge.add(flat(box(0.016, 0.12, 0.02, mat('#C9D1DE', { metalness: 0.5, roughness: 0.3 }), [-(L.w - 0.075), -0.02, 0.02], 0.006)))
    scene.add(hinge)
    /* the reader rides on the door, above the handle (it swings with the door) */
    const rd = reader(hinge, [-(L.w - 0.085), 0.16, 0.022])
    lockers.push({ hinge, rd })
  }
  const own = lockers[2]
  const next = lockers[1]
  /* her bag and towel inside her locker */
  const bagX = L.x0 + L.w * 2.5
  scene.add(box(0.2, 0.16, 0.18, mat('#FF8A3D', { roughness: 0.6 }), [bagX, 0.55, L.z - 0.02], 0.04))
  scene.add(flat(box(0.22, 0.012, L.d - 0.06, mat('#5C6678', { roughness: 0.5 }), [bagX, 1.12, L.z])))
  scene.add(flat(box(0.18, 0.05, 0.16, mat('#F4F7FD', { roughness: 0.8 }), [bagX, 1.155, L.z - 0.02], 0.02)))

  /* the member: walks left to right, her card in her screen-right hand */
  const mb = body(who(CAST_PRESETS.riya, { name: 'Member', gender: 'female', skinTone: 'medium', hair: { style: 'ponytail', color: 'black' }, outfit: { top: 'tshirt', topColor: '#FF8A3D', bottom: 'trousers', bottomColor: '#1F2A4A', shoeColor: '#F2F2F5' }, accessories: { earrings: false, glasses: 'none', watch: true } }), [-2.3, 0, WALK_Z04], 1.6)
  /* where she stands to tap each reader: left of it, far enough that her screen-right hand meets it with the elbow
     down at her side and the forearm raised (review round 2, 2026-12-09: 0.3 m left put the reader at her shoulder,
     so the upper arm crossed her chest and the forearm folded back up); solved per reader for REACH04 rig px */
  const readersAt = [gates[0].rd.at(), gates[1].rd.at(), next.rd.at(), own.rd.at()]
  const REACH04 = 100
  const stand = readersAt.map((r) => {
    const p = r.clone().add(new THREE.Vector3(0, 0.02, 0.06))
    let x = r.x - 0.45
    for (let i = 0; i < 4; i++) {
      const q = worldToRig(p, new THREE.Vector3(x, 0, WALK_Z04), mb.h, camera)
      x += (q.x - (200 + (mb.sh - 6) + REACH04)) * (mb.h / 0.93 / 600)
    }
    return x
  })
  const keys: [number, number, number][] = [
    [0, -2.3, WALK_Z04],
    [0.6, stand[0], WALK_Z04],
    [1.35, stand[0], WALK_Z04],
    [2.3, stand[1], WALK_Z04],
    [3.05, stand[1], WALK_Z04],
    [4.0, stand[2], WALK_Z04],
    [4.85, stand[2], WALK_Z04],
    [5.3, stand[3], WALK_Z04],
    [6.0, stand[3], WALK_Z04],
    [6.55, 0.28, WALK_Z04 + 0.1],
    [7.6, 0.28, WALK_Z04 + 0.1],
    [9.0, 2.35, WALK_Z04],
  ]
  const at = walkPath(keys)
  const root = new THREE.Vector3()
  /* the card carried low at her side (the old carry folded the forearm across her waist, so every tap swung the
     forearm half a turn through her body) */
  const CARRY: Arm = { s: 8, e: -12 }
  /** how far her arm is out to a reader at c (0 carrying .. 1 on the reader), and which reader */
  const tapW = (c: number) => {
    for (let i = 0; i < 4; i++) {
      const t = TAP04[i]
      const w = hold(c, t - 0.38, t - 0.06, t + 0.14, t + 0.42)
      if (w > 0) return { w, i }
    }
    return { w: 0, i: -1 }
  }
  const armR = (c: number): Arm => {
    const { w, i } = tapW(c)
    if (w <= 0) return CARRY
    at(c, root)
    const b2: Body = { ...mb, root: root.clone() }
    return mixArm(CARRY, armAt(b2, 'R', readersAt[i].clone().add(new THREE.Vector3(0, 0.02, 0.06)), camera, 'low'), w)
  }
  const mPose = (p: Pose, c: number) => {
    const w = at(c, root)
    /* she steps back left from her locker to look at it (6.0-6.55); every other walk is to the right */
    walking(p, c, w, c > 6.0 && c < 6.55 ? -1 : 1)
    setArms(p, { s: p.shoulderL, e: p.elbowL }, armR(c))
    grip(p, 'R', 1)
    /* at a reader she looks at it; at the open locker she looks in, pleased; refused, she shakes her head a little */
    const { w: tw } = tapW(c)
    to(p, 'headTurn', 0.32, tw)
    to(p, 'lookX', 0.8, tw)
    to(p, 'lookY', 0.3, tw)
    const no = hold(c, TAP04[2] + 0.05, TAP04[2] + 0.15, TAP04[2] + 0.45, TAP04[2] + 0.6)
    to(p, 'headTurn', 0.32 + 0.12 * Math.sin((c - TAP04[2]) * 18), no)
    const inside = hold(c, 6.0, 6.3, 7.3, 7.6)
    to(p, 'headTurn', 0.4, inside)
    to(p, 'lookX', 0.85, inside)
    to(p, 'lookY', 0.05, inside)
  }
  const HB = devHold(HOLD04)
  const mp = person({ config: mb.cfg, seed: 2741, faces: [[0, 'neutral'], [0.7, 'happy'], [2.4, 'happy'], [4.42, 'confused'], [5.0, 'thinking'], [5.68, 'excited'], [6.4, 'proud'], [7.6, 'happy'], [8.7, 'neutral']], pose: mPose, loop: L04, height: mb.h, frames: F04, redraw, holdT: HB })
  scene.add(mp.object)
  const card = box(0.1, 0.064, 0.004, [mat('#FFFFFF'), mat('#FFFFFF'), mat('#FFFFFF'), mat('#FFFFFF'), basic(idTex(C.brand), { transparent: false }), mat(C.brandDark, { roughness: 0.4 })], [0, 0, 0], 0)
  scene.add(flat(card))
  const front = frontArms(scene, mp, mb, camera, 't04m', 0.12)
  const clk = slideClock('S27T04', scene, HB, [mp])
  const hw = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L04)
    const cq = frameT(c, L04, F04)
    at(c, mp.object.position)
    mb.root.copy(mp.object.position)
    mp.update(c, camera)
    /* the card in her hand (the hand of the frame the sprite is showing), her fingers drawn over it */
    at(cq, root)
    const b2: Body = { ...mb, root: root.clone() }
    const a = armR(cq)
    /* the card sticks out of her fist along her forearm (elbow to hand), so the hand never hides it */
    const eP = elbowAt('R', mb.sh, a)
    const hP = handAt('R', mb.sh, a)
    const roll = Math.atan2(eP.y - hP.y, hP.x - eP.x)
    holdProp(card, 'R', b2, a, camera, 0.07, roll, hw)
    card.translateX(0.05)
    front(null, a)
    /* the gates: green and open from their taps until the close */
    gates.forEach((gt, i) => {
      const k = lit04(c, i, T04.closeGates[0])
      gt.rd.set(k)
      const open = seg(c, TAP04[i] + 0.05, TAP04[i] + 0.5) * (1 - seg(c, T04.closeGates[0], T04.closeGates[1]))
      gt.flaps.forEach((f) => (f.hinge.rotation.y = -f.s * open * 1.45))
    })
    /* the locker next to hers: red, a rattle, shut; hers: green and open */
    next.rd.set(-lit04(c, 2, T04.closeLock[0]))
    next.hinge.rotation.y = 0.03 * rattle04(c)
    own.rd.set(lit04(c, 3, T04.closeLock[0]))
    own.hinge.rotation.y = 1.75 * seg(c, TAP04[3] + 0.1, TAP04[3] + 0.65) * (1 - seg(c, T04.closeLock[0], T04.closeLock[1]))
  }
}

/* ------------------------------------------------------------------ T04 concept: one badge, three resource doors */

/** a padlock: a body and a shackle (closed) */
function padlock(scale = 1) {
  const g = new THREE.Group()
  g.add(box(0.16 * scale, 0.13 * scale, 0.06 * scale, mat(C.gold, { roughness: 0.3, metalness: 0.4 }), [0, 0, 0], 0.02 * scale))
  const sh = new THREE.Mesh(new THREE.TorusGeometry(0.05 * scale, 0.013 * scale, 12, 28, Math.PI), mat('#C9D1DE', { metalness: 0.7, roughness: 0.25 }))
  sh.position.y = 0.065 * scale
  g.add(sh)
  g.add(flat(cyl(0.014 * scale, 0.014 * scale, 0.01 * scale, mat('#5A3A10'), [0, -0.005 * scale, 0.031 * scale], 12).rotateX(Math.PI / 2)))
  return g
}
/** a server rack in a room (door one) */
function miniRack(scene: THREE.Scene, x: number, z: number) {
  const g = new THREE.Group()
  g.add(box(0.42, 1.0, 0.3, mat('#1F2E63', { roughness: 0.4 }), [0, 0.5, 0], 0.02))
  const leds: THREE.MeshStandardMaterial[] = []
  for (let r = 0; r < 5; r++) {
    g.add(flat(box(0.36, 0.13, 0.01, mat('#2C3E7A', { roughness: 0.4 }), [0, 0.15 + r * 0.18, 0.152], 0.01)))
    for (let k = 0; k < 3; k++) {
      const m = glowM('#7FA4FF', '#3A4458')
      leds.push(m)
      g.add(flat(sphere(0.012, m, [0.13 - k * 0.04, 0.15 + r * 0.18, 0.16])))
    }
  }
  g.position.set(x, 0, z)
  scene.add(g)
  return leds
}
/** a database: three stacked discs (door two) */
function dbStack(scene: THREE.Scene, x: number, z: number) {
  const ms: THREE.MeshStandardMaterial[] = []
  for (let k = 0; k < 3; k++) {
    const m = glowM('#5EDB8E', C.teal)
    ms.push(m)
    scene.add(cyl(0.2, 0.2, 0.2, m, [x, 0.22 + k * 0.25, z], 32))
    scene.add(flat(cyl(0.205, 0.205, 0.03, mat('#0E8C7F', { roughness: 0.4 }), [x, 0.33 + k * 0.25, z], 32)))
  }
  return ms
}

const D04 = [-1.08, 0, 1.08]
function setupT04Concept(kit: StageKit): Update {
  const { scene, camera } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, [0.14, 1.32, 4.8], [0.14, 0.9, -0.3], 31)
  lights(scene, [0, 1.0, -0.3], 1.9, 4)
  scene.add(floorPlane(10, 8, mat('#ffffff', { map: tileTex('#E3EAF8', '#C9D5EC', 2, [10, 8]), roughness: 0.85 }), [0, 0, 1.4]))
  const WALL_Z = -0.6
  const DW = 0.62
  /* a runner along the corridor */
  scene.add(floorPlane(6, 0.7, mat('#C9D8FF', { roughness: 0.9 }), [0, 0.003, 0.25]))
  scene.add(floorPlane(6, 0.04, mat('#2D63FB', { roughness: 0.8 }), [0, 0.004, -0.09]))
  scene.add(floorPlane(6, 0.04, mat('#2D63FB', { roughness: 0.8 }), [0, 0.004, 0.59]))
  const DH = 1.3
  /* the corridor wall with three openings */
  const wallM = mat('#F4F7FD', { roughness: 0.9, emissive: new THREE.Color('#F4F7FD'), emissiveIntensity: 0.25 })
  const edges = [-3, ...D04.flatMap((x) => [x - DW / 2, x + DW / 2]), 3]
  for (let i = 0; i < edges.length; i += 2) scene.add(flat(box(edges[i + 1] - edges[i], 3, 0.12, wallM, [(edges[i] + edges[i + 1]) / 2, 1.5, WALL_Z])))
  D04.forEach((x) => scene.add(flat(box(DW, 3 - DH, 0.12, wallM, [x, DH + (3 - DH) / 2, WALL_Z]))))
  scene.add(flat(box(6, 0.12, 0.03, mat('#1F2E63', { roughness: 0.6 }), [0, 0.06, WALL_Z + 0.075])))
  /* the rooms behind: lit back walls */
  const roomM = D04.map(() => mat('#DCE6FF', { roughness: 0.9, emissive: new THREE.Color('#EAF1FF'), emissiveIntensity: 0.2 }))
  D04.forEach((x, i) => {
    scene.add(flat(box(DW + 0.4, DH + 0.2, 0.05, roomM[i], [x, DH / 2, WALL_Z - 0.75])))
    scene.add(floorPlane(DW + 0.4, 0.8, mat('#C9D5EC', { roughness: 0.9 }), [x, 0.002, WALL_Z - 0.38]))
    for (const s of [-1, 1]) scene.add(flat(box(0.05, DH + 0.2, 0.8, roomM[i], [x + s * (DW / 2 + 0.2), DH / 2, WALL_Z - 0.38])))
  })
  const rackLeds = miniRack(scene, D04[0], WALL_Z - 0.45)
  const dbM = dbStack(scene, D04[1], WALL_Z - 0.45)
  /* the vault behind door three never shows: its door has a padlock */
  /* frames and the sliding doors */
  const frameM = mat('#1F2E63', { roughness: 0.5 })
  const doors = D04.map((x, i) => {
    scene.add(box(DW + 0.1, 0.06, 0.16, frameM, [x, DH + 0.03, WALL_Z + 0.02], 0.01))
    for (const s of [-1, 1]) scene.add(box(0.05, DH, 0.16, frameM, [x + s * (DW / 2 + 0.025), DH / 2, WALL_Z + 0.02], 0.01))
    const vault = i === 2
    const d = box(DW - 0.02, DH - 0.02, 0.05, mat(vault ? '#8E98AA' : '#5B88FF', { roughness: vault ? 0.35 : 0.4, metalness: vault ? 0.5 : 0.1 }), [x, DH / 2, vault ? WALL_Z + 0.07 : WALL_Z], 0.02)
    scene.add(d)
    /* a window strip on the sliding doors; bolts on the vault */
    if (!vault) d.add(flat(box(0.08, DH * 0.55, 0.01, mat('#DCE6FF', { roughness: 0.2, emissive: new THREE.Color('#DCE6FF'), emissiveIntensity: 0.3 }), [-DW * 0.28, 0.12, 0.03], 0.02)))
    else for (const [bx, by] of [[-0.22, 0.52], [0.22, 0.52], [-0.22, -0.52], [0.22, -0.52]]) d.add(flat(cyl(0.025, 0.025, 0.02, mat('#5C6678', { metalness: 0.6 }), [bx, by, 0.03], 12).rotateX(Math.PI / 2)))
    const rd = reader(scene, [x + DW / 2 + 0.16, 1.02, WALL_Z + 0.07])
    return { d, x, rd, at: rd.at() }
  })
  const lock = padlock(1.15)
  lock.position.set(D04[2], 0.82, WALL_Z + 0.16)
  scene.add(lock)
  /* signs over the doors: what each room holds (a rack, a database, a vault) as small 3D shapes on white tiles */
  const sign = (x: number, inner: THREE.Object3D) => {
    const g = new THREE.Group()
    g.add(box(0.26, 0.26, 0.03, mat('#FFFFFF', { roughness: 0.35 }), [0, 0, 0], 0.04))
    inner.position.z = 0.04
    g.add(inner)
    g.position.set(x, DH + 0.3, WALL_Z + 0.1)
    scene.add(g)
    return g
  }
  const sRack = new THREE.Group()
  sRack.add(box(0.11, 0.17, 0.05, mat('#1F2E63', { roughness: 0.4 }), [0, 0, 0], 0.01))
  for (let r = 0; r < 3; r++) sRack.add(flat(sphere(0.01, glowM('#7FA4FF', '#7FA4FF', { emissiveIntensity: 1 }), [0.03, -0.05 + r * 0.05, 0.028])))
  const sDb = new THREE.Group()
  for (let k = 0; k < 3; k++) sDb.add(cyl(0.065, 0.065, 0.045, mat(C.teal, { roughness: 0.35 }), [0, -0.06 + k * 0.06, 0], 24))
  const signs = [sign(D04[0], sRack), sign(D04[1], sDb), sign(D04[2], padlock(0.75))]
  /* the identity badge: a card on a lanyard clip, gliding along the doors */
  const badge3 = new THREE.Group()
  badge3.add(box(0.38, 0.24, 0.014, [mat('#FFFFFF'), mat('#FFFFFF'), mat('#FFFFFF'), mat('#FFFFFF'), basic(idTex(C.brand), { transparent: false }), mat(C.brandDark, { roughness: 0.4 })], [0, 0, 0], 0))
  badge3.add(box(0.07, 0.034, 0.018, mat('#C9D1DE', { metalness: 0.5, roughness: 0.3 }), [0, 0.137, 0], 0.006))
  badge3.add(new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 20), mat('#C9D1DE', { metalness: 0.6, roughness: 0.3 })).translateY(0.175))
  /* no cast shadow: it fell on the doors as a dark slab that slid about with the badge (review round 1, 2026-12-07) */
  scene.add(flat(badge3))
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.5), new THREE.MeshBasicMaterial({ map: haloTex('rgba(91,136,255,0.75)'), transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }))
  scene.add(glow)
  /* the badge's stops, beside each reader, and its glide (the member's walk, beat for beat) */
  const BZ = WALL_Z + 0.42
  const bx = doors.map((d) => d.at.x - 0.3)
  const keys: [number, number, number][] = [[0, -2.5, BZ], [0.6, bx[0], BZ], [1.35, bx[0], BZ], [2.3, bx[1], BZ], [3.05, bx[1], BZ], [4.0, bx[2], BZ], [4.85, bx[2], BZ], [5.4, 0.5, BZ + 0.35], [7.6, 0.5, BZ + 0.35], [9.0, 2.8, BZ + 0.2]]
  const at = walkPath(keys)
  const clk = slideClock('S27T04', scene, devHold(HOLD04), [])
  const pos = new THREE.Vector3()
  const tmp = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L04)
    at(c, pos)
    /* at a reader the badge leans in to it: a small move toward the reader's face */
    let lean = 0
    let tapAt = -1
    for (let i = 0; i < 3; i++) {
      const w = hold(c, TAP04[i] - 0.38, TAP04[i] - 0.06, TAP04[i] + 0.14, TAP04[i] + 0.42)
      if (w > lean) {
        lean = w
        tapAt = i
      }
    }
    /* it glides at the height of the doors' tops, clear of the vault's padlock and of every reader (at 1.08 it sat
       over the padlock before the refusal and over door two's reader while it rested: review round 1) */
    pos.y = 1.2 + 0.03 * Math.sin(c * wl(3, L04))
    if (tapAt >= 0) pos.lerp(tmp.copy(doors[tapAt].at).add(new THREE.Vector3(-0.02, 0, 0.04)), lean)
    badge3.position.copy(pos)
    /* resting between doors two and three it draws in a little, so it sits in the wall's gap */
    /* and stays drawn in as it glides out past the vault (it grew back over the vault door); full size again off the
       card's edge, before it comes in at the start */
    badge3.scale.setScalar(1 - 0.38 * seg(c, 4.9, 5.4))
    badge3.rotation.set(0, 0.25 * Math.sin(c * wl(1.7, L04)) * (1 - lean), 0.05 * Math.sin(c * wl(2.3, L04)))
    /* her own locker opening on the other card: the badge glows */
    const own = hold(c, TAP04[3] - 0.1, TAP04[3] + 0.1, 6.6, 7.2)
    glow.position.copy(pos).add(new THREE.Vector3(0, 0, -0.02))
    glow.scale.setScalar(badge3.scale.x)
    ;(glow.material as THREE.MeshBasicMaterial).opacity = own * (0.8 + 0.2 * Math.sin(c * wl(6, L04)))
    /* doors one and two: green, slide open; door three: red, the padlock rattles */
    doors.forEach((d, i) => {
      if (i < 2) {
        d.rd.set(lit04(c, i, T04.closeGates[0]))
        const open = seg(c, TAP04[i] + 0.05, TAP04[i] + 0.55) * (1 - seg(c, T04.closeGates[0], T04.closeGates[1]))
        d.d.position.x = d.x - open * (DW - 0.04)
      } else d.rd.set(-lit04(c, 2, T04.closeLock[0]))
    })
    const r = rattle04(c)
    lock.rotation.z = 0.12 * r
    lock.position.x = D04[2] + 0.012 * r
    /* the rooms at work once open: the rack's lights, the database's glow */
    const o1 = seg(c, TAP04[0], TAP04[0] + 0.5) * (1 - seg(c, T04.closeGates[0], T04.closeGates[1]))
    const o2 = seg(c, TAP04[1], TAP04[1] + 0.5) * (1 - seg(c, T04.closeGates[0], T04.closeGates[1]))
    rackLeds.forEach((m, k) => (m.emissiveIntensity = o1 * 1.6 * (0.55 + 0.45 * Math.sin(c * wl(9, L04) + k * 1.3))))
    dbM.forEach((m, k) => (m.emissiveIntensity = o2 * (0.35 + 0.25 * Math.sin(c * wl(4, L04) - k * 0.9))))
    roomM.forEach((m, i) => (m.emissiveIntensity = 0.2 + 0.5 * (i === 0 ? o1 : i === 1 ? o2 : 0)))
    /* the signs breathe (a small bob) */
    signs.forEach((s, i) => (s.position.y = DH + 0.3 + 0.012 * Math.sin(c * wl(2.4, L04) + i)))
  }
}

/* ================================================================== T07 · one SIM, three phones / one image, three clusters */

/*
 * SLIDE 19 · T07-AN (TR 7): "A SIM card built to a common network standard works in any phone that supports it,
 * regardless of brand — just as an OCI-standard container image runs on any provider's container runtime."
 *
 *   everyday: a phone shop counter                      concept: three cluster platforms under a crane rail
 *   phones     a slim phone, a big phone, a small        clusters ECS / EKS (hexagon), AKS (round), GKE (square)
 *              rugged phone, each on a stand, the SIM    each with three nodes behind a socket, its mark in front
 *              tray on its right edge
 *   person     the shop assistant behind the counter,    the crane's claw carries the image
 *              the SIM in his hand
 *   per phone (starts 0.15, 2.9, 5.65: 2.75 s apart, so each step ends as the next phone begins):
 *   +0.00-0.45 his hand comes to the phone's tray        the claw comes over the cluster's socket
 *   +0.45-0.85 the SIM slides in at the side             the image is lowered into the socket
 *   +0.95-1.70 the screen wakes, four bars light         the cluster starts it: nodes light, pods pop up
 *   +2.10-2.45 he draws the SIM out; the bars go out      the claw lifts the image out; the pods go
 *   +2.45-2.75 he steps to the next phone                the claw rides to the next cluster
 *   8.10-8.85  back to the first phone                   back to the first cluster
 *   held 7.5: the SIM in the third phone, all four bars  the image running on the third cluster
 */
const L07 = 9
const F07 = 108
/* review round 1 (2026-12-07): the phones were 2.6 s apart but each step ran to 2.75 s, so at 2.75 and 5.35 the
   assistant and the claw jumped half a phone; the third phone's pull was cut at 7.8, the hand dropping in one frame */
const HOLD07 = 7.5
const O07 = [0.15, 2.9, 5.65]
const P07 = { reach: [0, 0.45], insert: [0.45, 0.85], release: [0.85, 1.05], wake: [0.95, 1.7], grab: [2.1, 2.25], pull: [2.25, 2.45], move: [2.45, 2.75] } as const
const BACK07 = [8.1, 8.85] as const
/** the phase of the loop: which host (0-2) and the time since its start; after the third, the walk back */
const phase07 = (c: number) => {
  let i = 0
  for (let k = 0; k < 3; k++) if (c >= O07[k]) i = k
  return { i, u: c - O07[i] }
}
/** the SIM / image depth into its host: 0 above the slot .. 1 seated */
const seated07 = (c: number) => {
  const { u } = phase07(c)
  if (c < O07[0]) return 0
  return seg(u, P07.insert[0], P07.insert[1]) * (1 - seg(u, P07.grab[1], P07.pull[1]))
}
/** how awake host i is (0 dark .. 1 every bar lit) */
const awake07 = (c: number, i: number) => {
  const u = c - O07[i]
  return u < 0 ? 0 : seg(u, P07.wake[0], P07.wake[1]) * (1 - seg(u, P07.grab[0], P07.pull[0] + 0.05))
}
/** where the carrier (his hand / the claw) is along the row, as a host index 0..2 (fractions between) */
const slotX07 = (c: number) => {
  if (c < O07[0]) return 0
  const { i, u } = phase07(c)
  if (i < 2) return i + seg(u, P07.move[0], P07.move[1])
  if (c < BACK07[0]) return 2
  return 2 - 2 * seg(c, BACK07[0], BACK07[1])
}
/** how far the carrier is over a slot and down to it (0 carried high .. 1 at the slot) */
const down07 = (c: number) => {
  if (c < O07[0]) return 0
  const { u } = phase07(c)
  /* the hand comes back up over the whole step (it snapped up in 0.15 s), and after the third phone over the walk back */
  return hold(u, P07.reach[0], P07.reach[1], P07.release[1] - 0.05, P07.release[1] + 0.25) + hold(u, P07.grab[0] - 0.3, P07.grab[0], P07.pull[1], P07.move[1])
}

/** a SIM card: white plastic, a cut corner, a gold chip */
const simTex = () =>
  canvasTex(50, 66, (g) => {
    g.fillStyle = '#FFFFFF'
    g.beginPath()
    g.moveTo(4, 0)
    g.lineTo(38, 0)
    g.lineTo(50, 12)
    g.lineTo(50, 62)
    g.quadraticCurveTo(50, 66, 46, 66)
    g.lineTo(4, 66)
    g.quadraticCurveTo(0, 66, 0, 62)
    g.lineTo(0, 4)
    g.quadraticCurveTo(0, 0, 4, 0)
    g.fill()
    rr(g, 10, 22, 30, 26, 4, C.gold)
    g.strokeStyle = C.goldDark
    g.lineWidth = 1.5
    g.beginPath()
    g.moveTo(10, 35)
    g.lineTo(40, 35)
    g.moveTo(25, 22)
    g.lineTo(25, 48)
    g.moveTo(18, 22)
    g.lineTo(18, 35)
    g.moveTo(32, 35)
    g.lineTo(32, 48)
    g.stroke()
  })
/** a phone screen: a wallpaper, and the signal bars (lit = 0..4, a dim empty set when 0) */
const signalTex = (w: number, h: number, tone: string) =>
  liveTex(w, h, (g, lit) => {
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, lit > 0 ? tone : '#3A4458')
    gr.addColorStop(1, lit > 0 ? '#1F2E63' : '#232A3A')
    g.fillStyle = gr
    g.fillRect(0, 0, w, h)
    /* four bars, rising left to right, centred high on the screen */
    const bw = w * 0.11
    const gap = w * 0.05
    const x0 = (w - (4 * bw + 3 * gap)) / 2
    const base = h * 0.46
    for (let k = 0; k < 4; k++) {
      const bh = h * (0.08 + k * 0.055)
      rr(g, x0 + k * (bw + gap), base - bh, bw, bh, bw * 0.25, k < lit ? '#FFFFFF' : 'rgba(255,255,255,0.18)')
    }
    /* the network dot under the bars */
    g.fillStyle = lit >= 4 ? C.green : 'rgba(255,255,255,0.15)'
    g.beginPath()
    g.arc(w / 2, h * 0.58, w * 0.045, 0, TAU)
    g.fill()
  })

/* review round 2 (user, 2026-12-09, slide 19: "the hand movement never covers any mobile device"): the row moved
   right and spread a little so he can stand to the LEFT of each phone with his arm in a natural reach (upper arm near
   his side, a slight bend) instead of crossing in front of the phone; his hand passes behind the phone, works the tray
   from beside it, and is drawn over the SIM only once it is clear of the phone (below, armR / the front copy's fade) */
const PX07 = [-0.25, 0.08, 0.42]
const PZ07 = 0.06
const TOP07 = 0.6
/* his grip point at the tray, from the slot (the SIM's outer end sits in his fingers, the fist clear of the phone) */
const HAND07 = { x: 0.055, y: 0.06 }
function setupT07Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, [-0.06, 1.38, 2.95], [-0.06, 1.06, -0.15], 26)
  lights(scene, [0, 1.1, -0.1], 2.0, 3)
  room(scene, { wall: '#E8EEF9', floor: tileTex('#E3EAF8', '#C9D5EC', 2, [10, 8]), trim: '#1F2E63', wallZ: -1.1, glow: 0.4 })
  /* the shop: a wall shelf of phone boxes, to his right */
  scene.add(flat(box(0.5, 0.03, 0.2, mat('#FFFFFF', { roughness: 0.5 }), [0.68, 1.3, -1.0], 0.008)))
  const boxCols = ['#14B8A6', '#F2B33D', '#1F2E63']
  boxCols.forEach((col, k) => scene.add(box(0.12, 0.17 + ((k + 1) % 2) * 0.03, 0.1, mat(col, { roughness: 0.5 }), [0.525 + k * 0.155, 1.4 + ((k + 1) % 2) * 0.015, -1.0], 0.012)))
  /* the counter: a white top over a blue front */
  scene.add(box(1.9, 0.05, 0.62, mat('#FFFFFF', { roughness: 0.35 }), [0, TOP07 - 0.025, 0.02], 0.01))
  scene.add(box(1.84, TOP07 - 0.05, 0.56, mat('#E8EEF9', { roughness: 0.6 }), [0, (TOP07 - 0.05) / 2, 0.05], 0.01))
  scene.add(flat(box(1.84, 0.05, 0.01, mat('#2D63FB', { roughness: 0.5 }), [0, 0.22, 0.335], 0.004)))
  /* three phones on stands, three different shapes; each has its SIM slot on its top edge */
  const shapes = [
    { w: 0.15, h: 0.31, r: 0.026, body: '#1F2E63', tone: '#3B6FF0', bez: 0.01 },
    { w: 0.21, h: 0.33, r: 0.014, body: '#E8EDF6', tone: '#14B8A6', bez: 0.015 },
    { w: 0.14, h: 0.23, r: 0.034, body: '#F2B33D', tone: '#8B5CF6', bez: 0.02 },
  ]
  const phones = shapes.map((sh, i) => {
    const g = new THREE.Group()
    const stand = mat('#5C6678', { roughness: 0.5 })
    g.add(box(sh.w * 0.8, 0.012, 0.1, stand, [0, 0.006, 0.0], 0.004))
    g.add(box(sh.w * 0.5, sh.h * 0.5, 0.01, stand, [0, sh.h * 0.24, -0.05], 0.003).rotateX(-0.3))
    const dev = new THREE.Group()
    dev.add(box(sh.w, sh.h, 0.014, mat(sh.body, { roughness: 0.3, metalness: 0.15 }), [0, 0, 0], sh.r))
    /* rugged corners on the small phone */
    if (i === 2) for (const sx of [-1, 1]) for (const sy of [-1, 1]) dev.add(box(0.036, 0.036, 0.022, mat('#C8891A', { roughness: 0.5 }), [sx * (sh.w / 2 - 0.008), sy * (sh.h / 2 - 0.008), 0], 0.008))
    const sig = signalTex(Math.round((sh.w - 2 * sh.bez) * 500), Math.round((sh.h - 2 * sh.bez - 0.01) * 500), sh.tone)
    dev.add(picture(sig.tex, sh.w - 2 * sh.bez, sh.h - 2 * sh.bez - 0.01, [0, 0, 0.0075], { transparent: false }))
    /* the SIM tray: a dark slit on the right edge */
    dev.add(flat(box(0.003, 0.05, 0.009, mat('#11151F', { roughness: 0.6 }), [sh.w / 2 + 0.0005, -sh.h * 0.08, 0])))
    dev.position.set(0, sh.h / 2 + 0.025, 0)
    dev.rotation.x = -0.12
    g.add(dev)
    g.position.set(PX07[i], TOP07, PZ07)
    scene.add(g)
    scene.updateMatrixWorld(true)
    const slot = dev.localToWorld(new THREE.Vector3(sh.w / 2, -sh.h * 0.08, -0.002))
    return { g, dev, sig, slot, sh }
  })
  /* the SIM card, held landscape (its long side along the tray) */
  const SW = 0.053
  const SH = 0.04
  const sim = new THREE.Group()
  const simFace = new THREE.Group()
  simFace.add(picture(simTex(), SH, SW, [0, 0, 0.0012], { side: THREE.DoubleSide }))
  simFace.add(picture(canvasTex(10, 10, (g) => rr(g, 0, 0, 10, 10, 2, '#E8EDF6')), SH * 0.98, SW * 0.98, [0, 0, -0.0012], { side: THREE.DoubleSide }))
  simFace.rotation.z = Math.PI / 2
  sim.add(simFace)
  scene.add(sim)

  /* the shop assistant behind the counter: steps along it, the SIM in his screen-right hand */
  const ab = body(who(CAST_PRESETS.dev, { name: 'Assistant', gender: 'male', skinTone: 'wheatish', hair: { style: 'sidePart', color: 'black' }, outfit: { top: 'polo', topColor: '#2D63FB', bottom: 'trousers', bottomColor: '#2C3545', shoeColor: '#2A2A30' }, accessories: { glasses: 'rect', watch: true, beard: 'none' } }), [0, 0, -0.42], 1.66)
  /* where he stands for each phone: his grip point at the tray (HAND07 from the slot) lands REACH07 rig px out from his
     shoulder pivot, which gives the low natural reach (upper arm 10-24 deg out, a slight bend), solved once here */
  const REACH07 = 110
  const reachPt = (k: number, out: THREE.Vector3) => out.copy(phones[k].slot).add(new THREE.Vector3(HAND07.x, HAND07.y, 0))
  const standX = phones.map((_, k) => {
    const p = reachPt(k, new THREE.Vector3())
    let x = p.x - 0.55
    for (let i = 0; i < 4; i++) {
      const r = worldToRig(p, new THREE.Vector3(x, 0, -0.42), ab.h, camera)
      x += (r.x - (200 + (ab.sh - 6) + REACH07)) * (ab.h / 0.93 / 600)
    }
    return x
  })
  const rootAt = (c: number, out: THREE.Vector3) => {
    const k = slotX07(c)
    const a = Math.floor(Math.min(k, 1.999))
    return out.set(lerp(standX[a], standX[a + 1], k - a), 0, -0.42)
  }
  /** is he stepping (walking weight) at c */
  const stepW = (c: number) => {
    const { i, u } = phase07(c)
    if (c >= BACK07[0]) return hold(c, BACK07[0], BACK07[0] + 0.15, BACK07[1] - 0.15, BACK07[1])
    if (c < O07[0] || i === 2) return 0
    return hold(u, P07.move[0], P07.move[0] + 0.08, P07.move[1] - 0.08, P07.move[1])
  }
  /* carried, the SIM is held low at his side (the old carry folded the forearm across his waist, so every reach swung
     the forearm half a turn) */
  const CARRY: Arm = { s: 10, e: -14 }
  const root = new THREE.Vector3()
  const slotAt = (c: number, out: THREE.Vector3) => {
    const k = slotX07(c)
    const a = Math.floor(Math.min(k, 1.999))
    return out.lerpVectors(phones[a].slot, phones[a + 1].slot, k - a)
  }
  const tgt = new THREE.Vector3()
  /** the SIM's centre for how far it is in: 0 just outside the tray .. 1 inside the phone */
  const simAt = (c: number, out: THREE.Vector3) => {
    slotAt(c, out)
    out.x += SW * 0.5 + 0.006 - (SW + 0.012) * seated07(c)
    return out
  }
  /** his hand at the tray: just clear of the phone's edge, the SIM's outer end in his fingers as it goes in; his hand
   *  stays outside the phone (it eases in only 6 mm as the card seats), so it never covers the phone */
  const armR = (c: number): Arm => {
    const w = down07(c)
    if (w <= 0) return CARRY
    rootAt(c, root)
    slotAt(c, tgt)
    tgt.x += HAND07.x - 0.006 * seated07(c)
    tgt.y += HAND07.y
    const b2: Body = { ...ab, root: root.clone() }
    return mixArm(CARRY, armAt(b2, 'R', tgt, camera, 'low'), sm(w))
  }
  const aPose = (p: Pose, c: number) => {
    const w = stepW(c)
    walkLegs(p, c, w, c >= BACK07[0] ? -1 : 1)
    setArms(p, REST, armR(c))
    grip(p, 'R', 1)
    /* he looks down at the phone he is working on, then at its screen as it wakes */
    const d = down07(c)
    to(p, 'headNod', 0.3, Math.max(d, 0.5))
    to(p, 'lookY', 0.7, Math.max(d, 0.5))
    to(p, 'headTurn', 0.25, d)
    to(p, 'lookX', 0.5, d)
  }
  const HB = devHold(HOLD07)
  const faces: [number, string][] = []
  O07.forEach((o) => faces.push([o, 'thinking'], [o + 1.15, 'happy'], [o + 1.7, o > 5 ? 'proud' : 'excited'], [o + 2.1, 'neutral']))
  const ap = person({ config: ab.cfg, dress: withTop(LANYARD('#1F2E63')), seed: 2771, faces, pose: aPose, loop: L07, height: ab.h, frames: F07, redraw, holdT: HB })
  scene.add(ap.object)
  /* only the hand is drawn again (no forearm: the forearm passes behind the phone), and only once the hand is at the tray */
  const front = frontArms(scene, ap, ab, camera, 't07a', 0.5, { fore: 0, hand: 30 })
  const clk = slideClock('S27T07', scene, HB, [ap])
  const hw = new THREE.Vector3()
  return (t: number) => {
    const c = mod(clk.time(t), L07)
    const cq = frameT(c, L07, F07)
    rootAt(c, ap.object.position)
    ab.root.copy(ap.object.position)
    ap.update(c, camera)
    /* the phones: bars light one by one as each wakes */
    phones.forEach((ph, i) => ph.sig.paint(Math.round(awake07(c, i) * 4)))
    /* the SIM: in his hand (at the phone's depth while he works on one), seated in the slot between */
    rootAt(cq, root)
    const a = armR(cq)
    const w = down07(cq)
    const b2: Body = { ...ab, root: root.clone() }
    holdProp(sim, 'R', b2, a, camera, 0.06, 0, hw, lerp(-0.3, PZ07, sm(w)))
    sim.position.x -= SW * 0.5
    /* at the tray the card is exactly in line with it (and stays in the phone once he lets go) */
    const st = seated07(c)
    simAt(c, tgt)
    tgt.z = PZ07 - 0.004
    const holding = st < 0.98 || w > 0.97
    if (!holding) sim.position.copy(tgt)
    else sim.position.lerp(tgt, sm(w))
    sim.rotation.set(-0.12, 0, 0)
    sim.visible = !(st > 0.99 && !holding)
    front(null, w > 0.85 ? a : null, 0, seg(w, 0.88, 0.99))
  }
}

/* ------------------------------------------------------------------ T07 concept: one image, three clusters, a crane */

/** a container image: a ribbed blue box with white end doors and a layers emblem (three bars) on its side */
function imageBox() {
  const g = new THREE.Group()
  const side = canvasTex(96, 56, (q) => {
    rr(q, 0, 0, 96, 56, 4, C.brand)
    q.fillStyle = 'rgba(255,255,255,0.14)'
    for (let k = 0; k < 12; k++) q.fillRect(4 + k * 8, 4, 3, 48)
    rr(q, 30, 12, 36, 32, 6, '#FFFFFF')
    for (let k = 0; k < 3; k++) rr(q, 36, 17 + k * 9, 24, 6, 3, k === 0 ? C.brand : k === 1 ? '#5B88FF' : '#9FB8F5')
  })
  const end = canvasTex(56, 56, (q) => {
    rr(q, 0, 0, 56, 56, 4, '#F4F7FD')
    q.strokeStyle = '#C9D3E6'
    q.lineWidth = 3
    q.strokeRect(6, 6, 20, 44)
    q.strokeRect(30, 6, 20, 44)
  })
  const sm1 = basic(side, { transparent: false })
  const em = basic(end, { transparent: false })
  const top = mat('#2449B8', { roughness: 0.4 })
  g.add(box(0.3, 0.16, 0.16, [em, em, top, top, sm1, sm1], [0, 0.08, 0], 0))
  const lightM = glowM('#7FE0A6', '#2449B8')
  g.add(flat(box(0.24, 0.012, 0.012, lightM, [0, 0.165, 0.074], 0.004)))
  return { g, lightM }
}
/** a cluster platform: a base of its own shape, three nodes round a socket, the provider's mark on a tile in front */
function cluster(scene: THREE.Scene, x: number, shape: 'hex' | 'round' | 'square', col: string, mark: string, redraw: () => void) {
  const g = new THREE.Group()
  g.position.set(x, 0, 0)
  scene.add(g)
  const baseM = mat(col, { roughness: 0.45 })
  if (shape === 'square') g.add(box(0.74, 0.16, 0.74, baseM, [0, 0.08, 0], 0.05))
  else {
    const b = cyl(0.42, 0.44, 0.16, baseM, [0, 0.08, 0], shape === 'hex' ? 6 : 40)
    if (shape === 'hex') b.rotation.y = Math.PI / 6
    g.add(b)
  }
  g.add(shape === 'square' ? box(0.66, 0.02, 0.66, mat('#F4F7FD', { roughness: 0.4 }), [0, 0.17, 0], 0.03) : cyl(0.37, 0.37, 0.02, mat('#F4F7FD', { roughness: 0.4 }), [0, 0.17, 0], shape === 'hex' ? 6 : 40).rotateY(shape === 'hex' ? Math.PI / 6 : 0))
  /* the socket: a ring in the deck */
  const ringM = glowM('#5EDB8E', '#C9D5EC')
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 10, 40), ringM)
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.185
  g.add(ring)
  /* three nodes behind and beside the socket, each with a light and a pod that pops up when the image runs */
  const nodes: { m: THREE.MeshStandardMaterial; pod: THREE.Mesh }[] = []
  const at: [number, number][] = [[-0.26, -0.26], [0, -0.3], [0.26, -0.26]]
  for (const [nx, nz] of at) {
    g.add(box(0.15, 0.2, 0.12, mat('#1F2E63', { roughness: 0.4 }), [nx, 0.28, nz], 0.015))
    const m = glowM('#7FA4FF', '#3A4458')
    for (let r = 0; r < 2; r++) g.add(flat(box(0.1, 0.014, 0.006, m, [nx, 0.25 + r * 0.06, nz + 0.063], 0.004)))
    const pod = box(0.08, 0.08, 0.08, mat('#5B88FF', { roughness: 0.35, emissive: new THREE.Color('#2D63FB'), emissiveIntensity: 0.45 }), [nx, 0.44, nz], 0.016)
    pod.visible = false
    g.add(pod)
    nodes.push({ m, pod })
  }
  const tile = markTile(mark, redraw, 0.2)
  tile.position.set(0, 0.09, shape === 'square' ? 0.38 : 0.43)
  g.add(tile)
  return { g, ringM, nodes, socket: new THREE.Vector3(x, 0.185, 0) }
}

const CX07 = [-0.92, 0, 0.92]
const RAIL_Y = 1.28
function setupT07Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  scene.background = new THREE.Color('#EEF3FB')
  setCam(camera, [0, 2.15, 3.95], [0, 0.48, 0], 31)
  lights(scene, [0, 0.6, 0], 2.0, 3)
  scene.add(floorPlane(12, 10, mat('#ffffff', { map: tileTex('#E8EEF8', '#D8E1F1', 2, [12, 10]), roughness: 0.85 }), [0, 0, 0]))
  const cls = [cluster(scene, CX07[0], 'hex', '#2C3E7A', eksMark, redraw), cluster(scene, CX07[1], 'round', '#2D63FB', aksMark, redraw), cluster(scene, CX07[2], 'square', C.tealDark, gkeMark, redraw)]
  /* the crane: a rail on two posts, a trolley, a cable, a claw with two fingers */
  const steel = mat('#8E98AA', { metalness: 0.5, roughness: 0.35 })
  scene.add(box(2.56, 0.06, 0.08, steel, [0, RAIL_Y, -0.02], 0.01))
  for (const s of [-1, 1]) scene.add(box(0.06, RAIL_Y, 0.06, steel, [s * 1.27, RAIL_Y / 2, -0.02], 0.01))
  const trolley = box(0.16, 0.08, 0.14, mat('#F2B33D', { roughness: 0.4 }), [0, RAIL_Y - 0.06, -0.02], 0.015)
  scene.add(trolley)
  const cable = cyl(0.006, 0.006, 1, mat('#2C3545', { roughness: 0.5 }), [0, 0, 0], 8)
  scene.add(flat(cable))
  const claw = new THREE.Group()
  claw.add(box(0.38, 0.035, 0.08, mat('#F2B33D', { roughness: 0.4 }), [0, 0, 0], 0.01))
  claw.add(box(0.1, 0.05, 0.1, mat('#C8891A', { roughness: 0.4 }), [0, 0.03, 0], 0.01))
  const fingers = [-1, 1].map((s) => {
    const f = new THREE.Group()
    f.position.set(s * 0.172, -0.015, 0)
    f.add(box(0.016, 0.1, 0.05, mat('#5C6678', { metalness: 0.5, roughness: 0.3 }), [0, -0.05, 0], 0.004))
    claw.add(f)
    return { f, s }
  })
  scene.add(claw)
  const img = imageBox()
  scene.add(img.g)
  const clk = slideClock('S27T07', scene, devHold(HOLD07), [])
  const CARRY_Y = 0.85
  return (t: number) => {
    const c = mod(clk.time(t), L07)
    const k = slotX07(c)
    const a = Math.floor(Math.min(k, 1.999))
    const x = lerp(CX07[a], CX07[a + 1], k - a)
    /* the image's foot: carried high, lowered to the socket, seated */
    const d = down07(c)
    const s = seated07(c)
    const socketY = 0.185
    const yCarry = lerp(CARRY_Y, socketY + 0.1, sm(d))
    const yImg = s > 0 ? lerp(socketY + 0.1, socketY, s) : yCarry
    /* the claw: holds the image while carrying and lowering; opens and rises once it is seated, then comes back for it */
    const holding = s < 0.98 || d > 0.97
    const clawY = (holding ? yImg : lerp(socketY + 0.1, CARRY_Y, 0.6)) + 0.2
    const clawYs = lerp(clawY, yImg + 0.2, holding ? 1 : sm(d))
    img.g.position.set(s > 0.02 && !holding ? CX07[phase07(c).i] : x, yImg, 0)
    trolley.position.x = x
    claw.position.set(x, clawYs, 0)
    cable.position.set(x, (RAIL_Y - 0.1 + clawYs) / 2, -0.02)
    cable.scale.y = Math.max(0.01, RAIL_Y - 0.1 - clawYs)
    /* the fingers open as the claw lets go and close as it comes down for the image (they snapped open and shut) */
    const ph = phase07(c)
    const open = c < O07[0] ? 0 : hold(ph.u, P07.release[0], P07.release[1], P07.grab[0] - 0.15, P07.grab[0])
    fingers.forEach((f) => (f.f.rotation.z = f.s * 0.5 * open))
    img.g.rotation.y = 0.15 * Math.sin(c * wl(2, L07)) * (1 - s)
    /* each cluster runs the image while it is seated there */
    cls.forEach((cl, i) => {
      const w = awake07(c, i)
      cl.ringM.emissiveIntensity = 1.4 * w
      cl.nodes.forEach((n, j) => {
        const on = clamp01(w * 3 - j * 0.6)
        n.m.emissiveIntensity = on * 1.6 * (0.7 + 0.3 * Math.sin(c * wl(8, L07) + j))
        n.pod.visible = on > 0.02
        n.pod.scale.setScalar(Math.max(0.001, pop(c, O07[i] + P07.wake[0] + j * 0.2) * on))
        n.pod.position.y = 0.44 + 0.015 * Math.sin(c * wl(4, L07) + j)
      })
    })
    img.lightM.emissiveIntensity = 1.8 * Math.max(awake07(c, 0), awake07(c, 1), awake07(c, 2))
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
  H_T01Everyday: card('S27T01', setupT01Everyday, devHold(HOLD01)),
  H_T01Concept: card('S27T01', setupT01Concept, devHold(HOLD01)),
  H_T04Everyday: card('S27T04', setupT04Everyday, devHold(HOLD04)),
  H_T04Concept: card('S27T04', setupT04Concept, devHold(HOLD04)),
  H_T07Everyday: card('S27T07', setupT07Everyday, devHold(HOLD07)),
  H_T07Concept: card('S27T07', setupT07Concept, devHold(HOLD07)),
}
export const css = ''
