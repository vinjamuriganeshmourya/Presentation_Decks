import { type CSSProperties, type ReactNode } from 'react'
import { colors } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Panel, Wire, Token, keyframes, tag, heading, useHeld, useHot, type Pt } from '@/engine/figkit'
import terraformMark from '../images/tech-terraform.svg'
import trailMark from '../images/aws-cloudtrail.svg'

/*
 * SESSION 24 · Infrastructure as Code · builder A: the manual-provisioning problem and the drift mechanism.
 * House style of Session 22 (3D icons on plinth tiles, official marks on white tiles that never move, >= 20 px equal
 * padding, orthogonal wires from the same constants as the boxes, a flow dot on every wire, a lit item walking
 * first -> last -> first after the build, starting on the last). Loops: transform / opacity on HTML elements only.
 * Held (?still): the final state, nothing lit, nothing moving. Class prefix `s24a-`.
 *
 *   slide 6  A_T01   566 x 380  Manual | IaC before/after: three servers drift apart (1); a rebuild comes out
 *                               different (2), while the code file builds identical servers on the right
 *   slide 7  A_T01B  566 x 380  the same stage: clicks land, the audit trail stays blank (3); ten rounds of manual work
 *                               against one file building many identical servers at once (4)
 *   slide 9  A_T02   566 x 380  a timeline rail of unlabelled dated notes wired into one running server: an incident
 *                               patch (1), an unreviewed console change (2), no file and a question mark (3)
 *   slide 10 A_T02B  566 x 380  the same timeline: AWS CloudTrail catches each change as a log line, the Reason slot
 *                               stays empty (4); two servers compared by hand under a sweeping magnifier (5)
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K = keyframes('s24a')
const RIM = 'inset 0 0 0 1.5px #D3DEF6, 0 12px 24px -16px rgba(31,64,140,0.34)'
const LIT = `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -12px rgba(255,138,61,0.7)`
const DASH = '#A9BEEB'

const stepOf = (p: Record<string, unknown>) => Number(p.step ?? 0)
const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })

/** the build: the step, the lit item, held. The walk after the build starts on the LAST item. */
function useBuild(p: Record<string, unknown>, period: number) {
  const cnt = Number(p.steps ?? 1)
  const held = useHeld()
  const step = held ? cnt : stepOf(p)
  const raw = useHot(cnt, stepOf(p), period)
  const hot = raw >= 0 && stepOf(p) >= cnt ? (raw + cnt - 1) % cnt : raw
  return { step, hot, held, s: (n: number) => step >= n, done: !held && stepOf(p) >= cnt }
}

/* ------------------------------------------------------------------ pieces */

