import type { ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Panel, Wire, Token, Pair, keyframes, tag, heading, useHeld, useHot, type Pt } from '@/engine/figkit'
import vpcMark from '../images/aws-vpc.svg'

/*
 * SESSION 24 · Declarative vs imperative (T06 / T06-B / T06-C) and Terraform's building blocks (T08), builder C.
 * Standing corrections 13-17: 3D icons on white plinth tiles, an official mark on its white tile, >= 20 px equal
 * padding (each frame sits 20 px inside the slide's white figure card, every panel keeps 20 px inside), orthogonal
 * wires computed from the same constants as the boxes, a flow token on every live wire, the lit item walking
 * first -> last -> first after the build, starting on the LAST item. Loops are transform / opacity on HTML elements
 * only. Held (?still): full picture, nothing lit, nothing moving. Class prefix `s24c-`.
 *
 *   slide 16 C_T06   1060 x 260  two lanes side by side: Declarative (pin) = Desired State card -> Tool -> Server;
 *                                Imperative (list) = Script card (steps 1-2-3) -> Commands -> Server (2)
 *   slide 17 C_T06B   526 x 340  the same two lanes, stood upright (card over server, the tool / commands as a disc
 *                                on the wire): 1 Re-Run, two runs counted, still one server with a green tick;
 *                                2 the step rows light top to bottom, No Diffing (2)
 *   slide 18 C_T06C   526 x 340  the same stage: 1 the script runs again, a Duplicate server (orange alert);
 *                                2 a Manual Change lands on the declarative server, the card's eye sees the drift (2)
 *   slide 23 C_T08    526 x 340  Provider -> Resource -> Dependency Graph panels; 1 plugin, region, credentials,
 *                                2 the Subnet resource card, 3 the link Subnet -> Instance, 4 the graph's lit node
 *                                walks VPC -> Subnet -> Instance (4)
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K = keyframes('s24c')
const KF: string[] = []
const P6 = 6 // T06 loops, seconds
const P8 = 6 // T08 loops, seconds

/** the build of a figure: the step, the lit item, held (the walk after the build starts on the LAST item) */
function useBuild(p: Record<string, unknown>, period = 2600) {
  const cnt = Number(p.steps ?? 1)
  const raw0 = Number(p.step ?? 0)
  const held = useHeld()
  const step = held ? cnt : raw0
  const raw = useHot(cnt, raw0, period)
  const hot = raw >= 0 && raw0 >= cnt ? (raw + cnt - 1) % cnt : raw
  return { step, hot, held, s: (n: number) => step >= n }
}

/** a looping opacity class, on (1) inside the given [t0, t1] windows of a `period`-second loop, off (0) outside */
function win(name: string, wins: [number, number][], period: number, lo = 0) {
  const cls = `s24c-${name}`
  const pc = (t: number) => `${Math.max(0, Math.min(100, (t / period) * 100)).toFixed(2)}%`
  const fr: string[] = [`0% { opacity: ${wins[0][0] <= 0 ? 1 : lo} }`]
  for (const [a, b] of wins) {
    if (a > 0) fr.push(`${pc(a)} { opacity: ${lo} }`, `${pc(a + 0.25)} { opacity: 1 }`)
    fr.push(`${pc(b - 0.25)} { opacity: 1 }`, `${pc(b)} { opacity: ${lo} }`)
  }
  fr.push(`100% { opacity: ${wins[wins.length - 1][1] >= period ? 1 : lo} }`)
  KF.push(`@keyframes ${cls} { ${fr.join(' ')} }\n.${cls} { animation: ${cls} ${period}s linear infinite; }`)
  return `${cls} s24c-a`
}

/* ------------------------------------------------------------------ pieces */

