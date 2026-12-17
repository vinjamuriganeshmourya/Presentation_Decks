import type { CSSProperties, ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Panel, Wire, Junction, Token, keyframes, tag, useHeld, type Pt } from '@/engine/figkit'
import html5Mark from '../images/tech-html5.svg'
import css3Mark from '../images/tech-css3.svg'
import jsMark from '../images/tech-javascript.png'

/*
 * SESSION 23 · CI/CD Pipelines in Practice · builder B (file b), section 2 Build & Test Stages
 *   slide 14 B_T06   Install -> Lint -> Unit Test -> Quality Gate, then the pass / fail fork
 *   slide 15 B_T07   a code file scanned, flagged lines; HTML and CSS / JavaScript / Seconds cards
 *   slide 17 B_T08   Tests -> Exit Code -> Quality Gate (Coverage meter, 80%) -> Pass -> Build / Fail
 *   slide 18 B_T08B  the same drawing: the threshold, then the halt
 *   slide 19 B_T09   Lint -> Unit Tests -> Image Build -> Deploy, a cost stack under each, the Main Branch strip
 *   slide 20 B_T09B  the same drawing: the post-deployment rollback, then the protected branch
 * Every point slide is `pointsLoop`: the lit element is the engine's `litAt`, nothing walks on its own. Held frames:
 * the whole drawing, nothing lit, nothing moving. Loops are transform / opacity on HTML elements only. Prefix s23b-.
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K0 = keyframes('s23b')
/** user 2026-12-16: every loop cycle is 2.5 s or less; a longer one is compressed as a whole (delays and ride times scale with it) */
const CAP = 2.4
const cf = (period: number) => (period > CAP ? CAP / period : 1)
/** user 2026-12-16 (round 2): the travelling blue dots keep their original speed, so rides are not capped */
const K = K0
const KF: string[] = []
const MONO = fonts.mono
const GREEN = colors.success
const GREY = '#9DB0D3'
const W = 526
const H = 340

function useLit(p: Record<string, unknown>) {
  const held = useHeld()
  const cnt = Number(p.steps ?? 1)
  const step = held ? cnt : Number(p.step ?? 0)
  const la = Number(p.litAt ?? 0)
  const hot = held ? -1 : la > 0 ? la - 1 : -1
  return { held, step, hot, s: (n: number) => step >= n }
}

/** a looping opacity / transform keyframe set, registered once */
function anim(name: string, frames: string, period: number, timing = 'ease-in-out') {
  period *= cf(period)
  const cls = `s23b-${name}`
  KF.push(`@keyframes ${cls} { ${frames} }\n.${cls} { animation: ${cls} ${period}s ${timing} infinite; }`)
  return cls
}

const TAG_H = 17

/** a tile (3D icon on a plinth, or an official mark) with its Title Case tag, centred on the TILE at (x, y) */
function Node({ x, y, k, size = 56, icon, mark, label, lit = false, on = true, dim = false, skipped = false, warm = false, badge, loop = 'bob', d = 0, delay = 0, w = 110, above = false }: {
  x: number; y: number; k: string; size?: number; icon?: Ico3DName; mark?: string; label?: string; lit?: boolean; on?: boolean; dim?: boolean; skipped?: boolean; warm?: boolean; badge?: Badge; loop?: Loop; d?: number; delay?: number; w?: number; above?: boolean
}) {
  const instant = useInstant()
  const top = above && label ? y - size / 2 - TAG_H - 8 : y - size / 2
  const t = label ? <span style={tag(14)}>{label}</span> : null
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x - w / 2, top, width: w, zIndex: 3 }}>
      <div data-k={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, opacity: dim || skipped ? 0.4 : 1, transition: instant ? 'none' : `opacity 420ms ${EASE}` }}>
        {above && t}
        <span style={{ position: 'relative', display: 'grid', placeItems: 'center', width: size, height: size }}>
          {mark ? (
            <MarkTile src={mark} size={size} lit={lit} />
          ) : (
            <Plinth size={size} lit={lit} warm={warm}>
              <Ico3D name={icon ?? 'doc'} size={Math.round(size * 0.72)} loop={loop} d={d} badge={badge} />
            </Plinth>
          )}
          {skipped && <span aria-hidden style={{ position: 'absolute', inset: -5, borderRadius: Math.round(size * 0.28) + 5, border: `2px dashed ${GREY}` }} />}
        </span>
        {!above && t}
      </div>
    </Show>
  )
}