/** a 3D icon (or a mark, or any node) on its plinth with its tag under (or beside) it; the TILE is centred on (x, y) */
function Node({ x, y, label, icon, mark, node, size = 52, k = 0.74, on = true, lit = false, loop = 'bob', d = 0, t, badge, w = 130, tagSize = 14, side, delay = 0, z = 3, children, behind }: { x: number; y: number; label?: string; icon?: Ico3DName; mark?: string; node?: ReactNode; size?: number; k?: number; on?: boolean; lit?: boolean; loop?: Loop; d?: number; t?: number; badge?: Badge; w?: number; tagSize?: number; side?: 'right' | 'left'; delay?: number; z?: number; children?: ReactNode; behind?: ReactNode }) {
  const tile = mark ? <MarkTile src={mark} size={size} lit={lit} /> : (
    <Plinth size={size} lit={lit}>{node ?? <Ico3D name={icon ?? 'doc'} size={Math.round(size * k)} loop={loop} d={d} t={t} badge={badge} />}</Plinth>
  )
  const inner = (
    <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
      {behind}
      <div style={{ position: 'relative', display: 'grid', placeItems: 'center' }}>{tile}</div>
      {children}
    </div>
  )
  if (side) {
    return (
      <Show on={on} delay={delay} style={{ position: 'absolute', top: y - size / 2, height: size, zIndex: z, display: 'flex', flexDirection: side === 'right' ? 'row' : 'row-reverse', alignItems: 'center', gap: 8, ...(side === 'right' ? { left: x - size / 2 } : { right: `calc(100% - ${x + size / 2}px)` }) }}>
        {inner}
        {label && <span style={tag(tagSize)}>{label}</span>}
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

/** a person at a console: the 3D bust with a laptop on its corner */
function Person({ x, y, label, lit = false, size = 50, side }: { x: number; y: number; label: string; lit?: boolean; size?: number; side?: 'right' }) {
  const o = Math.round(size * 0.46)
  return (
    <Node x={x} y={y} size={size} lit={lit} label={label} tagSize={13} side={side} w={110} node={<Ico3D name="user" size={Math.round(size * 0.7)} loop="bob" t={3} />}>
      <span style={{ position: 'absolute', right: -Math.round(o * 0.35), bottom: -Math.round(o * 0.3), width: o + 4, height: o + 4, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 4 }}>
        <Ico3D name="laptop" size={o - 2} loop="pulse" d={0.6} t={2.6} />
      </span>
    </Node>
  )
}

/** the engine's 3D cross turned to the template's orange (blocked = orange, never red) */
const OrangeCross = ({ size }: { size: number }) => (
  <span style={{ display: 'grid', filter: 'hue-rotate(28deg) saturate(1.15) brightness(1.06)' }}>
    <Ico3D name="cross" size={size} loop="none" />
  </span>
)

/** a small white disc holding a 3D icon, centred on (x, y); `shift` = the drifting-setting loop on it */
function Disc({ x, y, on = true, size = 26, icon = 'check', loop = 'pulse', d = 0, t = 2.4, cross = false, z = 9, shift, delay = 0, lit = false }: { x: number; y: number; on?: boolean; size?: number; icon?: Ico3DName; loop?: Loop; d?: number; t?: number; cross?: boolean; z?: number; shift?: number; delay?: number; lit?: boolean }) {
  const instant = useInstant()
  const held = useHeld()
  return (
    <span style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, zIndex: z, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.6)', transition: instant ? 'none' : `opacity 420ms ${EASE} ${on ? delay : 0}ms, transform 520ms ${EASE} ${on ? delay : 0}ms` }}>
      <span className={shift !== undefined && !held ? `s24a-sh s24a-sh${shift}` : undefined} style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: lit ? `inset 0 0 0 2px ${ORANGE}, 0 4px 10px -5px rgba(255,138,61,0.7)` : '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        {cross ? <OrangeCross size={size - 4} /> : <Ico3D name={icon} size={size - 6} loop={loop} d={d} t={t} />}
      </span>
    </span>
  )
}

/** an empty dashed circle where a review tick would be */
const EmptySlot = ({ x, y, size = 24, on = true, delay = 0 }: { x: number; y: number; size?: number; on?: boolean; delay?: number }) => (
  <Show on={on} delay={delay} lift={0} style={{ ...box(x - size / 2, y - size / 2, size, size), zIndex: 9 }}>
    <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#FFFFFF', border: `1.6px dashed ${DASH}`, boxSizing: 'border-box' }} />
  </Show>
)

/** a wire on its own layer (z 2), under the tiles (z 3) */
const W = (props: Parameters<typeof Wire>[0]) => (
  <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}><Wire {...props} /></div>
)

/** a heading pill (white, rim) centred on (x, y); `warn` draws it in the template orange */
function Pill({ x, y, text, on = true, lit = false, w = 104, warn = false, delay = 0 }: { x: number; y: number; text: string; on?: boolean; lit?: boolean; w?: number; warn?: boolean; delay?: number }) {
  const instant = useInstant()
  return (
    <Show on={on} delay={delay} style={{ ...box(x - w / 2, y - 14, w, 28), zIndex: 4 }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: warn ? 'linear-gradient(180deg, #FFFFFF 0%, #FFF1E6 100%)' : '#FFFFFF', boxShadow: lit ? LIT : warn ? 'inset 0 0 0 1.5px #FFC59C, 0 10px 20px -14px rgba(255,138,61,0.6)' : RIM, display: 'grid', placeItems: 'center', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        <span style={{ ...heading(15, warn ? '#E0661A' : colors.brandDeep) }}>{text}</span>
      </span>
    </Show>
  )
}

/** a stack of tiles behind a node (the tile is `size`, centred in its box): `n` copies offset up and right */
const Stack = ({ size, n = 2, on = true, delay = 0, dx = 6, up = false }: { size: number; n?: number; on?: boolean; delay?: number; dx?: number; up?: boolean }) => (
  <>
    {Array.from({ length: n }, (_, i) => n - i).map((k) => (
      <span key={k} style={{ position: 'absolute', left: k * dx, top: up ? -k * dx : 0, width: size, height: size, zIndex: 0 }}>
        <Show on={on} delay={delay + (n - k) * 130} lift={0} style={{ position: 'absolute', inset: 0 }}>
          <span style={{ position: 'absolute', inset: 0, borderRadius: Math.round(size * 0.28), background: 'linear-gradient(180deg, #FFFFFF 0%, #E4ECFF 100%)', boxShadow: 'inset 0 0 0 1.5px #D3DEF6, 0 8px 16px -12px rgba(31,64,140,0.5)', opacity: 1 - k * 0.18 }} />
        </Show>
      </span>
    ))}
  </>
)

/* ================================================================== slides 6-7 · Manual | IaC */

/*
 * 566 x 380. Two halves (x 40..253 and 313..526) split by a dashed rule at x 283. Each: a heading row (y 54), the source
 * (a person at a console / the code file) at y 112, a fork at y 160, three servers at y 200 (columns 70 apart, tags
 * Dev / Staging / Production), and a bottom row at y 290 in the same columns. Left: drift discs on the servers (1), a
 * rebuild arrow from Production to a copy that comes out different (2); T01B: the blank Audit Trail (3), the stack of
 * Ten Rounds with its hourglass (4). Right: ticks on identical servers, the rebuild identical; T01B (4) every server
 * becomes a stack, built at once.
 */
const M = { W: 566, H: 380, LP: 20, RP: 293, PW: 253, PH: 340, HY: 54, SY: 112, SS: 50, FY: 160, VY: 200, VS: 46, BY: 290, BS: 44, PER: 3.4 }
const LCOL = [76, 146, 216]
const RCOL = [349, 419, 489]
const ENVS = ['Dev', 'Staging', 'Production']
const fan = (cx: number, cols: number[]): Pt[][] => cols.map((x) => (x === cx ? [[cx, M.SY + M.SS / 2], [cx, M.VY - M.VS / 2]] : [[cx, M.SY + M.SS / 2], [cx, M.FY], [x, M.FY], [x, M.VY - M.VS / 2]]))
const L_FAN = fan(LCOL[1], LCOL)
const R_FAN = fan(RCOL[1], RCOL)
const TAGB = M.VY + M.VS / 2 + 6 + 16 // under a server's tag
const L_RE: Pt[] = [[LCOL[2], TAGB + 2], [LCOL[2], M.BY - M.BS / 2]]
const R_RE: Pt[] = [[RCOL[2], TAGB + 2], [RCOL[2], M.BY - M.BS / 2]]
/* clicks ride person -> servers one after another; the file feeds all three at once */
const L_RC = L_FAN.map((pts, i) => K.ride(`t01l${i}`, pts, 0.1 + i * 0.9, 1.0 + i * 0.9, M.PER))
const R_RC = R_FAN.map((pts, i) => K.ride(`t01r${i}`, pts, 0.2, 1.2, M.PER / 1.5))
const L_RR = K.ride('t01lre', L_RE, 0.2, 0.9, 2.4)
const R_RR = K.ride('t01rre', R_RE, 0.2, 0.9, 2.4)
const DRIFT: Ico3DName[] = ['gear', 'plugin', 'version']
const DRIFT_LOOP: Loop[] = ['spin', 'pulse', 'tilt']

/** a blank log: a page outline, dashed, nothing on it */
function BlankLog({ x, y, size, on, lit, delay = 0 }: { x: number; y: number; size: number; on: boolean; lit: boolean; delay?: number }) {
  const instant = useInstant()
  const pw = Math.round(size * 0.56)
  const ph = Math.round(size * 0.7)
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x - 50, width: 100, top: y - size / 2, zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <span style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center' }}>
        <span style={{ position: 'absolute', inset: 0, borderRadius: Math.round(size * 0.28), border: `1.8px dashed ${lit ? ORANGE : DASH}`, boxSizing: 'border-box', background: 'rgba(255,255,255,0.6)', transition: instant ? 'none' : `border-color 420ms ${EASE}` }} />
        <span style={{ width: pw, height: ph, borderRadius: 4, border: `1.6px dashed ${lit ? ORANGE : '#B8C9EE'}`, boxSizing: 'border-box', transition: instant ? 'none' : `border-color 420ms ${EASE}` }} />
      </span>
      <span style={{ ...tag(12), marginTop: 6 }}>Audit Trail</span>
    </Show>
  )
}

/** the two panels and everything both slides share */
function ManualVsIac({ drift, rebuild, many = false, hotDrift = false, hotRe = false, hotClick = false, hotMany = false }: { drift: boolean; rebuild: boolean; many?: boolean; hotDrift?: boolean; hotRe?: boolean; hotClick?: boolean; hotMany?: boolean }) {
  return (
    <>
      {/* before | after, split by a quiet dashed rule (no cards inside the figure's own card) */}
      <span aria-hidden style={{ ...box((M.LP + M.PW + M.RP) / 2 - 1, M.HY - 14, 0, M.PH - 40), borderLeft: `1.6px dashed ${DASH}`, zIndex: 1 }} />
      <Pill x={M.LP + 20 + 50} y={M.HY} w={100} text="Manual" />
      <Pill x={M.LP + M.PW - 20 - 37} y={M.HY} w={74} text="Drift" warn on={drift} lit={hotDrift} />
      <Pill x={M.RP + 20 + 50} y={M.HY} w={100} text="IaC" />

      {/* left: a person clicking through the console into three servers */}
      <Person x={LCOL[1]} y={M.SY} size={M.SS} label="Console" side="right" lit={hotClick} />
      {L_FAN.map((pts, i) => <W key={i} pts={pts} head={9} lit={hotClick} />)}
      {L_RC.map((c, i) => <Token key={i} cls={c} size={9} tone={hotClick ? ORANGE : undefined} />)}
      {LCOL.map((x, i) => (
        <Node key={x} x={x} y={M.VY} icon="server" size={M.VS} label={ENVS[i]} tagSize={12} w={70} lit={hotDrift} loop="pulse" d={i * 0.5} t={2.8} />
      ))}
      {LCOL.map((x, i) => <Disc key={x} x={x + 21} y={M.VY - 21} icon={DRIFT[i]} loop={DRIFT_LOOP[i]} t={i === 0 ? 5 : 2.6} size={24} on={drift} delay={i * 320} shift={i} lit={hotDrift} />)}

      {/* right: one code file (the Terraform mark on its corner) builds three identical servers */}
      <Node x={RCOL[1]} y={M.SY} icon="code" size={M.SS} label="Code File" tagSize={13} side="right" loop="bob" t={3.2}
        behind={<span className="fk fk-halo" style={{ position: 'absolute', inset: -12, borderRadius: 26, background: `radial-gradient(closest-side, ${colors.brand}40, ${colors.brand}00)`, ['--fk-t' as string]: '3.4s' } as CSSProperties} />}>
        <span style={{ position: 'absolute', left: -9, bottom: -8, width: 24, height: 24, borderRadius: 7, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 4 }}>
          <img src={terraformMark} alt="" aria-hidden draggable={false} style={{ width: 16, height: 16, objectFit: 'contain', display: 'block' }} />
        </span>
      </Node>
      {R_FAN.map((pts, i) => <W key={i} pts={pts} head={9} lit={hotMany} />)}
      {R_RC.map((c, i) => <Token key={i} cls={c} size={9} />)}
      {RCOL.map((x, i) => (
        <Node key={x} x={x} y={M.VY} icon="server" size={M.VS} label={ENVS[i]} tagSize={12} w={70} lit={hotMany} loop="pulse" d={0.2} t={2.8}
          behind={<Stack size={M.VS} on={many} dx={7} />} />
      ))}
      {RCOL.map((x, i) => <Disc key={x} x={x + 21} y={M.VY - 21} icon="check" size={24} d={0.3} t={2.4} z={9} delay={i * 0} />)}

      {/* the rebuild: Manual comes out different, IaC comes out identical */}
      <W pts={L_RE} head={8} on={rebuild} lit={hotRe} />
      <Token cls={L_RR} size={8} on={rebuild} tone={hotRe ? ORANGE : undefined} />
      <Node x={LCOL[2]} y={M.BY} icon="server" size={M.BS} label="Rebuild" tagSize={12} w={70} on={rebuild} delay={500} lit={hotRe} loop="pulse" t={2.8} />
      <Disc x={LCOL[2] + 20} y={M.BY - 20} cross size={24} on={rebuild} delay={760} />
      <Disc x={LCOL[2] - 20} y={M.BY - 20} icon="version" size={22} loop="tilt" on={rebuild} delay={760} shift={3} />
      <W pts={R_RE} head={8} on={rebuild} />
      <Token cls={R_RR} size={8} on={rebuild} />
      <Node x={RCOL[2]} y={M.BY} icon="server" size={M.BS} label="Rebuild" tagSize={12} w={70} on={rebuild} delay={500} loop="pulse" d={0.2} t={2.8} />
      <Disc x={RCOL[2] + 20} y={M.BY - 20} icon="check" size={24} on={rebuild} delay={760} />
    </>
  )
}

const A_T01: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2200)
  return (
    <Frame w={M.W} h={M.H}>
      <ManualVsIac drift={s(1)} rebuild={s(2)} hotDrift={hot === 0} hotRe={hot === 1} />
    </Frame>
  )
}