/** a 3D icon (or an official mark, or any node) on its plinth, the TILE centred on (x, y), its tag under it */
function Node({ x, y, label, icon, mark, node, size = 56, on = true, lit = false, loop = 'bob', d = 0, t, badge, w = 110, tagSize = 14, delay = 0, dim = false, children }: { x: number; y: number; label?: string; icon?: Ico3DName; mark?: string; node?: ReactNode; size?: number; on?: boolean; lit?: boolean; loop?: Loop; d?: number; t?: number; badge?: Badge; w?: number; tagSize?: number; delay?: number; dim?: boolean; children?: ReactNode }) {
  const instant = useInstant()
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x - w / 2, top: y - size / 2, width: w, zIndex: 4, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center' }}>
        <div style={{ display: 'grid', placeItems: 'center', opacity: dim ? 0.45 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>
          {mark ? <MarkTile src={mark} size={size} lit={lit} /> : <Plinth size={size} lit={lit}>{node ?? <Ico3D name={icon ?? 'doc'} size={Math.round(size * 0.74)} loop={loop} d={d} t={t} badge={badge} />}</Plinth>}
        </div>
        {children}
      </div>
      {label && <span style={{ ...tag(tagSize), marginTop: 6 }}>{label}</span>}
    </Show>
  )
}

/** a white disc holding a 3D icon, centred on (x, y): the tool sitting on a wire */
function Disc({ x, y, icon, size = 30, on = true, lit = false, loop = 'pulse', t = 2.4, z = 6 }: { x: number; y: number; icon: Ico3DName; size?: number; on?: boolean; lit?: boolean; loop?: Loop; t?: number; z?: number }) {
  const instant = useInstant()
  return (
    <span style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, zIndex: z, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.7)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 520ms ${EASE}` }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#FFFFFF', boxShadow: lit ? `inset 0 0 0 2.5px ${ORANGE}, 0 4px 10px -5px rgba(255,138,61,0.7)` : '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        <Ico3D name={icon} size={size - 8} loop={loop} t={t} />
      </span>
    </span>
  )
}

/** a small white disc with an orange cross (a step that does not happen), placed at a tile's lower-right corner */
function CrossMark({ size = 22 }: { size?: number }) {
  return (
    <span aria-hidden style={{ position: 'absolute', right: -size / 3, top: -size / 3, width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: `inset 0 0 0 2px ${ORANGE}, 0 3px 8px -3px rgba(255,138,61,0.7)`, zIndex: 5 }}>
      {[45, -45].map((r) => <span key={r} style={{ position: 'absolute', left: size / 2 - 5.5, top: size / 2 - 1.25, width: 11, height: 2.5, borderRadius: 2, background: ORANGE, transform: `rotate(${r}deg)` }} />)}
    </span>
  )
}

/** a wire on its own layer above the panels (a Panel is z 2) */
const W = (props: Parameters<typeof Wire>[0]) => (
  <div style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}><Wire {...props} /></div>
)

/** an orange ring laid over a box, its opacity driven by a loop class (a highlight walking a sequence) */
function RingLoop({ x, y, w, h, r = 16, cls, on }: { x: number; y: number; w: number; h: number; r?: number; cls: string; on: boolean }) {
  const held = useHeld()
  if (held || !on) return null
  return <span aria-hidden className={cls} style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: r, boxShadow: `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -14px rgba(255,138,61,0.8)`, opacity: 0, zIndex: 5, pointerEvents: 'none' }} />
}

/** a lane header: the lane's 3D icon on its plinth (the point icon) and its word */
function Head({ x, y, icon, text, loop = 'bob', size = 36 }: { x: number; y: number; icon: Ico3DName; text: string; loop?: Loop; size?: number }) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, height: size, display: 'flex', alignItems: 'center', gap: 10, zIndex: 4 }}>
      <Plinth size={size}><Ico3D name={icon} size={Math.round(size * 0.76)} loop={loop} /></Plinth>
      <span style={{ ...heading(18), whiteSpace: 'nowrap' }}>{text}</span>
    </div>
  )
}

const CARD_PAD = 20
const TITLE = { ...heading(15), whiteSpace: 'nowrap' as const }

/** the declarative lane's card: the desired state, one server with its destination pin */
function DesiredCard({ x, y, w, h, on = true, lit = false, eye = false, eyeLit = false }: { x: number; y: number; w: number; h: number; on?: boolean; lit?: boolean; eye?: boolean; eyeLit?: boolean }) {
  const instant = useInstant()
  return (
    <Panel x={x} y={y} w={w} h={h} on={on} lit={lit} radius={16}>
      <div style={{ position: 'absolute', inset: CARD_PAD, display: 'flex', flexDirection: 'column', gap: 6, zIndex: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', height: 20 }}>
          <span style={TITLE}>Desired State</span>
          {eye !== undefined && (
            <span style={{ marginLeft: 'auto', position: 'relative', width: 30, height: 30, opacity: eye ? 1 : 0, transform: eye ? 'scale(1)' : 'scale(0.7)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 520ms ${EASE}` }}>
              <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#FFFFFF', boxShadow: eyeLit ? `inset 0 0 0 2.5px ${ORANGE}, 0 4px 10px -4px rgba(255,138,61,0.8)` : `inset 0 0 0 2px ${ORANGE}, 0 4px 10px -5px rgba(31,64,140,0.6)`, display: 'grid', placeItems: 'center' }}>
                <Ico3D name="eye" size={22} loop="pulse" t={2} />
              </span>
            </span>
          )}
        </div>
        <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
          <Pair main="server" over="pin" size={44} k={0.5} loop="bob" overLoop="bob" />
        </div>
      </div>
    </Panel>
  )
}

