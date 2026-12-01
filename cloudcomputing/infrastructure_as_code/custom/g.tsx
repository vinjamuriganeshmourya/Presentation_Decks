import type { CSSProperties, ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Panel, Wire, Junction, Token, keyframes, tag, heading, useHeld, useHot, type Pt } from '@/engine/figkit'
import awsMark from '../images/tech-aws.png'
import vpcMark from '../images/aws-vpc.svg'
import subnetMark from '../images/aws-public-subnet.svg'
import ec2Mark from '../images/aws-ec2.svg'
import s3Mark from '../images/aws-s3.svg'
import dynamoMark from '../images/aws-dynamodb.svg'

/*
 * SESSION 24 · STATE (slides 43-48), builder G.
 * Standing corrections 13-17 and the brief's standard: 3D icons and official marks on white plinth tiles, >= 20 px
 * equal padding, orthogonal wires from the same constants as the boxes, a flow dot on every live wire, the lit item
 * walking first -> last -> first after the build, starting on the LAST item. Loops are transform / opacity on HTML
 * elements only. Held (?still): the full final state, nothing lit, nothing moving. Class prefix `s24g-`.
 *
 *   slide 43 G_T17   566 x 380  the configuration file wired down into three cards: State (a ledger writing a line),
 *                               Variables (a blank form whose fields fill), Outputs (a receipt printing) (3)
 *   slide 44 G_T18   566 x 380  main.tf blocks -> State rows (resource mark + blurred ID) -> the real resources in the
 *                               AWS cloud (Maps To): one changed block lights only its row and resource (1), a manual
 *                               change on S3 makes the state-to-resource compare turn orange (2)
 *   slide 45 G_T18B  566 x 380  the same stage: order links VPC -> Subnet -> EC2, creates walk down, destroys walk up
 *                               (1); a masked value, the state locked, one person allowed and one blocked (2)
 *   slide 47 G_T19   566 x 380  the terraform.tfstate JSON file: on one engineer's laptop, the other has no copy (1);
 *                               moved into an Amazon S3 bucket both engineers wire to (2)
 *   slide 48 G_T19B  566 x 380  the bucket with the lock (use_lockfile), Engineer B waiting then getting the lock, an
 *                               older DynamoDB faded beside it (1);
 *                               DynamoDB lit (2); the Matching / Drift pair (3)
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K = keyframes('s24g')
const BLUE = colors.brand
const MONO = fonts.mono
const RIM = 'inset 0 0 0 1.5px #D3DEF6, 0 12px 24px -16px rgba(31,64,140,0.34)'
const LIT = `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -12px rgba(255,138,61,0.7)`
const KF: string[] = []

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

/** a looping class from raw keyframe text (transform / opacity only), held on ?still */
function loop(name: string, period: number, frames: string, delay = 0) {
  const cls = `s24g-${name}`
  KF.push(`@keyframes ${cls} { ${frames} }\n.${cls} { animation: ${cls} ${period}s cubic-bezier(0.45,0,0.55,1) infinite; animation-delay: ${-delay}s; }`)
  return `${cls} s24g-a`
}

/* ------------------------------------------------------------------ pieces */

/** a 3D icon (or a mark) on its plinth with its tag under (or beside) it; the TILE is centred on (x, y) */
function Node({ x, y, label, icon, mark, size = 52, k = 0.74, on = true, lit = false, loop: lp = 'bob', d = 0, t, badge, w = 130, tagSize = 14, side, delay = 0, z = 4, dim = false, mono = false, children }: { x: number; y: number; label?: string; icon?: Ico3DName; mark?: string; size?: number; k?: number; on?: boolean; lit?: boolean; loop?: Loop; d?: number; t?: number; badge?: Badge; w?: number; tagSize?: number; side?: 'right' | 'left'; delay?: number; z?: number; dim?: boolean; mono?: boolean; children?: ReactNode }) {
  const instant = useInstant()
  const tile = mark ? <MarkTile src={mark} size={size} lit={lit} /> : (
    <Plinth size={size} lit={lit}><Ico3D name={icon ?? 'doc'} size={Math.round(size * k)} loop={lp} d={d} t={t} badge={badge} /></Plinth>
  )
  const tagStyle: CSSProperties = mono ? { ...tag(tagSize), fontFamily: MONO, fontVariantLigatures: 'none', fontWeight: 500 } : tag(tagSize)
  const fade = { opacity: dim ? 0.42 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }
  const inner = (
    <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
      <div style={{ display: 'grid', placeItems: 'center', ...fade }}>{tile}</div>
      {children}
    </div>
  )
  if (side) {
    return (
      <Show on={on} delay={delay} style={{ position: 'absolute', top: y - size / 2, height: size, zIndex: z, display: 'flex', flexDirection: side === 'right' ? 'row' : 'row-reverse', alignItems: 'center', gap: 8, ...(side === 'right' ? { left: x - size / 2 } : { right: `calc(100% - ${x + size / 2}px)` }) }}>
        {inner}
        {label && <span style={{ ...tagStyle, ...fade }}>{label}</span>}
      </Show>
    )
  }
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x - w / 2, width: w, top: y - size / 2, zIndex: z, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {inner}
      {label && <span style={{ ...tagStyle, marginTop: 6, ...fade }}>{label}</span>}
    </Show>
  )
}

