import type { CSSProperties, ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Wire, Junction, Token, keyframes, tag, heading, useHeld, useHot, type Pt } from '@/engine/figkit'
import vpcMark from '../images/aws-vpc.svg'
import subnetMark from '../images/aws-subnet.svg'
import instanceMark from '../images/aws-ec2-instance.svg'
import ec2Mark from '../images/aws-ec2.svg'
import s3Mark from '../images/aws-s3.svg'
import ddbMark from '../images/aws-dynamodb.svg'

/*
 * SESSION 24 · Infrastructure as Code · builder E: the dependency graph and the Terraform workflow loop.
 * Standing corrections 13-17 and the S24 brief: 3D icons and official marks on white plinth tiles, tags in the deck
 * font, >= 20 px padding inside the stage, orthogonal wires computed from the same constants as the boxes, a flow
 * token on every live wire, the lit item walking first -> last -> first after the build (starting on the LAST item).
 * Loops animate transform / opacity on HTML elements only. Held (?still): the full final state, nothing lit, nothing
 * moving. Class prefix `s24e-`.
 *
 *   slide 31 E_T12   566 x 330  graph: VPC -> Subnet -> Instance, Security Group independent under VPC;
 *                               1 the four nodes arrive, 2 the edges draw in build order
 *   slide 32 E_T12B  566 x 330  the same graph: 3 VPC and Security Group build together (two rings fill at once),
 *                               then Subnet, then Instance; 4 a dashed faded cycle edge Instance -> Subnet, orange stop
 *   slide 35 E_T13   566 x 380  the workflow loop: Init -> Plan -> Apply -> (Code Change) -> Plan, the AWS account
 *                               Apply builds into, Destroy as a separate exit under the loop, the State File in the
 *                               middle; 1 init, 2 plan, 3 apply, 4 destroy
 *   slide 38 E_T15   566 x 380  the same loop at Apply: 1 the `yes` confirmation prompt before Apply, 2 a saved Plan
 *                               File riding into Apply (the prompt skipped); EC2 and S3 light as they are built
 *   slide 39 E_T15B  566 x 380  the same loop at Destroy: 3 every tracked resource fades together, 4 the warning
 *                               pulses, the database's data drops into the bin, Non-Production first, Production faint
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K = keyframes('s24e')
const KF: string[] = []
const BLUE = colors.brand
const LIT = `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -12px rgba(255,138,61,0.7)`
const RIM = 'inset 0 0 0 1.5px #D3DEF6, 0 12px 24px -16px rgba(31,64,140,0.34)'
const MONO = fonts.mono

const stepOf = (p: Record<string, unknown>) => Number(p.step ?? 0)
const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })

/** the build: the step, the lit item, held. The walk after the build starts on the LAST item. */
function useBuild(p: Record<string, unknown>, period: number) {
  const cnt = Number(p.steps ?? 1)
  const held = useHeld()
  const step = held ? cnt : stepOf(p)
  const raw = useHot(cnt, stepOf(p), period)
  const hot = raw >= 0 && stepOf(p) >= cnt ? (raw + cnt - 1) % cnt : raw
  return { step, hot, held, s: (n: number) => step >= n }
}

/** a CSS loop class from raw keyframe stops; held frames drop it (the `s24e-a` marker) */
function loop(name: string, period: number, stops: string, timing = 'linear') {
  const cls = `s24e-${name}`
  KF.push(`@keyframes ${cls} { ${stops} }\n.${cls} { animation: ${cls} ${period}s ${timing} infinite; }`)
  return `${cls} s24e-a`
}
const pc = (t: number, period: number) => `${Math.max(0, Math.min(100, (t / period) * 100)).toFixed(2)}%`

/* ------------------------------------------------------------------ pieces */

type TagPos = 'below' | 'above' | 'right'

