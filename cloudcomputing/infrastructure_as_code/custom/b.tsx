import type { CSSProperties, ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Wire, Junction, Token, keyframes, tag, heading, useHeld, useHot, type Pt } from '@/engine/figkit'
import gitMark from '../images/tech-git.png'
import tfMark from '../images/tech-terraform.svg'
import cfnMark from '../images/aws-cloudformation.svg'
import awsMark from '../images/tech-aws.png'
import azureMark from '../images/azure.svg'
import gcpMark from '../images/gcp.svg'

/*
 * SESSION 24 · Infrastructure as Code, builder B.
 * Standing corrections 13-17: 3D icons and official marks on white plinth tiles (marks never move), >= 20 px padding,
 * orthogonal wires computed from the same constants as the boxes, a flow token on every live wire, the lit item walking
 * first -> last -> first after the build (starting on the LAST item). Loops are transform / opacity on HTML elements
 * only. Held (?still): the full final state, nothing lit, nothing moving. Class prefix `s24b-`.
 *
 *   slide 11 B_T03   566 x 380  Git history line: three commits, each pointing up to a server-configuration snapshot;
 *                               1 the commits arrive with Author and Timestamp chips, 2 the pull request tile before C3
 *   slide 12 B_T03B  566 x 380  same history: 3 rollback C3 -> C2 (C2 becomes Current Infrastructure), 4 the committed
 *                               file (Single Source Of Truth) beside a crossed-out Memory bubble
 *   slide 14 B_T05   566 x 380  Style zone (Declarative pin / Imperative step list) | Tool zone (faded); 1, 2 light the
 *                               style cards
 *   slide 15 B_T05B  566 x 380  same zones, Style faded: 3 Terraform wired to AWS / Azure / GCP + HCL chip,
 *                               4 AWS CloudFormation wired to AWS + JSON / YAML chips
 *   slide 21 B_T07B 1100 x 320  Multi-Cloud Estate (Terraform -> AWS / Azure / GCP, HCL files riding) | AWS-Only Shop
 *                               (CloudFormation plugged into an AWS Cloud group with a drawn Stacks console); a faint lane
 *                               under both on to the Next Step terminal
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K = keyframes('s24b')
const KF: string[] = []
const RIM = 'inset 0 0 0 1.5px #D3DEF6, 0 12px 24px -16px rgba(31,64,140,0.34)'
const LIT = `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -12px rgba(255,138,61,0.7)`
const CUR = `inset 0 0 0 2px ${colors.brand}, 0 12px 24px -14px rgba(45,99,251,0.45)`
const CARD_BG = 'linear-gradient(180deg, #FFFFFF 0%, #F4F8FF 100%)'
const MONO: CSSProperties = { fontFamily: fonts.mono, fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0' }

const stepOf = (p: Record<string, unknown>) => Number(p.step ?? 0)
const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })

/** the build: the step, the lit item, held. The walk after the build starts on the LAST item (S18 fix). */
function useBuild(p: Record<string, unknown>, period: number) {
  const cnt = Number(p.steps ?? 1)
  const held = useHeld()
  const step = held ? cnt : stepOf(p)
  const raw = useHot(cnt, stepOf(p), period)
  const hot = raw >= 0 && stepOf(p) >= cnt ? (raw + cnt - 1) % cnt : raw
  return { step, hot, held, s: (n: number) => step >= n }
}

/** a looping keyframe class (held frames drop it) */
function loopKf(name: string, period: number, frames: string, delay = 0) {
  const cls = `s24b-${name}`
  KF.push(`@keyframes ${cls} { ${frames} }\n.${cls} { animation: ${cls} ${period}s cubic-bezier(0.45,0,0.55,1) infinite; animation-delay: ${delay}s; }`)
  return cls
}

/* ------------------------------------------------------------------ pieces */