/** a person: the 3D bust with what they hold (a laptop, a wrench) on its corner */
function Person({ x, y, label, tool = 'laptop', lit = false, size = 56, d = 0, on = true, dim = false, side, tagSize = 14, w = 110 }: { x: number; y: number; label: string; tool?: Ico3DName; lit?: boolean; size?: number; d?: number; on?: boolean; dim?: boolean; side?: 'left' | 'right'; tagSize?: number; w?: number }) {
  const o = Math.round(size * 0.46)
  return (
    <Node x={x} y={y} size={size} lit={lit} on={on} dim={dim} label={label} tagSize={tagSize} w={w} side={side} icon="user" loop="bob" d={d} t={3}>
      <span style={{ position: 'absolute', right: -Math.round(o * 0.35), bottom: -Math.round(o * 0.3), width: o + 4, height: o + 4, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 5, opacity: dim ? 0.42 : 1 }}>
        <Ico3D name={tool} size={o - 2} loop={tool === 'wrench' ? 'swing' : 'pulse'} d={d + 0.6} t={2.6} />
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

/** a small white disc holding a 3D icon, centred on (x, y) of the frame */
function Disc({ x, y, on = true, size = 26, icon = 'check', loop: lp = 'pulse', d = 0, t = 2.4, cross = false, lit = false, z = 9, cls }: { x: number; y: number; on?: boolean; size?: number; icon?: Ico3DName; loop?: Loop; d?: number; t?: number; cross?: boolean; lit?: boolean; z?: number; cls?: string }) {
  const instant = useInstant()
  return (
    <span style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, zIndex: z, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.6)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 520ms ${EASE}` }}>
      <span className={cls} style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: lit ? `inset 0 0 0 2.5px ${ORANGE}, 0 4px 10px -5px rgba(255,138,61,0.7)` : '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        {cross ? <OrangeCross size={size - 4} /> : <Ico3D name={icon} size={size - 6} loop={lp} d={d} t={t} />}
      </span>
    </span>
  )
}

/** a wire on its own layer (z 3), above the cards (z 2) and under the tiles (z 4) */
const W = (props: Parameters<typeof Wire>[0] & { cls?: string }) => {
  const { cls, ...rest } = props
  return <div className={cls} style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}><Wire {...rest} /></div>
}

/** a flat bar (a line of text drawn as a bar) */
const Bar = ({ w, h = 6, tone = '#D3DEF6', style, cls }: { w: number; h?: number; tone?: string; style?: CSSProperties; cls?: string }) => (
  <span className={cls} style={{ display: 'block', width: w, height: h, borderRadius: 99, background: tone, flexShrink: 0, ...style }} />
)

/** a heading label at the top of a card */
const CardHead = ({ x, y, w, text, color = colors.brandDeep, size = 15 }: { x: number; y: number; w: number; text: string; color?: string; size?: number }) => (
  <div style={{ ...box(x, y, w, 20), zIndex: 4, display: 'grid', placeItems: 'center' }}><span style={{ ...heading(size, color), whiteSpace: 'nowrap' }}>{text}</span></div>
)

/* ================================================================== slide 43 · G_T17 · three supporting pieces */

/*
 * 566 x 380. The configuration file (code tile, 56) at (283, 50), its tag beside it. A trunk drops to y 104 (junction)
 * and splits to three cards (160 x 232, y 128..360, x 20 / 203 / 386, centres 100 / 283 / 466). Each card: its point
 * icon on a plinth (52, top 20), the heading (top 82), and its drawing (top 116..212): the ledger (four ruled rows,
 * the last one writing), the form (three fields, values dropping in), the receipt (a printer slot and its paper).
 */
const L = { W: 566, H: 380, CX: 283, CY: 50, CS: 56, TRUNK: 104, PY: 128, PW: 160, PH: 232, XS: [20, 203, 386], PER: 3 }
const L_CX = L.XS.map((x) => x + L.PW / 2)
const L_W: Pt[][] = L_CX.map((cx) => (cx === L.CX ? [[L.CX, L.CY + L.CS / 2], [L.CX, L.PY]] : [[L.CX, L.CY + L.CS / 2], [L.CX, L.TRUNK], [cx, L.TRUNK], [cx, L.PY]]))
const L_R = L_W.map((pts, i) => K.ride(`t17w${i}`, pts, 0.1 + i * 0.8, 1.2 + i * 0.8, L.PER + 0.6))
const PIECES: { icon: Ico3DName; label: string }[] = [
  { icon: 'book', label: 'State' },
  { icon: 'form', label: 'Variables' },
  { icon: 'receipt', label: 'Outputs' },
]
/* the lit card's action, a 2.4 s loop */
const A_WRITE = loop('write', 2.4, '0%, 12% { transform: scaleX(0); opacity: 0.4 } 62%, 100% { transform: scaleX(1); opacity: 1 }')
const A_DOT = loop('dot', 2.4, '0%, 8% { transform: scale(0); opacity: 0 } 20%, 100% { transform: scale(1); opacity: 1 }')
const A_DROP = [0, 1, 2].map((i) => loop(`drop${i}`, 2.4, `0%, ${10 + i * 18}% { transform: translateY(-12px); opacity: 0 } ${26 + i * 18}%, 100% { transform: translateY(0); opacity: 1 }`))
const A_PRINT = loop('print', 2.4, '0%, 6% { transform: translateY(-100%) } 66%, 100% { transform: translateY(0) }')

function Ledger({ act }: { act: boolean }) {
  const rows = [74, 58, 82, 64]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9, width: 112 }}>
      {rows.map((w, i) => {
        const last = i === rows.length - 1
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 6, borderBottom: '1.2px solid #DCE5F8' }}>
            <span className={act && last ? A_DOT : undefined} style={{ width: 9, height: 9, borderRadius: 3, background: 'linear-gradient(180deg, #8DB0FF, #2D63FB)', flexShrink: 0 }} />
            <Bar w={w} h={7} tone={last ? '#7FA2FF' : '#C9D7F5'} cls={act && last ? A_WRITE : undefined} style={{ transformOrigin: '0 50%' }} />
          </div>
        )
      })}
    </div>
  )
}

function Form({ act }: { act: boolean }) {
  const vals = [44, 30, 52]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: 116 }}>
      {vals.map((v, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bar w={26} h={6} tone="#C9D7F5" />
          <span style={{ position: 'relative', width: 82, height: 20, borderRadius: 6, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.3px #C3D2F2', display: 'flex', alignItems: 'center', paddingLeft: 7, boxSizing: 'border-box' }}>
            <Bar w={v} h={8} tone="linear-gradient(90deg, #8DB0FF, #2D63FB)" cls={act ? A_DROP[i] : undefined} />
          </span>
        </div>
      ))}
    </div>
  )
}

function Receipt({ act }: { act: boolean }) {
  return (
    <div style={{ position: 'relative', width: 112, height: 92 }}>
      <span style={{ ...box(0, 0, 112, 12), borderRadius: 6, background: 'linear-gradient(180deg, #5C85F5 0%, #1C46C9 100%)', boxShadow: 'inset 0 -2px 0 #0D2A8C', zIndex: 2 }} />
      <span style={{ ...box(14, 5, 84, 3), borderRadius: 2, background: '#0B1F63', zIndex: 3 }} />
      <div style={{ ...box(18, 8, 76, 84), overflow: 'hidden', zIndex: 1 }}>
        <div className={act ? A_PRINT : undefined} style={{ position: 'absolute', inset: 0, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.2px #D3DEF6', clipPath: 'polygon(0 0, 100% 0, 100% 92%, 87.5% 100%, 75% 92%, 62.5% 100%, 50% 92%, 37.5% 100%, 25% 92%, 12.5% 100%, 0 92%)', display: 'flex', flexDirection: 'column', gap: 8, padding: '14px 12px 0', boxSizing: 'border-box' }}>
          <Bar w={40} h={6} tone="#C9D7F5" />
          <Bar w={52} h={6} tone="#C9D7F5" />
          <Bar w={34} h={6} tone="#C9D7F5" />
          <Bar w={52} h={8} tone="linear-gradient(90deg, #8DB0FF, #2D63FB)" />
        </div>
      </div>
    </div>
  )
}

const G_T17: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 3 }, 2400)
  const draw = [Ledger, Form, Receipt]
  return (
    <Frame w={L.W} h={L.H}>
      <Node x={L.CX} y={L.CY} icon="code" size={L.CS} label="Configuration" side="right" loop="pulse" t={2.8} />
      <Junction x={L.CX} y={L.TRUNK} on={s(1)} lit={hot === 0 || hot === 2} />
      {L_W.map((pts, i) => <W key={i} pts={pts} head={9} on={s(i + 1)} lit={hot === i} />)}
      {L_R.map((c, i) => <Token key={i} cls={c} size={9} on={s(i + 1)} />)}
      {PIECES.map((pc, i) => {
        const D = draw[i]
        return (
          <Panel key={pc.label} x={L.XS[i]} y={L.PY} w={L.PW} h={L.PH} on={s(i + 1)} lit={hot === i}>
            <div style={{ ...box((L.PW - 52) / 2, 20, 52, 52), display: 'grid', placeItems: 'center' }}>
              <Plinth size={52}><Ico3D name={pc.icon} size={38} loop="bob" d={i * 0.5} t={3} /></Plinth>
            </div>
            <CardHead x={0} y={82} w={L.PW} text={pc.label} size={16} />
            <div style={{ ...box(0, 116, L.PW, 96), display: 'grid', placeItems: 'center' }}>
              <D act={hot === i} />
            </div>
          </Panel>
        )
      })}
    </Frame>
  )
}

/* ================================================================== slides 44-45 · G_T18 / G_T18B · purpose of state */

/*
 * 566 x 380, one stage for both slides. Three cards, y 20..298: main.tf (x 20, w 124), State (x 208, w 150), Cloud
 * (x 422, w 124). Each has a header (30 px icon + heading, y 40..70) and four rows (h 36, gap 16, tops 86 / 138 / 190 /
 * 242, centres 104 / 156 / 208 / 260): a resource block (cube + attribute bars), a state row (the resource's mark and
 * its blurred unique ID), the real resource (its official mark, tagged). Row wires: block -> state row -> resource,
 * `Maps To` over the second gap. Under the cards (y 338): the person who changes S3 by hand (T18), the person allowed
 * in and the person blocked at the locked state (T18B).
 */
const S = { W: 566, H: 380, Y: 20, H0: 278, CFG: 20, CW: 124, ST: 208, SW: 150, CL: 422, LW: 124, HY: 40, RY: 86, RH: 36, RG: 16, PY: 338, PER: 4.4 }
const S_ROWS = [0, 1, 2, 3].map((i) => S.RY + i * (S.RH + S.RG)) // tops
const S_CY = S_ROWS.map((y) => y + S.RH / 2) // 104 156 208 260
const S_CHIP = { cfgX: S.CFG + 20, cfgW: S.CW - 40, stX: S.ST + 20, stW: S.SW - 40, tile: 34 }
const S_TX = S.CL + 20 + S_CHIP.tile / 2 // the resource tiles' centre x, 459
const S_BOT = S.Y + S.H0 // 298, the cards' bottom
const RES: { mark: string; label: string }[] = [
  { mark: vpcMark, label: 'VPC' },
  { mark: subnetMark, label: 'Subnet' },
  { mark: ec2Mark, label: 'EC2' },
  { mark: s3Mark, label: 'S3' },
]
const S_W1: Pt[][] = S_CY.map((y) => [[S_CHIP.cfgX + S_CHIP.cfgW, y], [S_CHIP.stX, y]])
const S_W2: Pt[][] = S_CY.map((y) => [[S_CHIP.stX + S_CHIP.stW, y], [S.CL + 20, y]])
const S_R1 = S_W1.map((pts, i) => K.ride(`t18a${i}`, pts, 0.1 + i * 0.35, 0.9 + i * 0.35, S.PER))
const S_R2 = S_W2.map((pts, i) => K.ride(`t18b${i}`, pts, 1.3 + i * 0.35, 2.1 + i * 0.35, S.PER))
/* T18: the person who changes S3 by hand, under the Cloud card, wired up to the S3 tile */
const S_HAND: Pt[] = [[S_TX, S.PY - 20], [S_TX, S_CY[3] + S_CHIP.tile / 2]]
const S_RH = K.ride('t18hand', S_HAND, 0.2, 1.2, 2.6)
/* T18B: the person allowed and the person blocked, both at the locked state's bottom edge */
const S_LOCKX = S.ST + S.SW / 2 // 283
const S_IN: Pt[][] = [
  [[150 + 20, S.PY], [S_LOCKX - 34, S.PY], [S_LOCKX - 34, S_BOT]],
  [[416 - 20, S.PY], [S_LOCKX + 34, S.PY], [S_LOCKX + 34, S_BOT + 10]],
]
const S_RIN = K.ride('t18in', S_IN[0], 0.2, 1.4, 2.8)
const S_RBLK = K.ride('t18blk', [S_IN[1][0], [S_LOCKX + 70, S.PY]], 0.2, 1.1, 2.8, 0.9)
/* T18B: create walks down VPC -> Subnet -> EC2, destroy walks back up (a ring over each state row in turn) */
const RW_CREATE = [0, 1, 2].map((i) => loop(`cr${i}`, 6, `0%, ${i * 16}% { opacity: 0 } ${i * 16 + 3}%, ${i * 16 + 14}% { opacity: 1 } ${i * 16 + 17}%, 100% { opacity: 0 }`))
const RW_DESTROY = [0, 1, 2].map((i) => loop(`ds${i}`, 6, `0%, ${50 + (2 - i) * 16}% { opacity: 0 } ${50 + (2 - i) * 16 + 3}%, ${Math.min(99, 50 + (2 - i) * 16 + 14)}% { opacity: 1 } ${Math.min(100, 50 + (2 - i) * 16 + 17)}%, 100% { opacity: 0 }`))

/** a resource block in main.tf: the cube and two attribute lines; `changed` turns its second line orange */
function BlockChip({ y, lit, changed }: { y: number; lit: boolean; changed: boolean }) {
  const instant = useInstant()
  return (
    <div style={{ ...box(S_CHIP.cfgX, y, S_CHIP.cfgW, S.RH), zIndex: 4, borderRadius: 10, background: '#FFFFFF', boxShadow: lit ? LIT : RIM, display: 'flex', alignItems: 'center', gap: 6, padding: '0 8px', boxSizing: 'border-box', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
      <Ico3D name="cube" size={22} loop="bob" d={y / 90} t={3} />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <Bar w={36} h={5} tone="#9DB8FF" />
        <Bar w={28} h={5} tone={changed ? ORANGE : '#D3DEF6'} style={{ transition: instant ? 'none' : `background 420ms ${EASE}` }} />
      </span>
    </div>
  )
}

/** a state row: the resource's mark and its unique ID (blurred), or a masked secret */
function StateRow({ y, mark, lit, masked = false, ring }: { y: number; mark: string; lit: boolean; masked?: boolean; ring?: string }) {
  const instant = useInstant()
  const held = useHeld()
  return (
    <div style={{ ...box(S_CHIP.stX, y, S_CHIP.stW, S.RH), zIndex: 4 }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 10, background: '#FFFFFF', boxShadow: lit ? LIT : RIM, display: 'flex', alignItems: 'center', gap: 8, padding: '0 9px', boxSizing: 'border-box', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        <img src={mark} alt="" aria-hidden draggable={false} style={{ width: 20, height: 20, objectFit: 'contain', borderRadius: 4, flexShrink: 0 }} />
        <span style={{ position: 'relative', width: 64, height: 18 }}>
          <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#E7EEFF', display: 'flex', alignItems: 'center', gap: 4, padding: '0 8px', boxSizing: 'border-box', opacity: masked ? 0 : 1, transition: instant ? 'none' : `opacity 420ms ${EASE}` }}>
            <Bar w={18} h={6} tone="#7F9DE8" style={{ filter: 'blur(1.6px)' }} />
            <Bar w={26} h={6} tone="#9DB4EE" style={{ filter: 'blur(1.6px)' }} />
          </span>
          <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#FFF1E6', boxShadow: 'inset 0 0 0 1.2px #FFD2B0', display: 'grid', placeItems: 'center', fontFamily: MONO, fontVariantLigatures: 'none', fontSize: 12, letterSpacing: 1.5, color: colors.brandDeep, opacity: masked ? 1 : 0, transition: instant ? 'none' : `opacity 420ms ${EASE}` }}>{'••••••'}</span>
        </span>
      </div>
      {ring && !held && <span aria-hidden className={ring} style={{ position: 'absolute', inset: 0, borderRadius: 10, boxShadow: `inset 0 0 0 2.5px ${BLUE}, 0 10px 22px -12px rgba(45,99,251,0.6)`, opacity: 0, pointerEvents: 'none' }} />}
    </div>
  )
}

/** the three cards, the rows and the row wires (shared by both slides) */
function StateStage({ litRow = -1, changedRow = -1, driftRow = -1, maskedRow = -1, rings, lockOn = false, lockLit = false, graphOn = false, graphLit = false, chainOn = false }: { litRow?: number; changedRow?: number; driftRow?: number; maskedRow?: number; rings?: boolean; lockOn?: boolean; lockLit?: boolean; graphOn?: boolean; graphLit?: boolean; chainOn?: boolean }) {
  const instant = useInstant()
  return (
    <>
      <Panel x={S.CFG} y={S.Y} w={S.CW} h={S.H0} />
      <Panel x={S.ST} y={S.Y} w={S.SW} h={S.H0} lit={lockLit} />
      <Panel x={S.CL} y={S.Y} w={S.LW} h={S.H0} />
      {/* headers */}
      <div style={{ ...box(S.CFG + 20, S.HY, S.CW - 40, 30), zIndex: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Plinth size={30}><Ico3D name="code" size={22} loop="pulse" t={2.8} /></Plinth>
        <span style={{ ...heading(14, colors.brandDeep), fontFamily: MONO, fontVariantLigatures: 'none', fontWeight: 600 }}>main.tf</span>
      </div>
      <div style={{ ...box(S.ST + 20, S.HY, S.SW - 40, 30), zIndex: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Plinth size={30}><Ico3D name="book" size={22} loop="bob" t={3} /></Plinth>
        <span style={heading(15, colors.brandDeep)}>State</span>
        <span style={{ marginLeft: 'auto', opacity: graphOn ? 1 : 0, transform: graphOn ? 'scale(1)' : 'scale(0.7)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 520ms ${EASE}` }}>
          <Plinth size={30} lit={graphLit}><Ico3D name="graph" size={22} loop="pulse" t={2.6} /></Plinth>
        </span>
      </div>
      <div style={{ ...box(S.CL + 20, S.HY, S.LW - 40, 30), zIndex: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
        <MarkTile src={awsMark} size={30} />
        <span style={heading(15, colors.brandDeep)}>Cloud</span>
      </div>
      <div style={{ ...box(S.ST + S.SW, S_CY[0] - 30, S.CL - S.ST - S.SW, 18), zIndex: 4, display: 'grid', placeItems: 'center' }}>
        <span style={tag(13)}>Maps To</span>
      </div>
      {/* the rows */}
      {S_ROWS.map((y, i) => (
        <BlockChip key={`b${i}`} y={y} lit={litRow === i} changed={changedRow === i} />
      ))}
      {S_ROWS.map((y, i) => (
        <StateRow key={`s${i}`} y={y} mark={RES[i].mark} lit={litRow === i || driftRow === i} masked={maskedRow === i} ring={rings && i < 3 ? `${RW_CREATE[i]}` : undefined} />
      ))}
      {rings && S_ROWS.slice(0, 3).map((y, i) => <StateRowRing key={`d${i}`} y={y} cls={RW_DESTROY[i]} />)}
      {S_ROWS.map((y, i) => (
        <Node key={`r${i}`} x={S_TX} y={S_CY[i]} mark={RES[i].mark} size={S_CHIP.tile} label={RES[i].label} side="right" tagSize={13} lit={litRow === i || driftRow === i} />
      ))}
      {/* row wires */}
      {S_W1.map((pts, i) => <W key={`w1${i}`} pts={pts} head={8} width={2.2} lit={litRow === i} />)}
      {S_W2.map((pts, i) => <W key={`w2${i}`} pts={pts} head={8} width={2.2} lit={litRow === i || driftRow === i} />)}
      {S_R1.map((c, i) => <Token key={`k1${i}`} cls={c} size={8} />)}
      {S_R2.map((c, i) => <Token key={`k2${i}`} cls={c} size={8} />)}
      {/* order links VPC -> Subnet -> EC2 (T18B) */}
      {[0, 1].map((i) => <W key={`c${i}`} pts={[[S_CHIP.stX + 19, S_ROWS[i] + S.RH], [S_CHIP.stX + 19, S_ROWS[i + 1]]]} head={7} width={2.2} on={chainOn} lit={graphLit} delay={i * 200} />)}
      {/* the padlock on the State card's bottom edge (T18B) */}
      <span style={{ position: 'absolute', left: S_LOCKX - 18, top: S_BOT - 18, width: 36, height: 36, zIndex: 6, opacity: lockOn ? 1 : 0, transform: lockOn ? 'none' : 'translateY(-10px) scale(0.8)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 620ms ${EASE}` }}>
        <Plinth size={36} lit={lockLit}><Ico3D name="lock" size={27} loop="bob" t={2.8} /></Plinth>
      </span>
    </>
  )
}

/** the destroy ring over a state row (orange), driven by its loop class */
function StateRowRing({ y, cls }: { y: number; cls: string }) {
  const held = useHeld()
  if (held) return null
  return <span aria-hidden className={cls} style={{ ...box(S_CHIP.stX, y, S_CHIP.stW, S.RH), zIndex: 5, borderRadius: 10, boxShadow: LIT, opacity: 0, pointerEvents: 'none' }} />
}

const G_T18: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2600)
  return (
    <Frame w={S.W} h={S.H}>
      <StateStage litRow={hot === 0 ? 2 : -1} changedRow={hot === 0 ? 2 : -1} driftRow={hot === 1 ? 3 : -1} />
      {/* point 1: only the changed block is compared and applied */}
      <Disc x={(S_CHIP.cfgX + S_CHIP.cfgW + S_CHIP.stX) / 2} y={S_CY[2]} icon="search" size={30} on={s(1)} lit={hot === 0} />
      {/* point 2: S3 changed by hand, the state-to-resource compare turns orange */}
      <Disc x={(S_CHIP.stX + S_CHIP.stW + S.CL + 20) / 2} y={S_CY[3]} icon="eye" size={30} on={s(2)} lit={hot === 1} />
      <W pts={S_HAND} head={8} width={2.2} on={s(2)} lit={hot === 1} />
      <Token cls={S_RH} size={8} tone={ORANGE} on={s(2)} />
      <Person x={S_TX} y={S.PY} size={40} label="Manual Change" tool="wrench" side="left" tagSize={13} on={s(2)} lit={hot === 1} />
    </Frame>
  )
}

const G_T18B: Fig = (p) => {
  const { hot, s, held } = useBuild({ ...p, steps: p.steps ?? 2 }, 2600)
  return (
    <Frame w={S.W} h={S.H}>
      <StateStage chainOn={s(1)} graphOn={s(1)} graphLit={hot === 0} rings={hot === 0 && !held} maskedRow={s(2) ? 3 : -1} lockOn={s(2)} lockLit={hot === 1} />
      {/* point 4: one person allowed through, another stopped at the lock */}
      <W pts={S_IN[0]} head={8} width={2.2} on={s(2)} lit={hot === 1} />
      <Token cls={S_RIN} size={8} on={s(2)} />
      <Disc x={210} y={S.PY} icon="check" size={24} on={s(2)} z={6} />
      <W pts={S_IN[1]} head={0} width={2} dash="4 5" opacity={0.6} on={s(2)} color="#8FA8E0" />
      <Token cls={S_RBLK} size={8} tone={ORANGE} on={s(2)} />
      <Disc x={S_LOCKX + 70} y={S.PY} cross size={26} on={s(2)} z={6} />
      <Person x={150} y={S.PY} size={40} label="Allowed" side="left" tagSize={13} on={s(2)} />
      <Person x={416} y={S.PY} size={40} label="Blocked" side="right" tagSize={13} on={s(2)} d={0.7} dim />
    </Frame>
  )
}

/* ================================================================== slides 47-48 · the state file and its backend */

/** the terraform.tfstate JSON document: a file card with braces and attribute rows (key bar : value bar) */
function StateDoc({ w, h, title = true, lit = false, live = false }: { w: number; h: number; title?: boolean; lit?: boolean; live?: boolean }) {
  const instant = useInstant()
  const held = useHeld()
  const fs = title ? 13 : 11
  const rowH = title ? 12 : 9
  const pad = title ? 20 : 10
  const vals = title ? [52, 38, 60] : [30, 22, 34]
  return (
    <div style={{ position: 'absolute', inset: 0, borderRadius: title ? 14 : 10, background: 'linear-gradient(180deg, #FFFFFF 0%, #F5F8FF 100%)', boxShadow: lit ? LIT : RIM, transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, padding: pad, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: title ? 3 : 1, overflow: 'hidden' }}>
      {/* the folded corner */}
      <span aria-hidden style={{ position: 'absolute', right: 0, top: 0, width: title ? 18 : 12, height: title ? 18 : 12, background: 'linear-gradient(225deg, #EEF3FF 50%, #C9D7F5 50%)', borderBottomLeftRadius: 4 }} />
      {title && <span style={{ fontFamily: MONO, fontVariantLigatures: 'none', fontSize: 11.5, fontWeight: 600, color: colors.brandDeep, whiteSpace: 'nowrap', lineHeight: 1.3, marginBottom: 4 }}>terraform.tfstate</span>}
      <span style={{ fontFamily: MONO, fontVariantLigatures: 'none', fontSize: fs, lineHeight: 1, color: BLUE, fontWeight: 700 }}>{'{'}</span>
      {vals.map((v, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: title ? 5 : 3, height: rowH, paddingLeft: title ? 12 : 8 }}>
          <Bar w={title ? 30 : 18} h={title ? 6 : 5} tone="#9DB8FF" />
          <span style={{ fontFamily: MONO, fontVariantLigatures: 'none', fontSize: title ? 11 : 9, lineHeight: 1, color: colors.brandDeep }}>:</span>
          <Bar w={v} h={title ? 6 : 5} tone="#D3DEF6" cls={live && !held && i === 1 ? 'fk fk-blink' : undefined} />
        </span>
      ))}
      <span style={{ fontFamily: MONO, fontVariantLigatures: 'none', fontSize: fs, lineHeight: 1, color: BLUE, fontWeight: 700 }}>{'}'}</span>
    </div>
  )
}

