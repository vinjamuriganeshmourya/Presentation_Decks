/**
 * Session 32 (Emerging Cloud Trends): the 3D analogy pair. No words on either card.
 *   T01-AN  an online order that payment, stock and delivery each answer in their own time / an event on a bus that
 *           three services each handle in their own time
 * The helpers down to the scene are Session 31's custom/h.tsx, only the ones used here.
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
  frontM.customProgramCacheKey = () => 's32h-front-' + key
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
const lookAt = (p: Pose, x: number, w: number, y = 0) => {
  to(p, 'headTurn', x * 0.5, w)
  to(p, 'lookX', x, w)
  to(p, 'headNod', y * 0.25, w)
  to(p, 'lookY', y, w)
}


const COURIER_CAP = (
  <g data-part="cap">
    <path d="M -58 -44 C -62 -108 62 -108 58 -44 Z" fill="#2D63FB" stroke="#0146C7" strokeWidth={3} />
    <path d="M -60 -46 Q 0 -66 60 -46 L 74 -30 Q 0 -52 -74 -30 Z" fill="#0146C7" />
    <circle cx={0} cy={-74} r={9} fill="#FFFFFF" />
  </g>
)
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
const tileFloor = () => tileTex('#EEF3FF', '#CFDCF7', 2, [6, 5])


/** k 0..1 on an arc from a to b */
const arc = (m: THREE.Object3D, a: V3, b: V3, k: number, up: number, camera: THREE.Camera) => {
  m.visible = k > 0.001 && k < 0.999
  const e = sm(k)
  m.position.set(lerp(a[0], b[0], e), lerp(a[1], b[1], e) + up * Math.sin(Math.PI * e), lerp(a[2], b[2], e))
  m.scale.setScalar(Math.min(1, k * 7, (1 - k) * 7))
  m.quaternion.copy(camera.quaternion)
}
const techRoom = (scene: THREE.Scene) => { scene.background = new THREE.Color('#E6EFFF'); return room(scene, { wall: '#D5E2FF', floor: tileFloor(), trim: '#FFFFFF', wallZ: -1.4, glow: 0.62 }) }
const stage = (kit: StageKit) => { setCam(kit.camera, [0, 1.65, 5.5], [0, 1.24, -0.5], 32); lights(kit.scene, [0, 1, 0], 1.8, 4) }