const A_T01B: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2200)
  return (
    <Frame w={M.W} h={M.H}>
      <ManualVsIac drift rebuild many={s(2)} hotClick={hot === 0} hotMany={hot === 1} />
      {/* point 3: the console clicks leave no record */}
      <BlankLog x={LCOL[0] - 4} y={M.BY} size={M.BS} on={s(1)} lit={hot === 0} />
      {/* point 4: ten rounds of the same manual work, the clock running */}
      <Node x={LCOL[1] + 4} y={M.BY} icon="hourglass" size={M.BS} label="Ten Rounds" tagSize={12} w={80} on={s(2)} lit={hot === 1} loop="swing" t={3}
        behind={<Stack size={M.BS} n={2} on={s(2)} dx={5} up />}>
        <span style={{ position: 'absolute', left: -10, bottom: -8, width: 24, height: 24, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 4 }}>
          <Ico3D name="refresh" size={18} loop="spin" t={4} />
        </span>
      </Node>
    </Frame>
  )
}

/* ================================================================== slides 9-10 · the drift timeline */

/*
 * 566 x 380. A time rail at y 44 (x 30 -> 417, its head on the question mark), three unlabelled dated notes hanging
 * from it at x 150 / 235 / 320 (56 x 56, pinned on the rail), each wired down and across into the running server's
 * left edge (server at 450, 166, size 64, its tag above it; wires enter at y 178 / 166 / 154, nested so none cross).
 * The question mark sits over the server at the rail's end (450, 64); the empty dashed File tile beside it (524, 166).
 * T02B: a wire from the server's bottom into the AWS CloudTrail card (x 296..546, y 236..352): the mark, three log
 * lines with a tick, an empty dashed Reason slot (4); bottom left, two servers (x 80 / 200, y 306) under a magnifier
 * sweeping between them, tagged By Hand (5).
 */
