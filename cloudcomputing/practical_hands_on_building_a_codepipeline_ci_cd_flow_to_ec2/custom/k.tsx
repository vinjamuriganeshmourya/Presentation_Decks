import type { ReactNode } from 'react'
import { colors } from '@/design/tokens'
import { Ico3D, type Ico3DName, type Loop } from '@/engine/icons3d'
import { Frame, Plinth, MarkTile, Panel, Wire, Token, Show, keyframes, tag, useHot, useHeld, FONT, PAD, EASE, ORANGE, type Pt } from '@/engine/figkit'
import { Rich } from '@/engine/icon'
import { useInstant } from '@/motion/instant'
import pipelineMark from '../images/aws-codepipeline.svg'
import buildMark from '../images/aws-codebuild.svg'
import ecrMark from '../images/aws-ecr.svg'
import ec2Mark from '../images/aws-ec2.svg'
import iamMark from '../images/aws-iam.svg'
import ssmMark from '../images/aws-systems-manager.svg'
import s3Mark from '../images/aws-s3.svg'
import githubMark from '../images/tech-github.png'
import dockerMark from '../images/tech-docker.svg'

/*
 * SESSION 23 · PRACTICAL (Building a CodePipeline CI/CD Flow to EC2) · builder K (file k)
 * Standing corrections 8, 13-20: 3D icons and official marks on white tiles (marks never move), >= 20 px equal padding
 * in every card, orthogonal wires from the box constants with flow dots after the build, the lit item walking
 * last -> first -> ... after the build, held frames complete with nothing lit and nothing moving. Every word is the TR's
 * (slides 22-23) or a product name it names. Loops are transform / opacity on HTML elements only. Prefix `s23k-`.
 *
 *   slide 3   K_P22   1000 x 320  local folder (static website) -> GitHub push -> pipeline -> running container on EC2
 *   slide 4   K_P22B  1100 x 280  the four stages Source / Build / Manual Approval / Deploy as stage cards on one wire
 *   slide 5   K_P22C  1100 x 300  the five things needed first, one card each
 *   slides 6-9 K_P23  1100 x 420  TR steps 1-10 (3 / 2 / 2 / 3 a frame) on a horizontal spine, cards zig-zagging
 */

type Fig = (p: Record<string, unknown>) => ReactNode
type Item = { text: string; icon?: string }
const K = keyframes('s23k')
const INK = colors.ink

/** the build: the step, the lit item, held. The walk after the build starts on the LAST item (S18 fix). */
function useBuild(p: Record<string, unknown>, period: number) {
  const cnt = Number(p.steps ?? 1)
  const raw0 = Number(p.step ?? 0)
  const held = useHeld()
  const step = held ? cnt : raw0
  const raw = useHot(cnt, raw0, period)
  const hot = held ? -1 : raw >= 0 && raw0 >= cnt ? (raw + cnt - 1) % cnt : raw
  return { step, hot, held, s: (n: number) => step >= n, done: !held && raw0 >= cnt }
}

const MARKS: Record<string, string> = {
  'aws-codepipeline.svg': pipelineMark, 'aws-codebuild.svg': buildMark, 'aws-ecr.svg': ecrMark, 'aws-ec2.svg': ec2Mark,
  'aws-iam.svg': iamMark, 'aws-systems-manager.svg': ssmMark, 'aws-s3.svg': s3Mark, 'tech-github.png': githubMark,
  'tech-docker.svg': dockerMark,
}
const LOOPS: Loop[] = ['bob', 'float', 'tilt', 'pulse', 'bob', 'float']
function ItemTile({ icon, size, d, lit = false }: { icon?: string; size: number; d: number; lit?: boolean }) {
  if (icon?.startsWith('img:')) {
    const ref = icon.slice(4)
    const key = Object.keys(MARKS).find((k) => ref.endsWith(k) || ref.includes(k.replace(/\.[a-z]+$/, '')))
    return <MarkTile src={key ? MARKS[key] : ref} size={size} lit={lit} />
  }
  const name = (icon?.startsWith('i3d:') ? icon.slice(4) : 'doc') as Ico3DName
  return (
    <Plinth size={size} lit={lit}>
      <Ico3D name={name} size={Math.round(size * 0.72)} loop={LOOPS[Math.round(d) % LOOPS.length]} d={d * 0.45} />
    </Plinth>
  )
}