/*
 * G_T19, 566 x 380. The document (170 x 136) sits at the centre (x 198, y 92) at step 0; at press 1 it moves onto
 * Engineer A's laptop (x 20, A at (105, 300)) and Engineer B (461, 300) is faded under an empty dashed outline; at press 2
 * the Amazon S3 bucket (x 178..388, y 20..248, header mark + tag, the document inside at its centre position) appears,
 * the document moves back into it, B lights up, and both engineers wire into the bucket's bottom edge.
 */
const B = { W: 566, H: 380, DW: 170, DH: 136, DY: 92, DXC: 198, DXL: 20, DXR: 376, PX: 178, PW: 210, PY: 20, PH: 228, EY: 300, ES: 58, PER: 3.6 }
const B_AX = B.DXL + B.DW / 2 // 105
const B_BX = B.DXR + B.DW / 2 // 461
const B_PBOT = B.PY + B.PH // 248
const B_LOCAL: Pt[] = [[B_AX, B.EY - B.ES / 2], [B_AX, B.DY + B.DH]]
const B_IN: Pt[][] = [
  [[B_AX + B.ES / 2, B.EY], [B.PX + 60, B.EY], [B.PX + 60, B_PBOT]],
  [[B_BX - B.ES / 2, B.EY], [B.PX + B.PW - 60, B.EY], [B.PX + B.PW - 60, B_PBOT]],
]
const B_RL = K.ride('t19l', B_LOCAL, 0.2, 1.2, 2.6)
const B_RIN = B_IN.map((pts, i) => K.ride(`t19in${i}`, pts, 0.1 + i * 1.8, 1.5 + i * 1.8, B.PER))