/* ================================================================== T01 · an online order / an event on a bus */
/* one clock: 0.4 the order is made, 1.0 to 1.9 the event reaches all three at once, then each takes its own time */
const L01 = 7.4
const F01 = 148 // 20 drawings a second: at 10 the arms moved in visible jumps
const HOLD01 = 4.4
const ARRIVE = 1.9
/** the reset at the end of the loop: a moved thing shrinks away, changes place unseen, and is back (it never slides home) */
const SWAP = 7.1
const swap = (c: number) => Math.max(0.001, 1 - hold(c, 6.9, SWAP - 0.02, SWAP + 0.02, 7.3))
/** when each of the three starts and ends its own work: payment, inventory, delivery */
const WORK: [number, number][] = [[2.0, 3.0], [2.1, 4.1], [2.2, 5.5]]
const SX = [-0.56, 0.4, 1.36]
const done = (c: number, i: number) => (c > 7.0 ? 1 - seg(c, 7.0, 7.3) : pop(c, WORK[i][1]))
const work = (c: number, i: number) => clamp01((c - WORK[i][0]) / (WORK[i][1] - WORK[i][0]))
type Glyph = (g: CanvasRenderingContext2D) => void
/** the three signs, on a 100 x 100 box: a bank card, a box, a van */
const SIGNS: Glyph[] = [
  (g) => { rr(g, 12, 26, 76, 50, 9, '#FFFFFF'); rr(g, 12, 38, 76, 11, 0, '#22304F'); rr(g, 22, 60, 26, 7, 3, '#F2B33D') },
  (g) => { rr(g, 18, 26, 64, 56, 6, '#E3AE6C'); rr(g, 18, 26, 64, 15, 6, '#C98F4C'); rr(g, 43, 26, 14, 24, 2, '#FFFFFF') },
  (g) => { rr(g, 8, 30, 52, 38, 6, '#FFFFFF'); rr(g, 58, 42, 32, 26, 7, '#FFD06A'); rr(g, 70, 47, 14, 10, 3, '#CFE3FF'); g.fillStyle = '#22304F'; for (const x of [26, 72]) { g.beginPath(); g.arc(x, 70, 9, 0, TAU); g.fill() } },
]
const signTex = (i: number, bg: string) => canvasTex(100, 100, (g) => { rr(g, 0, 0, 100, 100, 18, bg); SIGNS[i](g) })
/** the event: an orange envelope with a soft glow */
const envTex = () => canvasTex(96, 72, (g) => {
  rr(g, 3, 3, 90, 66, 11, '#FF8A3D')
  g.strokeStyle = '#FFFFFF'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'
  g.beginPath(); g.moveTo(15, 18); g.lineTo(48, 43); g.lineTo(81, 18); g.stroke()
})
function envelopes(scene: THREE.Scene, n: number, size: number) {
  const tex = envTex()
  return Array.from({ length: n }, () => { const m = picture(tex, size, size * 0.75, [0, 0, 0], { depthTest: false }); m.visible = false; m.renderOrder = 8; scene.add(m); return m })
}
/** a small round-topped van, its front to the right */
function van() {
  const g = new THREE.Group()
  g.add(box(0.34, 0.22, 0.2, mat('#2D63FB', { roughness: 0.35 }), [-0.07, 0.19, 0], 0.03), box(0.16, 0.16, 0.19, mat('#5B8CFF', { roughness: 0.35 }), [0.18, 0.16, 0], 0.035))
  g.add(flat(box(0.075, 0.07, 0.195, mat('#D6E8FF', { roughness: 0.2 }), [0.215, 0.195, 0], 0.012)), flat(box(0.2, 0.07, 0.205, mat('#FFFFFF'), [-0.07, 0.2, 0], 0.01)))
  const wheels = [-0.15, 0.16].map((x) => { const w = new THREE.Group(); const t = cyl(0.055, 0.055, 0.215, mat('#22304F'), [0, 0, 0]); t.rotation.x = Math.PI / 2; const hub = box(0.05, 0.014, 0.225, mat('#C9D3E6'), [0, 0, 0]); w.add(t, hub); w.position.set(x, 0.058, 0); g.add(w); return w })
  return { g, wheels }
}
function setupT01Everyday(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  stage(kit)
  scene.background = new THREE.Color('#FFF3E2')
  room(scene, { wall: '#FBE8CC', floor: tileTex('#FFFDF8', '#EFDDBE', 2, [6, 5]), trim: '#FFFFFF', wallZ: -1.7, glow: 0.6 })
  const tick = tickTex()
  const CZ = -0.55, TOP = 0.8
  /* three desks, each its own colour, its sign on the wall above */
  const tone = ['#22A95B', '#F29A4A', '#2D63FB'], pale = ['#CDEFDB', '#FFDDBE', '#CFDDFF']
  SX.forEach((x, i) => {
    scene.add(box(0.86, TOP - 0.05, 0.46, mat(pale[i], { roughness: 0.6 }), [x, (TOP - 0.05) / 2, CZ], 0.02), box(0.92, 0.05, 0.52, mat('#FFFFFF', { roughness: 0.4 }), [x, TOP - 0.025, CZ], 0.015))
    scene.add(flat(box(0.6, 0.06, 0.012, mat(tone[i]), [x, 0.42, CZ + 0.236], 0.01)))
    scene.add(picture(signTex(i, tone[i]), 0.42, 0.42, [x, 2.42, -1.63]))
  })
  const ticks = SX.map(() => { const b = badge(tick, 0.27); scene.add(b); return b })
  /* payment: a card reader and the card that comes to it */
  const pay = new THREE.Group()
  const scr = glowM('#22C55E', '#BFF3D3')
  pay.add(box(0.22, 0.3, 0.09, mat('#26325C', { roughness: 0.4 }), [0, 0.15, 0], 0.025), flat(box(0.16, 0.09, 0.012, scr, [0, 0.23, 0.05], 0.008)))
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) pay.add(flat(box(0.035, 0.026, 0.012, mat('#C9D3E6'), [-0.05 + k * 0.05, 0.15 - r * 0.04, 0.05], 0.004)))
  pay.position.set(SX[0] + 0.12, TOP, CZ + 0.06)
  const cardM = box(0.2, 0.13, 0.012, mat('#F2B33D', { roughness: 0.35 }), [0, 0, 0], 0.01)
  cardM.add(flat(box(0.2, 0.028, 0.014, mat('#22304F'), [0, 0.03, 0])))
  scene.add(pay, cardM)
  /* inventory: a rack of boxes beside the clerk; one comes down to the desk */
  const box1 = () => { const g = new THREE.Group(); g.add(box(0.22, 0.18, 0.18, mat('#E3AE6C', { roughness: 0.8 }), [0, 0.09, 0], 0.01), flat(box(0.05, 0.184, 0.184, mat('#FFFFFF', { roughness: 0.6 }), [0, 0.09, 0]))); return g }
  const st = [box1(), box1(), box1()] // two stacked, and the one the clerk brings up from under the desk
  st[0].position.set(SX[1] - 0.26, TOP, CZ); st[1].position.set(SX[1] - 0.26, TOP + 0.185, CZ); scene.add(...st)
  /* delivery: the van on its desk */
  const v = van()
  scene.add(v.g)
  const HB = devHold(HOLD01)
  /* the people */
  const me = body(who(CAST_PRESETS.arjun, { name: 'Customer', outfit: { top: 'tshirt', topColor: '#7C6CF0', bottom: 'jeans', bottomColor: '#33427A' } }), [-1.44, 0, 0.12], 1.56)
  const staff: [CharacterConfig, ((k: Skin) => Skin) | undefined][] = [
    [who(CAST_PRESETS.meera, { name: 'Payment', outfit: { top: 'blouse', topColor: '#22A95B' }, accessories: { glasses: 'round' } }), undefined],
    [who(CAST_PRESETS.rohan, { name: 'Inventory', outfit: { top: 'tshirt', topColor: '#F29A4A' } }), (k) => ({ ...k, top: <>{k.top}{VEST}</> })],
    [who(CAST_PRESETS.dev, { name: 'Delivery', outfit: { top: 'polo', topColor: '#2D63FB' }, accessories: { glasses: 'none' } }), (k) => ({ ...k, hairFront: <>{k.hairFront}{COURIER_CAP}</> })],
  ]
  const bs = staff.map(([cfg], i) => body(cfg, [SX[i], 0, -1.12], 1.6))
  /* the phone: held up in the right hand, tapped by the left */
  const PH = v3([me.root.x + 0.1, 1.0, 0.36])
  const HOLDP = armAt(me, 'R', PH, camera, 'low')
  const TAP = armAt(me, 'L', v3([PH.x - 0.05, PH.y + 0.06, PH.z]), camera, 'low')
  const tapW = (c: number) => hold(c, 0, 0.5, 0.85, 1.45)
  const armsMe = (c: number): [Arm, Arm] => [mixArm(REST, TAP, tapW(c)), HOLDP]
  /*
    Every reach keeps the elbow low at the side and the hand OUTSIDE it, so no arm folds across a chest or wings out:
      payment    the hand lies behind the card and nudges it to the reader
      inventory  the right hand brings a box up from under the desk and sets it down, on its side all the way
      delivery   the hand gives the van one push from behind, then goes back to rest while the van rolls on
  */
  const boxAt = (c: number): V3 => {
    const up = seg(c, 2.15, 2.85), fwd = seg(c, 2.7, 3.35)
    return [SX[1] + 0.25, lerp(0.42, TOP + 0.05, up) - 0.05 * seg(c, 3.0, 3.5), lerp(CZ - 0.37, CZ + 0.04, fwd)]
  }
  const CARD = armAt(bs[0], 'L', v3([SX[0] - 0.31, TOP + 0.12, CZ + 0.1]), camera, 'low')
  const PUSH = armAt(bs[2], 'L', v3([SX[2] - 0.42, TOP + 0.15, CZ + 0.02]), camera, 'low')
  const swing = (a: Arm, k: number): Arm => ({ s: a.s, e: a.e + 14 * k })
  const reach: ((c: number) => { w: number; arm: Arm })[] = [
    (c) => ({ w: hold(c, 1.75, 2.15, 2.9, 3.4), arm: swing(CARD, seg(c, 2.15, 2.5)) }),
    (c) => { const [x, y, z] = boxAt(c); return { w: hold(c, 1.8, 2.2, 3.6, 4.15), arm: armAt(bs[1], 'R', v3([x + 0.15, y + 0.09, z]), camera, 'low') } },
    (c) => ({ w: hold(c, 2.1, 2.6, 2.95, 3.5), arm: swing(PUSH, seg(c, 2.6, 2.95)) }),
  ]
  const sideOf: ('L' | 'R')[] = ['L', 'R', 'L']
  const spMe = person({
    config: me.cfg, seed: 3201, faces: [[0, 'neutral'], [0.7, 'happy'], [1.6, 'thinking'], [5.6, 'happy'], [7.0, 'neutral']], loop: L01, height: me.h, frames: F01, redraw, holdT: HB,
    pose: (p, c) => { const [l, r] = armsMe(c); setArms(p, l, r); grip(p, 'R', 0.8); pointHand(p, tapW(c), 'L'); const up = hold(c, 1.0, 1.3, 6.8, 7.2); lookAt(p, lerp(0.1, 0.8, up), 1, lerp(0.7, 0, up)) },
  })
  const sps = staff.map(([cfg, dress], i) => person({
    config: cfg, dress, seed: 3202 + i, faces: [[0, 'neutral'], [ARRIVE - 0.1, 'surprised'], [WORK[i][0] + 0.35, 'thinking'], [WORK[i][1], 'happy'], [7.0, 'neutral']], loop: L01, height: bs[i].h, frames: F01, redraw, holdT: HB,
    pose: (p, c) => {
      const { w, arm } = reach[i](c), a = mixArm(REST, arm, w)
      setArms(p, sideOf[i] === 'L' ? a : REST, sideOf[i] === 'R' ? a : REST); grip(p, sideOf[i], w * 0.5)
      /* from the shopper to the work and back, the head turning all the way, never jumping */
      const k = hold(c, WORK[i][0] - 0.15, WORK[i][0] + 0.35, WORK[i][1] + 0.1, WORK[i][1] + 0.6)
      lookAt(p, lerp(-0.6, i === 0 ? -0.1 : 0.2, k), 1, lerp(0.1, 0.6, k))
    },
  }))
  const all = [spMe, ...sps]
  all.forEach((sp, i) => { sp.object.position.copy([me, ...bs][i].root); scene.add(sp.object) })
  const phone = new THREE.Group()
  phone.add(box(0.13, 0.24, 0.018, mat('#22304F', { roughness: 0.3 }), [0, 0, 0], 0.02), flat(box(0.036, 0.05, 0.008, mat('#8FB2FF'), [-0.03, 0.08, 0.011], 0.008)))
  scene.add(phone)
  const front = frontArms(scene, spMe, me, camera, 'me', 0.34)
  const bubble = picture(canvasTex(100, 100, (g) => {
    rr(g, 4, 4, 92, 78, 20, '#2D63FB'); g.fillStyle = '#2D63FB'; g.beginPath(); g.moveTo(34, 78); g.lineTo(50, 98); g.lineTo(62, 78); g.fill()
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(20, 24); g.lineTo(31, 24); g.lineTo(39, 52); g.lineTo(70, 52); g.lineTo(77, 32); g.lineTo(34, 32); g.stroke()
    g.fillStyle = '#FFFFFF'; for (const x of [44, 66]) { g.beginPath(); g.arc(x, 64, 5, 0, TAU); g.fill() }
  }), 0.36, 0.36, [me.root.x + 0.02, 2.02, 0.12], { depthTest: false })
  bubble.renderOrder = 8
  scene.add(bubble)
  const env = envelopes(scene, 3, 0.24)
  const hand = new THREE.Vector3()
  const clk = slideClock('S32T01', scene, HB, all)
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    all.forEach((sp) => sp.update(c, camera))
    const f = frameT(c, L01, F01), [al, ar] = armsMe(f)
    handWorld('R', me.sh, ar, me.h, me.root, camera, hand, 0.18)
    phone.position.set(hand.x - 0.005, hand.y + 0.07, hand.z); phone.quaternion.copy(camera.quaternion)
    front(al.s > 12 ? al : null, ar)
    const b0 = hold(c, 0.55, 0.85, 1.3, 1.6)
    bubble.scale.setScalar(Math.max(0.001, b0)); bubble.quaternion.copy(camera.quaternion)
    env.forEach((m, i) => arc(m, [me.root.x + 0.2, 1.5, 0.2], [SX[i], TOP + 0.36, CZ + 0.3], (c - 1.0) / (ARRIVE - 1.0), 0.75 - i * 0.12, camera))
    /* each at its own pace */
    const back = seg(c, 7.0, 7.3), hidden = c > SWAP
    cardM.position.set(lerp(SX[0] - 0.2, SX[0] - 0.05, hold(c, 2.2, 2.55, 2.75, 3.1)), TOP + 0.1, CZ + 0.14); cardM.rotation.set(-0.35, 0, 0)
    scr.emissiveIntensity = c > WORK[0][1] ? 0.9 * (1 - back) : 0.15
    st[2].position.set(...boxAt(hidden ? 0 : c)); st[2].scale.setScalar(swap(c))
    const w2 = hidden ? 0 : seg(c, 2.6, 5.3)
    v.g.position.set(lerp(SX[2] - 0.16, SX[2] + 0.2, w2), TOP, CZ + 0.06); v.g.scale.setScalar(swap(c))
    v.wheels.forEach((w) => (w.rotation.z = -w2 * 9))
    ticks.forEach((b, i) => { b.position.set(SX[i] + 0.3, 2.62, -1.5); showBadge(b, done(c, i), camera) })
  }
}
function setupT01Concept(kit: StageKit): Update {
  const { scene, camera, redraw } = kit
  stage(kit)
  techRoom(scene)
  const tick = tickTex()
  const CZ = -0.72, PX0 = -0.88, X3 = [-0.1, 0.68, 1.46], BUSY = 2.28
  const tone = ['#22A95B', '#F29A4A', '#2D63FB']
  /* the service that publishes, with its cart sign */
  const src = rack(scene, PX0, CZ, 0.62, 1.42, 5)
  /* the bus: one long tube over everything, a drop to each service */
  const glass = new THREE.MeshStandardMaterial({ color: '#BFD3FF', transparent: true, opacity: 0.5, roughness: 0.1, depthWrite: false })
  const pipe = (len: number, r: number, pos: V3, up = false) => { const m = flat(cyl(r, r, len, glass, pos, 32)); if (!up) m.rotation.z = Math.PI / 2; m.renderOrder = 5; scene.add(m) }
  const metal = mat('#33427A', { roughness: 0.35, metalness: 0.3 })
  pipe(X3[2] - PX0 + 0.36, 0.115, [(PX0 + X3[2]) / 2, BUSY, CZ])
  for (const x of [PX0 - 0.2, X3[2] + 0.2]) { const e = cyl(0.14, 0.14, 0.09, metal, [x, BUSY, CZ]); e.rotation.z = Math.PI / 2; scene.add(e) }
  for (const x of [PX0, ...X3]) { const e = cyl(0.135, 0.135, 0.1, metal, [x, BUSY, CZ]); e.rotation.z = Math.PI / 2; scene.add(e) }
  pipe(BUSY - 1.52, 0.055, [PX0, (BUSY + 1.42) / 2, CZ], true)
  X3.forEach((x) => pipe(BUSY - 1.52, 0.055, [x, (BUSY + 1.42) / 2, CZ], true))
  const units = X3.map((x, i) => {
    const u = rack(scene, x, CZ, 0.62, 1.42, 5)
    scene.add(picture(signTex(i, tone[i]), 0.3, 0.3, [x, 0.98, CZ + 0.42]))
    return u
  })
  const cart = canvasTex(100, 100, (g) => {
    rr(g, 0, 0, 100, 100, 18, '#7C6CF0'); g.strokeStyle = '#FFFFFF'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'
    g.beginPath(); g.moveTo(18, 28); g.lineTo(30, 28); g.lineTo(40, 62); g.lineTo(74, 62); g.lineTo(82, 38); g.lineTo(33, 38); g.stroke()
    g.fillStyle = '#FFFFFF'; for (const x of [46, 70]) { g.beginPath(); g.arc(x, 76, 6, 0, TAU); g.fill() }
  })
  scene.add(picture(cart, 0.3, 0.3, [PX0, 0.98, CZ + 0.42]))
  const ticks = X3.map(() => { const b = badge(tick, 0.27); scene.add(b); return b })
  const env = envelopes(scene, 3, 0.21)
  const glow = halo('rgba(255,138,61,0.95)', 0.6)
  scene.add(glow)
  const HB = devHold(HOLD01)
  const b = body(who(CAST_PRESETS.kabir, { name: 'Engineer', outfit: { top: 'shirt', topColor: '#FC963C', bottom: 'trousers', bottomColor: '#2C3C81' } }), [-1.5, 0, 0.1], 1.56)
  /* the elbow stays below the shoulder and the forearm lifts out to the cart sign; the same way down */
  const POINT: Arm = { s: 32, e: -62 }
  const pointW = (c: number) => hold(c, 0, 0.6, 1.0, 1.65)
  const sp = person({
    config: b.cfg, seed: 3206, faces: [[0, 'neutral'], [0.7, 'happy'], [1.6, 'thinking'], [5.6, 'happy'], [7.0, 'neutral']], loop: L01, height: b.h, frames: F01, redraw, holdT: HB,
    pose: (p, c) => { const w = pointW(c); setArms(p, REST, mixArm(REST, POINT, w)); pointHand(p, w, 'R'); lookAt(p, 0.8, 1, -0.5 * hold(c, 0.9, 1.3, 1.9, 2.4)) },
  })
  sp.object.position.copy(b.root)
  scene.add(sp.object)
  /* the event rises, rides the bus and drops into all three, landing at the same moment */
  const path = (i: number, k: number): V3 => {
    const pts: V3[] = [[PX0, 1.5, CZ + 0.2], [PX0, BUSY, CZ + 0.2], [X3[i], BUSY, CZ + 0.2], [X3[i], 1.5, CZ + 0.2]]
    const s = k < 0.25 ? 0 : k < 0.78 ? 1 : 2, u = sm(s === 0 ? k / 0.25 : s === 1 ? (k - 0.25) / 0.53 : (k - 0.78) / 0.22)
    return [lerp(pts[s][0], pts[s + 1][0], u), lerp(pts[s][1], pts[s + 1][1], u), pts[s][2]]
  }
  const clk = slideClock('S32T01', scene, HB, [sp])
  return (t: number) => {
    const c = mod(clk.time(t), L01)
    sp.update(c, camera)
    const k = (c - 0.8) / (ARRIVE + 0.1 - 0.8)
    env.forEach((m, i) => { m.visible = k > 0 && k < 1; m.position.set(...path(i, clamp01(k))); m.quaternion.copy(camera.quaternion) })
    glow.position.set(...path(0, clamp01(k / 1.6))); glow.quaternion.copy(camera.quaternion); setOp(glow, 0)
    src.forEach((u, i) => blink(u.leds, c, L01, i))
    units.forEach((un, i) => { const n = c > 7.0 ? 0 : work(c, i) * 5; un.forEach((u, j) => { const on = clamp01(n - j); u.face.color.set('#4A5D9C').lerp(new THREE.Color(tone[i]), on * 0.75); blink(u.leds, c, L01, i * 3 + j, 0.25 + 0.75 * on) }) })
    ticks.forEach((m, i) => { m.position.set(X3[i] + 0.24, 1.36, CZ + 0.5); showBadge(m, done(c, i), camera) })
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
  T01Everyday: card('S32T01', setupT01Everyday, devHold(HOLD01)),
  T01Concept: card('S32T01', setupT01Concept, devHold(HOLD01)),
}