const Icon = ({ name, size, loop = 'bob', d = 0, lit = false }: { name: Ico3DName; size: number; loop?: Loop; d?: number; lit?: boolean }) => (
  <Plinth size={size} lit={lit}><Ico3D name={name} size={Math.round(size * 0.72)} loop={loop} d={d} /></Plinth>
)

/** a tile with its tag under it */
function Named({ children, label, k, size = 14 }: { children: ReactNode; label: string; k: string; size?: number }) {
  return (
    <div data-k={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}>
      {children}
      <span style={tag(size)}>{label}</span>
    </div>
  )
}

const Col = ({ children, gap = 16 }: { children: ReactNode; gap?: number }) => (
  <div style={{ position: 'absolute', inset: PAD, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap }}>{children}</div>
)

/* ================================================================== slide 3 · K_P22 · the practical goal */

/*
 * 1000 x 320. Four cards on one row (x 20..980, y 20..300), each 195 wide, 60 apart; wires card edge to card edge on
 * the row's centre line (y 160). Step 1: the local folder card and the GitHub card with the push wire between them;
 * step 2: the pipeline card; step 3: the EC2 card with the running container. After the build the site token rides
 * folder -> GitHub -> pipeline -> EC2 and the lit card walks.
 */
const G = { W: 1000, H: 320, CW: 195, GAP: 60, Y: PAD, CH: 280 }
const G_X = [0, 1, 2, 3].map((i) => PAD + i * (G.CW + G.GAP))
const G_CY = G.Y + G.CH / 2
const G_WIRES: Pt[][] = [0, 1, 2].map((i) => [[G_X[i] + G.CW, G_CY], [G_X[i + 1], G_CY]])
const G_T = 4.4
const G_RIDE = G_WIRES.map((w, i) => K.ride(`p22-${i}`, [w[0], [w[1][0] - 10, G_CY]], 0.2 + i * 1.2, 1.0 + i * 1.2, G_T))

const K_P22: Fig = (p) => {
  const { hot, s, done } = useBuild(p, 1800)
  /* card i belongs to step: 1, 1, 2, 3 */
  const st = [1, 1, 2, 3]
  const lit = (i: number) => hot >= 0 && st[i] - 1 === hot
  return (
    <Frame w={G.W} h={G.H}>
      <Panel x={G_X[0]} y={G.Y} w={G.CW} h={G.CH} on={s(1)} lit={lit(0)}>
        <Col>
          <Named k="p22-folder1" label="Local Folder"><Icon name="folder" size={64} /></Named>
          <Named k="p22-site1" label="Static Website"><Icon name="webpage" size={56} loop="float" d={0.6} /></Named>
        </Col>
      </Panel>
      <Wire pts={G_WIRES[0]} head={10} on={s(1)} lit={lit(1)} delay={200} />
      <Panel x={G_X[1]} y={G.Y} w={G.CW} h={G.CH} on={s(1)} lit={lit(1)} delay={250}>
        <Col>
          <Named k="p22-github1" label="GitHub Push">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <MarkTile src={githubMark} size={72} />
              <Icon name="upload" size={48} loop="bob" d={0.3} />
            </div>
          </Named>
        </Col>
      </Panel>
      <Wire pts={G_WIRES[1]} head={10} on={s(2)} lit={lit(2)} delay={100} />
      <Panel x={G_X[2]} y={G.Y} w={G.CW} h={G.CH} on={s(2)} lit={lit(2)} delay={150}>
        <Col>
          <Named k="p22-pipeline1" label="Pipeline"><MarkTile src={pipelineMark} size={80} /></Named>
        </Col>
      </Panel>
      <Wire pts={G_WIRES[2]} head={10} on={s(3)} lit={lit(3)} delay={100} />
      <Panel x={G_X[3]} y={G.Y} w={G.CW} h={G.CH} on={s(3)} lit={lit(3)} delay={150}>
        <Col>
          <Named k="p22-ec21" label="EC2"><MarkTile src={ec2Mark} size={64} /></Named>
          <Named k="p22-container1" label="Running Container"><Icon name="container" size={56} loop="pulse" d={0.4} /></Named>
        </Col>
      </Panel>
      {G_RIDE.map((cls) => <Token key={cls} cls={cls} on={done} />)}
    </Frame>
  )
}