const D = { W: 566, H: 380, RY: 44, NS: 56, NT: 34, SX: 450, SY: 166, SS: 64, QY: 64, QS: 50, FX: 524, FS: 40, CX0: 296, CX1: 546, CY0: 236, CY1: 352, PER: 4.2 }
const NX = [150, 235, 320]
const WY = [178, 166, 154]
const NB = D.NT + D.NS // a note's bottom edge
const D_RAIL: Pt[] = [[30, D.RY], [D.SX - D.QS / 2 - 8, D.RY]]
const D_NOTE: Pt[][] = NX.map((x, i) => [[x, NB], [x, WY[i]], [D.SX - D.SS / 2, WY[i]]])
const D_LOG: Pt[] = [[D.SX, D.SY + D.SS / 2], [D.SX, D.CY0]]
const D_RRAIL = K.ride('t02rail', D_RAIL, 0.1, 3.6, 4.2, 0.9)
const D_RN = D_NOTE.map((pts, i) => K.ride(`t02n${i}`, pts, 0.2 + i * 1.2, 1.3 + i * 1.2, D.PER))
/* each change, once it reaches the server, is caught by CloudTrail: three dots ride down in date order */
const D_RL = [0, 1, 2].map((i) => K.ride(`t02l${i}`, D_LOG, 1.4 + i * 1.2, 1.9 + i * 1.2, D.PER))
const CMP = [80, 200]
const CMPY = 306
const MAGY = 256

