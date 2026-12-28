import type { CSSProperties, ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame as RawFrame, Show, Plinth, MarkTile, tag, useHeld, keyframes, type Pt } from '@/engine/figkit'

import eclipse from '../images/eclipse.svg'
import workbench from '../images/mysql-workbench.png'
import postman from '../images/postman.svg'
import mysql from '../images/mysql.svg'
import spring from '../images/spring.svg'
/** Service Discovery with Eureka (kit from Service Communication with Feign): the pieces the figure files share. Coordinates are the Frame's; lit = the engine's `litAt`. */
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
export const K = keyframes('j5')
const KF: string[] = []
/** a quiet loop on an HTML element (transform / opacity only) */
export function loop(name: string, period: number, frames: string, ease = 'cubic-bezier(0.45,0,0.55,1)') {
  const cls = `j5-${name}`
  KF.push(`@keyframes ${cls} { ${frames} }\n.${cls} { animation: ${cls} ${period}s ${ease} infinite; }`)
  return `${cls} j5-a`
}
export const kitCss = () => `${K.css()}\n${KF.join('\n')}
.cc-still .j5-a, .deck-thumb .j5-a { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .j5-a { animation: none !important; } }`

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

/* ---- Session 3: code windows, grids, trees. Sizes are plain pixels; no 95 % scale here */
export const MK: Record<string, string> = { eclipse, workbench, postman, mysql, spring }
/** the figure's own space, exactly w x h, centred in its stage */
export const Area = ({ w, h, children }: { w: number; h: number; children: ReactNode }) => <RawFrame w={w} h={h}>{children}</RawFrame>
const KW = new Set('public private protected final class interface extends implements return this super void new import package static CREATE DATABASE USE TABLE PRIMARY KEY AUTO_INCREMENT NOT NULL INSERT INTO VALUES SELECT FROM'.split(' '))
const TY = new Set('Integer String int long double Long boolean BIGINT INT VARCHAR DOUBLE'.split(' '))
const SY = { kw: '#1F5FD6', ty: '#8A3FD1', str: '#15803D', num: '#B42318', ann: '#0F766E', com: '#6B7A90', plain: '#22324A' }
/** one line of code, coloured; the text is never changed */
export function hl(t: string, lang = 'java'): ReactNode {
  if (lang === 'text') return t
  if (lang === 'xml') {
    if (/^\s*<!--/.test(t)) return <span style={{ color: SY.com }}>{t}</span>
    return t.split(/(<[^>]*>)/).filter(Boolean).map((q, i) => <span key={i} style={{ color: q[0] === '<' ? SY.kw : /^\s*$/.test(q) ? undefined : SY.str }}>{q}</span>)
  }
  if (/^\s*\/\//.test(t)) return <span style={{ color: SY.com }}>{t}</span>
  if (lang === 'props' && t[0] === '#') return <span style={{ color: SY.com }}>{t}</span>
  if (lang === 'props') { const i = t.indexOf('='); return <><span style={{ color: SY.kw }}>{t.slice(0, i)}</span>=<span style={{ color: SY.str }}>{t.slice(i + 1)}</span></> }
  const out: ReactNode[] = [], re = /("(?:[^"\\]|\\.)*"|'[^']*')|(@[A-Za-z]+)|(\b\d+(?:\.\d+)?L?\b)|([A-Za-z_]\w*)|([^"'@\w]+|.)/g
  let m: RegExpExecArray | null, k = 0
  while ((m = re.exec(t))) out.push(<span key={k++} style={{ color: m[1] ? SY.str : m[2] ? SY.ann : m[3] ? SY.num : m[4] && KW.has(m[4]) ? SY.kw : m[4] && TY.has(m[4]) ? SY.ty : SY.plain }}>{m[0]}</span>)
  return out
}
export const TONE: Record<string, [string, string]> = { blue: ['#E4EDFF', '#1F4FD8'], green: ['#E6F6EC', '#15803D'], purple: ['#F1EAFF', '#7C3AED'], warm: ['#FFF0E2', '#C2560C'], red: ['#FDECEC', '#B4232A'] }
export const rowOf = (size: number) => Math.round(size * 1.47)
/** a code window's height: title 32, 8 px above and below the rows */
export const codeH = (n: number, size = 14) => 48 + n * rowOf(size)
/** a window: the app's mark, its name, the three glyphs */
export function Box({ x, y, w, h, title, mark = 'eclipse', icon, on = true, children, dk, delay = 0, bar = '', z = 3 }: { x: number; y: number; w: number; h: number; title: string; mark?: string; icon?: Ico3DName; on?: boolean; children?: ReactNode; dk?: string; delay?: number; bar?: string; z?: number }) {
  return (
    <Show on={on} delay={delay} style={{ ...box(x, y, w, h), zIndex: z }}>
      <div data-k={dk} style={{ position: 'absolute', inset: 0, borderRadius: 13, background: '#FFFFFF', boxShadow: '0 0 0 1.5px #D3DEF6, 0 16px 28px -20px rgba(16,32,58,0.55)', overflow: 'hidden' }}>
        <div style={{ height: 32, display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', background: bar || 'linear-gradient(180deg,#F7F9FD,#EAF0FB)', borderBottom: '1px solid #DCE5F5' }}>
          {icon ? <Ico3D name={icon} size={20} loop="none" /> : <img src={MK[mark]} alt="" style={{ width: 17, height: 17, objectFit: 'contain' }} />}
          <span style={{ ...tag(14, '#40536E') }}>{title}</span>
          {title.length * 8 + 76 < w && <span style={{ marginLeft: 'auto', display: 'flex', gap: 5 }}>{[0, 1, 2].map((i) => <i key={i} style={{ width: 7, height: 7, borderRadius: 9, background: '#B9C9EC' }} />)}</span>}
        </div>
        {children}
      </div>
    </Show>
  )
}
export type Pane = { title: string; mark?: string; lang?: string; lines: string[]; start?: number; size?: number; w?: number; marks?: Record<string, string>; bands?: { a: number; b: number; label?: string; tone: string }[]; /** a ring round a piece of a line: [the piece, 'red' | 'orange'] */ rings?: Record<string, [string, string]>; /** numbered markers after a line (a callout or an edit) */ nums?: Record<string, number[]>; /** row height, when the lines need more air than the type size gives */ rh?: number }
/** a numbered marker, the same disc on the code and in the table that explains it */
export const Num = ({ n, dk, style }: { n: number; dk?: string; style?: CSSProperties }) => <span data-k={dk} style={{ ...tag(13, '#FFFFFF'), width: 22, height: 22, borderRadius: 99, background: BLUE, display: 'inline-grid', placeItems: 'center', flexShrink: 0, ...style }}>{n}</span>
function Ringed({ t, lang, ring, dk }: { t: string; lang?: string; ring: [string, string]; dk?: string }) {
  const i = t.indexOf(ring[0]), c = ring[1] === 'red' ? RED : ORANGE
  return <>{hl(t.slice(0, i), lang)}<span data-k={dk} style={{ position: 'relative' }}><span aria-hidden className={BLINK} style={{ position: 'absolute', inset: '-4px -2px', borderRadius: 8, boxShadow: `0 0 0 2.5px ${c}` }} />{hl(ring[0], lang)}</span>{hl(t.slice(i + ring[0].length), lang)}</>
}
/** a code window: real line numbers from `start`; `marks` tint single lines, `bands` tint a run and name it at its right */
export function Code({ x, y, w, h, pane, on = true, dk, delay = 0 }: { x: number; y: number; w: number; h?: number; pane: Pane; on?: boolean; dk?: string; delay?: number }) {
  const size = pane.size ?? 14, rh = pane.rh ?? rowOf(size)
  return (
    <Box x={x} y={y} w={w} h={h ?? 48 + pane.lines.length * rh} title={pane.title} mark={pane.mark} on={on} dk={dk} delay={delay}>
      <div style={{ padding: '8px 0', fontFamily: MONO, fontSize: size, fontVariantLigatures: 'none' }}>
        {pane.lines.map((t, i) => {
          const b = pane.bands?.find((q) => i >= q.a && i <= q.b), tn = TONE[pane.marks?.[i] ?? b?.tone ?? '']
          return (
            <div key={i} data-k={dk && `${dk}-line${i + 1}`} style={{ position: 'relative', display: 'flex', alignItems: 'center', height: rh, background: tn?.[0], boxShadow: tn ? `inset 3px 0 0 ${tn[1]}` : undefined }}>
              <span style={{ width: 36, flexShrink: 0, textAlign: 'right', paddingRight: 12, boxSizing: 'border-box', color: '#8595AD', fontSize: size * 0.82 }}>{i + (pane.start ?? 1)}</span>
              <span style={{ whiteSpace: 'pre' }}>{pane.rings?.[i] ? <Ringed t={t} lang={pane.lang} ring={pane.rings[i]} dk={dk && `${dk}-ring${i + 1}`} /> : hl(t, pane.lang)}</span>
              {pane.nums?.[i]?.map((q) => <Num key={q} n={q} dk={dk && `${dk}-number${q}`} style={{ marginLeft: 10 }} />)}
              {b?.label && i === b.a && <span style={{ ...tag(13, TONE[b.tone][1]), position: 'absolute', right: 10, top: 1, background: '#FFFFFF', borderRadius: 99, padding: '2px 10px', boxShadow: `inset 0 0 0 1.5px ${TONE[b.tone][1]}66` }}>{b.label}</span>}
            </div>
          )
        })}
      </div>
    </Box>
  )
}
/** a result grid or a table's rows; rows arrive with `on` */
export function Grid({ x, y, w, title, mark = 'mysql', cols, rows, size = 14, rh = 28, keyCol, weights, on = true, dk, delay = 0, empty = 0 }: { x: number; y: number; w: number; title?: string; mark?: string; cols: string[]; rows: (string | number)[][]; size?: number; rh?: number; keyCol?: number; weights?: number[]; on?: boolean; dk?: string; delay?: number; empty?: number }) {
  const g = (weights ?? cols.map(() => 1)).map((v) => `${v}fr`).join(' '), all = [...rows, ...Array.from({ length: empty }, () => cols.map(() => ''))]
  const cell = { padding: '0 10px', display: 'flex', alignItems: 'center', gap: 6, borderRight: '1px solid #E4EAF5', whiteSpace: 'nowrap' } as CSSProperties
  const body = (
    <div style={{ fontFamily: MONO, fontSize: size, color: colors.ink, padding: title ? '8px 0' : 0 }}>
      <div style={{ display: 'grid', gridTemplateColumns: g, height: rh, background: '#EDF2FB', fontWeight: 700 }}>{cols.map((c, i) => <div key={i} style={cell}>{keyCol === i && <Ico3D name="key" size={16} loop="swing" />}{c}</div>)}</div>
      {all.map((r, i) => <div key={i} data-k={dk && `${dk}-row${i + 1}`} style={{ display: 'grid', gridTemplateColumns: g, height: rh, borderTop: '1px solid #EDF1F8', boxSizing: 'border-box' }}>{r.map((c, j) => <div key={j} style={cell}>{c}</div>)}</div>)}
    </div>
  )
  const h = (title ? 48 : 0) + rh * (all.length + 1)
  return title ? <Box x={x} y={y} w={w} h={h} title={title} mark={mark} on={on} dk={dk} delay={delay}>{body}</Box>
    : <Show on={on} delay={delay} style={{ ...box(x, y, w, h), zIndex: 3 }}><div data-k={dk} style={{ borderRadius: 10, overflow: 'hidden', background: '#FFF', boxShadow: '0 0 0 1.5px #D3DEF6' }}>{body}</div></Show>
}
export type TreeRow = { name: string; depth?: number; kind: 'project' | 'package' | 'java' | 'props'; ok?: boolean; /** a label at the row's right: [word, tone] */ tag?: [string, string]; /** the row is deleted: struck out */ strike?: boolean }
const TK: Record<string, Ico3DName> = { project: 'folder', package: 'package', java: 'code', props: 'wrench' }
/** the TR's Project Structure: folders, packages, classes; `ok` ticks or crosses a row */
export function Tree({ x, y, w, title = 'Project Structure', rows, rh = 30, on = true, dk, size = 15 }: { x: number; y: number; w: number; title?: string; rows: TreeRow[]; rh?: number; on?: boolean; dk: string; size?: number }) {
  return (
    <Box x={x} y={y} w={w} h={48 + rh * rows.length} title={title} on={on} dk={dk}>
      <div style={{ padding: 8 }}>
        {rows.map((r, i) => (
          <div key={i} data-k={`${dk}-row${i + 1}`} style={{ height: rh, display: 'flex', alignItems: 'center', gap: 9, padding: `0 10px 0 ${8 + (r.depth ?? 0) * 24}px`, borderRadius: 8, boxSizing: 'border-box', background: r.strike ? '#FDECEC' : r.tag ? TONE[r.tag[1]][0] : r.ok === undefined ? undefined : r.ok ? '#EAF7EF' : '#FDECEC' }}>
            <Ico3D name={TK[r.kind]} size={22} loop="none" /><span style={{ fontFamily: MONO, fontSize: size, fontWeight: r.kind === 'java' || r.kind === 'props' ? 500 : 600, color: r.strike ? '#B4232A' : colors.ink, textDecoration: r.strike ? 'line-through' : undefined, textDecorationThickness: 2, whiteSpace: 'nowrap' }}>{r.name}</span>
            {r.tag && <span style={{ ...tag(13, '#FFFFFF'), marginLeft: 'auto', background: TONE[r.tag[1]][1], borderRadius: 99, padding: '4px 11px' }}>{r.tag[0]}</span>}
            {r.ok !== undefined && <span className={PULSE} style={{ marginLeft: 'auto', display: 'grid' }}><Ico3D name={r.ok ? 'check' : 'cross'} size={22} loop="none" /></span>}
          </div>
        ))}
      </div>
    </Box>
  )
}
/** wrapped text inside a figure */
export const Txt = ({ x, y, w, children, size = 15, color = colors.body, align = 'center', on = true, z = 5 }: { x: number; y: number; w: number; children: ReactNode; size?: number; color?: string; align?: 'left' | 'center'; on?: boolean; z?: number }) => (
  <Show on={on} style={{ position: 'absolute', left: x, top: y, width: w, zIndex: z }}><div style={{ ...tag(size, color), fontWeight: 500, whiteSpace: 'normal', lineHeight: 1.35, textAlign: align }}>{children}</div></Show>
)
/** a pale or blue card for text and icons */
export const Card = ({ x, y, w, h, on = true, tone = 'white', lit = false, children, dk, delay = 0, z = 3 }: { x: number; y: number; w: number; h: number; on?: boolean; tone?: 'white' | 'blue' | 'grey' | 'bad' | 'warm'; lit?: boolean; children?: ReactNode; dk?: string; delay?: number; z?: number }) => {
  const c = { white: ['linear-gradient(180deg,#FFFFFF,#F1F5FF)', '#C4D5FA'], blue: [BLUE, BLUE], grey: ['#ECEFF5', '#D5DCE8'], bad: ['linear-gradient(180deg,#FFFFFF,#FFE3E5)', RED], warm: ['linear-gradient(180deg,#FFFFFF,#FFF1E4)', '#FFC08F'] }[tone]
  return <Show on={on} delay={delay} style={{ ...box(x, y, w, h), zIndex: z }}><div data-k={dk} style={{ position: 'absolute', inset: 0, borderRadius: 16, background: c[0], boxShadow: lit ? `0 0 0 2.5px ${BLUE}, 0 16px 26px -14px ${BLUE}` : `0 0 0 1.5px ${c[1]}, 0 14px 24px -18px rgba(31,64,140,0.6)`, transition: `box-shadow 420ms ${EASE}` }} />{children}</Show>
}
