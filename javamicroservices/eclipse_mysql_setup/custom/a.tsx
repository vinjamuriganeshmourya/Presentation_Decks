import type { CSSProperties, ReactNode } from 'react'
import { colors } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { EASE, Frame, MarkTile, Panel, Plinth, Show, Token, Wire, keyframes, tag, useHeld, type Pt } from '@/engine/figkit'
import springMark from '../images/spring.svg'
import mysqlMark from '../images/mysql.svg'

/*
 * JAVA MICROSERVICES SESSION 1 · the two one-off figures the tutorial parts (`tu-*`) do not cover.
 * Standing corrections 13-20: 3D icons and official marks on white plinth tiles, >= 20 px padding, orthogonal wires
 * from the same constants as the boxes, flow dots after the build, one lit part at a time from the engine's `litAt`.
 * Loops are transform / opacity on HTML elements only. Held (?still): the full final state, nothing lit, nothing
 * moving. Every word is a TR word for that slide. Class prefix `j1a-`.
 *
 *   J_T11Persist  TR 11 "Two panels: memory (data lost on restart) and database (data kept)": the memory rows vanish
 *                 on every restart and fill again, the database rows stay
 *   J_T21Deps     TR 21 (second frame): pom.xml wired to its three dependencies, and Alt+F5 as keycaps
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K = keyframes('j1a')
const KF: string[] = []

function loop(name: string, period: number, frames: string) {
  const cls = `j1a-${name}`
  KF.push(`@keyframes ${cls} { ${frames} }\n.${cls} { animation: ${cls} ${period}s cubic-bezier(0.45,0,0.55,1) infinite; }`)
  return cls
}

function useBuild(p: Record<string, unknown>) {
  const cnt = Number(p.steps ?? 1)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  const lit = held || p.litAt === undefined ? -1 : Number(p.litAt) - 1
  return { cnt, step, held, lit, s: (n: number) => step >= n }
}

const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })

/* ------------------------------------------------------------------ J_T11Persist */

const P11 = { W: 600, H: 340, PW: 260, PH: 300, LX: 20, RX: 320, Y: 20, ROWS: 4 }
const P11_T = 6
/* memory rows: written one by one (to 25%), kept (to 58%), wiped by the restart (58-64%), empty until the loop starts
   again; the restart arrow turns at 54-68%; the database rows never move, its tick answers the restart */
const MEM = Array.from({ length: P11.ROWS }, (_, i) =>
  loop(`mem${i}`, P11_T, `0%, ${4 + i * 5}% { opacity: 0; transform: translateX(-10px) } ${10 + i * 5}%, 58% { opacity: 1; transform: none } 64%, 100% { opacity: 0; transform: scale(0.94) }`),
)
const SPIN = loop('spin', P11_T, '0%, 54% { transform: rotate(0deg) } 68%, 100% { transform: rotate(360deg) }')
const KEPT = loop('kept', P11_T, '0%, 58% { transform: scale(1) } 64% { transform: scale(1.2) } 72%, 100% { transform: scale(1) }')

function Rows({ cls, live, k }: { cls?: string[]; live: boolean; k: string }) {
  return (
    <>
      {Array.from({ length: P11.ROWS }, (_, i) => (
        <div key={i} data-k={`${k}-row${i + 1}`} style={box(20, 100 + i * 48, P11.PW - 40, 38)}>
          <div className={live && cls ? cls[i] : undefined} style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '0 12px', borderRadius: 10, background: '#F4F7FD', boxShadow: 'inset 0 0 0 1.5px #DCE5F5' }}>
            <Ico3D name="user" size={24} loop="bob" d={i * 0.3} />
            <span aria-hidden style={{ flex: 1, height: 8, borderRadius: 99, background: 'linear-gradient(90deg, #C9D8FB 0%, #E3ECFD 100%)' }} />
          </div>
        </div>
      ))}
    </>
  )
}

function Head({ icon, label, k, children }: { icon: Ico3DName; label: string; k: string; children: ReactNode }) {
  return (
    <div data-k={k} style={{ ...box(20, 20, P11.PW - 40, 56), display: 'flex', alignItems: 'center', gap: 12 }}>
      <Plinth size={56}><Ico3D name={icon} size={40} loop="bob" /></Plinth>
      <span style={tag(18, colors.brandDeep)}>{label}</span>
      <span style={{ flex: 1 }} />
      {children}
    </div>
  )
}