/* ================================================================== slide 4 · K_P22B · the four stages */

/*
 * 1100 x 280. Four stage cards (230 wide, 46.7 apart, y 20..260) on one wire through the cards' heading line. Each
 * card: the stage name (the TR's), then its main mark, then a row of the parts the TR names for it. One stage a press;
 * after the build a token rides the wire and the lit stage walks.
 */
const B = { W: 1100, H: 280, CW: 230, Y: PAD, CH: 240 }
const B_GAP = (B.W - PAD * 2 - B.CW * 4) / 3
const B_X = [0, 1, 2, 3].map((i) => PAD + i * (B.CW + B_GAP))
const B_WY = B.Y + 46
const B_WIRES: Pt[][] = [0, 1, 2].map((i) => [[B_X[i] + B.CW, B_WY], [B_X[i + 1], B_WY]])
const B_RIDE = B_WIRES.map((w, i) => K.ride(`p22b-${i}`, [w[0], [w[1][0] - 10, B_WY]], 0.2 + i * 1.1, 0.8 + i * 1.1, 4))

type Stage = { name: string; main: ReactNode; mainTag: string; parts: { node: ReactNode; label: string }[] }
const STAGES: Stage[] = [
  { name: 'Source', main: <MarkTile src={githubMark} size={60} />, mainTag: 'GitHub', parts: [] },
  {
    name: 'Build', main: <MarkTile src={buildMark} size={60} />, mainTag: 'CodeBuild',
    parts: [
      { node: <Icon name="layers" size={40} loop="bob" d={0.5} />, label: 'Image' },
      { node: <MarkTile src={ecrMark} size={40} />, label: 'ECR' },
    ],
  },
  { name: 'Manual Approval', main: <Icon name="stamp" size={60} loop="tilt" d={0.2} />, mainTag: 'Approval', parts: [] },
  {
    name: 'Deploy', main: <MarkTile src={ssmMark} size={60} />, mainTag: 'Systems Manager',
    parts: [
      { node: <MarkTile src={ec2Mark} size={40} />, label: 'EC2' },
      { node: <Icon name="container" size={40} loop="pulse" d={0.7} />, label: 'Container' },
    ],
  },
]

const K_P22B: Fig = (p) => {
  const { hot, s, done } = useBuild(p, 1700)
  return (
    <Frame w={B.W} h={B.H}>
      {STAGES.map((g, i) => (
        <div key={g.name}>
          {i > 0 && <Wire pts={B_WIRES[i - 1]} head={10} on={s(i + 1)} lit={hot === i} delay={80} />}
          <Panel x={B_X[i]} y={B.Y} w={B.CW} h={B.CH} on={s(i + 1)} lit={hot === i} delay={i > 0 ? 160 : 0}>
            <div data-k={`p22-b-stage${i + 1}`} style={{ position: 'absolute', inset: PAD, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 18, lineHeight: '26px', height: 26, color: colors.brandDeep, whiteSpace: 'nowrap' }}>{g.name}</span>
              <Named k={`p22-b-main${i + 1}`} label={g.mainTag}>{g.main}</Named>
              {g.parts.length > 0 && (
                <div style={{ display: 'flex', gap: 18 }}>
                  {g.parts.map((q, j) => <Named key={q.label} k={`p22-b-part${i * 2 + j + 1}`} label={q.label} size={13}>{q.node}</Named>)}
                </div>
              )}
            </div>
          </Panel>
        </div>
      ))}
      {B_RIDE.map((cls) => <Token key={cls} cls={cls} on={done} />)}
    </Frame>
  )
}

