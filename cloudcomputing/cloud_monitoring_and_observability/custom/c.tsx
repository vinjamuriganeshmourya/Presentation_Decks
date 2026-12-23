import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { EASE, Show, Plinth, MarkTile, Wire, tag, type Pt } from '@/engine/figkit'
import { useInstant } from '@/motion/instant'
import type { CSSProperties, ReactNode } from 'react'
import { loop, useBuild, box, Lines, Scroll, BLUE, type Fig } from './kit'
import cw from '../images/aws-cloudwatch.svg'
import aws from '../images/aws.png'
import az from '../images/az.svg'
import azMon from '../images/az-monitor.svg'
import gc from '../images/gc.svg'
import gcMon from '../images/gc-monitoring.svg'

/* SESSION 28, the slides whose points ARE the visual (review 2026-12-23): T03 the pillars, T08 the three consoles, T14 the
   three metric types, T20 the three cards. The TR's words come in as `points` (and `base`), so gen.py checks them like
   every other string. The lit point loops 1 → last → 1 for ever; held frames light nothing. */

const texts = (p: Record<string, unknown>) => (p.points as string[]) ?? []
const lift = 'linear-gradient(180deg,#FFFFFF,#F1F6FF)'
/** a point's card: the blue ring of the lit point, as on the left-hand points of the other slides */
function Card({ x, y, w, h, on, lit, r = 20, bg = lift, children, dk, delay = 0 }: { x: number; y: number; w: number; h: number; on: boolean; lit: boolean; r?: number; bg?: string; children?: ReactNode; dk: string; delay?: number }) {
  const instant = useInstant()
  const skin: CSSProperties = { position: 'absolute', inset: 0, borderRadius: r, background: bg, overflow: 'hidden', transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, boxShadow: lit ? `0 0 0 3px ${BLUE}, 0 18px 32px -18px rgba(45,99,251,0.75)` : '0 0 0 1.5px #D3DEF6, 0 16px 30px -20px rgba(31,64,140,0.5)' }
  return (
    <Show on={on} delay={delay} style={{ ...box(x, y, w, h), zIndex: 2 }}>
      <div data-k={dk} style={skin} />
      {children}
    </Show>
  )
}