/** a 3D icon (or a mark) on its plinth with its tag under (or beside) it; the TILE is centred on (x, y) */
function Node({ x, y, label, icon, mark, size = 52, k = 0.74, on = true, lit = false, loop = 'bob', d = 0, t, badge, w = 130, tagSize = 14, side, delay = 0, z = 4, dim = false, children }: { x: number; y: number; label?: string; icon?: Ico3DName; mark?: string; size?: number; k?: number; on?: boolean; lit?: boolean; loop?: Loop; d?: number; t?: number; badge?: Badge; w?: number; tagSize?: number; side?: 'right' | 'left'; delay?: number; z?: number; dim?: boolean; children?: ReactNode }) {
  const instant = useInstant()
  const tile = mark ? <MarkTile src={mark} size={size} lit={lit} /> : (
    <Plinth size={size} lit={lit}><Ico3D name={icon ?? 'doc'} size={Math.round(size * k)} loop={loop} d={d} t={t} badge={badge} /></Plinth>
  )
  const inner = (
    <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
      <div style={{ display: 'grid', placeItems: 'center', opacity: dim ? 0.42 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>{tile}</div>
      {children}
    </div>
  )
  if (side) {
    return (
      <Show on={on} delay={delay} style={{ position: 'absolute', top: y - size / 2, height: size, zIndex: z, display: 'flex', flexDirection: side === 'right' ? 'row' : 'row-reverse', alignItems: 'center', gap: 8, ...(side === 'right' ? { left: x - size / 2 } : { right: `calc(100% - ${x + size / 2}px)` }) }}>
        {inner}
        {label && <span style={{ ...tag(tagSize), opacity: dim ? 0.5 : 1 }}>{label}</span>}
      </Show>
    )
  }
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x - w / 2, width: w, top: y - size / 2, zIndex: z, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {inner}
      {label && <span style={{ ...tag(tagSize), marginTop: 6 }}>{label}</span>}
    </Show>
  )
}

/** the engine's 3D cross turned to the template's orange (blocked = orange, never red) */
const OrangeCross = ({ size }: { size: number }) => (
  <span style={{ display: 'grid', filter: 'hue-rotate(28deg) saturate(1.15) brightness(1.06)' }}>
    <Ico3D name="cross" size={size} loop="none" />
  </span>
)

/** a small white disc holding a 3D icon (or a mark), centred on (x, y) */
function Disc({ x, y, on = true, size = 26, icon = 'check', src, loop = 'pulse', d = 0, t = 2.4, cross = false, lit = false, z = 6, delay = 0 }: { x: number; y: number; on?: boolean; size?: number; icon?: Ico3DName; src?: string; loop?: Loop; d?: number; t?: number; cross?: boolean; lit?: boolean; z?: number; delay?: number }) {
  const instant = useInstant()
  return (
    <span style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, zIndex: z, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.6)', transition: instant ? 'none' : `opacity 420ms ${EASE} ${on ? delay : 0}ms, transform 520ms ${EASE} ${on ? delay : 0}ms` }}>
      <span style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: lit ? `inset 0 0 0 2.2px ${ORANGE}, 0 4px 10px -5px rgba(255,138,61,0.7)` : '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        {cross ? <OrangeCross size={size - 4} /> : src ? <img src={src} alt="" aria-hidden draggable={false} style={{ width: Math.round(size * 0.66), height: Math.round(size * 0.66), objectFit: 'contain', display: 'block' }} /> : <Ico3D name={icon} size={size - 6} loop={loop} d={d} t={t} />}
      </span>
    </span>
  )
}

/** a wire on its own layer (z 3): over the cards (z 2), under the tiles (z 4) */
const W = (props: Parameters<typeof Wire>[0]) => (
  <div style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}><Wire {...props} /></div>
)

