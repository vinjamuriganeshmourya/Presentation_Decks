import type { CSSProperties, ReactNode } from 'react'
import { colors } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Panel, Wire, Junction, Token, keyframes, tag, heading, useHeld, type Pt } from '@/engine/figkit'
import dockerMark from '../images/tech-docker.svg'

/*
 * SESSION 23 · CONTAINER BUILD & SECURITY SCANS (slides 22, 23, 25, 26), builder C.
 * Standing corrections 13-20: 3D icons and official marks on white plinth tiles, >= 20 px padding, orthogonal wires
 * from the same constants as the boxes, flow dots after the build, one lit part at a time from the engine's `litAt`.
 * Loops are transform / opacity on HTML elements only. Held (?still): the full picture, nothing lit, nothing moving.
 * Every word is the TR's (tags only). Class prefix `s23c-`.
 *
 *   slide 22 C_T10   566 x 380  Build panel (Dockerfile -> Docker build) -> Image -> push -> Registry -> Deploy (2, litAt)
 *   slide 23 C_T11   566 x 380  a dashed Build Job: Dockerfile -> Docker -> Local Image (+ cached layers), the image
 *                               kept inside the job, the developer's machine using the same Dockerfile (4, no lit point)
 *   slide 25 C_T14   566 x 380  Build -> Test -> three scan checkpoints (Dependency / Image / Secret) -> Deploy (2, litAt)
 *   slide 26 C_T14B  566 x 380  the same strip; the Secret checkpoint, then a Pre-Commit secret gate before Build (2, litAt)
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K0 = keyframes('s23c')
/** user 2026-12-16: every loop cycle is 2.5 s or less; a longer one is compressed as a whole (delays and ride times scale with it) */
const CAP = 2.4
const cf = (period: number) => (period > CAP ? CAP / period : 1)
/** user 2026-12-16 (round 2): the travelling blue dots keep their original speed, so rides are not capped */
const K = K0
/** loops timed to a dot's trip keep the dot's period, so they stay in step with it */
const RIDE_P = new Set([3.6])
const KF: string[] = []
const MUTED = '#8FA8E0'

/** the build: the step and the one lit part (from `litAt`; -1 on held frames and on litSync-false slides) */
function useBuild(p: Record<string, unknown>) {
  const cnt = Number(p.steps ?? 1)
  const held = useHeld()
  const step = held ? cnt : Number(p.step ?? 0)
  const la = p.litAt === undefined ? step : Number(p.litAt)
  const hot = held ? -1 : la - 1
  return { step, hot, held, s: (n: number) => step >= n, done: !held && step >= cnt }
}

/** a looping class from raw keyframe text (transform / opacity only), held on ?still */
function loop(name: string, period: number, frames: string, delay = 0) {
  const k = RIDE_P.has(period) ? 1 : cf(period); period *= k; delay *= k
  const cls = `s23c-${name}`
  KF.push(`@keyframes ${cls} { ${frames} }\n.${cls} { animation: ${cls} ${period}s cubic-bezier(0.45,0,0.55,1) infinite; animation-delay: ${-delay}s; }`)
  return `${cls} s23c-a`
}

const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })

