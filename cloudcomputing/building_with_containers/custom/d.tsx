import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Loop } from '@/engine/icons3d'
import { Icon, Rich } from '@/engine/icon'
import type { IconRef } from '@/engine/types'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Panel, Wire, Token, keyframes, tag, heading, useHeld, useHot, type Pt } from '@/engine/figkit'
import dockerMark from '../images/tech-docker.svg'
import nodeMark from '../images/tech-nodejs.svg'
import nginxMark from '../images/tech-nginx.svg'
import { NameTag } from './names'

/*
 * SESSION 19 · Building with Containers · builder D: the two code walks and the configuration figures.
 * Built to generate-slides standing corrections 13-18 and cloud course R7-R15: 3D icons on plinth tiles, official marks
 * on white tiles (never moving), >= 20 px equal padding, orthogonal wires computed from the same constants as the
 * boxes, a flow dot on every live wire, the lit item walking after the build (starting on the LAST item). Code is the
 * TR's identifiers, verbatim, in the mono face with ligatures off (rule 40).
 * Loops are transform / opacity on HTML elements only. Held (?still): the full final picture, nothing lit, nothing
 * moving. Class prefix `s19d-`.
 *
 *   slide 25 D_T10  1110 x 345  (lead) the TR's Dockerfile on a code card left; each point pinned beside its band's
 *                               bracket, wired to it, staying once shown (1, 2); blue highlight only (round 9)
 *   slide 26 D_T10B  586 x 380  a heavy Build Stage (source, packages, tools, output) and a light Final Stage; the
 *                               COPY --from step (replica) between them: only the output rides across, source and tools
 *                               bounce off with an orange cross (1)
 *   slide 32 D_T13   526 x 400  one container fed by four levers from outside: env vars (1), volume (2), port (3),
 *                               secret (4), a dot riding each wire in turn
 *   slide 33 D_T14   566 x 380  image with its ENV default, the -e flag, the running container's value slot and its
 *                               app: the ENV default fills the slot (1), -e overrides it and the app reads it through
 *                               getenv (2), nothing set and the app falls back to its coded default (3)
 *   slide 47 D_T21  1110 x 345  (lead) the TR's compose.yaml on a code card left with its depends_on arrow to the db block;
 *                               each block's point(s) pinned beside its bracket, wired, staying (1, 2); blue only (round 9)
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K = keyframes('s19d')
const BLUE = colors.brand
const MONO = fonts.mono
const NOLIG: CSSProperties = { fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0' }

const stepOf = (p: Record<string, unknown>) => Number(p.step ?? 0)
const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })
const mono = (size = 14, color: string = colors.ink): CSSProperties => ({ fontFamily: MONO, ...NOLIG, fontSize: size, fontWeight: 600, lineHeight: 1.2, color, whiteSpace: 'nowrap' })

/** the build: the step, the lit item, held. The walk after the build starts on the LAST item (S18 fix).
 *  `pin`: no own walk; the lit item always matches the lit point (the engine's `pointsLoop` cycles it, as `litAt`) (review round 5: 25 and 47, the code band must follow
 *  the point, never cycle back to the first band while the last point is lit). */
function useBuild(p: Record<string, unknown>, period: number, pin = false) {
  const cnt = Number(p.steps ?? 1)
  const held = useHeld()
  const step = held ? cnt : stepOf(p)
  const cyc = useHot(cnt, stepOf(p), period)
  const raw = pin ? (held ? -1 : Number(p.litAt ?? Math.min(stepOf(p), cnt)) - 1) : cyc
  const hot = pin ? raw : raw >= 0 && stepOf(p) >= cnt ? (raw + cnt - 1) % cnt : raw
  return { step, hot, held, s: (n: number) => step >= n, done: !held && stepOf(p) >= cnt }
}

/** a 3D icon (or an official mark) on its plinth; the TILE is centred on (x, y); its tag under it (or to the right) */
function Node({ x, y, label, icon, mark, size = 52, k = 0.74, on = true, lit = false, loop = 'bob', d = 0, t, w = 120, side = false, tagMono = false, dim = false, delay = 0, z = 3 }: { x: number; y: number; label?: string; icon?: Ico3DName; mark?: string; size?: number; k?: number; on?: boolean; lit?: boolean; loop?: Loop; d?: number; t?: number; w?: number; side?: boolean; tagMono?: boolean; dim?: boolean; delay?: number; z?: number }) {
  const instant = useInstant()
  const tile = mark ? <MarkTile src={mark} size={size} lit={lit} /> : (
    <Plinth size={size} lit={lit}>
      <Ico3D name={icon ?? 'doc'} size={Math.round(size * k)} loop={dim ? 'none' : loop} d={d} t={t} />
    </Plinth>
  )
  const inner = <div style={{ width: size, height: size, flexShrink: 0, display: 'grid', placeItems: 'center', opacity: dim ? 0.45 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>{tile}</div>
  const lab = label ? <span style={tagMono ? mono(14, colors.brandDeep) : tag(14)}>{label}</span> : null
  if (side) {
    return (
      <Show on={on} delay={delay} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, height: size, zIndex: z, display: 'flex', alignItems: 'center', gap: 10 }}>
        {inner}
        {lab}
      </Show>
    )
  }
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x - w / 2, width: w, top: y - size / 2, zIndex: z, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      {inner}
      {lab}
    </Show>
  )
}