/** a small 3D icon laid over a point (a stop, a cross, a tool on a wire) */
function Disc({ x, y, k, icon, size = 30, on = true, loop = 'pulse', d = 0, cls }: { x: number; y: number; k: string; icon: Ico3DName; size?: number; on?: boolean; loop?: Loop; d?: number; cls?: string }) {
  return (
    <Show on={on} lift={0} style={{ position: 'absolute', left: x - size / 2 - 3, top: y - size / 2 - 3, width: size + 6, height: size + 6, zIndex: 6 }}>
      <span data-k={k} className={cls} style={{ display: 'grid', placeItems: 'center', width: size + 6, height: size + 6, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 6px 14px -8px rgba(31,64,140,0.6)' }}>
        <Ico3D name={icon} size={size} loop={loop} d={d} />
      </span>
    </Show>
  )
}

/** flow dots under the tiles (they pass behind a stage, as into it) */
const Under = ({ children }: { children: ReactNode }) => <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>{children}</div>
/** a layer carrying a looping class (opacity / transform), or nothing when off */
const Layer = ({ cls, on = true, z = 1, children, style }: { cls?: string; on?: boolean; z?: number; children: ReactNode; style?: CSSProperties }) =>
  on ? <div className={cls} style={{ position: 'absolute', inset: 0, zIndex: z, pointerEvents: 'none', ...style }}>{children}</div> : null

/* ================================================================== B_T06 */

/* a wide frame for the lead layout: the four steps across the box, the pass / fail fork to the gate's right */
const T6 = { W: 1060, H: 270, Y: 135, S: 80, XS: [100, 300, 500, 700], JX: 830, PX: 960, PY: 66, FY: 204, S2: 72 }
const T6_NAMES: { icon: Ico3DName; label: string }[] = [
  { icon: 'package', label: 'Dependency install' },
  { icon: 'search', label: 'Linting' },
  { icon: 'checklist', label: 'Unit tests' },
  { icon: 'gate', label: 'Quality gate' },
]
const T6_GX = T6.XS[3]
const T6_STEM: Pt[] = [[T6_GX + T6.S / 2, T6.Y], [T6.JX, T6.Y]]
const T6_PASS: Pt[] = [[T6.JX, T6.Y], [T6.JX, T6.PY], [T6.PX - T6.S2 / 2, T6.PY]]
const T6_FAIL: Pt[] = [[T6.JX, T6.Y], [T6.JX, T6.FY], [T6.PX - T6.S2 / 2, T6.FY]]
const T6_RIDE_P = K.ride('t6p', [[T6.XS[0], T6.Y], [T6.JX, T6.Y], [T6.JX, T6.PY], [T6.PX, T6.PY]], 0.2, 3.0, 7)
const T6_RIDE_F = K.ride('t6f', [[T6.XS[0], T6.Y], [T6.JX, T6.Y], [T6.JX, T6.FY], [T6.PX, T6.FY]], 3.7, 6.5, 7)

const B_T06: Fig = (p) => {
  const { held, hot, s } = useLit(p)
  const flow = s(4) && !held
  return (
    <Frame w={T6.W} h={T6.H}>
      {T6_NAMES.map((n, i) => (
        <Node key={i} k={`t06-stage${i + 1}`} x={T6.XS[i]} y={T6.Y} size={T6.S} icon={n.icon} label={n.label} above w={170} on={s(i + 1)} lit={hot === i} d={i * 0.5} />
      ))}
      {[0, 1, 2].map((i) => (
        <Wire key={i} pts={[[T6.XS[i] + T6.S / 2, T6.Y], [T6.XS[i + 1] - T6.S / 2, T6.Y]]} head={10} on={s(i + 2)} />
      ))}
      <Wire pts={T6_STEM} head={0} on={s(4)} />
      <Wire pts={T6_PASS} head={10} color={GREEN} on={s(4)} delay={200} />
      <Wire pts={T6_FAIL} head={10} color={ORANGE} on={s(4)} delay={200} />
      <Junction x={T6.JX} y={T6.Y} on={s(4)} />
      <Node k="t06-pass" x={T6.PX} y={T6.PY} size={T6.S2} icon="check" label="Pass" w={140} on={s(4)} delay={500} d={0.3} />
      <Node k="t06-fail" x={T6.PX} y={T6.FY} size={T6.S2} icon="stop" label="Fail" w={140} warm on={s(4)} delay={600} d={0.9} loop="pulse" />
      <Under>
        <Token cls={T6_RIDE_P} tone={GREEN} on={flow} />
        <Token cls={T6_RIDE_F} tone={ORANGE} on={flow} />
      </Under>
    </Frame>
  )
}

/* ================================================================== B_T07 */

const T7 = { PX: 20, PY: 20, PW: 486, PH: 172, HEAD: 40, CY: 214, CH: 106, CW: 150, CX: [20, 188, 356] }
const T7_LINES = [
  { x: 0, w: 250 },
  { x: 24, w: 190 },
  { x: 24, w: 300 },
  { x: 0, w: 220 },
  { x: 24, w: 270 },
  { x: 24, w: 160 },
]
const T7_FLAG: Record<number, number> = { 0: 0, 1: 0, 3: 1, 5: 1 }
const LINE_Y = (i: number) => T7.PY + T7.HEAD + 16 + i * 18
const T7_SCAN = anim('scan', `0% { transform: translateY(0); opacity: 0 } 8% { opacity: 1 } 88% { opacity: 1 } 100% { transform: translateY(${LINE_Y(5) - LINE_Y(0) + 14}px); opacity: 0 }`, 3.4, 'linear')

function Squiggle({ w, lit }: { w: number; lit: boolean }) {
  const instant = useInstant()
  let d = 'M 0 3'
  for (let x = 0; x < w; x += 8) d += ` q 2 -3 4 0 q 2 3 4 0`
  return (
    <svg aria-hidden width={w} height={6} style={{ position: 'absolute', left: 0, top: 10, overflow: 'visible', opacity: lit ? 1 : 0.6, transition: instant ? 'none' : `opacity 420ms ${EASE}` }}>
      <path d={d} fill="none" stroke={ORANGE} strokeWidth={lit ? 2.2 : 1.6} strokeLinecap="round" />
    </svg>
  )
}

const B_T07: Fig = (p) => {
  const { held, hot, s } = useLit(p)
  const instant = useInstant()
  const bx = T7.PX + 24
  return (
    <Frame w={W} h={H}>
      {/* the source file, scanned without running it */}
      <Panel x={T7.PX} y={T7.PY} w={T7.PW} h={T7.PH} />
      <div data-k="t07-file" style={{ position: 'absolute', left: T7.PX + 20, top: T7.PY + 10, height: 28, zIndex: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Ico3D name="doc" size={24} loop="bob" />
        <MarkTile src={html5Mark} size={26} lit={hot === 0} />
        <MarkTile src={css3Mark} size={26} lit={hot === 0} />
        <MarkTile src={jsMark} size={26} lit={hot === 1} />
      </div>
      <div aria-hidden style={{ position: 'absolute', left: T7.PX + 1, top: T7.PY + T7.HEAD + 2, width: T7.PW - 2, height: 1, background: colors.line, zIndex: 4 }} />
      {T7_LINES.map((l, i) => {
        const g = T7_FLAG[i]
        const flagged = g !== undefined && s(g + 1)
        return (
          <div key={i} data-k={`t07-line${i + 1}`} style={{ position: 'absolute', left: bx + l.x, top: LINE_Y(i), width: l.w, height: 8, zIndex: 4 }}>
            <span style={{ position: 'absolute', inset: 0, borderRadius: 4, background: flagged && hot === g ? '#FFD7BA' : '#D9E4FA', transition: instant ? 'none' : `background 420ms ${EASE}` }} />
            {g !== undefined && (
              <Show on={flagged} lift={0} style={{ position: 'absolute', inset: 0 }}>
                <Squiggle w={l.w} lit={hot === g} />
              </Show>
            )}
          </div>
        )
      })}
      {!held && (
        <div aria-hidden className={T7_SCAN} style={{ position: 'absolute', left: T7.PX + 12, top: LINE_Y(0) - 4, width: T7.PW - 24, height: 3, borderRadius: 3, zIndex: 5, background: `linear-gradient(90deg, ${colors.brand}00, ${colors.brand}, ${colors.brand}00)`, boxShadow: `0 0 10px ${colors.brand}88` }} />
      )}
      {/* the three cards, one per point */}
      <Panel x={T7.CX[0]} y={T7.CY} w={T7.CW} h={T7.CH} on={s(1)} lit={hot === 0}>
        <div data-k="t07-card1" style={{ position: 'absolute', inset: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <MarkTile src={html5Mark} size={44} />
            <MarkTile src={css3Mark} size={44} />
          </div>
          <span style={tag(14)}>HTML And CSS</span>
        </div>
      </Panel>
      <Panel x={T7.CX[1]} y={T7.CY} w={T7.CW} h={T7.CH} on={s(2)} lit={hot === 1}>
        <div data-k="t07-card2" style={{ position: 'absolute', inset: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between' }}>
          <MarkTile src={jsMark} size={44} />
          <span style={tag(14)}>JavaScript</span>
        </div>
      </Panel>
      <Panel x={T7.CX[2]} y={T7.CY} w={T7.CW} h={T7.CH} on={s(3)} lit={hot === 2}>
        <div data-k="t07-card3" style={{ position: 'absolute', inset: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Plinth size={44}>
              <Ico3D name="stopwatch" size={32} loop="tilt" />
            </Plinth>
            <span style={{ display: 'flex', gap: 4, opacity: 0.45 }}>
              <Ico3D name="server" size={24} loop="none" badge="cross" />
              <Ico3D name="container" size={24} loop="none" badge="cross" />
            </span>
          </div>
          <span style={tag(14)}>Seconds</span>
        </div>
      </Panel>
    </Frame>
  )
}

/* ================================================================== B_T08 / B_T08B */

const T8 = { Y: 172, S: 56, TX: 48, EX: 156, GX: 266, PX: 398, BX: 478, PY: 84, FY: 260, JX: 348, MX: 204, MY: 18, MW: 124, MH: 86 }
const T8_STEM: Pt[] = [[T8.GX + T8.S / 2, T8.Y], [T8.JX, T8.Y]]
const T8_PASS: Pt[] = [[T8.JX, T8.Y], [T8.JX, T8.PY], [T8.PX - T8.S / 2, T8.PY]]
const T8_FAIL: Pt[] = [[T8.JX, T8.Y], [T8.JX, T8.FY], [T8.PX - T8.S / 2, T8.FY]]
const T8_TRACK = { x: T8.MX + 16, y: T8.MY + 34, w: T8.MW - 32, h: 12 }
const T8_MARK = T8_TRACK.x + T8_TRACK.w * 0.8
/* exit code 0 then nonzero, the matching route glowing with it (4 s each way) */
const T8_ZERO = anim('zero', '0%, 44% { opacity: 1 } 50%, 94% { opacity: 0 } 100% { opacity: 1 }', 6)
const T8_NONZERO = anim('nonzero', '0%, 44% { opacity: 0 } 50%, 94% { opacity: 1 } 100% { opacity: 0 }', 6)
/* the coverage needle rises above 80 and falls below it; the gate closes while it is below */
const T8_FILL = anim('fill', '0%, 36% { transform: scaleX(0.92) } 50%, 86% { transform: scaleX(0.62) } 100% { transform: scaleX(0.92) }', 6)
const T8_BELOW = anim('below', '0%, 38% { opacity: 0 } 48%, 88% { opacity: 1 } 98%, 100% { opacity: 0 }', 6)
const T8_RIDE_PASS = K.ride('t8p', [[T8.TX, T8.Y], [T8.JX, T8.Y], [T8.JX, T8.PY], [T8.BX, T8.PY]], 0.3, 3.2, 4.2)
const T8_RIDE_FAIL = K.ride('t8f', [[T8.GX, T8.Y], [T8.JX, T8.Y], [T8.JX, T8.FY], [T8.PX, T8.FY]], 0.3, 2.4, 3.6)

function T8Figure({ p, frame }: { p: Record<string, unknown>; frame: 'A' | 'B' }) {
  const { held, hot } = useLit(p)
  const k = frame === 'A' ? 't08' : 't08b'
  const codeRun = frame === 'A' && hot === 0
  const gateLit = frame === 'A' && hot === 1
  const meterRun = frame === 'B' && hot === 0
  const halt = frame === 'B' && hot === 1
  const gateClosedLoop = meterRun
  return (
    <Frame w={W} h={H}>
      {/* the coverage threshold the gate reads */}
      <Panel x={T8.MX} y={T8.MY} w={T8.MW} h={T8.MH} lit={meterRun}>
        <div data-k={`${k}-meter`} style={{ position: 'absolute', left: 0, right: 0, top: 10, display: 'grid', placeItems: 'center' }}>
          <span style={tag(13)}>Coverage</span>
        </div>
      </Panel>
      <div style={{ position: 'absolute', left: T8_TRACK.x, top: T8_TRACK.y, width: T8_TRACK.w, height: T8_TRACK.h, borderRadius: 6, background: '#E3EBFB', overflow: 'hidden', zIndex: 4 }}>
        {meterRun ? (
          <span className={T8_FILL} style={{ position: 'absolute', inset: 0, transformOrigin: 'left center' }}>
            <span style={{ position: 'absolute', inset: 0, background: GREEN, opacity: 0.85 }} />
            <span className={T8_BELOW} style={{ position: 'absolute', inset: 0, background: ORANGE }} />
          </span>
        ) : (
          <span style={{ position: 'absolute', inset: 0, transformOrigin: 'left center', transform: 'scaleX(0.92)', background: GREEN, opacity: 0.85 }} />
        )}
      </div>
      <span aria-hidden style={{ position: 'absolute', left: T8_MARK - 1.5, top: T8_TRACK.y - 5, width: 3, height: T8_TRACK.h + 10, borderRadius: 2, background: colors.brandDeep, zIndex: 5 }} />
      <span data-k={`${k}-mark`} style={{ ...tag(13), position: 'absolute', left: T8_MARK - 24, width: 48, top: T8_TRACK.y + T8_TRACK.h + 8, zIndex: 5 }}>80%</span>
      <Wire pts={[[T8.GX, T8.MY + T8.MH], [T8.GX, T8.Y - T8.S / 2]]} head={8} width={2.2} />

      {/* tests -> exit code -> gate */}
      <Node k={`${k}-tests`} x={T8.TX} y={T8.Y} size={T8.S} icon="checklist" label="Tests" badge={gateLit ? 'check' : undefined} d={0.2} w={90} />
      <Node k={`${k}-exit`} x={T8.EX} y={T8.Y} size={T8.S} icon="terminal" label="Exit Code" lit={codeRun} d={0.6} w={100} />
      <div data-k={`${k}-code`} style={{ position: 'absolute', left: T8.EX - 42, top: T8.Y - T8.S / 2 - 34, width: 84, height: 24, zIndex: 5 }}>
        <span style={{ position: 'absolute', inset: 0, borderRadius: 8, background: '#FFFFFF', boxShadow: `inset 0 0 0 1.5px ${colors.line}` }} />
        <Layer cls={codeRun ? T8_ZERO : undefined} z={2}>
          <span style={{ display: 'grid', placeItems: 'center', height: 24, fontFamily: MONO, fontVariantLigatures: 'none', fontWeight: 700, fontSize: 15, color: GREEN }}>Zero</span>
        </Layer>
        <Layer cls={T8_NONZERO} on={codeRun} z={2}>
          <span style={{ display: 'grid', placeItems: 'center', height: 24, fontFamily: MONO, fontVariantLigatures: 'none', fontWeight: 700, fontSize: 15, color: ORANGE }}>Nonzero</span>
        </Layer>
      </div>
      <Wire pts={[[T8.TX + T8.S / 2, T8.Y], [T8.EX - T8.S / 2, T8.Y]]} head={9} />
      <Wire pts={[[T8.EX + T8.S / 2, T8.Y], [T8.GX - T8.S / 2, T8.Y]]} head={9} />
      <Node k={`${k}-gate`} x={T8.GX} y={T8.Y} size={T8.S} icon="gate" label="Quality Gate" lit={gateLit} d={1.0} w={120} />
      {gateClosedLoop && <Disc k={`${k}-closed`} x={T8.GX + T8.S / 2 - 4} y={T8.Y - T8.S / 2 + 4} icon="cross" size={20} cls={T8_BELOW} />}

      {/* the fork: pass on to the build stage, or fail and stop */}
      <Wire pts={T8_STEM} head={0} />
      <Wire pts={T8_PASS} head={9} color={halt ? GREY : GREEN} dash={halt ? '4 5' : undefined} />
      <Layer cls={codeRun ? T8_ZERO : undefined} on={codeRun || gateLit} z={1}>
        <Wire pts={T8_PASS} head={9} color={GREEN} width={4} />
      </Layer>
      <Wire pts={T8_FAIL} head={9} color={ORANGE} lit={halt} />
      <Layer cls={T8_NONZERO} on={codeRun} z={1}>
        <Wire pts={T8_FAIL} head={9} color={ORANGE} width={4} />
      </Layer>
      <Junction x={T8.JX} y={T8.Y} />
      <Node k={`${k}-pass`} x={T8.PX} y={T8.PY} size={T8.S} icon="check" label="Pass" d={0.4} w={80} />
      <Wire pts={[[T8.PX + T8.S / 2, T8.PY], [T8.BX - T8.S / 2, T8.PY]]} head={9} color={halt ? GREY : colors.brand} dash={halt ? '4 5' : undefined} />
      <Node k={`${k}-build`} x={T8.BX} y={T8.PY} size={T8.S} icon="gear" label="Build" skipped={halt} d={0.8} w={80} />
      <Node k={`${k}-fail`} x={T8.PX} y={T8.FY} size={T8.S} icon="stop" label="Fail" warm lit={halt} loop="pulse" d={1.2} w={80} />
      <Under>
        <Token cls={T8_RIDE_PASS} tone={GREEN} on={!held && gateLit} />
        <Token cls={T8_RIDE_FAIL} tone={ORANGE} on={!held && halt} />
      </Under>
    </Frame>
  )
}
const B_T08: Fig = (p) => <T8Figure p={p} frame="A" />
const B_T08B: Fig = (p) => <T8Figure p={p} frame="B" />

/* ================================================================== B_T09 / B_T09B */

const T9 = { Y: 100, S: 60, XS: [56, 185, 314, 443], COIN: 22, CSTEP: 16, CB: 250, BY: 300, BS: 40 }
const T9_NAMES: { icon: Ico3DName; label: string }[] = [
  { icon: 'search', label: 'Lint' },
  { icon: 'checklist', label: 'Unit Tests' },
  { icon: 'layers', label: 'Image Build' },
  { icon: 'rocket', label: 'Deploy' },
]
const T9_ROLL: Pt[] = [[T9.XS[3], T9.Y - T9.S / 2], [T9.XS[3], 30], [T9.XS[0], 30], [T9.XS[0], T9.Y - T9.S / 2]]
const T9_RIDE_COST = K.ride('t9c', [[T9.XS[0], T9.Y], [T9.XS[3], T9.Y]], 0.2, 3.4, 4.4)
const T9_RIDE_ROLL = K.ride('t9r', T9_ROLL, 0.3, 2.9, 3.8)
const T9_BOUNCE = K.ride('t9x', [[T9.XS[0], T9.Y], [T9.XS[1] - T9.S / 2 - 18, T9.Y]], 0.2, 1.4, 2.4, 1)
const T9_RISE = anim('rise', '0%, 100% { transform: translateY(0) } 50% { transform: translateY(-4px) }', 2.6)

function T9Figure({ p, frame }: { p: Record<string, unknown>; frame: 'A' | 'B' }) {
  const { held, hot, s } = useLit(p)
  const k = frame === 'A' ? 't09' : 't09b'
  const costOn = frame === 'A' ? s(1) : true
  const costLit = frame === 'A' && hot === 0
  const failed = frame === 'A' && s(2)
  const failLit = frame === 'A' && hot === 1
  const rollOn = frame === 'B' && s(1)
  const rollLit = frame === 'B' && hot === 0
  const guardLit = frame === 'B' && hot === 1
  return (
    <Frame w={W} h={H}>
      {T9_NAMES.map((n, i) => (
        <Node key={i} k={`${k}-stage${i + 1}`} x={T9.XS[i]} y={T9.Y} size={T9.S} icon={n.icon} label={n.label} lit={(failLit && i === 1) || (rollLit && i === 3)} skipped={failed && i > 1} badge={rollOn && i === 3 ? 'alert' : undefined} d={i * 0.45} w={116} />
      ))}
      {[0, 1, 2].map((i) => {
        const cut = failed && i >= 1
        return <Wire key={i} pts={[[T9.XS[i] + T9.S / 2, T9.Y], [T9.XS[i + 1] - T9.S / 2, T9.Y]]} head={9} color={cut ? GREY : colors.brand} dash={cut ? '4 5' : undefined} />
      })}
      <Disc k={`${k}-stop`} x={T9.XS[1] + T9.S / 2 - 2} y={T9.Y - T9.S / 2 + 2} icon="stop" size={24} on={failed || (guardLit && !held)} />

      {/* the cost of each check, cheapest first */}
      {T9.XS.map((x, i) => (
        <Show key={i} on={costOn} delay={i * 130} style={{ position: 'absolute', left: x - 30, top: T9.CB - T9.COIN - i * T9.CSTEP, width: 60, height: T9.COIN + i * T9.CSTEP, zIndex: 3 }}>
          <div data-k={`${k}-cost${i + 1}`} className={costLit ? T9_RISE : undefined} style={{ position: 'relative', width: 60, height: '100%', animationDelay: `${-i * 0.3}s` }}>
            {Array.from({ length: i + 1 }, (_, j) => (
              <span key={j} style={{ position: 'absolute', left: 30 - T9.COIN / 2, bottom: j * T9.CSTEP, zIndex: j }}>
                <Ico3D name="coin" size={T9.COIN} loop="none" />
              </span>
            ))}
            {costLit && <span aria-hidden style={{ position: 'absolute', inset: -6, borderRadius: 14, boxShadow: `inset 0 0 0 2.5px ${ORANGE}` }} />}
          </div>
        </Show>
      ))}

      {/* the post-deployment fix: roll back and run the pipeline again */}
      <Wire pts={T9_ROLL} head={9} color={ORANGE} on={rollOn} lit={rollLit} />
      <Disc k={`${k}-wrench`} x={200} y={30} icon="wrench" size={24} on={rollOn} loop="tilt" />
      <Disc k={`${k}-again`} x={300} y={30} icon="refresh" size={24} on={rollOn} loop="spin" />

      {/* the shared main branch, never reached by a broken artifact */}
      <Node k={`${k}-branch`} x={20 + T9.BS / 2} y={T9.BY} size={T9.BS} icon="branch" lit={guardLit} w={T9.BS} />
      <span data-k={`${k}-branch-tag`} style={{ ...tag(14), position: 'absolute', left: 20 + T9.BS + 10, top: T9.BY - T9.BS / 2 - 4, zIndex: 3, textAlign: 'left' }}>Main Branch</span>
      <span aria-hidden style={{ position: 'absolute', left: 20 + T9.BS + 6, top: T9.BY - 1.5, width: W - 40 - 2 * T9.BS - 12, height: 3, borderRadius: 2, background: guardLit ? ORANGE : colors.brand, opacity: 0.85, zIndex: 2 }} />
      <Node k={`${k}-shield`} x={W - 20 - T9.BS / 2} y={T9.BY} size={T9.BS} icon="shield" lit={guardLit} w={T9.BS} d={0.5} />

      <Under>
        <Token cls={T9_RIDE_COST} on={!held && costLit} />
        <Token cls={T9_RIDE_ROLL} tone={ORANGE} on={!held && rollLit} />
      </Under>
      {!held && guardLit && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none' }}>
          <Token cls={T9_BOUNCE} tone={ORANGE} square size={12} />
        </div>
      )}
    </Frame>
  )
}
const B_T09: Fig = (p) => <T9Figure p={p} frame="A" />
const B_T09B: Fig = (p) => <T9Figure p={p} frame="B" />

const LOCAL_CSS = `
.cc-still [class^="s23b-"], .deck-thumb [class^="s23b-"] { animation: none !important; }
@media (prefers-reduced-motion: reduce) { [class^="s23b-"] { animation: none !important; } }
`

export const figures: Record<string, Fig> = { B_T06, B_T07, B_T08, B_T08B, B_T09, B_T09B }
export const css = K.css() + '\n' + KF.join('\n') + LOCAL_CSS