/** an icon (or a mark) on its plinth, the TILE centred on (x, y), its tag below / above / to the right */
function Node({ x, y, label, icon, mark, size = 50, k = 0.74, on = true, lit = false, loop: lp = 'bob', d = 0, t, pos = 'below', w = 130, tagSize = 14, delay = 0, dim = 1, z = 4, children }: { x: number; y: number; label?: string; icon?: Ico3DName; mark?: string; size?: number; k?: number; on?: boolean; lit?: boolean; loop?: Loop; d?: number; t?: number; pos?: TagPos; w?: number; tagSize?: number; delay?: number; dim?: number; z?: number; children?: ReactNode }) {
  const instant = useInstant()
  const tile = mark ? <MarkTile src={mark} size={size} lit={lit} /> : <Plinth size={size} lit={lit}><Ico3D name={icon ?? 'doc'} size={Math.round(size * k)} loop={lp} d={d} t={t} /></Plinth>
  const inner = (
    <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
      <div style={{ display: 'grid', placeItems: 'center', opacity: dim, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>{tile}</div>
      {children}
    </div>
  )
  const label_ = label ? <span style={{ ...tag(tagSize), opacity: dim < 1 ? Math.max(dim, 0.55) : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>{label}</span> : null
  if (pos === 'right') {
    return (
      <Show on={on} delay={delay} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, height: size, zIndex: z, display: 'flex', alignItems: 'center', gap: 8 }}>
        {inner}
        {label_}
      </Show>
    )
  }
  const lh = Math.round(tagSize * 1.15)
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x - w / 2, width: w, top: pos === 'above' ? y - size / 2 - 6 - lh : y - size / 2, zIndex: z, display: 'flex', flexDirection: pos === 'above' ? 'column-reverse' : 'column', alignItems: 'center', gap: 6 }}>
      {inner}
      {label_}
    </Show>
  )
}