const G_T19: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, 2600)
  const instant = useInstant()
  const at = s(1) && !s(2) ? B.DXL : B.DXC
  return (
    <Frame w={B.W} h={B.H}>
      {/* point 2: the bucket */}
      <Panel x={B.PX} y={B.PY} w={B.PW} h={B.PH} on={s(2)} lit={hot === 1}>
        <div style={{ ...box(20, 20, B.PW - 40, 32), display: 'flex', alignItems: 'center', gap: 10 }}>
          <MarkTile src={s3Mark} size={32} />
          <span style={heading(15, colors.brandDeep)}>Amazon S3</span>
        </div>
      </Panel>
      {/* the document: centre, then on A's laptop, then into the bucket */}
      <div style={{ ...box(B.DXC, B.DY, B.DW, B.DH), zIndex: 5, transform: `translateX(${at - B.DXC}px)`, transition: instant ? 'none' : `transform 820ms ${EASE}` }}>
        <StateDoc w={B.DW} h={B.DH} lit={hot === 0} live />
      </div>
      {/* point 1: the file lives on one laptop; the second engineer has no copy */}
      <W pts={B_LOCAL} head={9} on={s(1) && !s(2)} lit={hot === 0} />
      <Token cls={B_RL} size={9} on={s(1) && !s(2)} />
      <Show on={s(1) && !s(2)} style={{ ...box(B.DXR, B.DY, B.DW, B.DH), zIndex: 2 }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 14, border: '2px dashed #B7C8EE', boxSizing: 'border-box', opacity: 0.8, display: 'grid', placeItems: 'center' }}>
          <span style={{ opacity: 0.45, display: 'grid' }}><Ico3D name="doc" size={44} loop="none" /></span>
        </div>
      </Show>
      <Person x={B_AX} y={B.EY} size={B.ES} label="Engineer A" on={s(1)} lit={hot >= 0} />
      <Person x={B_BX} y={B.EY} size={B.ES} label="Engineer B" on={s(1)} dim={!s(2)} d={0.8} lit={hot === 1} />
      {/* point 2: both engineers read and write the one shared file */}
      {B_IN.map((pts, i) => <W key={i} pts={pts} head={9} on={s(2)} lit={hot === 1} delay={i * 160} />)}
      {B_RIN.map((c, i) => <Token key={i} cls={c} size={9} on={s(2)} />)}
    </Frame>
  )
}

