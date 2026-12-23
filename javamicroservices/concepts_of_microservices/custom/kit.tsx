import type { CSSProperties, ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame as RawFrame, Show, Plinth, MarkTile, tag, useHeld, keyframes, type Pt } from '@/engine/figkit'

/** Java session 2 (kit from Cloud Monitoring & Observability): the pieces both figure files share. Coordinates are the Frame's; lit = the engine's `litAt`. */
export type Fig = (p: Record<string, unknown>) => ReactNode
export const BLUE = colors.brand
/** the figure at 95 %, so every edge keeps at least 20 px of the stage's padding (correction 17) */
export const Frame = ({ w, h, children }: { w: number; h: number; children: ReactNode }) => (
  <RawFrame w={w * 0.95} h={h * 0.95}><div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transform: 'scale(0.95)', transformOrigin: '0 0' }}>{children}</div></RawFrame>
)
/** a pale tray: several sources that share one arrow */
export const Tray = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => <div style={{ ...box(x, y, w, h), borderRadius: 14, background: '#EDF3FF', boxShadow: 'inset 0 0 0 1.5px #D3DEF6', zIndex: 1 }} />
export const GREEN = '#22A95B'
export const RED = '#E5484D'
export const SOFT = '#DCE6FB'
export const MONO = fonts.mono
export const K = keyframes('j2')
const KF: string[] = []
/** a quiet loop on an HTML element (transform / opacity only) */
export function loop(name: string, period: number, frames: string, ease = 'cubic-bezier(0.45,0,0.55,1)') {
  const cls = `j2-${name}`
  KF.push(`@keyframes ${cls} { ${frames} }\n.${cls} { animation: ${cls} ${period}s ${ease} infinite; }`)
  return `${cls} j2-a`
}
export const kitCss = () => `${K.css()}\n${KF.join('\n')}
.cc-still .j2-a, .deck-thumb .j2-a { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .j2-a { animation: none !important; } }`

export function useBuild(p: Record<string, unknown>) {
  const cnt = Number(p.steps ?? 1)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  const lit = held || p.litAt === undefined ? 0 : Number(p.litAt)
  return { held, lit, s: (n: number) => step >= n, live: !held && step >= cnt }
}
export const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })
/** draws children above the panels */
export const Over = ({ children, z = 5 }: { children: ReactNode; z?: number }) => <div style={{ position: 'absolute', inset: 0, zIndex: z, pointerEvents: 'none' }}>{children}</div>

