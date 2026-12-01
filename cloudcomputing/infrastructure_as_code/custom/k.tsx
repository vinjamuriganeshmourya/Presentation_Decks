import type { CSSProperties, ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { TILE_SKIN } from '@/decks/figures/card'
import { litRing } from '@/decks/figures/net/frames'
import { Ico3D, type Ico3DName, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Wire, Junction, Token, keyframes, loopCls, loopVars, tag, heading, useHeld, useHot, type Pt } from '@/engine/figkit'
import tfMark from '../images/tech-terraform.svg'

/*
 * SESSION 24 · Infrastructure as Code · builder K: TR 20 (input variables) and TR 21 (output values).
 * Standing corrections 13-17: 3D icons on plinth tiles, the Terraform mark on its white tile (never moving), >= 20 px
 * equal padding, orthogonal wires computed from the same constants as the boxes, a flow dot on every live wire, the lit
 * item walking first -> last -> first after the build (the walk starts on the LAST item). Code is DOM text in Fira Code
 * with ligatures off, the lit line on a soft blue band; the terminal is Ubuntu Mono on the dark ground. Loops are
 * transform / opacity on HTML elements only. Held (?still): the full final picture, nothing lit, nothing moving.
 * Class prefix `s24k-`.
 *
 *   slide 49 K_T20   566 x 380  variables.tf card (top left), main.tf (right, on the rail), five sources on the floor:
 *                               Dev / Staging / Prod tfvars files, CLI Flag, Environment Variable. (1) type + default
 *                               lit, a filter disc on the card; (2) the sources arrive and ride their values into main.tf
 *   slide 50 K_T20B  566 x 380  the same stage. (1) `validation {…}` joins the card, a shield on the rail stops Staging's
 *                               bad value (orange cross), the others pass; (2) `sensitive = true` joins the card, the Plan
 *                               Output prints `(sensitive value)` while State still holds "t3.micro" under a warning mark
 *   slide 52 K_T21   566 x 380  outputs.tf card (top left), the terminal along the floor. (1) the output block lit, name
 *                               then expression; (2) the apply prints, the arrow lands on `instance_public_ip = ...`
 *   slide 53 K_T21B  566 x 380  the same stage. (1) Other Module reads `module.web.instance_public_ip` (link wire);
 *                               (2) a `db_password` output with `sensitive = true`: the terminal prints `<sensitive>`, State
 *                               holds it under a warning mark
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K = keyframes('s24k')
const MONO = fonts.mono
const TERM = fonts.term
const NOLIG: CSSProperties = { fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0' }
const LIT_BG = '#E3ECFF'
const KF: string[] = []

const stepOf = (p: Record<string, unknown>) => Number(p.step ?? 0)
const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })

/** the build of a figure: the step, the lit item, held (the walk after the build starts on the LAST item) */
function useBuild(p: Record<string, unknown>, period: number) {
  const cnt = Number(p.steps ?? 2)
  const held = useHeld()
  const step = held ? cnt : stepOf(p)
  const raw = useHot(cnt, stepOf(p), period)
  const hot = raw >= 0 && stepOf(p) >= cnt ? (raw + cnt - 1) % cnt : raw
  return { step, hot, held, s: (n: number) => step >= n }
}

/** a loop of keyframes (transform / opacity only) on an HTML element, held off on ?still */
function loop(name: string, P: number, body: string, ease = 'ease-in-out') {
  const cls = `s24k-${name}`
  KF.push(`@keyframes ${cls} { ${body} }\n.${cls} { animation: ${cls} ${P}s ${ease} infinite; }`)
  return `${cls} s24k-a`
}

/** the engine's 3D cross turned to the template's orange (refused = orange, never red) */
const OrangeCross = ({ size }: { size: number }) => (
  <span style={{ display: 'grid', filter: 'hue-rotate(28deg) saturate(1.15) brightness(1.06)' }}>
    <Ico3D name="cross" size={size} loop="none" />
  </span>
)

/** a wire on its own layer above the cards */
const W = (props: Parameters<typeof Wire>[0]) => (
  <div style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}><Wire {...props} /></div>
)
/** flow dots on their own layer */
const Dots = ({ children }: { children: ReactNode }) => <div style={{ position: 'absolute', inset: 0, zIndex: 6, pointerEvents: 'none' }}>{children}</div>

