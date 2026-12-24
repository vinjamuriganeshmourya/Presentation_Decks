import type { CSSProperties, ReactNode } from 'react'
import { colors } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { EASE, FONT, Panel, Plinth, Show, Token, Wire, heading, keyframes, tag, useHeld, type Pt } from '@/engine/figkit'
import { Ico3D, type Ico3DName, type Loop } from '@/engine/icons3d'
import { useIg, type P } from '@/engine/infographics/common'

/**
 * REVIEW ROUND 8 (2026-12-24): two full-width pictures whose cards ARE the points (names only, no points column).
 *
 *   J_T11  "Canary And Flags" (T11 + the deleted T11-B)   four cards, one drawing per name
 *            Canary Deployment        users split: a thin line to New, a thick one to Old, the share bar under both
 *            Gradual Traffic Shift    four phase columns, the new share rising
 *            Metrics-Based Promotion  error rate and latency into a gate; when it passes, the new share grows
 *            Feature Flags            a running app, one switch turning one feature on and off
 *   J_T18  "Dev To Production" (T18 + the deleted T18-B)  four stages in a row; the caution line, word for word, hangs
 *          from the gate between Staging and Production, where the check happens
 *
 * Both sit on a `lead` slide (`leadAlign: 'left'`, `bare`), 1110 px wide; card k comes in on press k and rings while lit.
 * Loops: transform / opacity on HTML elements only, all held on ?still.
 */

const W = 1110
const K = keyframes('j26')
const GREY = 'linear-gradient(180deg, #E6EAF1 0%, #CBD3DF 100%)'
const GREY_LINE = '#9AA7BA'
const BLUE = `linear-gradient(180deg, #5C86FF 0%, ${colors.brand} 100%)`

/** an absolutely placed box centred on (x, y) */
const C = ({ x, y, w, h = w, z = 3, children, style }: { x: number; y: number; w: number; h?: number; z?: number; children?: ReactNode; style?: CSSProperties }) => (
  <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, zIndex: z, display: 'grid', placeItems: 'center', ...style }}>{children}</div>
)

/** a 3D icon on its plinth, centred on (x, y), its tag under it */
function Tile({ x, y, icon, label, size = 56, loop = 'bob', d = 0, badge }: { x: number; y: number; icon: Ico3DName; label?: string; size?: number; loop?: Loop; d?: number; badge?: 'check' }) {
  return (
    <>
      <C x={x} y={y} w={size}><Plinth size={size}><Ico3D name={icon} size={Math.round(size * 0.72)} loop={loop} d={d} badge={badge} /></Plinth></C>
      {label && <C x={x} y={y + size / 2 + 15} w={110} h={20}><span style={tag(15, colors.ink)}>{label}</span></C>}
    </>
  )
}

/** a small round icon riding the corner of a bigger one */
const Over = ({ x, y, icon, size = 46, loop = 'bob', d = 0 }: { x: number; y: number; icon: Ico3DName; size?: number; loop?: Loop; d?: number }) => (
  <C x={x} y={y} w={size} z={5} style={{ borderRadius: 99, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.5px #D3DEF6, 0 8px 16px -8px rgba(31,64,140,0.55)' }}>
    <Ico3D name={icon} size={Math.round(size * 0.68)} loop={loop} d={d} />
  </C>
)

/** a card: its name on top, its drawing under it (drawn in the card's own coordinates) */
function Card({ x, w, h, name, on, lit, children }: { x: number; w: number; h: number; name: string; on: boolean; lit: boolean; children: ReactNode }) {
  return (
    <Panel x={x} y={0} w={w} h={h} on={on} lit={lit}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 20, height: 26, display: 'grid', placeItems: 'center' }}>
        <span data-k="name" style={{ ...heading(18, colors.ink), whiteSpace: 'nowrap' }}>{name}</span>
      </div>
      {children}
    </Panel>
  )
}

/* ------------------------------------------------------------------ slide 21 · T11 */

