import type { CSSProperties, ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Panel, Wire, Junction, Token, keyframes, tag, useHeld, useCycle, type Pt } from '@/engine/figkit'
import gitMark from '../images/tech-git.png'

/*
 * SESSION 23 · PIPELINE ANATOMY (slides 6, 7, 9, 10, 11), builder A.
 * Standing corrections 13-20: 3D icons and official marks on white plinth tiles, >= 20 px padding, orthogonal wires
 * from the same constants as the boxes, flow dots after the build, one lit part at a time from the engine's `litAt`
 * (no walk of its own). Loops are transform / opacity on HTML elements only. Held (?still): the full final state,
 * nothing lit, nothing moving. Every word is a TR word for that slide. Class prefix `s23a-`.
 *
 *   slide 6  A_T01   six stages as a two-row snake, Trigger -> Build -> Test / Scan -> Approval -> Deploy; a stop
 *                    under Scan: once a loop the flow halts there and the later stages dim
 *   slide 7  A_T02   four triggers in a column, each wired into one bus that feeds the Pipeline's first stage
 *   slide 9  A_T03   nested boxes: Job holding Step 1-3, sitting on the Runner
 *   slide 10 A_T03B  the same Job with a dependent Job beside it; the Runner as Provider-Hosted / Self-Hosted
 *   slide 11 A_T04   split screen: the YAML file (stage keys) -> the pipeline console's stages
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K0 = keyframes('s23a')
/** user 2026-12-16: every loop cycle is 2.5 s or less; a longer one is compressed as a whole (delays and ride times scale with it) */
const CAP = 2.4
const cf = (period: number) => (period > CAP ? CAP / period : 1)
/** user 2026-12-16 (round 2): the travelling blue dots keep their original speed, so rides are not capped */
const K = K0
/** loops timed to a dot's trip keep the dot's period, so they stay in step with it */
const RIDE_P = new Set([10, 4])
const KF: string[] = []
const MONO = fonts.mono
const W = 546
const H = 360

function loop(name: string, period: number, frames: string, delay = 0) {
  const k = RIDE_P.has(period) ? 1 : cf(period); period *= k; delay *= k
  const cls = `s23a-${name}`
  KF.push(`@keyframes ${cls} { ${frames} }\n.${cls} { animation: ${cls} ${period}s cubic-bezier(0.45,0,0.55,1) infinite; animation-delay: ${-delay}s; }`)
  return `${cls} s23a-a`
}

/** step, lit index (from the engine's litAt on pointsLoop slides), held */
function useBuild(p: Record<string, unknown>) {
  const cnt = Number(p.steps ?? 1)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  const lit = held || p.litAt === undefined ? -1 : Number(p.litAt) - 1
  return { cnt, step, held, lit, s: (n: number) => step >= n, done: !held && step >= cnt }
}

const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })

