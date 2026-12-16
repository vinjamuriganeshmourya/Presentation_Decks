import type { CSSProperties, ReactNode } from 'react'
import { colors } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Panel, Wire, Token, keyframes, tag, useHeld, type Pt } from '@/engine/figkit'
import dockerMark from '../images/tech-docker.svg'
import gitMark from '../images/tech-git.png'

/*
 * SESSION 23 · SECURITY IN THE PIPELINE (slides 27-32), builder D.
 * Standing corrections 13-20: 3D icons / official marks on white plinth tiles, >= 20 px equal padding, orthogonal wires
 * from the box constants with flow dots after the build, one lit element at a time from the engine's `litAt` on the
 * pointsLoop frames, held (?still) = the full final picture, nothing lit, nothing moving. Every word is a TR word for
 * that slide; code lines are drawn as bars and every secret / CVE number is a blurred pill (nothing invented).
 * Loops are transform / opacity on HTML elements only. Class prefix `s23d-`.
 *
 *   slide 27 D_T15   1100 x 300  Dependency Scan over the package manifest (1) -> Image Scan over the container and its
 *                                base OS (2) -> pass/fail gate; the CVE database wired up into both scans
 *   slide 28 D_T15B  566 x 380   the CVE database and a CVE record card (1); Package Manifest -> Dependency Scan ->
 *                                Build, the scan before the build step (2)
 *   slide 29 D_T15C  566 x 380   Docker Build -> Image Scan -> Gate -> Registry Push (1); a critical finding closes the
 *                                gate, the push greys (2)
 *   slide 31 E_T16   566 x 380   code editor with the matched secret line, the commit into the repository blocked (1);
 *                                the commit history scanned during a pipeline run (2)
 *   slide 32 E_T16B  566 x 380   the flagged lines -> Access Keys / Database Passwords / Certificates (1); the line
 *                                deleted but still in the commit history until the credential is revoked (2)
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K0 = keyframes('s23d')
/** user 2026-12-16: every loop cycle is 2.5 s or less; a longer one is compressed as a whole (delays and ride times scale with it) */
const CAP = 2.4
const cf = (period: number) => (period > CAP ? CAP / period : 1)
/** user 2026-12-16 (round 2): the travelling blue dots keep their original speed, so rides are not capped */
const K = K0
const KF: string[] = []
const BLUE = colors.brand
const GREEN = '#1FA971'

/** a looping class from raw keyframe text (transform / opacity only), off on held frames */
function loop(name: string, period: number, frames: string) {
  const k = cf(period); period *= k
  const cls = `s23d-${name}`
  KF.push(`@keyframes ${cls} { ${frames} }\n.${cls} { animation: ${cls} ${period}s cubic-bezier(0.45,0,0.55,1) infinite; }`)
  return `${cls} s23d-a`
}
const L_BEAM_X = loop('beamx', 2.6, '0% { transform: translateX(0); opacity: 0 } 12% { opacity: 0.9 } 88% { opacity: 0.9 } 100% { transform: translateX(var(--s23d-run, 40px)); opacity: 0 }')
const L_BEAM_Y = loop('beamy', 3.2, '0% { transform: translateY(0); opacity: 0 } 12% { opacity: 0.9 } 88% { opacity: 0.9 } 100% { transform: translateY(var(--s23d-run, 40px)); opacity: 0 }')
const L_FLASH = loop('flash', 3.2, '0%, 55%, 100% { opacity: 0 } 65%, 85% { opacity: 1 }')
const L_PULSE = loop('pulse', 2.4, '0%, 100% { opacity: 0.55 } 50% { opacity: 1 }')
const L_DEL = loop('del', 6, '0%, 30% { opacity: 1 } 40%, 90% { opacity: 0.12 } 100% { opacity: 1 }')
const L_REVOKE = loop('revoke', 6, '0%, 55% { opacity: 0 } 65%, 92% { opacity: 1 } 100% { opacity: 0 }')
const L_LIVE = loop('live', 6, '0%, 55% { opacity: 1 } 65%, 92% { opacity: 0.35 } 100% { opacity: 1 }')
const L_CARD = loop('card', 3.4, '0%, 100% { transform: translateY(0) } 50% { transform: translateY(-4px) }')