/** a small glossy calendar page: the note's date mark (the note itself carries no words) */
const DateMark = ({ size = 30 }: { size?: number }) => (
  <span style={{ position: 'relative', width: size, height: size, borderRadius: Math.round(size * 0.22), background: 'linear-gradient(180deg, #FFFFFF 0%, #E9F0FF 100%)', boxShadow: 'inset 0 0 0 1.3px #C9D8FA, 0 4px 8px -4px rgba(31,64,140,0.55)', overflow: 'visible', display: 'block' }}>
    <span style={{ position: 'absolute', left: 0, right: 0, top: 0, height: Math.round(size * 0.32), borderRadius: `${Math.round(size * 0.22)}px ${Math.round(size * 0.22)}px 0 0`, background: 'linear-gradient(180deg, #8DB0FF 0%, #2D63FB 60%, #1640C8 100%)' }} />
    {[0.3, 0.7].map((f) => <span key={f} style={{ position: 'absolute', left: size * f - 2, top: -3, width: 4, height: 8, borderRadius: 2, background: 'linear-gradient(180deg, #5C7FD8, #0D2A8C)' }} />)}
    {[0, 1, 2].flatMap((c) => [0, 1].map((r) => (
      <span key={`${c}${r}`} style={{ position: 'absolute', left: size * (0.2 + c * 0.25), top: size * (0.48 + r * 0.24), width: size * 0.14, height: size * 0.14, borderRadius: 2, background: c === 1 && r === 0 ? '#2D63FB' : '#B9CBF5' }} />
    )))}
  </span>
)