/** a white disc holding a 3D icon, centred on (x, y) */
function Disc({ x, y, icon, size = 28, on = true, lit = false, loop: lp = 'pulse', t = 2.4, z = 7, pulse }: { x: number; y: number; icon: Ico3DName; size?: number; on?: boolean; lit?: boolean; loop?: Loop; t?: number; z?: number; pulse?: string }) {
  const instant = useInstant()
  return (
    <span style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, zIndex: z, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.6)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 520ms ${EASE}` }}>
      {pulse && <span aria-hidden className={pulse} style={{ position: 'absolute', inset: -6, borderRadius: 99, background: `radial-gradient(closest-side, ${ORANGE}66, ${ORANGE}00)` }} />}
      <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#FFFFFF', boxShadow: lit ? `inset 0 0 0 2.5px ${ORANGE}, 0 4px 10px -5px rgba(255,138,61,0.7)` : '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        <Ico3D name={icon} size={size - 8} loop={lp} t={t} />
      </span>
    </span>
  )
}

/** a white disc carrying a mini 3D icon along a `ride` class; nothing on held frames */
function Rider({ cls, icon, size = 26, on = true }: { cls: string; icon: Ico3DName; size?: number; on?: boolean }) {
  const held = useHeld()
  if (held || !on) return null
  return (
    <span aria-hidden style={{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, zIndex: 8, pointerEvents: 'none' }}>
      <span className={cls} style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -4px rgba(31,64,140,0.55), inset 0 0 0 1px #D3DEF6', opacity: 0 }}>
        <Ico3D name={icon} size={size - 6} loop="none" />
      </span>
    </span>
  )
}

/** an orange ring over a tile whose opacity is driven by a loop class (a resource lighting as it is built) */
function RingLoop({ x, y, s, cls, on }: { x: number; y: number; s: number; cls: string; on: boolean }) {
  const held = useHeld()
  if (held || !on) return null
  return <span aria-hidden className={cls} style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: Math.round(s * 0.28), boxShadow: LIT, opacity: 0, zIndex: 6, pointerEvents: 'none' }} />
}

/** a wire on its own layer (z 2), under the tiles */
const W = (props: Parameters<typeof Wire>[0]) => (
  <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}><Wire {...props} /></div>
)

/* ================================================================== slides 31-32 · the dependency graph */

/*
 * 566 x 330. Each graph node is a pale circle (r 38) holding its mark on a plinth; the tag sits under the circle.
 * Chain row y 112: VPC (92) -> Subnet (283) -> Instance (474). Security Group (92, 244) under VPC: no edge, it waits
 * for nothing, so it is built in the same wave as VPC. Edges run circle edge to circle edge. The rejected cycle leaves
 * Instance's top, runs over the chain at y 38 and comes down onto Subnet's top, dashed and faded, an orange stop on it.
 */
const G = { W: 566, H: 330, R: 38, TS: 50, Y1: 112, Y2: 244, CYC: 38, PER: 6 }
const GX = [92, 283, 474]
const G_NODES: { x: number; y: number; label: string; mark?: string; icon?: Ico3DName }[] = [
  { x: GX[0], y: G.Y1, label: 'VPC', mark: vpcMark },
  { x: GX[1], y: G.Y1, label: 'Subnet', mark: subnetMark },
  { x: GX[2], y: G.Y1, label: 'Instance', mark: instanceMark },
  { x: GX[0], y: G.Y2, label: 'Security Group', icon: 'firewall' },
]
const G_E: Pt[][] = [
  [[GX[0] + G.R, G.Y1], [GX[1] - G.R, G.Y1]],
  [[GX[1] + G.R, G.Y1], [GX[2] - G.R, G.Y1]],
]
const G_CYCLE: Pt[] = [[GX[2], G.Y1 - G.R], [GX[2], G.CYC], [GX[1], G.CYC], [GX[1], G.Y1 - G.R]]
const G_STOP: Pt = [(GX[1] + GX[2]) / 2, G.CYC]
/* T12 walk: a token runs VPC -> Subnet, then Subnet -> Instance */
const G_W = [K.ride('t12w0', G_E[0], 0.1, 1.0, 2.6), K.ride('t12w1', G_E[1], 1.3, 2.2, 2.6)]
/* T12-B build replay (6 s): wave 1 (VPC + Security Group) 0.2-1.4, edge 1.4-2.0, Subnet 2.0-3.2, edge 3.2-3.8,
   Instance 3.8-5.0, held full to 5.5, fade out by 5.85, restart at once */
const WAVES: [number, number][] = [[0.2, 1.4], [2.0, 3.2], [3.8, 5.0]]
const G_B = [K.ride('t12b0', G_E[0], 1.4, 2.0, G.PER), K.ride('t12b1', G_E[1], 3.2, 3.8, G.PER)]
/* the refused cycle: an orange token leaves Instance and dies on the stop */
const G_C = K.ride('t12c', [G_CYCLE[0], G_CYCLE[1], [G_STOP[0] + 16, G.CYC]], 0.3, 1.5, 3.2, 0.5)

const RING = WAVES.map(([a, b], i) => {
  const P = G.PER
  const m = (a + b) / 2
  return {
    wrap: loop(`rw${i}`, P, `0%, ${pc(a - 0.05, P)} { opacity: 0 } ${pc(a, P)} { opacity: 1 } ${pc(5.5, P)} { opacity: 1 } ${pc(5.85, P)}, 100% { opacity: 0 }`),
    r1: loop(`ra${i}`, P, `0%, ${pc(a, P)} { transform: rotate(0deg) } ${pc(m, P)}, 100% { transform: rotate(180deg) }`),
    r2: loop(`rb${i}`, P, `0%, ${pc(m, P)} { transform: rotate(0deg) } ${pc(b, P)}, 100% { transform: rotate(180deg) }`),
  }
})

/** a progress ring over a node's circle: two half-rings turning inside half-width clips (transform only) */
function BuildRing({ x, y, wave, on }: { x: number; y: number; wave: number; on: boolean }) {
  const held = useHeld()
  const D = G.R * 2
  const ring: CSSProperties = { display: 'block', width: D, height: D, borderRadius: '50%', boxShadow: `inset 0 0 0 3.5px ${BLUE}` }
  if (!on) return null
  if (held) return <span aria-hidden style={{ ...box(x - G.R, y - G.R, D, D), ...ring, zIndex: 3 }} />
  const c = RING[wave]
  return (
    <span aria-hidden className={c.wrap} style={{ ...box(x - G.R, y - G.R, D, D), zIndex: 3, opacity: 0, pointerEvents: 'none' }}>
      <span style={box(G.R, 0, G.R, D, { overflow: 'hidden' })}>
        <span className={c.r1} style={box(-G.R, 0, D, D, { transformOrigin: '50% 50%' })}>
          <span style={box(0, 0, G.R, D, { overflow: 'hidden' })}><span style={ring} /></span>
        </span>
      </span>
      <span style={box(0, 0, G.R, D, { overflow: 'hidden' })}>
        <span className={c.r2} style={box(0, 0, D, D, { transformOrigin: '50% 50%' })}>
          <span style={box(G.R, 0, G.R, D, { overflow: 'hidden' })}><span style={{ ...ring, marginLeft: -G.R }} /></span>
        </span>
      </span>
    </span>
  )
}

/** the four nodes: circle, plinth tile, tag under the circle */
function GraphNodes({ on, lit }: { on: boolean; lit: (i: number) => boolean }) {
  const instant = useInstant()
  return (
    <>
      {G_NODES.map((n, i) => (
        <div key={n.label}>
          <span aria-hidden style={{ ...box(n.x - G.R, n.y - G.R, G.R * 2, G.R * 2), zIndex: 1, borderRadius: '50%', background: 'radial-gradient(circle at 38% 32%, #FFFFFF 0%, #E7EEFF 100%)', boxShadow: 'inset 0 0 0 2px #C9D7F5, 0 12px 22px -16px rgba(31,64,140,0.45)' }} />
          <Show on={on} delay={i * 130} style={{ ...box(n.x - G.TS / 2, n.y - G.TS / 2, G.TS, G.TS), zIndex: 4, display: 'grid', placeItems: 'center' }}>
            {n.mark ? <MarkTile src={n.mark} size={G.TS} scale={0.66} lit={lit(i)} /> : <Plinth size={G.TS} lit={lit(i)}><Ico3D name={n.icon ?? 'cube'} size={38} loop="bob" d={0.4} t={3.2} /></Plinth>}
          </Show>
          <Show on={on} delay={i * 130} style={{ ...box(n.x - 70, n.y + G.R + 8, 140, 18), zIndex: 4, display: 'grid', placeItems: 'center' }}>
            <span style={{ ...tag(14), transition: instant ? 'none' : undefined }}>{n.label}</span>
          </Show>
        </div>
      ))}
    </>
  )
}

const E_T12: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2200)
  return (
    <Frame w={G.W} h={G.H}>
      {/* point 1: every resource is a node */}
      <GraphNodes on={s(1)} lit={() => hot === 0} />
      {/* point 2: the edges draw in build order */}
      {G_E.map((pts, i) => <W key={i} pts={pts} head={10} on={s(2)} lit={hot === 1} delay={i * 700} />)}
      {G_W.map((c, i) => <Token key={i} cls={c} size={10} on={s(2)} />)}
    </Frame>
  )
}

const E_T12B: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2200)
  return (
    <Frame w={G.W} h={G.H}>
      <GraphNodes on lit={(i) => hot === 0 && (i === 0 || i === 3)} />
      {G_E.map((pts, i) => <W key={i} pts={pts} head={10} />)}
      {/* point 3: VPC and Security Group depend on nothing, so they build at the same moment */}
      {G_NODES.map((n, i) => <BuildRing key={n.label} x={n.x} y={n.y} wave={i === 3 ? 0 : i} on={s(1)} />)}
      {G_B.map((c, i) => <Token key={i} cls={c} size={10} on={s(1)} />)}
      <Disc x={GX[0] + 30} y={G.Y1 - 30} icon="bolt" size={26} on={s(1)} lit={hot === 0} />
      <Disc x={GX[0] + 30} y={G.Y2 - 30} icon="bolt" size={26} on={s(1)} lit={hot === 0} />
      {/* point 4: a cycle (Instance back to Subnet) is rejected */}
      <W pts={G_CYCLE} head={10} on={s(2)} dash="6 6" width={2.2} color="#8FA8E0" lit={hot === 1} opacity={0.75} />
      <Token cls={G_C} size={9} tone={ORANGE} on={s(2)} />
      <Disc x={G_STOP[0]} y={G_STOP[1]} icon="stop" size={34} on={s(2)} lit={hot === 1} loop="pulse" />
    </Frame>
  )
}

/* ================================================================== slides 35, 38, 39 · the workflow loop */

/*
 * 566 x 380. Main row y 110: Init (56) -> Plan (172) -> Apply (352), tags above the tiles. The loop returns under the
 * row: Apply's bottom -> down to y 220 -> Code Change (262, 220) -> Plan's bottom. The State File sits in the middle of
 * the loop (tile 38 at 224, 172, tag to its right). Apply -> the AWS Account panel on the right (x 412..546, y 20..283:
 * EC2, S3, DynamoDB). Destroy is the separate exit: it leaves the loop's lower-right corner (352, 220) straight down to
 * Destroy (352, 314); the panel's resources drop into Destroy's bin along the panel -> Destroy wire. T15 adds the `yes`
 * prompt (286, 110) and the Plan File (220, 110) on the Plan -> Apply wire; T15-B adds Non-Production (200, 314) and
 * Production (70, 314).
 */
const L = { W: 566, H: 380, ROW: 110, TS: 50, INIT: 56, PLAN: 172, APPLY: 352, RET: 220, CCX: 262, CCS: 42, STX: 224, STY: 172, STS: 38, DY: 314, DS: 46, PER: 5 }
const PN = { x: 412, y: 20, w: 134, h: 263 }
const PN_CX = PN.x + PN.w / 2 // 479
const RES = [
  { mark: ec2Mark, label: 'EC2', y: 85 },
  { mark: s3Mark, label: 'S3', y: 154 },
  { mark: ddbMark, label: 'DynamoDB', y: 223 },
]
const RS = 38
const T = L.TS / 2
const L_IP: Pt[] = [[L.INIT + T, L.ROW], [L.PLAN - T, L.ROW]]
const L_PA: Pt[] = [[L.PLAN + T, L.ROW], [L.APPLY - T, L.ROW]]
const L_AW: Pt[] = [[L.APPLY + T, L.ROW], [PN.x, L.ROW]]
const L_AC: Pt[] = [[L.APPLY, L.ROW + T], [L.APPLY, L.RET], [L.CCX + L.CCS / 2, L.RET]]
const L_CP: Pt[] = [[L.CCX - L.CCS / 2, L.RET], [L.PLAN, L.RET], [L.PLAN, L.ROW + T]]
const L_EX: Pt[] = [[L.APPLY, L.RET], [L.APPLY, L.DY - L.DS / 2]]
const L_BIN: Pt[] = [[PN_CX, PN.y + PN.h], [PN_CX, L.DY], [L.APPLY + L.DS / 2, L.DY]]
/* T15 */
const PF = { x: 232, s: 34 } // the saved Plan File tile on the Plan -> Apply wire
const PR = { x: 286, w: 50, h: 40 } // the `yes` prompt card, just before Apply
const L_PF: Pt[] = [[PF.x + PF.s / 2, L.ROW], [L.APPLY - T, L.ROW]]
/* T15-B */
const ENV = { np: 200, pr: 70, s: 44 }
const L_NP: Pt[] = [[L.APPLY - L.DS / 2, L.DY], [ENV.np + ENV.s / 2, L.DY]]

/* the loop's flow (5 s): Plan -> Apply, Apply -> AWS, Apply -> Code Change, the change rides back into Plan; Init's
   token only every other turn (init runs once, the loop repeats) */
const R_IP = K.ride('t13ip', L_IP, 0.1, 0.8, L.PER * 2)
const R_PA = K.ride('t13pa', L_PA, 0.9, 1.8, L.PER)
const R_AW = K.ride('t13aw', L_AW, 1.9, 2.3, L.PER)
const R_AC = K.ride('t13ac', L_AC, 2.4, 3.3, L.PER)
const R_CP = K.ride('t13cp', L_CP, 3.4, 4.7, L.PER, 0.9)
const R_PF = K.ride('t15pf', L_PF, 0.9, 1.8, L.PER, 0.9)
const R_EX = K.ride('t15ex', L_EX, 0.2, 0.9, 3.2)
const R_BIN = K.ride('t15bin', L_BIN, 1.0, 2.6, 3.2, 0.5)
const R_NP = K.ride('t15np', L_NP, 1.4, 2.1, 3.2)
/* EC2 and S3 light as Apply builds them (T15), right after the apply -> AWS token lands */
const BUILT = [0, 1].map((i) => loop(`built${i}`, L.PER, `0%, ${pc(2.3 + i * 0.5, L.PER)} { opacity: 0 } ${pc(2.6 + i * 0.5, L.PER)} { opacity: 1 } ${pc(3.6 + i * 0.5, L.PER)} { opacity: 1 } ${pc(4.0 + i * 0.5, L.PER)}, 100% { opacity: 0 }`, 'ease-in-out'))
const WARN = loop('warn', 1.8, `0%, 100% { opacity: 0.25; transform: scale(0.85) } 50% { opacity: 1; transform: scale(1.12) }`, 'ease-in-out')
const BREATHE = loop('state', 3.4, `0%, 100% { opacity: 0.35; transform: scale(0.94) } 50% { opacity: 0.9; transform: scale(1.06) }`, 'ease-in-out')

type LoopOpts = {
  init?: boolean; plan?: boolean; apply?: boolean; destroy?: boolean
  hot?: { init?: boolean; plan?: boolean; apply?: boolean; destroy?: boolean; state?: boolean }
  built?: boolean // the resources exist (full), otherwise faint
  gone?: boolean // the resources faded together (destroy)
  flow?: boolean // the loop's tokens run
  warn?: boolean // the warning disc on Destroy
  warnPulse?: boolean
  quietExit?: boolean
}

/** THE workflow loop, shared by T13, T15 and T15-B */
function WorkflowLoop({ init = true, plan = true, apply = true, destroy = true, hot = {}, built = true, gone = false, flow = true, warn = false, warnPulse = false, quietExit = true }: LoopOpts) {
  const held = useHeld()
  const instant = useInstant()
  const resDim = gone ? 0.22 : built ? 1 : 0.3
  return (
    <>
      {/* the AWS account Apply builds into */}
      <div style={{ ...box(PN.x, PN.y, PN.w, PN.h), zIndex: 1 }}>
        <span style={{ position: 'absolute', inset: 0, borderRadius: 18, background: 'linear-gradient(180deg, #FFFFFF 0%, #F3F7FF 100%)', boxShadow: RIM }} />
        <span style={{ position: 'absolute', left: 0, right: 0, top: 20, textAlign: 'center', ...heading(14, colors.brandDeep) }}>AWS Account</span>
      </div>
      {RES.map((r, i) => (
        <Node key={r.label} x={PN_CX} y={r.y} mark={r.mark} label={r.label} size={RS} tagSize={13} dim={resDim} delay={gone ? 0 : i * 130} />
      ))}
      {/* the State File in the middle of the loop */}
      <div style={{ ...box(L.STX - L.STS / 2, L.STY - L.STS / 2, L.STS, L.STS), zIndex: 3 }}>
        <span aria-hidden className={held ? undefined : BREATHE} style={{ position: 'absolute', inset: -10, borderRadius: 18, background: `radial-gradient(closest-side, ${BLUE}33, ${BLUE}00)` }} />
      </div>
      <Node x={L.STX} y={L.STY} icon="book" size={L.STS} k={0.72} label="State File" pos="right" lit={!!hot.state} loop="bob" t={3.4} />
      {/* the commands */}
      <Node x={L.INIT} y={L.ROW} icon="download" size={L.TS} label="Init" pos="above" on={init} lit={!!hot.init} loop="bob" w={90} />
      <Node x={L.PLAN} y={L.ROW} icon="search" size={L.TS} label="Plan" pos="above" on={plan} lit={!!hot.plan} loop="tilt" d={0.3} w={90} />
      <Node x={L.APPLY} y={L.ROW} icon="play" size={L.TS} label="Apply" pos="above" on={apply} lit={!!hot.apply} loop="pulse" t={2.6} w={90} />
      <Node x={L.CCX} y={L.RET} icon="code" size={L.CCS} label="Code Change" on={apply} loop="bob" d={0.8} w={120} tagSize={13} />
      <Node x={L.APPLY} y={L.DY} icon="trash" size={L.DS} label="Destroy" on={destroy} lit={!!hot.destroy} loop="swing" t={3} w={90}>
        {warn && (
          <span style={{ position: 'absolute', right: -16, top: -16, width: 26, height: 26, zIndex: 6 }}>
            {warnPulse && !held && <span aria-hidden className={WARN} style={{ position: 'absolute', inset: -8, borderRadius: 99, background: `radial-gradient(closest-side, ${ORANGE}80, ${ORANGE}00)` }} />}
            <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#FFFFFF', boxShadow: warnPulse && !held ? `inset 0 0 0 2px ${ORANGE}, 0 4px 10px -5px rgba(255,138,61,0.7)` : '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
              <Ico3D name="alert" size={18} loop="pulse" t={1.8} />
            </span>
          </span>
        )}
      </Node>
      {/* the wires */}
      <W pts={L_IP} head={9} on={plan} lit={!!hot.init} />
      <W pts={L_PA} head={9} on={apply} lit={!!hot.plan} />
      <W pts={L_AW} head={9} on={apply} lit={!!hot.apply} />
      <W pts={L_AC} head={9} on={apply} lit={!!hot.apply} delay={300} />
      <W pts={L_CP} head={9} on={apply} lit={!!hot.plan} delay={700} />
      <W pts={L_EX} head={9} on={destroy} lit={!!hot.destroy} />
      <W pts={L_BIN} head={9} on={destroy} lit={!!hot.destroy} delay={300} />
      <Junction x={L.APPLY} y={L.RET} on={destroy && apply} lit={!!hot.destroy} />
      {/* the flow */}
      <Token cls={R_IP} size={9} on={flow && plan} />
      <Token cls={R_PA} size={9} on={flow && apply} />
      <Token cls={R_AW} size={9} on={flow && apply} />
      <Token cls={R_AC} size={9} on={flow && apply} />
      <Rider cls={R_CP} icon="code" size={24} on={flow && apply} />
      {!quietExit && <Token cls={R_EX} size={9} tone={ORANGE} on={destroy} />}
    </>
  )
}

const E_T13: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 4 }, 2000)
  return (
    <Frame w={L.W} h={L.H}>
      <WorkflowLoop
        init={s(1)} plan={s(2)} apply={s(3)} destroy={s(4)} built={s(3)} flow
        hot={{ init: hot === 0, plan: hot === 1, apply: hot === 2, destroy: hot === 3 }}
      />
    </Frame>
  )
}

/** the `yes` confirmation prompt: a small terminal card on the Plan -> Apply wire, a tick on its corner */
function Prompt({ on, lit, skipped }: { on: boolean; lit: boolean; skipped: boolean }) {
  const instant = useInstant()
  return (
    <Show on={on} style={{ ...box(PR.x - PR.w / 2, L.ROW - PR.h / 2, PR.w, PR.h), zIndex: 5 }}>
      <div style={{ position: 'absolute', inset: 0, opacity: skipped ? 0.4 : 1, transform: skipped ? 'translateY(-34px) scale(0.9)' : 'none', transition: instant ? 'none' : `opacity 520ms ${EASE}, transform 620ms ${EASE}` }}>
        <span style={{ position: 'absolute', inset: 0, borderRadius: 10, background: 'linear-gradient(180deg, #17335E 0%, #0B1F40 100%)', boxShadow: lit ? `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -12px rgba(255,138,61,0.7)` : '0 10px 20px -12px rgba(11,31,64,0.8), inset 0 0 0 1px #2B4C80', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }} />
        <span style={{ position: 'absolute', left: 7, top: 6, display: 'flex', gap: 3 }}>
          {[0, 1, 2].map((i) => <span key={i} style={{ width: 4, height: 4, borderRadius: 9, background: '#5B7BB4' }} />)}
        </span>
        <span style={{ position: 'absolute', left: 0, right: 0, top: 13, textAlign: 'center', fontFamily: MONO, fontVariantLigatures: 'none', fontSize: 15, fontWeight: 600, color: '#FFFFFF', lineHeight: '22px' }}>yes</span>
        <span style={{ position: 'absolute', right: -9, top: -9, width: 22, height: 22, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center' }}>
          <Ico3D name="check" size={16} loop="pulse" t={2.4} />
        </span>
      </div>
    </Show>
  )
}

const E_T15: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2200)
  return (
    <Frame w={L.W} h={L.H}>
      <WorkflowLoop warn flow hot={{ apply: hot === 0 || hot === 1 }} />
      {/* point 1: apply asks for confirmation */}
      <Prompt on={s(1)} lit={hot === 0} skipped={s(2)} />
      {/* point 2: a saved plan file goes straight into apply, the prompt skipped */}
      <Node x={PF.x} y={L.ROW} icon="doc" size={PF.s} k={0.72} label="Plan File" tagSize={13} on={s(2)} lit={hot === 1} loop="bob" t={3} w={90} z={5} />
      <Rider cls={R_PF} icon="doc" size={24} on={s(2)} />
      {RES.slice(0, 2).map((r, i) => <RingLoop key={r.label} x={PN_CX} y={r.y} s={RS} cls={BUILT[i]} on={s(2)} />)}
    </Frame>
  )
}

const E_T15B: Fig = (p) => {
  const { hot, s, held } = useBuild({ ...p, steps: p.steps ?? 2 }, 2200)
  return (
    <Frame w={L.W} h={L.H}>
      <WorkflowLoop warn warnPulse={s(2) && !held} gone={s(1)} flow={!s(1)} quietExit={!s(1)} hot={{ destroy: hot === 0 || hot === 1, state: hot === 0 }} />
      {/* point 4: the database's data drops into the bin; destroy runs on Non-Production first, Production faint */}
      <Rider cls={R_BIN} icon="database" size={24} on={s(2)} />
      <W pts={L_NP} head={9} on={s(2)} lit={hot === 1} />
      <Token cls={R_NP} size={9} tone={ORANGE} on={s(2)} />
      <Node x={ENV.np} y={L.DY} icon="flask" size={ENV.s} label="Non-Production" tagSize={13} on={s(2)} lit={hot === 1} loop="bob" w={130} />
      <Node x={ENV.pr} y={L.DY} icon="building" size={ENV.s} label="Production" tagSize={13} on={s(2)} dim={0.35} loop="none" w={110} />
    </Frame>
  )
}

/* ------------------------------------------------------------------ css */

const LOCAL_CSS = `
.cc-still .s24e-a, .deck-thumb .s24e-a { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .s24e-a { animation: none !important; } }
`

export const figures: Record<string, Fig> = { E_T12, E_T12B, E_T13, E_T15, E_T15B }
export const css = K.css() + '\n' + KF.join('\n') + LOCAL_CSS
