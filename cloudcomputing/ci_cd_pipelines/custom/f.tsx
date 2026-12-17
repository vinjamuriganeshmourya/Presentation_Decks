import type { CSSProperties, ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { Ico3D, type Ico3DName, type Loop } from '@/engine/icons3d'
import { Frame, Plinth, MarkTile, Panel, Wire, Token, Show, keyframes, tag, heading, useHeld, ORANGE, type Pt } from '@/engine/figkit'
import { useInstant } from '@/motion/instant'
import copilotMark from '../images/tech-githubcopilot.svg'

/*
 * SESSION 23 · CI/CD Pipelines in Practice · builder F (file f)
 *   slide 40 T19   F_T19   540 x 380  Dev / Staging / Production columns, locks 1 / 2 / 3; Production carries the
 *                                     point's control (Required Reviewers, Wait Timer); one Deployment Job wires into
 *                                     all three, its Production token arrives last (waits)
 *   slide 41 T19-B F_T19B  540 x 380  the same columns; Production carries Branch Restriction, Secret Scoping
 *   slide 42 T20   F_T20   1060 x 270 chat bubble (GitHub Copilot) with the plain prompt -> Pipeline File, four numbered steps
 *   slide 43 T20-B F_T20B  540 x 360  bubble with the four stages in order -> file with an empty YAML skeleton
 *   slide 44 T20-C F_T20C  540 x 360  the file; the Human fills its slots; the Speed / Accuracy scale
 * Points frames light from `p.litAt` only (pointsLoop); held frames complete, nothing lit, nothing moving.
 * Loops are transform / opacity on HTML elements only. Class prefix `s23f-`.
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K0 = keyframes('s23f')
/** user 2026-12-16: every loop cycle is 2.5 s or less; a longer one is compressed as a whole (delays and ride times scale with it) */
const CAP = 2.4
const cf = (period: number) => (period > CAP ? CAP / period : 1)
/** user 2026-12-16 (round 2): the travelling blue dots keep their original speed, so rides are not capped */
const K = K0
const MONO = fonts.mono
const LOOPS: Loop[] = ['bob', 'float', 'tilt', 'pulse']

function useFig(p: Record<string, unknown>) {
  const cnt = Number(p.steps ?? 2)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  const hot = held ? -1 : p.litAt !== undefined ? Number(p.litAt) - 1 : -1
  return { cnt, held, step, hot, s: (n: number) => step >= n, done: !held && step >= cnt }
}

const box = (x: number, y: number, w: number, h: number): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h })
const Tile = ({ name, size = 48, lit = false, d = 0, loop, badge }: { name: Ico3DName; size?: number; lit?: boolean; d?: number; loop?: Loop; badge?: Parameters<typeof Ico3D>[0]['badge'] }) => (
  <Plinth size={size} lit={lit}>
    <Ico3D name={name} size={Math.round(size * 0.72)} loop={loop ?? LOOPS[Math.round(d * 3) % LOOPS.length]} d={d} badge={badge} />
  </Plinth>
)

/* ───────────────────────── T19 / T19-B: three environments, locks of increasing strictness */
const E = { W: 540, H: 380, CY: 12, CH: 250, TRUNK: 292, JX: 270, JY: 336, JS: 44 }
const COLS = [
  { x: 16, w: 130, name: 'Dev', locks: 1 },
  { x: 160, w: 130, name: 'Staging', locks: 2 },
  { x: 304, w: 220, name: 'Production', locks: 3 },
]
const cx = (i: number) => COLS[i].x + COLS[i].w / 2
const CBOT = E.CY + E.CH
const JTOP = E.JY - E.JS / 2
const ENV_WIRES: Pt[][] = COLS.map((_, i) => [[E.JX, JTOP], [E.JX, E.TRUNK], [cx(i), E.TRUNK], [cx(i), CBOT]])
/* a 7 s loop: Dev and Staging receive the deployment at once, Production only after its controls (it waits) */
const ENV_RIDES = [K.ride('env0', ENV_WIRES[0], 0.2, 1.4, 7), K.ride('env1', ENV_WIRES[1], 0.5, 1.6, 7), K.ride('env2', ENV_WIRES[2], 3.6, 4.8, 7)]