/** a tile (3D icon or mark) centred on (x, y) with its tag under it (or beside it) */
function Node({ x, y, label, icon, mark, size = 56, k = 0.74, on = true, lit = false, lp = 'bob', d = 0, badge, w = 130, tagSize = 14, side, dim = false, dk, children }: { x: number; y: number; label?: string; icon?: Ico3DName; mark?: string; size?: number; k?: number; on?: boolean; lit?: boolean; lp?: Loop; d?: number; badge?: Badge; w?: number; tagSize?: number; side?: boolean; dim?: boolean; dk?: string; children?: ReactNode }) {
  const instant = useInstant()
  const tile = mark ? <MarkTile src={mark} size={size} lit={lit} /> : (
    <Plinth size={size} lit={lit}><Ico3D name={icon ?? 'doc'} size={Math.round(size * k)} loop={lp} d={d} badge={badge} /></Plinth>
  )
  const inner = (
    <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center', flexShrink: 0, opacity: dim ? 0.4 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>
      {tile}
      {children}
    </div>
  )
  if (side) {
    return (
      <Show on={on} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, height: size, zIndex: 4, display: 'flex', alignItems: 'center', gap: 12 }}>
        <div data-k={dk}>{inner}</div>
        {label && <span style={{ ...tag(tagSize), opacity: dim ? 0.45 : 1 }}>{label}</span>}
      </Show>
    )
  }
  return (
    <Show on={on} style={{ position: 'absolute', left: x - w / 2, top: y - size / 2, width: w, zIndex: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div data-k={dk}>{inner}</div>
      {label && <span style={{ ...tag(tagSize), opacity: dim ? 0.45 : 1 }}>{label}</span>}
    </Show>
  )
}

/** a box tag (icon + word) in a panel's top-left corner */
const BoxTag = ({ x, y, icon, label, size = 30 }: { x: number; y: number; icon: Ico3DName; label: string; size?: number }) => (
  <div style={{ ...box(x, y, 200, size), zIndex: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
    <Plinth size={size}><Ico3D name={icon} size={Math.round(size * 0.72)} loop="bob" t={2.4} /></Plinth>
    <span style={{ ...tag(15), textAlign: 'left' }}>{label}</span>
  </div>
)

/** blinking runner LEDs (HTML spans, opacity only) */
const Leds = ({ x, y, held }: { x: number; y: number; held: boolean }) => (
  <div style={{ ...box(x, y, 44, 10), zIndex: 4, display: 'flex', gap: 7 }}>
    {[0, 1, 2].map((i) => (
      <span key={i} className={held ? undefined : 'fk fk-blink'} style={{ width: 9, height: 9, borderRadius: 99, background: i === 2 ? '#3FBF7F' : colors.brand, ['--fk-d' as string]: `${-i * 0.5}s`, ['--fk-t' as string]: '1.5s' } as CSSProperties} />
    ))}
  </div>
)

/** wires that sit on top of a panel's white card */
const Over = ({ children }: { children: ReactNode }) => <div style={{ position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none' }}>{children}</div>

/* ================================================================== slide 6 · A_T01 */

const T1 = { S: 60, R1: 66, R2: 212, X: [69, 259, 449] as const, RX: 508 }
const t1In = (x: number): Pt => [x - T1.S / 2 - 6, 0]
const T1_W: Pt[][] = [
  [[T1.X[0] + 36, T1.R1], [T1.X[1] - 36, T1.R1]],
  [[T1.X[1] + 36, T1.R1], [T1.X[2] - 36, T1.R1]],
  [[T1.X[2] + 36, T1.R1], [T1.RX, T1.R1], [T1.RX, T1.R2], [T1.X[2] + 36, T1.R2]],
  [[T1.X[2] - 36, T1.R2], [T1.X[1] + 36, T1.R2]],
  [[T1.X[1] - 36, T1.R2], [T1.X[0] + 36, T1.R2]],
]
void t1In
const T1_FULL: Pt[] = [[T1.X[0], T1.R1], [T1.RX, T1.R1], [T1.RX, T1.R2], [T1.X[0], T1.R2]]
const T1_HALT: Pt[] = [[T1.X[0], T1.R1], [T1.RX, T1.R1], [T1.RX, T1.R2], [T1.X[2] + 36, T1.R2]]
const T1_P = 10
const T1_RA = K.ride('t1full', T1_FULL, 0.2, 4.6, T1_P)
const T1_RB = K.ride('t1halt', T1_HALT, 5.2, 7.9, T1_P)
const T1_DIM = loop('t1dim', T1_P, '0%, 79% { opacity: 1 } 83%, 96% { opacity: 0.3 } 100% { opacity: 1 }')
const T1_STOP = loop('t1stop', T1_P, '0%, 78% { opacity: 0.5; transform: scale(0.9) } 82%, 96% { opacity: 1; transform: scale(1.12) } 100% { opacity: 0.5; transform: scale(0.9) }')

const A_T01: Fig = (p) => {
  const { s, lit, done, held } = useBuild(p)
  const run = done && !held
  return (
    <Frame w={W} h={H}>
      <Node dk="t01-trigger1" x={T1.X[0]} y={T1.R1} icon="bolt" label="Trigger" size={T1.S} on={s(1)} lit={lit === 0} lp="pulse" />
      <Wire pts={T1_W[0]} on={s(2)} lit={lit === 1} />
      <Node dk="t01-build1" x={T1.X[1]} y={T1.R1} icon="gear" label="Build" size={T1.S} on={s(2)} lit={lit === 1} lp="spin" />
      <Wire pts={T1_W[1]} on={s(2)} lit={lit === 1} delay={200} />
      <Node dk="t01-test1" x={T1.X[2]} y={T1.R1} icon="checklist" label="Test" size={T1.S} on={s(2)} lit={lit === 1} d={0.6} />
      <Wire pts={T1_W[2]} on={s(3)} lit={lit === 2} />
      <Node dk="t01-scan1" x={T1.X[2]} y={T1.R2} icon="scan" label="Scan" size={T1.S} on={s(3)} lit={lit === 2} lp="glint" />
      {/* the stages after the stop: dimmed while the flow is halted (once a loop) */}
      <div className={run ? T1_DIM : undefined} style={{ position: 'absolute', inset: 0, zIndex: 3 }}>
        <Wire pts={T1_W[3]} on={s(4)} lit={lit === 3} />
        <Node dk="t01-approval1" x={T1.X[1]} y={T1.R2} icon="stamp" label="Approval" size={T1.S} on={s(4)} lit={lit === 3} lp="tilt" />
        <Wire pts={T1_W[4]} on={s(5)} lit={lit === 4} />
        <Node dk="t01-deploy1" x={T1.X[0]} y={T1.R2} icon="rocket" label="Deploy" size={T1.S} on={s(5)} lit={lit === 4} lp="float" />
      </div>
      {/* the stop under a stage: a failure there halts the flow */}
      <Show on={s(5)} style={{ ...box(T1.X[2] - 21, T1.R2 + 74, 42, 42), zIndex: 5 }}>
        <div data-k="t01-stop1" className={run ? T1_STOP : undefined} style={{ width: 42, height: 42, display: 'grid', placeItems: 'center' }}>
          <Plinth size={42} warm><Ico3D name="stop" size={30} loop="none" /></Plinth>
        </div>
      </Show>
      {run && <Token cls={T1_RA} size={11} />}
      {run && <Token cls={T1_RB} size={11} tone={ORANGE} />}
    </Frame>
  )
}

/* ================================================================== slide 7 · A_T02 */

const T2 = { TX: 62, YS: [52, 138, 224, 310] as const, S: 52, BUS: 300, PX: 360, PY: 82, PW: 166, PH: 200 }
const T2_PIN = T2.PY + T2.PH / 2
const T2_W: Pt[][] = T2.YS.map((y) => [[T2.TX + T2.S / 2 + 128, y], [T2.BUS, y], [T2.BUS, T2_PIN], [T2.PX, T2_PIN]] as Pt[])
const T2_R = T2_W.map((pts, i) => K.ride(`t2w${i}`, pts, 0.1, 1.5, 4))
const T2_TRIG: { icon?: Ico3DName; mark?: string; label: string; lp: Loop }[] = [
  { mark: gitMark, label: 'Code Push', lp: 'bob' },
  { icon: 'merge', label: 'Pull Request', lp: 'tilt' },
  { icon: 'clock', label: 'Scheduled', lp: 'spin' },
  { icon: 'user', label: 'Manual', lp: 'bob' },
]
const T2_FIRE = loop('t2fire', 4, '0%, 30% { opacity: 0; transform: scale(0.9) } 42% { opacity: 1; transform: scale(1) } 80%, 100% { opacity: 0; transform: scale(1.12) }')

const A_T02: Fig = (p) => {
  const { s, lit, held } = useBuild(p)
  const fired = lit >= 0
  return (
    <Frame w={W} h={H}>
      {T2_TRIG.map((t, i) => (
        <Node key={i} dk={`t02-trigger${i + 1}`} x={T2.TX} y={T2.YS[i]} icon={t.icon} mark={t.mark} label={t.label} size={T2.S} side on={s(i + 1)} lit={lit === i} lp={t.lp} d={i * 0.4} />
      ))}
      {T2_W.map((pts, i) => <Wire key={i} pts={pts.slice(0, 3)} on={s(i + 1)} head={0} />)}
      <Wire pts={[[T2.BUS, T2_PIN], [T2.PX, T2_PIN]]} on={s(1)} head={10} delay={500} />
      {/* the firing trigger's whole path, drawn over the shared bus */}
      <Over>{lit >= 0 && <Wire key={lit} pts={T2_W[lit]} lit head={10} />}</Over>
      <Junction x={T2.BUS} y={T2_PIN} on={s(1)} lit={fired} />
      {/* the pipeline's first stage: idle until a trigger fires */}
      <Panel x={T2.PX} y={T2.PY} w={T2.PW} h={T2.PH} on={s(1)} lit={fired}>
        <div data-k="t02-pipeline1" style={{ position: 'absolute', inset: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <div style={{ position: 'relative', width: 78, height: 78, display: 'grid', placeItems: 'center' }}>
            {fired && !held && <span key={lit} aria-hidden className={T2_FIRE} style={{ position: 'absolute', inset: -10, borderRadius: 30, background: `radial-gradient(closest-side, ${ORANGE}40, ${ORANGE}00)` }} />}
            <Plinth size={78} lit={fired}><Ico3D name="pipeline" size={58} loop={fired ? 'pulse' : 'none'} /></Plinth>
          </div>
          <span style={tag(16)}>Pipeline</span>
        </div>
      </Panel>
      {lit >= 0 && <Token key={lit} cls={T2_R[lit]} size={10} tone={ORANGE} />}
    </Frame>
  )
}

/* ================================================================== slides 9-10 · A_T03, A_T03B */

const TICK = loop('t3tick', 4.5, '0%, 6% { opacity: 0; transform: scale(0.7) } 14%, 30% { opacity: 1; transform: scale(1) } 38%, 100% { opacity: 0; transform: scale(0.9) }')
const RUNRING = loop('t3ring', 4.5, '0%, 4% { opacity: 0 } 10%, 30% { opacity: 1 } 36%, 100% { opacity: 0 }')

/** one step card: terminal tile + tag; while the job runs, a tick and a soft ring take turns down the steps */
function StepCard({ x, y, w, h, n, lit, run, fail = false, skip = false, dk, size = 46 }: { x: number; y: number; w: number; h: number; n: number; lit: boolean; run: boolean; fail?: boolean; skip?: boolean; dk: string; size?: number }) {
  const instant = useInstant()
  const d = (n - 1) * 1.5
  return (
    <div data-k={dk} style={{ ...box(x, y, w, h), zIndex: 3, opacity: skip ? 0.42 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 14, background: skip ? '#F4F6FB' : '#FFFFFF', boxShadow: lit || fail ? `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -12px rgba(255,138,61,0.7)` : 'inset 0 0 0 1.5px #D3DEF6, 0 10px 20px -14px rgba(31,64,140,0.4)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, ...(skip ? { outline: '1.5px dashed #AFC0E4', outlineOffset: -1.5 } : {}) }} />
      {run && !fail && !skip && <span aria-hidden className={RUNRING} style={{ position: 'absolute', inset: 0, borderRadius: 14, boxShadow: `inset 0 0 0 2.5px ${colors.brand}`, animationDelay: `${-((4.5 - d) % 4.5) * cf(4.5)}s` }} />}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <div style={{ position: 'relative' }}>
          <Plinth size={size} lit={false}><Ico3D name={fail ? 'stop' : 'terminal'} size={Math.round(size * 0.72)} loop={fail ? 'none' : 'bob'} d={n * 0.3} /></Plinth>
          {run && !fail && !skip && (
            <span aria-hidden className={TICK} style={{ position: 'absolute', right: -8, top: -8, animationDelay: `${-((4.5 - d) % 4.5) * cf(4.5)}s` }}>
              <Ico3D name="check" size={22} loop="none" />
            </span>
          )}
        </div>
        <span style={tag(14)}>{`Step ${n}`}</span>
      </div>
    </div>
  )
}

const T3 = { JX: 32, JY: 16, JW: 482, JH: 218, RY: 258, RH: 86 }
const T3_SW = 128
const T3_SH = 118
const T3_SY = T3.JY + 76
const T3_SX = [0, 1, 2].map((i) => T3.JX + 24 + i * (T3_SW + 21))

const A_T03: Fig = (p) => {
  const { s, lit, done, held } = useBuild(p)
  const run = done && !held
  return (
    <Frame w={W} h={H}>
      <Panel x={T3.JX} y={T3.JY} w={T3.JW} h={T3.JH} on={s(1)} lit={lit === 1}>
        <BoxTag x={24} y={22} icon="list" label="Job" />
      </Panel>
      {T3_SX.map((x, i) => (
        <Show key={i} on={i === 0 ? s(1) : s(2)} delay={i * 160} style={{ position: 'absolute', inset: 0, zIndex: 3 }}>
          <StepCard dk={`t03-step${i + 1}`} x={x} y={T3_SY} w={T3_SW} h={T3_SH} n={i + 1} lit={lit === 0 && i === 0} run={run} />
        </Show>
      ))}
      <Over>{[0, 1].map((i) => <Wire key={i} pts={[[T3_SX[i] + T3_SW + 1, T3_SY + T3_SH / 2], [T3_SX[i + 1] - 1, T3_SY + T3_SH / 2]]} on={s(2)} head={8} width={2.2} delay={300} />)}</Over>
      {/* the job sits on its runner */}
      <Panel x={T3.JX} y={T3.RY} w={T3.JW} h={T3.RH} on={s(1)} delay={200}>
        <div data-k="t03-runner1" style={{ position: 'absolute', inset: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
          <Plinth size={46}><Ico3D name="server" size={34} loop="bob" t={2.4} /></Plinth>
          <span style={{ ...tag(16), textAlign: 'left' }}>Runner</span>
        </div>
        <Leds x={T3.JW - 20 - 41} y={T3.RH / 2 - 5} held={held} />
      </Panel>
      {[0.3, 0.7].map((f, i) => <Wire key={i} pts={[[T3.JX + T3.JW * f, T3.RY - 2], [T3.JX + T3.JW * f, T3.JY + T3.JH + 2]]} on={s(1)} head={8} width={2.2} delay={500} />)}
    </Frame>
  )
}

const T3B = { J1X: 10, JY: 14, J1W: 350, JH: 176, J2X: 392, J2W: 144, RY: 216, RH: 130 }
const T3B_SW = 92
const T3B_SH = 104
const T3B_SY = T3B.JY + 56
const T3B_SX = [0, 1, 2].map((i) => T3B.J1X + 20 + i * (T3B_SW + 17))
const T3B_LOCK = loop('t3lock', 3.2, '0%, 100% { transform: translateY(0) } 50% { transform: translateY(-3px) }')

const A_T03B: Fig = (p) => {
  const { s, lit, held, done } = useBuild(p)
  const failed = s(1)
  const run = done && !held
  const instant = useInstant()
  const cardShadow = (on: boolean) => (on ? `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -12px rgba(255,138,61,0.7)` : 'inset 0 0 0 1.5px #D3DEF6, 0 10px 20px -14px rgba(31,64,140,0.4)')
  const OPT = { Y: T3B.RY + 50, H: 60, W1: 204, W2: 260 }
  return (
    <Frame w={W} h={H}>
      <Panel x={T3B.J1X} y={T3B.JY} w={T3B.J1W} h={T3B.JH} lit={lit === 0}>
        <BoxTag x={20} y={16} icon="list" label="Job" size={28} />
      </Panel>
      {T3B_SX.map((x, i) => (
        <StepCard key={i} dk={`t03b-step${i + 1}`} x={x} y={T3B_SY} w={T3B_SW} h={T3B_SH} n={i + 1} size={40} lit={false} run={false} fail={failed && i === 1} skip={failed && i === 2} />
      ))}
      <Over>{[0, 1].map((i) => <Wire key={i} pts={[[T3B_SX[i] + T3B_SW + 1, T3B_SY + T3B_SH / 2], [T3B_SX[i + 1] - 1, T3B_SY + T3B_SH / 2]]} head={7} width={2} color={failed && i === 1 ? '#AFC0E4' : colors.brand} />)}</Over>
      {/* the dependent job: skipped once a step of the first job fails */}
      <Wire pts={[[T3B.J1X + T3B.J1W + 2, T3B.JY + T3B.JH / 2], [T3B.J2X - 2, T3B.JY + T3B.JH / 2]]} head={9} color={failed ? '#AFC0E4' : colors.brand} dash={failed ? '5 5' : undefined} />
      <div data-k="t03b-job2" style={{ ...box(T3B.J2X, T3B.JY, T3B.J2W, T3B.JH), zIndex: 2, opacity: failed ? 0.45 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 18, background: failed ? '#F4F6FB' : '#FFFFFF', boxShadow: 'inset 0 0 0 1.5px #D3DEF6, 0 12px 24px -16px rgba(31,64,140,0.34)', outline: failed ? '1.5px dashed #AFC0E4' : undefined, outlineOffset: -1.5 }} />
        <div style={{ position: 'absolute', inset: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <Plinth size={50}><Ico3D name="list" size={36} loop={failed ? 'none' : 'bob'} /></Plinth>
          <span style={tag(15)}>Job</span>
        </div>
      </div>
      {/* the runner: provider-hosted or a self-hosted machine */}
      <Panel x={T3B.J1X} y={T3B.RY} w={W - 2 * T3B.J1X} h={T3B.RH} on={s(2)} lit={lit === 1}>
        <BoxTag x={20} y={14} icon="server" label="Runner" size={28} />
      </Panel>
      <Show on={s(2)} delay={200} style={{ ...box(T3B.J1X + 20, OPT.Y, OPT.W1, OPT.H), zIndex: 3 }}>
        <div data-k="t03b-provider1" style={{ position: 'absolute', inset: 0, borderRadius: 14, background: '#FFFFFF', boxShadow: cardShadow(false), display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px' }}>
          <Plinth size={40}><Ico3D name="cloud" size={30} loop="float" /></Plinth>
          <span style={tag(15)}>Provider-Hosted</span>
        </div>
      </Show>
      <Show on={s(2)} delay={360} style={{ ...box(W - T3B.J1X - 20 - OPT.W2, OPT.Y, OPT.W2, OPT.H), zIndex: 3 }}>
        <div data-k="t03b-selfhosted1" style={{ position: 'absolute', inset: 0, borderRadius: 14, background: '#FFFFFF', boxShadow: cardShadow(lit === 2), transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px' }}>
          <Plinth size={40}><Ico3D name="server" size={29} loop="bob" d={0.5} /></Plinth>
          <span style={tag(15)}>Self-Hosted</span>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, opacity: s(3) ? 1 : 0, transform: s(3) ? 'none' : 'translateY(6px)', transition: instant ? 'none' : `opacity 520ms ${EASE}, transform 520ms ${EASE}` }}>
            <span data-k="t03b-chip1"><Plinth size={32}><Ico3D name="chip" size={23} loop="pulse" t={2.4} /></Plinth></span>
            <span data-k="t03b-lock1" className={run ? T3B_LOCK : undefined}><Plinth size={32}><Ico3D name="lock" size={23} loop="none" /></Plinth></span>
          </div>
        </div>
      </Show>
    </Frame>
  )
}

/* ================================================================== slide 11 · A_T04 */

const T4 = { FX: 16, FY: 20, FW: 228, FH: 230, CX: 318, CW: 212, SY: [74, 160, 246] as const }
const T4_ROW = 44
const T4_GAP = 8
const T4_DOT = 30
const T4_STEPS: { n: number; label: string; k: number }[] = [
  { n: 1, label: 'Build', k: 0 },
  { n: 2, label: 'Test', k: 1 },
  { n: 3, label: 'Deploy', k: 2 },
]
const T4_STAGES: { icon: Ico3DName; label: string; lp: Loop }[] = [
  { icon: 'gear', label: 'Build', lp: 'spin' },
  { icon: 'checklist', label: 'Test', lp: 'bob' },
  { icon: 'rocket', label: 'Deploy', lp: 'float' },
]
const T4_AY = T4.FY + T4.FH / 2
const T4_ARROW: Pt[] = [[T4.FX + T4.FW + 4, T4_AY], [T4.CX - 6, T4_AY]]
const T4_RIDE = K.ride('t4arrow', T4_ARROW, 0.2, 1.4, 2.4)

const A_T04: Fig = (p) => {
  const { s, held, done } = useBuild(p)
  const hot = useCycle(3, done, 800)
  const instant = useInstant()
  const glow = (on: boolean): CSSProperties => ({ background: on ? '#E6EEFF' : 'transparent', boxShadow: on ? 'inset 0 0 0 1.5px #C4D5FB' : 'none', transition: instant ? 'none' : `background 420ms ${EASE}, box-shadow 420ms ${EASE}` })
  return (
    <Frame w={W} h={H}>
      {/* the stages as a numbered step infographic */}
      <Panel x={T4.FX} y={T4.FY} w={T4.FW} h={T4.FH} on={s(1)}>
        <div data-k="t04-file1" style={{ position: 'absolute', left: 20, top: 18, right: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Plinth size={34}><Ico3D name="doc" size={24} loop="bob" t={2.4} /></Plinth>
          <span style={{ ...tag(15), textAlign: 'left' }}>Stages</span>
        </div>
        {/* three fixed-height rows (the highlight keeps even padding round its circle), a thin rail joining the markers */}
        <div style={{ position: 'absolute', left: 16, right: 16, top: 62, height: T4_ROW * 3 + T4_GAP * 2, display: 'flex', flexDirection: 'column', gap: T4_GAP }}>
          <span aria-hidden style={{ position: 'absolute', left: 10 + T4_DOT / 2 - 1, top: T4_ROW / 2, width: 2, height: 2 * (T4_ROW + T4_GAP), borderRadius: 1, background: '#CFDBF5' }} />
          {T4_STEPS.map((step, i) => {
            const on = hot === step.k
            return (
              <div key={i} data-k={`t04-step${i + 1}`} style={{ position: 'relative', height: T4_ROW, borderRadius: 12, display: 'flex', alignItems: 'center', gap: 12, padding: '0 10px', ...glow(on) }}>
                <span style={{ width: T4_DOT, height: T4_DOT, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: on ? colors.brand : '#E3ECFC', boxShadow: on ? `0 4px 10px -4px ${colors.brand}88` : 'inset 0 0 0 1.5px #C9D7F5', transition: instant ? 'none' : `background 420ms ${EASE}, box-shadow 420ms ${EASE}` }}>
                  <span style={{ display: 'block', fontSize: 15, fontWeight: 700, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: on ? '#FFFFFF' : colors.brand, transition: instant ? 'none' : `color 420ms ${EASE}` }}>{step.n}</span>
                </span>
                <span style={{ ...tag(16), textAlign: 'left', lineHeight: 1 }}>{step.label}</span>
              </div>
            )
          })}
        </div>
      </Panel>
      {/* kept in version control, reviewed through a pull request */}
      <Wire pts={[[T4.FX + 40, T4.FY + T4.FH + 2], [T4.FX + 40, T4.FY + T4.FH + 16]]} on={s(2)} head={0} width={2} dash="4 5" />
      <Node dk="t04-git1" x={T4.FX + 40} y={T4.FY + T4.FH + 36} mark={gitMark} size={36} label="Version Control" side on={s(2)} />
      <Node dk="t04-review1" x={T4.FX + 40} y={T4.FY + T4.FH + 84} icon="merge" size={36} label="Pull Request" side on={s(2)} lp="tilt" />
      {/* the same stages on the pipeline console */}
      <Wire pts={T4_ARROW} on={s(3)} head={11} />
      <Panel x={T4.CX} y={T4.FY} w={T4.CW} h={H - 2 * T4.FY} on={s(3)} delay={300}>
        <div style={{ position: 'absolute', left: 20, top: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Plinth size={34}><Ico3D name="pipeline" size={24} loop="bob" t={2.4} /></Plinth>
          <span style={{ ...tag(15), textAlign: 'left' }}>Pipeline</span>
        </div>
      </Panel>
      {T4_STAGES.map((st, i) => (
        <Show key={i} on={s(3)} delay={420 + i * 160} style={{ ...box(T4.CX + 20, T4.FY + T4.SY[i] - 2, T4.CW - 40, 66), zIndex: 3 }}>
          <div data-k={`t04-stage${i + 1}`} style={{ position: 'absolute', inset: 0, borderRadius: 14, background: '#FFFFFF', boxShadow: hot === i ? `inset 0 0 0 2.5px ${colors.brand}, 0 10px 22px -12px rgba(31,64,140,0.55)` : 'inset 0 0 0 1.5px #D3DEF6, 0 10px 20px -14px rgba(31,64,140,0.4)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px' }}>
            <Plinth size={42}><Ico3D name={st.icon} size={30} loop={st.lp} d={i * 0.4} /></Plinth>
            <span style={tag(15)}>{st.label}</span>
          </div>
        </Show>
      ))}
      <Over>{[0, 1].map((i) => <Wire key={i} pts={[[T4.CX + T4.CW / 2, T4.FY + T4.SY[i] + 64], [T4.CX + T4.CW / 2, T4.FY + T4.SY[i + 1] - 2]]} on={s(3)} head={7} width={2} delay={800} />)}</Over>
      {done && !held && <Token cls={T4_RIDE} size={10} />}
    </Frame>
  )
}

/* ------------------------------------------------------------------ css */

const LOCAL_CSS = `
.cc-still .s23a-a, .deck-thumb .s23a-a { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .s23a-a { animation: none !important; } }
`

export const figures: Record<string, Fig> = { A_T01, A_T02, A_T03, A_T03B, A_T04 }
export const css = K.css() + '\n' + KF.join('\n') + LOCAL_CSS