/* ================================================================== slide 5 · K_P22C · needed first */

/* 1100 x 300. Five cards (196 wide, 20 apart, y 20..280), one a press, no wires (a list, not a flow). */
const C = { W: 1100, H: 300, CW: 196, GAP: 20, Y: PAD, CH: 260 }
const C_X = [0, 1, 2, 3, 4].map((i) => PAD + i * (C.CW + C.GAP))
const NEEDS: { k: string; parts: { node: ReactNode; label: string }[] }[] = [
  { k: 'repo', parts: [{ node: <MarkTile src={githubMark} size={72} />, label: 'GitHub Repository' }] },
  { k: 'registry', parts: [{ node: <MarkTile src={ecrMark} size={72} />, label: 'ECR Image Registry' }] },
  { k: 'server', parts: [{ node: <MarkTile src={ec2Mark} size={60} />, label: 'EC2 Server' }, { node: <MarkTile src={iamMark} size={52} />, label: 'IAM Roles' }] },
  { k: 'build', parts: [{ node: <MarkTile src={buildMark} size={72} />, label: 'CodeBuild Project' }] },
  { k: 'pipeline', parts: [{ node: <MarkTile src={pipelineMark} size={60} />, label: 'CodePipeline' }, { node: <Icon name="stamp" size={52} loop="tilt" d={0.3} />, label: 'Manual Approval Stage' }] },
]

const K_P22C: Fig = (p) => {
  const { hot, s } = useBuild(p, 1700)
  return (
    <Frame w={C.W} h={C.H}>
      {NEEDS.map((n, i) => (
        <Panel key={n.k} x={C_X[i]} y={C.Y} w={C.CW} h={C.CH} on={s(i + 1)} lit={hot === i}>
          <Col gap={18}>
            {n.parts.map((q, j) => <Named key={q.label} k={`p22-c-${n.k}${j + 1}`} label={q.label}>{q.node}</Named>)}
          </Col>
        </Panel>
      ))}
    </Frame>
  )
}

/* ================================================================== slides 6-9 · K_P23 · the major steps */

/*
 * 1100 x 420, the Session 19 spine (user review 2026-11-27) made for the TR's long steps: one card width (516) on all
 * four frames, so a step reads the same wherever it falls. The spine runs across the middle (y 230); one numbered node
 * per step on it (the TR's numbers, `start` ..). Odd cards above, even below, each joined to its node by a stub; card
 * centres evenly spaced with the outer cards PAD from the frame edge: three steps put cards 1 and 3 above (28 apart)
 * and 2 below; two steps are a centred pair 400 apart, 1 above and 2 below. Card height 156 (PAD to the stub, the stub to H - PAD). Each press:
 * the spine fills to that node, the node fills, its card arrives. After the build a dot rides the filled spine and the
 * lit node + card walk last -> first. Held: all shown, spine full, nothing lit. Fill = scaleX on an HTML bar.
 */
const T = { W: 1100, H: 420, SY: 210, NODE: 44, STUB: 12, TS: 48, CW: 516, FONT: 15.5 }
const T_TOP = T.SY - T.NODE / 2 - T.STUB
const T_BOT = T.SY + T.NODE / 2 + T.STUB
const T_CH = T_TOP - PAD
function tLayout(n: number) {
  /* three steps span the frame; two steps sit as a centred pair, 400 apart, so the frame has no hole in the middle */
  const pitch = n > 2 ? (T.W - PAD * 2 - T.CW) / (n - 1) : 400
  const c0 = T.W / 2 - (pitch * (n - 1)) / 2
  const cx = Array.from({ length: n }, (_, i) => c0 + i * pitch)
  const ride = K.ride(`spine${n}`, [[cx[0], T.SY], [cx[n - 1], T.SY]], 0.1, 0.9 * n, 0.9 * n + 0.6)
  return { n, cx, ride }
}
const LAYOUT: Record<number, ReturnType<typeof tLayout>> = { 2: tLayout(2), 3: tLayout(3) }
const SLIDE_ID: Record<number, string> = { 1: 'p23', 4: 'p23-b', 6: 'p23-c', 8: 'p23-d' }