/*
 * G_T19B, 566 x 380. Left (x 20..290): the bucket (y 20..188: S3 header; the state file, tagged terraform.tfstate; the
 * lock, tagged use_lockfile, from press 1), Engineers A (80, 300) and B (230, 300) wired up into its bottom edge, an
 * older DynamoDB table faded between them (press 1). Press 1 loop: A holds the lock and applies, B waits (hourglass,
 * dashed wire), then B gets it. Right (x 310..546): press 2, the Matching card (y 20..182) over the Drift card
 * (y 198..360): Config -> State -> EC2, all ticked; then EC2 changed by hand while State still holds the old value.
 */
const C = { W: 566, H: 380, BX: 20, BW: 270, BY: 20, BH: 186, AX: 70, BXE: 240, DX: 155, EY: 300, ES: 52, RX: 310, RW: 236, Y1: 20, Y2: 198, CH: 162, PER: 6 }
const C_BBOT = C.BY + C.BH // 206
const C_WA: Pt[] = [[C.AX, C.EY - C.ES / 2], [C.AX, C_BBOT]]
const C_WB: Pt[] = [[C.BXE, C.EY - C.ES / 2], [C.BXE, C_BBOT]]
const C_RA = [K.ride('t19ba0', C_WA, 0.1, 1.1, C.PER), K.ride('t19ba1', C_WA, 1.5, 2.5, C.PER)]
const C_RB = [K.ride('t19bb0', C_WB, 3.1, 4.1, C.PER), K.ride('t19bb1', C_WB, 4.5, 5.5, C.PER)]
const C_RA2 = K.ride('t19ba2', C_WA, 0.1, 1.3, 3.6)
const C_RB2 = K.ride('t19bb2', C_WB, 1.9, 3.1, 3.6)
/* B waits for the first half of the loop, then holds the lock */
const L_WAIT = loop('wait', C.PER, '0%, 46% { opacity: 1 } 50%, 96% { opacity: 0 } 100% { opacity: 1 }')
const L_GOT = loop('got', C.PER, '0%, 46% { opacity: 0 } 50%, 96% { opacity: 1 } 100% { opacity: 0 }')
/* the drift pair: three tiles in a row inside each card */
const P_TX = [C.RX + 40, C.RX + C.RW / 2, C.RX + C.RW - 40] // 350 428 506
const P_TS = 40
const pairY = (y0: number) => y0 + 82 // the tiles' centre line
const P_WIRES = (y0: number): Pt[][] => [
  [[P_TX[0] + P_TS / 2, pairY(y0)], [P_TX[1] - P_TS / 2, pairY(y0)]],
  [[P_TX[1] + P_TS / 2, pairY(y0)], [P_TX[2] - P_TS / 2, pairY(y0)]],
]
const P_R = [C.Y1, C.Y2].map((y0, k) => P_WIRES(y0).map((pts, i) => K.ride(`t19p${k}${i}`, pts, 0.1 + i * 0.9, 0.8 + i * 0.9, 2.6)))