type Ctl = { icon: Ico3DName; label: string; badge?: Parameters<typeof Ico3D>[0]['badge'] }
function EnvFigure({ p, ctls, id }: { p: Record<string, unknown>; ctls: Ctl[]; id: string }) {
  const { s, hot, done } = useFig(p)
  return (
    <Frame w={E.W} h={E.H}>
      {COLS.map((c, i) => (
        <Panel key={c.name} x={c.x} y={E.CY} w={c.w} h={E.CH}>
          <div data-k={`${id}-env${i + 1}`} style={{ ...box(0, 0, c.w, E.CH) }}>
            <div style={{ ...box((c.w - 52) / 2, 26, 52, 52), zIndex: 3 }}>
              <Tile name="server" size={52} d={i * 0.4} loop="float" />
            </div>
            <div style={{ ...box(0, 86, c.w, 20), display: 'grid', placeItems: 'center' }}>
              <span style={tag(15)}>{c.name}</span>
            </div>
            <div data-k={`${id}-locks${i + 1}`} style={{ ...box(0, 116, c.w, 30), display: 'flex', justifyContent: 'center', gap: 6 }}>
              {Array.from({ length: c.locks }, (_, k) => (
                <Ico3D key={k} name="lock" size={28} loop="pulse" d={k * 0.5 + i * 0.3} t={2.4} />
              ))}
            </div>
          </div>
        </Panel>
      ))}
      {/* Production's controls, one per point */}
      {ctls.map((c, k) => (
        <Show key={c.label} on={s(k + 1)} style={{ ...box(COLS[2].x, E.CY + 152 + k * 46, COLS[2].w, 40), zIndex: 4 }}>
          <div data-k={`${id}-control${k + 1}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, height: 40 }}>
            <Tile name={c.icon} size={38} lit={hot === k} d={k * 0.6} badge={c.badge} />
            <span style={{ ...tag(14), color: hot === k ? colors.brand : colors.brandDeep, transition: 'color 420ms' }}>{c.label}</span>
          </div>
        </Show>
      ))}
      {/* the deployment job feeding all three environments */}
      {ENV_WIRES.map((w, i) => (
        <Wire key={i} pts={w} head={9} on={true} lit={false} width={2.4} delay={i * 120} />
      ))}
      <div data-k={`${id}-job1`} style={{ ...box(E.JX - E.JS / 2, JTOP, E.JS, E.JS), zIndex: 3 }}>
        <Tile name="rocket" size={E.JS} loop="bob" />
      </div>
      <div style={{ ...box(E.JX + E.JS / 2 + 10, E.JY - 10, 140, 20), display: 'flex', alignItems: 'center' }}>
        <span style={tag(14)}>Deployment Job</span>
      </div>
      {ENV_RIDES.map((c, i) => <Token key={i} cls={c} size={9} on={done} tone={i === 2 ? colors.brand : colors.brand} />)}
    </Frame>
  )
}

const F_T19: Fig = (p) => <EnvFigure p={p} id="t19" ctls={[{ icon: 'users', label: 'Required Reviewers', badge: 'check' }, { icon: 'stopwatch', label: 'Wait Timer' }]} />
const F_T19B: Fig = (p) => <EnvFigure p={p} id="t19-b" ctls={[{ icon: 'branch', label: 'Branch Restriction' }, { icon: 'key', label: 'Secret Scoping', badge: 'lock' }]} />

/* ───────────────────────── T20: chat bubble -> pipeline file */
const KEYS = ['build:', 'test:', 'scan:', 'deploy:']

function Lines({ on, x, y, fs = 17, gap = 34, slots = 'none', filled = false, glow = false, delay = 0, id }: { on: boolean; x: number; y: number; fs?: number; gap?: number; slots?: 'none' | 'empty'; filled?: boolean; glow?: boolean; delay?: number; id: string }) {
  const instant = useInstant()
  return (
    <>
      {KEYS.map((k, i) => (
        <Show key={k} on={on} delay={delay + i * 260} style={{ ...box(x, y + i * gap, 400, gap - 6), zIndex: 3 }}>
          <div data-k={`${id}-line${i + 1}`} style={{ display: 'flex', alignItems: 'center', gap: 12, height: gap - 6 }}>
            <span className={glow ? 's23f-glow' : undefined} style={{ fontFamily: MONO, fontVariantLigatures: 'none', fontSize: fs, fontWeight: 500, color: colors.brandDeep, animationDelay: `${-i * 0.6}s`, width: fs * 4.4 }}>{k}</span>
            {slots === 'empty' && (
              <span style={{ position: 'relative', width: 120, height: fs + 4, borderRadius: 6 }}>
                <span style={{ position: 'absolute', inset: 0, borderRadius: 6, border: `1.5px dashed ${colors.muted}`, opacity: filled ? 0 : 1, transition: instant ? 'none' : 'opacity 520ms' }} />
                <span style={{ position: 'absolute', inset: 0, borderRadius: 6, background: `linear-gradient(90deg, ${colors.brand}55, ${colors.brand}22)`, filter: 'blur(1.5px)', opacity: filled ? 1 : 0, transform: filled ? 'none' : 'scaleX(0.4)', transformOrigin: 'left', transition: instant ? 'none' : `opacity 520ms ${i * 160}ms, transform 520ms ${i * 160}ms` }} />
              </span>
            )}
          </div>
        </Show>
      ))}
    </>
  )
}

/* a chat bubble's tail, a rotated square under the panel's lower-left */
const Tail = ({ x, y, on = true }: { x: number; y: number; on?: boolean }) => (
  <Show on={on} style={{ ...box(x, y, 22, 22), zIndex: 1 }}>
    <span style={{ display: 'block', width: 22, height: 22, background: '#FFFFFF', transform: 'rotate(45deg)', borderRadius: 4, boxShadow: '6px 6px 14px -10px rgba(31,64,140,0.5)' }} />
  </Show>
)

function BubbleHead({ x, y, id, size = 40 }: { x: number; y: number; id: string; size?: number }) {
  return (
    <div data-k={`${id}-assistant1`} style={{ ...box(x, y, 360, size), display: 'flex', alignItems: 'center', gap: 10, zIndex: 3 }}>
      <Tile name="chat" size={size} loop="bob" />
      <MarkTile src={copilotMark} size={size} />
      <span style={heading(16, colors.brandDeep)}>GitHub Copilot</span>
    </div>
  )
}
function FileHead({ x, y, id, size = 40 }: { x: number; y: number; id: string; size?: number }) {
  return (
    <div data-k={`${id}-file1`} style={{ ...box(x, y, 300, size), display: 'flex', alignItems: 'center', gap: 10, zIndex: 3 }}>
      <Tile name="doc" size={size} loop="float" d={0.5} />
      <span style={heading(16, colors.brandDeep)}>Pipeline File</span>
    </div>
  )
}

const T = { W: 1060, H: 270, BX: 20, BY: 20, BW: 420, BH: 222, FX: 520, FW: 520 }
const T20_PROMPT = 'Create a pipeline that builds,\ntests, scans and deploys my app'
const T20_STEPS: { icon: Ico3DName; label: string }[] = [
  { icon: 'gear', label: 'Build' }, { icon: 'checklist', label: 'Test' }, { icon: 'scan', label: 'Scan' }, { icon: 'rocket', label: 'Deploy' },
]
const T20_TS = 58
const T20_SX = (i: number) => T.FX + 74 + i * 124
const T20_SY = T.BY + 128
const T20_WIRE: Pt[] = [[T.BX + T.BW, T.BY + T.BH / 2], [T.FX, T.BY + T.BH / 2]]
const T20_RIDE = K.ride('t20', T20_WIRE, 0.3, 1.5, 3.2)

/* the prompt as plain, still text in the bubble; the drafted file as four numbered steps in order */
const F_T20: Fig = (p) => {
  const { s, done } = useFig(p)
  return (
    <Frame w={T.W} h={T.H}>
      <Panel x={T.BX} y={T.BY} w={T.BW} h={T.BH} />
      <Tail x={T.BX + 40} y={T.BY + T.BH - 12} />
      <BubbleHead x={T.BX + 22} y={T.BY + 20} id="t20" />
      <Show on={s(1)} style={{ ...box(T.BX + 26, T.BY + 104, T.BW - 52, 80), zIndex: 3 }}>
        <p data-k="t20-prompt1" style={{ margin: 0, whiteSpace: 'pre-line', fontSize: 21, lineHeight: 1.5, fontWeight: 500, color: colors.ink }}>{T20_PROMPT}</p>
      </Show>
      <Wire pts={T20_WIRE} on={s(2)} head={11} />
      <Token cls={T20_RIDE} on={done} size={10} />
      <Panel x={T.FX} y={T.BY} w={T.FW} h={T.BH} on={s(2)} delay={200} />
      <Show on={s(2)} delay={260} style={{ ...box(0, 0, T.W, T.H), zIndex: 3 }}>
        <FileHead x={T.FX + 22} y={T.BY + 20} id="t20" />
      </Show>
      <div style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}>
        {[0, 1, 2].map((i) => <Wire key={i} pts={[[T20_SX(i) + T20_TS / 2 + 4, T20_SY], [T20_SX(i + 1) - T20_TS / 2 - 6, T20_SY]]} on={s(2)} head={8} width={2.2} delay={700 + i * 220} />)}
      </div>
      {T20_STEPS.map((st, i) => (
        <Show key={st.label} on={s(2)} delay={500 + i * 220} style={{ ...box(T20_SX(i) - 50, T20_SY - T20_TS / 2, 100, T20_TS + 34), zIndex: 4 }}>
          <div data-k={`t20-step${i + 1}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <span style={{ position: 'relative', display: 'block', width: T20_TS, height: T20_TS }}>
              <Tile name={st.icon} size={T20_TS} d={i * 0.4} />
              <span style={{ position: 'absolute', left: -10, top: -10, width: 26, height: 26, borderRadius: '50%', background: colors.brand, boxShadow: '0 0 0 2.5px #FFFFFF, 0 4px 10px -4px rgba(31,64,140,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 700, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: '#FFFFFF' }}>{i + 1}</span>
              </span>
            </span>
            <span style={tag(15)}>{st.label}</span>
          </div>
        </Show>
      ))}
    </Frame>
  )
}

/* ───────────────────────── T20-B: the stages in order, the YAML skeleton */
const B = { W: 540, H: 360, X: 20, W2: 500, BY: 12, BH: 150, FY: 198, FH: 150 }
const STAGES: { icon: Ico3DName; label: string }[] = [
  { icon: 'gear', label: 'Build' }, { icon: 'checklist', label: 'Test' }, { icon: 'scan', label: 'Scan' }, { icon: 'rocket', label: 'Deploy' },
]
const SX = (i: number) => B.X + 70 + i * 120
const SY = B.BY + 92
const STAGE_WIRES: Pt[][] = [0, 1, 2].map((i) => [[SX(i) + 22, SY], [SX(i + 1) - 22, SY]])
const B_WIRE: Pt[] = [[B.X + B.W2 / 2, B.BY + B.BH], [B.X + B.W2 / 2, B.FY]]
const B_RIDE = K.ride('t20b', B_WIRE, 0.2, 0.9, 3)

const F_T20B: Fig = (p) => {
  const { s, hot, done } = useFig(p)
  return (
    <Frame w={B.W} h={B.H}>
      <Panel x={B.X} y={B.BY} w={B.W2} h={B.BH} lit={hot === 0} />
      <BubbleHead x={B.X + 20} y={B.BY + 16} id="t20-b" size={36} />
      {STAGES.map((st, i) => (
        <Show key={st.label} on={s(1)} delay={i * 220} style={{ ...box(SX(i) - 40, SY - 22, 80, 66), zIndex: 3 }}>
          <div data-k={`t20-b-stage${i + 1}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <Tile name={st.icon} size={44} d={i * 0.4} />
            <span style={tag(13)}>{st.label}</span>
          </div>
        </Show>
      ))}
      <div style={{ position: 'absolute', inset: 0, zIndex: 4, pointerEvents: 'none' }}>
        {STAGE_WIRES.map((w, i) => <Wire key={i} pts={w} on={s(1)} head={8} width={2.2} delay={300 + i * 220} />)}
      </div>
      <Wire pts={B_WIRE} on={true} head={9} />
      <Token cls={B_RIDE} on={done} size={9} />
      <Panel x={B.X} y={B.FY} w={B.W2} h={B.FH} lit={hot === 1} />
      <FileHead x={B.X + 20} y={B.FY + 14} id="t20-b" size={36} />
      <Lines on={s(2)} x={B.X + 40} y={B.FY + 60} fs={15} gap={21} slots="empty" id="t20-b" />
    </Frame>
  )
}

/* ───────────────────────── T20-C: the human fills the slots; speed against accuracy */
const C = { W: 540, H: 360, FX: 16, FY: 12, FW: 282, FH: 336, RX: 338, RW: 186, HY: 12, HH: 150, SY: 178, SH: 170 }
const C_WIRE: Pt[] = [[C.RX, C.HY + C.HH / 2], [C.FX + C.FW, C.HY + C.HH / 2]]
const C_RIDE = K.ride('t20c', C_WIRE, 0.2, 0.9, 3)

const F_T20C: Fig = (p) => {
  const { s, hot, done } = useFig(p)
  return (
    <Frame w={C.W} h={C.H}>
      <Panel x={C.FX} y={C.FY} w={C.FW} h={C.FH} />
      <FileHead x={C.FX + 20} y={C.FY + 18} id="t20-c" size={38} />
      <Lines on={true} x={C.FX + 24} y={C.FY + 86} fs={15} gap={42} slots="empty" filled={s(1)} id="t20-c" />
      {/* the Human, filling the slots */}
      <Panel x={C.RX} y={C.HY} w={C.RW} h={C.HH} on={s(1)} lit={hot === 0} />
      <Show on={s(1)} style={{ ...box(C.RX, C.HY, C.RW, C.HH), zIndex: 3 }}>
        <div data-k="t20-c-human1" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, height: C.HH }}>
          <Tile name="user" size={60} loop="bob" badge="plus" />
          <span style={tag(15)}>Human</span>
        </div>
      </Show>
      <Wire pts={C_WIRE} on={s(1)} head={9} />
      <Token cls={C_RIDE} on={done} size={9} />
      {/* the trade-off */}
      <Panel x={C.RX} y={C.SY} w={C.RW} h={C.SH} on={s(2)} lit={hot === 1} delay={100} />
      <Show on={s(2)} delay={160} style={{ ...box(C.RX, C.SY, C.RW, C.SH), zIndex: 3 }}>
        <div data-k="t20-c-scale1" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 20, gap: 8 }}>
          <Ico3D name="scale" size={56} loop="swing" t={2.4} />
          <div style={{ display: 'flex', gap: 22 }}>
            <div data-k="t20-c-speed1" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <Tile name="stopwatch" size={40} loop="pulse" />
              <span style={tag(13)}>Speed</span>
            </div>
            <div data-k="t20-c-accuracy1" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <Tile name="bug" size={40} loop="tilt" d={0.6} badge="alert" />
              <span style={tag(13)}>Accuracy</span>
            </div>
          </div>
        </div>
      </Show>
    </Frame>
  )
}

export const figures: Record<string, Fig> = { F_T19, F_T19B, F_T20, F_T20B, F_T20C }
export const css = `${K.css()}
@keyframes s23f-glow { 0%, 100% { opacity: 1 } 50% { opacity: 0.55 } }
.s23f-glow { animation: s23f-glow 2.4s ease-in-out infinite; }
@keyframes s23f-blink { 0%, 49% { opacity: 1 } 50%, 100% { opacity: 0 } }
.s23f-blink { animation: s23f-blink 1.1s steps(1) infinite; }
.cc-still .s23f-glow, .deck-thumb .s23f-glow, .cc-still .s23f-blink, .deck-thumb .s23f-blink { animation: none !important; }
`
void ORANGE