const J_T11Persist: Fig = (p) => {
  const { s, held } = useBuild(p)
  const live = !held
  return (
    <Frame w={P11.W} h={P11.H}>
      <Panel x={P11.LX} y={P11.Y} w={P11.PW} h={P11.PH} on={s(1)} radius={20}>
        <Head icon="chip" label="Memory" k="t11-memory">
          <span data-k="t11-restart" className={live ? SPIN : undefined} style={{ display: 'grid' }}><Ico3D name="refresh" size={34} loop="none" /></span>
        </Head>
        <Rows cls={MEM} live={live} k="t11-mem" />
      </Panel>
      <Panel x={P11.RX} y={P11.Y} w={P11.PW} h={P11.PH} on={s(2)} radius={20} delay={120}>
        <Head icon="database" label="Database" k="t11-database">
          <span data-k="t11-kept" className={live ? KEPT : undefined} style={{ display: 'grid' }}><Ico3D name="check" size={30} loop="none" /></span>
        </Head>
        <Rows live={false} k="t11-db" />
      </Panel>
    </Frame>
  )
}

/* ------------------------------------------------------------------ J_T21Deps */

const D = { W: 600, H: 350, PX: 84, PY: 150, PS: 72, BUS: 214, CX: 290, CW: 290, CH: 66, CY: [52, 150, 248] as const }
const D_WIRES: Pt[][] = D.CY.map((y) => (y === D.PY ? [[D.PX + D.PS / 2 + 10, y], [D.CX - 8, y]] : [[D.PX + D.PS / 2 + 10, D.PY], [D.BUS, D.PY], [D.BUS, y], [D.CX - 8, y]]))
const D_RIDES = D_WIRES.map((pts, i) => K.ride(`dep${i}`, pts, 0.2 + i * 0.5, 1.6 + i * 0.5, 3.6))
const DEPS: { label: string; mark: string }[] = [
  { label: 'Spring Web', mark: springMark },
  { label: 'Spring Data JPA', mark: springMark },
  { label: 'MySQL Driver', mark: mysqlMark },
]
/* which cards each lit point lights: point 1 Spring Web, point 2 Spring Data JPA and MySQL Driver, point 3 the keys */
const D_LIT: number[][] = [[0], [1, 2], []]
const KEYDIP = loop('keydip', 1.6, '0%, 55%, 100% { transform: translateY(0) } 18%, 38% { transform: translateY(3px) }')

function Keycap({ k, press }: { k: string; press: boolean }) {
  return (
    <span className={press ? KEYDIP : undefined} style={{ display: 'grid', placeItems: 'center', minWidth: 54, height: 48, padding: '0 14px', borderRadius: 10, fontFamily: "'DM Sans', system-ui, sans-serif", fontWeight: 700, fontSize: 18, color: colors.ink, background: 'linear-gradient(180deg, #FFFFFF 0%, #EEF2F8 100%)', boxShadow: 'inset 0 0 0 1.5px #C5D2E8, 0 4px 0 #B7C6DF, 0 8px 12px -6px rgba(16,32,58,0.4)' }}>{k}</span>
  )
}

const J_T21Deps: Fig = (p) => {
  const { s, lit, held } = useBuild(p)
  const instant = useInstant()
  const on = (i: number) => lit >= 0 && D_LIT[lit]?.includes(i)
  const keysLit = lit === 2
  return (
    <Frame w={D.W} h={D.H}>
      {D_WIRES.map((pts, i) => <Wire key={i} pts={pts} on={s(1)} lit={on(i)} delay={i * 120} />)}
      {D_RIDES.map((c, i) => <Token key={c} cls={c} on={s(1) && !held} tone={on(i) ? colors.accent : colors.brand} />)}
      <div data-k="t21-pom" style={{ ...box(D.PX - 70, D.PY - D.PS / 2, 140, D.PS + 34), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 3 }}>
        <Plinth size={D.PS}><Ico3D name="doc" size={52} loop="bob" /></Plinth>
        <span style={tag(16)}>pom.xml</span>
      </div>
      {DEPS.map((d, i) => (
        <Panel key={i} x={D.CX} y={D.CY[i] - D.CH / 2} w={D.CW} h={D.CH} on={s(1)} lit={on(i)} radius={16} delay={200 + i * 140}>
          <div data-k={`t21-dep${i + 1}`} style={{ position: 'absolute', inset: '0 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
            <MarkTile src={d.mark} size={44} lit={on(i)} />
            <span style={{ ...tag(17, on(i) ? colors.brandDark : colors.ink), transition: instant ? 'none' : `color 420ms ${EASE}` }}>{d.label}</span>
          </div>
        </Panel>
      ))}
      <Show on={s(2)} style={{ ...box(D.CX, D.H - 56, D.CW, 56), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div data-k="t21-keys" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 12px', borderRadius: 14, boxShadow: keysLit ? `inset 0 0 0 2.5px ${colors.accent}` : 'none', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
          <Keycap k="Alt" press={keysLit && !held} />
          <span style={{ fontFamily: "'DM Sans', system-ui, sans-serif", fontWeight: 700, fontSize: 18, color: colors.muted }}>+</span>
          <Keycap k="F5" press={keysLit && !held} />
        </div>
      </Show>
    </Frame>
  )
}

export const figures: Record<string, Fig> = { J_T11Persist, J_T21Deps }
export const css = [K.css(), ...KF].join('\n')