function PairCard({ y0, drift, on, lit }: { y0: number; drift: boolean; on: boolean; lit: boolean }) {
  const cy = pairY(y0)
  const tiles: { icon?: Ico3DName; mark?: string; label: string }[] = [
    { icon: 'code', label: 'Config' },
    { icon: 'book', label: 'State' },
    { mark: ec2Mark, label: 'EC2' },
  ]
  const wires = P_WIRES(y0)
  const rides = P_R[drift ? 1 : 0]
  return (
    <>
      <Panel x={C.RX} y={y0} w={C.RW} h={C.CH} on={on} lit={lit} />
      <Show on={on} style={{ ...box(C.RX, y0 + 20, C.RW, 20), zIndex: 4, display: 'grid', placeItems: 'center' }}>
        <span style={{ ...heading(15, drift ? ORANGE : colors.brandDeep) }}>{drift ? 'Drift' : 'Matching'}</span>
      </Show>
      {tiles.map((t, i) => (
        <Node key={t.label} x={P_TX[i]} y={cy} icon={t.icon} mark={t.mark} size={P_TS} label={t.label} tagSize={13} w={70} on={on} delay={120 + i * 130} loop="bob" d={i * 0.4}>
          {drift && i === 2 && (
            <span style={{ position: 'absolute', right: -12, bottom: -8, width: 24, height: 24, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 5 }}>
              <Ico3D name="wrench" size={18} loop="swing" t={2.6} />
            </span>
          )}
        </Node>
      ))}
      {/* the ticks: every piece matches; under drift, only Config and State still agree */}
      {[0, 1, 2].map((i) => (!drift || i < 2) && <Disc key={i} x={P_TX[i] + P_TS / 2 - 2} y={cy - P_TS / 2 + 2} icon="check" size={20} on={on} z={6} />)}
      <W pts={wires[0]} head={7} width={2.2} on={on} delay={300} />
      <Token cls={rides[0]} size={7} on={on} />
      {drift ? (
        <>
          <W pts={wires[1]} head={0} width={2.2} dash="4 5" color={ORANGE} opacity={0.75} on={on} />
          <Disc x={(wires[1][0][0] + wires[1][1][0]) / 2} y={cy} cross size={24} on={on} z={6} />
        </>
      ) : (
        <>
          <W pts={wires[1]} head={7} width={2.2} on={on} delay={420} />
          <Token cls={rides[1]} size={7} on={on} />
        </>
      )}
    </>
  )
}

