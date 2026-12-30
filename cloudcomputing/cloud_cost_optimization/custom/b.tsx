import type { CSSProperties, ReactNode } from 'react'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { EASE, ORANGE, Frame as Full, Show, Panel, Plinth, MarkTile, Wire, Token, tag, useCycle, type Pt } from '@/engine/figkit'
import { useInstant } from '@/motion/instant'
import { K, Frame, Tray, loop, useBuild, box, Over, Node, Tag, Curve, Axes, Dot, Lines, Win, Pill, Coin, CoinToken, Bars, Area, Head, plot, smooth, tc, BLINK, PULSE, RING, BLUE, GREEN, RED, TEAL, NAVY, GREY, type Fig } from './kit'
import ce from '../images/aws-cost-explorer.svg'
import cur from '../images/aws-cost-and-usage-report.svg'
import budgets from '../images/aws-budgets.svg'
import sp from '../images/aws-savings-plans.svg'
import ec2 from '../images/aws-ec2.svg'
import rds from '../images/aws-rds.svg'
import sns from '../images/aws-sns.svg'
import cw from '../images/aws-cloudwatch.svg'
import ta from '../images/aws-trusted-advisor.svg'
import co from '../images/aws-compute-optimizer.svg'
import iam from '../images/aws-iam.svg'
import org from '../images/aws-organizations.svg'
import eip from '../images/aws-elastic-ip.svg'
import volume from '../images/aws-ebs-volume.svg'
import snap from '../images/aws-ebs-snapshot.svg'

/* SESSION 31, sections 4-5 (slides T10-T17C). Everything is in by 2.5 s; no figure follows the lit point (correction 20). */

