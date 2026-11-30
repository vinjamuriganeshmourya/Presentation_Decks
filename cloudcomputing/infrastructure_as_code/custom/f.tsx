import { type CSSProperties, type ReactNode } from 'react'
import { colors } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Panel, Wire, Token, keyframes, tag, useHeld, useHot, loopCls, loopVars, type Pt } from '@/engine/figkit'
import tfMark from '../images/tech-terraform.svg'
import awsMark from '../images/tech-aws.png'
import s3Mark from '../images/aws-s3.svg'

/*
 * SESSION 24 · SECTION 4 (The Core Workflow) technical figures, builder F.
 * Built to the brief's standard: 3D icons on plinth tiles, official marks on white tiles (never moving), >= 20 px equal
 * padding, orthogonal wires computed from the same constants as the boxes, a flow dot on every live wire, a lit item
 * walking first -> last -> first after the build (starting on the last item). Loops are transform / opacity on HTML
 * elements or a root svg only. Held (?still): the full final state, nothing lit, nothing moving. Class prefix `s24f-`.
 *
 *   slide 36 F_T14   566 x 380  the init / plan strip: plugins ride from the registry into the init box and the
 *                               .terraform folder fills (1); the backend (S3 mark small) is wired to the state file (2);
 *                               the plan side faint
 *   slide 37 F_T14B  566 x 380  the same strip: plan reads the configuration and the live resources (refresh ring) into
 *                               its compare tile (3); the + / ~ / - counts come out onto a screen (eye), a dashed path
 *                               on to the AWS account stops at an orange stop mark (4)
 *   slide 41 F_T16B 1100 x 320  a VS Code terminal with its folder path and the plan output for aws_instance.web (ami
 *                               values as blurred pills); rings step from the -/+ line (1) to the summary line (2); an
 *                               in-place `~ instance_type` card with a green tick beside it (1)
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K = keyframes('s24f')
const MONO = "'Fira Code', ui-monospace, monospace"
const TERM = "'Ubuntu Mono', ui-monospace, monospace"
const NOLIG: CSSProperties = { fontVariantLigatures: 'none', fontFeatureSettings: "'liga' 0, 'calt' 0" }
const mono = (size: number, color: string = colors.brandDeep): CSSProperties => ({ fontFamily: MONO, ...NOLIG, fontWeight: 600, fontSize: size, lineHeight: 1.15, color, whiteSpace: 'nowrap' })
const LIT_RING = `inset 0 0 0 2.5px ${ORANGE}`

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

/** a 3D icon (or a mark) on its plinth with its tag under (or beside) it; the TILE is centred on (x, y) */
function Node({ x, y, label, labelMono = false, icon, mark, size = 48, k = 0.74, on = true, lit = false, loop = 'bob', d = 0, t, badge, w = 130, tagSize = 14, side, delay = 0, z = 3, children }: { x: number; y: number; label?: string; labelMono?: boolean; icon?: Ico3DName; mark?: string; size?: number; k?: number; on?: boolean; lit?: boolean; loop?: Loop; d?: number; t?: number; badge?: Badge; w?: number; tagSize?: number; side?: 'right' | 'left'; delay?: number; z?: number; children?: ReactNode }) {
  const tile = mark ? <MarkTile src={mark} size={size} lit={lit} /> : (
    <Plinth size={size} lit={lit}><Ico3D name={icon ?? 'doc'} size={Math.round(size * k)} loop={loop} d={d} t={t} badge={badge} /></Plinth>
  )
  const inner = (
    <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
      {tile}
      {children}
    </div>
  )
  const lab = label ? <span style={labelMono ? mono(tagSize) : tag(tagSize)}>{label}</span> : null
  if (side) {
    return (
      <Show on={on} delay={delay} style={{ position: 'absolute', top: y - size / 2, height: size, zIndex: z, display: 'flex', flexDirection: side === 'right' ? 'row' : 'row-reverse', alignItems: 'center', gap: 8, ...(side === 'right' ? { left: x - size / 2 } : { right: `calc(100% - ${x + size / 2}px)` }) }}>
        {inner}
        {lab}
      </Show>
    )
  }
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x - w / 2, width: w, top: y - size / 2, zIndex: z, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {inner}
      {lab && <span style={{ marginTop: 6, display: 'grid' }}>{lab}</span>}
    </Show>
  )
}