const G_T19B: Fig = (p) => {
  /* review 2026-12-01: one point lit at a time, and the part it names lit with it. No walk of its own: the lit item
     is the engine's `litAt` (pointsLoop), so 1 lock + wires, 2 DynamoDB, 3 the Drift card, each unlit as it moves on */
  const cnt = Number(p.steps ?? 3)
  const held = useHeld()
  const step = held ? cnt : stepOf(p)
  /* review 2026-12-01 (second pass): the whole picture is on from the start; the points only move the highlight */
  const s = (_n: number) => true
  const hot = held ? -1 : Number(p.litAt ?? Math.min(step, cnt)) - 1
  const lockRun = s(1) && !held
  return (
    <Frame w={C.W} h={C.H}>
      {/* the bucket with the state file and, from press 1, the lock */}
      <Panel x={C.BX} y={C.BY} w={C.BW} h={C.BH} />
      <div style={{ ...box(C.BX + 20, C.BY + 20, C.BW - 40, 32), zIndex: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
        <MarkTile src={s3Mark} size={32} />
        <span style={heading(15, colors.brandDeep)}>Amazon S3</span>
      </div>
      <div style={{ ...box(C.BX + 20, C.BY + 66, 104, 76), zIndex: 4 }}>
        <StateDoc w={104} h={76} title={false} live />
      </div>
      <div style={{ ...box(C.BX + 2, C.BY + 148, 140, 16), zIndex: 4, display: 'grid', placeItems: 'center' }}>
        <span style={{ ...tag(12), fontFamily: MONO, fontVariantLigatures: 'none', fontWeight: 500 }}>terraform.tfstate</span>
      </div>
      <Node x={C.BX + C.BW - 20 - 50} y={C.BY + 120} icon="lock" size={44} label="use_lockfile" mono tagSize={12} w={110} on={s(1)} lit={hot === 0} loop="bob" t={2.8} />
      {/* the engineers and their wires: A applies; B waits at the lock, then gets it */}
      <W pts={C_WA} head={9} lit={hot === 0} />
      <div className={lockRun ? L_GOT : undefined} style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none', opacity: s(1) && held ? 0 : undefined }}>
        <Wire pts={C_WB} head={9} lit={hot === 0} />
      </div>
      <div className={lockRun ? L_WAIT : undefined} style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none', opacity: s(1) ? undefined : 0 }}>
        <Wire pts={C_WB} head={0} width={2} dash="4 5" color="#8FA8E0" opacity={0.7} />
      </div>
      <div className={lockRun ? L_WAIT : undefined} style={{ position: 'absolute', inset: 0, zIndex: 6, pointerEvents: 'none', opacity: s(1) ? undefined : 0 }}>
        <Disc x={C.BXE} y={(C_BBOT + C.EY - C.ES / 2) / 2} icon="hourglass" size={28} loop="swing" t={2.4} />
      </div>
      {s(1) ? (
        <>
          {C_RA.map((c, i) => <Token key={`a${i}`} cls={c} size={9} />)}
          {C_RB.map((c, i) => <Token key={`b${i}`} cls={c} size={9} />)}
        </>
      ) : (
        <>
          <Token cls={C_RA2} size={9} />
          <Token cls={C_RB2} size={9} />
        </>
      )}
      <Person x={C.AX} y={C.EY} size={C.ES} label="Engineer A" tagSize={13} w={90} />
      <Person x={C.BXE} y={C.EY} size={C.ES} label="Engineer B" tagSize={13} w={90} d={0.8} />
      <Node x={C.DX} y={C.EY + (C.ES - 40) / 2} mark={dynamoMark} size={40} label="DynamoDB" tagSize={13} w={80} on={s(2)} lit={hot === 1} dim={hot !== 1} />
      {/* point 4: the before / after pair */}
      <PairCard y0={C.Y1} drift={false} on={s(3)} lit={false} />
      <PairCard y0={C.Y2} drift on={s(3)} lit={hot === 2} />
    </Frame>
  )
}

/* ------------------------------------------------------------------ css */

const LOCAL_CSS = `
.cc-still .s24g-a, .deck-thumb .s24g-a { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .s24g-a { animation: none !important; } }
`

export const figures: Record<string, Fig> = { G_T17, G_T18, G_T18B, G_T19, G_T19B }
export const css = K.css() + '\n' + KF.join('\n') + LOCAL_CSS