const GAP = 16
const CW = (W - GAP * 3) / 4 // 265.5
const IN = 20
const IW = CW - IN * 2 // 225.5
const MID = CW / 2

/* 1 · canary: one request in six goes to the new version */
const NEW_X = 62
const OLD_X = CW - 62
const U_Y = 92
const V_Y = 204
const TO_NEW: Pt[] = [[MID - 10, U_Y + 28], [MID - 10, 146], [NEW_X, 146], [NEW_X, V_Y - 30]]
const TO_OLD: Pt[] = [[MID + 10, U_Y + 28], [MID + 10, 146], [OLD_X, 146], [OLD_X, V_Y - 30]]
const RIDE_NEW = K.ride('cn', TO_NEW, 0.2, 1.5, 4.8)
const RIDE_OLD = [0, 0.8, 1.6, 2.4, 3.2].map((t, i) => K.ride(`co${i}`, TO_OLD, t, t + 1.3, 4.8))

const ShareBar = ({ y, share, h = 30, children }: { y: number; share: number; h?: number; children?: ReactNode }) => (
  <div style={{ position: 'absolute', left: IN, top: y, width: IW, height: h, borderRadius: 10, overflow: 'hidden', background: GREY, boxShadow: `inset 0 0 0 1px ${GREY_LINE}` }}>
    <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: IW * share, background: BLUE }} />
    {children}
  </div>
)

const Canary = ({ on }: { on: boolean }) => (
  <>
    <Tile x={MID} y={U_Y} icon="users" />
    <Wire pts={TO_OLD} on={on} color={GREY_LINE} width={9} head={0} delay={260} />
    <Wire pts={TO_NEW} on={on} width={2.6} delay={260} />
    <Token cls={RIDE_NEW} on={on} />
    {RIDE_OLD.map((c) => <Token key={c} cls={c} on={on} tone="#5F6E86" />)}
    <Tile x={NEW_X} y={V_Y} icon="package" label="New" d={0.6} />
    <Tile x={OLD_X} y={V_Y} icon="server" label="Old" d={1.1} />
    <ShareBar y={290} share={0.1} />
  </>
)

/* 2 · the share sent to the new version, phase after phase */
const PH = [0.1, 0.35, 0.65, 1]
const COL_W = 45
const COL_G = (IW - COL_W * 4) / 3
const COL_T = 66
const COL_H = 218
const colX = (i: number) => IN + i * (COL_W + COL_G)

function Shift({ on }: { on: boolean }) {
  const instant = useInstant()
  return (
    <>
      {PH.map((v, i) => (
        <div key={i} style={{ position: 'absolute', left: colX(i), top: COL_T, width: COL_W, height: COL_H, borderRadius: 10, overflow: 'hidden', background: GREY, boxShadow: `inset 0 0 0 1px ${GREY_LINE}` }}>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: COL_H * v, background: BLUE, transformOrigin: '50% 100%', transform: on ? 'none' : 'scaleY(0)', transition: instant ? 'none' : `transform 860ms ${EASE} ${on ? 200 + i * 130 : 0}ms` }}>
            {/* a quiet light passes up through the new share, one phase after the other */}
            <span aria-hidden className="j26-lift" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,255,255,0.5), rgba(255,255,255,0))', animationDelay: `${i * 0.6 - 4.8}s` }} />
          </div>
        </div>
      ))}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 296, height: 20, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22 }}>
        {[['Old', GREY, GREY_LINE], ['New', BLUE, colors.brand]].map(([t, bg, rim]) => (
          <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 22, height: 13, borderRadius: 4, background: bg, boxShadow: `inset 0 0 0 1px ${rim}` }} />
            <span style={tag(15, colors.ink)}>{t}</span>
          </span>
        ))}
      </div>
    </>
  )
}