/** a heading pill (white, rim) centred on (x, y) */
function Pill({ x, y, text, on = true, lit = false, w = 120, size = 15, z = 5, delay = 0, tone = colors.brandDeep }: { x: number; y: number; text: string; on?: boolean; lit?: boolean; w?: number; size?: number; z?: number; delay?: number; tone?: string }) {
  const instant = useInstant()
  return (
    <Show on={on} delay={delay} lift={0} style={{ ...box(x - w / 2, y - 13, w, 26), zIndex: z }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#FFFFFF', boxShadow: lit ? LIT : RIM, display: 'grid', placeItems: 'center', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        <span style={{ ...heading(size, tone), whiteSpace: 'nowrap' }}>{text}</span>
      </span>
    </Show>
  )
}

/** a white card at (x, y, w, h): a dashed ghost until `on`, rings orange while `lit`, blue while `cur` */
function Card({ x, y, w, h, on = true, lit = false, cur = false, ghost = false, r = 16, z = 2, delay = 0, children }: { x: number; y: number; w: number; h: number; on?: boolean; lit?: boolean; cur?: boolean; ghost?: boolean; r?: number; z?: number; delay?: number; children?: ReactNode }) {
  const instant = useInstant()
  const tr = (p: string) => (instant ? 'none' : `${p} 520ms ${EASE} ${on ? delay : 0}ms`)
  return (
    <div style={{ ...box(x, y, w, h), zIndex: z }}>
      {ghost && <span style={{ position: 'absolute', inset: 0, borderRadius: r, border: '1.6px dashed #A9BEEB', boxSizing: 'border-box', opacity: on ? 0 : 0.9, transition: tr('opacity') }} />}
      <div style={{ position: 'absolute', inset: 0, opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(6px)', transition: instant ? 'none' : `opacity 520ms ${EASE} ${on ? delay : 0}ms, transform 520ms ${EASE} ${on ? delay : 0}ms` }}>
        <span style={{ position: 'absolute', inset: 0, borderRadius: r, background: CARD_BG, boxShadow: lit ? LIT : cur ? CUR : RIM, transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }} />
        <div style={{ position: 'absolute', inset: 0 }}>{children}</div>
      </div>
    </div>
  )
}

/** a soft zone (not a card: a tint and a dashed rim) with its heading pill on the top border */
function Zone({ x, y, w, h, title, dim = false, on = true, pillW = 96 }: { x: number; y: number; w: number; h: number; title: string; dim?: boolean; on?: boolean; pillW?: number }) {
  const instant = useInstant()
  return (
    <div style={{ ...box(x, y, w, h), zIndex: 1, opacity: dim ? 0.42 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: 20, background: 'linear-gradient(180deg, #F3F7FF 0%, #EAF1FF 100%)', border: '1.6px dashed #B9CBF5', boxSizing: 'border-box' }} />
      <Pill x={w / 2} y={0} text={title} w={pillW} on={on} />
    </div>
  )
}

/** a file chip: a doc icon and the file type in mono */
function FileChip({ x, y, text, on = true, delay = 0, lit = false, w = 62 }: { x: number; y: number; text: string; on?: boolean; delay?: number; lit?: boolean; w?: number }) {
  const instant = useInstant()
  return (
    <Show on={on} delay={delay} style={{ ...box(x - w / 2, y - 11, w, 22), zIndex: 5 }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: 8, background: '#FFFFFF', boxShadow: lit ? `inset 0 0 0 2px ${ORANGE}` : 'inset 0 0 0 1.2px #C9D7F5, 0 6px 12px -8px rgba(31,64,140,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        <Ico3D name="doc" size={16} loop="none" />
        <span style={{ ...MONO, fontSize: 12, fontWeight: 600, color: colors.brandDeep, lineHeight: 1 }}>{text}</span>
      </span>
    </Show>
  )
}

/** a file chip carried by a `ride` class (placed from the frame's 0,0); nothing on held frames */
function FileRider({ cls, text, on = true, w = 54 }: { cls: string; text: string; on?: boolean; w?: number }) {
  const held = useHeld()
  if (held || !on) return null
  return (
    <span aria-hidden style={{ position: 'absolute', left: -w / 2, top: -11, width: w, height: 22, zIndex: 7, pointerEvents: 'none' }}>
      <span className={cls} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, width: w, height: 22, borderRadius: 8, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.2px #C9D7F5, 0 6px 12px -6px rgba(31,64,140,0.55)', opacity: 0 }}>
        <Ico3D name="doc" size={15} loop="none" />
        <span style={{ ...MONO, fontSize: 11, fontWeight: 600, color: colors.brandDeep, lineHeight: 1 }}>{text}</span>
      </span>
    </span>
  )
}

/** a provider mark on its white tile with a small cloud disc on its top-right corner (a cloud tile) */
function CloudMark({ x, y, src, label, size = 44, lit = false, on = true, delay = 0, d = 0 }: { x: number; y: number; src: string; label: string; size?: number; lit?: boolean; on?: boolean; delay?: number; d?: number }) {
  return (
    <Node x={x} y={y} mark={src} size={size} lit={lit} on={on} delay={delay} label={label} side="right" tagSize={14}>
      <span style={{ position: 'absolute', right: -9, top: -9, width: 22, height: 22, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 4 }}>
        <Ico3D name="cloud" size={17} loop="bob" d={d} t={3} />
      </span>
    </Node>
  )
}

/* ================================================================== slides 11-12 · the Git history */

/*
 * 566 x 380. The history line (y 198) runs from the Git mark (48, 198) to commit 3. Commits at x 140 / 300 / 470, each
 * pointing up to a snapshot card (132 x 100, y 50..150: server tile + three setting bars, `Snapshot N`). The current
 * snapshot carries the `Current Infrastructure` pill above it (y 21..47). Pull Request tile on the line at x 385, its tag
 * above it. Author + Timestamp chips under each commit (y 256). Slide 12: the rollback lane (y 230) from commit 3 back
 * to commit 2; the committed file (x 62) and the crossed-out Memory bubble (x 330) on the bottom row (y 334).
 */
const H = { W: 566, H: 380, LY: 198, GX: 48, GS: 44, CW: 132, CH: 100, CY: 50, DOT: 18, PRX: 385, PRS: 40, LANE: 230, CHY: 256, CHS: 30, FY: 334, FX: 62, MX: 330, PER: 4.2 }
const CX = [140, 300, 470]
const BARS = [[0.55, 0.85, 0.4], [0.8, 0.5, 0.9], [0.95, 0.65, 0.75]]
const H_UP: Pt[][] = CX.map((x) => [[x, H.LY - H.DOT / 2], [x, H.CY + H.CH]])
const H_LINE = (to: number): Pt[] => [[H.GX + H.GS / 2, H.LY], [CX[to] - H.DOT / 2, H.LY]]
const H_BACK: Pt[] = [[CX[2], H.LY + H.DOT / 2], [CX[2], H.LANE], [CX[1], H.LANE], [CX[1], H.LY + H.DOT / 2]]
const H_RL = [K.ride('t03l2', H_LINE(2), 0.1, 3.2, H.PER), K.ride('t03l1', H_LINE(1), 0.1, 2.6, H.PER)]
const H_RU = H_UP.map((pts, i) => K.ride(`t03u${i}`, pts, 0.4 + i * 1.1, 1.3 + i * 1.1, H.PER))
const H_RB = K.ride('t03b', H_BACK, 0.2, 2.2, 3.2)

/** a snapshot of a server configuration: the server tile and three setting bars */
function Snapshot({ i, on, cur, lit }: { i: number; on: boolean; cur: boolean; lit: boolean }) {
  const x0 = CX[i] - H.CW / 2
  return (
    <Card x={x0} y={H.CY} w={H.CW} h={H.CH} on={on} ghost cur={cur} lit={lit} delay={i * 260}>
      <div style={{ ...box(20, 20, 40, 40) }}><Plinth size={40} lit={false}><Ico3D name="server" size={30} loop="bob" d={i * 0.5} t={3} /></Plinth></div>
      {BARS[i].map((v, j) => (
        <span key={j} style={{ ...box(68, 24 + j * 12, 44, 7), display: 'flex', alignItems: 'center', gap: 3 }}>
          <span style={{ width: 7, height: 7, borderRadius: 99, background: j === i ? colors.brand : '#9DB4EA', flexShrink: 0 }} />
          <span style={{ height: 5, width: Math.round(34 * v), borderRadius: 3, background: cur ? 'linear-gradient(90deg, #8DB0FF, #2D63FB)' : 'linear-gradient(90deg, #D3DEF6, #A9BEEB)' }} />
        </span>
      ))}
      <div style={{ ...box(0, 66, H.CW, 16), display: 'grid', placeItems: 'center' }}><span style={tag(13)}>{`Snapshot ${i + 1}`}</span></div>
    </Card>
  )
}

/** a commit dot on the history line; the current one is filled and haloed */
function Commit({ i, on, cur }: { i: number; on: boolean; cur: boolean }) {
  const held = useHeld()
  const instant = useInstant()
  const s = H.DOT
  return (
    <span style={{ ...box(CX[i] - s / 2, H.LY - s / 2, s, s), zIndex: 6, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.4)', transition: instant ? 'none' : `opacity 420ms ${EASE} ${on ? i * 260 : 0}ms, transform 520ms ${EASE} ${on ? i * 260 : 0}ms` }}>
      {cur && !held && <span className="fk fk-halo" style={{ position: 'absolute', inset: -9, borderRadius: 99, background: `radial-gradient(closest-side, ${colors.brand}66, ${colors.brand}00)`, ['--fk-t' as string]: '2.4s' } as CSSProperties} />}
      <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: cur ? colors.brand : '#FFFFFF', boxShadow: `inset 0 0 0 4px ${colors.brand}, 0 4px 10px -4px rgba(31,64,140,0.6)`, transition: instant ? 'none' : `background 420ms ${EASE}` }} />
    </span>
  )
}

/** the parts both history slides share */
function History({ commits, pr, cur, hotAuthor = false, hotPr = false, litCard = -1 }: { commits: boolean; pr: boolean; cur: number; hotAuthor?: boolean; hotPr?: boolean; litCard?: number }) {
  return (
    <>
      {/* the history line, from the Git mark to the latest commit */}
      <W pts={H_LINE(2)} head={0} width={3} />
      <Node x={H.GX} y={H.LY} mark={gitMark} size={H.GS} label="Git" tagSize={14} lit={hotAuthor} w={60} />
      {CX.map((_, i) => <Snapshot key={i} i={i} on={commits} cur={commits && cur === i} lit={litCard === i} />)}
      {H_UP.map((pts, i) => <W key={i} pts={pts} head={9} on={commits} delay={i * 260} />)}
      {CX.map((_, i) => <Commit key={i} i={i} on={commits} cur={commits && cur === i} />)}
      {/* author and timestamp beside each commit */}
      {CX.map((x, i) => (
        <span key={i}>
          <Node x={x - 30} y={H.CHY} icon="user" size={H.CHS} k={0.78} label="Author" tagSize={12} w={70} on={commits} delay={i * 260 + 200} lit={hotAuthor} loop="bob" d={i * 0.4} />
          <Node x={x + 36} y={H.CHY} icon="clock" size={H.CHS} k={0.78} label="Timestamp" tagSize={12} w={80} on={commits} delay={i * 260 + 260} lit={hotAuthor} loop="pulse" d={i * 0.4} t={2.6} />
        </span>
      ))}
      {/* the pull request: reviewed and approved before the third commit */}
      <Node x={H.PRX} y={H.LY} icon="merge" badge="check" size={H.PRS} k={0.78} on={pr} lit={hotPr} loop="pulse" t={2.8} z={7} />
      <Show on={pr} style={{ ...box(H.PRX - 50, H.LY - H.PRS / 2 - 24, 100, 16), zIndex: 7, display: 'grid', placeItems: 'center' }}><span style={tag(13)}>Pull Request</span></Show>
      {/* the current infrastructure: the pill over the current snapshot */}
      <Pill x={CX[2] + H.CW / 2 - 84} y={34} w={168} size={13} text="Current Infrastructure" on={commits && cur === 2} delay={commits && cur === 2 ? 700 : 0} />
      <Pill x={CX[1]} y={34} w={168} size={13} text="Current Infrastructure" on={commits && cur === 1} delay={200} />
    </>
  )
}

const B_T03: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2200)
  return (
    <Frame w={H.W} h={H.H}>
      <History commits={s(1)} pr={s(2)} cur={2} hotAuthor={hot === 0} hotPr={hot === 1} />
      <Token cls={H_RL[0]} size={9} on={s(1)} />
      {H_RU.map((c, i) => <Token key={i} cls={c} size={8} on={s(1)} />)}
    </Frame>
  )
}

const B_T03B: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2200)
  const cur = s(1) ? 1 : 2
  return (
    <Frame w={H.W} h={H.H}>
      <History commits pr cur={cur} litCard={hot === 0 ? 1 : -1} />
      <Token cls={H_RL[cur === 1 ? 1 : 0]} size={9} />
      {H_RU.map((c, i) => <Token key={i} cls={c} size={8} />)}
      {/* point 3: roll back to commit 2 and apply it */}
      <W pts={H_BACK} head={9} on={s(1)} lit={hot === 0} />
      <Token cls={H_RB} size={9} tone={ORANGE} on={s(1)} />
      <Disc x={430} y={H.LANE} icon="refresh" size={26} loop="spin" t={4} on={s(1)} lit={hot === 0} delay={500} />
      {/* point 4: the committed file is the single source of truth, not memory */}
      <Node x={H.FX} y={H.FY} icon="doc" size={46} k={0.74} label="Single Source Of Truth" tagSize={14} side="right" on={s(2)} lit={hot === 1} loop="bob">
        <Disc x={-2} y={-2} src={gitMark} size={22} />
        <Disc x={48} y={-2} icon="target" size={22} loop="pulse" />
      </Node>
      <Show on={s(2)} delay={260} style={{ ...box(H.MX - 23, H.FY - 23, 120, 46), zIndex: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ position: 'relative', width: 46, height: 46, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
          <span style={{ opacity: 0.4, display: 'grid' }}><Plinth size={46}><Ico3D name="chat" size={34} loop="float" t={3.6} /></Plinth></span>
          <span style={{ position: 'absolute', right: -8, top: -8, width: 24, height: 24, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center' }}><OrangeCross size={20} /></span>
        </span>
        <span style={{ ...tag(14), opacity: 0.6 }}>Memory</span>
      </Show>
    </Frame>
  )
}

/* ================================================================== slides 14-15 · two styles, two tools */

/*
 * 566 x 380. Style zone x 20..230 and Tool zone x 246..546, both y 34..360, their heading pills on the top border.
 * Style cards (x 40..210): Declarative (y 58..192: pin + End State server) and Imperative (y 206..340: step list icon +
 * a numbered three-step list). Tool cards (x 266..526): Terraform (y 58..192) wired to AWS / Azure / GCP marks with an
 * HCL chip above it, AWS CloudFormation (y 206..340) wired to the AWS mark with JSON / YAML chips above it.
 */
const S = { W: 566, H: 380, ZY: 34, ZB: 360, SX: 20, SW: 210, TX: 246, TW: 300, C1: 58, C2: 206, CHt: 134, SCX: 40, SCW: 170, TCX: 266, TCW: 260, PER: 3.2 }
const TA = S.TCX + 20 + 60 // the tool column (tile centre x) 346
const TM = S.TCX + 20 + 150 // mark tile left edge 436
const TMS = 26
const TT = 46 // tool tile
const TRK = 402 // the scope trunk
const tY = (c: number) => c + 20 + 47 // the tool tile centre y in a card
const TF_Y = tY(S.C1) // 125
const CF_Y = tY(S.C2) // 273
const TF_MY = [TF_Y - 34, TF_Y, TF_Y + 34]
const TF_W: Pt[][] = [
  [[TA + TT / 2, TF_Y], [TRK, TF_Y], [TRK, TF_MY[0]], [TM, TF_MY[0]]],
  [[TA + TT / 2, TF_Y], [TM, TF_Y]],
  [[TA + TT / 2, TF_Y], [TRK, TF_Y], [TRK, TF_MY[2]], [TM, TF_MY[2]]],
]
const CF_W: Pt[] = [[TA + TT / 2, CF_Y], [TM, CF_Y]]
const TF_R = TF_W.map((pts, i) => K.ride(`t05tf${i}`, pts, 0.1 + i * 0.35, 1.3 + i * 0.35, S.PER))
const CF_R = K.ride('t05cf', CF_W, 0.4, 1.4, S.PER)
const SA = S.SCX + 20 + 32 // style icon centre x 92
const SB = S.SCX + 20 + 104 // End State centre x 164
const STEP_X = S.SCX + 20 + 72 // the step list's left edge 132
const ST_Y = [S.C2 + 41, S.C2 + 67, S.C2 + 93]
/* the step list runs: each bar fills in turn, then all reset at once */
const STEP_CLS = [0, 1, 2].map((i) => loopKf(`step${i}`, 3.6, `0%, ${6 + i * 26}% { transform: scaleX(0.08) } ${24 + i * 26}%, 92% { transform: scaleX(1) } 100% { transform: scaleX(0.08) }`))

function StyleZone({ dim, decl, imp, hotDecl = false, hotImp = false }: { dim: boolean; decl: boolean; imp: boolean; hotDecl?: boolean; hotImp?: boolean }) {
  const held = useHeld()
  const instant = useInstant()
  return (
    <>
      <Zone x={S.SX} y={S.ZY} w={S.SW} h={S.ZB - S.ZY} title="Style" dim={dim} />
      <div style={{ position: 'absolute', inset: 0, zIndex: 2, opacity: dim ? 0.42 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>
        {/* Declarative: a destination pin and the end state it describes */}
        <Card x={S.SCX} y={S.C1} w={S.SCW} h={S.CHt} on={decl} ghost lit={hotDecl} />
        <Node x={SA} y={S.C1 + 63} icon="pin" size={52} label="Declarative" tagSize={12} w={90} on={decl} lit={hotDecl} loop="bob" t={2.4} />
        <Node x={SB} y={S.C1 + 63} icon="server" badge="check" size={42} label="End State" tagSize={12} w={80} on={decl} delay={200} loop="pulse" t={3} />
        {/* Imperative: the numbered list of ordered steps */}
        <Card x={S.SCX} y={S.C2} w={S.SCW} h={S.CHt} on={imp} ghost lit={hotImp} />
        <Node x={SA} y={S.C2 + 63} icon="list" size={52} label="Imperative" tagSize={12} w={90} on={imp} lit={hotImp} loop="bob" t={2.8} />
        {ST_Y.map((y, i) => (
          <Show key={i} on={imp} delay={200 + i * 130} style={{ ...box(STEP_X, y - 9, 58, 18), zIndex: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 18, height: 18, borderRadius: 99, background: 'linear-gradient(180deg, #8DB0FF, #2D63FB)', boxShadow: '0 3px 6px -3px rgba(31,64,140,0.7)', display: 'grid', placeItems: 'center', color: '#FFFFFF', fontFamily: fonts.body, fontWeight: 700, fontSize: 11, lineHeight: 1, flexShrink: 0 }}>{i + 1}</span>
            <span style={{ position: 'relative', width: 36, height: 7, borderRadius: 4, background: '#DCE6FB', overflow: 'hidden' }}>
              <span className={!held && imp ? STEP_CLS[i] : undefined} style={{ position: 'absolute', inset: 0, borderRadius: 4, background: 'linear-gradient(90deg, #6E93F5, #2D63FB)', transformOrigin: '0 50%' }} />
            </span>
          </Show>
        ))}
      </div>
    </>
  )
}

function ToolZone({ dim, tf, cf, hotTf = false, hotCf = false }: { dim: boolean; tf: boolean; cf: boolean; hotTf?: boolean; hotCf?: boolean }) {
  const instant = useInstant()
  return (
    <>
      <Zone x={S.TX} y={S.ZY} w={S.TW} h={S.ZB - S.ZY} title="Tool" dim={dim} />
      <div style={{ position: 'absolute', inset: 0, zIndex: 2, opacity: dim ? 0.42 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>
        <Card x={S.TCX} y={S.C1} w={S.TCW} h={S.CHt} lit={hotTf} />
        <Node x={TA} y={TF_Y} mark={tfMark} size={TT} label="Terraform" tagSize={13} w={100} lit={hotTf} />
        <FileChip x={TA} y={S.C1 + 20 + 10} text="HCL" on={tf} delay={500} lit={hotTf} />
        {TF_MY.map((y, i) => <Node key={i} x={TM + TMS / 2} y={y} mark={[awsMark, azureMark, gcpMark][i]} size={TMS} label={['AWS', 'Azure', 'GCP'][i]} tagSize={13} side="right" />)}
        {TF_W.map((pts, i) => <W key={i} pts={pts} head={7} width={2.2} on={tf} lit={hotTf} delay={i * 130} />)}
        <Junction x={TRK} y={TF_Y} on={tf} lit={hotTf} />
        <Card x={S.TCX} y={S.C2} w={S.TCW} h={S.CHt} lit={hotCf} />
        <Node x={TA} y={CF_Y} mark={cfnMark} size={TT} label="AWS CloudFormation" tagSize={12} w={130} lit={hotCf} />
        <FileChip x={TA - 32} y={S.C2 + 20 + 10} text="JSON" on={cf} delay={500} lit={hotCf} w={58} />
        <FileChip x={TA + 32} y={S.C2 + 20 + 10} text="YAML" on={cf} delay={630} lit={hotCf} w={58} />
        <Node x={TM + TMS / 2} y={CF_Y} mark={awsMark} size={TMS} label="AWS" tagSize={13} side="right" />
        <W pts={CF_W} head={7} width={2.2} on={cf} lit={hotCf} />
      </div>
    </>
  )
}

const B_T05: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2200)
  return (
    <Frame w={S.W} h={S.H}>
      <StyleZone dim={false} decl={s(1)} imp={s(2)} hotDecl={hot === 0} hotImp={hot === 1} />
      <ToolZone dim tf={false} cf={false} />
    </Frame>
  )
}

const B_T05B: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2200)
  return (
    <Frame w={S.W} h={S.H}>
      <StyleZone dim decl imp />
      <ToolZone dim={false} tf={s(1)} cf={s(2)} hotTf={hot === 0} hotCf={hot === 1} />
      <div style={{ position: 'absolute', inset: 0, zIndex: 6, pointerEvents: 'none' }}>
        {TF_R.map((c, i) => <Token key={i} cls={c} size={8} on={s(1)} />)}
        <Token cls={CF_R} size={8} on={s(2)} />
      </div>
    </Frame>
  )
}

/* ================================================================== slide 21 · B_T07B · which tool fits which shop */

/*
 * 1100 x 320. Multi-Cloud Estate panel x 20..450 and AWS-Only Shop panel x 470..900, both y 34..252 (heading pills on
 * the top border). Left: Terraform (120, 143) forks at x 245 to the AWS / Azure / GCP cloud tiles (x 340, y 80 / 143 /
 * 206), an HCL file riding each branch. Right: AWS CloudFormation (560, 143) plugged straight into the AWS Cloud group
 * (x 640..880, y 54..232) holding the AWS mark and a drawn CloudFormation `Stacks` console (rows tick). A faint lane
 * under both (y 280) runs on to the Next Step terminal (990, 143).
 */
const L = { W: 1100, H: 320, PY: 34, PB: 252, LX: 20, LW: 430, RX: 470, RW: 430, MY: 143, TFX: 120, TS: 64, FORK: 245, MX: 340, MS: 44, CFX: 566, GX: 652, GY: 54, GW: 228, GH: 178, TX: 990, TTS: 60, LANE: 280, PER: 4.2 }
const L_MY = [80, 143, 206]
const L_W: Pt[][] = [
  [[L.TFX + L.TS / 2, L.MY], [L.FORK, L.MY], [L.FORK, L_MY[0]], [L.MX - L.MS / 2, L_MY[0]]],
  [[L.TFX + L.TS / 2, L.MY], [L.MX - L.MS / 2, L_MY[1]]],
  [[L.TFX + L.TS / 2, L.MY], [L.FORK, L.MY], [L.FORK, L_MY[2]], [L.MX - L.MS / 2, L_MY[2]]],
]
const L_RF = L_W.map((pts, i) => K.ride(`t07f${i}`, pts, 0.1 + i * 1.3, 1.3 + i * 1.3, L.PER, 0.85)) // one file at a time, never two on the trunk
const L_CF: Pt[] = [[L.CFX + L.TS / 2, L.MY], [L.GX, L.MY]]
const L_RC = K.ride('t07cf', L_CF, 0.2, 1.2, 2.8)
const L_LANE: Pt[] = [[L.LX + L.LW / 2, L.PB], [L.LX + L.LW / 2, L.LANE], [L.TX, L.LANE], [L.TX, L.MY + L.TTS / 2]]
const L_LEG: Pt[] = [[L.RX + L.RW / 2, L.PB], [L.RX + L.RW / 2, L.LANE]]
const L_RL = K.ride('t07lane', L_LANE, 0.2, 3.4, 4.2)
const L_RG = K.ride('t07leg', L_LEG, 0.1, 0.9, 4.2)
/* the console's stack rows: each tick lands in turn, all reset at once */
const TICK_CLS = [0, 1, 2].map((i) => loopKf(`tick${i}`, 3.6, `0%, ${8 + i * 24}% { opacity: 0; transform: scale(0.5) } ${18 + i * 24}%, 92% { opacity: 1; transform: scale(1) } 100% { opacity: 0; transform: scale(0.5) }`))

/** a big white panel with its heading pill on the top border */
function BigPanel({ x, w, title, on, lit, children }: { x: number; w: number; title: string; on: boolean; lit: boolean; children?: ReactNode }) {
  return (
    <>
      <Card x={x} y={L.PY} w={w} h={L.PB - L.PY} on={on} ghost lit={lit} r={20} z={1} />
      <Pill x={x + w / 2} y={L.PY} w={180} size={15} text={title} on z={5} lit={lit} />
      <Show on={on} style={{ position: 'absolute', inset: 0, zIndex: 3 }}>{children}</Show>
    </>
  )
}

/** the CloudFormation console's Stacks page, drawn: a header and three stack rows, each with its status tick */
function StacksConsole({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const held = useHeld()
  return (
    <div style={{ ...box(x, y, w, h), zIndex: 4 }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: 12, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.4px #C9D7F5, 0 10px 20px -14px rgba(31,64,140,0.55)' }} />
      <div style={{ ...box(20, 16, w - 40, 22), display: 'flex', alignItems: 'center', gap: 6 }}>
        <img src={cfnMark} alt="" aria-hidden draggable={false} style={{ width: 18, height: 18, objectFit: 'contain', display: 'block' }} />
        <span style={{ ...heading(15, colors.brandDeep) }}>Stacks</span>
      </div>
      <span style={{ ...box(20, 44, w - 40, 1.2), background: '#DCE6FB' }} />
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ ...box(20, 54 + i * 22, w - 40, 16), display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ position: 'relative', width: 16, height: 16, borderRadius: 99, background: '#EAF6EE', flexShrink: 0 }}>
            <span className={held ? undefined : TICK_CLS[i]} style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}><Ico3D name="check" size={16} loop="none" /></span>
          </span>
          <span style={{ height: 7, width: [46, 36, 42][i], borderRadius: 4, background: 'linear-gradient(90deg, #A9BEEB, #D3DEF6)' }} />
          <span style={{ marginLeft: 'auto', height: 7, width: 26, borderRadius: 4, background: '#BFE5CC' }} />
        </div>
      ))}
    </div>
  )
}

