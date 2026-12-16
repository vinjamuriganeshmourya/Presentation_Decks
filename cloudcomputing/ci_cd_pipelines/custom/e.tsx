import type { CSSProperties, ReactNode } from 'react'
import { colors } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Wire, Token, keyframes, tag, useHeld, type Pt } from '@/engine/figkit'
import codedeployMark from '../images/aws-codedeploy.svg'
import snsMark from '../images/aws-sns.svg'
import gitMark from '../images/tech-git.png'

/*
 * SESSION 23 · DEPLOYMENT AND APPROVAL (slides 34, 35, 37, 38, 39), builder E. Class prefix `s23e-`.
 * Standing corrections 13-20: 3D icons and official marks on white plinth tiles, >= 20 px padding, orthogonal wires
 * from the same constants as the tiles, flow dots after the build, transform / opacity loops on HTML elements only,
 * held (?still) = the full picture, nothing lit, nothing moving. On the pointsLoop slides the lit part is `p.litAt`.
 *
 *   slide 34 E_T17   566 x 380  Build Artifact -> Deploy Action -> Health Check -> Live Service, rollback under the row
 *   slide 35 E_T17B  566 x 380  the same row + Traffic into the Live Service; 1 traffic, 2 health check passes,
 *                               3 health check fails and the rollback (CodeDeploy) runs back to the Deploy Action
 *   slide 37 E_T18  1100 x 290  Build -> Approval Gate (paused, blue) -> Deploy, the Reviewer under the gate
 *   slide 38 E_T18B  566 x 380  the bar small; 1 Amazon SNS sends the approver a notification, 2 the approver looks
 *                               over Build, Commit and Environment
 *   slide 39 E_T18C  566 x 380  the bar small; 1 approve: the run goes on into Deploy, 2 no answer: the gate fails
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K0 = keyframes('s23e')
/** user 2026-12-16: every loop cycle is 2.5 s or less; a longer one is compressed as a whole (delays and ride times scale with it) */
const CAP = 2.4
const cf = (period: number) => (period > CAP ? CAP / period : 1)
/** user 2026-12-16 (round 2): the travelling blue dots keep their original speed, so rides are not capped */
const K = K0
/** loops timed to a dot's trip keep the dot's period, so they stay in step with it */
const RIDE_P = new Set([6])
const KF: string[] = []
const BLUE = colors.brand

/** a looping class from raw keyframe text (transform / opacity only), held on ?still */
function loop(name: string, period: number, frames: string, delay = 0) {
  const k = RIDE_P.has(period) ? 1 : cf(period); period *= k; delay *= k
  const cls = `s23e-${name}`
  KF.push(`@keyframes ${cls} { ${frames} }\n.${cls} { animation: ${cls} ${period}s cubic-bezier(0.45,0,0.55,1) infinite; animation-delay: ${-delay}s; }`)
  return `${cls} s23e-a`
}

function useStep(p: Record<string, unknown>) {
  const cnt = Number(p.steps ?? 1)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  /* the lit point: the engine's litAt on pointsLoop slides (the press while building), nothing on held frames */
  const hot = held ? -1 : Number(p.litAt ?? Math.min(step, cnt)) - 1
  return { cnt, held, step, hot, s: (n: number) => step >= n, done: !held && step >= cnt }
}

/* ------------------------------------------------------------------ pieces */

