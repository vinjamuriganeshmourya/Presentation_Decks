import type { ReactNode } from 'react'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { EASE, ORANGE, Show, Panel, Plinth, MarkTile, Wire, Junction, Token, tag, useCycle, type Pt } from '@/engine/figkit'
import { K, Frame, Tray, loop, useBuild, box, Over, Node, Tag, Curve, Axes, Dot, Lines, Win, Widget, Pill, Coin, CoinToken, Bars, KV, Head, plot, BLINK, PULSE, BLUE, GREEN, RED, MONO, TEAL, NAVY, GREY, type Fig } from './kit'
import ce from '../images/aws-cost-explorer.svg'
import cur from '../images/aws-cost-and-usage-report.svg'
import ri from '../images/aws-reserved-instance-reporting.svg'
import sp from '../images/aws-savings-plans.svg'
import ec2 from '../images/aws-ec2.svg'
import s3 from '../images/aws-s3.svg'
import rds from '../images/aws-rds.svg'
import volume from '../images/aws-ebs-volume.svg'
import cfn from '../images/aws-cloudformation.svg'
import iam from '../images/aws-iam.svg'
import org from '../images/aws-organizations.svg'
import config from '../images/aws-config.svg'

/* SESSION 31, sections 1-3 (slides T01-T09B). Everything is in by 2.5 s; no figure follows the lit point (correction 20). */

const SPIN = loop('spin', 4, '0% { transform: rotate(0) } 100% { transform: rotate(360deg) }', 'linear')
/** a small round meter whose hand turns for ever */
const Meter = ({ x, y, r, live, t = 0 }: { x: number; y: number; r: number; live: boolean; t?: number }) => (
  <div style={{ ...box(x - r, y - r, 2 * r, 2 * r), zIndex: 4 }}>
    <svg width={2 * r} height={2 * r} style={{ position: 'absolute', inset: 0 }}>
      <circle cx={r} cy={r} r={r - 1.5} fill="#FFFFFF" stroke="#A9C2F7" strokeWidth={3} />
      {[0, 1, 2, 3].map((i) => <line key={i} x1={r + (r - 5) * Math.sin((i * Math.PI) / 2)} y1={r - (r - 5) * Math.cos((i * Math.PI) / 2)} x2={r + (r - 9) * Math.sin((i * Math.PI) / 2)} y2={r - (r - 9) * Math.cos((i * Math.PI) / 2)} stroke="#8FA3CC" strokeWidth={2} />)}
    </svg>
    <span className={live ? SPIN : undefined} style={{ position: 'absolute', inset: 0, animationDelay: `${-t}s`, transform: `rotate(${t * 80}deg)` }}><i style={{ ...box(r - 1.5, 7, 3, r - 6), borderRadius: 9, background: ORANGE }} /></span>
    <i style={{ ...box(r - 3.5, r - 3.5, 7, 7), borderRadius: 9, background: NAVY }} />
  </div>
)