const B_T07B: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2400)
  const instant = useInstant()
  return (
    <Frame w={L.W} h={L.H}>
      {/* step 1: the multi-cloud estate */}
      <BigPanel x={L.LX} w={L.LW} title="Multi-Cloud Estate" on={s(1)} lit={hot === 0}>
        <Node x={L.TFX} y={L.MY} mark={tfMark} size={L.TS} label="Terraform" tagSize={15} lit={hot === 0} />
        {L_W.map((pts, i) => <W key={i} pts={pts} head={9} delay={200 + i * 130} on={s(1)} lit={hot === 0} />)}
        <Junction x={L.FORK} y={L.MY} on={s(1)} lit={hot === 0} />
        {L_MY.map((y, i) => <CloudMark key={i} x={L.MX} y={y} src={[awsMark, azureMark, gcpMark][i]} label={['AWS', 'Azure', 'GCP'][i]} size={L.MS} lit={hot === 0} d={i * 0.5} />)}
      </BigPanel>
      {L_RF.map((c, i) => <FileRider key={i} cls={c} text="HCL" on={s(1)} />)}
      {/* step 2: the AWS-only shop */}
      <BigPanel x={L.RX} w={L.RW} title="AWS-Only Shop" on={s(2)} lit={hot === 1}>
        <Node x={L.CFX} y={L.MY} mark={cfnMark} size={L.TS} label="AWS CloudFormation" tagSize={14} w={160} lit={hot === 1} />
        <W pts={L_CF} head={9} on={s(2)} lit={hot === 1} delay={200} />
        {/* the AWS Cloud group */}
        <div style={{ ...box(L.GX, L.GY, L.GW, L.GH), zIndex: 2 }}>
          <span style={{ position: 'absolute', inset: 0, borderRadius: 16, background: 'linear-gradient(180deg, #F3F7FF 0%, #E6EEFF 100%)', boxShadow: 'inset 0 0 0 1.6px #B9CBF5' }} />
        </div>
        <Node x={L.GX + 20 + 17} y={L.GY + 20 + 17} mark={awsMark} size={34} label="AWS" tagSize={13} w={60} />
        <StacksConsole x={L.GX + 74} y={L.GY + 20} w={L.GW - 94} h={L.GH - 40} />
      </BigPanel>
      <Token cls={L_RC} size={9} on={s(2)} />
      {/* under both: on to the next step, how a tool runs a change */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 2, opacity: 0.5, pointerEvents: 'none' }}>
        <Wire pts={L_LANE} head={9} on={s(2)} delay={700} />
        <Wire pts={L_LEG} head={0} on={s(2)} delay={700} />
      </div>
      <Junction x={L.RX + L.RW / 2} y={L.LANE} on={s(2)} />
      <Token cls={L_RL} size={8} on={s(2)} />
      <Token cls={L_RG} size={8} on={s(2)} />
      <Node x={L.TX} y={L.MY} icon="terminal" size={L.TTS} on={s(2)} delay={900} loop="pulse" t={3} />
      <Show on={s(2)} delay={900} style={{ ...box(L.TX - 60, L.MY - L.TTS / 2 - 26, 120, 18), zIndex: 4, display: 'grid', placeItems: 'center' }}><span style={tag(15)}>Next Step</span></Show>
    </Frame>
  )
}

/* ------------------------------------------------------------------ css */

const LOCAL_CSS = `
${KF.join('\n')}
.cc-still [class*="s24b-"], .deck-thumb [class*="s24b-"] { animation: none !important; opacity: 1 !important; transform: none !important; }
@media (prefers-reduced-motion: reduce) { [class*="s24b-"] { animation: none !important; } }
`

export const figures: Record<string, Fig> = { B_T03, B_T03B, B_T05, B_T05B, B_T07B }
export const css = K.css() + LOCAL_CSS