const K_P23: Fig = (p) => {
  const items = (p.items as Item[] | undefined) ?? []
  const start = Number(p.start ?? 1)
  const lay = LAYOUT[items.length] ?? tLayout(Math.max(items.length, 2))
  const { step, hot, s, done, held } = useBuild(p, 2400)
  const instant = useInstant()
  const { n, cx } = lay
  const sid = SLIDE_ID[start] ?? `p23-${start}`
  const x0 = cx[0]
  const len = cx[n - 1] - x0
  const fill = held ? 1 : step <= 1 ? 0 : (cx[Math.min(step, n) - 1] - x0) / len
  const tr = instant ? 'none' : `transform 700ms ${EASE}`
  return (
    <Frame w={T.W} h={T.H}>
      <div style={{ position: 'absolute', left: x0, top: T.SY - 3, width: len, height: 6, borderRadius: 3, background: '#D9E3F7' }} />
      <div data-k={`${sid}-spine1`} style={{ position: 'absolute', left: x0, top: T.SY - 3, width: len, height: 6, borderRadius: 3, background: colors.brand, transformOrigin: '0 50%', transform: `scaleX(${fill})`, transition: tr }} />
      <Token cls={lay.ride} on={done} />
      {cx.map((x, i) => {
        const up = i % 2 === 0
        const on = s(i + 1)
        const lit = hot === i
        const y = up ? PAD : T_BOT
        const stubY = up ? T_TOP : T.SY + T.NODE / 2
        return (
          <div key={i}>
            <Show on={on} lift={0} style={{ position: 'absolute', left: x - 1.5, top: stubY, width: 3, height: T.STUB, zIndex: 1 }}>
              <div style={{ width: 3, height: T.STUB, borderRadius: 2, background: lit ? ORANGE : colors.brand, transition: instant ? 'none' : `background-color 420ms ${EASE}` }} />
            </Show>
            <div data-k={`${sid}-node${i + 1}`} style={{ position: 'absolute', left: x - T.NODE / 2, top: T.SY - T.NODE / 2, width: T.NODE, height: T.NODE, zIndex: 4, borderRadius: 99, display: 'grid', placeItems: 'center', background: '#FFFFFF',
              boxShadow: `inset 0 0 0 ${lit ? 3 : 2.5}px ${lit ? ORANGE : on ? colors.brand : '#C9D6F0'}, 0 8px 18px -10px rgba(31,64,140,0.55)`,
              transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
              <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 22, lineHeight: 1, color: on ? colors.brand : colors.muted, transition: instant ? 'none' : `color 420ms ${EASE}` }}>{start + i}</span>
            </div>
            <Panel x={x - T.CW / 2} y={y} w={T.CW} h={T_CH} on={on} lit={lit} radius={18} delay={120}>
              <div data-k={`${sid}-card${i + 1}`} style={{ position: 'absolute', inset: PAD, display: 'flex', alignItems: 'center', gap: 14 }}>
                <ItemTile icon={items[i]?.icon} size={T.TS} d={i + start} />
                <span style={{ fontFamily: FONT, fontWeight: 500, fontSize: T.FONT, lineHeight: 1.42, color: INK, textAlign: 'left', minWidth: 0 }}><Rich text={items[i]?.text ?? ''} /></span>
              </div>
            </Panel>
          </div>
        )
      })}
    </Frame>
  )
}

export const figures: Record<string, Fig> = { K_P22, K_P22B, K_P22C, K_P23 }
export const css = K.css()