/** an icon tile centred on (x, y) with its Title Case tag under it */
function Node({ x, y, k, icon, mark, size = 60, label, lit = false, on = true, loop: lp = 'bob', d = 0, badge, dim = false, tagW = 130 }: {
  x: number; y: number; k: string; icon?: Ico3DName; mark?: string; size?: number; label?: string; lit?: boolean; on?: boolean; loop?: Loop; d?: number; badge?: Badge; dim?: boolean; tagW?: number
}) {
  const instant = useInstant()
  return (
    <Show on={on} style={{ ...box(x - tagW / 2, y - size / 2, tagW, size + 26), zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}>
      <div data-k={k} style={{ opacity: dim ? 0.45 : 1, transition: instant ? 'none' : `opacity 420ms ${EASE}` }}>
        {mark ? <MarkTile src={mark} size={size} lit={lit} /> : (
          <Plinth size={size} lit={lit}>
            <Ico3D name={icon ?? 'doc'} size={Math.round(size * 0.72)} loop={lp} d={d} badge={badge} />
          </Plinth>
        )}
      </div>
      {label && <span data-k={`${k}-tag`} style={{ ...tag(14), opacity: dim ? 0.55 : 1 }}>{label}</span>}
    </Show>
  )
}

/* ------------------------------------------------------------------ C_T10: build and publish */

const A = { W: 526, H: 330, PX: 20, PY: 20, PW: 316, PH: 160, IX: 436, IY: 100, RY: 268, DX: 178, S: 64 }
const A_DOC: Pt = [A.PX + 72, A.PY + 92]
const A_DKR: Pt = [A.PX + 236, A.PY + 92]
const A_W1: Pt[] = [[A_DOC[0] + 34, A_DOC[1]], [A_DKR[0] - 34, A_DKR[1]]]
const A_W2: Pt[] = [[A.PX + A.PW, A.IY], [A.IX - A.S / 2 - 2, A.IY]]
const A_W3: Pt[] = [[A.IX, A.IY + A.S / 2 + 26], [A.IX, A.RY - A.S / 2 - 2]]
const A_W4: Pt[] = [[A.IX - A.S / 2, A.RY], [A.DX + A.S / 2 + 2, A.RY]]
const A_RIDE = K.ride('t10', [A_DOC, A_DKR, [A.IX, A.IY], [A.IX, A.RY], [A.DX, A.RY]], 0.2, 3.6, 4.4)

const C_T10: Fig = (p) => {
  const { hot, held, s, done } = useBuild(p)
  const instant = useInstant()
  const upY = (A_W3[0][1] + A_W3[1][1]) / 2
  return (
    <Frame w={A.W} h={A.H}>
      <Panel x={A.PX} y={A.PY} w={A.PW} h={A.PH} on={s(1)} lit={hot === 0} />
      <Show on={s(1)} style={{ ...box(A.PX + 20, A.PY + 18, 120, 22), zIndex: 4 }}>
        <span data-k="t10-build-tag" style={heading(16, colors.brandDeep)}>Build</span>
      </Show>
      <Node k="t10-dockerfile1" x={A_DOC[0]} y={A_DOC[1]} icon="doc" size={56} label="Dockerfile" on={s(1)} loop="float" />
      <Node k="t10-docker1" x={A_DKR[0]} y={A_DKR[1]} mark={dockerMark} size={56} label="Docker Build" on={s(1)} />
      <Wire pts={A_W1} on={s(1)} head={9} delay={200} />
      <Wire pts={A_W2} on={s(1)} head={10} delay={400} lit={hot === 0} />
      <Node k="t10-image1" x={A.IX} y={A.IY} icon="layers" size={A.S} label="Image" on={s(1)} lit={hot === 0} loop="bob" d={0.4} />
      <Wire pts={A_W3} on={s(2)} head={10} lit={hot === 1} />
      <Show on={s(2)} delay={300} style={{ ...box(A.IX - 34 - 14, upY - 17, 34, 34), zIndex: 4 }}>
        <div data-k="t10-push1" className={held ? undefined : loop('up', 1.8, '0%, 100% { transform: translateY(3px) } 50% { transform: translateY(-3px) }')}>
          <Plinth size={34} lit={hot === 1}><Ico3D name="upload" size={24} loop="none" /></Plinth>
        </div>
      </Show>
      <Node k="t10-registry1" x={A.IX} y={A.RY} icon="database" size={A.S} label="Registry" on={s(2)} lit={hot === 1} loop="pulse" d={0.8} />
      <Wire pts={A_W4} on={s(2)} head={10} delay={500} />
      <Node k="t10-deploy1" x={A.DX} y={A.RY} icon="rocket" size={A.S} label="Deploy" on={s(2)} loop="float" d={1.2} />
      <Token cls={A_RIDE} on={done && !instant} size={11} square />
    </Frame>
  )
}

/* ------------------------------------------------------------------ C_T11: building the image in CI */

const B = { W: 526, H: 270, JX: 130, JY: 0, JW: 272, JH: 270, CY: 176, S: 60 }
const B_DOC: Pt = [56, B.CY]
const B_LAP: Pt = [56, 66]
const B_DKR: Pt = [B.JX + 66, B.CY]
const B_IMG: Pt = [B.JX + 200, B.CY]
const B_OUT: Pt = [480, B.CY]
const B_W1: Pt[] = [[B_DOC[0] + B.S / 2, B.CY], [B_DKR[0] - B.S / 2 - 2, B.CY]]
const B_W2: Pt[] = [[B_DKR[0] + B.S / 2, B.CY], [B_IMG[0] - B.S / 2 - 2, B.CY]]
const B_W3: Pt[] = [[B_IMG[0] + B.S / 2, B.CY], [B_OUT[0] - 26, B.CY]]
const B_W4: Pt[] = [[B_DOC[0], B.CY - B.S / 2], [B_LAP[0], B_LAP[1] + B.S / 2 + 26]]
const B_RIDE = K.ride('t11', [B_DOC, B_DKR, B_IMG], 0.2, 2.2, 3.6)
const SLAB_NEW = loop('slab', 3.6, '0%, 30% { transform: translateY(-14px); opacity: 0 } 50%, 88% { transform: none; opacity: 1 } 100% { transform: none; opacity: 0 }')

function Slab({ y, cached, on, k, cls }: { y: number; cached: boolean; on: boolean; k: string; cls?: string }) {
  return (
    <Show on={on} style={{ ...box(B_IMG[0] - 44, y, 88, 16), zIndex: 3 }}>
      <div data-k={k} className={cls} style={{ position: 'relative', width: 88, height: 16, borderRadius: 6, background: cached ? 'linear-gradient(180deg,#FFFFFF,#E4ECFF)' : `linear-gradient(180deg,${colors.brand}40,${colors.brand}70)`, boxShadow: 'inset 0 0 0 1.5px #C5D3F3, 0 6px 12px -8px rgba(31,64,140,0.5)' }}>
        {cached && <span style={{ position: 'absolute', right: -10, top: -6 }}><Ico3D name="check" size={22} loop="pulse" /></span>}
      </div>
    </Show>
  )
}

const C_T11: Fig = (p) => {
  const { held, s, done } = useBuild(p)
  const instant = useInstant()
  return (
    <Frame w={B.W} h={B.H}>
      {/* the build job: dashed outline, everything it makes stays inside */}
      <Show on={s(1)} style={{ ...box(B.JX, B.JY, B.JW, B.JH), zIndex: 1 }}>
        <div data-k="t11-job1" style={{ position: 'absolute', inset: 0, borderRadius: 18, border: `2px dashed ${colors.brand}`, background: '#F6F9FF' }} />
        <span data-k="t11-job-tag" style={{ ...heading(16, colors.brandDeep), position: 'absolute', left: 20, top: 16 }}>Build Job</span>
      </Show>
      <Node k="t11-dockerfile1" x={B_DOC[0]} y={B_DOC[1]} icon="doc" size={B.S} label="Dockerfile" on={s(1)} loop="float" />
      <Wire pts={B_W1} on={s(1)} head={9} delay={300} />
      <Node k="t11-docker1" x={B_DKR[0]} y={B_DKR[1]} mark={dockerMark} size={B.S} label="Docker" on={s(1)} />
      {/* the layers: two from the cache (ticks), one new each run */}
      <Show on={s(2)} style={{ ...box(B_IMG[0] - 60, 40, 120, 18), zIndex: 3, display: 'grid', placeItems: 'center' }}>
        <span data-k="t11-cache-tag" style={tag(14)}>Cache</span>
      </Show>
      <Slab k="t11-layer1" y={64} cached={false} on={s(2)} cls={done && !instant ? SLAB_NEW : undefined} />
      <Slab k="t11-layer2" y={84} cached on={s(2)} />
      <Slab k="t11-layer3" y={104} cached on={s(2)} />
      <Wire pts={B_W2} on={s(3)} head={9} />
      <Node k="t11-image1" x={B_IMG[0]} y={B_IMG[1]} icon="image" size={B.S} label="Local Image" on={s(3)} loop="bob" d={0.5} />
      {/* not yet reachable outside the job: a dashed, refused path through the job's edge */}
      <Wire pts={B_W3} on={s(3)} head={0} width={2} dash="5 6" color={MUTED} delay={300} />
      <Show on={s(3)} delay={400} style={{ ...box(B.JX + B.JW - 15, B.CY - 15, 30, 30), zIndex: 5 }}>
        <div data-k="t11-stop1" className={held ? undefined : loop('stop', 2.4, '0%, 100% { transform: scale(1) } 50% { transform: scale(1.1) }')}>
          <Ico3D name="stop" size={30} loop="none" />
        </div>
      </Show>
      <Node k="t11-outside1" x={B_OUT[0]} y={B_OUT[1]} icon="globe" size={48} label="Outside" on={s(3)} dim loop="none" tagW={90} />
      {/* the same Dockerfile on the developer's machine */}
      <Wire pts={B_W4} on={s(4)} head={9} />
      <Node k="t11-laptop1" x={B_LAP[0]} y={B_LAP[1]} icon="laptop" size={B.S} label="Developer" on={s(4)} loop="float" d={0.9} tagW={110} />
      <Token cls={B_RIDE} on={done && !instant} size={11} square />
    </Frame>
  )
}

/* ------------------------------------------------------------------ C_T14 / C_T14B: three scan types */

const C = { W: 526, H: 340, CY: 170, S: 52, PCX: 40, BX: 132, TX: 222, CX: 284, CW: 134, CH: 82, DX: 488 }
const C_CARD_Y = [16, C.CY - C.CH / 2, C.H - 16 - C.CH]
const C_JIN = C.TX + C.S / 2 + 16
const C_JOUT = C.CX + C.CW + 18
const C_LANES: Pt[][] = C_CARD_Y.map((y) => [[C.TX + C.S / 2, C.CY], [C_JIN, C.CY], [C_JIN, y + C.CH / 2], [C.CX - 2, y + C.CH / 2]])
const C_OUTS: Pt[][] = C_CARD_Y.map((y) => [[C.CX + C.CW, y + C.CH / 2], [C_JOUT, y + C.CH / 2], [C_JOUT, C.CY], [C.DX - C.S / 2 - 2, C.CY]])
const C_WBT: Pt[] = [[C.BX + C.S / 2, C.CY], [C.TX - C.S / 2 - 2, C.CY]]
const C_WPC: Pt[] = [[C.PCX + 22, C.CY], [C.BX - C.S / 2 - 2, C.CY]]
const C_RIDES = C_CARD_Y.map((y, i) => K.ride(`t14-${i}`, [[C.BX, C.CY], [C_JIN, C.CY], [C_JIN, y + C.CH / 2], [C.CX + 30, y + C.CH / 2], [C.CX + C.CW - 30, y + C.CH / 2], [C_JOUT, y + C.CH / 2], [C_JOUT, C.CY], [C.DX, C.CY]], 0.3 + i * 1.6, 3.6 + i * 1.6, 6.6))
const SCANS: { icon: Ico3DName; label: string }[] = [{ icon: 'package', label: 'Dependency' }, { icon: 'container', label: 'Image' }, { icon: 'key', label: 'Secret' }]

function Checkpoint({ i, y, on, lit, k, flag }: { i: number; y: number; on: boolean; lit: boolean; k: string; flag: boolean }) {
  const sc = SCANS[i]
  return (
    <Panel x={C.CX} y={y} w={C.CW} h={C.CH} on={on} lit={lit} radius={16}>
      <div data-k={k} style={{ position: 'absolute', left: 16, top: 12, right: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Plinth size={42}><Ico3D name={sc.icon} size={30} loop="bob" d={i * 0.5} badge={flag ? 'alert' : undefined} /></Plinth>
        <Plinth size={42}><Ico3D name="gate" size={30} loop="pulse" d={i * 0.5 + 0.3} badge={flag ? undefined : 'check'} /></Plinth>
      </div>
      <span data-k={`${k}-tag`} style={{ ...tag(14), position: 'absolute', left: 0, right: 0, top: 60 }}>{sc.label}</span>
    </Panel>
  )
}

function ScanStrip({ p, extra }: { p: Record<string, unknown>; extra: boolean }) {
  const { hot, s, done } = useBuild(p)
  const instant = useInstant()
  const id = extra ? 't14b' : 't14'
  /* T14: point 1 dependency, point 2 image (secret arrives with it). T14-B: the strip is all there; point 1 secret,
     point 2 every gate before deployment, and the pre-commit secret gate. */
  const showCard = (i: number) => (extra ? true : i === 0 ? s(1) : s(2))
  const litCard = (i: number) => (extra ? (hot === 0 && i === 2) || hot === 1 : hot === i)
  const pre = extra && s(2)
  /* T14 has no pre-commit slot: the strip is shifted left by half of it, so it sits centred in the stage */
  return (
    <Frame w={C.W} h={C.H}>
      <div style={{ position: 'absolute', inset: 0, transform: extra ? undefined : 'translateX(-46px)' }}>
      {extra && (
        <>
          <Show on={pre} style={{ ...box(C.PCX - 50, C.CY - 22, 100, 70), zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div data-k={`${id}-precommit1`}><Plinth size={44} lit={hot === 1}><Ico3D name="key" size={30} loop="bob" d={0.6} badge="check" /></Plinth></div>
            <span data-k={`${id}-precommit-tag`} style={tag(14)}>Pre-Commit</span>
          </Show>
          <Wire pts={C_WPC} on={pre} head={9} delay={300} lit={hot === 1} />
        </>
      )}
      <Node k={`${id}-build1`} x={C.BX} y={C.CY} icon="gear" size={C.S} label="Build" on={extra || s(1)} loop="spin" tagW={80} />
      <Wire pts={C_WBT} on={extra || s(1)} head={9} delay={200} />
      <Node k={`${id}-test1`} x={C.TX} y={C.CY} icon="checklist" size={C.S} label="Test" on={extra || s(1)} loop="bob" d={0.3} tagW={80} />
      {C_LANES.map((pts, i) => <Wire key={`l${i}`} pts={pts} on={showCard(i)} head={9} delay={300} lit={litCard(i)} />)}
      {C_OUTS.map((pts, i) => <Wire key={`o${i}`} pts={pts} on={showCard(i)} head={i === 1 ? 10 : 0} delay={500} lit={litCard(i)} />)}
      <Junction x={C_JIN} y={C.CY} on={extra || s(1)} />
      <Junction x={C_JOUT} y={C.CY} on={extra || s(1)} />
      {C_CARD_Y.map((y, i) => <Checkpoint key={i} i={i} y={y} k={`${id}-scan${i + 1}`} on={showCard(i)} lit={litCard(i)} flag={!extra && hot === i} />)}
      <Node k={`${id}-deploy1`} x={C.DX} y={C.CY} icon="rocket" size={C.S} label="Deploy" on={extra || s(1)} loop="float" d={1} tagW={80} />
      {C_RIDES.map((c, i) => <Token key={i} cls={c} on={done && !instant} size={10} square />)}
      </div>
    </Frame>
  )
}

const C_T14: Fig = (p) => <ScanStrip p={p} extra={false} />
const C_T14B: Fig = (p) => <ScanStrip p={p} extra />

const LOCAL_CSS = `
.cc-still .s23c-a, .deck-thumb .s23c-a { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .s23c-a { animation: none !important; } }
`
void ORANGE

export const figures: Record<string, Fig> = { C_T10, C_T11, C_T14, C_T14B }
export const css = K.css() + '\n' + KF.join('\n') + LOCAL_CSS