export type NodeP = { x: number; y: number; label?: string; icon?: Ico3DName; mark?: string; size?: number; on?: boolean; lit?: boolean; lp?: Loop; d?: number; w?: number; ts?: number; side?: boolean; dim?: boolean; dk?: string; warm?: boolean; delay?: number }
/** an icon or official mark on its plinth, centred on (x, y), its tag under or beside it */
export function Node({ x, y, label, icon, mark, size = 54, on = true, lit = false, lp = 'bob', d = 0, w = 130, ts = 15, side, dim, dk, warm, delay }: NodeP) {
  const instant = useInstant()
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: side ? x - size / 2 : x - w / 2, top: y - size / 2, ...(side ? { height: size } : { width: w }), zIndex: 4, display: 'flex', flexDirection: side ? 'row' : 'column', alignItems: 'center', gap: side ? 12 : 7 }}>
      <div data-k={dk} style={{ width: size, height: size, flexShrink: 0, opacity: dim ? 0.42 : 1, transition: instant ? 'none' : `opacity 420ms ${EASE}` }}>
        {mark ? <MarkTile src={mark} size={size} lit={lit} /> : <Plinth size={size} lit={lit} warm={warm}><Ico3D name={icon ?? 'doc'} size={Math.round(size * 0.74)} loop={lp} d={d} /></Plinth>}
      </div>
      {label && <span style={{ ...tag(ts), opacity: dim ? 0.5 : 1 }}>{label}</span>}
    </Show>
  )
}
export const Tag = ({ x, y, w, children, size = 15, color, align = 'center', on = true, z = 4 }: { x: number; y: number; w: number; children: ReactNode; size?: number; color?: string; align?: 'left' | 'center' | 'right'; on?: boolean; z?: number }) => (
  <Show on={on} style={{ position: 'absolute', left: x, top: y, width: w, zIndex: z }}><div style={{ ...tag(size, color), textAlign: align }}>{children}</div></Show>
)
/** a smooth path through points */
export function smooth(p: Pt[], k = 0.18) {
  let d = `M ${p[0][0]} ${p[0][1]}`
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)]
    d += ` C ${b[0] + (c[0] - a[0]) * k} ${b[1] + (c[1] - a[1]) * k} ${c[0] - (e[0] - b[0]) * k} ${c[1] - (e[1] - b[1]) * k} ${c[0]} ${c[1]}`
  }
  return d
}
/** a graph line that draws itself; coordinates are the parent's */
export function Curve({ pts, on = true, color = BLUE, width = 3.5, dash, fillTo, straight = false, delay = 0, z = 4 }: { pts: Pt[]; on?: boolean; color?: string; width?: number; dash?: string; fillTo?: number; straight?: boolean; delay?: number; z?: number }) {
  const instant = useInstant()
  const d = straight ? 'M ' + pts.map((p) => p.join(' ')).join(' L ') : smooth(pts)
  const t = instant ? 'none' : `opacity 520ms ${EASE} ${on ? delay : 0}ms, stroke 420ms ${EASE}, stroke-dashoffset 1100ms ${EASE} ${on ? delay : 0}ms`
  return (
    <svg aria-hidden width={1} height={1} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none', zIndex: z }}>
      {fillTo !== undefined && <path d={`${d} L ${pts[pts.length - 1][0]} ${fillTo} L ${pts[0][0]} ${fillTo} Z`} fill={color} style={{ opacity: on ? 0.1 : 0, transition: t }} />}
      <path d={d} pathLength={dash ? undefined : 1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash ?? 1} strokeDashoffset={dash || on ? 0 : 1} style={{ opacity: on ? 1 : 0, transition: t }} />
    </svg>
  )
}
/** two graph axes */
export const Axes = ({ x, y, w, h, on = true }: { x: number; y: number; w: number; h: number; on?: boolean }) => <Curve straight pts={[[x, y], [x, y + h], [x + w, y + h]]} color="#9DB0D6" width={2} on={on} z={3} />
export const Dot = ({ x, y, r = 6, color = BLUE, on = true, delay = 0, z = 6, dk }: { x: number; y: number; r?: number; color?: string; on?: boolean; delay?: number; z?: number; dk?: string }) => {
  const instant = useInstant()
  return <span data-k={dk} style={{ ...box(x - r, y - r, 2 * r, 2 * r), borderRadius: 99, background: color, boxShadow: '0 0 0 3px #FFFFFF, 0 4px 8px -3px rgba(31,64,140,0.6)', zIndex: z, opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(-8px)', transition: instant ? 'none' : `opacity 420ms ${EASE} ${on ? delay : 0}ms, transform 420ms ${EASE} ${on ? delay : 0}ms, background 420ms ${EASE}` }} />
}
/** grey lines standing for text the slide does not name */
export const Lines = ({ x, y, ws, gap = 14, color = SOFT, h = 7, hot = -1 }: { x: number; y: number; ws: number[]; gap?: number; color?: string; h?: number; hot?: number }) => (
  <>{ws.map((w, i) => <span key={i} style={{ ...box(x, y + i * gap, w, h), borderRadius: 9, background: i === hot ? ORANGE : color, transition: `background 420ms ${EASE}` }} />)}</>
)
/** a console window: a title bar with a mark and a name, a body */
export function Win({ x, y, w, h, mark, name, on = true, lit = false, children, dk, bar = 46 }: { x: number; y: number; w: number; h: number; mark?: string; name?: string; on?: boolean; lit?: boolean; children?: ReactNode; dk?: string; bar?: number }) {
  const instant = useInstant()
  return (
    <Show on={on} style={{ ...box(x, y, w, h), zIndex: 2 }}>
      <div data-k={dk} style={{ position: 'absolute', inset: 0, borderRadius: 16, background: '#FFFFFF', boxShadow: lit ? `0 0 0 2.5px ${ORANGE}, 0 14px 26px -16px rgba(255,138,61,0.7)` : '0 0 0 1.5px #D3DEF6, 0 14px 26px -18px rgba(31,64,140,0.5)', overflow: 'hidden', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        <div style={{ height: bar, background: 'linear-gradient(180deg,#F4F8FF,#E6EEFF)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px' }}>
          {mark && <img src={mark} alt="" style={{ width: 28, height: 28, objectFit: 'contain' }} />}
          {name && <span style={tag(16)}>{name}</span>}
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 5 }}>{[0, 1, 2].map((i) => <i key={i} style={{ width: 7, height: 7, borderRadius: 9, background: '#B9C9EC' }} />)}</span>
        </div>
      </div>
      {children}
    </Show>
  )
}
/** an inner widget of a window */
export function Widget({ x, y, w, h, on = true, lit = false, children, dk, tint = '#F7FAFF' }: { x: number; y: number; w: number; h: number; on?: boolean; lit?: boolean; children?: ReactNode; dk?: string; tint?: string }) {
  const instant = useInstant()
  return (
    <Show on={on} style={{ ...box(x, y, w, h), zIndex: 3 }}>
      <div data-k={dk} style={{ position: 'absolute', inset: 0, borderRadius: 12, background: tint, boxShadow: lit ? `inset 0 0 0 2.5px ${ORANGE}` : 'inset 0 0 0 1.5px #DCE6FA', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }} />
      {children}
    </Show>
  )
}
/** a graph strip that scrolls for ever: `pts` spans one period of width `w` and starts and ends at the same height */
const SCROLL = loop('scroll', 6, '0% { transform: translateX(0) } 100% { transform: translateX(-50%) }', 'linear')
export function Scroll({ x, y, w, h, pts, color = BLUE, live, width = 3.5, z = 4 }: { x: number; y: number; w: number; h: number; pts: Pt[]; color?: string; live: boolean; width?: number; z?: number }) {
  const all = [...pts, ...pts.slice(1).map(([a, b]) => [a + w, b] as Pt), ...pts.slice(1, 3).map(([a, b]) => [a + 2 * w, b] as Pt)]
  return (
    <div style={{ ...box(x, y, w, h), overflow: 'hidden', zIndex: z }}>
      <svg aria-hidden className={live ? SCROLL : undefined} width={w * 2} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d={smooth(all)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" style={{ transition: `stroke 420ms ${EASE}` }} />
      </svg>
    </div>
  )
}
export const PULSE = loop('pulse', 1.6, '0%,100% { transform: scale(1) } 50% { transform: scale(1.12) }')
export const BLINK = loop('blink', 1.4, '0%,100% { opacity: 1 } 50% { opacity: 0.3 }')
export const RING = loop('ring', 1.2, '0%,60%,100% { transform: rotate(0) } 10%,30%,50% { transform: rotate(-11deg) } 20%,40% { transform: rotate(11deg) }')

/* ---- this deck's own vocabulary: one icon per module and service, the same on every slide */
export const MOD: Record<string, Ico3DName> = { Product: 'package', Order: 'cart', Payment: 'coin', User: 'user' }
export const MODS = ['Product', 'Order', 'Payment', 'User']
/** a mono chip: a port, a file type, a request */
export const Chip = ({ x, y, w, children, on = true, dk, size = 15, h = 28, solid = false, z = 5 }: { x: number; y: number; w: number; children: ReactNode; on?: boolean; dk?: string; size?: number; h?: number; solid?: boolean; z?: number }) => (
  <Show on={on} style={{ ...box(x, y, w, h), zIndex: z }}>
    <div data-k={dk} style={{ height: h, borderRadius: 9, display: 'grid', placeItems: 'center', background: solid ? BLUE : '#E9F0FF', boxShadow: solid ? 'none' : 'inset 0 0 0 1.5px #C9D9FB' }}>
      <span style={{ fontFamily: MONO, fontWeight: 600, fontSize: size, lineHeight: 1, color: solid ? '#FFFFFF' : colors.brandDark, whiteSpace: 'nowrap' }}>{children}</span>
    </div>
  </Show>
)
/** one module: its icon over its name, on a white cell */
export function Cell({ x, y, w, h, name, size = 50, ts = 15, on = true, state = 'plain', dk, icon, delay = 0, lp = 'bob' }: { x: number; y: number; w: number; h: number; name: string; size?: number; ts?: number; on?: boolean; state?: 'plain' | 'hot' | 'dim' | 'bad' | 'busy'; dk?: string; icon?: Ico3DName; delay?: number; lp?: Loop }) {
  const instant = useInstant()
  const rim = { plain: '#D3DEF6', hot: ORANGE, dim: '#DDE3EE', bad: RED, busy: BLUE }[state]
  const bg = { plain: 'linear-gradient(180deg,#FFFFFF,#F3F7FF)', hot: 'linear-gradient(180deg,#FFFFFF,#FFF1E6)', dim: '#EEF1F6', bad: 'linear-gradient(180deg,#FFFFFF,#FFE3E5)', busy: 'linear-gradient(180deg,#FFFFFF,#DCE8FF)' }[state]
  return (
    <Show on={on} delay={delay} style={{ ...box(x, y, w, h), zIndex: 3 }}>
      <div data-k={dk} style={{ position: 'absolute', inset: 0, borderRadius: 14, background: bg, boxShadow: `inset 0 0 0 ${state === 'plain' || state === 'dim' ? 1.5 : 2.5}px ${rim}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, transition: instant ? 'none' : `background 420ms ${EASE}, box-shadow 420ms ${EASE}` }}>
        <span style={{ display: 'grid', opacity: state === 'dim' ? 0.4 : 1, filter: state === 'dim' ? 'grayscale(1)' : 'none' }}><Ico3D name={icon ?? MOD[name]} size={size} loop={state === 'dim' ? 'none' : lp} /></span>
        <span style={tag(ts, state === 'dim' ? '#8592AC' : undefined)}>{name}</span>
      </div>
    </Show>
  )
}
/** the one application: a blue-headed box that holds everything */
export function App({ x, y, w, h, name = 'Store Application', on = true, bad = false, dk, head = 44, children }: { x: number; y: number; w: number; h: number; name?: string; on?: boolean; bad?: boolean; dk?: string; head?: number; children?: ReactNode }) {
  const instant = useInstant()
  const c = bad ? RED : BLUE
  return (
    <Show on={on} style={{ ...box(x, y, w, h), zIndex: 2 }}>
      <div data-k={dk} style={{ position: 'absolute', inset: 0, borderRadius: 18, background: '#F4F8FF', boxShadow: `0 0 0 2.5px ${c}, 0 18px 30px -20px rgba(31,64,140,0.6)`, overflow: 'hidden', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        <div style={{ height: head, background: c, display: 'flex', alignItems: 'center', padding: '0 18px', transition: instant ? 'none' : `background 420ms ${EASE}` }}><span style={tag(17, '#FFFFFF')}>{name}</span></div>
      </div>
      {children}
    </Show>
  )
}
/** a service: its own box, its icon, its name, room for a chip under it */
export function Service({ x, y, w, h, name, icon, on = true, size = 60, ts = 16, bad = false, dk, chip, chipW = 74, delay = 0, foot = 0, lp }: { x: number; y: number; w: number; h: number; name: string; icon: Ico3DName; on?: boolean; size?: number; ts?: number; bad?: boolean; dk?: string; chip?: string; chipW?: number; delay?: number; foot?: number; lp?: Loop }) {
  const instant = useInstant()
  return (
    <Show on={on} delay={delay} style={{ ...box(x, y, w, h), zIndex: 3 }}>
      <div data-k={dk} style={{ position: 'absolute', inset: 0, borderRadius: 18, background: bad ? 'linear-gradient(180deg,#FFFFFF,#FFE3E5)' : 'linear-gradient(180deg,#FFFFFF,#EEF3FF)', boxShadow: `0 0 0 2px ${bad ? RED : '#A9C2F7'}, 0 16px 26px -18px rgba(31,64,140,0.6)`, transition: instant ? 'none' : `box-shadow 420ms ${EASE}, background 420ms ${EASE}` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: foot, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
        <Plinth size={size}><Ico3D name={icon} size={Math.round(size * 0.76)} loop={lp ?? 'bob'} /></Plinth>
        <span style={tag(ts)}>{name}</span>
        {chip && <span style={{ width: chipW, height: 28, borderRadius: 9, display: 'grid', placeItems: 'center', background: '#E9F0FF', boxShadow: 'inset 0 0 0 1.5px #C9D9FB', fontFamily: MONO, fontWeight: 600, fontSize: 15, color: colors.brandDark }}>{chip}</span>}
      </div>
    </Show>
  )
}
/** a round red cross or green tick laid on a line or a corner */
export const Mark = ({ x, y, ok = false, size = 40, on = true, dk, pulse = false }: { x: number; y: number; ok?: boolean; size?: number; on?: boolean; dk?: string; pulse?: boolean }) => (
  <Show on={on} style={{ ...box(x - size / 2, y - size / 2, size, size), zIndex: 8 }}><span data-k={dk} className={pulse ? PULSE : undefined} style={{ display: 'grid' }}><Ico3D name={ok ? 'check' : 'cross'} size={size} loop="none" /></span></Show>
)