/** the imperative lane's card: a script of numbered steps (drawn lines, no invented commands); `rows` = loop classes
 *  for each row's soft blue band, `still` = which rows sit lit with no loop */
function ScriptCard({ x, y, w, h, on = true, lit = false, rows }: { x: number; y: number; w: number; h: number; on?: boolean; lit?: boolean; rows?: string[] }) {
  const held = useHeld()
  return (
    <Panel x={x} y={y} w={w} h={h} on={on} lit={lit} radius={16}>
      <div style={{ position: 'absolute', inset: CARD_PAD, display: 'flex', flexDirection: 'column', gap: 7, zIndex: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', height: 20 }}><span style={TITLE}>Script</span></div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 5 }}>
          {[0.86, 0.66, 0.78].map((k, i) => (
            <div key={i} style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 8, height: 14, padding: '0 4px' }}>
              {rows && !held && <span aria-hidden className={rows[i]} style={{ position: 'absolute', inset: '-2px -4px', borderRadius: 6, background: 'rgba(45,99,251,0.14)', boxShadow: 'inset 0 0 0 1px rgba(45,99,251,0.28)', opacity: 0 }} />}
              <span style={{ position: 'relative', fontFamily: fonts.mono, fontVariantLigatures: 'none', fontWeight: 600, fontSize: 12, lineHeight: 1, color: colors.brand, width: 10, textAlign: 'right' }}>{i + 1}</span>
              <span style={{ position: 'relative', flex: 1, height: 14, display: 'flex', alignItems: 'center' }}>
                <span style={{ display: 'block', height: 7, width: `${k * 100}%`, borderRadius: 9, background: '#C9D7F8' }} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  )
}

/* ================================================================== T06 · the lead frame, lanes side by side */

const F6L = { w: 1060, h: 260 }
const LW6 = 510
const LX6 = [0, 550] // lane x
const ROW6 = 156 // the flow row's centre line
const CARD6 = { dx: 20, y: 98, w: 180, h: 116 }
const MID6 = 310 // Tool / Commands centre (lane-local)
const SRV6 = 450 // Server centre (lane-local)
const T6 = 60 // tile
const w6a = (lx: number): Pt[] => [[lx + CARD6.dx + CARD6.w, ROW6], [lx + MID6 - T6 / 2, ROW6]]
const w6b = (lx: number): Pt[] => [[lx + MID6 + T6 / 2, ROW6], [lx + SRV6 - T6 / 2, ROW6]]
/* declarative: the tool takes the desired state and reaches the server itself, twice a loop */
const R6D = [0, 3].flatMap((o, k) => [K.ride(`t6da${k}`, w6a(LX6[0]), o + 0.3, o + 1.1, P6), K.ride(`t6db${k}`, w6b(LX6[0]), o + 1.4, o + 2.2, P6)])
/* imperative: step 1, 2, 3 light in turn, each sent through the commands onto the server */
const ROWS6 = [0, 1, 2].map((i) => win(`t6row${i}`, [[i * 2, i * 2 + 1.9]], P6))
const R6I = [0, 1, 2].flatMap((i) => [K.ride(`t6ia${i}`, w6a(LX6[1]), i * 2 + 0.35, i * 2 + 0.95, P6), K.ride(`t6ib${i}`, w6b(LX6[1]), i * 2 + 1.1, i * 2 + 1.7, P6)])

const C_T06: Fig = (p) => {
  const { hot, s } = useBuild(p)
  const [D, I] = LX6
  return (
    <Frame w={F6L.w} h={F6L.h}>
      {/* the two lanes, headed by the point icons */}
      <Panel x={D} y={0} w={LW6} h={F6L.h} lit={hot === 0} />
      <Head x={D + 20} y={20} icon="pin" text="Declarative" />
      <Panel x={I} y={0} w={LW6} h={F6L.h} lit={hot === 1} />
      <Head x={I + 20} y={20} icon="list" text="Imperative" loop="tilt" />

      {/* step 1: the desired state, handed to the tool, which works out its own way to the server */}
      <DesiredCard x={D + CARD6.dx} y={CARD6.y} w={CARD6.w} h={CARD6.h} on={s(1)} />
      <W pts={w6a(D)} on={s(1)} delay={200} />
      <Node x={D + MID6} y={ROW6} size={T6} icon="gear" label="Tool" loop="spin" t={6} on={s(1)} delay={260} />
      <W pts={w6b(D)} on={s(1)} delay={390} />
      <Node x={D + SRV6} y={ROW6} size={T6} icon="server" label="Server" loop="pulse" on={s(1)} delay={520} />
      {R6D.map((c) => <Token key={c} cls={c} on={s(1)} />)}

      {/* step 2: the script's ordered steps, run as commands one by one onto the server */}
      <ScriptCard x={I + CARD6.dx} y={CARD6.y} w={CARD6.w} h={CARD6.h} on={s(2)} rows={s(2) ? ROWS6 : undefined} />
      <W pts={w6a(I)} on={s(2)} delay={200} />
      <Node x={I + MID6} y={ROW6} size={T6} icon="terminal" label="Commands" loop="bob" on={s(2)} delay={260} />
      <W pts={w6b(I)} on={s(2)} delay={390} />
      <Node x={I + SRV6} y={ROW6} size={T6} icon="server" label="Server" loop="pulse" d={0.6} on={s(2)} delay={520} />
      {R6I.map((c) => <Token key={c} cls={c} on={s(2)} />)}
    </Frame>
  )
}

/* ================================================================== T06-B / T06-C · the same two lanes, upright */

const F6 = { w: 526, h: 340 }
const LW = 243
const LX = [0, 283] // Declarative, Imperative
const CD = { dx: 20, y: 68, w: 203, h: 116 } // the card over each lane
const MX = 72 // main column (card -> server), lane-local
const SX = 174 // side slot, lane-local
const SY = 262 // server row
const SS = 52 // server tile
const DY = (CD.y + CD.h + SY - SS / 2) / 2 // the disc on a card -> server wire
const wMain = (lx: number): Pt[] => [[lx + MX, CD.y + CD.h], [lx + MX, SY - SS / 2]]
const wSideDown = (lx: number): Pt[] => [[lx + SX, CD.y + CD.h], [lx + SX, SY - SS / 2]]
const wSideUp = (lx: number): Pt[] => [[lx + SX, SY - SS / 2], [lx + SX, CD.y + CD.h]]
const wManual = (lx: number): Pt[] => [[lx + SX - SS / 2, SY], [lx + MX + SS / 2, SY]]

/* T06-B point 1: run, re-run, run again: still one server (the counter fills one dot a run) */
const R6B = {
  run1: K.ride('t6brun1', wMain(LX[0]), 0.3, 1.4, P6),
  again: K.ride('t6bagain', wSideUp(LX[0]), 2.0, 2.8, P6),
  run2: K.ride('t6brun2', wMain(LX[0]), 3.1, 4.2, P6),
  rows: [0, 1, 2].map((i) => K.ride(`t6brow${i}`, wMain(LX[1]), i * 2 + 0.6, i * 2 + 1.7, P6)),
}
const PIPS = [win('t6bpip1', [[1.4, 5.85]], P6, 0.25), win('t6bpip2', [[4.2, 5.85]], P6, 0.25)]
const ROWSB = [0, 1, 2].map((i) => win(`t6browband${i}`, [[i * 2, i * 2 + 1.9]], P6))
/* T06-C point 3: the script runs a second time and a second server appears; point 4: a change by hand */
const R6C = {
  run1: K.ride('t6crun1', wMain(LX[1]), 0.3, 1.5, P6),
  run2: K.ride('t6crun2', wSideDown(LX[1]), 3.0, 4.2, P6),
  manual: K.ride('t6cman', wManual(LX[0]), 0.5, 1.4, P6),
}
const DUP_RING = win('t6cdup', [[4.2, 5.85]], P6)

/** the shared stage of T06-B and T06-C: both lanes, their cards, servers and tool discs */
function Lanes({ litD, litI, rowsI, check = false, cardLitD = false, eye = false, eyeLit = false }: { litD: boolean; litI: boolean; rowsI?: string[]; check?: boolean; cardLitD?: boolean; eye?: boolean; eyeLit?: boolean }) {
  const [D, I] = LX
  return (
    <>
      <Panel x={D} y={0} w={LW} h={F6.h} lit={litD} />
      <Head x={D + 20} y={20} icon="pin" text="Declarative" />
      <DesiredCard x={D + CD.dx} y={CD.y} w={CD.w} h={CD.h} lit={cardLitD} eye={eye} eyeLit={eyeLit} />
      <W pts={wMain(D)} />
      <Disc x={D + MX} y={DY} icon="gear" loop="spin" t={6} size={28} />
      <Node x={D + MX} y={SY} size={SS} icon="server" label="Server" loop="pulse" badge={check ? 'check' : undefined} tagSize={13} w={90} />

      <Panel x={I} y={0} w={LW} h={F6.h} lit={litI} />
      <Head x={I + 20} y={20} icon="list" text="Imperative" loop="tilt" />
      <ScriptCard x={I + CD.dx} y={CD.y} w={CD.w} h={CD.h} rows={rowsI} />
      <W pts={wMain(I)} />
      <Disc x={I + MX} y={DY} icon="terminal" loop="bob" size={28} />
      <Node x={I + MX} y={SY} size={SS} icon="server" label="Server" loop="pulse" d={0.6} tagSize={13} w={90} />
    </>
  )
}

const C_T06B: Fig = (p) => {
  const { hot, s, held } = useBuild(p)
  const [D, I] = LX
  return (
    <Frame w={F6.w} h={F6.h}>
      <Lanes litD={hot === 0} litI={hot === 1} rowsI={s(2) ? ROWSB : undefined} check={s(1)} />
      {/* point 1: the same configuration applied again, counted twice, and still one server */}
      <W pts={wSideUp(D)} on={s(1)} />
      <Node x={D + SX} y={SY} size={SS} icon="refresh" label="Re-Run" loop="spin" t={5} on={s(1)} tagSize={13} w={90} delay={200}>
        {/* the run counter: one dot a run */}
        <span aria-hidden style={{ position: 'absolute', left: SS + 8, top: SS / 2 - 20, width: 20, height: 40, borderRadius: 99, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.5px #D3DEF6, 0 6px 12px -8px rgba(31,64,140,0.5)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          {PIPS.map((c, i) => (
            <span key={i} style={{ display: 'block', width: 10, height: 10, borderRadius: 99, boxShadow: 'inset 0 0 0 1.5px #B9CEFB', position: 'relative' }}>
              <span className={held ? undefined : c} style={{ position: 'absolute', inset: 0, borderRadius: 99, background: colors.brand }} />
            </span>
          ))}
        </span>
      </Node>
      <Token cls={R6B.run1} on={s(1)} />
      <Token cls={R6B.again} on={s(1)} />
      <Token cls={R6B.run2} on={s(1)} />
      {/* point 2: the rows run top to bottom, and nothing compares the result first */}
      <Node x={I + SX} y={SY} size={SS} icon="search" label="No Diffing" loop="none" dim on={s(2)} tagSize={13} w={90} delay={200}>
        <CrossMark />
      </Node>
      {R6B.rows.map((c) => <Token key={c} cls={c} on={s(2)} />)}
    </Frame>
  )
}

const C_T06C: Fig = (p) => {
  const { hot, s } = useBuild(p)
  const [D, I] = LX
  return (
    <Frame w={F6.w} h={F6.h}>
      <Lanes litD={hot === 1} litI={hot === 0} eye={s(2)} eyeLit={hot === 1} />
      {/* point 3: the creation script runs again and builds a second, identical server */}
      <W pts={wSideDown(I)} on={s(1)} />
      <Disc x={I + SX} y={DY} icon="replica" size={28} on={s(1)} />
      <Node x={I + SX} y={SY} size={SS} icon="server" label="Duplicate" loop="pulse" d={1.1} badge="alert" on={s(1)} tagSize={13} w={90} delay={260} />
      <RingLoop x={I + SX - SS / 2} y={SY - SS / 2} w={SS} h={SS} r={Math.round(SS * 0.28)} cls={DUP_RING} on={s(1)} />
      <Token cls={R6C.run1} on={s(1)} />
      <Token cls={R6C.run2} on={s(1)} />
      {/* point 4: a change by hand bypasses the tool; the desired state no longer matches, and it shows */}
      <W pts={wManual(D)} on={s(2)} color={ORANGE} dash="6 6" />
      <Node x={D + SX} y={SY} size={SS} node={<Pair main="user" over="wrench" size={38} k={0.5} loop="bob" overLoop="tilt" />} label="Manual Change" on={s(2)} tagSize={13} w={100} delay={200} />
      <Token cls={R6C.manual} on={s(2)} tone={ORANGE} />
    </Frame>
  )
}

/* ================================================================== T08 · Provider -> Resource -> Dependency Graph */

const F8 = { w: 526, h: 340 }
const PV = { x: 0, w: 130 }
const RS = { x: 168, w: 190 }
const GR = { x: 396, w: 130 }
const HEAD_Y = 20
const MID8 = 186 // the panel-to-panel wires' line
const pvx = PV.x + PV.w / 2
const grx = GR.x + GR.w / 2
const PV_Y = [104, 190, 270] // Plugin, Region, Credentials
const CARD8 = { x: RS.x + 20, w: RS.w - 40, h: 80, ys: [74, 232] }
const LINK_X = CARD8.x + 40 // the link leaves the Subnet card under its icon and enters the Instance card there
const GN = { s: 38, ys: [102, 188, 274] } // VPC, Subnet, Instance
const GN_TAG = 6 + 16 // a node tag's height under its tile
const W_PR: Pt[] = [[PV.x + PV.w, MID8], [RS.x, MID8]]
const W_RG: Pt[] = [[RS.x + RS.w, MID8], [GR.x, MID8]]
const W_LINK: Pt[] = [[LINK_X, CARD8.ys[0] + CARD8.h], [LINK_X, CARD8.ys[1]]]
const wGn = (i: number): Pt[] => [[grx, GN.ys[i] + GN.s / 2 + GN_TAG + 3], [grx, GN.ys[i + 1] - GN.s / 2]]
const R8 = {
  pr: K.ride('t8pr', W_PR, 0.2, 1.0, P8),
  link: K.ride('t8link', W_LINK, 1.3, 2.3, P8),
  rg: K.ride('t8rg', W_RG, 2.6, 3.4, P8),
  gn: [0, 1].map((i) => K.ride(`t8gn${i}`, wGn(i), 3.7 + i * 1.0, 4.4 + i * 1.0, P8)),
}
/* point 4: the build order walking the graph, a node a second (3 s round, mounted when the graph is the lit item) */
const GN_RING = [0, 1, 2].map((i) => win(`t8gring${i}`, [[i * 1.0 + 0.05, i * 1.0 + 0.95]], 3))

/** a resource block: its object on a plinth, its type, and two drawn settings lines */
function ResCard({ y, icon, label, lit = false, on = true, delay = 0, loop = 'bob' }: { y: number; icon: Ico3DName; label: string; lit?: boolean; on?: boolean; delay?: number; loop?: Loop }) {
  return (
    <Panel x={CARD8.x} y={y} w={CARD8.w} h={CARD8.h} lit={lit} on={on} delay={delay} radius={16}>
      <div style={{ position: 'absolute', inset: CARD_PAD, display: 'flex', alignItems: 'center', gap: 10, zIndex: 4 }}>
        <Plinth size={40} lit={false}><Ico3D name={icon} size={30} loop={loop} /></Plinth>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span style={{ ...tag(14), textAlign: 'left' }}>{label}</span>
          <span style={{ display: 'block', height: 6, width: '92%', borderRadius: 9, background: '#C9D7F8' }} />
          <span style={{ display: 'block', height: 6, width: '64%', borderRadius: 9, background: '#C9D7F8' }} />
        </div>
      </div>
    </Panel>
  )
}

function PanelHead({ x, w, text }: { x: number; w: number; text: string }) {
  return (
    <div style={{ position: 'absolute', left: x + 20, top: HEAD_Y, width: w - 40, height: 40, display: 'grid', placeItems: 'center', zIndex: 4 }}>
      <span style={{ ...heading(16), textAlign: 'center', whiteSpace: 'pre-line', lineHeight: 1.15 }}>{text}</span>
    </div>
  )
}

const C_T08: Fig = (p) => {
  const { hot, s } = useBuild(p, 3000)
  const GNODES: { label: string; icon?: Ico3DName; mark?: string }[] = [
    { label: 'VPC', mark: vpcMark },
    { label: 'Subnet', icon: 'cube' },
    { label: 'Instance', icon: 'server' },
  ]
  return (
    <Frame w={F8.w} h={F8.h}>
      {/* the three connected pieces */}
      <Panel x={PV.x} y={0} w={PV.w} h={F8.h} lit={hot === 0} />
      <PanelHead x={PV.x} w={PV.w} text="Provider" />
      <Panel x={RS.x} y={0} w={RS.w} h={F8.h} />
      <PanelHead x={RS.x} w={RS.w} text="Resource" />
      <Panel x={GR.x} y={0} w={GR.w} h={F8.h} lit={hot === 3} />
      <PanelHead x={GR.x} w={GR.w} text={'Dependency\nGraph'} />

      {/* point 1: the plugin that speaks to the cloud, its region and its credentials */}
      <Node x={pvx} y={PV_Y[0]} size={50} node={<Pair main="plugin" over="cloud" size={36} k={0.55} loop="bob" overLoop="float" />} label="Plugin" on={s(1)} tagSize={13} w={100} />
      <Node x={pvx} y={PV_Y[1]} size={42} icon="pin" label="Region" on={s(1)} tagSize={13} w={100} delay={130} d={0.4} />
      <Node x={pvx} y={PV_Y[2]} size={42} icon="key" label="Credentials" loop="swing" on={s(1)} tagSize={13} w={100} delay={260} />

      {/* point 2: the provider feeds resource blocks; one block is one object and its settings */}
      <W pts={W_PR} on={s(2)} />
      <Token cls={R8.pr} on={s(2)} />
      <ResCard y={CARD8.ys[0]} icon="cube" label="Subnet" lit={hot === 1} on={s(2)} />
      <ResCard y={CARD8.ys[1]} icon="server" label="Instance" on={s(2)} delay={130} loop="pulse" />

      {/* point 3: the Instance needs the Subnet's output first */}
      <W pts={W_LINK} on={s(3)} lit={hot === 2} />
      <Disc x={LINK_X} y={(CARD8.ys[0] + CARD8.h + CARD8.ys[1]) / 2} icon="link" size={30} on={s(3)} lit={hot === 2} loop="tilt" />
      <Token cls={R8.link} on={s(3)} />

      {/* point 4: the resources feed the graph, which fixes the build order */}
      <W pts={W_RG} on={s(4)} />
      <Token cls={R8.rg} on={s(4)} />
      {GNODES.map((g, i) => (
        <Node key={g.label} x={grx} y={GN.ys[i]} size={GN.s} icon={g.icon} mark={g.mark} label={g.label} on={s(4)} delay={i * 130} tagSize={13} w={90} d={i * 0.4} loop={g.icon === 'server' ? 'pulse' : 'bob'} />
      ))}
      {[0, 1].map((i) => <W key={i} pts={wGn(i)} on={s(4)} delay={200 + i * 130} head={8} width={2.2} />)}
      {R8.gn.map((c) => <Token key={c} cls={c} on={s(4)} size={8} />)}
      {GN.ys.map((y, i) => <RingLoop key={i} x={grx - GN.s / 2} y={y - GN.s / 2} w={GN.s} h={GN.s} r={Math.round(GN.s * 0.28)} cls={GN_RING[i]} on={hot === 3} />)}
    </Frame>
  )
}

/* ------------------------------------------------------------------ exports */

export const figures: Record<string, Fig> = { C_T06, C_T06B, C_T06C, C_T08 }
export const css = [
  K.css(),
  ...KF,
  '.cc-still .s24c-a, .deck-thumb .s24c-a { animation: none !important; }',
  '@media (prefers-reduced-motion: reduce) { .s24c-a { animation: none !important; } }',
].join('\n')