/* 3 · the two metrics open the gate, and the new share grows */
const M_L = 66
const M_R = CW - 66
const G_Y = 216
const FROM_L: Pt[] = [[M_L, 142], [M_L, G_Y], [MID - 32, G_Y]]
const FROM_R: Pt[] = [[M_R, 142], [M_R, G_Y], [MID + 32, G_Y]]
const DOWN: Pt[] = [[MID, G_Y + 30], [MID, 286]]
const RIDE_L = K.ride('ml', FROM_L, 0.1, 1.3, 4.8)
const RIDE_R = K.ride('mr', FROM_R, 0.1, 1.3, 4.8)
const RIDE_D = K.ride('md', DOWN, 1.6, 2.1, 4.8)

function Metrics({ on }: { on: boolean }) {
  const held = useHeld()
  return (
    <>
      <Tile x={M_L} y={92} icon="alert" label="Error Rate" size={52} />
      <Tile x={M_R} y={92} icon="stopwatch" label="Latency" size={52} d={0.7} />
      <Wire pts={FROM_L} on={on} delay={260} />
      <Wire pts={FROM_R} on={on} delay={260} />
      <Wire pts={DOWN} on={on} delay={520} />
      <Token cls={RIDE_L} on={on} />
      <Token cls={RIDE_R} on={on} />
      <Token cls={RIDE_D} on={on} />
      <Tile x={MID} y={G_Y} icon="gate" size={60} loop="none" badge="check" />
      <ShareBar y={290} share={0.35}>
        <div className={held ? undefined : 'j26-grow'} style={{ position: 'absolute', left: IW * 0.35 - 1, top: 0, bottom: 0, width: IW * 0.3 + 1, background: BLUE, transformOrigin: '0 50%' }} />
      </ShareBar>
    </>
  )
}