/** a 3D icon on its plinth, the TILE centred on (x, y), its tag under it (one or two lines) */
function Node({ x, y, icon, label, size = 44, on = true, lit = false, loop: lp = 'bob', d = 0, t, w = 110, tagMono = false, delay = 0 }: { x: number; y: number; icon: Ico3DName; label?: ReactNode; size?: number; on?: boolean; lit?: boolean; loop?: Loop; d?: number; t?: number; w?: number; tagMono?: boolean; delay?: number }) {
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x - w / 2, width: w, top: y - size / 2, zIndex: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <Plinth size={size} lit={lit}><Ico3D name={icon} size={Math.round(size * 0.74)} loop={lp} d={d} t={t} /></Plinth>
      {label && <span style={tagMono ? { ...tag(14), fontFamily: MONO, ...NOLIG, fontWeight: 600 } : { ...tag(13.5), whiteSpace: 'normal', lineHeight: 1.12 }}>{label}</span>}
    </Show>
  )
}

/** a small white disc holding a 3D icon (or the orange cross), centred on (x, y) */
function Disc({ x, y, icon, size = 24, on = true, loop: lp = 'pulse', d = 0, cls, z = 7, cross = false }: { x: number; y: number; icon?: Ico3DName; size?: number; on?: boolean; loop?: Loop; d?: number; cls?: string; z?: number; cross?: boolean }) {
  const instant = useInstant()
  return (
    <span style={{ ...box(x - size / 2, y - size / 2, size, size), zIndex: z, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.6)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 520ms ${EASE}` }}>
      <span className={cls} style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#FFFFFF', boxShadow: cross ? `inset 0 0 0 1.5px ${ORANGE}, 0 4px 10px -4px rgba(255,138,61,0.8)` : '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center' }}>
        {cross ? <OrangeCross size={size - 6} /> : <Ico3D name={icon ?? 'check'} size={size - 6} loop={lp} d={d} t={2.6} />}
      </span>
    </span>
  )
}

/* ------------------------------------------------------------------ the code card */

/** one code token: plain, keyword (bold dark blue), punctuation (muted), string (teal), a folded body (pill) */
type Tok = { t: string; c?: string; b?: boolean; fold?: boolean }
const KW = (t: string): Tok => ({ t, c: colors.brandDark, b: true })
const TX = (t: string): Tok => ({ t })
const PU = (t: string): Tok => ({ t, c: colors.muted })
const ST = (t: string): Tok => ({ t, c: '#0E7A6E' })
const FOLD: Tok = { t: '\u00b7\u00b7\u00b7', fold: true }
type Row = { k: string; toks: Tok[]; on: boolean }
type Band = { keys: string[]; lit: boolean; delay?: number }

/**
 * A FILE CARD: title row (the Terraform mark + the file name), a hairline, one DOM block per line. A row that is not
 * shown waits at its place (opacity 0); a row joining pushes the rows under it down and the card grows (no jump between
 * split frames: the card is always as tall as its shown rows). Bands tint their rows soft blue while lit.
 */
function CodeCard({ x, y, w, fs, lh, file, rows, bands }: { x: number; y: number; w: number; fs: number; lh: number; file?: string; rows: Row[]; bands: Band[] }) {
  const instant = useInstant()
  const TH = 24
  const top = file ? 20 + TH + 12 : 20
  const vis = rows.filter((r) => r.on)
  const h = top + vis.length * lh + 20
  const at = (i: number) => rows.slice(0, i).filter((r) => r.on).length
  const tr = (extra = '') => (instant ? 'none' : `transform 520ms ${EASE}, opacity 520ms ${EASE}${extra}`)
  return (
    <div style={{ ...box(x, y, w, h), zIndex: 2, transition: instant ? 'none' : `height 520ms ${EASE}` }}>
      <div data-fk="card" style={{ position: 'absolute', inset: 0, borderRadius: 16, ...TILE_SKIN }} />
      {file ? (
        <>
          <div style={{ ...box(20, 20, w - 40, TH), display: 'flex', alignItems: 'center', gap: 8 }}>
            <MarkTile src={tfMark} size={TH} scale={0.7} />
            <span style={{ fontFamily: MONO, ...NOLIG, fontSize: 14, fontWeight: 700, color: colors.ink, whiteSpace: 'nowrap' }}>{file}</span>
          </div>
          <span aria-hidden style={{ ...box(20, 20 + TH + 5, w - 40, 1.5), background: '#D3DEF6', borderRadius: 1 }} />
        </>
      ) : (
        <div style={{ ...box(w - 20 - 18, 20, 18, 18), zIndex: 1 }}><MarkTile src={tfMark} size={18} scale={0.72} /></div>
      )}
      {bands.map((b, i) => {
        const idx = rows.map((r, j) => (b.keys.includes(r.k) && r.on ? at(j) : -1)).filter((v) => v >= 0)
        if (!idx.length) return null
        const i0 = Math.min(...idx)
        const n = Math.max(...idx) - i0 + 1
        return (
          <span key={i} aria-hidden style={{ ...box(10, top + i0 * lh, w - 20, n * lh), borderRadius: 7, background: b.lit ? LIT_BG : 'rgba(227,236,255,0)', boxShadow: b.lit ? `inset 0 0 0 1.5px ${colors.brand}55` : 'inset 0 0 0 1.5px rgba(45,99,251,0)', transition: instant ? 'none' : `background 420ms ${EASE} ${b.lit ? b.delay ?? 0 : 0}ms, box-shadow 420ms ${EASE} ${b.lit ? b.delay ?? 0 : 0}ms, top 520ms ${EASE}` }} />
        )
      })}
      {rows.map((r, i) => (
        <div key={r.k} style={{ ...box(20, 0, w - 40, lh), transform: `translateY(${top + at(i) * lh}px)`, opacity: r.on ? 1 : 0, transition: tr(), display: 'flex', alignItems: 'center', fontFamily: MONO, ...NOLIG, fontSize: fs, whiteSpace: 'pre' }}>
          {r.toks.map((tk, j) => tk.fold
            ? <span key={j} style={{ display: 'inline-grid', placeItems: 'center', height: fs + 5, lineHeight: 1, padding: '0 6px', margin: '0 1px', borderRadius: 5, background: '#EEF3FF', boxShadow: 'inset 0 0 0 1px #C9D7F5', color: colors.muted, fontWeight: 700, fontSize: fs }}>{tk.t}</span>
            : <span key={j} style={{ color: tk.c ?? colors.ink, fontWeight: tk.b ? 700 : 500 }}>{tk.t}</span>)}
        </div>
      ))}
    </div>
  )
}

/* ================================================================== TR 20: input variables */

const V = {
  W: 566,
  H: 380,
  CX: 20, CY: 20, CW: 262, FS: 14, LH: 20, // the variables.tf card (rows start at CY + 56)
  SX: [48, 124, 200, 280, 356], // the five sources
  SY: 300,
  TS: 44,
  RAIL: 250,
  MX: 516, MS: 48, // main.tf on the rail
  SHX: 440, SHS: 36, // the validation shield on the rail
  PX: 302, PY: 20, PW: 244, PH: 104, // Plan Output
  STX: 330, STY: 136, STW: 190, STH: 72, // State
  PLAN_X: 532, STATE_X: 504, // the two wires leaving main.tf's top edge
}
const ROW_TOP = V.CY + 56
const M_LEFT = V.MX - V.MS / 2 // 492
const M_TOP = V.RAIL - V.MS / 2 // 226
const SH_LEFT = V.SHX - V.SHS / 2 // 422
const S_TOP = V.SY - V.TS / 2 // 278
const SOURCES: { label: ReactNode; icon: Ico3DName; loop: Loop }[] = [
  { label: 'Dev', icon: 'form', loop: 'bob' },
  { label: 'Staging', icon: 'form', loop: 'bob' },
  { label: 'Prod', icon: 'form', loop: 'bob' },
  { label: 'CLI Flag', icon: 'terminal', loop: 'pulse' },
  { label: <>Environment<br />Variable</>, icon: 'gear', loop: 'spin' },
]
const srcPath = (i: number, end = M_LEFT): Pt[] => [[V.SX[i], S_TOP], [V.SX[i], V.RAIL], [end, V.RAIL]]
/* one value per source in turn, 10 s: Dev, Staging, Prod, CLI Flag, Environment Variable */
const VP = 10
const V_RIDE = V.SX.map((_, i) => K.ride(`v${i}`, srcPath(i), 0.2 + 2 * i, 1.7 + 2 * i, VP))
/* T20-B: Staging's value is malformed, the shield stops it before main.tf */
const V_BAD = K.ride('vbad', srcPath(1, SH_LEFT - 2), 2.2, 3.5, VP)
const V_CROSS = loop('vcross', VP, '0%, 33% { opacity: 0; transform: scale(0.7) } 36%, 52% { opacity: 1; transform: scale(1) } 57%, 100% { opacity: 0; transform: scale(0.7) }')
/* main.tf -> Plan Output and -> State after each value lands */
const PLAN_PATH: Pt[] = [[V.PLAN_X, M_TOP], [V.PLAN_X, V.PY + V.PH]]
const STATE_PATH: Pt[] = [[V.STATE_X, M_TOP], [V.STATE_X, V.STY + V.STH]]
const V_PLAN = [0, 4, 6, 8].map((k) => K.ride(`vplan${k}`, PLAN_PATH, 1.75 + k, 2.35 + k, VP))
const V_STATE = [0, 4, 6, 8].map((k) => K.ride(`vstate${k}`, STATE_PATH, 1.75 + k, 2.25 + k, VP))

const varRows = (val: boolean, sens: boolean): Row[] => [
  { k: 'var', on: true, toks: [KW('variable'), TX(' '), ST('"instance_type"'), PU(' {')] },
  { k: 'type', on: true, toks: [TX('  type'), PU(' = '), KW('string')] },
  { k: 'default', on: true, toks: [TX('  default'), PU(' = '), ST('"t3.micro"')] },
  { k: 'sens', on: sens, toks: [TX('  sensitive'), PU(' = '), KW('true')] },
  { k: 'valid', on: val, toks: [TX('  '), KW('validation'), PU(' {'), FOLD, PU('}')] },
  { k: 'close', on: true, toks: [PU('}')] },
]

/** the whole TR 20 stage; `parts` says what is built, `lit` what is lit */
function VarStage({ parts, lit }: { parts: { filter: boolean; sources: boolean; valid: boolean; sens: boolean }; lit: { types?: boolean; sources?: boolean; valid?: boolean; sens?: boolean } }) {
  return (
    <Frame w={V.W} h={V.H}>
      <CodeCard x={V.CX} y={V.CY} w={V.CW} fs={V.FS} lh={V.LH} file="variables.tf" rows={varRows(parts.valid, parts.sens)} bands={[
        { keys: ['type'], lit: !!lit.types },
        { keys: ['default'], lit: !!lit.types, delay: 260 },
        { keys: ['valid'], lit: !!lit.valid },
        { keys: ['sens'], lit: !!lit.sens },
      ]} />
      {/* (T20 1) type and default narrow the accepted values: the point's filter, on the card's edge at those lines */}
      <Disc x={V.CX + V.CW} y={ROW_TOP + V.LH * 2} icon="filter" size={28} on={parts.filter} loop="bob" />

      {/* main.tf, the one configuration every value feeds */}
      <Node x={V.MX} y={V.RAIL} icon="doc" size={V.MS} label="main.tf" tagMono loop="bob" d={0.3} w={60} />

      {/* (T20 2) the five sources, their wires up to the rail and along it into main.tf */}
      {V.SX.map((sx, i) => (
        <W key={sx} pts={srcPath(i)} on={parts.sources} lit={!!lit.sources} head={i === 4 ? 10 : 0} width={2.5} delay={i * 130} />
      ))}
      {SOURCES.map((s, i) => (
        <Node key={i} x={V.SX[i]} y={V.SY} icon={s.icon} size={V.TS} label={s.label} on={parts.sources} lit={!!lit.sources} loop={s.loop} d={i * 0.4} t={s.loop === 'spin' ? 6 : undefined} w={i === 4 ? 96 : 76} delay={i * 130} />
      ))}
      {V.SX.slice(1).map((sx) => <Junction key={sx} x={sx} y={V.RAIL} on={parts.sources} lit={!!lit.sources} />)}
      <Dots>
        {V_RIDE.map((c, i) => <Token key={c} cls={i === 1 && parts.valid ? V_BAD : c} tone={i === 1 && parts.valid ? ORANGE : colors.brand} on={parts.sources} />)}
      </Dots>

      {/* (T20-B 1) the validation shield on the rail: Staging's malformed value stops at it, the others pass */}
      <Node x={V.SHX} y={V.RAIL} icon="shield" size={V.SHS} label="Validation" on={parts.valid} lit={!!lit.valid} loop="pulse" w={80} />
      <Disc x={SH_LEFT + 2} y={V.RAIL - V.SHS / 2 - 4} size={24} cross on={parts.valid} cls={V_CROSS} z={8} />

      {/* (T20-B 2) sensitive: Plan Output hides the value, State still holds it (a warning mark) */}
      <W pts={PLAN_PATH} on={parts.sens} lit={!!lit.sens} head={9} width={2.4} />
      <W pts={STATE_PATH} on={parts.sens} lit={!!lit.sens} head={9} width={2.4} delay={130} />
      <Dots>
        {V_PLAN.map((c) => <Token key={c} cls={c} size={8} on={parts.sens} />)}
        {V_STATE.map((c) => <Token key={c} cls={c} size={8} on={parts.sens} />)}
      </Dots>
      <PlanOutput on={parts.sens} lit={!!lit.sens} />
      <StateCard on={parts.sens} lit={!!lit.sens} />
    </Frame>
  )
}

/** the plan / apply output: a dark terminal pane, the attribute printed as `(sensitive value)` */
function PlanOutput({ on, lit }: { on: boolean; lit: boolean }) {
  const instant = useInstant()
  return (
    <Show on={on} style={{ ...box(V.PX, V.PY, V.PW, V.PH), zIndex: 2 }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 14, background: '#1E1E1E', boxShadow: lit ? `0 0 0 3px ${ORANGE}, 0 14px 28px -16px rgba(0,20,60,0.6)` : '0 14px 28px -16px rgba(0,20,60,0.6)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }} />
      <span style={{ ...box(20, 20, 140, 18), ...tag(15, '#D6D6D6'), textAlign: 'left', display: 'flex', alignItems: 'center' }}>Plan Output</span>
      <div style={{ ...box(20, 46, V.PW - 40, 38), fontFamily: TERM, ...NOLIG, fontSize: 16, lineHeight: '19px', whiteSpace: 'pre', color: '#BDBDBD' }}>
        <div>{'+ instance_type ='}</div>
        <div style={{ color: '#E7E7E7', fontWeight: 700 }}>{'    (sensitive value)'}</div>
      </div>
      <Disc x={V.PW - 32} y={29} icon="mask" size={24} loop="tilt" />
    </Show>
  )
}

/** State: the ledger, still holding the real value, flagged with a warning mark (it is visible in state) */
function StateCard({ on, lit }: { on: boolean; lit: boolean }) {
  const instant = useInstant()
  return (
    <Show on={on} delay={130} style={{ ...box(V.STX, V.STY, V.STW, V.STH), zIndex: 2 }}>
      <div data-fk="card" style={{ position: 'absolute', inset: 0, borderRadius: 16, ...TILE_SKIN, boxShadow: litRing(lit, TILE_SKIN.boxShadow as string), transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }} />
      <div style={{ ...box(20, 20, 32, 32) }}><Plinth size={32}><Ico3D name="book" size={24} loop="bob" d={0.5} /></Plinth></div>
      <span style={{ ...box(64, 16, 110, 18), ...heading(15), display: 'flex', alignItems: 'center' }}>State</span>
      <div style={{ ...box(64, 36, 110, 20), display: 'flex', alignItems: 'center', gap: 5 }}>
        <Ico3D name="warn" size={17} loop="pulse" t={2.8} />
        <span style={{ fontFamily: MONO, ...NOLIG, fontSize: 14, fontWeight: 600, color: '#0E7A6E', whiteSpace: 'pre' }}>"t3.micro"</span>
      </div>
    </Show>
  )
}

const K_T20: Fig = (p) => {
  const { hot, s } = useBuild(p, 2800)
  return <VarStage parts={{ filter: s(1), sources: s(2), valid: false, sens: false }} lit={{ types: hot === 0, sources: hot === 1 }} />
}

const K_T20B: Fig = (p) => {
  const { hot, s } = useBuild(p, 2800)
  return <VarStage parts={{ filter: true, sources: true, valid: s(1), sens: s(2) }} lit={{ valid: hot === 0, sens: hot === 1 }} />
}

/* ================================================================== TR 21: output values */

const O = {
  W: 566,
  H: 380,
  CX: 20, CY: 20, CW: 342, FS: 14, LH: 19, // the output card, no title row (rows start at CY + 20)
  TX: 20, TY: 214, TW: 526, TH: 146, // the terminal
  TFS: 15, TLH: 19,
  PX: 382, PW: 164, PH: 52, PY: 22, // the module reference, wrapped after `module.web.`
}
/* T21 only (review 2026-12-01, slide 51: "too much gap", "equal padding and edges"): the card takes the terminal's
   width, the terminal sits 20 under the card's 3 rows (20 + 3 x 19 + 20 = 97 tall), its own padding 20 top and bottom,
   and the stage ends 20 under it, so every edge of both is 20 from the stage and the gap between them is 20 too */
const O_TIGHT = { ...O, CW: 526, TY: 20 + 97 + 20, TH: 20 + 19 * 3 + 10 + 19 + 20, H: 20 + 97 + 20 + 126 + 20 }
type OGeo = typeof O
const O_ROW = (i: number) => O.CY + 20 + i * O.LH + O.LH / 2 // a card row's centre line
const O_RIGHT = O.CX + O.CW // 362
const PILL_Y = O.PY + O.PH / 2 // 48, on the line of `output "instance_public_ip" {`
const ST_Y = O_ROW(5) // the `sensitive = true` line
const ST_X = 402
const ST_S = 36
const LINK_PATH: Pt[] = [[O_RIGHT, PILL_Y], [O.PX, PILL_Y]]
const O_STATE_PATH: Pt[] = [[O_RIGHT, ST_Y], [ST_X - ST_S / 2, ST_Y]]
const O_LINK = K.ride('olink', LINK_PATH, 0.3, 1.0, 3.6)
const O_STATE = K.ride('ostate', O_STATE_PATH, 1.9, 2.6, 3.6)
const ARROW_PULSE = loop('arrow', 1.6, '0%, 100% { transform: translateX(0) } 50% { transform: translateX(7px) }')

const outRows = (db: boolean): Row[] => [
  { k: 'o1', on: true, toks: [KW('output'), TX(' '), ST('"instance_public_ip"'), PU(' {')] },
  { k: 'v1', on: true, toks: [TX('  value'), PU(' = '), TX('aws_instance.web.public_ip')] },
  { k: 'c1', on: true, toks: [PU('}')] },
  { k: 'o2', on: db, toks: [KW('output'), TX(' '), ST('"db_password"'), PU(' {')] },
  { k: 'v2', on: db, toks: [TX('  value'), PU(' = '), TX('var.db_password')] },
  { k: 's2', on: db, toks: [TX('  sensitive'), PU(' = '), KW('true')] },
  { k: 'c2', on: db, toks: [PU('}')] },
]

/** the terminal after `terraform apply`; lines print on `printed`, the `db_password` line on `db` */
function ApplyTerminal({ printed, db, lit, dbLit, o = O }: { printed: boolean; db: boolean; lit: boolean; dbLit: boolean; o?: OGeo }) {
  const instant = useInstant()
  const held = useHeld()
  const L = o.TLH
  const y0 = 20
  const ipTop = y0 + L * 3 + 10 + (db ? L : 0)
  const line = (top: number, on: boolean, delay: number, kids: ReactNode, key: string) => (
    <div key={key} style={{ ...box(20, 0, o.TW - 40, L), transform: `translateY(${top}px)`, opacity: on ? 1 : 0, display: 'flex', alignItems: 'center', fontFamily: TERM, ...NOLIG, fontSize: o.TFS, whiteSpace: 'pre', color: '#BDBDBD', transition: instant ? 'none' : `opacity 420ms ${EASE} ${on ? delay : 0}ms, transform 520ms ${EASE}` }}>{kids}</div>
  )
  const caret = (on: boolean) => on && !held ? <span aria-hidden className={loopCls('blink')} style={{ display: 'inline-block', width: 7, height: o.TFS + 2, marginLeft: 3, background: '#E7E7E7', ...loopVars(0, 1.1) }} /> : null
  const tipX = 20 + 35 * o.TFS * 0.5 + 24
  return (
    <div style={{ ...box(o.TX, o.TY, o.TW, o.TH), zIndex: 2 }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 14, background: '#1E1E1E', boxShadow: lit ? `0 0 0 3px ${ORANGE}, 0 14px 28px -16px rgba(0,20,60,0.6)` : '0 14px 28px -16px rgba(0,20,60,0.6)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }} />
      <span style={{ ...box(o.TW - 20 - 28, 20, 28, 28), display: 'grid' }}><Plinth size={28}><Ico3D name="terminal" size={20} loop="pulse" t={2.6} /></Plinth></span>
      {/* the band behind the db_password line while it is the lit part */}
      <span aria-hidden style={{ ...box(10, y0 + L * 3 + 10 - 1, 290, L + 2), borderRadius: 6, background: dbLit ? 'rgba(45,99,251,0.28)' : 'rgba(45,99,251,0)', transition: instant ? 'none' : `background 420ms ${EASE}` }} />
      {line(y0, true, 0, <><span style={{ color: '#6FC3A0' }}>$ </span><span style={{ color: '#E7E7E7' }}>terraform apply</span>{caret(!printed)}</>, 'cmd')}
      {line(y0 + L, printed, 0, <span style={{ color: '#E7E7E7', fontWeight: 700 }}>Apply complete! <span style={{ fontWeight: 400, color: '#BDBDBD' }}>Resources: 1 added, 0 changed, 0 destroyed.</span></span>, 'apply')}
      {line(y0 + L * 2 + 5, printed, 130, <span style={{ color: '#E7E7E7', fontWeight: 700 }}>Outputs:</span>, 'outs')}
      {line(y0 + L * 3 + 10, db, 0, <><span>db_password = </span><span style={{ color: '#E7E7E7', fontWeight: 700 }}>{'<sensitive>'}</span></>, 'db')}
      {line(ipTop, printed, 260, <><span style={{ color: '#E7E7E7' }}>instance_public_ip = </span><span style={{ color: '#9CDCFE' }}>"203.0.113.12"</span>{caret(printed)}</>, 'ip')}
      <Disc x={20 + 25 * o.TFS * 0.5 + 24} y={y0 + L * 3 + 10 + L / 2} icon="mask" size={24} on={db} loop="tilt" />
      {/* the arrow onto the one exposed line, pulsing toward it */}
      <Show on={printed} delay={520} style={{ ...box(tipX, ipTop + L / 2 - 9, 78, 18), zIndex: 4, transition: instant ? 'none' : `opacity 520ms ${EASE} ${printed ? 520 : 0}ms, transform 520ms ${EASE} ${printed ? 520 : 0}ms, top 520ms ${EASE}` }}>
        <span className={ARROW_PULSE} style={{ display: 'block', width: 78, height: 18 }}>
          <svg width={78} height={18} viewBox="0 0 78 18" aria-hidden style={{ display: 'block' }}>
            <path d="M 76 9 L 14 9" stroke={ORANGE} strokeWidth={3} strokeLinecap="round" />
            <polygon points="2,9 15,2 15,16" fill={ORANGE} />
          </svg>
        </span>
      </Show>
    </div>
  )
}

/** the whole TR 21 stage */
function OutStage({ parts, lit, o = O }: { parts: { printed: boolean; module: boolean; db: boolean }; lit: { block?: boolean; term?: boolean; module?: boolean; sens?: boolean }; o?: OGeo }) {
  return (
    <Frame w={o.W} h={o.H}>
      <CodeCard x={o.CX} y={o.CY} w={o.CW} fs={o.FS} lh={o.LH} rows={outRows(parts.db)} bands={[
        { keys: ['o1'], lit: !!lit.block },
        { keys: ['v1'], lit: !!lit.block, delay: 520 },
        { keys: ['s2'], lit: !!lit.sens },
      ]} />
      <ApplyTerminal printed={parts.printed} db={parts.db} lit={!!lit.term} dbLit={!!lit.sens} o={o} />

      {/* (T21-B 1) another module reads the output through a module reference */}
      <Show on={parts.module} style={{ ...box(O.PX, O.PY + O.PH + 8, O.PW, 30), zIndex: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Plinth size={30}><Ico3D name="cubes" size={22} loop="bob" d={0.4} /></Plinth>
        <span style={{ ...tag(14, colors.ink), fontWeight: 700 }}>Other Module</span>
      </Show>
      <ModulePill on={parts.module} lit={!!lit.module} />
      <W pts={LINK_PATH} on={parts.module} lit={!!lit.module} head={9} width={2.4} />
      <Disc x={O.PX + O.PW - 20} y={O.PY + 15} icon="link" size={22} on={parts.module} loop="tilt" />

      {/* (T21-B 2) the sensitive output still lands in State (a warning mark beside the blurred value) */}
      <W pts={O_STATE_PATH} on={parts.db} lit={!!lit.sens} head={9} width={2.4} />
      <Node x={ST_X} y={ST_Y} icon="book" size={ST_S} label="State" on={parts.db} lit={!!lit.sens} loop="bob" d={0.5} w={40} />
      <Show on={parts.db} delay={130} style={{ ...box(ST_X + ST_S / 2 + 10, ST_Y - 15, 546 - (ST_X + ST_S / 2 + 10), 30), zIndex: 4, display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px', boxSizing: 'border-box', borderRadius: 10, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.5px #D3DEF6, 0 8px 16px -12px rgba(31,64,140,0.5)' }}>
        <Ico3D name="warn" size={18} loop="pulse" t={2.8} />
        <span aria-hidden style={{ flex: 1, height: 12, borderRadius: 6, background: 'linear-gradient(90deg, #9DB3DA, #C7D4EE 55%, #9DB3DA)', filter: 'blur(2.4px)' }} />
      </Show>
      <Dots>
        <Token cls={O_LINK} size={8} on={parts.module} />
        <Token cls={O_STATE} size={8} on={parts.db} />
      </Dots>
    </Frame>
  )
}

function ModulePill({ on, lit }: { on: boolean; lit: boolean }) {
  const instant = useInstant()
  return (
    <Show on={on} delay={130} style={{ ...box(O.PX, O.PY, O.PW, O.PH), zIndex: 4 }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 10, background: 'linear-gradient(180deg, #FFFFFF 0%, #EEF3FF 100%)', boxShadow: lit ? `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -12px rgba(255,138,61,0.7)` : 'inset 0 0 0 1.5px #D3DEF6, 0 10px 20px -12px rgba(31,64,140,0.5)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 6px', boxSizing: 'border-box', fontFamily: MONO, ...NOLIG, fontSize: O.FS, lineHeight: `${O.LH}px`, fontWeight: 600, color: colors.brandDeep, whiteSpace: 'pre' }}>
        <span>module.web.</span>
        <span>instance_public_ip</span>
      </div>
    </Show>
  )
}

const K_T21: Fig = (p) => {
  const { hot, s } = useBuild(p, 2800)
  return <OutStage parts={{ printed: s(2), module: false, db: false }} lit={{ block: hot === 0, term: hot === 1 }} o={p.tight ? O_TIGHT : O} />
}

const K_T21B: Fig = (p) => {
  const { hot, s } = useBuild(p, 2800)
  return <OutStage parts={{ printed: true, module: s(1), db: s(2) }} lit={{ module: hot === 0, sens: hot === 1 }} />
}

export const figures: Record<string, Fig> = { K_T20, K_T20B, K_T21, K_T21B }
export const css = [
  K.css(),
  KF.join('\n'),
  '.cc-still .s24k-a, .deck-thumb .s24k-a { animation: none !important; }',
  '@media (prefers-reduced-motion: reduce) { .s24k-a { animation: none !important; } }',
].join('\n')