/** the lit card of a slide whose points are the visual (Session 29) */
function Card({ x, y = 0, w, h, on, lit, children, dk }: { x: number; y?: number; w: number; h: number; on: boolean; lit: boolean; children?: ReactNode; dk: string }) {
  const instant = useInstant()
  const skin: CSSProperties = { position: 'absolute', inset: 0, borderRadius: 20, background: 'linear-gradient(180deg,#FFFFFF,#F6F9FF)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, boxShadow: lit ? `0 0 0 3px ${BLUE}, 0 18px 32px -18px rgba(45,99,251,0.75)` : '0 0 0 1.5px #D3DEF6, 0 16px 30px -20px rgba(31,64,140,0.5)' }
  return <Show on={on} style={{ ...box(x, y, w, h), zIndex: 3 }}><div data-k={dk} style={skin} />{children}</Show>
}
const NEEDLE = loop('needle31', 3, '0%,100% { transform: rotate(-48deg) } 55%,70% { transform: rotate(46deg) }')
const HIT = loop('hit', 2.4, '0%,55%,100% { transform: scale(1) } 68% { transform: scale(1.2) } 80% { transform: scale(0.96) }')
const FALL = loop('fall', 2.4, '0% { transform: translateY(-52px); opacity: 0 } 18% { opacity: 1 } 62% { transform: translateY(0); opacity: 1 } 74%,100% { transform: translateY(12px); opacity: 0 }')

/* ---------------------------------------------------------------- T10: the three layers */
const T10: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const line = plot(34, 24, 30, 274, 96, (t) => 0.3 + 0.12 * Math.sin(t * 19) + (Math.abs(t - 0.67) < 0.05 ? 0.58 : 0))
  const pic = [
    <>
      <svg width={322} height={172} style={{ position: 'absolute', inset: 0 }}>
        <path d="M 71 140 A 90 90 0 0 1 251 140" fill="none" stroke="#D3DFF9" strokeWidth={26} strokeLinecap="round" />
        <path d="M 71 140 A 90 90 0 0 1 206 62" fill="none" stroke={BLUE} strokeWidth={26} strokeLinecap="round" />
        <path d="M 226 77 A 90 90 0 0 1 251 140" fill="none" stroke={ORANGE} strokeWidth={26} strokeLinecap="round" />
      </svg>
      <span className={live ? NEEDLE : undefined} style={{ ...box(158, 74, 6, 66), transformOrigin: '50% 100%', transform: 'rotate(46deg)', borderRadius: 9, background: NAVY }} /><i style={{ ...box(150, 129, 22, 22), borderRadius: 99, background: NAVY }} />
      <span className={live ? RING : undefined} style={box(262, 18, 40, 40)}><Ico3D name="bell" size={40} loop="none" /></span>
    </>,
    <>
      <Area top={plot(14, 24, 30, 274, 96, (t) => 0.5 + 0.08 * Math.sin(t * 19))} low={plot(14, 24, 30, 274, 96, (t) => 0.1 + 0.08 * Math.sin(t * 19))} />
      <Curve pts={line} width={4} straight />
      <span className={live ? PULSE : undefined} style={{ ...box(224, 18, 36, 36), zIndex: 6 }}><Ico3D name="warn" size={36} loop="none" /></span>
      <span style={{ ...box(24, 146, 274, 2.5), borderRadius: 9, background: '#9DB0D6' }} />
    </>,
    <>
      <div style={{ ...box(121, 72, 80, 84), zIndex: 5 }}><Ico3D name="trash" size={84} loop="none" /></div>
      {([['server', 46, 0], ['disk', 136, 0.8], ['receipt', 226, 1.6]] as const).map(([n, x, d], i) => (
        <span key={n} className={live && i === 1 ? FALL : undefined} style={{ ...box(x, i === 1 ? 16 : 56, 50, 50), zIndex: 4 }}><Ico3D name={n as Ico3DName} size={50} loop={i === 1 ? 'none' : 'bob'} d={d} /></span>
      ))}
    </>,
  ]
  return (
    <div style={{ position: 'relative', width: 1110, height: 322 }}>
      {((p.points as string[]) ?? []).map((n, i) => (
        <Card key={n} dk={`t10-layer${i + 1}`} x={i * 378} w={354} h={322} on={s(i + 1)} lit={lit === i + 1}>
          <div data-k={`t10-picture${i + 1}`} style={{ ...box(16, 16, 322, 172), borderRadius: 14, background: '#EDF3FF', overflow: 'hidden' }}>{pic[i]}</div>
          <div style={{ ...box(18, 210, 318, 90), display: 'flex', alignItems: 'center', gap: 14 }}>
            {i === 0 ? <MarkTile src={budgets} size={54} /> : <Plinth size={54}><Ico3D name={i === 1 ? 'wave' : 'search'} size={40} /></Plinth>}
            <span style={{ ...tag(20), whiteSpace: 'normal', textAlign: 'left', lineHeight: 1.25 }}>{tc(n)}</span>
          </div>
        </Card>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- T10-B: alert, tool, action */
const R10 = [K.ride('t10a', [[262, 166], [346, 166]], 0, 0.9, 2.4), K.ride('t10b', [[762, 166], [846, 166]], 1.1, 2, 2.4)]
const T10B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 830)
  const row = (y: number, w: number, inner: ReactNode, n: string, dk: string, hot = false) => (
    <div key={n} data-k={dk} style={{ ...box(18, y, w, 78), borderRadius: 14, background: hot ? '#DCE7FF' : '#EDF3FF', transition: `background 320ms ${EASE}`, zIndex: 3 }}><div style={box(14, 12, 54, 54)}>{inner}</div><Tag x={84} y={29} w={w - 90} size={18} align="left">{n}</Tag></div>
  )
  const ico = (n: Ico3DName, d = 0, lp: 'bob' | 'swing' | 'pulse' | 'spin' = 'bob') => <Plinth size={54}><Ico3D name={n} size={40} d={d} loop={lp} /></Plinth>
  return (
    <div style={{ position: 'relative', width: 1110, height: 332 }}>
      <Panel x={0} y={52} w={262} h={228} on={s(1)} radius={20}>
        {row(24, 226, ico('bell', 0, 'swing'), 'Budget Alert', 't10b-alert1')}{row(126, 226, ico('wave', 0.4), 'Anomaly Alert', 't10b-alert2')}
      </Panel>
      <Wire pts={[[262, 166], [346, 166]]} on={s(2)} />
      <Panel x={348} y={0} w={414} h={332} on={s(2)} radius={20}>
        {row(22, 378, <MarkTile src={ta} size={54} />, 'Trusted Advisor', 't10b-tool1', c === 0)}{row(127, 378, <MarkTile src={co} size={54} />, 'Compute Optimizer', 't10b-tool2', c === 1)}{row(232, 378, ico('target', 0, 'pulse'), 'Cost Optimization Hub', 't10b-tool3', c === 2)}
      </Panel>
      <Wire pts={[[762, 166], [846, 166]]} on={s(3)} />
      <Panel x={848} y={0} w={262} h={332} on={s(3)} radius={20}>
        {row(22, 226, ico('scale'), 'Resize', 't10b-action1', c === 0)}{row(127, 226, ico('stop', 0.3), 'Stop', 't10b-action2', c === 1)}{row(232, 226, ico('trash', 0.6), 'Delete', 't10b-action3', c === 2)}
      </Panel>
      {live && R10.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
    </div>
  )
}

/* ---------------------------------------------------------------- T11: three budgets, three units */
const GROW = loop('grow', 3.2, '0% { transform: scaleX(0.35) } 70%,90% { transform: scaleX(1) } 100% { transform: scaleX(0.35) }')
const T11: Fig = (p) => {
  const { s, live } = useBuild(p)
  const bar = (x: number, y: number, w: number, k: number, col: string, dk: string) => (
    <div style={{ position: 'absolute', left: x, top: y, zIndex: 4 }}>
      <span style={{ ...box(0, 0, w, 20), borderRadius: 9, background: '#E3EBFB' }} />
      <span data-k={dk} className={live ? GROW : undefined} style={{ ...box(0, 0, w * k, 20), transformOrigin: '0 50%', borderRadius: 9, background: col }} />
      <span style={{ ...box(w * 0.9, -6, 3.5, 32), borderRadius: 9, background: RED }} />
    </div>
  )
  return (
    <Frame w={560} h={358}>
      {([['Cost Budget', 0], ['Usage Budget', 126], ['RI And Savings Plans Budget', 252]] as const).map(([n, y], i) => (
        <Panel key={n} x={0} y={y} w={560} h={106} on={s(i + 1)}>
          <div data-k={`t11-budget${i + 1}`} style={box(20, 24, 58, 58)}>{i === 2 ? <MarkTile src={sp} size={58} /> : <Plinth size={58}><Ico3D name={i ? 'clock' : 'coin'} size={43} loop={i ? 'spin' : 'bob'} /></Plinth>}</div>
          <Tag x={98} y={18} w={300} size={18} align="left">{n}</Tag>
          {i === 0 && <><Tag x={440} y={20} w={100} size={15} color={GREY} align="right">Dollars</Tag>{bar(98, 60, 442, 0.78, `linear-gradient(180deg,#7CA4FF,${BLUE})`, 't11-bar1')}</>}
          {i === 1 && <><Tag x={400} y={20} w={140} size={15} color={GREY} align="right">Instance-Hours</Tag>{bar(98, 60, 442, 0.64, `linear-gradient(180deg,#7CA4FF,${BLUE})`, 't11-bar2')}</>}
          {i === 2 && <>{bar(98, 50, 206, 0.86, TEAL, 't11-bar3')}{bar(334, 50, 206, 0.7, TEAL, 't11-bar4')}<Tag x={98} y={79} w={206} size={15} color={GREY} align="left">Utilization</Tag><Tag x={334} y={79} w={206} size={15} color={GREY} align="left">Coverage</Tag></>}
        </Panel>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T11-B: the console: actual at 80 %, forecast at 100 % */
const RN = [K.ride('t11c', [[142, 310], [234, 310]], 0, 0.9, 1.1)]
const T11B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const X = 74, W0 = 470, B = 226, H0 = 150, yv = (v: number) => B - v * H0
  const act: Pt[] = [[0, 0], [0.12, 0.12], [0.24, 0.22], [0.36, 0.38], [0.48, 0.55], [0.6, 0.8]].map(([a, v]) => [X + a * W0, yv(v)])
  const fc: Pt[] = [[0.6, 0.8], [0.72, 0.92], [0.8, 1], [0.9, 1.09], [1, 1.16]].map(([a, v]) => [X + a * W0, yv(v)])
  return (
    <Full w={572} h={362}>
      <Win dk="t11b-budgets1" x={0} y={0} w={572} h={362} mark={budgets} name="AWS Budgets" on={s(1)}>
        <Axes x={X} y={52} w={W0} h={B - 52} />
        <Curve straight pts={[[X, yv(1)], [X + W0, yv(1)]]} color={RED} width={2.6} on={s(1)} />
        <Curve straight dash="8 7" pts={[[X, yv(0.8)], [X + W0, yv(0.8)]]} color="#8FA3CC" width={2.2} on={s(1)} />
        <Tag x={18} y={yv(1) - 9} w={50} align="right">100%</Tag><Tag x={18} y={yv(0.8) - 9} w={50} align="right">80%</Tag>
        <Curve pts={act} width={4.5} on={s(1)} /><Curve pts={fc} dash="9 8" width={4} color={ORANGE} on={s(1)} delay={300} />
        <Tag x={X + 250} y={176} w={100} size={16} color={BLUE} align="left">Actual</Tag><Tag x={X + 386} y={122} w={84} size={16} color="#D9691C" align="left">Forecasted</Tag>
        {[act[5], fc[2]].map(([x, y], i) => <div key={i}><Dot dk={`t11b-point${i + 1}`} x={x} y={y} r={8} color={i ? ORANGE : BLUE} on={s(1)} delay={300 + i * 160} /><span className={live ? RING : undefined} style={{ ...box(x - 44, y - 36, 34, 34), zIndex: 7 }}><Ico3D name="bell" size={34} loop="none" /></span></div>)}
        <Tag x={X + W0 - 120} y={234} w={120} color={GREY} align="right">Month End</Tag>
        <Tray x={236} y={264} w={308} h={84} />
        <Node dk="t11b-alert1" x={108} y={302} size={58} icon="bell" label="Alert" lp="swing" on={s(2)} w={90} />
        <Wire pts={[[142, 302], [234, 302]]} on={s(2)} />
        <Node dk="t11b-email1" x={318} y={297} size={50} icon="mail" label="Email" lp="float" on={s(2)} w={90} />
        <Node dk="t11b-topic1" x={462} y={297} size={50} mark={sns} label="SNS Topic" on={s(2)} />
      </Win>
      {live && <div style={{ position: 'absolute', left: 0, top: -8 }}><Token cls={RN[0]} tone={ORANGE} /></div>}
    </Full>
  )
}

/* ---------------------------------------------------------------- T11-C: what an action does; an alert is not a cap */
const RACT = [[92, 0], [280, 1], [468, 2]].map(([x, i]) => K.ride(`t11e${i}`, (x === 280 ? [[280, 60], [280, 84]] : [[280, 60], [280, 70], [x, 70], [x, 84]]) as Pt[], i * 0.7, i * 0.7 + 0.8, 2.4))
const T11C: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(5, live, 600)
  const sx = (t: number) => 30 + t * 500, sy = (v: number) => 128 - v * 92
  const pts = plot(16, 30, 36, 500, 92, (t) => 0.12 + 0.92 * t + 0.03 * Math.sin(t * 20))
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={186} on={s(1)}>
        <Show on={s(1)} style={{ ...box(190, 12, 180, 48), zIndex: 4 }}><div data-k="t11c-action1" style={{ height: 48, borderRadius: 13, background: '#E4EDFF', boxShadow: `inset 0 0 0 2px ${BLUE}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}><img src={budgets} alt="" style={{ width: 30, height: 30, borderRadius: 5 }} /><span style={tag(16)}>Budget Action</span></div></Show>
        <Wire pts={[[280, 60], [280, 70], [92, 70], [92, 84]]} head={8} on={s(1)} /><Wire pts={[[280, 60], [280, 84]]} head={8} on={s(1)} /><Wire pts={[[280, 60], [280, 70], [468, 70], [468, 84]]} head={8} on={s(1)} />
        <div style={{ ...box(38, 86, 108, 54), display: 'flex', gap: 8, zIndex: 4 }}><MarkTile src={iam} size={50} /><MarkTile src={org} size={50} /></div>
        <Tag x={12} y={150} w={160} size={15}>Restrictive Policy</Tag>
        {([[ec2, 'Stopped EC2', 280], [rds, 'Stopped RDS', 468]] as const).map(([m, n, x], i) => (
          <div key={n}><div data-k={`t11c-stop${i + 1}`} style={{ ...box(x - 25, 86, 50, 50), zIndex: 4 }}><MarkTile src={m} size={50} /></div><span className={live ? PULSE : undefined} style={{ ...box(x + 10, 112, 28, 28), zIndex: 6 }}><Ico3D name="stop" size={28} loop="none" /></span><Tag x={x - 80} y={150} w={160} size={15}>{n}</Tag></div>
        ))}
      </Panel>
      <Panel x={0} y={204} w={560} h={154} on={s(2)}>
        <Curve straight pts={[[sx(0), sy(0.72)], [sx(1), sy(0.72)]]} color={RED} width={2.6} on={s(2)} /><Tag x={30} y={sy(0.72) - 26} w={90} align="left" color={RED}>Budget</Tag>
        <Curve pts={pts} width={4.5} on={s(2)} />
        <span className={live ? RING : undefined} style={{ ...box(sx(0.64) - 42, sy(0.72) - 40, 34, 34), zIndex: 7 }}><Ico3D name="bell" size={34} loop="none" /></span>
        <Tag x={sx(0.76)} y={sy(0.42)} w={120} color={BLUE} align="left">Spend</Tag>
        <Curve straight pts={[[30, 128], [530, 128]]} color="#9DB0D6" width={2} on={s(2)} />
        {[0.1, 0.3, 0.5, 0.7, 0.9].map((t, i) => <span key={t} data-k={`t11c-refresh${i + 1}`} style={{ ...box(sx(t) - 11, 117, 22, 22), borderRadius: 99, background: c === i ? '#FFF1E6' : '#FFFFFF', boxShadow: `inset 0 0 0 2px ${c === i ? ORANGE : '#A9C2F7'}`, display: 'grid', placeItems: 'center', zIndex: 6, transition: `all 260ms ${EASE}` }}><Ico3D name="refresh" size={15} loop="none" /></span>)}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T12: four monitors, one learned pattern */
const Y12 = [41, 122, 204, 285]
const RM = Y12.map((y, i) => K.ride(`t12${i}`, [[196, y], [216, y], [216, 163], [236, 163]], i * 0.55, i * 0.55 + 0.8, 2.4))
const T12: Fig = (p) => {
  const { s, live } = useBuild(p)
  const g = (t: number) => 0.2 + 0.42 * t + 0.11 * Math.sin(t * 25)
  const m: [Ico3DName, string][] = [['cloud', 'AWS Services'], ['users', 'Linked Accounts'], ['tag', 'Cost Allocation Tags'], ['folder', 'Cost Categories']]
  return (
    <Frame w={560} h={326}>
      {m.map(([ic, n], i) => (
        <Panel key={n} x={0} y={Y12[i] - 36} w={196} h={68} on={s(1)} delay={i * 70} radius={15}>
          <div data-k={`t12-monitor${i + 1}`} style={box(10, 13, 42, 42)}><Plinth size={42}><Ico3D name={ic} size={31} d={i * 0.3} /></Plinth></div>
          <div style={{ ...tag(15), ...box(62, 14, 126, 40), whiteSpace: 'normal', textAlign: 'left', display: 'flex', alignItems: 'center' }}>{n}</div>
        </Panel>
      ))}
      {Y12.map((y, i) => <Wire key={i} pts={[[196, y], [216, y], [216, 163]]} head={0} on={s(2)} />)}
      <Wire pts={[[216, 163], [236, 163]]} head={8} on={s(2)} />
      <Node dk="t12-model1" x={272} y={163} size={66} icon="model" label="Model" w={70} on={s(2)} />
      <Wire pts={[[306, 163], [330, 163]]} head={8} on={s(2)} />
      <Panel x={332} y={5} w={228} h={312} on={s(2)}>
        <Tag x={16} y={16} w={196} size={16}>Normal Pattern</Tag>
        <div style={{ position: 'absolute', left: 18, top: 50 }}>
          <Axes x={0} y={0} w={192} h={190} />
          <Area top={plot(26, 4, 4, 184, 180, (t) => g(t) + 0.17)} low={plot(26, 4, 4, 184, 180, (t) => g(t) - 0.17)} on={s(2)} color={BLUE} o={0.18} />
          <Curve pts={plot(40, 4, 4, 184, 180, g)} width={4} on={s(2)} />
          {[1, 2, 3].map((i) => <Curve key={i} straight dash="4 6" pts={[[i * 48, 8], [i * 48, 188]]} color="#B9C9EC" width={1.6} on={s(2)} />)}
        </div>
        {['Weekly', 'Growth'].map((n, i) => <div key={n} data-k={`t12-trait${i + 1}`} style={{ ...box(16 + i * 100, 262, 96, 34), borderRadius: 10, background: '#EDF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, zIndex: 4 }}><Ico3D name={i ? 'chart' : 'calendar'} size={20} loop="none" /><span style={tag(14)}>{n}</span></div>)}
      </Panel>
      {live && RM.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T12-B: the flagged spike, its cause, the lag */
const T12B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(4, live, 700)
  const f = (t: number) => 0.3 + 0.09 * Math.sin(t * 28)
  const pts = plot(57, 24, 48, 512, 116, (t) => f(t) + (Math.abs(t - 0.32) < 0.012 ? 0.3 : 0) + (Math.abs(t - 0.71) < 0.02 ? 0.66 : 0))
  const at = (t: number) => pts.reduce((a, b) => (Math.abs(b[0] - (24 + t * 512)) < 8 && b[1] < a[1] ? b : a), [0, 999] as Pt)
  const small = at(0.32), big = at(0.71)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={186} on={s(1)}>
        <Area top={plot(40, 24, 48, 512, 116, (t) => f(t) + 0.17)} low={plot(40, 24, 48, 512, 116, (t) => f(t) - 0.17)} on={s(1)} color={BLUE} o={0.16} />
        <Curve straight pts={pts} width={3.8} on={s(1)} /><Curve straight pts={[[24, 172], [536, 172]]} color="#9DB0D6" width={2} on={s(1)} />
        <Dot x={small[0]} y={small[1]} r={7} color="#8FA3CC" on={s(1)} delay={300} /><Dot dk="t12b-spike1" x={big[0]} y={big[1]} r={9} color={ORANGE} on={s(1)} delay={360} />
        <Tag x={small[0] - 80} y={small[1] - 34} w={160} size={15} color={GREY}>In The Console</Tag>
        <span className={live ? RING : undefined} style={{ ...box(big[0] + 16, big[1] - 14, 34, 34), zIndex: 7 }}><Ico3D name="bell" size={34} loop="none" /></span><Tag x={big[0] + 56} y={big[1] - 6} w={90} size={16} align="left" color="#D9691C">Notified</Tag>
      </Panel>
      <Panel x={0} y={204} w={344} h={154} on={s(2)}>
        <Tag x={18} y={16} w={200} size={16} align="left">Root Cause</Tag>
        {([['gear', 'Service'], ['users', 'Account'], ['globe', 'Region'], ['meter', 'Usage Type']] as const).map(([ic, n], i) => <Pill key={n} dk={`t12b-cause${i + 1}`} x={16 + (i % 2) * 158} y={46 + Math.floor(i / 2) * 48} w={150} h={40} icon={ic} label={n} lit={c === i} ts={15} />)}
      </Panel>
      <Panel x={362} y={204} w={198} h={154} on={s(3)}>
        <Node dk="t12b-lag1" x={99} y={58} size={72} icon="hourglass" label="Up To 24 Hours" w={180} ts={16} lp="swing" />
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T13: idle, orphaned, over-provisioned, each still billed */
const TINY = loop('tiny', 2.4, '0%,100% { transform: scaleY(0.8) } 50% { transform: scaleY(1.15) }')
const T13: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const pic = [
    <>
      <div style={box(40, 34, 104, 104)}><Ico3D name="server" size={104} loop="none" /></div>
      <span className={live ? BLINK : undefined} style={{ ...box(136, 40, 12, 12), borderRadius: 99, background: GREEN, boxShadow: `0 0 0 4px ${GREEN}33` }} />
      <div style={{ position: 'absolute', left: 170, top: 40 }}><Axes x={0} y={0} w={126} h={92} /><Curve pts={plot(12, 4, 60, 118, 28, (t) => 0.3 + 0.18 * Math.sin(t * 16))} width={3.6} /></div>
    </>,
    <>
      <div style={{ ...box(46, 42, 88, 88), zIndex: 3 }}><MarkTile src={volume} size={88} /></div>
      <svg width={322} height={172} style={{ position: 'absolute', inset: 0 }}><path d="M 134 86 H 160" stroke={ORANGE} strokeWidth={6} strokeLinecap="round" /><path d="M 196 86 H 224" stroke="#A9C2F7" strokeWidth={6} strokeLinecap="round" strokeDasharray="2 11" /></svg>
      <span className={live ? PULSE : undefined} style={box(162, 70, 32, 32)}><Ico3D name="cross" size={32} loop="none" /></span>
      <div style={{ ...box(224, 48, 76, 76), borderRadius: 18, border: '3px dashed #A9C2F7' }} />
    </>,
    <>
      <div style={{ ...box(92, 22, 60, 128), borderRadius: 10, background: '#D6E2FC', boxShadow: 'inset 0 0 0 2.5px #8FB2FF' }} />
      <span data-k="t13-used1" className={live ? TINY : undefined} style={{ ...box(172, 114, 60, 36), borderRadius: 10, transformOrigin: '50% 100%', background: `linear-gradient(180deg,#FFB27D,${ORANGE})` }} />
      <Tag x={4} y={76} w={82} size={14} align="right" color={GREY}>Provisioned</Tag><Tag x={242} y={124} w={64} size={14} align="left" color={GREY}>Used</Tag>
      <span style={{ ...box(64, 150, 196, 2.5), borderRadius: 9, background: '#9DB0D6' }} />
    </>,
  ]
  return (
    <div style={{ position: 'relative', width: 1110, height: 322 }}>
      {((p.points as string[]) ?? []).map((n, i) => (
        <Card key={n} dk={`t13-type${i + 1}`} x={i * 378} w={354} h={322} on={s(i + 1)} lit={lit === i + 1}>
          <div data-k={`t13-picture${i + 1}`} style={{ ...box(16, 16, 322, 172), borderRadius: 14, background: '#EDF3FF', overflow: 'hidden' }}>{pic[i]}</div>
          <div style={{ ...box(18, 210, 318, 90), display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={tag(24)}>{tc(n)}</span>
            <span data-k={`t13-bill${i + 1}`} style={{ position: 'relative', width: 66, height: 66 }}><Plinth size={66} warm><Ico3D name="receipt" size={44} loop="none" /></Plinth><span className={live ? HIT : undefined} style={{ ...box(42, 40, 28, 28), animationDelay: `${-i * 0.5}s`, borderRadius: 99, background: 'linear-gradient(180deg,#FFD978,#F2A93B)', boxShadow: 'inset 0 0 0 2px #E09A2A', display: 'grid', placeItems: 'center', ...tag(15, '#8A5A10') }}>$</span></span>
          </div>
        </Card>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- T13-C: unused addresses, and memory through the agent */
const RMEM = [K.ride('t13a', [[116, 264], [174, 264]], 0, 0.7, 2.4), K.ride('t13b', [[242, 264], [318, 264]], 0.8, 1.5, 2.4), K.ride('t13c', [[386, 264], [444, 264]], 1.6, 2.3, 2.4)]
const TICK = loop('tick', 2, '0% { transform: translateY(8px); opacity: 0 } 25%,60% { transform: translateY(0); opacity: 1 } 90%,100% { transform: translateY(-14px); opacity: 0 }')
const T13C: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={186} on={s(1)}>
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <div data-k={`t13c-address${i + 1}`} style={{ ...box(20 + i * 178, 18, 164, 124), borderRadius: 14, background: i ? '#FFF6EE' : '#EDF3FF', boxShadow: i ? 'inset 0 0 0 1.5px #FFD2B0' : 'inset 0 0 0 1.5px #D3DEF6', zIndex: 3 }} />
            <div style={{ ...box(32 + i * 178, 50, 56, 56), zIndex: 4 }}><MarkTile src={eip} size={56} /></div>
            <Coin x={102 + i * 178} y={32} r={12} cls={live ? TICK : undefined} delay={i * 80} />
            <Wire pts={[[90 + i * 178, 78], [118 + i * 178, 78]]} head={0} color={i ? '#C3CFE8' : BLUE} dash={i ? '3 7' : undefined} on={s(1)} />
            {i === 0 ? <div style={{ ...box(118, 50, 56, 56), zIndex: 4 }}><MarkTile src={ec2} size={56} /></div> : <div style={{ ...box(120 + i * 178, 52, 52, 52), borderRadius: 14, border: '2.5px dashed #C3CFE8', zIndex: 4 }} />}
            <Tag x={20 + i * 178} y={118} w={164} size={14} color={i ? '#B5530F' : GREY}>{i ? 'Unused' : 'In Use'}</Tag>
          </div>
        ))}
        <Tag x={20} y={156} w={520} size={16}>Elastic IPs Billed Hourly</Tag>
      </Panel>
      <Panel x={0} y={204} w={560} h={154} on={s(2)}>
        <Node dk="t13c-memory1" x={82} y={66} size={66} icon="chip" label="Memory" /><Wire pts={[[116, 66], [172, 66]]} on={s(2)} />
        <Node dk="t13c-agent1" x={208} y={66} size={66} icon="bot" label="CloudWatch Agent" w={150} /><Wire pts={[[242, 66], [316, 66]]} on={s(2)} />
        <Node dk="t13c-cloudwatch1" x={352} y={66} size={66} mark={cw} label="CloudWatch" /><Wire pts={[[386, 66], [442, 66]]} on={s(2)} />
        <Node dk="t13c-optimizer1" x={478} y={66} size={66} mark={co} label="Compute Optimizer" w={150} ts={14.5} />
      </Panel>
      {live && <div style={{ position: 'absolute', left: 0, top: 6 }}>{RMEM.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</div>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T13-D: what the plan opens; one size, or a group that follows */
const STEPS = [2, 3, 5, 6, 5, 3, 2]
const K13D = K.ride('t13d', [[110, 62], [180, 62]], 0, 1, 1.8)
const T13D: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(7, live, 500)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={160} on={s(1)}>
        <Node dk="t13d-plan1" x={76} y={62} size={64} icon="certificate" label="Business Support+" w={150} />
        <Wire pts={[[110, 62], [180, 62]]} on={s(1)} />
        <Node dk="t13d-advisor1" x={216} y={62} size={64} mark={ta} label="Trusted Advisor" w={140} />
        <span style={{ ...box(300, 24, 2, 112), borderRadius: 9, background: '#D3DEF6', zIndex: 3 }} />
        <Node dk="t13d-optimizer1" x={376} y={62} size={64} mark={co} label="Compute Optimizer" w={150} ts={14} />
        <Show on={s(1)} style={{ ...box(456, 30, 64, 64), zIndex: 4 }}><Plinth size={64}><Ico3D name="target" size={47} loop="pulse" /></Plinth></Show>
        <div style={{ ...tag(14), ...box(436, 101, 108, 36), whiteSpace: 'normal', zIndex: 4 }}>Cost Optimization Hub</div>
      </Panel>
      <Panel x={0} y={178} w={250} h={180} on={s(2)}>
        <div style={{ ...box(26, 26, 88, 88), zIndex: 3, opacity: 0.45 }}><Ico3D name="server" size={88} loop="none" /></div>
        <Wire pts={[[122, 84], [162, 84]]} on={s(2)} />
        <div data-k="t13d-right1" style={{ ...box(170, 58, 52, 52), zIndex: 3 }}><Ico3D name="server" size={52} loop="bob" /></div>
        <Tag x={10} y={142} w={230} size={17}>Right-Sizing</Tag>
      </Panel>
      <Panel x={268} y={178} w={292} h={180} on={s(2)} delay={90}>
        {STEPS.map((n, i) => Array.from({ length: n }, (_, j) => <span key={`${i}${j}`} style={{ ...box(24 + i * 36, 110 - j * 15, 28, 12), borderRadius: 4, background: c === i ? ORANGE : '#6E9BFF', transition: `background 260ms ${EASE}`, zIndex: 3 }} />))}
        <Curve pts={STEPS.map((n, i) => [38 + i * 36, 116 - n * 15 - 7] as Pt)} color={NAVY} width={3} on={s(2)} z={5} />
        <Curve straight pts={[[20, 126], [272, 126]]} color="#9DB0D6" width={2} on={s(2)} />
        <Tag x={10} y={142} w={272} size={17}>Autoscaling</Tag>
      </Panel>
      {live && <Token cls={K13D} tone={ORANGE} />}
    </Frame>
  )
}


/* ---------------------------------------------------------------- T14: the loop three groups share */
const corner = (cx: number, cy: number, a0: number): Pt[] => [0, 1, 2, 3, 4].map((i) => { const a = ((a0 + i * 22.5) * Math.PI) / 180; return [cx + 100 * Math.cos(a), cy + 100 * Math.sin(a)] as Pt })
const TRACK: Pt[] = [[555, 46], [930, 46], ...corner(930, 146, -90).slice(1), [1030, 192], ...corner(930, 192, 0).slice(1), [180, 292], ...corner(180, 192, 90).slice(1), [80, 146], ...corner(180, 146, 180).slice(1), [555, 46]]
const LAP = [K.ride('t14a', TRACK, 0, 6, 6.2), K.ride('t14b', [...TRACK.slice(13), ...TRACK.slice(1, 13)], 0, 6, 6.2)]
const T14: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const at: [number, number, Ico3DName][] = [[440, 0, 'eye'], [800, 246, 'gauge'], [80, 246, 'gear']]
  const head = (x: number, y: number, r: number) => <path d="M 0 -12 L 11 8 L -11 8 Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={BLUE} />
  return (
    <div style={{ position: 'relative', width: 1110, height: 338 }}>
      <Show on={s(1)} style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
        <svg width={1110} height={338} style={{ position: 'absolute', inset: 0 }}><rect x={80} y={46} width={950} height={246} rx={100} fill="none" stroke="#A9C2F7" strokeWidth={5} />{head(1030, 172, 180)}{head(555, 292, -90)}{head(80, 166, 0)}</svg>
      </Show>
      {((p.points as string[]) ?? []).map((n, i) => (
        <Card key={n} dk={`t14-phase${i + 1}`} x={at[i][0]} y={at[i][1]} w={230} h={92} on={s(i + 1)} lit={lit === i + 1}>
          <div style={box(18, 17, 58, 58)}><Plinth size={58}><Ico3D name={at[i][2]} size={43} loop={i === 2 ? 'spin' : 'bob'} /></Plinth></div><Tag x={92} y={33} w={130} size={23} align="left">{n}</Tag>
        </Card>
      ))}
      {([['code', 'Engineering'], ['coin', 'Finance'], ['building', 'Business']] as const).map(([ic, n], i) => <Node key={n} dk={`t14-group${i + 1}`} x={385 + i * 170} y={164} size={74} icon={ic} label={n} ts={17} w={150} d={i * 0.4} on={s(1)} delay={i * 80} />)}
      {/* behind the cards: a dot never crosses their words */}
      {live && <div style={{ position: 'absolute', inset: 0, zIndex: 2 }}>{LAP.map((r) => <Token key={r} cls={r} tone={ORANGE} size={12} />)}</div>}
    </div>
  )
}

/* ---------------------------------------------------------------- T15-B: the loop with the session's tools in it */
const RL = [K.ride('t15a', [[346, 146], [382, 146]], 0, 0.5, 3.4), K.ride('t15b', [[728, 146], [764, 146]], 0.8, 1.3, 3.4), K.ride('t15c', [[937, 292], [937, 334], [173, 334], [173, 292]], 1.5, 3.2, 3.4)]
const T15B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const cols: [string, Ico3DName, [string | null, Ico3DName, string][]][] = [
    ['Inform', 'eye', [[null, 'tag', 'Tags'], [null, 'layers', 'Cost Allocation'], [ce, 'chart', 'Cost Explorer'], [cur, 'report', 'CUR']]],
    ['Optimize', 'gauge', [[sp, 'cart', 'Purchase Options'], [co, 'scale', 'Right-Sizing'], [null, 'trash', 'Orphan Clean-Up'], [budgets, 'bell', 'Budgets'], [null, 'wave', 'Anomaly Alerts']]],
    ['Operate', 'gear', [[null, 'gate', 'Approval Gates'], [null, 'calendar', 'Regular Cost Reviews'], [null, 'counter', 'Unit Cost']]],
  ]
  return (
    <div style={{ position: 'relative', width: 1110, height: 364 }}>
      {cols.map(([n, ic, rows], i) => {
        const step = 210 / rows.length
        return (
          <Panel key={n} x={i * 382} y={0} w={346} h={292} on={s(i + 1)} radius={20}>
            <Head w={346} icon={ic} name={n} h={54} ts={21} />
            {rows.map(([m, ri, l], j) => (
              <div key={l} data-k={`t15b-tool${i + 1}${j + 1}`} style={{ ...box(20, 66 + j * step + (step - 36) / 2, 306, 36), display: 'flex', alignItems: 'center', gap: 14, zIndex: 3 }}>{m ? <MarkTile src={m} size={36} /> : <Plinth size={36}><Ico3D name={ri} size={27} loop="none" /></Plinth>}<span style={tag(17)}>{l}</span></div>
            ))}
          </Panel>
        )
      })}
      <Wire pts={[[346, 146], [380, 146]]} on={s(2)} width={3.2} head={12} /><Wire pts={[[728, 146], [762, 146]]} on={s(3)} width={3.2} head={12} />
      <Wire pts={[[937, 292], [937, 334], [173, 334], [173, 296]]} on={s(3)} width={3.2} head={12} color={ORANGE} />
      <Show on={s(3)} style={{ ...box(480, 314, 150, 40), zIndex: 5 }}><div data-k="t15b-data1" style={{ height: 40, borderRadius: 12, background: '#FFFFFF', boxShadow: `inset 0 0 0 2px ${ORANGE}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Ico3D name="refresh" size={24} loop="none" /><span style={tag(17)}>Fresh Data</span></div></Show>
      {live && RL.map((r) => <Token key={r} cls={r} tone={BLUE} />)}
    </div>
  )
}

/* ---------------------------------------------------------------- T16: the same report; in one the money moves */
const MOVE = [0, 1, 2].map((i) => K.ride(`t16${i}`, [[950, 256], [716, 256]], i * 0.8, i * 0.8 + 1.4, 3))
const REP = K.ride('t16r', [[166, 126], [366, 126]], 0, 1.4, 2.2)
const T16: Fig = (p) => {
  const { s, live } = useBuild(p)
  const side = (i: number, name: string, doc: Ico3DName, docL: string, foot: string) => {
    const x = i * 570
    return (
      <Panel key={name} x={x} y={0} w={540} h={338} on={s(i + 1)} radius={20}>
        <Head w={540} icon={doc} name={name} h={54} ts={21} />
        <Node dk={`t16-finance${i + 1}`} x={104} y={118} size={72} icon="building" label="Finance" ts={17} />
        <Node dk={`t16-paper${i + 1}`} x={270} y={118} size={60} icon={doc} label={docL} ts={17} lp="float" w={170} />
        <Node dk={`t16-team${i + 1}`} x={436} y={118} size={72} icon="users" label="Team" ts={17} />
        <Wire pts={[[142, 118], [236, 118]]} head={0} on={s(i + 1)} /><Wire pts={[[304, 118], [396, 118]]} on={s(i + 1)} />
        <div data-k={`t16-money${i + 1}`} style={{ ...box(24, 208, 492, 106), borderRadius: 16, background: i ? '#FFF6EE' : '#EDF3FF', boxShadow: i ? 'inset 0 0 0 1.5px #FFD2B0' : 'inset 0 0 0 1.5px #D3DEF6', zIndex: 2 }} />
        {(i ? [0, 1] : []).map((k) => <Coin key={k} x={64 + k * 22} y={248} r={15} />)}
        {[0, 1, 2].map((k) => <Coin key={k} x={432 + k * 22} y={248} r={15} />)}
        {i === 1 && <div style={{ position: 'absolute', inset: 0, zIndex: 3 }}><Wire pts={[[410, 248], [112, 248]]} color={ORANGE} width={3} head={12} on={s(2)} /></div>}
        <Tag x={24} y={282} w={492} size={18}>{foot}</Tag>
      </Panel>
    )
  }
  return (
    <div style={{ position: 'relative', width: 1110, height: 338 }}>
      {side(0, 'Showback', 'report', 'Cost Report', 'No Internal Transfer')}{side(1, 'Chargeback', 'receipt', 'Invoice', 'Internal Transfer')}
      {live && <div style={{ position: 'absolute', left: 0, top: -8 }}>{MOVE.map((r) => <CoinToken key={r} cls={r} r={13} />)}<Token cls={REP} on={false} /></div>}
    </div>
  )
}

/* ---------------------------------------------------------------- T17: tokens in, tokens out, and the formula */
const RT = [0, 1].map((i) => K.ride(`t17a${i}`, [[196, 76], [244, 76]], i * 0.5, i * 0.5 + 0.6, 2.2))
const RU = [0, 1].map((i) => K.ride(`t17b${i}`, [[316, 76], [364, 76]], 1 + i * 0.5, 1.6 + i * 0.5, 2.2))
const T17: Fig = (p) => {
  const { s, live } = useBuild(p)
  const chips = (x: number, ws: number[][], col: string, dk: string) => ws.map((r, j) => { let a = x; return r.map((w, i) => { const l = a; a += w + 5; return <span key={`${j}${i}`} data-k={`${dk}${j}${i}`} style={{ ...box(l, 44 + j * 24, w, 18), borderRadius: 6, background: col, opacity: 0.55 + ((i + j) % 3) * 0.2, zIndex: 4 }} /> }) })
  const term = (x: number, w: number, l: string, col: string, n: number) => <div key={l} data-k={`t17-term${n}`} style={{ ...box(x, 0, w, 46), borderRadius: 11, background: col, display: 'grid', placeItems: 'center' }}><span style={tag(16, '#FFFFFF')}>{l}</span></div>
  return (
    <Frame w={560} h={332}>
      <Panel x={0} y={0} w={560} h={152} on={s(1)}>
        {chips(24, [[46, 30, 62], [28, 70, 42], [58, 36, 44]], BLUE, 't17-in')}
        <Tag x={24} y={122} w={164} size={16}>Input Tokens</Tag>
        <Wire pts={[[194, 76], [242, 76]]} on={s(1)} />
        <Show on={s(1)} style={{ ...box(246, 42, 68, 68), zIndex: 4 }}><Plinth size={68}><Ico3D name="model" size={50} loop="pulse" /></Plinth></Show><Tag x={236} y={122} w={88} size={16}>Model</Tag>
        <Wire pts={[[316, 76], [364, 76]]} on={s(1)} />
        {chips(372, [[52, 40, 60], [34, 66, 50], [70, 44, 38]], ORANGE, 't17-out')}
        <Tag x={372} y={122} w={164} size={16}>Output Tokens</Tag>
      </Panel>
      <Panel x={0} y={170} w={560} h={162} on={s(2)}>
        <div style={{ position: 'absolute', left: 24, top: 20 }}>{term(0, 146, 'Input Tokens', BLUE, 1)}<Tag x={150} y={12} w={24} size={22} color={GREY}>×</Tag>{term(178, 132, 'Input Price', BLUE, 2)}</div>
        <Tag x={85} y={70} w={24} size={22} color={GREY}>+</Tag>
        <div style={{ position: 'absolute', left: 24, top: 96 }}>{term(0, 146, 'Output Tokens', '#E8762B', 3)}<Tag x={150} y={12} w={24} size={22} color={GREY}>×</Tag>{term(178, 132, 'Output Price', '#E8762B', 4)}</div>
        <Curve straight pts={[[346, 43], [360, 43], [360, 119], [346, 119]]} color="#A9C2F7" width={2.5} on={s(2)} />
        <Tag x={364} y={70} w={24} size={24} color={GREY}>=</Tag>
        <div data-k="t17-cost1" style={{ ...box(394, 26, 144, 110), borderRadius: 16, background: '#EDF3FF', boxShadow: `inset 0 0 0 2px ${BLUE}`, zIndex: 3 }}><div style={box(48, 14, 48, 48)}><Ico3D name="receipt" size={48} loop="bob" /></div><Tag x={4} y={76} w={136} size={16}>Request Cost</Tag></div>
      </Panel>
      {live && <><Token cls={RT[0]} square /><Token cls={RT[1]} square /><Token cls={RU[0]} tone={ORANGE} square /><Token cls={RU[1]} tone={ORANGE} square /></>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T17-B: the worked example as a receipt */
const T17B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 830)
  const row = (y: number, i: number, n: string, q: string, pr: string, r: string, col: string) => (
    <Panel key={n} x={0} y={y} w={560} h={86} on={s(1)} delay={i * 90}>
      <span style={{ ...box(0, 17, 6, 52), borderRadius: 9, background: col }} />
      <Tag x={22} y={33} w={70} size={18} align="left">{n}</Tag>
      {([[q, 'Tokens', 96, 104, '#EDF3FF', NAVY], [pr, 'Per Million', 232, 118, '#EDF3FF', NAVY], [r, 'Cost', 402, 138, col, '#FFFFFF']] as const).map(([v, l, x, w, bg, fg], j) => (
        <Show key={j} on={j < 2 || s(2)} style={{ ...box(x, 11, w, 64), zIndex: 4 }}><div data-k={`t17b-value${i + 1}${j + 1}`} style={{ height: 64, borderRadius: 12, background: bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5 }}><span style={tag(20, fg)}>{v}</span><span style={tag(12.5, j === 2 ? '#FFFFFF' : GREY)}>{l}</span></div></Show>
      ))}
      <Tag x={202} y={31} w={28} size={22} color={GREY}>×</Tag><Tag x={356} y={31} w={40} size={22} color={GREY} on={s(2)}>=</Tag>
    </Panel>
  )
  return (
    <Frame w={560} h={358}>
      {row(0, 0, 'Input', '2,000', '$3', '$0.006', BLUE)}{row(98, 1, 'Output', '500', '$15', '$0.0075', '#E8762B')}
      <Panel x={0} y={206} w={560} h={152} on={s(2)}>
        {([['$0.0135', 'Per Request', 'receipt', 20], ['$13,500', 'Per Million Requests', 'coin', 312]] as const).map(([v, l, ic, x], i) => (
          <div key={v} data-k={`t17b-total${i + 1}`} style={{ ...box(x, 20, 228, 112), borderRadius: 16, background: c === i * 2 ? '#DCE7FF' : '#EDF3FF', transition: `background 320ms ${EASE}`, zIndex: 3 }}>
            <div style={box(16, 32, 48, 48)}><Ico3D name={ic} size={48} /></div><Tag x={76} y={30} w={146} size={27} align="left" color={BLUE}>{v}</Tag><Tag x={76} y={68} w={150} size={14.5} align="left" color={GREY}>{l}</Tag>
          </div>
        ))}
        <Wire pts={[[248, 76], [310, 76]]} on={s(2)} />
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T17-C: three unit costs, four levers */
const SHRINK = loop('shrink', 2.8, '0%,15% { transform: scaleX(1) } 55%,85% { transform: scaleX(0.42) } 100% { transform: scaleX(1) }')
const T17C: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 830)
  return (
    <Frame w={560} h={358}>
      {([['chat', 'Per Request', 0.3], ['user', 'Per User Session', 0.62], ['plugin', 'Per Feature', 0.9]] as const).map(([ic, n, v], i) => (
        <Panel key={n} x={i * 191} y={0} w={178} h={164} on={s(1)} delay={i * 80}>
          <Node dk={`t17c-unit${i + 1}`} x={62} y={64} size={72} icon={ic} label="" d={i * 0.3} />
          <Bars x={118} y={28} h={72} vs={[v]} w={26} gap={0} color={c === i ? ORANGE : '#7CA4FF'} />
          <span style={{ ...box(112, 100, 38, 2.5), borderRadius: 9, background: '#9DB0D6' }} />
          <Tag x={6} y={126} w={166} size={16}>{n}</Tag>
        </Panel>
      ))}
      <Panel x={0} y={182} w={560} h={176} on={s(2)}>
        {['Shorter Prompts', 'Cheaper Models', 'Prompt Caching', 'Batch Processing'].map((n, i) => (
          <div key={n} data-k={`t17c-lever${i + 1}`} style={{ ...box(18 + (i % 2) * 267, 18 + Math.floor(i / 2) * 74, 257, 66), borderRadius: 14, background: '#EDF3FF', zIndex: 3 }}>
            <div style={box(12, 10, 46, 46)}>
              {i === 0 ? <Plinth size={46}><span style={{ position: 'relative', width: 26, height: 22 }}><span className={live ? SHRINK : undefined} style={{ ...box(0, 0, 26, 6), transformOrigin: '0 50%', borderRadius: 9, background: BLUE }} /><span className={live ? SHRINK : undefined} style={{ ...box(0, 8, 26, 6), transformOrigin: '0 50%', borderRadius: 9, background: BLUE }} /><i style={{ ...box(0, 16, 12, 6), borderRadius: 9, background: ORANGE }} /></span></Plinth>
                : <Plinth size={46}><Ico3D name={(['chat', 'model', 'database', 'cubes'] as const)[i]} size={34} d={i * 0.4} /></Plinth>}
            </div>
            <Tag x={70} y={24} w={180} size={17} align="left">{n}</Tag>
          </div>
        ))}
      </Panel>
    </Frame>
  )
}
export const figures: Record<string, Fig> = { T10, T10B, T11, T11B, T11C, T12, T12B, T13, T13C, T13D, T14, T15B, T16, T17, T17B, T17C }