/** a small white disc on a tile's corner holding a 3D icon or a mark (the mark never moves) */
function Corner({ icon, mark, size = 24, on = true, loop = 'pulse', d = 0, t = 2.4, right = -9, bottom = -7 }: { icon?: Ico3DName; mark?: string; size?: number; on?: boolean; loop?: Loop; d?: number; t?: number; right?: number; bottom?: number }) {
  const instant = useInstant()
  return (
    <span style={{ position: 'absolute', right, bottom, width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 4, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.6)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 520ms ${EASE}` }}>
      {mark ? <img src={mark} alt="" aria-hidden draggable={false} style={{ width: size - 8, height: size - 8, objectFit: 'contain', display: 'block' }} /> : <Ico3D name={icon ?? 'check'} size={size - 6} loop={loop} d={d} t={t} />}
    </span>
  )
}

/** a small white disc holding a 3D icon, centred on (x, y) of the frame */
function Disc({ x, y, on = true, size = 26, icon = 'check', loop = 'pulse', d = 0, t = 2.4, z = 9 }: { x: number; y: number; on?: boolean; size?: number; icon?: Ico3DName; loop?: Loop; d?: number; t?: number; z?: number }) {
  const instant = useInstant()
  return (
    <span style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, zIndex: z, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.6)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 520ms ${EASE}` }}>
      <span style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6' }}>
        <Ico3D name={icon} size={size - 6} loop={loop} d={d} t={t} />
      </span>
    </span>
  )
}

/** a white disc carrying a mini 3D icon along a `ride` class (placed from the frame's 0,0); nothing on held frames */
function Rider({ cls, icon, size = 24, on = true }: { cls: string; icon: Ico3DName; size?: number; on?: boolean }) {
  const held = useHeld()
  if (held || !on) return null
  return (
    <span aria-hidden style={{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, zIndex: 7, pointerEvents: 'none' }}>
      <span className={cls} style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -4px rgba(31,64,140,0.55)', opacity: 0 }}>
        <Ico3D name={icon} size={size - 6} loop="none" />
      </span>
    </span>
  )
}

/** a wire on its own layer (z 2), under the tiles (z 3) */
const W = (props: Parameters<typeof Wire>[0]) => (
  <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}><Wire {...props} /></div>
)