/** an unlabelled sticky note: a pale sheet pinned to the rail, a calendar mark for its date, a folded corner */
function Note({ i, on, lit, delay = 0, children }: { i: number; on: boolean; lit: boolean; delay?: number; children?: ReactNode }) {
  const instant = useInstant()
  const held = useHeld()
  const x = NX[i]
  const rot = [-3, 2, -2][i]
  return (
    <Show on={on} delay={delay} lift={-8} style={{ ...box(x - D.NS / 2, D.NT, D.NS, D.NS), zIndex: 4 }}>
      <span className={held ? undefined : `s24a-np s24a-np${i}`} style={{ position: 'absolute', inset: 0, display: 'block' }}>
        <span style={{ position: 'absolute', inset: 0, transform: `rotate(${rot}deg)`, borderRadius: '6px 6px 16px 6px', background: 'linear-gradient(170deg, #FFFFFF 0%, #EAF1FF 70%, #DCE7FF 100%)', boxShadow: lit ? LIT : 'inset 0 0 0 1.5px #D3DEF6, 0 12px 20px -12px rgba(31,64,140,0.55)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, display: 'grid', placeItems: 'center' }}>
          <span style={{ position: 'absolute', right: 0, bottom: 0, width: 16, height: 16, borderRadius: '6px 0 14px 0', background: 'linear-gradient(135deg, #C9D8FA 0%, #A9BEEB 100%)' }} />
          <span style={{ marginTop: 14, display: 'grid' }}><DateMark size={26} /></span>
        </span>
      </span>
      {/* the pin on the rail */}
      <span style={{ position: 'absolute', left: D.NS / 2 - 5, top: D.RY - D.NT - 5, width: 10, height: 10, borderRadius: 99, background: 'radial-gradient(circle at 35% 30%, #9DB8FF 0%, #2D63FB 55%, #1640C8 100%)', boxShadow: '0 2px 4px -1px rgba(13,42,140,0.6)', zIndex: 2 }} />
      {children}
    </Show>
  )
}

/** the parts both timeline slides share */
function Timeline({ n1, n2, n3, file, hot1 = false, hot2 = false, hot3 = false, hotSrv = false }: { n1: boolean; n2: boolean; n3: boolean; file: boolean; hot1?: boolean; hot2?: boolean; hot3?: boolean; hotSrv?: boolean }) {
  const instant = useInstant()
  const held = useHeld()
  const notes = [n1, n2, n3]
  const hots = [hot1, hot2, hot3]
  return (
    <>
      {/* the time rail, its head on the question mark */}
      <W pts={D_RAIL} head={10} width={4} color="#9DB4EA" />
      <Token cls={D_RRAIL} size={9} />
      {/* the three dated changes, each wired into the running server */}
      {D_NOTE.map((pts, i) => <W key={i} pts={pts} head={9} on={notes[i]} lit={hots[i]} delay={300} />)}
      {D_RN.map((c, i) => <Token key={i} cls={c} size={9} on={notes[i]} tone={hots[i] ? ORANGE : undefined} />)}
      <Note i={0} on={n1} lit={hot1}>
        <Disc x={D.NS - 2} y={D.NS - 4} icon="bell" loop="swing" t={2.4} size={26} />
      </Note>
      <Note i={1} on={n2} lit={hot2}>
        <Disc x={D.NS - 2} y={D.NS - 4} icon="laptop" loop="pulse" t={2.6} size={26} />
        <EmptySlot x={2} y={D.NS - 4} size={24} />
      </Note>
      <Note i={2} on={n3} lit={hot3} />
      {/* the running server (its tag above it): patched (1), a setting changed (2) */}
      <div style={{ ...box(D.SX - 50, D.SY - D.SS / 2 - 26, 100, 18), zIndex: 3, display: 'grid', placeItems: 'center' }}><span style={tag(14)}>Server</span></div>
      <Node x={D.SX} y={D.SY} icon="server" size={D.SS} loop="pulse" t={2.6} lit={hot3 || hotSrv} />
      <Disc x={D.SX + D.SS / 2 - 2} y={D.SY - D.SS / 2 + 6} icon="wrench" loop="tilt" t={2.8} size={26} on={n1} delay={600} lit={hot1} />
      <Disc x={D.SX + D.SS / 2 - 2} y={D.SY + D.SS / 2 - 6} icon="gear" loop="spin" t={5} size={26} on={n2} delay={600} lit={hot2} />
      {/* the question mark over it, at the rail's end */}
      <div style={{ ...box(D.SX - D.QS / 2, D.QY - D.QS / 2, D.QS, D.QS), zIndex: 4 }}>
        <span className={held ? undefined : 's24a-qm'} style={{ position: 'absolute', inset: 0, display: 'block' }}>
          <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: hot3 ? 'linear-gradient(180deg, #FFFFFF 0%, #FFF1E6 100%)' : 'linear-gradient(180deg, #FFFFFF 0%, #EEF3FF 100%)', boxShadow: hot3 ? LIT : RIM, display: 'grid', placeItems: 'center', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
            <span style={{ ...heading(32, hot3 ? '#E0661A' : colors.brand), lineHeight: 1, transition: instant ? 'none' : `color 420ms ${EASE}` }}>?</span>
          </span>
        </span>
      </div>
      {/* no file says what the server should look like */}
      <Show on={file} style={{ position: 'absolute', left: D.FX - 30, width: 60, top: D.SY - D.FS / 2, zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <span style={{ position: 'relative', width: D.FS, height: D.FS, display: 'grid', placeItems: 'center' }}>
          <span style={{ position: 'absolute', inset: 0, borderRadius: 12, border: `1.8px dashed ${hot3 ? ORANGE : DASH}`, boxSizing: 'border-box', background: 'rgba(255,255,255,0.6)', transition: instant ? 'none' : `border-color 420ms ${EASE}` }} />
          <span style={{ opacity: 0.28, display: 'grid' }}><Ico3D name="doc" size={26} loop="none" /></span>
        </span>
        <span style={{ ...tag(13), marginTop: 6 }}>File</span>
      </Show>
    </>
  )
}

const A_T02: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 3 }, 2200)
  return (
    <Frame w={D.W} h={D.H}>
      <Timeline n1={s(1)} n2={s(2)} n3={s(3)} file={s(3)} hot1={hot === 0} hot2={hot === 1} hot3={hot === 2} />
    </Frame>
  )
}

/* the CloudTrail card's inner layout (inner padding 20: x 316..526, y 256..332) */
const LG = { MX: 346, MY: 282, MS: 44, LX0: 392, LX1: 526, R0: 256, RH: 14, RG: 4 }

const A_T02B: Fig = (p) => {
  const { hot, s, held } = useBuild({ ...p, steps: p.steps ?? 2 }, 2400)
  const instant = useInstant()
  const logLit = hot === 0
  const cmpLit = hot === 1
  const rows = [0, 1, 2]
  const reasonY = LG.R0 + 3 * (LG.RH + LG.RG)
  const bar = [[64, 30], [78, 22], [54, 40]]
  return (
    <Frame w={D.W} h={D.H}>
      <Timeline n1 n2 n3 file hotSrv={logLit} />
      {/* point 4: AWS CloudTrail catches each change as a log line, but the Reason stays empty */}
      <W pts={D_LOG} head={9} on={s(1)} lit={logLit} />
      {D_RL.map((c, i) => <Token key={i} cls={c} size={8} on={s(1)} tone={logLit ? ORANGE : undefined} />)}
      <Panel x={D.CX0} y={D.CY0} w={D.CX1 - D.CX0} h={D.CY1 - D.CY0} on={s(1)} lit={logLit} />
      <Node x={LG.MX} y={LG.MY} mark={trailMark} size={LG.MS} label="CloudTrail" tagSize={13} w={90} on={s(1)} z={4} />
      {rows.map((r) => {
        const y = LG.R0 + r * (LG.RH + LG.RG)
        return (
          <Show key={r} on={s(1)} delay={300 + r * 260} style={{ ...box(LG.LX0, y, LG.LX1 - LG.LX0, LG.RH), zIndex: 4 }}>
            <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#F3F7FF', boxShadow: 'inset 0 0 0 1.2px #D3DEF6' }} />
            <span className={held ? undefined : `s24a-tk s24a-tk${r}`} style={{ position: 'absolute', left: 2, top: 0, width: 14, height: 14, display: 'grid', placeItems: 'center' }}>
              <Ico3D name="check" size={14} loop="none" />
            </span>
            <span style={{ position: 'absolute', left: 22, top: 5, width: bar[r][0], height: 4, borderRadius: 3, background: '#A9BEEB' }} />
            <span style={{ position: 'absolute', left: 22 + bar[r][0] + 6, top: 5, width: bar[r][1], height: 4, borderRadius: 3, background: '#CBD8F4' }} />
          </Show>
        )
      })}
      <Show on={s(1)} delay={1100} style={{ ...box(LG.LX0, reasonY + 2, LG.LX1 - LG.LX0, 332 - reasonY - 2), zIndex: 4 }}>
        <span style={{ position: 'absolute', inset: 0, borderRadius: 8, border: `1.6px dashed ${logLit ? ORANGE : DASH}`, boxSizing: 'border-box', transition: instant ? 'none' : `border-color 420ms ${EASE}` }} />
        <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', ...tag(12, '#7E93C4') }}>Reason</span>
      </Show>
      {/* point 5: debugging means comparing servers by hand */}
      <Show on={s(2)} style={{ ...box((CMP[0] + CMP[1]) / 2 - 50, MAGY - 46, 100, 18), zIndex: 4, display: 'grid', placeItems: 'center' }}>
        <span style={tag(13)}>By Hand</span>
      </Show>
      <Node x={CMP[0]} y={CMPY} icon="server" size={44} label="Staging" tagSize={12} w={70} on={s(2)} lit={cmpLit} loop="pulse" t={2.8} />
      <Node x={CMP[1]} y={CMPY} icon="server" size={44} label="Production" tagSize={12} w={70} on={s(2)} delay={130} lit={cmpLit} loop="pulse" d={0.6} t={2.8} />
      <Show on={s(2)} delay={300} style={{ ...box(CMP[0] - 18, MAGY - 18, 36, 36), zIndex: 6 }}>
        <span className={held ? undefined : 's24a-sweep'} style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', borderRadius: 99, background: '#FFFFFF', boxShadow: cmpLit ? `inset 0 0 0 2px ${ORANGE}, 0 6px 14px -6px rgba(255,138,61,0.7)` : '0 6px 14px -6px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', transform: held ? `translateX(${(CMP[1] - CMP[0]) / 2}px)` : undefined, transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
          <Ico3D name="search" size={28} loop="none" />
        </span>
      </Show>
    </Frame>
  )
}

/* ------------------------------------------------------------------ css */

const SWEEP = CMP[1] - CMP[0]
const LOCAL_CSS = `
${[0, 1, 2, 3].map((i) => `@keyframes s24a-sh${i} { 0%, 100% { transform: translate(0, 0) rotate(0deg) } 30% { transform: translate(${[-2, 2, -1, 2][i]}px, ${[1, -2, 2, -1][i]}px) rotate(${[-8, 6, -10, 8][i]}deg) } 65% { transform: translate(${[2, -1, 2, -2][i]}px, ${[-1, 1, -2, 1][i]}px) rotate(${[6, -6, 8, -6][i]}deg) } }\n.s24a-sh${i} { animation: s24a-sh${i} ${[2.6, 3.0, 2.8, 3.2][i]}s cubic-bezier(0.45,0,0.55,1) infinite; animation-delay: ${-i * 0.7}s; }`).join('\n')}
${[0, 1, 2].map((i) => `@keyframes s24a-np${i} { 0%, ${i * 30}%, ${i * 30 + 24}%, 100% { transform: scale(1) } ${i * 30 + 12}% { transform: scale(1.07) } }\n.s24a-np${i} { animation: s24a-np${i} 3.6s cubic-bezier(0.45,0,0.55,1) infinite; }`).join('\n')}
@keyframes s24a-qm { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-5px) } }
.s24a-qm { animation: s24a-qm 2.4s cubic-bezier(0.45,0,0.55,1) infinite; }
${[0, 1, 2].map((i) => `@keyframes s24a-tk${i} { 0%, ${i * 28}%, ${i * 28 + 22}%, 100% { transform: scale(1) } ${i * 28 + 10}% { transform: scale(1.3) } }\n.s24a-tk${i} { animation: s24a-tk${i} 4.2s cubic-bezier(0.45,0,0.55,1) infinite; }`).join('\n')}
@keyframes s24a-sweep { 0%, 100% { transform: translateX(0) } 50% { transform: translateX(${SWEEP}px) } }
.s24a-sweep { animation: s24a-sweep 3.2s cubic-bezier(0.45,0,0.55,1) infinite; }
.cc-still .s24a-sh, .deck-thumb .s24a-sh, .cc-still .s24a-np, .deck-thumb .s24a-np, .cc-still .s24a-qm, .deck-thumb .s24a-qm, .cc-still .s24a-tk, .deck-thumb .s24a-tk { animation: none !important; transform: none !important; }
.cc-still .s24a-sweep, .deck-thumb .s24a-sweep { animation: none !important; transform: translateX(${SWEEP / 2}px) !important; }
@media (prefers-reduced-motion: reduce) { .s24a-sh, .s24a-np, .s24a-qm, .s24a-tk, .s24a-sweep { animation: none !important; } }
`

export const figures: Record<string, Fig> = { A_T01, A_T01B, A_T02, A_T02B }
export const css = K.css() + LOCAL_CSS