/** a small 3D icon riding a `ride` class (an HTML span, transform / opacity only); nothing on held frames */
function Rider({ cls, icon, size = 26, on = true }: { cls: string; icon: Ico3DName; size?: number; on?: boolean }) {
  const held = useHeld()
  if (held || !on) return null
  return (
    <span aria-hidden style={{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, zIndex: 6, pointerEvents: 'none' }}>
      <span className={cls} style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 9, background: '#FFFFFF', boxShadow: '0 0 0 1.5px #D3DEF6, 0 6px 12px -6px rgba(31,64,140,0.6)', opacity: 0 }}>
        <Ico3D name={icon} size={Math.round(size * 0.78)} loop="none" />
      </span>
    </span>
  )
}

/** an orange cross disc (a refused path, rule 51) */
const Cross = ({ size = 24 }: { size?: number }) => (
  <span style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: `inset 0 0 0 2px ${ORANGE}, 0 4px 10px -4px rgba(255,138,61,0.8)` }}>
    <svg viewBox="0 0 20 20" width={size * 0.55} height={size * 0.55} aria-hidden><path d="M5 5 L15 15 M15 5 L5 15" stroke={ORANGE} strokeWidth={3} strokeLinecap="round" /></svg>
  </span>
)

/* ------------------------------------------------------------------ the code card and the point card (T10, T21) */

/** one code token: plain, keyword (bold dark blue), punctuation (muted), a YAML string (teal) */
type Tok = { t: string; c?: string; b?: boolean }
const KW = (t: string): Tok => ({ t, c: colors.brandDark, b: true })
const TX = (t: string): Tok => ({ t })
const PU = (t: string): Tok => ({ t, c: colors.muted })
const ST = (t: string): Tok => ({ t, c: '#0E7A6E' })
/** a code line: its TR line number and its tokens */
type Row = { n: number; t: Tok[] }
type CodeCardSpec = { x: number; y: number; w: number; h: number; top: number; lh: number; fs: number; gutter: number; rows: Row[]; bands: { from: number; to: number }[] }
const LIT_BG = '#E3ECFF'

/** the code card: title row, hairline, one DOM block per line; band i tinted blue while it is the lit one (rule 55),
 *  with its bracket just outside the card's right edge */
function CodeCard({ c, title, lit, shown }: { c: CodeCardSpec; title: ReactNode; lit: number; shown: (i: number) => boolean }) {
  const instant = useInstant()
  const tx = c.x + 20
  return (
    <>
      <Panel x={c.x} y={c.y} w={c.w} h={c.h} radius={16} />
      <div style={{ ...box(tx, c.y + 10, c.w - 40, c.top - 20 - (c.y + 10)), zIndex: 3, display: 'flex', alignItems: 'center', gap: 10 }}>{title}</div>
      <span aria-hidden style={{ ...box(tx, c.top - 10, c.w - 40, 1.5), zIndex: 3, background: '#D3DEF6', borderRadius: 1 }} />
      {c.bands.map((b, i) => {
        const on = lit === i
        const col = on ? BLUE : PALE
        return (
          <div key={i}>
            <span aria-hidden style={{ ...box(tx - 8, c.top + b.from * c.lh, c.w - 24, (b.to - b.from + 1) * c.lh), zIndex: 2, borderRadius: 8, background: on ? LIT_BG : 'rgba(227,236,255,0)', boxShadow: on ? `inset 0 0 0 1.5px ${BLUE}55` : 'inset 0 0 0 1.5px rgba(45,99,251,0)', transition: instant ? 'none' : `background 420ms ${EASE}, box-shadow 420ms ${EASE}` }} />
            <span aria-hidden style={{ ...box(c.x + c.w + 6, c.top + b.from * c.lh, 8, (b.to - b.from + 1) * c.lh), zIndex: 3, borderRight: `2.5px solid ${col}`, borderTop: `2.5px solid ${col}`, borderBottom: `2.5px solid ${col}`, borderRadius: '0 8px 8px 0', opacity: shown(i) ? 1 : 0, transition: instant ? 'none' : `opacity 420ms ${EASE}, border-color 420ms ${EASE}` }} />
          </div>
        )
      })}
      <div style={{ ...box(tx, c.top, c.w - 40, c.rows.length * c.lh), zIndex: 3 }}>
        {c.rows.map((r, i) => (
          <div key={i} style={{ height: c.lh, display: 'flex', alignItems: 'center', fontFamily: MONO, ...NOLIG, fontSize: c.fs, whiteSpace: 'pre' }}>
            <span style={{ width: c.gutter, flexShrink: 0, color: colors.muted, fontWeight: 500, fontSize: c.fs - 1.5 }}>{r.n}</span>
            <span>{r.t.map((tk, j) => <span key={j} style={{ color: tk.c ?? colors.ink, fontWeight: tk.b ? 700 : 500 }}>{tk.t}</span>)}</span>
          </div>
        ))}
      </div>
    </>
  )
}