/** a layer that fades a whole side of the strip (the plan side is faint on the init slide) */
function Layer({ dim, children }: { dim: boolean; children: ReactNode }) {
  const instant = useInstant()
  return <div style={{ position: 'absolute', inset: 0, zIndex: 2, opacity: dim ? 0.38 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>{children}</div>
}

/* ================================================================== slides 36-37 · the init / plan strip */

/*
 * 566 x 380, one stage for both slides.
 *   Top row (tiles 48 at y 44): Registry (Terraform mark, x 176, tag left) above the .terraform folder; Configuration
 *   (code, x 340) and Live Resources (server + refresh ring, x 490) above the plan box, tags under.
 *   Middle: the init box (x 20..240) and the plan box (x 290..546), y 104..228; an arrow between them at y 156.
 *     init box: the init tile (download, x 76) wired to the .terraform folder (x 176), tags under (mono).
 *     plan box: the plan tile (search, the compare mark, x 418), tag beside; the configuration wire lands on its top at
 *     x 406, the live-resources wire at x 430 (each leaves its tile's side edge and drops down).
 *   Bottom row (tiles 48 at y 296): Backend (database, S3 mark small, x 76) wired from the init box and on to the State
 *   File (x 180); the screen (x 252..418, y 266..358, eye on its corner) holding the + / ~ / - count tiles, fed from the
 *   plan tile; a dashed path from the screen to the AWS Account (x 500) with an orange stop mark at x 447.
 */
const S = { W: 566, H: 380, TY: 44, TS: 48, P0: 104, P1: 228, IX0: 20, IX1: 240, PX0: 290, PX1: 546, RY: 156, NS: 48, INX: 76, FX: 176, CX: 340, LX: 490, PX: 418, BY: 296, STX: 180, SX0: 252, SX1: 418, SY0: 266, SY1: 358, AX: 500, PER: 2.6 }
const half = S.NS / 2
const SCX = (S.SX0 + S.SX1) / 2 // 335, the screen's centre
const OUT_Y = 247 // the output wire's run between the plan box and the screen
const CNT_X = [SCX - 48, SCX, SCX + 48]
const CNT_S = 30
const CNT_Y = S.SY0 + 20 + CNT_S / 2 // 301
const STOP_X = (S.SX1 + S.AX - half) / 2 // 447

const T_REG: Pt[] = [[S.FX, S.TY + S.TS / 2], [S.FX, S.RY - half]]
const T_MK: Pt[] = [[S.INX + half, S.RY], [S.FX - half, S.RY]]
const T_STRIP: Pt[] = [[S.IX1, S.RY], [S.PX0, S.RY]]
const T_BACK: Pt[] = [[S.INX, S.P1], [S.INX, S.BY - half]]
const T_STATE: Pt[] = [[S.INX + half, S.BY], [S.STX - half, S.BY]]
const T_CFG: Pt[] = [[S.CX + S.TS / 2, S.TY], [S.PX - 12, S.TY], [S.PX - 12, S.RY - half]]
const T_LIVE: Pt[] = [[S.LX - S.TS / 2, S.TY], [S.PX + 12, S.TY], [S.PX + 12, S.RY - half]]
const T_OUT: Pt[] = [[S.PX, S.RY + half], [S.PX, OUT_Y], [SCX, OUT_Y], [SCX, S.SY0]]
const T_NO: Pt[] = [[S.SX1, S.BY], [STOP_X - 13, S.BY]]
const T_NO_FULL: Pt[] = [[S.SX1, S.BY], [S.AX - half, S.BY]]

const R_PLUG = [K.ride('t14plug0', T_REG, 0.1, 1.1, S.PER, 0.6), K.ride('t14plug1', T_REG, 1.4, 2.4, S.PER, 0.6)]
const R_MK = K.ride('t14mk', T_MK, 0.6, 1.4, S.PER)
const R_STRIP = K.ride('t14strip', T_STRIP, 0.2, 0.9, S.PER)
const R_BACK = K.ride('t14back', T_BACK, 0.2, 0.9, S.PER)
const R_STATE = K.ride('t14state', T_STATE, 1.0, 1.8, S.PER)
const R_CFG = K.ride('t14cfg', T_CFG, 0.1, 1.3, S.PER)
const R_LIVE = K.ride('t14live', T_LIVE, 0.3, 1.5, S.PER)
const R_OUT: { cls: string; icon: Ico3DName }[] = (['plus', 'refresh', 'minus'] as Ico3DName[]).map((icon, i) => ({ icon, cls: K.ride(`t14out${i}`, T_OUT, 0.1 + i * 0.75, 1.3 + i * 0.75, 3.6, 0.7) }))
const R_NO = K.ride('t14no', T_NO, 0.4, 1.3, S.PER, 0.5)

/** the + / ~ / - count tiles on the screen, the plan's output (the T16 table's icons) */
const COUNTS: { icon: Ico3DName; sym: string }[] = [{ icon: 'plus', sym: '+' }, { icon: 'refresh', sym: '~' }, { icon: 'minus', sym: '-' }]

function Strip({ step, slide, hot }: { step: number; slide: 'init' | 'plan'; hot: number }) {
  const held = useHeld()
  const instant = useInstant()
  const live = !held
  const initSlide = slide === 'init'
  /* init slide: the build is presses 1-2; plan slide: init is all done, the plan presses are 1-2 */
  const i1 = initSlide ? step >= 1 : true
  const i2 = initSlide ? step >= 2 : true
  const p1 = !initSlide && step >= 1
  const p2 = !initSlide && step >= 2
  const hInit = initSlide && hot === 0
  const hBack = initSlide && hot === 1
  const hRead = !initSlide && hot === 0
  const hShow = !initSlide && hot === 1
  return (
    <Frame w={S.W} h={S.H}>
      {/* ---------------------------------------------------------------- init side */}
      <Panel x={S.IX0} y={S.P0} w={S.IX1 - S.IX0} h={S.P1 - S.P0} />
      <Node x={S.FX} y={S.TY} mark={tfMark} size={S.TS} label="Registry" side="left" lit={hInit} />
      <Node x={S.INX} y={S.RY} icon="download" label="init" labelMono size={S.NS} loop="bob" t={2.8} />
      <Node x={S.FX} y={S.RY} icon="folder" label=".terraform" labelMono tagSize={13} size={S.NS} on={i1} lit={hInit} loop="bob" d={0.6}>
        <Corner icon="plugin" on={i1} loop="pulse" t={S.PER} />
      </Node>
      <W pts={T_REG} head={9} on={i1} lit={hInit} />
      <W pts={T_MK} head={9} on={i1} lit={hInit} />
      {R_PLUG.map((c) => <Rider key={c} cls={c} icon="plugin" size={24} on={initSlide && i1} />)}
      <Token cls={R_MK} size={9} on={i1} />
      {/* point 2: the backend that stores the state file */}
      <W pts={T_BACK} head={9} on={i2} lit={hBack} />
      <W pts={T_STATE} head={9} on={i2} lit={hBack} delay={300} />
      <Node x={S.INX} y={S.BY} icon="database" label="Backend" size={S.NS} on={i2} lit={hBack} loop="bob" d={0.3}>
        <Corner mark={s3Mark} size={26} />
      </Node>
      <Node x={S.STX} y={S.BY} icon="doc" label="State File" size={S.NS} on={i2} lit={hBack} loop="pulse" t={2.8} delay={200} />
      <Token cls={R_BACK} size={9} on={i2} />
      <Token cls={R_STATE} size={9} on={i2} />
      {/* init -> plan */}
      <W pts={T_STRIP} head={9} />
      <Token cls={R_STRIP} size={9} on={!initSlide || i2} />

      {/* ---------------------------------------------------------------- plan side, faint on the init slide */}
      <Layer dim={initSlide}>
        <Panel x={S.PX0} y={S.P0} w={S.PX1 - S.PX0} h={S.P1 - S.P0} />
        <Node x={S.CX} y={S.TY} icon="code" label="Configuration" size={S.TS} lit={hRead} loop="bob" d={0.4} />
        <Node x={S.LX} y={S.TY} icon="server" label="Live Resources" size={S.TS} lit={hRead} loop="pulse" t={3}>
          {/* the refresh ring: turns while plan reads the live resources */}
          <span style={{ position: 'absolute', right: -10, bottom: -8, width: 26, height: 26, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 4 }}>
            <Ico3D name="refresh" size={20} loop={p1 && live ? 'spin' : 'none'} t={3.2} />
          </span>
        </Node>
        <Node x={S.PX} y={S.RY} icon="search" label="plan" labelMono side="right" size={S.NS} lit={hRead} loop="tilt" t={3.2} />
        <W pts={T_CFG} head={9} lit={hRead} />
        <W pts={T_LIVE} head={9} lit={hRead} />
        <Token cls={R_CFG} size={9} on={p1} />
        <Token cls={R_LIVE} size={9} on={p1} />
        {/* point 4: the counts come out onto a screen, and nothing goes on to the account */}
        <W pts={T_OUT} head={9} lit={hShow} />
        {R_OUT.map((r) => <Rider key={r.cls} cls={r.cls} icon={r.icon} size={22} on={p2} />)}
        <div style={{ ...box(S.SX0, S.SY0, S.SX1 - S.SX0, S.SY1 - S.SY0), zIndex: 3 }}>
          <div data-fk="card" style={{ position: 'absolute', inset: 0, borderRadius: 16, background: 'linear-gradient(180deg, #FFFFFF 0%, #EEF3FF 100%)', boxShadow: hShow ? `${LIT_RING}, 0 12px 24px -16px rgba(255,138,61,0.6)` : 'inset 0 0 0 1.5px #D3DEF6, 0 12px 24px -16px rgba(31,64,140,0.4)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }} />
          {COUNTS.map((c, i) => (
            <Show key={c.sym} on={p2} delay={i * 130} style={{ ...box(CNT_X[i] - S.SX0 - 22, 20, 44, 52), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <Plinth size={CNT_S} lit={hShow}><Ico3D name={c.icon} size={24} loop="pulse" d={i * 0.4} t={2.6} /></Plinth>
              <span style={mono(16)}>{c.sym}</span>
            </Show>
          ))}
        </div>
        {/* the eye: the output is only displayed */}
        <Disc x={S.SX0 + 4} y={S.SY0 + 4} icon="eye" size={30} on={true} loop="bob" t={3} />
        {/* nothing applied: a dashed, faded path to the account, stopped */}
        <W pts={T_NO_FULL} head={0} dash="4 6" width={2} on={p2} color="#8FA8E0" opacity={0.7} />
        <Token cls={R_NO} size={8} on={p2} />
        <Disc x={STOP_X} y={S.BY} icon="stop" size={26} on={p2} loop="pulse" t={2.2} />
        <Node x={S.AX} y={S.BY} mark={awsMark} label="AWS Account" size={S.NS} />
      </Layer>
    </Frame>
  )
}

const F_T14: Fig = (p) => {
  const { step, hot } = useBuild({ ...p, steps: p.steps ?? 2 }, 2400)
  return <Strip step={step} slide="init" hot={hot} />
}

const F_T14B: Fig = (p) => {
  const { step, hot } = useBuild({ ...p, steps: p.steps ?? 2 }, 2400)
  return <Strip step={step} slide="plan" hot={hot} />
}

/* ================================================================== slide 41 · F_T16B · reading the plan */

/*
 * 1100 x 320. The VS Code terminal (x 20..760, y 20..300): tab strip 32 px, then seven 30 px lines from y 48: the prompt
 * with its folder path, then the plan output exactly as the spec gives it, Fira Code 16 px, ligatures off. The two ami
 * values are blurred pills (rule 53: never an invented AMI id). Press 1 rings the `-/+` symbol and the ami line (a soft
 * blue band on the line) and brings in the in-place card (x 790..1080): the refresh tile, `~ instance_type`, a green
 * tick and `Updated In Place`. Press 2 rings the summary line. The lit ring breathes (opacity on its own span).
 */
const TM = { W: 1100, H: 320, X: 20, Y: 20, TW: 740, TH: 280, TAB: 32, LH: 30, CX0: 790, CX1: 1080, CY0: 66, CY1: 254 }
const TM_LINE0 = TM.TAB + 16 // first line's top inside the panel

/** an orange ring that breathes while lit (its own span: opacity only) */
function Ring({ lit, inset = -3, r = 7 }: { lit: boolean; inset?: number; r?: number }) {
  const held = useHeld()
  const instant = useInstant()
  return (
    <span aria-hidden style={{ position: 'absolute', inset, borderRadius: r, pointerEvents: 'none', opacity: lit ? 1 : 0, transition: instant ? 'none' : `opacity 420ms ${EASE}` }}>
      <span className={lit && !held ? loopCls('breathe') : undefined} style={{ position: 'absolute', inset: 0, borderRadius: r, boxShadow: `inset 0 0 0 2.5px ${ORANGE}, 0 0 14px -2px rgba(255,138,61,0.55)`, ...loopVars(0, 2.4) }} />
    </span>
  )
}

/** a blurred value pill: the ami id is never written out */
const Blurred = () => <span aria-hidden style={{ display: 'inline-block', width: 118, height: 14, borderRadius: 7, background: '#8B9BBB', filter: 'blur(2.4px)', verticalAlign: 'middle', margin: '0 2px' }} />

const C_TXT = '#E7E7E7'
const C_DIM = '#8C99B3'
const C_STR = '#9FC1FF'
const C_SYM = '#B9CCFF'

const F_T16B: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2600)
  const instant = useInstant()
  const held = useHeld()
  const hAmi = hot === 0
  const hSum = hot === 1
  const t = (c: string): CSSProperties => ({ color: c })
  const line = (i: number, lit: boolean, children: ReactNode, ring = false) => (
    <div key={i} style={{ ...box(14, TM_LINE0 + i * TM.LH, TM.TW - 28, TM.LH), display: 'flex', alignItems: 'center' }}>
      <span aria-hidden style={{ position: 'absolute', inset: '1px 0', borderRadius: 7, background: 'rgba(77,128,255,0.22)', opacity: lit ? 1 : 0, transition: instant ? 'none' : `opacity 420ms ${EASE}` }} />
      {ring && <Ring lit={lit} inset={1} />}
      <span style={{ position: 'relative', fontFamily: MONO, ...NOLIG, fontSize: 16, fontWeight: 500, whiteSpace: 'pre', color: C_TXT, paddingLeft: 8 }}>{children}</span>
    </div>
  )
  return (
    <Frame w={TM.W} h={TM.H}>
      {/* the terminal panel */}
      <div style={{ ...box(TM.X, TM.Y, TM.TW, TM.TH), zIndex: 2, borderRadius: 14, background: '#1E1E1E', boxShadow: '0 14px 28px -16px rgba(0,20,60,0.6)', overflow: 'hidden' }}>
        <div style={{ ...box(0, 0, TM.TW, TM.TAB), background: '#252526', borderBottom: '1px solid #3C3C3C', display: 'flex', alignItems: 'center', gap: 16, padding: '0 14px', boxSizing: 'border-box' }}>
          {['PROBLEMS', 'OUTPUT', 'TERMINAL'].map((x) => (
            <span key={x} style={{ fontFamily: TERM, fontSize: 13, letterSpacing: 0.4, color: x === 'TERMINAL' ? '#E7E7E7' : '#8B8B8B', borderBottom: x === 'TERMINAL' ? '1.5px solid #E7E7E7' : '1.5px solid transparent', paddingBottom: 2 }}>{x}</span>
          ))}
          <span style={{ marginLeft: 'auto', display: 'grid' }}><Plinth size={24}><Ico3D name="terminal" size={18} loop="pulse" t={2.6} /></Plinth></span>
        </div>
        {line(0, false, <><span style={t('#6FC3A0')}>PS C:\terraform&gt; </span>terraform plan</>)}
        {line(1, false, <span style={t(C_DIM)}>{'  # aws_instance.web must be replaced'}</span>)}
        {line(2, hAmi, <>
          <span style={{ position: 'relative', display: 'inline-block', color: C_SYM }}>-/+<Ring lit={hAmi} inset={-4} r={6} /></span>
          {' resource '}<span style={t(C_STR)}>"aws_instance"</span> <span style={t(C_STR)}>"web"</span>{' {'}
        </>)}
        {line(3, hAmi, <>
          {'      '}<span style={t(C_SYM)}>~</span>{' ami = '}<Blurred /><span>{' -> '}</span><Blurred /><span style={t(C_DIM)}>{' # forces replacement'}</span>
        </>, true)}
        {line(4, false, '    }')}
        {line(6, hSum, <>Plan: 1 to add, 0 to change, 1 to destroy.</>, true)}
      </div>

      {/* the in-place contrast card */}
      <Panel x={TM.CX0} y={TM.CY0} w={TM.CX1 - TM.CX0} h={TM.CY1 - TM.CY0} on={s(1)} lit={false}>
        <div style={{ position: 'absolute', inset: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between' }}>
          <Plinth size={52}><Ico3D name="refresh" size={40} loop={held ? 'none' : 'spin'} t={6} /></Plinth>
          <span style={{ ...mono(18), padding: '6px 12px', borderRadius: 8, background: '#EEF3FF', boxShadow: 'inset 0 0 0 1.2px #D3DEF6' }}>~ instance_type</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Ico3D name="check" size={26} loop="pulse" t={2.4} />
            <span style={tag(15)}>Updated In Place</span>
          </span>
        </div>
      </Panel>
    </Frame>
  )
}

export const figures: Record<string, Fig> = { F_T14, F_T14B, F_T16B }
export const css = K.css()