/* 4 · one running app: a switch turns its feature on and off */
function Flags() {
  const rows: { on: boolean; flip?: boolean }[] = [{ on: true }, { on: true, flip: true }, { on: false }]
  const RH = 68
  return (
    <div style={{ position: 'absolute', left: IN, top: 66, width: IW, height: 254, borderRadius: 14, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.5px #C9D7F3, 0 10px 20px -14px rgba(31,64,140,0.5)', overflow: 'hidden' }}>
      <div style={{ height: 26, background: 'linear-gradient(180deg, #24427F 0%, #1D3563 100%)', display: 'flex', alignItems: 'center', gap: 6, paddingLeft: 12 }}>
        {['#FF8A3D', '#FFC53A', '#25BC6E'].map((c) => <span key={c} style={{ width: 8, height: 8, borderRadius: 9, background: c }} />)}
      </div>
      {rows.map((r, i) => (
        <div key={i} style={{ position: 'absolute', left: 12, right: 12, top: 34 + i * (RH + 4), height: RH, borderRadius: 12, background: '#F1F5FE', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 14px' }}>
          <span style={{ position: 'relative', width: 46, height: 46 }}>
            {/* the feature: grey while off, in colour while on */}
            <span style={{ position: 'absolute', inset: 0, opacity: 0.28, filter: 'grayscale(1)' }}><Ico3D name="flag" size={46} loop="none" /></span>
            {r.on && <span className={r.flip ? 'j26-on' : undefined} style={{ position: 'absolute', inset: 0 }}><Ico3D name="flag" size={46} loop="none" /></span>}
          </span>
          <span style={{ position: 'relative', width: 74, height: 38, borderRadius: 99, background: '#B9C4D6', overflow: 'hidden', flexShrink: 0 }}>
            {r.on && <span className={r.flip ? 'j26-on' : undefined} style={{ position: 'absolute', inset: 0, borderRadius: 99, background: 'linear-gradient(180deg, #2CC878 0%, #149A57 100%)' }} />}
            <span className={r.flip ? 'j26-knob' : undefined} style={{ position: 'absolute', left: 4, top: 4, width: 30, height: 30, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 3px 8px -2px rgba(16,32,58,0.5)', transform: r.on ? 'translateX(36px)' : 'none' }} />
          </span>
        </div>
      ))}
    </div>
  )
}

export function T11Cards(p: P) {
  const { lit, s } = useIg(p)
  const H = Number(p.h ?? 340)
  const names = p.names as string[]
  const art = [<Canary key={0} on={s(1)} />, <Shift key={1} on={s(2)} />, <Metrics key={2} on={s(3)} />, <Flags key={3} />]
  return (
    <div style={{ position: 'relative', width: W, height: H }}>
      {art.map((a, i) => (
        <Card key={names[i]} x={i * (CW + GAP)} w={CW} h={H} name={names[i]} on={s(i + 1)} lit={lit === i}>{a}</Card>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ slide 34 · T18 */

const SG = 44 // the gap an arrow crosses
const MG = 132 // the middle gap, where the gate stands
const SW = (W - SG * 2 - MG) / 4 // 222.5
const SX = [0, SW + SG, SW * 2 + SG + MG, SW * 3 + SG * 2 + MG]
const SH = 256
const AY = 150 // the line the stages, arrows and gate stand on
const GX = W / 2
const SM = SW / 2
const GATE = 68

const LINK: Pt[][] = [
  [[SX[0] + SW + 5, AY], [SX[1] - 5, AY]],
  [[SX[1] + SW + 5, AY], [GX - GATE / 2 - 3, AY]],
  [[GX + GATE / 2 + 3, AY], [SX[2] - 5, AY]],
  [[SX[2] + SW + 5, AY], [SX[3] - 5, AY]],
]
/** live traffic: requests rise from the users to the production server */
const RISE = [-26, 0, 26].map((dx, i) => K.ride(`up${i}`, [[SM + dx, 196], [SM + dx, 158]], i * 0.8, i * 0.8 + 0.9, 2.4))

const Backdrop = () => <C x={SM} y={AY} w={156} z={0} style={{ borderRadius: 99, background: 'radial-gradient(closest-side, #DCE7FF 0%, #EAF1FF 62%, rgba(234,241,255,0) 100%)' }} />

const DevArt = () => (
  <>
    <Backdrop />
    <C x={SM} y={AY + 4} w={122}><Ico3D name="laptop" size={122} loop="none" /></C>
    <Over x={SM + 58} y={AY - 44} icon="code" loop="pulse" />
    <Over x={SM - 58} y={AY + 48} icon="user" d={0.8} />
  </>
)

const StagingArt = () => (
  <>
    <Backdrop />
    <C x={SM - 22} y={AY - 4} w={104}><Ico3D name="server" size={104} loop="none" /></C>
    <C x={SM + 40} y={AY + 26} w={84} z={4}><Ico3D name="flask" size={84} loop="tilt" t={3.6} /></C>
  </>
)

const ProductionArt = ({ on }: { on: boolean }) => (
  <>
    <Backdrop />
    <C x={SM} y={AY - 32} w={94}><Ico3D name="server" size={94} loop="none" /></C>
    {RISE.map((c) => <Token key={c} cls={c} on={on} size={8} />)}
    <C x={SM - 48} y={AY + 66} w={44}><Ico3D name="user" size={44} d={0} /></C>
    <C x={SM} y={AY + 66} w={44}><Ico3D name="user" size={44} d={0.6} /></C>
    <C x={SM + 48} y={AY + 66} w={44}><Ico3D name="user" size={44} d={1.2} /></C>
  </>
)

const DecommissionArt = () => (
  <>
    <Backdrop />
    <C x={SM} y={AY - 50} w={62} z={2}><span className="j26-drop" style={{ display: 'block', opacity: 0.6 }}><Ico3D name="server" size={62} loop="none" /></span></C>
    <C x={SM} y={AY + 38} w={100}><Ico3D name="trash" size={100} loop="none" /></C>
  </>
)

export function T18Stages(p: P) {
  const { lit, s } = useIg(p)
  const instant = useInstant()
  const names = p.names as string[]
  const caution = String(p.caution ?? '')
  const PRESS = [1, 2, 4, 5] // the gate and its caution line are press 3, between Staging and Production
  const gateOn = s(3)
  const gateLit = lit === 2
  const art = [<DevArt key={0} />, <StagingArt key={1} />, <ProductionArt key={2} on={s(4)} />, <DecommissionArt key={3} />]
  const CY = SH + 46
  return (
    <div style={{ position: 'relative', width: W, height: CY + 66 }}>
      {art.map((a, i) => (
        <Card key={names[i]} x={SX[i]} w={SW} h={SH} name={names[i]} on={s(PRESS[i])} lit={lit === PRESS[i] - 1}>{a}</Card>
      ))}
      <Wire pts={LINK[0]} on={s(2)} />
      <Wire pts={LINK[1]} on={gateOn} />
      <Wire pts={LINK[2]} on={s(4)} />
      <Wire pts={LINK[3]} on={s(5)} />
      <Wire pts={[[GX, AY + GATE / 2 + 2], [GX, CY]]} on={gateOn} color={colors.accent} head={0} delay={200} />
      <Show on={gateOn}>
        <C x={GX} y={AY} w={GATE}><Plinth size={GATE} warm lit={gateLit}><Ico3D name="gate" size={50} loop="none" badge="check" /></Plinth></C>
      </Show>
      <Show on={gateOn} delay={200} style={{ position: 'absolute', left: 0, top: CY, width: W, height: 66, display: 'flex', justifyContent: 'center', zIndex: 3 }}>
        <div data-k="t18-caution" style={{ display: 'flex', alignItems: 'center', gap: 14, height: 66, padding: '0 26px 0 20px', borderRadius: 18, background: 'linear-gradient(180deg, #FFFFFF 0%, #FFF1E6 100%)', boxShadow: gateLit ? `inset 0 0 0 2.5px ${colors.accent}, 0 14px 26px -14px rgba(255,138,61,0.7)` : 'inset 0 0 0 1.5px #FFC79E, 0 12px 24px -16px rgba(31,64,140,0.4)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
          <Ico3D name="warn" size={38} loop="beat" />
          <span style={{ fontFamily: FONT, fontWeight: 600, fontSize: 20, lineHeight: 1.3, color: colors.ink, whiteSpace: 'nowrap' }}>{caution}</span>
        </div>
      </Show>
    </div>
  )
}

export const figures = { J_T11: T11Cards, J_T18: T18Stages }
export const css = `${K.css()}
@keyframes j26-lift { 0%, 8% { transform: translateY(100%); opacity: 0 } 16% { opacity: 0.8 } 34% { transform: translateY(-100%); opacity: 0 } 100% { transform: translateY(-100%); opacity: 0 } }
.j26-lift { animation: j26-lift 4.8s ease-in-out infinite; opacity: 0; }
@keyframes j26-grow { 0%, 42% { transform: scaleX(0) } 62%, 94% { transform: scaleX(1); opacity: 1 } 99% { transform: scaleX(1); opacity: 0 } 100% { transform: scaleX(0); opacity: 0 } }
.j26-grow { animation: j26-grow 4.8s ease-in-out infinite; }
@keyframes j26-on { 0%, 44% { opacity: 1 } 52%, 92% { opacity: 0 } 100% { opacity: 1 } }
.j26-on { animation: j26-on 4.8s ease-in-out infinite; }
@keyframes j26-knob { 0%, 44% { transform: translateX(36px) } 52%, 92% { transform: translateX(0) } 100% { transform: translateX(36px) } }
.j26-knob { animation: j26-knob 4.8s ease-in-out infinite; }
@keyframes j26-drop { 0% { transform: translateY(-14px); opacity: 0 } 18%, 40% { transform: translateY(0); opacity: 1 } 78%, 100% { transform: translateY(52px) scale(0.72); opacity: 0 } }
.j26-drop { animation: j26-drop 3.6s ease-in-out infinite; }
.cc-still .j26-lift, .deck-thumb .j26-lift, .cc-still .j26-on, .deck-thumb .j26-on, .cc-still .j26-knob, .deck-thumb .j26-knob, .cc-still .j26-drop, .deck-thumb .j26-drop, .deck-thumb .j26-grow { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .j26-lift, .j26-grow, .j26-on, .j26-knob, .j26-drop { animation: none !important; } }
`