const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })

/** a tile (3D icon or official mark) centred on (x, y) with its tag under it, or beside it with `side` */
function Node({ x, y, label, icon, mark, size = 52, on = true, lit = false, lp = 'bob', d = 0, badge, w = 140, side, dim = false, k, children }: { x: number; y: number; label?: string; icon?: Ico3DName; mark?: string; size?: number; on?: boolean; lit?: boolean; lp?: Loop; d?: number; badge?: Badge; w?: number; side?: 'right' | 'above'; dim?: boolean; k?: string; children?: ReactNode }) {
  const instant = useInstant()
  const tile = mark ? <MarkTile src={mark} size={size} lit={lit} /> : (
    <Plinth size={size} lit={lit}><Ico3D name={icon ?? 'doc'} size={Math.round(size * 0.72)} loop={lp} d={d} badge={badge} /></Plinth>
  )
  const fade: CSSProperties = { opacity: dim ? 0.38 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }
  const inner = (
    <div data-k={k} style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center', flexShrink: 0, ...fade }}>
      {tile}
      {children}
    </div>
  )
  if (side === 'right') {
    return (
      <Show on={on} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, height: size, zIndex: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
        {inner}
        {label && <span style={{ ...tag(14), ...fade }}>{label}</span>}
      </Show>
    )
  }
  const T = 18
  return (
    <Show on={on} style={{ position: 'absolute', left: x - w / 2, width: w, top: y - size / 2 - (side === 'above' ? T + 6 : 0), zIndex: 4, display: 'flex', flexDirection: side === 'above' ? 'column-reverse' : 'column', alignItems: 'center', gap: 6 }}>
      {inner}
      {label && <span style={{ ...tag(14), height: T, ...fade }}>{label}</span>}
    </Show>
  )
}

/** a wire drawn over the panels (the kit's Wire sits at z 1, under a Panel's card) */
const W = (p: Parameters<typeof Wire>[0]) => (
  <div aria-hidden style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}><Wire {...p} /></div>
)