/* ---------------------------------------------------------------- T03: a building that stands on three pillars */
const PX = [239.5, 555, 870.5]
const T03: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const roof = s(3)
  const slab = (x: number, y: number, w: number, h: number, bg: string, r = 5): CSSProperties => ({ ...box(x, y, w, h), borderRadius: r, background: bg, boxShadow: '0 10px 18px -14px rgba(20,54,160,0.7)' })
  return (
    <div style={{ position: 'relative', width: 1110, height: 424 }}>
      <Show on={roof} delay={160} lift={-14} style={{ ...box(7.5, 0, 1095, 114), zIndex: 3 }}>
        <svg data-k="t03-roof1" aria-hidden width={1095} height={96} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
          <defs><linearGradient id="s28-roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5F92FF" /><stop offset="1" stopColor="#1D49C8" /></linearGradient></defs>
          <path d="M 62 94 L 535 5 Q 547.5 2 560 5 L 1033 94 Z" fill="url(#s28-roof)" stroke="url(#s28-roof)" strokeWidth={6} strokeLinejoin="round" />
        </svg>
        <div style={{ ...tag(27, '#FFFFFF'), ...box(300, 45, 495, 36) }}>Observability</div>
        <div style={slab(50, 98, 995, 16, 'linear-gradient(180deg,#FFFFFF,#C9DAFF)')} />
      </Show>
      {texts(p).map((n, i) => (
        <Show key={n} on={s(i + 1)} lift={16} style={{ ...box(PX[i] - 138, 114, 276, 214), zIndex: 2 }}>
          <div style={slab(0, 0, 276, 15, 'linear-gradient(180deg,#F4F8FF,#BBD0FF)', 6)} />
          <div style={slab(0, 199, 276, 15, 'linear-gradient(180deg,#F4F8FF,#BBD0FF)', 6)} />
          <Card dk={`t03-pillar${i + 1}`} x={16} y={15} w={244} h={184} r={3} on lit={lit === i + 1} bg="linear-gradient(90deg,#D6E3FF 0%,#FFFFFF 13%,#FFFFFF 87%,#D6E3FF 100%)">
            <div style={{ ...box(0, 16, 244, 48), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
              <Plinth size={46}><Ico3D name={(['chart', 'log', 'link'] as Ico3DName[])[i]} size={34} loop="bob" d={i * 0.4} /></Plinth>
              <span style={tag(24)}>{n}</span>
            </div>
            {i === 0 && <Scroll x={36} y={78} w={172} h={90} live={live} width={4} pts={[[0, 58], [24, 40], [48, 62], [76, 24], [102, 48], [128, 14], [152, 50], [172, 58]]} />}
            {i === 1 && <Lines x={42} y={82} gap={18} h={10} ws={[148, 104, 160, 86, 128]} color="#A9C2F7" />}
            {i === 2 && [[0, 160], [18, 62], [50, 92], [78, 38]].map(([l, w], r) => <span key={r} className={live ? SPAN[r] : undefined} style={{ ...box(42 + l, 84 + r * 22, w, 14), borderRadius: 7, transformOrigin: '0 50%', background: ['#2D63FB', '#6E9BFF', '#94B6FF', '#BCD1FF'][r] }} />)}
          </Card>
        </Show>
      ))}
      <div style={slab(51.5, 328, 1007, 14, 'linear-gradient(180deg,#FFFFFF,#C9DAFF)')} />
      <div data-k="t03-base1" style={{ ...slab(0, 342, 1110, 82, 'linear-gradient(180deg,#FFFFFF,#DCE8FF)', 14), display: 'grid', placeItems: 'center', boxShadow: '0 0 0 1.5px #D3DEF6, 0 18px 30px -20px rgba(20,54,160,0.6)' }}>
        <span style={{ ...tag(20), whiteSpace: 'pre-line', lineHeight: 1.35, fontWeight: 500 }}>{String(p.base)}</span>
      </div>
    </div>
  )
}
const SPAN = [0, 1, 2, 3].map((r) => loop(`span${r}`, 2.4, `0%,${r * 12}% { transform: scaleX(0.55) } ${r * 12 + 34}%,92% { transform: scaleX(1) } 100% { transform: scaleX(0.55) }`))

/* ---------------------------------------------------------------- T08: three consoles, each named by its point */
const WAVE8: Pt[][] = [
  [[0, 40], [36, 16], [70, 46], [110, 10], [150, 36], [190, 20], [230, 48], [285, 40]],
  [[0, 34], [40, 50], [78, 14], [118, 40], [160, 8], [200, 34], [244, 22], [285, 34]],
  [[0, 46], [38, 14], [82, 28], [120, 52], [162, 24], [206, 8], [248, 40], [285, 46]],
]
const T08: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <div style={{ position: 'relative', width: 1110, height: 400 }}>
      {texts(p).map((n, i) => (
        <Card key={n} dk={`t08-console${i + 1}`} x={i * 378} y={0} w={354} h={400} on={s(i + 1)} lit={lit === i + 1} bg="#FFFFFF">
          <div style={{ ...box(0, 0, 354, 52), borderRadius: '20px 20px 0 0', background: 'linear-gradient(180deg,#F4F8FF,#E6EEFF)', display: 'flex', alignItems: 'center', padding: '0 20px' }}>
            <img src={[aws, az, gc][i]} alt="" style={{ width: 34, height: 34, objectFit: 'contain' }} />
            <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>{[0, 1, 2].map((j) => <i key={j} style={{ width: 8, height: 8, borderRadius: 9, background: '#B9C9EC' }} />)}</span>
          </div>
          <div data-k={`t08-service${i + 1}`} style={{ ...box(124, 76, 106, 106) }}><MarkTile src={[cw, azMon, gcMon][i]} size={106} /></div>
          <div style={{ ...tag(22), ...box(10, 198, 334, 30) }}>{n}</div>
          <div style={{ ...box(24, 246, 306, 84), borderRadius: 12, background: '#F7FAFF', boxShadow: 'inset 0 0 0 1.5px #DCE6FA' }} />
          <Scroll x={26} y={258} w={302} h={60} pts={WAVE8[i].map(([a, b]) => [(a * 302) / 285, b] as Pt)} live={live} />
          <Lines x={26} y={352} gap={18} h={8} ws={[[230, 160], [180, 256], [262, 130]][i]} color="#C3D4F8" />
        </Card>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- T14: the three metric types, no panel behind them */
const GROW = loop('growc', 2.4, '0%,100% { transform: scaleY(0.9) } 60% { transform: scaleY(1) }')
const T14: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <div style={{ position: 'relative', width: 1110, height: 336 }}>
      {texts(p).map((n, i) => (
        <Card key={n} dk={`t14-type${i + 1}`} x={i * 378} y={0} w={354} h={336} on={s(i + 1)} lit={lit === i + 1}>
          <div data-k={`t14-shape${i + 1}`} style={{ ...box(24, 24, 306, 212), borderRadius: 14, background: '#EDF3FF' }} />
          {i === 0 && [46, 78, 108, 142, 176].map((h, j) => <span key={j} className={live && j === 4 ? GROW : undefined} style={{ ...box(53 + j * 52, 224 - h, 40, h), borderRadius: '9px 9px 3px 3px', transformOrigin: '50% 100%', background: `linear-gradient(180deg,#7CA4FF,${BLUE})` }} />)}
          {i === 1 && <Scroll x={34} y={44} w={285} h={172} live={live} width={5} pts={[[0, 86], [36, 26], [71, 86], [107, 146], [142, 86], [178, 46], [214, 86], [250, 122], [285, 86]]} />}
          {i === 2 && [40, 100, 178, 128, 64, 26].map((h, j) => <span key={j} className={live && j === 2 ? GROW : undefined} style={{ ...box(44 + j * 45, 224 - h, 41, h), borderRadius: '7px 7px 0 0', transformOrigin: '50% 100%', background: j === 2 ? BLUE : '#8FB2FF' }} />)}
          <div style={{ ...box(24, 256, 306, 56), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            <Plinth size={56}><Ico3D name={(['counter', 'gauge', 'chart'] as Ico3DName[])[i]} size={42} loop="bob" d={i * 0.4} /></Plinth>
            <span style={tag(24)}>{n}</span>
          </div>
        </Card>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- T20: points only, three equal cards, each leading to the next */
const CW20 = 330, GAP20 = 60, H20 = 236
const T20: Fig = (p) => {
  const { s, lit } = useBuild(p)
  return (
    <div style={{ position: 'relative', width: 1110, height: H20 }}>
      {texts(p).map((n, i) => (
        <Card key={n} dk={`t20-card${i + 1}`} x={i * (CW20 + GAP20)} y={0} w={CW20} h={H20} on={s(i + 1)} lit={lit === i + 1}>
          <div style={{ ...box(0, 0, CW20, H20), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26 }}>
            <Plinth size={104}><Ico3D name={(['gauge', 'target', 'policy'] as Ico3DName[])[i]} size={78} loop="bob" d={i * 0.4} /></Plinth>
            <span style={tag(18)}>{n}</span>
          </div>
        </Card>
      ))}
      {[0, 1].map((i) => <Wire key={i} pts={[[CW20 + i * (CW20 + GAP20) + 9, H20 / 2], [(i + 1) * (CW20 + GAP20) - 7, H20 / 2]]} on={s(i + 2)} />)}
    </div>
  )
}

export const figures: Record<string, Fig> = { T03, T08, T14, T20 }