/** a 3D icon (or an official mark) on its plinth, the TILE centred on (x, y), its tag above, under or beside it */
function Node({ k, x, y, label, icon, mark, size = 56, on = true, lit = false, dim = false, lp = 'bob', d = 0, badge, tagAt = 'below', w = 130, children }: { k: string; x: number; y: number; label: string; icon?: Ico3DName; mark?: string; size?: number; on?: boolean; lit?: boolean; dim?: boolean; lp?: Loop; d?: number; badge?: Badge; tagAt?: 'below' | 'above' | 'right'; w?: number; children?: ReactNode }) {
  const instant = useInstant()
  const tile = mark ? <MarkTile src={mark} size={size} lit={lit} /> : (
    <Plinth size={size} lit={lit}><Ico3D name={icon ?? 'doc'} size={Math.round(size * 0.74)} loop={lp} d={d} t={2.4} badge={badge} /></Plinth>
  )
  const fade: CSSProperties = { opacity: dim ? 0.4 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }
  const inner = (
    <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
      <div style={{ display: 'grid', placeItems: 'center', ...fade }}>{tile}</div>
      {children}
    </div>
  )
  const label_ = <span data-k={`${k}-tag`} style={{ ...tag(14), ...fade }}>{label}</span>
  if (tagAt === 'right') {
    return (
      <Show on={on} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, height: size, zIndex: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
        <div data-k={k}>{inner}</div>
        {label_}
      </Show>
    )
  }
  return (
    <Show on={on} style={{ position: 'absolute', left: x - w / 2, width: w, top: tagAt === 'above' ? y - size / 2 - 24 : y - size / 2, zIndex: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      {tagAt === 'above' && label_}
      <div data-k={k}>{inner}</div>
      {tagAt === 'below' && label_}
    </Show>
  )
}

/** the engine's 3D cross turned to the template's orange (failure = orange, never red) */
const OrangeCross = ({ size }: { size: number }) => (
  <span style={{ display: 'grid', filter: 'hue-rotate(28deg) saturate(1.15) brightness(1.06)' }}>
    <Ico3D name="cross" size={size} loop="none" />
  </span>
)

/** a paused glyph: two blue bars on a white disc (the engine has no pause icon; drawn in its glossy style) */
const PauseGlyph = ({ size }: { size: number }) => {
  const bw = Math.round(size * 0.2)
  const bh = Math.round(size * 0.56)
  const bar: CSSProperties = { width: bw, height: bh, borderRadius: bw / 2, background: `linear-gradient(180deg, #6E9BFF 0%, ${BLUE} 55%, #1C3FAE 100%)`, boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,0.55), 0 2px 4px -2px rgba(28,63,174,0.7)' }
  return <span style={{ display: 'flex', gap: Math.round(size * 0.14) }}><span style={bar} /><span style={bar} /></span>
}

/** a small white disc on a tile corner, holding an icon, a cross or the pause glyph; (x, y) is its centre */
function Disc({ k, x, y, on = true, size = 28, icon = 'check', glyph, lp = 'pulse', cls, z = 8 }: { k: string; x: number; y: number; on?: boolean; size?: number; icon?: Ico3DName; glyph?: 'cross' | 'pause'; lp?: Loop; cls?: string; z?: number }) {
  const instant = useInstant()
  return (
    <span data-k={k} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, zIndex: z, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.6)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 520ms ${EASE}` }}>
      <span className={cls} style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6' }}>
        {glyph === 'cross' ? <OrangeCross size={size - 4} /> : glyph === 'pause' ? <PauseGlyph size={size} /> : <Ico3D name={icon} size={size - 6} loop={lp} t={2.4} />}
      </span>
    </span>
  )
}

/** a wire on its own layer (z 3): above nothing, under the tiles (z 4) */
const W = ({ k, ...rest }: Parameters<typeof Wire>[0] & { k: string }) => (
  <div data-k={k} style={{ position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }}><Wire {...rest} /></div>
)

/** an icon carried along a `ride` class, like Token, nothing on held frames */
function Rider({ cls, icon, size = 26, on = true }: { cls: string; icon: Ico3DName; size?: number; on?: boolean }) {
  const held = useHeld()
  if (held || !on) return null
  return (
    <span aria-hidden style={{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, zIndex: 6, pointerEvents: 'none' }}>
      <span className={cls} style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', opacity: 0 }}>
        <Ico3D name={icon} size={size - 6} loop="none" />
      </span>
    </span>
  )
}

/* ================================================================== slides 34-35: the deployment flow */

const D = { W: 526, H: 340, Y: 150, S: 58, X: [76, 201, 326, 451], RY: 240, CDX: 263.5, RTX: 451, RTY: 282, RTS: 48 }
const DH = D.S / 2
const D_ROW: Pt[][] = [0, 1, 2].map((i) => [[D.X[i] + DH + 6, D.Y], [D.X[i + 1] - DH - 6, D.Y]])
/* the rollback: out of the Health Check's foot, under the row, back up into the Deploy Action's foot */
const D_BACK: Pt[] = [[D.X[2], D.Y + DH + 6], [D.X[2], D.RY], [D.X[1], D.RY], [D.X[1], D.Y + DH + 6]]
/* traffic: up out of the router into the Live Service's foot */
const D_TRAFFIC: Pt[] = [[D.RTX, D.RTY - D.RTS / 2 - 6], [D.RTX, D.Y + DH + 6]]
const D_FLOW = K.ride('flow', [[D.X[0] + DH + 4, D.Y], [D.X[3] - DH - 4, D.Y]], 0, 2.6, 4.2)
const D_BACKRIDE = K.ride('back', D_BACK, 0.2, 2.2, 3.4)
const D_TRAFFICRIDE = [0, 1].map((i) => K.ride(`traffic${i}`, D_TRAFFIC, i * 1.3, i * 1.3 + 1.1, 2.6))
const NAMES = ['Build Artifact', 'Deploy Action', 'Health Check', 'Live Service']
const ICONS: Ico3DName[] = ['package', 'rocket', 'heartbeat', 'server']

function DeployRow({ k, on, lit, dim, discs }: { k: string; on: (i: number) => boolean; lit: (i: number) => boolean; dim?: (i: number) => boolean; discs?: ReactNode }) {
  return (
    <>
      {D_ROW.map((pts, i) => <W key={i} k={`${k}-line${i + 1}`} pts={pts} head={9} on={on(i + 1)} />)}
      {NAMES.map((n, i) => (
        <Node key={n} k={`${k}-${['artifact', 'deploy', 'health', 'live'][i]}1`} x={D.X[i]} y={D.Y} size={D.S} label={n} icon={ICONS[i]} tagAt="above" on={on(i)} lit={lit(i)} dim={dim?.(i)} d={i * 0.5} lp={i === 2 ? 'beat' : 'bob'} w={120} />
      ))}
      {discs}
    </>
  )
}

function Rollback({ k, on, lit }: { k: string; on: boolean; lit: boolean }) {
  return (
    <>
      <W k={`${k}-rollback1`} pts={D_BACK} head={9} dash="5 6" width={2.4} color="#8FA8E0" lit={lit} on={on} />
      <Node k={`${k}-codedeploy1`} x={D.CDX} y={D.RY} size={40} mark={codedeployMark} label="CodeDeploy" on={on} lit={lit} w={110} />
    </>
  )
}

const E_T17: Fig = (p) => {
  const { s, hot, done } = useStep(p)
  return (
    <Frame w={D.W} h={D.H}>
      <DeployRow k="t17" on={(i) => (i === 0 ? s(1) : s(2))} lit={(i) => hot === i} />
      <Disc k="t17-verified1" x={D.X[0] + DH - 4} y={D.Y - DH + 4} on={s(1)} icon="check" />
      <Rollback k="t17" on={s(2)} lit={false} />
      <Token cls={D_FLOW} size={10} on={done} />
    </Frame>
  )
}

const E_T17B: Fig = (p) => {
  const { hot, done } = useStep(p)
  const failed = hot === 2
  return (
    <Frame w={D.W} h={D.H}>
      <DeployRow
        k="t17b"
        on={() => true}
        lit={(i) => (hot === 0 && i === 3) || (hot === 1 && i === 2) || (failed && i === 2)}
        discs={
          <>
            <Disc k="t17b-pass1" x={D.X[2] + DH - 4} y={D.Y - DH + 4} on={hot === 1} icon="check" />
            <Disc k="t17b-fail1" x={D.X[2] + DH - 4} y={D.Y - DH + 4} on={failed} glyph="cross" />
          </>
        }
      />
      <Rollback k="t17b" on lit={failed} />
      <W k="t17b-traffic1" pts={D_TRAFFIC} head={9} lit={hot === 0} />
      <Node k="t17b-router1" x={D.RTX} y={D.RTY} size={D.RTS} label="Traffic" icon="router" lit={hot === 0} w={90} d={0.3} />
      {D_TRAFFICRIDE.map((c, i) => <Token key={i} cls={c} size={9} on={done || hot === 0} tone={hot === 0 ? ORANGE : BLUE} />)}
      <Token cls={D_FLOW} size={10} on={done && !failed} />
      <Token cls={D_BACKRIDE} size={10} on={failed} tone={ORANGE} />
    </Frame>
  )
}

/* ================================================================== slide 37: the approval gate, large */

const G = { W: 1060, H: 250, Y: 105, S: 76, X: [200, 530, 860], RY: 212, RS: 52 }
const GH = G.S / 2
const G_IN: Pt[] = [[G.X[0] + GH + 8, G.Y], [G.X[1] - GH - 8, G.Y]]
const G_OUT: Pt[] = [[G.X[1] + GH + 8, G.Y], [G.X[2] - GH - 8, G.Y]]
const G_REVIEW: Pt[] = [[G.X[1], G.RY - G.RS / 2 - 6], [G.X[1], G.Y + GH + 8]]
const G_RIDE_IN = K.ride('gin', G_IN, 0, 1.4, 6)
const G_RIDE_OUT = K.ride('gout', G_OUT, 3.4, 4.8, 6)
/* the loop: paused while the token waits (0-55%), the reviewer's stamp beats, then resumed (55-100%) */
const G_PAUSE = loop('pause', 6, '0%, 52% { opacity: 1; transform: scale(1) } 56%, 96% { opacity: 0; transform: scale(0.7) } 100% { opacity: 1; transform: scale(1) }')
const G_PLAY = loop('play', 6, '0%, 52% { opacity: 0; transform: scale(0.7) } 56%, 96% { opacity: 1; transform: scale(1) } 100% { opacity: 0; transform: scale(0.7) }')
const G_STAMP = loop('stamp', 6, '0%, 30% { opacity: 0; transform: translateY(-6px) scale(0.8) } 38%, 52% { opacity: 1; transform: translateY(0) scale(1.08) } 58%, 100% { opacity: 0; transform: translateY(-6px) scale(0.8) }')

const E_T18: Fig = (p) => {
  const { s, done, held } = useStep(p)
  const corner = (x: number): [number, number] => [x + GH - 6, G.Y - GH + 6]
  return (
    <Frame w={G.W} h={G.H}>
      <W k="t18-line1" pts={G_IN} head={11} on={s(2)} />
      <W k="t18-line2" pts={G_OUT} head={11} on={s(3)} />
      <W k="t18-line3" pts={G_REVIEW} head={10} on={s(2)} />
      <Node k="t18-build1" x={G.X[0]} y={G.Y} size={G.S} label="Build" icon="package" tagAt="above" on={s(1)} />
      <Disc k="t18-built1" x={corner(G.X[0])[0]} y={corner(G.X[0])[1]} on={s(1)} icon="check" size={30} />
      <Node k="t18-gate1" x={G.X[1]} y={G.Y} size={G.S} label="Approval Gate" icon="gate" tagAt="above" on={s(2)} d={0.4} w={150} />
      <Disc k="t18-pause1" x={corner(G.X[1])[0]} y={corner(G.X[1])[1]} on={s(2)} glyph="pause" size={32} cls={done ? G_PAUSE : undefined} />
      <Disc k="t18-resume1" x={corner(G.X[1])[0]} y={corner(G.X[1])[1]} on={done && !held} icon="play" size={32} cls={G_PLAY} z={9} />
      <Node k="t18-reviewer1" x={G.X[1]} y={G.RY} size={G.RS} label="Reviewer" icon="user" tagAt="right" on={s(2)} d={0.8} />
      <Disc k="t18-stamp1" x={G.X[1] - G.RS / 2 - 4} y={G.RY - G.RS / 2 + 4} on={s(3)} icon="stamp" size={30} cls={done ? G_STAMP : undefined} />
      <Node k="t18-deploy1" x={G.X[2]} y={G.Y} size={G.S} label="Deploy" icon="rocket" tagAt="above" on={s(3)} d={1.2} />
      <Token cls={G_RIDE_IN} size={11} on={done} />
      <Token cls={G_RIDE_OUT} size={11} on={done} />
    </Frame>
  )
}

/* ================================================================== slides 38-39: the approval gate, small */

const A = { W: 526, H: 340, Y: 78, S: 52, X: [80, 263, 446], PY: 236, PS: 56, SX: 80, RX: 400, RS: 42, RYS: [176, 236, 296] }
const AH = A.S / 2
const A_BAR: Pt[][] = [0, 1].map((i) => [[A.X[i] + AH + 6, A.Y], [A.X[i + 1] - AH - 6, A.Y]])
/* the gate halts and hands the request down to Amazon SNS: out of the gate's foot (under its tag), left, down */
const A_NOTIFY: Pt[] = [[A.X[1], A.Y + AH + 38], [A.X[1], 156], [A.SX, 156], [A.SX, A.PY - 24 - 6]]
const A_SEND: Pt[] = [[A.SX + 24 + 6, A.PY], [A.X[1] - A.PS / 2 - 6, A.PY]]
const A_LOOK: Pt[][] = A.RYS.map((y) => (y === A.PY ? [[A.X[1] + A.PS / 2 + 6, A.PY], [A.RX - A.RS / 2 - 6, y]] : [[A.X[1] + A.PS / 2 + 6, A.PY], [340, A.PY], [340, y], [A.RX - A.RS / 2 - 6, y]]))
const A_RIDE_MAIL = K.ride('mail', A_SEND, 0.3, 1.8, 3.2)
const A_RIDE_BAR = K.ride('bar', [[A.X[0] + AH + 4, A.Y], [A.X[1] - AH - 4, A.Y]], 0, 1.2, 3.2)
const A_RIDE_GO = K.ride('go', A_BAR[1], 0.6, 1.9, 3.2)
/* the magnifier walks over the three things the approver reviews */
const A_MAG = loop('mag', 4.8, `0%, 22% { transform: translateY(0) } 33%, 55% { transform: translateY(${A.RYS[1] - A.RYS[0]}px) } 66%, 88% { transform: translateY(${A.RYS[2] - A.RYS[0]}px) } 100% { transform: translateY(0) }`)
const A_SAND = loop('sand', 2.4, '0%, 100% { transform: rotate(0deg) } 45%, 55% { transform: rotate(180deg) }')

function SmallBar({ k, lit, gateFail, deployDim, goLine }: { k: string; lit: (i: number) => boolean; gateFail?: boolean; deployDim?: boolean; goLine?: { lit: boolean; dim: boolean } }) {
  return (
    <>
      <W k={`${k}-line1`} pts={A_BAR[0]} head={9} />
      <W k={`${k}-line2`} pts={A_BAR[1]} head={9} lit={goLine?.lit} color={goLine?.dim ? '#C9D3E6' : BLUE} />
      {['Build', 'Approval Gate', 'Deploy'].map((n, i) => (
        <Node key={n} k={`${k}-${['build', 'gate', 'deploy'][i]}1`} x={A.X[i]} y={A.Y} size={A.S} label={n} icon={(['package', 'gate', 'rocket'] as Ico3DName[])[i]} lit={lit(i) || (i === 1 && !!gateFail)} dim={i === 2 && deployDim} d={i * 0.5} w={130} />
      ))}
      <Disc k={`${k}-pause1`} x={A.X[1] + AH - 4} y={A.Y - AH + 4} on={!gateFail} glyph="pause" size={26} />
      <Disc k={`${k}-fail1`} x={A.X[1] + AH - 4} y={A.Y - AH + 4} on={!!gateFail} glyph="cross" size={26} />
    </>
  )
}

const E_T18B: Fig = (p) => {
  const { hot, done } = useStep(p)
  return (
    <Frame w={A.W} h={A.H}>
      <SmallBar k="t18b" lit={() => false} />
      <W k="t18b-notify1" pts={A_NOTIFY} head={9} lit={hot === 0} />
      <W k="t18b-send1" pts={A_SEND} head={9} lit={hot === 0} />
      <Node k="t18b-sns1" x={A.SX} y={A.PY} size={48} mark={snsMark} label="Amazon SNS" lit={hot === 0} w={120} />
      <Node k="t18b-approver1" x={A.X[1]} y={A.PY} size={A.PS} label="Approver" icon="user" lit={hot === 0 || hot === 1} d={0.6} w={100} />
      {A_LOOK.map((pts, i) => <W key={i} k={`t18b-look${i + 1}`} pts={pts} head={8} width={2.2} lit={hot === 1} />)}
      <Node k="t18b-review1" x={A.RX} y={A.RYS[0]} size={A.RS} label="Build" icon="package" tagAt="right" lit={hot === 1} d={0.2} />
      <Node k="t18b-review2" x={A.RX} y={A.RYS[1]} size={A.RS} label="Commit" mark={gitMark} tagAt="right" lit={hot === 1} />
      <Node k="t18b-review3" x={A.RX} y={A.RYS[2]} size={A.RS} label="Environment" icon="server" tagAt="right" lit={hot === 1} d={0.9} />
      <div style={{ position: 'absolute', inset: 0, zIndex: 8, pointerEvents: 'none' }}>
        <div className={hot === 1 || done ? A_MAG : undefined} style={{ position: 'absolute', inset: 0 }}>
          <Disc k="t18b-magnifier1" x={A.RX + A.RS / 2 - 2} y={A.RYS[0] - A.RS / 2 + 2} on={hot === 1} icon="search" size={26} />
        </div>
      </div>
      <Token cls={A_RIDE_BAR} size={9} on={done} />
      <Rider cls={A_RIDE_MAIL} icon="mail" on={done || hot === 0} />
    </Frame>
  )
}

const E_T18C: Fig = (p) => {
  const { hot, done } = useStep(p)
  const ok = hot === 0
  const late = hot === 1
  const VT: Pt[] = [[A.X[1], A.PY - A.PS / 2 - 6], [A.X[1], A.Y + AH + 38]]
  return (
    <Frame w={A.W} h={A.H}>
      <SmallBar k="t18c" lit={(i) => ok && i === 2} gateFail={late} deployDim={late} goLine={{ lit: ok, dim: late }} />
      <W k="t18c-answer1" pts={VT} head={9} lit={ok} color={late ? '#C9D3E6' : BLUE} />
      <Node k="t18c-approver1" x={A.X[1]} y={A.PY} size={A.PS + 8} label="Approver" icon="user" lit={ok} dim={late} d={0.6} w={100} />
      <Disc k="t18c-stamp1" x={A.X[1] - (A.PS + 8) / 2 - 2} y={A.PY - (A.PS + 8) / 2 + 6} on={ok} icon="stamp" size={30} />
      <Disc k="t18c-wait1" x={A.X[1] + (A.PS + 8) / 2 + 2} y={A.PY - (A.PS + 8) / 2 + 6} on={late} icon="hourglass" size={30} cls={late ? A_SAND : undefined} />
      <Disc k="t18c-resume1" x={A.X[2] + AH - 4} y={A.Y - AH + 4} on={ok} icon="play" size={26} />
      <Token cls={A_RIDE_BAR} size={9} on={done && !late} />
      <Token cls={A_RIDE_GO} size={9} on={ok} tone={ORANGE} />
    </Frame>
  )
}

/* ------------------------------------------------------------------ css */

const LOCAL_CSS = `
.cc-still .s23e-a, .deck-thumb .s23e-a { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .s23e-a { animation: none !important; } }
`

export const figures: Record<string, Fig> = { E_T17, E_T17B, E_T18, E_T18B, E_T18C }
export const css = K.css() + '\n' + KF.join('\n') + LOCAL_CSS