/** a white disc holding one icon (a stop, a cross), centred on (x, y) */
function Disc({ x, y, icon, size = 30, on = true, cls, k }: { x: number; y: number; icon: Ico3DName; size?: number; on?: boolean; cls?: string; k?: string }) {
  const instant = useInstant()
  return (
    <span data-k={k} className={cls} style={{ ...box(x - size / 2, y - size / 2, size, size), zIndex: 6, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 12px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', opacity: on ? undefined : 0, transition: instant ? 'none' : `opacity 420ms ${EASE}` }}>
      <Ico3D name={icon} size={Math.round(size * 0.72)} loop="pulse" t={2.4} />
    </span>
  )
}

/** a scan beam sweeping across (x) or down (y) a w x h area; nothing on held frames */
function Beam({ x, y, w, h, dir = 'x', on = true, tone = BLUE }: { x: number; y: number; w: number; h: number; dir?: 'x' | 'y'; on?: boolean; tone?: string }) {
  const held = useHeld()
  if (held || !on) return null
  const bar: CSSProperties = dir === 'x'
    ? { width: 6, height: h, borderRadius: 4, background: `linear-gradient(180deg, ${tone}00, ${tone}, ${tone}00)`, boxShadow: `0 0 12px 2px ${tone}66` }
    : { width: w, height: 6, borderRadius: 4, background: `linear-gradient(90deg, ${tone}00, ${tone}, ${tone}00)`, boxShadow: `0 0 12px 2px ${tone}66` }
  return (
    <div aria-hidden style={{ ...box(x, y, w, h), zIndex: 7, pointerEvents: 'none' }}>
      <div className={dir === 'x' ? L_BEAM_X : L_BEAM_Y} style={{ ...bar, opacity: 0, ['--s23d-run' as string]: `${(dir === 'x' ? w : h) - 6}px` } as CSSProperties} />
    </div>
  )
}

/** a blurred pill standing for a value the slide never shows (a secret, a CVE number) */
const Blur = ({ w, h = 12, tone = '#8FA3C9' }: { w: number; h?: number; tone?: string }) => (
  <span aria-hidden style={{ display: 'inline-block', width: w, height: h, borderRadius: 99, background: tone, filter: 'blur(2.4px)', opacity: 0.85, flexShrink: 0 }} />
)

/* ================================================================== slide 27 D_T15, 1100 x 300 */
/*
 * Panels at y 20..170: A x 20..400 (Package Manifest 110, Dependency Scan 300), B x 450..870 (Container 540 over the
 * Base OS slab, Image Scan 790); A -> B -> Gate (950, 95) -> Pass (1050, 45) / Fail (1050, 145). CVE database (545, 248)
 * wired up into both scanners' panel edges.
 */
const A = { W: 1100, H: 300, Y: 20, PH: 150, AX: 20, AW: 380, BX: 450, BW: 420, CY: 95, GX: 950, EX: 1050, DBX: 545, DBY: 245 }
const A_SCA = 300
const A_SCB = 790
const A_W1: Pt[] = [[A.AX + A.AW, A.CY], [A.BX, A.CY]]
const A_W2: Pt[] = [[A.BX + A.BW, A.CY], [A.GX - 28, A.CY]]
const A_PASS: Pt[] = [[A.GX + 28, A.CY], [1000, A.CY], [1000, 45], [A.EX - 24, 45]]
const A_FAIL: Pt[] = [[A.GX + 28, A.CY], [1000, A.CY], [1000, 145], [A.EX - 24, 145]]
const A_DBA: Pt[] = [[A.DBX - 26, A.DBY], [A_SCA, A.DBY], [A_SCA, A.Y + A.PH]]
const A_DBB: Pt[] = [[A.DBX + 26, A.DBY], [A_SCB, A.DBY], [A_SCB, A.Y + A.PH]]
const A_R = [
  K.ride('t15f', [[110, A.CY], [A.AX + A.AW, A.CY], [A.BX, A.CY], [A.BX + A.BW, A.CY], [A.GX - 28, A.CY]], 0.2, 2.4, 4.8),
  K.ride('t15p', A_PASS, 2.6, 3.4, 4.8),
  K.ride('t15d1', A_DBA, 0.4, 1.6, 4.8),
  K.ride('t15d2', A_DBB, 1.4, 2.6, 4.8),
]

const D_T15: Fig = (p) => {
  const cnt = Number(p.steps ?? 2)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  const s = (n: number) => step >= n
  const hot = held || step >= cnt ? -1 : step - 1
  const done = s(cnt) && !held
  return (
    <Frame w={A.W} h={A.H}>
      {/* A: the dependency checkpoint over the package manifest */}
      <Panel x={A.AX} y={A.Y} w={A.AW} h={A.PH} on={s(1)} lit={hot === 0} />
      <Node k="t15-manifest1" x={110} y={A.CY - 12} icon="doc" label="Package Manifest" on={s(1)} d={0.2} />
      <Beam x={84} y={A.CY - 38} w={52} h={52} on={s(1)} />
      <W pts={[[136, A.CY - 12], [A_SCA - 26, A.CY - 12]]} on={s(1)} head={8} width={2.2} delay={200} />
      <Node k="t15-scan1" x={A_SCA} y={A.CY - 12} icon="scan" label="Dependency Scan" on={s(1)} d={0.6} />
      {/* B: the image checkpoint over the container and its base OS packages */}
      <Panel x={A.BX} y={A.Y} w={A.BW} h={A.PH} on={s(2)} lit={hot === 1} />
      <Node k="t15-container1" x={530} y={58} size={46} icon="container" label="Container" side="right" on={s(2)} d={0.3} />
      <Node k="t15-baseos1" x={530} y={128} size={46} icon="layers" label="Base OS" side="right" on={s(2)} d={0.9} />
      <Beam x={505} y={34} w={50} h={118} on={s(2)} />
      <W pts={[[640, 58], [654, 58], [654, 128], [640, 128]]} on={s(2)} head={0} width={2} color="#9FB2D8" />
      <W pts={[[654, 93], [A_SCB - 26, 93]]} on={s(2)} head={8} width={2.2} delay={200} />
      <Node k="t15-scan2" x={A_SCB} y={93} icon="scan" label="Image Scan" on={s(2)} d={1.1} />
      {/* the pipeline: A -> B -> the pass/fail gate */}
      <W pts={A_W1} on={s(2)} head={8} />
      <W pts={A_W2} on={s(2)} head={8} delay={150} />
      <Node k="t15-gate1" x={A.GX} y={A.CY} icon="gate" label="Gate" d={0.4} />
      <W pts={A_PASS} head={8} color={GREEN} />
      <W pts={A_FAIL} head={8} color={ORANGE} />
      <Node k="t15-pass1" x={A.EX} y={45} size={44} icon="check" label="Pass" w={90} />
      <Node k="t15-fail1" x={A.EX} y={145} size={44} icon="stop" label="Fail" w={90} />
      <span className={done ? L_FLASH : undefined} style={{ ...box(A.EX - 26, 119, 52, 52), borderRadius: 15, boxShadow: `0 0 0 3px ${ORANGE}`, zIndex: 5, opacity: 0 }} />
      {/* the CVE database every scan checks against */}
      <W pts={A_DBA} on={s(1)} head={8} width={2.2} />
      <W pts={A_DBB} on={s(2)} head={8} width={2.2} />
      <Node k="t15-cve1" x={A.DBX} y={A.DBY} icon="database" label="CVE" w={80} d={0.5} badge="alert" />
      <Token cls={A_R[0]} on={done} />
      <Token cls={A_R[1]} on={done} tone={GREEN} />
      <Token cls={A_R[2]} on={done} size={8} />
      <Token cls={A_R[3]} on={done} size={8} />
    </Frame>
  )
}

/* ================================================================== slide 28 D_T15B, 566 x 380 */
/*
 * Left (x 20..250): the CVE database (135, 120) and, under it, the CVE record card (x 30..240, y 250..350): bug icon,
 * two blurred pills (its number, its description), tag `CVE Record`. Right: the chain at x 360, Package Manifest (60)
 * -> Dependency Scan (180) -> Build (300), tags to the right; the database wired across into the scan.
 */
const B = { W: 566, H: 380, CX: 360, Y1: 62, Y2: 182, Y3: 302, DBX: 135, DBY: 120 }
const B_DB: Pt[] = [[B.DBX + 28, B.DBY], [250, B.DBY], [250, B.Y2], [B.CX - 28, B.Y2]]
const B_C1: Pt[] = [[B.CX, B.Y1 + 28], [B.CX, B.Y2 - 28]]
const B_C2: Pt[] = [[B.CX, B.Y2 + 28], [B.CX, B.Y3 - 28]]
const B_R = [K.ride('t15b1', [[B.CX, B.Y1 + 28], [B.CX, B.Y2 - 28]], 0.2, 1.2, 3.6), K.ride('t15b2', B_C2, 1.6, 2.6, 3.6), K.ride('t15b3', B_DB, 0.1, 1.4, 3.6)]

const D_T15B: Fig = (p) => {
  const cnt = Number(p.steps ?? 2)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  const s = (n: number) => step >= n
  const hot = held ? -1 : Number(p.litAt ?? Math.min(step, cnt)) - 1
  const live = !held
  return (
    <Frame w={B.W} h={B.H}>
      <Node k="t15b-cve1" x={B.DBX} y={B.DBY} size={56} icon="database" label="CVE" lit={hot === 0} badge="alert" />
      {/* the record, slid out of the database */}
      <Show on={s(1)} lift={-18} style={{ ...box(30, 250, 210, 100), zIndex: 4 }}>
        <div data-k="t15b-record1" className={live ? L_CARD : undefined} style={{ position: 'absolute', inset: 0 }}>
          <Panel x={0} y={0} w={210} h={100} lit={hot === 0} />
          <div style={{ ...box(20, 20, 170, 60), zIndex: 3, display: 'flex', alignItems: 'center', gap: 14 }}>
            <Plinth size={52} lit={false}><Ico3D name="bug" size={38} loop="tilt" /></Plinth>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <span style={tag(14)}>CVE Record</span>
              <Blur w={84} />
              <Blur w={60} h={10} tone="#B9C7E3" />
            </div>
          </div>
        </div>
      </Show>
      <W pts={[[B.DBX, B.DBY + 52], [B.DBX, 250]]} on={s(1)} head={8} width={2.2} lit={hot === 0} />
      {/* the order: manifest -> dependency scan -> build */}
      <Node k="t15b-manifest1" x={B.CX} y={B.Y1} icon="doc" label="Package Manifest" side="right" on={s(2)} lit={hot === 1} />
      <Beam x={B.CX - 26} y={B.Y1 - 26} w={52} h={52} on={s(2)} />
      <W pts={B_C1} on={s(2)} head={8} lit={hot === 1} />
      <Node k="t15b-scan1" x={B.CX} y={B.Y2} icon="scan" label="Dependency Scan" side="right" on={s(2)} lit={hot === 1} d={0.5} />
      <W pts={B_C2} on={s(2)} head={8} delay={200} />
      <Node k="t15b-build1" x={B.CX} y={B.Y3} icon="gear" lp="spin" label="Build" side="right" on={s(2)} d={0.8} />
      <W pts={B_DB} on={s(2)} head={8} width={2.2} />
      <Token cls={B_R[0]} on={live && s(2)} />
      <Token cls={B_R[1]} on={live && s(2)} />
      <Token cls={B_R[2]} on={live && s(2)} size={8} />
    </Frame>
  )
}

/* ================================================================== slide 29 D_T15C, 566 x 380 */
/*
 * Top row (y 120), tags above: Docker Build 70 -> Image Scan 210 -> Gate 350 -> Registry Push 490. Under the scan, the
 * CVE database (210, 290) wired up into it; under the gate, the critical finding (350, 290) wired up into it (2).
 */
const C = { W: 566, H: 380, Y: 130, X: [70, 210, 350, 490], BY: 290 }
const C_W: Pt[][] = [0, 1, 2].map((i) => [[C.X[i] + 28, C.Y], [C.X[i + 1] - 28, C.Y]])
const C_R = [K.ride('t15c1', [[C.X[0] + 28, C.Y], [C.X[1] - 28, C.Y]], 0.2, 1, 3.6), K.ride('t15c2', [[C.X[1] + 28, C.Y], [C.X[2] - 28, C.Y]], 1.2, 2, 3.6), K.ride('t15c3', [[C.X[2] + 28, C.Y], [C.X[3] - 28, C.Y]], 2.2, 3, 3.6)]
const C_DB: Pt[] = [[C.X[1], C.BY - 28], [C.X[1], C.Y + 28]]
const C_F: Pt[] = [[C.X[2], C.BY - 28], [C.X[2], C.Y + 28]]

const D_T15C: Fig = (p) => {
  const cnt = Number(p.steps ?? 2)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  const s = (n: number) => step >= n
  const hot = held ? -1 : Number(p.litAt ?? Math.min(step, cnt)) - 1
  const live = !held
  const closed = s(2)
  return (
    <Frame w={C.W} h={C.H}>
      <Node k="t15c-docker1" x={C.X[0]} y={C.Y} mark={dockerMark} label="Docker Build" side="above" on={s(1)} lit={hot === 0} w={120} />
      <Node k="t15c-scan1" x={C.X[1]} y={C.Y} icon="scan" label="Image Scan" side="above" on={s(1)} lit={hot === 0} d={0.4} w={120} />
      <Beam x={C.X[1] - 26} y={C.Y - 26} w={52} h={52} on={s(1)} />
      <Node k="t15c-gate1" x={C.X[2]} y={C.Y} icon="gate" label="Gate" side="above" on={s(1)} lit={hot === 1} d={0.7}>
        {closed && <Disc k="t15c-stop1" x={44} y={44} icon="stop" size={28} />}
      </Node>
      <Node k="t15c-push1" x={C.X[3]} y={C.Y} icon="upload" label="Registry Push" side="above" on={s(1)} dim={closed} d={1} w={120} />
      <W pts={C_W[0]} on={s(1)} head={8} lit={hot === 0} />
      <W pts={C_W[1]} on={s(1)} head={8} delay={150} />
      {closed ? <W pts={C_W[2]} head={0} dash="4 5" color="#9FB2D8" width={2.2} /> : <W pts={C_W[2]} on={s(1)} head={8} delay={300} />}
      <Token cls={C_R[0]} on={live && s(1)} />
      <Token cls={C_R[1]} on={live && s(1)} />
      <Token cls={C_R[2]} on={live && s(1) && !closed} />
      <Node k="t15c-cve1" x={C.X[1]} y={C.BY} icon="database" label="CVE" on={s(1)} d={0.3} w={90} />
      <W pts={C_DB} on={s(1)} head={8} width={2.2} />
      <Node k="t15c-finding1" x={C.X[2]} y={C.BY} icon="bug" badge="alert" label="Critical Finding" on={s(2)} lit={hot === 1} lp="tilt" w={140} />
      <W pts={C_F} on={s(2)} head={8} color={ORANGE} />
      <span className={live && closed ? L_PULSE : undefined} style={{ ...box(C.X[2] - 34, C.Y - 34, 68, 68), borderRadius: 22, background: `radial-gradient(closest-side, ${ORANGE}40, ${ORANGE}00)`, zIndex: 3, opacity: closed && live ? undefined : 0 }} />
    </Frame>
  )
}

/* ================================================================== the code editor (E_T16, E_T16B) */

const BARS = [150, 112, 170, 96, 136, 158, 84]
/** a drawn editor pane: window dots, code lines as bars, `flag` lines matched as secrets (orange row + key + pill) */
function Editor({ x, y, w, h, flags, lit, fade, k }: { x: number; y: number; w: number; h: number; flags: number[]; lit: boolean; fade?: Record<number, string>; k: string }) {
  const instant = useInstant()
  const rowH = 30
  return (
    <div data-k={k} style={{ ...box(x, y, w, h), zIndex: 3 }}>
      <Panel x={0} y={0} w={w} h={h} lit={lit} />
      <div style={{ ...box(20, 18, 60, 10), zIndex: 3, display: 'flex', gap: 7 }}>
        {['#FF8A7A', '#FFC861', '#6FD39A'].map((c) => <span key={c} style={{ width: 10, height: 10, borderRadius: 99, background: c }} />)}
      </div>
      <div style={{ ...box(20, 38, w - 40, 1), background: '#E3EAF8', zIndex: 3 }} />
      {BARS.map((bw, i) => {
        const fl = flags.includes(i)
        const top = 50 + i * rowH
        return (
          <div key={i} className={fade?.[i]} style={{ ...box(14, top, w - 28, rowH - 6), zIndex: 3, borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 10, background: fl ? `${ORANGE}26` : 'transparent', boxShadow: fl ? `inset 0 0 0 1.5px ${ORANGE}` : 'none', transition: instant ? 'none' : `background 420ms ${EASE}` }}>
            <span style={{ width: 14, height: 8, borderRadius: 4, background: '#C9D5EE', flexShrink: 0 }} />
            {fl ? (
              <>
                <span style={{ width: 40, height: 8, borderRadius: 4, background: '#9DB0D8', flexShrink: 0 }} />
                <Ico3D name="key" size={18} loop="swing" t={2.4} />
                <Blur w={Math.min(96, w - 140)} h={10} tone={ORANGE} />
              </>
            ) : (
              <span style={{ width: Math.min(bw, w - 70), height: 8, borderRadius: 4, background: i % 3 === 0 ? '#9DB0D8' : '#C9D5EE' }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

/* ================================================================== slide 31 E_T16, 566 x 380 */
/*
 * Editor x 20..250, y 40..320 (the matched line is row 3). The commit wire (250 -> 330, y 155) with the blocking cross;
 * the repository panel x 330..546, y 20..360: Git mark (438, 70) tagged Repository; the commit history (three commit
 * tiles at x 385, y 160 / 220 / 280, tag under); the pipeline-run scan (480, 220) wired to the history.
 */
const E = { W: 566, H: 380, EX: 20, EY: 40, EW: 230, EH: 280, RX: 330, RY: 20, RW: 216, RH: 340, CY: 155 }
const E_COMMIT: Pt[] = [[E.EX + E.EW, E.CY], [E.RX, E.CY]]
const E_HX = 390
const E_HY = [158, 214, 270]
const E_SX = 486

const E_T16: Fig = (p) => {
  const cnt = Number(p.steps ?? 2)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  const s = (n: number) => step >= n
  const hot = held ? -1 : Number(p.litAt ?? Math.min(step, cnt)) - 1
  const live = !held
  return (
    <Frame w={E.W} h={E.H}>
      <Show on={s(1)} style={{ ...box(0, 0, E.W, E.H) }}>
        <Editor k="t16-editor1" x={E.EX} y={E.EY} w={E.EW} h={E.EH} flags={[3]} lit={hot === 0} />
      </Show>
      <W pts={E_COMMIT} on={s(1)} head={9} dash="5 5" color={ORANGE} width={2.4} />
      <div style={{ ...box(E.EX + E.EW, E.CY - 44, E.RX - E.EX - E.EW, 20), zIndex: 4, display: 'grid', placeItems: 'center' }}>
        <Show on={s(1)}><span style={tag(14)}>Commit</span></Show>
      </div>
      <Disc k="t16-block1" x={(E.EX + E.EW + E.RX) / 2} y={E.CY} icon="cross" size={32} on={s(1)} cls={live ? L_PULSE : undefined} />
      {/* the repository and its commit history */}
      <Panel x={E.RX} y={E.RY} w={E.RW} h={E.RH} on={s(1)} lit={hot === 1} />
      <Node k="t16-repo1" x={E.RX + E.RW / 2} y={64} mark={gitMark} size={48} label="Repository" on={s(1)} />
      {E_HY.map((y, i) => (
        <Node key={i} k={`t16-commit${i + 1}`} x={E_HX} y={y} size={38} icon="doc" on={s(2)} d={i * 0.4} />
      ))}
      <W pts={[[E_HX, E_HY[0] + 19], [E_HX, E_HY[1] - 19]]} on={s(2)} head={0} width={2} color="#9FB2D8" />
      <W pts={[[E_HX, E_HY[1] + 19], [E_HX, E_HY[2] - 19]]} on={s(2)} head={0} width={2} color="#9FB2D8" />
      <Beam x={E_HX - 26} y={E_HY[0] - 22} w={52} h={E_HY[2] - E_HY[0] + 44} dir="y" on={s(2)} />
      <Show on={s(2)} style={{ ...box(E_HX - 60, E_HY[2] + 28, 120, 20), zIndex: 4, display: 'grid', placeItems: 'center' }}>
        <span style={tag(13)}>Commit History</span>
      </Show>
      <W pts={[[E_SX - 24, E_HY[1]], [E_HX + 22, E_HY[1]]]} on={s(2)} head={8} width={2.2} lit={hot === 1} />
      <Node k="t16-scan1" x={E_SX} y={E_HY[1]} size={44} icon="scan" label="Pipeline Run" w={96} on={s(2)} lit={hot === 1} d={0.6} />
    </Frame>
  )
}

/* ================================================================== slide 32 E_T16B, 566 x 380 */
/*
 * Editor x 20..250, y 20..300 with three matched lines (rows 1, 3, 5: y 79 / 139 / 199 in frame), each wired right to
 * its item at x 320: Access Keys, Database Passwords, Certificates (1). Under the editor the commit history (three
 * commit tiles, x 70 / 140 / 210, y 336); the second still holds the key, wired to the Credential tile (320, 336),
 * which is crossed when revoked (2). Loop: the access-key line fades (deleted), the key stays live in history until
 * the cross lands.
 */
const F = { W: 566, H: 380, EX: 20, EY: 14, EW: 230, EH: 272, TX: 330 }
const F_ROWS = [1, 3, 5]
const F_RY = F_ROWS.map((r) => F.EY + 50 + r * 30 + 12)
const F_ITEMS: { icon: Ico3DName; label: string }[] = [
  { icon: 'key', label: 'Access Keys' },
  { icon: 'password', label: 'Database Passwords' },
  { icon: 'certificate', label: 'Certificates' },
]
const F_HY = 336
const F_HX = [70, 140, 210]

const E_T16B: Fig = (p) => {
  const cnt = Number(p.steps ?? 2)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  const s = (n: number) => step >= n
  const hot = held ? -1 : Number(p.litAt ?? Math.min(step, cnt)) - 1
  const live = !held
  const run2 = live && s(2)
  return (
    <Frame w={F.W} h={F.H}>
      <Editor k="t16b-editor1" x={F.EX} y={F.EY} w={F.EW} h={F.EH} flags={F_ROWS} lit={hot === 0} fade={run2 ? { 1: L_DEL } : undefined} />
      {F_ITEMS.map((it, i) => (
        <span key={it.label}>
          <W pts={[[F.EX + F.EW, F_RY[i]], [F.TX - 24, F_RY[i]]]} on={s(1)} head={8} width={2.2} lit={hot === 0} delay={i * 130} />
          <Node k={`t16b-item${i + 1}`} x={F.TX} y={F_RY[i]} size={44} icon={it.icon} label={it.label} side="right" on={s(1)} lit={hot === 0} d={i * 0.4} />
        </span>
      ))}
      {/* the history keeps the key until the credential is revoked */}
      {F_HX.map((x, i) => (
        <Node key={i} k={`t16b-commit${i + 1}`} x={x} y={F_HY} size={38} icon="doc" on={s(2)} lit={hot === 1 && i === 1} d={i * 0.4}>
          {i === 1 && (
            <span className={run2 ? L_LIVE : undefined} style={{ ...box(24, -10, 24, 24), borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 6 }}>
              <Ico3D name="key" size={17} loop="swing" t={2.4} />
            </span>
          )}
        </Node>
      ))}
      <W pts={[[F_HX[0] + 19, F_HY], [F_HX[1] - 19, F_HY]]} on={s(2)} head={0} width={2} color="#9FB2D8" />
      <W pts={[[F_HX[1] + 19, F_HY], [F_HX[2] - 19, F_HY]]} on={s(2)} head={0} width={2} color="#9FB2D8" />
      <W pts={[[F_HX[2] + 19, F_HY], [F.TX - 24, F_HY]]} on={s(2)} head={8} width={2.2} lit={hot === 1} />
      <Node k="t16b-credential1" x={F.TX} y={F_HY} size={44} icon="key" label="Credential" side="right" on={s(2)} lit={hot === 1}>
        <span className={run2 ? L_REVOKE : undefined} style={{ ...box(28, -12, 26, 26), borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 6, opacity: run2 ? undefined : s(2) ? 1 : 0 }}>
          <Ico3D name="cross" size={18} loop="pulse" t={2.4} />
        </span>
      </Node>
    </Frame>
  )
}

/* ------------------------------------------------------------------ css */

const LOCAL_CSS = `
.cc-still .s23d-a, .deck-thumb .s23d-a { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .s23d-a { animation: none !important; } }
`

export const figures: Record<string, Fig> = { D_T15, D_T15B, D_T15C, E_T16, E_T16B }
export const css = K.css() + '\n' + KF.join('\n') + LOCAL_CSS