/* ---------------------------------------------------------------- T01: four meters, one itemised bill */
const Y1 = [36, 120.7, 205.3, 290]
const R1 = Y1.map((y, i) => K.ride(`t01${i}`, [[222, y], [254, y], [254, 163], [290, 163]], i * 0.6, i * 0.6 + 0.9, 2.6))
const T01: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(4, live, 650)
  const m: [Ico3DName, string, string][] = [['cpu', 'Compute', 'Per Second Or Hour'], ['disk', 'Storage', 'Per GB-Month'], ['api', 'Requests', 'Per Million'], ['upload', 'Data Transfer', 'Per GB']]
  return (
    <Frame w={560} h={326}>
      {m.map(([ic, n, u], i) => (
        <Panel key={n} x={0} y={Y1[i] - 36} w={222} h={72} on={s(1)} delay={i * 80} radius={16}>
          <div data-k={`t01-meter${i + 1}`} style={box(12, 14, 44, 44)}><Plinth size={44}><Ico3D name={ic} size={32} d={i * 0.3} /></Plinth></div>
          <Tag x={66} y={17} w={112} align="left">{n}</Tag>
          <Tag x={66} y={39} w={130} size={12.5} color={GREY} align="left">{u}</Tag>
          <Meter x={194} y={24} r={15} live={live} t={i * 0.7} />
        </Panel>
      ))}
      {Y1.map((y, i) => <Wire key={i} pts={[[222, y], [254, y], [254, 163]]} head={0} on={s(2)} delay={i * 60} />)}
      <Wire pts={[[254, 163], [290, 163]]} on={s(2)} delay={200} /><Junction x={254} y={163} on={s(2)} />
      <Win dk="t01-bill1" x={292} y={0} w={268} h={326} name="Itemised Bill" on={s(2)} bar={44}>
        {([['Service', 14], ['Resource ID', 70], ['Usage Type', 146], ['Cost', 220]] as const).map(([h, x]) => <Tag key={h} x={x} y={62} w={74} size={12} color={GREY} align="left">{h}</Tag>)}
        {m.map(([ic], i) => (
          <div key={i} data-k={`t01-line${i + 1}`} style={{ ...box(12, 92 + i * 44, 244, 38), borderRadius: 10, background: c === i ? '#FFF1E6' : '#EDF3FF', transition: `background 320ms ${EASE}` }}>
            <div style={box(8, 5, 28, 28)}><Ico3D name={ic} size={28} loop="none" /></div>
            <Lines x={58} y={15} ws={[58 - (i % 2) * 12]} color="#A9C2F7" /><Lines x={134} y={15} ws={[42 - (i % 3) * 7]} color="#A9C2F7" />
            <Coin x={222} y={19} r={11} z={2} />
          </div>
        ))}
        <span style={{ ...box(14, 276, 240, 1.5), background: '#C9D7F5', zIndex: 4 }} />
        <Tag x={14} y={291} w={140} align="left">Monthly Total</Tag><Lines x={180} y={294} ws={[72]} h={11} color={BLUE} />
      </Win>
      {live && R1.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T01-B: two hidden charges; a total and its days */
const DAYS = Array.from({ length: 26 }, (_, i) => (i === 17 ? 0.98 : i === 18 ? 0.8 : 0.3 + 0.07 * Math.sin(i * 1.9) + (i % 7 > 4 ? -0.08 : 0)))
const RB = [K.ride('t01b0', [[88, 62], [188, 62]], 0, 1, 2), K.ride('t01b1', [[88, 62], [188, 62]], 1, 2, 2)]
const DROP = loop('drop', 2, '0% { transform: translateY(-16px); opacity: 0 } 25%,60% { transform: translateY(0); opacity: 1 } 85%,100% { transform: translateY(16px); opacity: 0 }')
const T01B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={270} h={150} on={s(1)}>
        <Node dk="t01b-cloud1" x={54} y={62} size={64} icon="cloud" label="" />
        <Wire pts={[[88, 62], [186, 62]]} on={s(1)} />
        <Node dk="t01b-internet1" x={220} y={62} size={64} icon="globe" label="" lp="spin" />
        <Tag x={10} y={114} w={250} size={16}>Data Transfer Out</Tag>
        {live ? RB.map((r) => <CoinToken key={r} cls={r} />) : <Coin x={136} y={62} r={11} />}
      </Panel>
      <Panel x={290} y={0} w={270} h={150} on={s(1)} delay={90}>
        <Node dk="t01b-volume1" x={100} y={62} size={64} mark={volume} label="" />
        <Coin x={176} y={62} r={15} cls={live ? DROP : undefined} />
        <Tag x={10} y={114} w={250} size={16}>Forgotten Storage</Tag>
      </Panel>
      <Panel x={0} y={170} w={150} h={188} on={s(2)}>
        <Bars x={45} y={24} h={118} vs={[0.92]} w={60} gap={0} color={`linear-gradient(180deg,#7CA4FF,${BLUE})`} />
        <Tag x={8} y={154} w={134} size={15}>Monthly Total</Tag>
      </Panel>
      <Panel x={170} y={170} w={390} h={188} on={s(2)} delay={90}>
        <Bars x={22} y={24} h={118} vs={DAYS} w={9} gap={4.6} hot={[17, 18]} />
        <span className={live ? PULSE : undefined} style={{ ...box(244, 2, 34, 34), zIndex: 6 }}><Ico3D name="warn" size={32} loop="none" /></span>
        <Tag x={22} y={154} w={346} size={15}>Daily Detail</Tag>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T02: the summary page, then the graph you filter */
const RT2 = K.ride('t02', [[250, 180], [280, 180]], 0, 0.8, 1.6)
const T02: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(5, live, 700)
  const sv: [string, string, number][] = [[ec2, 'EC2', 0.86], [rds, 'RDS', 0.56], [s3, 'S3', 0.36]]
  return (
    <Frame w={560} h={358}>
      <Win dk="t02-home1" x={0} y={0} w={250} h={358} name="Billing Home" on={s(1)}>
        <Tag x={18} y={60} w={210} align="left">Current Month By Service</Tag>
        {sv.map(([m, n, v], i) => (
          <div key={n} data-k={`t02-service${i + 1}`} style={{ position: 'absolute', left: 18, top: 88 + i * 52, zIndex: 4 }}>
            <img src={m} alt="" style={{ width: 38, height: 38, borderRadius: 6 }} />
            <Tag x={48} y={0} w={60} size={14} align="left">{n}</Tag>
            <span style={{ ...box(48, 21, 166, 12), borderRadius: 9, background: '#E3EBFB' }} /><span style={{ ...box(48, 21, 166 * v, 12), borderRadius: 9, background: `linear-gradient(180deg,#7CA4FF,${BLUE})` }} />
          </div>
        ))}
        <Widget x={14} y={250} w={222} h={94} dk="t02-forecast1" tint="#EDF3FF">
          <Tag x={14} y={12} w={196} align="left">Month-End Forecast</Tag>
          <span style={{ ...box(14, 46, 124, 18), borderRadius: '9px 0 0 9px', background: BLUE }} />
          <span className={live ? BLINK : undefined} style={{ ...box(138, 46, 66, 18), borderRadius: '0 9px 9px 0', background: 'repeating-linear-gradient(115deg,#A9C2F7 0 6px,#DCE6FB 6px 12px)' }} />
        </Widget>
      </Win>
      <Wire pts={[[250, 180], [280, 180]]} on={s(2)} />
      <Win dk="t02-explorer1" x={282} y={0} w={278} h={358} mark={ce} name="Cost Explorer" on={s(2)}>
        {['Service', 'Region', 'Account', 'Date', 'Tag'].map((n, i) => <Pill key={n} dk={`t02-filter${i + 1}`} x={i < 3 ? 14 + i * 85 : 14 + (i - 3) * 85} y={i < 3 ? 60 : 100} w={80} h={32} label={n} lit={c === i} />)}
        <div style={{ ...box(192, 104, 26, 26), zIndex: 4 }}><Ico3D name="filter" size={26} loop="none" /></div>
        <Axes x={18} y={150} w={242} h={186} />
        {[0, 1, 2, 3, 4].map((i) => {
          const v = [[62, 40, 22], [70, 34, 26], [58, 48, 20], [84, 40, 30], [72, 46, 24]][i]
          return <div key={i}>{v.map((h, j) => <span key={j} style={{ ...box(34 + i * 46, 334 - v.slice(0, j + 1).reduce((a, b) => a + b, 0) - j, 30, h - 1), borderRadius: 4, background: [BLUE, '#7CA4FF', TEAL][j], zIndex: 4 }} />)}</div>
        })}
      </Win>
      {live && <Token cls={RT2} tone={ORANGE} />}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T02-B: the raw report into a bucket; broad, then detail */
const RC = [K.ride('t02b0', [[122, 62], [240, 62]], 0, 0.9, 2.2), K.ride('t02b1', [[320, 62], [438, 62]], 1, 1.9, 2.2), K.ride('t02b2', [[262, 78], [296, 78]], 0.2, 1.1, 2.2)]
const T02B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(4, live, 700)
  return (
    <Frame w={560} h={306}>
      <Panel x={0} y={0} w={560} h={132} on={s(1)}>
        <Node dk="t02b-cur1" x={84} y={56} size={68} mark={cur} label="CUR 2.0" />
        <Wire pts={[[122, 56], [240, 56]]} on={s(1)} />
        <Node dk="t02b-exports1" x={280} y={56} size={68} icon="upload" label="AWS Data Exports" w={160} lp="float" />
        <Wire pts={[[318, 56], [436, 56]]} on={s(1)} />
        <Node dk="t02b-bucket1" x={476} y={56} size={68} mark={s3} label="S3 Bucket" />
        {live && <div style={{ position: 'absolute', left: 0, top: -6 }}><Token cls={RC[0]} tone={ORANGE} square /><Token cls={RC[1]} tone={ORANGE} square /></div>}
      </Panel>
      <Panel x={0} y={150} w={262} h={156} on={s(2)}>
        <div style={box(16, 14, 34, 34)}><img src={ce} alt="" style={{ width: 34, height: 34, borderRadius: 6 }} /></div>
        <Tag x={60} y={22} w={180} size={16} align="left">Start Broad</Tag>
        <Bars x={28} y={60} h={78} vs={[0.42, 0.6, 0.5, 0.96, 0.56]} w={30} gap={14} hot={[3]} />
      </Panel>
      <Wire pts={[[262, 228], [296, 228]]} on={s(2)} />
      <Panel x={298} y={150} w={262} h={156} on={s(2)} delay={90}>
        <div style={box(16, 14, 34, 34)}><img src={cur} alt="" style={{ width: 34, height: 34, borderRadius: 6 }} /></div>
        <Tag x={60} y={22} w={190} size={16} align="left">Resource-Level Detail</Tag>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ ...box(16, 58 + i * 22, 230, 18), borderRadius: 6, background: c === i ? '#FFF1E6' : '#EDF3FF', transition: `background 320ms ${EASE}` }}>
            <i style={{ ...box(8, 5, 8, 8), borderRadius: 3, background: i === 1 ? ORANGE : BLUE }} /><Lines x={26} y={6} ws={[70 - i * 6]} h={6} color="#A9C2F7" /><Lines x={116} y={6} ws={[52 - (i % 2) * 14]} h={6} color="#A9C2F7" /><Lines x={186} y={6} ws={[34]} h={6} color={i === 1 ? ORANGE : '#6E9BFF'} />
          </div>
        ))}
      </Panel>
      {live && <div style={{ position: 'absolute', left: 0, top: 150 }}><Token cls={RC[2]} tone={ORANGE} /></div>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T03: the axis from flexibility to discount depth */
const SLIDE = K.ride('t03', [[30, 296], [1080, 296]], 0, 5, 5.2)
const T03: Fig = (p) => {
  const { s, live } = useBuild(p)
  const names = (p.names as string[]) ?? [], off = (p.off as string[]) ?? []
  const paid = [1, 0.3, 0.3, 0.1]
  const lockIn: [Ico3DName, string][] = [['unlock', 'No Commitment'], ['calendar', '1 Or 3 Years'], ['calendar', '1 Or 3 Years'], ['bolt', 'Reclaimable']]
  return (
    <div style={{ position: 'relative', width: 1110, height: 338 }}>
      {names.map((n, i) => (
        <Panel key={n} x={i * 285} y={0} w={255} h={252} on={s(i + 1)} radius={20}>
          <div data-k={`t03-option${i + 1}`} style={{ ...box(20, 20, 215, 56), display: 'flex', alignItems: 'center', gap: 12 }}>
            {i === 3 ? <Plinth size={56}><Ico3D name="bolt" size={40} /></Plinth> : <MarkTile src={[ec2, ri, sp][i]} size={56} />}
            <span style={{ ...tag(18), whiteSpace: 'normal', textAlign: 'left' }}>{n}</span>
          </div>
          <div style={{ ...tag(25, i ? GREEN : NAVY), ...box(20, 96, 215, 32), textAlign: 'left' }}>{off[i].replace('rate', 'Rate').replace('to', 'To')}</div>
          <span style={{ ...box(20, 138, 215, 24), borderRadius: 9, background: i ? 'repeating-linear-gradient(115deg,#BDEBCF 0 7px,#DDF6E6 7px 14px)' : '#DCE6FB' }} />
          <span data-k={`t03-price${i + 1}`} style={{ ...box(20, 138, 215 * paid[i], 24), borderRadius: 9, background: `linear-gradient(180deg,#6E9BFF,${BLUE})` }} />
          <div style={{ ...box(20, 186, 215, 46), borderRadius: 12, background: '#EDF3FF', display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px' }}><Ico3D name={lockIn[i][0]} size={30} d={i * 0.3} /><span style={tag(16)}>{lockIn[i][1]}</span></div>
        </Panel>
      ))}
      {names.map((n, i) => <Wire key={n} pts={[[i * 285 + 127, 252], [i * 285 + 127, 290]]} head={0} color="#A9C2F7" on={s(i + 1)} />)}
      <Show on={s(1)} style={{ ...box(0, 291, 1110, 10), zIndex: 2 }}>
        <svg width={1110} height={24} style={{ position: 'absolute', left: 0, top: -7 }}>
          <defs><linearGradient id="t03axis"><stop offset="0" stopColor={BLUE} /><stop offset="1" stopColor={GREEN} /></linearGradient></defs>
          <rect x={14} y={9} width={1082} height={6} rx={3} fill="url(#t03axis)" /><path d="M0 12 L18 2 L18 22 Z" fill={BLUE} /><path d="M1110 12 L1092 2 L1092 22 Z" fill={GREEN} />
        </svg>
      </Show>
      {names.map((n, i) => <Dot key={n} x={i * 285 + 127} y={296} r={8} color={[BLUE, '#2B77C9', '#279297', GREEN][i]} on={s(i + 1)} />)}
      <Tag x={0} y={316} w={300} size={18} color={BLUE} align="left">Flexibility</Tag><Tag x={810} y={316} w={300} size={18} color={GREEN} align="right">Discount Depth</Tag>
      {live && <Token cls={SLIDE} tone={ORANGE} />}
    </div>
  )
}

/* ---------------------------------------------------------------- T03-C: one day's load, bought three ways */
const TIDE = (t: number) => 0.18 + 0.24 * Math.max(0, Math.sin((t - 0.24) * Math.PI * 1.75)) + 0.03 * Math.sin(t * 24)
const SWEEP = loop('sweep', 6, '0% { transform: translateX(0); opacity: 0 } 4%,94% { opacity: 1 } 100% { transform: translateX(690px); opacity: 0 }', 'linear')
const T03C: Fig = (p) => {
  const { s, live } = useBuild(p)
  const X = 52, W0 = 696, base = 292, flat = 178
  const top = plot(40, X, flat - 144, W0, 144, (t) => TIDE(t) * 1.55)
  const area = `M ${top.map((q) => q.join(' ')).join(' L ')} L ${X + W0} ${flat} L ${X} ${flat} Z`
  const leg: [string | null, Ico3DName, string, string, string][] = [[sp, 'lock', 'Commit', 'Steady Baseline', BLUE], [ec2, 'cpu', 'On-Demand', 'Variable Load', TEAL], [null, 'bolt', 'Spot', 'Fault-Tolerant Batch Work', ORANGE]]
  return (
    <div style={{ position: 'relative', width: 1110, height: 344 }}>
      <Panel x={0} y={0} w={776} h={344} on={s(1)} radius={20}>
        <Axes x={X - 4} y={22} w={W0 + 10} h={base - 20} on={s(1)} />
        <Tag x={2} y={150} w={44} size={15} color={GREY}>Load</Tag><Tag x={X} y={308} w={W0} size={15} color={GREY}>Time</Tag>
        <Show on={s(1)} style={{ ...box(X, flat, W0, base - flat), zIndex: 3 }}><div data-k="t03c-baseline1" style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg,#5B8CFF,${BLUE})`, display: 'grid', placeItems: 'center' }}><span style={tag(18, '#FFFFFF')}>Steady Baseline</span></div></Show>
        <Show on={s(2)} style={{ position: 'absolute', inset: 0, zIndex: 3 }}><svg width={776} height={344} style={{ position: 'absolute', inset: 0 }}><path data-k="t03c-variable1" d={area} fill={TEAL} fillOpacity={0.82} /></svg></Show>
        <Tag x={300} y={126} w={260} size={18} color="#FFFFFF" on={s(2)} z={5}>Variable Load</Tag>
        {[0, 1, 2].map((i) => <Show key={i} on={s(3)} delay={i * 80} style={{ ...box(X + 8 + i * 50, 62, 44, 62), zIndex: 4 }}><div data-k={`t03c-batch${i + 1}`} style={{ height: 62, borderRadius: 9, background: 'linear-gradient(180deg,#FFB27D,#FF8A3D)', display: 'grid', placeItems: 'center' }}><Ico3D name="cube" size={30} loop="none" /></div></Show>)}
        <Tag x={X + 8} y={36} w={144} size={16} on={s(3)}>Batch Work</Tag>
        {live && <span className={SWEEP} style={{ ...box(X, 24, 3, base - 24), borderRadius: 9, background: NAVY, zIndex: 6, opacity: 0 }} />}
      </Panel>
      {leg.map(([m, ic, n, w, col], i) => (
        <Panel key={n} x={800} y={i * 118} w={310} h={108} on={s(i + 1)} radius={20}>
          <span style={{ ...box(0, 22, 6, 64), borderRadius: 9, background: col }} />
          <div data-k={`t03c-way${i + 1}`} style={box(24, 26, 56, 56)}>{m ? <MarkTile src={m} size={56} /> : <Plinth size={56}><Ico3D name={ic} size={40} /></Plinth>}</div>
          <Tag x={96} y={30} w={200} size={20} align="left">{n}</Tag><Tag x={96} y={60} w={208} size={15.5} color={GREY} align="left">{w}</Tag>
        </Panel>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- T06: the same hours at two prices */
const T06: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 830)
  const row = (i: number, m: string, n: string, a: string, r: string, col: string) => (
    <Panel key={n} x={0} y={i * 104} w={560} h={92} on={s(i ? 3 : 1)}>
      <div data-k={`t06-option${i + 1}`} style={box(16, 20, 52, 52)}><MarkTile src={m} size={52} /></div>
      <div style={{ ...tag(16), ...box(80, 25, 116, 42), whiteSpace: 'normal', textAlign: 'left', display: 'flex', alignItems: 'center' }}>{n}</div>
      {[[a, 'Per Hour', 200, 78], ['8,760', 'Hours', 316, 78], [r, 'One Year', 436, 108]].map(([v, l, x, w], j) => (
        <Show key={j} on={j === 0 || s(i ? 3 : 2)} delay={j * 70} style={{ ...box(x as number, 14, w as number, 64), zIndex: 4 }}>
          <div data-k={`t06-value${i + 1}${j + 1}`} style={{ height: 64, borderRadius: 12, background: j === 2 ? col : c === j ? '#E4EDFF' : '#EDF3FF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5, transition: `background 320ms ${EASE}` }}>
            <span style={tag(j === 2 ? 21 : 19, j === 2 ? '#FFFFFF' : NAVY)}>{v}</span><span style={tag(12.5, j === 2 ? '#FFFFFF' : GREY)}>{l}</span>
          </div>
        </Show>
      ))}
      <Tag x={282} y={34} w={30} size={22} color={GREY} on={s(i ? 3 : 2)}>×</Tag><Tag x={398} y={34} w={34} size={22} color={GREY} on={s(i ? 3 : 2)}>=</Tag>
    </Panel>
  )
  return (
    <Frame w={560} h={326}>
      {row(0, ec2, 'On-Demand', '$0.10', '$876', NAVY)}
      {row(1, sp, 'One-Year Commitment', '$0.06', '$525.60', BLUE)}
      <Panel x={0} y={208} w={560} h={118} on={s(3)}>
        {([['$876', 1, NAVY], ['$525.60', 0.6, BLUE]] as const).map(([v, k, col], i) => (
          <div key={v}><span style={{ ...box(18, 18 + i * 44, 430, 36), borderRadius: 10, background: '#EDF3FF' }} /><span data-k={`t06-bar${i + 1}`} style={{ ...box(18, 18 + i * 44, 430 * k, 36), borderRadius: 10, background: col }} /><Tag x={462} y={27 + i * 44} w={90} size={18} align="left" color={col}>{v}</Tag></div>
        ))}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T06-B: the crossing point */
const G6 = { x: 78, y: 26, w: 440, h: 222 }
const u6 = (k: number) => G6.x + G6.w * k, d6 = (v: number) => G6.y + G6.h - (v / 960) * G6.h
const RIDE6 = K.ride('t06b', [[u6(0), d6(0)], [u6(0.6), d6(525.6)], [u6(1), d6(876)]], 0, 3, 3.3)
const T06B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={316}>
      <Show on={s(1)} style={{ ...box(u6(0), G6.y, G6.w * 0.6, G6.h), zIndex: 1 }}><div style={{ height: G6.h, background: '#EEF1F8' }} /></Show>
      <Show on={s(1)} style={{ ...box(u6(0.6), G6.y, G6.w * 0.4, G6.h), zIndex: 1 }}><div style={{ height: G6.h, background: '#E1F6E9' }} /></Show>
      <Axes x={G6.x} y={G6.y} w={G6.w} h={G6.h} />
      <Curve straight pts={[[u6(0), d6(0)], [u6(1), d6(876)]]} color={NAVY} width={4.5} on={s(1)} />
      <Curve straight pts={[[u6(0), d6(525.6)], [u6(1), d6(525.6)]]} color={BLUE} width={4.5} on={s(1)} delay={120} />
      <Curve straight dash="7 7" pts={[[u6(0.6), d6(525.6)], [u6(0.6), d6(0)]]} color={ORANGE} width={2.5} on={s(1)} delay={260} />
      <span className={live ? PULSE : undefined} style={{ ...box(u6(0.6) - 11, d6(525.6) - 11, 22, 22), zIndex: 7 }}><Dot dk="t06b-break1" x={11} y={11} r={10} color={ORANGE} on={s(1)} delay={300} /></span>
      <Tag x={u6(0.6) - 40} y={256} w={80} size={20} color={ORANGE} on={s(1)}>60%</Tag>
      <Tag x={0} y={d6(876) - 9} w={72} size={16} align="right" color={NAVY}>$876</Tag><Tag x={0} y={d6(525.6) - 9} w={72} size={16} align="right" color={BLUE}>$525.60</Tag>
      <Tag x={u6(0) + 12} y={d6(525.6) - 28} w={140} size={16} align="left" color={BLUE}>Commitment</Tag>
      <Tag x={u6(0.6) + 6} y={G6.y + 10} w={100} size={16} align="right" color={NAVY}>On-Demand</Tag>
      <Tag x={u6(0) + 40} y={G6.y + 12} w={180} size={16} color={GREY} on={s(2)}>On-Demand Wins</Tag>
      <Tag x={u6(0.6)} y={G6.y + 172} w={G6.w * 0.4} size={16} color={GREEN} on={s(2)}>Commitment Saves</Tag>
      <Curve straight dash="9 7" pts={[[u6(0), d6(350)], [u6(1), d6(350)]]} color={TEAL} width={3.5} on={s(3)} />
      <Dot dk="t06b-break2" x={u6(350 / 876)} y={d6(350)} r={8} color={TEAL} on={s(3)} delay={200} />
      <Tag x={u6(0.6)} y={d6(350) - 28} w={G6.w * 0.4 - 8} size={16} align="right" color={TEAL} on={s(3)}>Three-Year Term</Tag>
      <Tag x={G6.x} y={290} w={G6.w} size={15} color={GREY}>Utilization</Tag>
      {live && <Token cls={RIDE6} tone={ORANGE} />}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T07: one instance, four tags; one tag drives a script */
const Y7 = [29, 75, 121, 167]
const RS7 = [K.ride('t07a', [[176, 269], [268, 269]], 0, 0.9, 2.2), K.ride('t07b', [[336, 269], [440, 269]], 1, 1.9, 2.2)]
const T07: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={326}>
      <Panel x={0} y={0} w={560} h={196} on={s(1)}>
        <Node dk="t07-instance1" x={84} y={86} size={92} mark={ec2} label="EC2 Instance" ts={16} />
        {Y7.map((y, i) => <Wire key={i} pts={[[132, 86], [176, 86], [176, y], [218, y]]} head={0} color="#A9C2F7" on={s(i < 3 ? 1 : 2)} />)}
        <KV dk="t07-tag1" x={214} y={Y7[0] - 17} h={34} w={316} k="CostCenter" v="data-eng" on={s(1)} />
        <KV dk="t07-tag2" x={214} y={Y7[1] - 17} h={34} w={316} k="Project" v="checkout-service" on={s(1)} delay={70} />
        <KV dk="t07-tag3" x={214} y={Y7[2] - 17} h={34} w={316} k="Environment" v="prod" on={s(1)} delay={140} />
        <KV dk="t07-tag4" x={214} y={Y7[3] - 17} h={34} w={316} k="Owner" on={s(2)} tone={ORANGE}><Ico3D name="user" size={28} loop="none" /></KV>
      </Panel>
      <Panel x={0} y={212} w={560} h={114} on={s(3)}>
        <KV dk="t07-tag5" x={18} y={39} w={156} k="AutoShutdown" tone={TEAL} />
        <Wire pts={[[176, 57], [266, 57]]} on={s(3)} />
        <Node dk="t07-script1" x={302} y={46} size={60} icon="code" label="Script" />
        <Wire pts={[[336, 57], [438, 57]]} on={s(3)} />
        <Node dk="t07-server1" x={474} y={46} size={60} icon="power" label="Shutdown" lp="pulse" />
      </Panel>
      {live && RS7.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T07-B: allowed values; two spellings; a template that tags */
const RT7 = [K.ride('t07b0', [[132, 288], [222, 288]], 0, 0.9, 2.2), K.ride('t07b1', [[290, 288], [348, 288]], 1, 1.9, 2.2)]
const T07B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 830)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={334} h={200} on={s(1)}>
        <div style={{ ...box(0, 0, 334, 42), borderRadius: '18px 18px 0 0', background: 'linear-gradient(180deg,#F4F8FF,#E3ECFF)' }} />
        <Tag x={18} y={13} w={100} size={16} align="left">Key</Tag><Tag x={136} y={13} w={180} size={16} align="left">Allowed Values</Tag>
        {['CostCenter', 'Project', 'Environment'].map((k, i) => (
          <div key={k} data-k={`t07b-key${i + 1}`}>
            <Tag x={18} y={62 + i * 48} w={112} align="left">{k}</Tag>
            {i > 0 && <span style={{ ...box(16, 46 + i * 48, 302, 1.5), background: '#DCE6FA' }} />}
            {i < 2 ? <><i style={{ ...box(136, 60 + i * 48, 76 + i * 14, 20), borderRadius: 8, background: '#E1EAFD' }} /><i style={{ ...box(222 + i * 14, 60 + i * 48, 70 - i * 6, 20), borderRadius: 8, background: '#E1EAFD' }} /></>
              : ['dev', 'staging', 'prod'].map((v, j) => <span key={v} style={{ ...box([126, 180, 262][j], 152, [48, 76, 54][j], 32), borderRadius: 9, display: 'grid', placeItems: 'center', fontFamily: MONO, fontSize: 14, color: NAVY, background: c === j ? '#D3E0FF' : '#EDF3FF', boxShadow: 'inset 0 0 0 1.5px #C9D7F5', transition: `background 320ms ${EASE}` }}>{v}</span>)}
          </div>
        ))}
      </Panel>
      {(['prod', 'Prod'] as const).map((v, i) => (
        <Panel key={v} x={354} y={i * 105} w={206} h={95} on={s(2)} delay={i * 90}>
          <span style={{ ...box(0, 18, 6, 59), borderRadius: 9, background: i ? ORANGE : BLUE }} />
          <div data-k={`t07b-group${i + 1}`} style={box(22, 24, 46, 46)}><MarkTile src={ec2} size={46} /></div>
          <div style={{ ...box(80, 34, 74, 28), fontFamily: MONO, fontSize: 20, fontWeight: 600, color: i ? '#D9691C' : BLUE, zIndex: 4 }}>{v}</div>
          <Bars x={152} y={26} h={46} vs={i ? [0.35, 0.5] : [0.9, 0.7]} w={14} gap={6} color={i ? ORANGE : '#7CA4FF'} />
        </Panel>
      ))}
      <Panel x={0} y={220} w={560} h={138} on={s(3)}>
        <Node dk="t07b-template1" x={92} y={58} size={70} mark={cfn} label="Template" />
        <Wire pts={[[130, 58], [220, 58]]} on={s(3)} />
        <Node dk="t07b-launch1" x={256} y={58} size={64} icon="rocket" label="Launch" lp="float" />
        <Wire pts={[[290, 58], [346, 58]]} on={s(3)} />
        <Node dk="t07b-instance1" x={384} y={58} size={70} mark={ec2} label="EC2" />
        <KV x={428} y={40} w={114} k="Project" dk="t07b-tag1" />
      </Panel>
      {live && <div style={{ position: 'absolute', left: 0, top: -10 }}>{RT7.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</div>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T08: the gate at launch; tag policies for templates */
const OKP: Pt[] = [[110, 104], [176, 104]], YES: Pt[] = [[356, 104], [394, 104], [394, 54], [434, 54]], NO: Pt[] = [[356, 104], [394, 104], [394, 158], [434, 158]]
const RG = [K.ride('t08a', OKP, 0, 0.6, 3.2), K.ride('t08b', YES, 0.8, 1.5, 3.2), K.ride('t08c', OKP, 1.6, 2.2, 3.2), K.ride('t08d', NO, 2.4, 3.1, 3.2)]
const RI8 = [K.ride('t08e', [[126, 288], [240, 288]], 0, 0.9, 2.2), K.ride('t08f', [[318, 288], [434, 288]], 1, 1.9, 2.2)]
const T08: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={212} on={s(1)}>
        <Node dk="t08-request1" x={70} y={104} size={74} icon="rocket" label="Launch Request" w={134} lp="none" />
        <Wire pts={OKP} on={s(1)} />
        <div data-k="t08-gate1" style={{ ...box(178, 26, 178, 160), borderRadius: 16, background: 'linear-gradient(180deg,#F4F8FF,#E6EEFF)', boxShadow: `inset 0 0 0 2px ${BLUE}`, zIndex: 3 }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 14, paddingTop: 16 }}><MarkTile src={org} size={50} /><MarkTile src={iam} size={50} /></div>
          <Tag x={6} y={78} w={166} size={15}>SCP / IAM Condition</Tag>
          <div style={{ ...box(14, 108, 150, 34), borderRadius: 9, background: '#17254D', display: 'grid', placeItems: 'center', fontFamily: MONO, fontVariantLigatures: 'none', fontSize: 13.5, color: '#DCE7FF' }}>aws:RequestTag</div>
        </div>
        <Wire pts={YES} color={GREEN} on={s(1)} delay={150} /><Wire pts={NO} color={RED} on={s(1)} delay={150} />
        <Node dk="t08-allowed1" x={464} y={54} size={56} icon="check" label="Allowed" lp="none" w={100} />
        <Node dk="t08-denied1" x={464} y={152} size={56} icon="cross" label="Denied" lp="none" w={100} />
        <Wire pts={[[432, 158], [434, 158]]} head={0} color={RED} on={s(1)} />
      </Panel>
      <Panel x={0} y={230} w={560} h={128} on={s(2)}>
        <Node dk="t08-iac1" x={88} y={52} size={64} mark={cfn} label="IaC Deployment" w={150} />
        <Wire pts={[[124, 52], [238, 52]]} on={s(2)} />
        <Node dk="t08-policies1" x={278} y={52} size={64} icon="policy" label="Tag Policies" lp="none" />
        <Wire pts={[[314, 52], [432, 52]]} on={s(2)} />
        <Node dk="t08-tags1" x={470} y={52} size={64} icon="tag" label="Required Tags" w={150} lp="swing" />
      </Panel>
      {live && <>
        <Token cls={RG[0]} tone={GREEN} /><Token cls={RG[1]} tone={GREEN} /><Token cls={RG[2]} tone={RED} /><Token cls={RG[3]} tone={RED} />
        <div style={{ position: 'absolute', left: 0, top: -6 }}>{RI8.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</div>
      </>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T08-B: the audit that keeps running */
const SCAN = loop('scan', 5, '0%,6% { transform: translateX(0) } 28%,34% { transform: translateX(130px) } 58%,64% { transform: translateX(260px) } 88%,94% { transform: translateX(390px) } 100% { transform: translateX(0) }')
const RA = [K.ride('t08g', [[246, 196], [140, 196], [140, 236]], 0, 1, 2.2), K.ride('t08h', [[314, 196], [420, 196], [420, 236]], 0.6, 1.6, 2.2)]
const T08B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const has = [true, false, true, false]
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={138} on={s(1)}>
        {has.map((ok, i) => (
          <div key={i}>
            <Node dk={`t08b-resource${i + 1}`} x={85 + i * 130} y={48} size={62} mark={ec2} label="" />
            <div style={{ ...box(38 + i * 130, 92, 94, 30), borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: ok ? '#E1F6E9' : '#FFF1E6', boxShadow: `inset 0 0 0 1.5px ${ok ? GREEN : ORANGE}`, zIndex: 3 }}><Ico3D name={ok ? 'tag' : 'warn'} size={20} loop="none" /><span style={tag(14, ok ? '#167A41' : '#B5530F')}>{ok ? 'Tagged' : 'Missing'}</span></div>
          </div>
        ))}
        {live && <span className={SCAN} style={{ ...box(106, 40, 40, 40), zIndex: 7 }}><Ico3D name="search" size={40} loop="none" /></span>}
      </Panel>
      <Wire pts={[[280, 138], [280, 160]]} head={0} on={s(1)} />
      <Show on={s(1)} style={{ ...box(246, 162, 68, 68), zIndex: 4 }}><div data-k="t08b-config1"><MarkTile src={config} size={68} /></div></Show>
      <Tag x={180} y={234} w={200} size={15} on={s(1)}>Config Rule Audit</Tag>
      {([['Tag Editor', 'tag', 0, [[246, 196], [120, 196], [120, 260]]], ['Config Dashboard', 'dashboard', 290, [[314, 196], [440, 196], [440, 260]]]] as const).map(([n, ic, x, w], i) => (
        <div key={n}>
          <Wire pts={w as unknown as Pt[]} on={s(2)} />
          <Panel x={x} y={262} w={270} h={96} on={s(2)}>
            <div data-k={`t08b-report${i + 1}`} style={box(16, 21, 54, 54)}><Plinth size={54}><Ico3D name={ic} size={40} d={i * 0.4} /></Plinth></div>
            <Tag x={84} y={24} w={176} size={16} align="left">{n}</Tag>
            {[0, 1].map((j) => <span key={j} style={{ ...box(84 + j * 82, 52, 74, 22), borderRadius: 7, background: '#FFF1E6', boxShadow: `inset 0 0 0 1.5px ${ORANGE}`, zIndex: 3 }}><i style={{ ...box(8, 7, 8, 8), borderRadius: 9, background: ORANGE }} /><i style={{ ...box(22, 8, 42, 6), borderRadius: 9, background: '#F6C49F' }} /></span>)}
          </Panel>
        </div>
      ))}
      {live && RA.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T09-B: switch the tag on, wait, group by it */
const R9 = [K.ride('t09a', [[322, 149], [390, 149]], 0, 1, 2.4), K.ride('t09b', [[620, 149], [688, 149]], 1.2, 2.2, 2.4)]
const T09B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const keys = ['Project', 'Environment', 'CostCenter']
  return (
    <div style={{ position: 'relative', width: 1110, height: 298 }}>
      <Win dk="t09b-console1" x={0} y={0} w={320} h={298} name="Billing Console" on={s(1)}>
        {keys.map((k, i) => (
          <div key={k} data-k={`t09b-tag${i + 1}`} style={{ ...box(18, 64 + i * 72, 284, 60), borderRadius: 13, background: '#EDF3FF', zIndex: 3 }}>
            <div style={box(12, 13, 34, 34)}><Ico3D name="tag" size={34} loop={i ? 'none' : 'swing'} /></div><Tag x={58} y={21} w={130} size={16} align="left">{k}</Tag>
            <span style={{ ...box(218, 17, 48, 26), borderRadius: 99, background: i < 1 ? GREEN : '#C3CFE8' }}><i style={{ ...box(i < 1 ? 25 : 3, 3, 20, 20), borderRadius: 99, background: '#FFFFFF' }} /></span>
          </div>
        ))}
      </Win>
      <Wire pts={[[320, 149], [390, 149]]} on={s(2)} />
      <Panel x={392} y={49} w={228} h={200} on={s(2)} radius={20}>
        <div data-k="t09b-wait1" style={box(66, 24, 96, 96)}><Meter x={48} y={48} r={46} live={live} /></div>
        <Tag x={10} y={144} w={208} size={20}>Up To 24 Hours</Tag>
      </Panel>
      <Wire pts={[[620, 149], [688, 149]]} on={s(3)} />
      <Win dk="t09b-explorer1" x={690} y={0} w={420} h={298} mark={ce} name="Cost Explorer" on={s(3)}>
        <Pill x={228} y={7} w={132} h={32} icon="tag" label="By Project" />
        <Axes x={24} y={70} w={372} h={172} />
        {[0, 1, 2, 3].map((g) => <div key={g}>{[[0.78, 0.5, 0.3], [0.84, 0.46, 0.36], [0.7, 0.56, 0.34], [0.94, 0.52, 0.28]][g].map((v, j) => <span key={j} style={{ ...box(42 + g * 90 + j * 22, 240 - 158 * v, 19, 158 * v), borderRadius: '5px 5px 0 0', background: [BLUE, TEAL, '#9DB8F5'][j], zIndex: 4 }} />)}</div>)}
        <div style={{ ...box(24, 256, 380, 24), display: 'flex', alignItems: 'center', gap: 8, zIndex: 4 }}><i style={{ width: 14, height: 14, borderRadius: 4, background: BLUE }} /><span style={{ ...tag(14), fontFamily: MONO }}>checkout-service</span><i style={{ width: 14, height: 14, borderRadius: 4, background: TEAL, marginLeft: 14 }} /><i style={{ width: 56, height: 7, borderRadius: 9, background: '#C3D4F8' }} /><i style={{ width: 14, height: 14, borderRadius: 4, background: '#9DB8F5', marginLeft: 14 }} /><i style={{ width: 46, height: 7, borderRadius: 9, background: '#C3D4F8' }} /></div>
      </Win>
      {live && R9.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
    </div>
  )
}
export const figures: Record<string, Fig> = { T01, T01B, T02, T02B, T03, T03C, T06, T06B, T07, T07B, T08, T08B, T09B }