/** the slide's points, each PINNED beside its own band's bracket and wired to it (review round 9, slides 25 and 47, user
 *  2026-11-30): a band's point(s) appear on its press and STAY for the rest of the slide. The lit band's bracket, wire
 *  and card are full blue, the others pale (blue highlight, never orange, on these two slides only: the user's word).
 *  Each group is centred on its bracket's midpoint, then clamped into the frame and kept clear of the group above;
 *  one elbow per card from the bracket, turning halfway across the gap. */
type Pt8 = { text: string; icon?: string; at?: number }
const isMark = (icon?: string) => !!icon && icon.startsWith('img:')
const PALE = '#B9CCF5'
type Geo = { top: number; ys: number[] }
function PinnedPoints({ c, points, lit, shown, x, w, H }: { c: CodeCardSpec; points: Pt8[]; lit: number; shown: (i: number) => boolean; x: number; w: number; H: number }) {
  const instant = useInstant()
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const [geo, setGeo] = useState<Geo[]>([])
  const bx = c.x + c.w + 6 + 8
  const mx = Math.round((bx + x) / 2)
  const mids = c.bands.map((b) => c.top + ((b.from + b.to + 1) / 2) * c.lh)
  const groups = c.bands.map((_, i) => points.filter((pt, j) => (pt.at ?? j + 1) === i + 1))
  useLayoutEffect(() => {
    let live = true
    const measure = () => {
      if (!live) return
      const M = 16, GAP = 12
      const els = refs.current.slice(0, mids.length)
      const hs = els.map((el) => el?.offsetHeight ?? 0)
      /* centred on the bracket, clamped into the frame; then a group too low for the frame pushes the one above it up,
       * and finally nothing rides over the group above (the wires bend to whatever offset is left) */
      const tops = hs.map((h, i) => Math.max(M, Math.min(H - M - h, mids[i] - h / 2)))
      for (let i = tops.length - 2; i >= 0; i--) tops[i] = Math.max(M, Math.min(tops[i], tops[i + 1] - GAP - hs[i]))
      for (let i = 1; i < tops.length; i++) tops[i] = Math.max(tops[i], tops[i - 1] + hs[i - 1] + GAP)
      const g = els.map((el, i) => {
        const top = Math.round(tops[i])
        const ys = el ? Array.from(el.children).map((ch) => Math.round(top + (ch as HTMLElement).offsetTop + (ch as HTMLElement).offsetHeight / 2)) : []
        return { top, ys }
      })
      setGeo((prev) => (JSON.stringify(prev) === JSON.stringify(g) ? prev : g))
    }
    measure()
    document.fonts?.ready.then(measure)
    return () => { live = false }
  })
  return (
    <>
      {groups.map((g, i) => {
        const on = shown(i)
        const hot = lit === i
        const mid = mids[i]
        const top = geo[i]?.top ?? mid - 36
        const ys = geo[i]?.ys?.length ? geo[i].ys : [mid]
        return (
          <div key={i}>
            <div style={{ position: 'absolute', inset: 0, zIndex: 4, pointerEvents: 'none' }}>
              {ys.map((y, j) => (
                <Wire key={j} pts={Math.abs(y - mid) < 2 ? [[bx, mid], [x, mid]] : [[bx, mid], [mx, mid], [mx, y], [x, y]]} on={on} color={hot ? BLUE : PALE} head={8} width={2.2} delay={250} />
              ))}
            </div>
            <div ref={(el) => { refs.current[i] = el }} aria-hidden={!on} style={{ ...box(x, top, w, 0), height: 'auto', zIndex: 6, display: 'flex', flexDirection: 'column', gap: 8, opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(8px)', pointerEvents: 'none', transition: instant ? 'none' : `opacity 520ms ${EASE} ${on ? 650 : 0}ms, transform 520ms ${EASE} ${on ? 650 : 0}ms` }}>
              {g.map((pt, j) => (
                <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 12, borderRadius: 16, padding: '10px 14px', background: hot ? 'linear-gradient(180deg, #F4F8FF 0%, #E3ECFD 100%)' : '#FFFFFF', boxShadow: hot ? `inset 0 0 0 2px ${BLUE}, 0 12px 24px -14px ${BLUE}` : `inset 0 0 0 1.5px ${PALE}, 0 10px 20px -16px rgba(31,64,140,0.5)`, transition: instant ? 'none' : `box-shadow 420ms ${EASE}, background 420ms ${EASE}` }}>
                  <span aria-hidden style={{ display: 'grid', placeItems: 'center', width: 38, height: 38, flexShrink: 0, borderRadius: 11, background: isMark(pt.icon) ? colors.white : colors.brand, color: colors.white, boxShadow: isMark(pt.icon) ? `inset 0 0 0 2px ${colors.brand}` : 'none' }}>
                    <Icon name={pt.icon as IconRef} size={18} />
                  </span>
                  <span style={{ minWidth: 0, fontSize: 18, lineHeight: 1.375, color: colors.ink }}><Rich text={pt.text} /></span>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </>
  )
}
/* ================================================================== slide 25 · D_T10 · the Dockerfile, each point beside its lines */

/*
 * 1110 x 345, a `lead` figure. Review round 9 (user 2026-11-30): the right-side picture (layer stacks, COPY --from) is
 * removed; only the code card and the points remain.
 * Left: the TR's Dockerfile, lines 1-7 on one line each (14 px, 30 px rows from y 76) on a card x 20..536,
 * y 20..306. Bands: lines 1-4 (rows 0-3) and lines 6-7 (rows 5-6), each tinted blue while lit, its bracket outside the card.
 * Right, x 600..1090: each band's point centred on its bracket, wired to it, appearing on its press and staying.
 * Press 1: lines 1-4 tint, their bracket, point 1. Press 2: lines 6-7, their bracket, point 2 (point 1 stays).
 * Then the lit step follows the engine's `litAt` (pointsLoop): band, bracket, wire and card turn full blue together.
 * Held: both points up, nothing lit.
 */
const L = { W: 1110, H: 345, PER: 4 }
const A_CODE: CodeCardSpec = {
  x: 20, y: 20, w: 516, h: 286, top: 76, lh: 30, fs: 14, gutter: 30,
  rows: [
    { n: 1, t: [KW('FROM'), TX(' node:24-alpine '), KW('AS'), TX(' build')] },
    { n: 2, t: [KW('WORKDIR'), TX(' /app')] },
    { n: 3, t: [KW('COPY'), TX(' . .')] },
    { n: 4, t: [KW('RUN'), TX(' npm install && npm run build')] },
    { n: 5, t: [] },
    { n: 6, t: [KW('FROM'), TX(' nginx:alpine')] },
    { n: 7, t: [KW('COPY'), TX(' --from=build /app/dist /usr/share/nginx/html')] },
  ],
  bands: [{ from: 0, to: 3 }, { from: 5, to: 6 }],
}

const D_T10: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 2 }, L.PER * 1000, true)
  const c = A_CODE
  return (
    <Frame w={L.W} h={L.H}>
      <CodeCard c={c} lit={hot} shown={(i) => s(i + 1)} title={<><MarkTile src={dockerMark} size={28} /><span style={{ ...heading(16), whiteSpace: 'nowrap' }}>Dockerfile</span></>} />
      <PinnedPoints c={c} points={(p.points as Pt8[]) ?? []} lit={hot} shown={(i) => s(i + 1)} x={600} w={490} H={L.H} />
    </Frame>
  )
}
/* ================================================================== slide 26 · D_T10B · build stage → final stage */

/*
 * 586 x 380. Build Stage card x 20..250, y 30..350 (heavy: the Node.js mark and four tiles: Source, Packages, Tools,
 * Output, 2 x 2 at x 85 / 185, y 150 / 262). Final Stage card x 386..566, y 150..350 (light: the NGINX mark and one
 * Output tile at (476, 280)). Between them on y 262 the COPY --from step: the replica tile at (318, 262), wires from the
 * build card's edge into it and from it to the final card's edge. The press draws the copy (1). Loop (4.8 s): a tools
 * chip and then a source chip ride to the copy step and bounce back under an orange cross; then the output chip rides
 * through into the final stage.
 */
const B = { W: 586, H: 380, BX: 20, BY: 30, BW: 230, BH: 320, FX: 386, FY: 150, FW: 180, FH: 200, CY: 262, RX: 318, RT: 52, PER: 4.8 }
const B_W1: Pt[] = [[B.BX + B.BW, B.CY], [B.RX - B.RT / 2, B.CY]]
const B_W2: Pt[] = [[B.RX + B.RT / 2, B.CY], [B.FX, B.CY]]
const B_OUT = K.ride('t10b-out', [[185, B.CY], [B.FX + 30, B.CY], [B.FX + 30, 280], [476 - 40, 280]], 3.0, 4.3, B.PER, 0.8)
const bounceCss = (name: string, x0: number, x1: number, t0: number, t1: number) => {
  const P = (t: number) => `${((t / B.PER) * 100).toFixed(2)}%`
  const mid = (t0 + t1) / 2
  return `@keyframes s19d-${name} { 0%, ${P(t0)} { transform: translate(${x0}px, ${B.CY}px) scale(0.7); opacity: 0 } ${P(t0 + 0.12)} { opacity: 1 } ${P(mid)} { transform: translate(${x1}px, ${B.CY}px) scale(1); opacity: 1 } ${P(mid + 0.18)} { transform: translate(${x1 - 14}px, ${B.CY}px) scale(1); opacity: 1 } ${P(t1)} { transform: translate(${x0 + 30}px, ${B.CY}px) scale(0.8); opacity: 0 } 100% { transform: translate(${x0 + 30}px, ${B.CY}px) scale(0.8); opacity: 0 } }
.s19d-${name} { animation: s19d-${name} ${B.PER}s ease-in-out infinite; }`
}
const crossCss = (name: string, t0: number, t1: number) => {
  const P = (t: number) => `${((t / B.PER) * 100).toFixed(2)}%`
  return `@keyframes s19d-${name} { 0%, ${P(t0)} { opacity: 0; transform: scale(0.6) } ${P(t0 + 0.15)} { opacity: 1; transform: scale(1.1) } ${P(t0 + 0.3)}, ${P(t1)} { opacity: 1; transform: scale(1) } ${P(t1 + 0.2)}, 100% { opacity: 0; transform: scale(0.8) } }
.s19d-${name} { animation: s19d-${name} ${B.PER}s ease-out infinite; }`
}
const B_HIT = B.RX - B.RT / 2 - 16
const B_CSS = [bounceCss('t10b-tool', 200, B_HIT, 0.1, 1.5), bounceCss('t10b-src', 200, B_HIT, 1.5, 2.9), crossCss('t10b-x1', 0.75, 1.2), crossCss('t10b-x2', 2.15, 2.6)].join('\n')

function Bouncer({ cls, icon }: { cls: string; icon: Ico3DName }) {
  const held = useHeld()
  if (held) return null
  return (
    <span aria-hidden style={{ position: 'absolute', left: -13, top: -13, width: 26, height: 26, zIndex: 6, pointerEvents: 'none' }}>
      <span className={cls} style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, borderRadius: 9, background: '#FFFFFF', boxShadow: '0 0 0 1.5px #D3DEF6, 0 6px 12px -6px rgba(31,64,140,0.6)', opacity: 0 }}>
        <Ico3D name={icon} size={20} loop="none" />
      </span>
    </span>
  )
}

const D_T10B: Fig = (p) => {
  const { hot, s, held, done } = useBuild({ ...p, steps: p.steps ?? 1 }, 2400)
  const lit = hot === 0
  const live = done || (!held && s(1))
  const cardTitle = (mark: string, t: string) => (
    <div style={{ position: 'absolute', left: 20, right: 20, top: 20, height: 40, display: 'flex', alignItems: 'center', gap: 10 }}>
      <MarkTile src={mark} size={40} />
      <span style={{ ...heading(16), whiteSpace: 'nowrap' }}>{t}</span>
    </div>
  )
  return (
    <Frame w={B.W} h={B.H}>
      <Panel x={B.BX} y={B.BY} w={B.BW} h={B.BH} radius={18}>{cardTitle(nodeMark, 'Build Stage')}</Panel>
      <Node x={85} y={150} icon="code" label="Source" loop="bob" />
      <Node x={185} y={150} icon="package" label="Packages" loop="float" d={0.4} />
      <Node x={85} y={262} icon="gear" label="Tools" loop="spin" t={9} />
      <Node x={185} y={262} icon="folder" label="Output" loop="bob" d={0.8} />

      <Panel x={B.FX} y={B.FY} w={B.FW} h={B.FH} radius={18}>{cardTitle(nginxMark, 'Final Stage')}</Panel>
      <Node x={476} y={280} icon="folder" label="Output" loop="bob" d={0.2} on={s(1)} delay={500} />

      <Wire pts={B_W1} on={s(1)} head={0} />
      <Wire pts={B_W2} on={s(1)} head={10} delay={300} />
      <Node x={B.RX} y={B.CY} icon="replica" label="COPY --from" tagMono size={B.RT} lit={lit} on={s(1)} loop="pulse" />

      {live && (
        <>
          <Bouncer cls="s19d-t10b-tool" icon="gear" />
          <Bouncer cls="s19d-t10b-src" icon="code" />
          <span aria-hidden className="s19d-t10b-x1" style={{ ...box(B.RX - 12, B.CY - 52 - 12, 24, 24), zIndex: 7, opacity: 0 }}><Cross /></span>
          <span aria-hidden className="s19d-t10b-x2" style={{ ...box(B.RX - 12, B.CY - 52 - 12, 24, 24), zIndex: 7, opacity: 0 }}><Cross /></span>
          <Rider cls={B_OUT} icon="folder" />
        </>
      )}
    </Frame>
  )
}

/* ================================================================== slide 32 · D_T13 · four configuration levers */

/*
 * 526 x 400. The container card x 188..338, y 125..275 (the container icon and its tag). Four lever tiles outside it, each with its tag: env vars (70, 80), volume (70, 320), port (456, 80), secret
 * (456, 320). Each wire leaves the tile's inner edge, runs level, then turns into the card's top or bottom edge
 * (x 225 or 301). Press n brings lever n and its wire; after the build a dot rides each wire in turn (4.8 s).
 */
const C = { W: 526, H: 400, CX: 188, CY: 125, CW: 150, CH: 150, TS: 52, PER: 4.8 }
const C_LEV: { x: number; y: number; icon: Ico3DName; label: string; loop: Loop; wire: Pt[] }[] = [
  { x: 70, y: 80, icon: 'toggle', label: 'Env Vars', loop: 'pulse', wire: [[96, 80], [225, 80], [225, C.CY]] },
  { x: 70, y: 320, icon: 'database', label: 'Volume', loop: 'bob', wire: [[96, 320], [225, 320], [225, C.CY + C.CH]] },
  { x: 456, y: 80, icon: 'router', label: 'Port', loop: 'float', wire: [[430, 80], [301, 80], [301, C.CY]] },
  { x: 456, y: 320, icon: 'key', label: 'Secret', loop: 'swing', wire: [[430, 320], [301, 320], [301, C.CY + C.CH]] },
]
const C_RIDE = C_LEV.map((l, i) => {
  const pts = l.wire
  const [a, b] = pts.slice(-2)
  const back: Pt = [b[0], b[1] + (b[1] > a[1] ? -8 : 8)]
  return K.ride(`t13-${i}`, [...pts.slice(0, -1), back], i * 1.2 + 0.05, i * 1.2 + 1.05, C.PER)
})

const D_T13: Fig = (p) => {
  const { hot, s, done } = useBuild({ ...p, steps: p.steps ?? 4 }, 1800)
  return (
    <Frame w={C.W} h={C.H}>
      <Panel x={C.CX} y={C.CY} w={C.CW} h={C.CH} radius={20} />
      <Show on style={{ ...box(C.CX, C.CY, C.CW, C.CH), zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Plinth size={72}><Ico3D name="container" size={54} loop="bob" /></Plinth>
        <span style={tag(15)}>Container</span>
      </Show>
      {C_LEV.map((l, i) => (
        <div key={l.label}>
          <Wire pts={l.wire} on={s(i + 1)} lit={hot === i} head={10} />
          <Node x={l.x} y={l.y} icon={l.icon} label={l.label} loop={l.loop} d={i * 0.4} lit={hot === i} on={s(i + 1)} size={C.TS} />
          <Token cls={C_RIDE[i]} on={done} />
        </div>
      ))}
    </Frame>
  )
}


/* ================================================================== slide 31 · D_T13W · the four levers, named in the drawing (review 2026-12-11) */

/*
 * 1080 x 380, a lead slide: as D_T13, spread out, each lever's name in a pill on its outer side. Container card
 * x 465..615, y 115..265; levers at x 330 (left) / 750 (right), y 70 (top) / 310 (bottom); wires level from the tile's
 * inner edge, then into the card's top or bottom edge at x 502 / 578. Presses in the points' order: environment
 * variables, volumes, port mapping, secrets handling.
 */
const CW13 = { CX: 465, CY: 115, CW: 150, CH: 150, TS: 52, LX: 330, RX: 750, TY: 70, BY: 310, IN_L: 502, IN_R: 578, PER: 4.8 }
const CW13_LEV: { x: number; y: number; icon: Ico3DName; name: string; loop: Loop; wire: Pt[]; side: 'left' | 'right' }[] = [
  { x: CW13.LX, y: CW13.TY, icon: 'toggle', name: 'Environment Variables', loop: 'pulse', side: 'left', wire: [[CW13.LX + 26, CW13.TY], [CW13.IN_L, CW13.TY], [CW13.IN_L, CW13.CY]] },
  { x: CW13.LX, y: CW13.BY, icon: 'database', name: 'Volumes', loop: 'bob', side: 'left', wire: [[CW13.LX + 26, CW13.BY], [CW13.IN_L, CW13.BY], [CW13.IN_L, CW13.CY + CW13.CH]] },
  { x: CW13.RX, y: CW13.TY, icon: 'router', name: 'Port Mapping', loop: 'float', side: 'right', wire: [[CW13.RX - 26, CW13.TY], [CW13.IN_R, CW13.TY], [CW13.IN_R, CW13.CY]] },
  { x: CW13.RX, y: CW13.BY, icon: 'key', name: 'Secrets Handling', loop: 'swing', side: 'right', wire: [[CW13.RX - 26, CW13.BY], [CW13.IN_R, CW13.BY], [CW13.IN_R, CW13.CY + CW13.CH]] },
]
const CW13_RIDE = CW13_LEV.map((l, i) => {
  const pts = l.wire
  const [a, b] = pts.slice(-2)
  const back: Pt = [b[0], b[1] + (b[1] > a[1] ? -8 : 8)]
  return K.ride(`t13w-${i}`, [...pts.slice(0, -1), back], i * 1.2 + 0.05, i * 1.2 + 1.05, CW13.PER)
})

const D_T13W: Fig = (p) => {
  const { hot, s, done } = useBuild({ ...p, steps: p.steps ?? 4 }, 1800)
  return (
    <Frame w={1080} h={380}>
      <Panel x={CW13.CX} y={CW13.CY} w={CW13.CW} h={CW13.CH} radius={20} />
      <Show on style={{ ...box(CW13.CX, CW13.CY, CW13.CW, CW13.CH), zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Plinth size={72}><Ico3D name="container" size={54} loop="bob" /></Plinth>
        <span style={tag(15)}>Container</span>
      </Show>
      {CW13_LEV.map((l, i) => (
        <div key={l.name}>
          <Wire pts={l.wire} on={s(i + 1)} lit={hot === i} head={10} />
          <Node x={l.x} y={l.y} icon={l.icon} loop={l.loop} d={i * 0.4} lit={hot === i} on={s(i + 1)} size={CW13.TS} />
          <NameTag x={l.side === 'left' ? l.x - CW13.TS / 2 - 16 : l.x + CW13.TS / 2 + 16} y={l.y} align={l.side === 'left' ? 'right' : 'left'} text={l.name} on={s(i + 1)} lit={hot === i} />
          <Token cls={CW13_RIDE[i]} on={done} />
        </div>
      ))}
    </Frame>
  )
}

/* ================================================================== slide 33 · D_T14 · the -e flag over the ENV default */

/*
 * 566 x 380. Image card x 20..190, y 116..276 (the image icon + `Image`, the ENV default tile at (105, 206)). The `-e`
 * flag tile at (260, 52), its tag under it. Container card x 326..546, y 96..360: header (container icon +
 * `Container`, left), the value slot at (490, 206), the app tile at (490, 300) with `getenv` from the slot down into it,
 * the app's coded default (refresh) at (400, 300), left of the app.
 * Wires: ENV default → slot (level at y 206); -e → slot (right along y 52, down at x 490, clear of the header text);
 * slot → app (down at x 490).
 * The slot shows what the app gets: the ENV default (doc, press 1), the injected -e value (toggle, press 2, the ENV wire
 * fading as it is overridden), nothing (press 3: both sources dashed, the app's own default lit). After the build the
 * walk replays the three cases, a dot riding the live source's wire and on into the app.
 */
const E = { W: 566, H: 380, IX: 20, IY: 116, IW: 170, IH: 160, CX: 326, CY: 96, CW: 220, CH: 264, SX: 490, SY: 206, SS: 56, EX: 260, EY: 52, AX: 490, AY: 300, FX: 400, PER: 2.4 }
const E_ENV: Pt[] = [[105 + 26, E.SY], [E.SX - E.SS / 2, E.SY]]
const E_E: Pt[] = [[E.EX + 26, E.EY], [E.SX, E.EY], [E.SX, E.SY - E.SS / 2]]
const E_GET: Pt[] = [[E.AX, E.SY + E.SS / 2], [E.AX, E.AY - 26]]
const E_RIDE_ENV = K.ride('t14-env', [E_ENV[0], [E_ENV[1][0] - 8, E.SY]], 0.05, 0.9, E.PER)
const E_RIDE_E = K.ride('t14-e', [...E_E.slice(0, -1), [E.SX, E.SY - E.SS / 2 - 8]], 0.05, 0.9, E.PER)
const E_RIDE_GET = K.ride('t14-get', [E_GET[0], [E.AX, E.AY - 34]], 1.1, 1.7, E.PER)

function Slot({ show }: { show: 'doc' | 'toggle' | 'empty' | 'none' }) {
  const instant = useInstant()
  const f = (v: boolean): CSSProperties => ({ gridArea: '1 / 1', opacity: v ? 1 : 0, transform: v ? 'none' : 'scale(0.8)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 420ms ${EASE}` })
  return (
    <div style={{ ...box(E.SX - E.SS / 2, E.SY - E.SS / 2, E.SS, E.SS), zIndex: 3, display: 'grid', placeItems: 'center', borderRadius: 16, background: '#F5F8FF', boxShadow: `inset 0 0 0 1.5px ${show === 'empty' ? ORANGE : '#B9CEFB'}`, transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
      <div style={f(show === 'doc')}><Ico3D name="doc" size={38} loop="none" /></div>
      <div style={f(show === 'toggle')}><Ico3D name="toggle" size={38} loop="none" /></div>
      <div style={{ ...f(show === 'empty'), ...tag(13, ORANGE) }}>Unset</div>
    </div>
  )
}

const D_T14: Fig = (p) => {
  const { hot, s, held } = useBuild({ ...p, steps: p.steps ?? 3 }, E.PER * 1000)
  /* which case the slot shows: the walk's case while building or looping, the injected value on the held frame */
  const scen = held ? 1 : hot >= 0 ? hot : s(2) ? 1 : s(1) ? 0 : -1
  const slot = scen === 0 ? 'doc' : scen === 1 ? 'toggle' : scen === 2 ? 'empty' : 'none'
  const live = !held
  return (
    <Frame w={E.W} h={E.H}>
      {/* the image and its ENV default */}
      <Panel x={E.IX} y={E.IY} w={E.IW} h={E.IH} radius={18}>
        <div style={{ position: 'absolute', left: 20, top: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Ico3D name="image" size={28} loop="none" />
          <span style={{ ...heading(15), whiteSpace: 'nowrap' }}>Image</span>
        </div>
      </Panel>
      <Node x={105} y={E.SY} icon="doc" label="ENV Default" lit={hot === 0} on={s(1)} dim={scen === 1 || scen === 2} />
      {/* wires above the cards (a Wire's own svg sits under a Panel) */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 4, pointerEvents: 'none' }}>
      <Wire pts={E_ENV} on={s(1)} lit={hot === 0} head={10} dash={scen === 2 ? '6 6' : undefined} opacity={scen === 1 || scen === 2 ? 0.4 : 1} />

      {/* the -e flag */}
      <Node x={E.EX} y={E.EY} icon="toggle" label="-e" tagMono w={60} lit={hot === 1} on={s(2)} loop="pulse" dim={scen === 2} />
      <Wire pts={E_E} on={s(2)} lit={hot === 1} head={10} dash={scen === 2 ? '6 6' : undefined} opacity={scen === 2 ? 0.4 : 1} />
      <Wire pts={E_GET} on={s(2)} lit={hot === 1} head={9} dash={scen === 2 ? '6 6' : undefined} opacity={scen === 2 ? 0.4 : 1} />
      </div>

      {/* the running container: value slot, app, the app's coded default */}
      <Panel x={E.CX} y={E.CY} w={E.CW} h={E.CH} radius={18}>
        <div style={{ position: 'absolute', left: 20, top: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Ico3D name="container" size={28} loop="none" />
          <span style={{ ...heading(15), whiteSpace: 'nowrap' }}>Container</span>
        </div>
      </Panel>
      <Slot show={slot} />
      <Show on={s(2)} style={{ position: 'absolute', right: E.W - (E.AX - 10), top: (E.SY + E.SS / 2 + E.AY - 26) / 2 - 9, zIndex: 3 }}>
        <span style={mono(13, colors.brandDeep)}>getenv</span>
      </Show>
      <Node x={E.AX} y={E.AY} icon="code" label="App" lit={hot === 1} on={s(2)} w={70} />
      <Node x={E.FX} y={E.AY} icon="refresh" label="Default" lit={hot === 2} on={s(3)} loop={scen === 2 ? 'spin' : 'none'} t={4} w={70} />

      {live && scen === 0 && <Token cls={E_RIDE_ENV} />}
      {live && scen === 1 && <Token cls={E_RIDE_E} />}
      {live && (scen === 0 || scen === 1) && s(2) && <Token cls={E_RIDE_GET} />}
    </Frame>
  )
}

/* ================================================================== slide 47 · D_T21 · the compose file, each point beside its block */

/*
 * 1110 x 345, a `lead` figure. Review round 9 (user 2026-11-30): the right-side picture (web/db cards, ports,
 * Dockerfile, postgres:16, DB_PASSWORD key) is removed; only the code card and the points remain.
 * Left: the TR's compose.yaml, lines 1-11 (13.5 px, 22 px rows from y 74) on a card x 20..450, y 20..336.
 * Bands: web = lines 2-7 (rows 1-6), db = lines 8-11 (rows 7-10). The TR's own arrow: from the end of line 6
 * `depends_on:` round to the `db:` key on line 8 (blue while web is lit, pale otherwise).
 * Right, x 520..1090: each band's point(s) centred on its bracket, wired to it, appearing on its press and staying
 * (db's two points stack, one wire into each).
 * Press 1: lines 2-7, the depends_on arrow, point 1. Press 2: lines 8-11, points 2 and 3 (point 1 stays).
 * Then the lit step follows the engine's `litAt`: band, bracket, wires and cards turn full blue together.
 * Held: everything up, nothing lit.
 */
const Q = { W: 1110, H: 345, PER: 4 }
const D_CODE: CodeCardSpec = {
  x: 20, y: 20, w: 430, h: 316, top: 74, lh: 22, fs: 13.5, gutter: 28,
  rows: [
    { n: 1, t: [KW('services'), PU(':')] },
    { n: 2, t: [PU('  '), KW('web'), PU(':')] },
    { n: 3, t: [PU('    '), KW('build'), PU(':'), TX(' .')] },
    { n: 4, t: [PU('    '), KW('ports'), PU(':')] },
    { n: 5, t: [PU('      - '), ST('"80:5000"')] },
    { n: 6, t: [PU('    '), KW('depends_on'), PU(':')] },
    { n: 7, t: [PU('      - '), TX('db')] },
    { n: 8, t: [PU('  '), KW('db'), PU(':')] },
    { n: 9, t: [PU('    '), KW('image'), PU(':'), TX(' postgres:16')] },
    { n: 10, t: [PU('    '), KW('environment'), PU(':')] },
    { n: 11, t: [PU('      - '), TX('POSTGRES_PASSWORD=${DB_PASSWORD}')] },
  ],
  bands: [{ from: 1, to: 6 }, { from: 7, to: 10 }],
}
const CH = D_CODE.fs * 0.65   // the mono face advance, measured
const rowY = (r: number) => D_CODE.top + r * D_CODE.lh + D_CODE.lh / 2
const TX0 = D_CODE.x + 20 + D_CODE.gutter
const Q_DEP: Pt[] = [[TX0 + 15 * CH + 8, rowY(5)], [TX0 + 15 * CH + 32, rowY(5)], [TX0 + 15 * CH + 32, rowY(7)], [TX0 + 5 * CH + 10, rowY(7)]]
const Q_R_DEP = K.ride('t21-dep', [...Q_DEP.slice(0, -1), [Q_DEP[3][0] + 8, rowY(7)]], 0.2, 1.8, Q.PER)

const D_T21: Fig = (p) => {
  const { hot, s, held, done } = useBuild({ ...p, steps: p.steps ?? 2 }, Q.PER * 1000, true)
  const live = done && !held
  const c = D_CODE
  return (
    <Frame w={Q.W} h={Q.H}>
      <CodeCard c={c} lit={hot} shown={(i) => s(i + 1)} title={<><MarkTile src={dockerMark} size={28} /><span style={{ ...mono(16, colors.ink), fontWeight: 700 }}>compose.yaml</span></>} />
      {/* the TR's arrow: depends_on → the db block */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 4, pointerEvents: 'none' }}>
        <Wire pts={Q_DEP} on={s(1)} color={hot === 0 || hot < 0 ? BLUE : PALE} head={8} width={2.4} delay={300} />
        <Token cls={Q_R_DEP} on={live && hot === 0} />
      </div>
      <PinnedPoints c={c} points={(p.points as Pt8[]) ?? []} lit={hot} shown={(i) => s(i + 1)} x={520} w={570} H={Q.H} />
    </Frame>
  )
}
export const figures: Record<string, Fig> = { D_T10, D_T10B, D_T13, D_T13W, D_T14, D_T21 }
export const css = [K.css(), B_CSS].join('\n')
