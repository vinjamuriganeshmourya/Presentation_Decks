import type { CSSProperties, ReactNode } from 'react'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { EASE, ORANGE, Show, Panel, Plinth, MarkTile, Wire, Token, tag, useCycle, type Pt } from '@/engine/figkit'
import { useInstant } from '@/motion/instant'
import { K, Frame, loop, useBuild, box, Node, Tag, Win, Widget, Pill, Coin, Curve, Axes, Dot, Bars, Area, Head, plot, tc, BLUE, GREEN, RED, TEAL, NAVY, GREY, PULSE, BLINK, type Fig } from './kit'
import { DOTS } from './map'
import fn from '../images/aws-lambda.svg'
import s3 from '../images/aws-s3.svg'
import kin from '../images/aws-kinesis.svg'
import sus from '../images/aws-sustainability.svg'
import braket from '../images/aws-braket.svg'
import qpu from '../images/res-braket-qpu.svg'
import sim from '../images/res-braket-simulator.svg'

/* SESSION 32, sections 3-5 (slides T08-T16C). Everything is in by 2.5 s; no figure follows the lit point (correction 20). */

/** the lit card of a slide whose points are the visual (Session 29) */
function Card({ x, y = 0, w, h, on, lit, children, dk }: { x: number; y?: number; w: number; h: number; on: boolean; lit: boolean; children?: ReactNode; dk: string }) {
  const instant = useInstant()
  const skin: CSSProperties = { position: 'absolute', inset: 0, borderRadius: 20, background: 'linear-gradient(180deg,#FFFFFF,#F6F9FF)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, boxShadow: lit ? `0 0 0 3px ${BLUE}, 0 18px 32px -18px rgba(45,99,251,0.6)` : 'inset 0 0 0 1.5px #D3DEF6, 0 14px 26px -18px rgba(31,64,140,0.5)' }
  return <Show on={on} style={{ ...box(x, y, w, h), zIndex: 3 }}><div data-k={dk} style={skin} />{children}</Show>
}
/** the pale picture window of a card */
const Pic = ({ w, h, children }: { w: number; h: number; children: ReactNode }) => <div style={{ ...box(14, 14, w, h), borderRadius: 14, background: 'linear-gradient(180deg,#F1F6FF,#DFE9FF)', overflow: 'hidden' }}>{children}</div>
/** an arrow head alone: a term going down or up */
const Trend = ({ x, y, up = false, color, live }: { x: number; y: number; up?: boolean; color: string; live: boolean }) => (
  <span className={live ? (up ? RISE : SINK) : undefined} style={{ ...box(x, y, 18, 26), zIndex: 4 }}><svg width={18} height={26} style={{ display: 'block', transform: up ? 'none' : 'rotate(180deg)' }}><path d="M 9 2 L 17 12 H 12 V 24 H 6 V 12 H 1 Z" fill={color} /></svg></span>
)
const SINK = loop('sink', 1.8, '0%,100% { transform: translateY(-3px) } 50% { transform: translateY(3px) }')
const RISE = loop('rise', 1.8, '0%,100% { transform: translateY(3px) } 50% { transform: translateY(-3px) }')
const PUFF = loop('puff', 2.4, '0% { transform: translateY(8px) scale(0.6); opacity: 0 } 25% { opacity: 0.75 } 100% { transform: translateY(-34px) scale(1.25); opacity: 0 }', 'ease-out')
const Smoke = ({ x, y, live }: { x: number; y: number; live: boolean }) => <>{[0, 1, 2].map((i) => <i key={i} className={live ? PUFF : undefined} style={{ ...box(x - 10 + (i - 1) * 7, y - i * (live ? 0 : 13), 20, 20), borderRadius: 99, background: '#A9B4CC', opacity: live ? 0 : 0.6 - i * 0.15, animationDelay: `${-i * 0.8}s`, zIndex: 3 }} />)}</>

/* ---------------------------------------------------------------- T08: how much, what share, what it depends on */
const R8 = [K.ride('t08a', [[106, 122], [106, 150], [190, 150], [190, 182]], 0, 1, 2), K.ride('t08b', [[274, 122], [274, 150], [190, 150], [190, 182]], 0, 1, 2)]
const T08: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <div style={{ position: 'relative', width: 1110, height: 322 }}>
      <Panel x={0} y={0} w={400} h={322} on={s(1)} radius={20}>
        <Curve straight pts={[[30, 266], [370, 266]]} color="#9DB0D6" width={2} />
        <div data-k="t08-bar1" style={{ ...box(70, 162, 100, 104), borderRadius: '12px 12px 0 0', background: `linear-gradient(180deg,#7CA4FF,${BLUE})`, zIndex: 3 }} />
        <div data-k="t08-bar2" style={{ ...box(230, 58, 100, 208), borderRadius: '12px 12px 0 0', background: `linear-gradient(180deg,#FFB27D,${ORANGE})`, zIndex: 3 }} />
        <span style={{ ...box(230, 160, 100, 2.5), background: 'rgba(255,255,255,0.8)', zIndex: 4 }} />
        <Tag x={60} y={132} w={120} size={21}>415 TWh</Tag><Tag x={200} y={28} w={160} size={19}>Roughly Double</Tag>
        <Tag x={70} y={280} w={100} size={18} color={GREY}>2024</Tag><Tag x={230} y={280} w={100} size={18} color={GREY}>2030</Tag>
      </Panel>
      <Panel x={420} y={0} w={290} h={322} on={s(2)} radius={20}>
        {Array.from({ length: 200 }, (_, i) => { const hot = i >= 197; return <i key={i} data-k={hot ? `t08-share${i - 196}` : undefined} className={hot && live ? BLINK : undefined} style={{ ...box(25 + (i % 20) * 12.1, 28 + Math.floor(i / 20) * 20.5, 9.6, 16), borderRadius: 3, background: hot ? ORANGE : '#C6D6F9' }} /> })}
        <Tag x={0} y={250} w={290} size={24} color={BLUE}>1.5%</Tag><Tag x={0} y={284} w={290} size={17}>Of Global Demand</Tag>
      </Panel>
      <Panel x={730} y={0} w={380} h={322} on={s(3)} radius={20}>
        <Node dk="t08-energy1" x={106} y={54} size={68} icon="meter" label="Energy Used" ts={17} w={150} />
        <Node dk="t08-grid1" x={274} y={54} size={68} icon="turbine" label="Clean Grid" ts={17} w={150} />
        <Wire pts={[[106, 118], [106, 152], [190, 152], [190, 188]]} head={0} on={s(3)} /><Wire pts={[[274, 118], [274, 152], [190, 152], [190, 188]]} on={s(3)} />
        <Node dk="t08-footprint1" x={190} y={228} size={76} icon="leaf" label="Carbon Footprint" ts={18} w={200} />
        {live && <div style={{ position: 'absolute', left: 0, top: 2 }}>{R8.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</div>}
      </Panel>
    </div>
  )
}

/* ---------------------------------------------------------------- T08-B: the formula; the PUE fraction */
const T08B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 830)
  const term: [number, number, Ico3DName, string, string][] = [[14, 144, 'leaf', 'Footprint', 'gCO2e'], [198, 138, 'meter', 'Energy Used', 'kWh'], [376, 170, 'pylon', 'Carbon Intensity', 'gCO2e per kWh']]
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={158} on={s(1)}>
        {term.map(([x, w, ic, n, u], i) => (
          <div key={n} data-k={`t08b-term${i + 1}`} style={{ ...box(x, 14, w, 130), borderRadius: 16, background: c === i ? '#FFF1E6' : '#EDF3FF', transition: `background 320ms ${EASE}`, zIndex: 3 }}>
            <div style={box(w / 2 - 28, 12, 56, 56)}><Ico3D name={ic} size={56} loop={i === 1 ? 'pulse' : 'bob'} d={i * 0.3} /></div>
            <Tag x={0} y={78} w={w} size={17}>{n}</Tag><div style={{ ...tag(15, GREY), ...box(0, 102, w, 20) }}>{u}</div>
          </div>
        ))}
        <Tag x={160} y={64} w={36} size={26} color={GREY}>=</Tag><Tag x={338} y={64} w={36} size={26} color={GREY}>×</Tag>
      </Panel>
      <Panel x={0} y={174} w={560} h={184} on={s(2)}>
        <Tag x={16} y={64} w={58} size={24} color={BLUE}>PUE</Tag><Tag x={74} y={64} w={24} size={24} color={GREY}>=</Tag>
        <div data-k="t08b-facility1" style={{ ...box(104, 16, 176, 52), borderRadius: 12, background: '#EDF3FF', display: 'grid', placeItems: 'center' }}><span style={tag(16)}>Total Facility Power</span></div>
        <span style={{ ...box(104, 76, 176, 3), borderRadius: 9, background: NAVY }} />
        <div data-k="t08b-equipment1" style={{ ...box(104, 87, 176, 52), borderRadius: 12, background: '#EDF3FF', display: 'grid', placeItems: 'center' }}><span style={tag(16)}>IT Equipment Power</span></div>
        <span style={{ ...box(300, 16, 1.5, 152), background: '#D3DEF6' }} />
        {([[16, 74, ''], [68, 12, 'Closer To 1.0']] as const).map(([y, o, n], i) => (
          <Show key={y} on={s(i + 2)} style={{ ...box(320, y, 226, 36), zIndex: 3 }}>
            <span data-k={`t08b-it${i + 1}`} style={{ ...box(0, 0, 146, 36), borderRadius: '10px 0 0 10px', background: `linear-gradient(180deg,#5B8CFF,${BLUE})` }} />
            <span data-k={`t08b-overhead${i + 1}`} style={{ ...box(148, 0, o, 36), borderRadius: '0 10px 10px 0', background: `linear-gradient(180deg,#FFB27D,${ORANGE})` }} />
            {i === 1 && <div style={box(176, 0, 36, 36)}><Ico3D name="check" size={36} loop="pulse" /></div>}
            {n && <Tag x={0} y={42} w={226} size={16} align="left">{n}</Tag>}
          </Show>
        ))}
        <i style={{ ...box(320, 146, 15, 13), borderRadius: 4, background: BLUE }} /><Tag x={341} y={144} w={100} size={14} align="left">IT Equipment</Tag>
        <i style={{ ...box(450, 146, 15, 13), borderRadius: 4, background: ORANGE }} /><Tag x={471} y={144} w={76} size={14} align="left">Overhead</Tag>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T08-C: the three scopes */
const R8C = [K.ride('t08c2', [[116, 104], [196, 104]], 0, 0.9, 1.5), K.ride('t08c3', [[92, 104], [126, 104]], 0, 0.5, 2), K.ride('t08c4', [[196, 104], [230, 104]], 0.8, 1.3, 2)]
const T08C: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const names = (p.points as string[]) ?? []
  const pics = [
    <><div style={{ ...box(104, 66, 114, 114), zIndex: 3 }}><Ico3D name="building" size={114} loop="none" /></div><Smoke x={132} y={52} live={live} /><Smoke x={192} y={52} live={live} /></>,
    <><div style={{ ...box(30, 58, 92, 92) }}><Ico3D name="pylon" size={92} loop="none" /></div><Wire pts={[[122, 104], [198, 104]]} on={s(2)} width={3.2} head={12} /><div style={{ ...box(202, 58, 92, 92) }}><Ico3D name="building" size={92} loop="none" /></div>{live && <Token cls={R8C[0]} tone={ORANGE} size={12} />}</>,
    <><div style={box(18, 68, 72, 72)}><Ico3D name="chip" size={72} loop="bob" /></div><Wire pts={[[92, 104], [124, 104]]} on={s(3)} width={3.2} head={11} /><div style={box(126, 68, 72, 72)}><Ico3D name="package" size={72} loop="bob" d={0.4} /></div><Wire pts={[[200, 104], [230, 104]]} on={s(3)} width={3.2} head={11} /><div style={box(234, 68, 72, 72)}><Ico3D name="server" size={72} loop="bob" d={0.8} /></div>{live && <><Token cls={R8C[1]} tone={ORANGE} /><Token cls={R8C[2]} tone={ORANGE} /></>}</>,
  ]
  const foot: Ico3DName[] = ['building', 'pylon', 'package']
  return (
    <div style={{ position: 'relative', width: 1110, height: 344 }}>
      {names.map((n, i) => (
        <Card key={n} dk={`t08c-scope${i + 1}`} x={i * 380} w={350} h={344} on={s(i + 1)} lit={lit === i + 1}>
          <Pic w={322} h={212}>{pics[i]}</Pic>
          <div style={box(24, 252, 64, 64)}><Plinth size={64}><Ico3D name={foot[i]} size={47} d={i * 0.3} /></Plinth></div>
          <Tag x={106} y={258} w={220} size={22} align="left">Scope {i + 1}</Tag><Tag x={106} y={292} w={230} size={18} color={BLUE} align="left">{tc(n)}</Tag>
        </Card>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- T08-D: the world by carbon intensity; the terms */
const BAND = ['#25BC6E', '#F2B33D', '#E8642A', '#C9D3E8']
const T08D: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={266} on={s(1)}>
        <svg data-k="t08d-map1" width={520} height={236} style={box(20, 6, 520, 236)}>
          {DOTS.map((b, i) => <path key={i} d={b.map(([x, y]) => `M ${x - 3.3} ${y} a 3.3 3.3 0 1 0 6.6 0 a 3.3 3.3 0 1 0 -6.6 0`).join(' ')} fill={BAND[i]} />)}
        </svg>
        {['Lower Intensity', 'Medium', 'Higher'].map((n, i) => <div key={n}><i data-k={`t08d-legend${i + 1}`} style={{ ...box([128, 288, 390][i], 243, 13, 13), borderRadius: 99, background: BAND[i] }} /><Tag x={[148, 308, 410][i]} y={242} w={124} size={14.5} align="left">{n}</Tag></div>)}
      </Panel>
      {([['meter', 'Lower PUE', 'Energy', false], ['turbine', 'Renewable Grid', 'Intensity', false], ['model', 'AI Training', 'Energy', true]] as [Ico3DName, string, string, boolean][]).map(([ic, a, b, up], i) => (
        <Panel key={a} x={i * 190} y={282} w={180} h={76} on={s(i + 1)} radius={16}>
          <div data-k={`t08d-term${i + 1}`} style={box(10, 16, 44, 44)}><Plinth size={44}><Ico3D name={ic} size={33} d={i * 0.3} /></Plinth></div>
          <Tag x={62} y={18} w={114} size={14} align="left">{a}</Tag><Tag x={86} y={43} w={88} size={14.5} color={GREY} align="left">{b}</Tag>
          <Trend x={62} y={38} up={up} color={up ? RED : GREEN} live={live} />
        </Panel>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T09: later, or somewhere cleaner */
const CI = (t: number) => 0.56 + 0.22 * Math.exp(-(((t - 0.33) / 0.09) ** 2)) - 0.36 * Math.exp(-(((t - 0.56) / 0.13) ** 2)) + 0.3 * Math.exp(-(((t - 0.81) / 0.09) ** 2)) - 0.1 * Math.exp(-(((t - 0.08) / 0.12) ** 2))
const G9 = { x: 92, y: 34, w: 440, h: 136 }
const p9 = (t: number): Pt => [G9.x + t * G9.w, G9.y + G9.h - CI(t) * G9.h]
const LOW9 = p9(0.56), HIGH9 = p9(0.33)
const R9 = [K.ride('t09a', [[HIGH9[0] + 22, 26], [LOW9[0], 26], [LOW9[0], LOW9[1] - 12]], 0, 1.5, 2.4), K.ride('t09b', [[124, 48], [426, 48]], 0, 1.7, 2.4)]
const T09: Fig = (p) => {
  const { s, live } = useBuild(p)
  const curve = plot(49, G9.x, G9.y, G9.w, G9.h, CI)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={222} on={s(1)}>
        <Axes x={G9.x} y={G9.y - 6} w={G9.w} h={G9.h + 6} />
        <div style={{ ...tag(13.5, GREY), ...box(14, 84, 68, 36), whiteSpace: 'normal' }}>Carbon Intensity</div>
        <span style={{ ...box(p9(0.45)[0], G9.y, 0.22 * G9.w, G9.h), background: '#E1F6E9', borderRadius: 8, zIndex: 1 }} />
        <Curve pts={curve} color={BLUE} width={4} fillTo={G9.y + G9.h} on={s(1)} />
        {['0', '6', '12', '18', '24'].map((h, i) => <Tag key={h} x={G9.x + (i * G9.w) / 4 - 20} y={178} w={40} size={14} color={GREY}>{h}</Tag>)}
        <Tag x={G9.x} y={198} w={G9.w} size={14} color={GREY}>Hours</Tag>
        <div data-k="t09-job1" style={{ ...box(HIGH9[0] - 20, 8, 40, 40), opacity: 0.5, zIndex: 4 }}><Plinth size={40}><Ico3D name="cubes" size={30} loop="none" /></Plinth></div>
        <Wire pts={[[HIGH9[0] + 22, 28], [LOW9[0], 28], [LOW9[0], LOW9[1] - 48]]} color={ORANGE} on={s(1)} delay={260} />
        <div data-k="t09-job2" style={{ ...box(LOW9[0] - 22, LOW9[1] - 46, 44, 44), zIndex: 5 }}><Plinth size={44} warm><Ico3D name="cubes" size={33} loop="bob" /></Plinth></div>
        <Tag x={LOW9[0] - 70} y={LOW9[1] + 8} w={140} size={14.5} z={5}>Batch Job</Tag>
        {live && <Token cls={R9[0]} tone={ORANGE} />}
      </Panel>
      <Panel x={0} y={238} w={560} h={120} on={s(2)}>
        <Node dk="t09-from1" x={62} y={48} size={58} icon="building" label="" /><Tag x={2} y={90} w={120} size={15}>Data Centre</Tag>
        <div style={{ ...box(96, 16, 26, 26), zIndex: 4 }} />
        <Wire pts={[[94, 48], [430, 48]]} color={ORANGE} on={s(2)} />
        <div data-k="t09-workload1" style={{ ...box(240, 26, 44, 44), zIndex: 5 }}><Plinth size={44} warm><Ico3D name="cubes" size={33} loop="float" /></Plinth></div><Tag x={202} y={90} w={120} size={15}>Workload</Tag>
        <Node dk="t09-to1" x={462} y={48} size={58} icon="building" label="" /><div style={{ ...box(500, 20, 50, 50), zIndex: 4 }}><Ico3D name="turbine" size={50} loop="none" /></div><Tag x={424} y={90} w={130} size={15}>Cleaner Grid</Tag>
        {live && <Token cls={R9[1]} tone={ORANGE} on={false} />}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T09-B: jobs and a signal in, three limits out */
const R9B = [K.ride('t09c', [[170, 200], [232, 200]], 0, 0.6, 2.2), K.ride('t09d', [[276, 118], [276, 160]], 0.2, 0.7, 2.2), K.ride('t09e', [[320, 200], [382, 200]], 0.9, 1.5, 2.2)]
const T09B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const jobs: [Ico3DName, string][] = [['cubes', 'Batch Processing'], ['model', 'ML Training'], ['snapshot', 'Backups']]
  const lim: [Ico3DName, string][] = [['pin', 'Data Residency'], ['stopwatch', 'Latency'], ['coin', 'Cost']]
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={168} h={358} on={s(1)}>
        {jobs.map(([ic, n], i) => <Node key={n} dk={`t09b-job${i + 1}`} x={84} y={50 + i * 112} size={60} icon={ic} label={n} ts={15.5} w={160} d={i * 0.3} />)}
      </Panel>
      <Node dk="t09b-signal1" x={276} y={52} size={66} icon="wave" label="Carbon Signal" ts={15.5} w={150} on={s(2)} lp="pulse" />
      <Wire pts={[[276, 114], [276, 160]]} color={ORANGE} on={s(2)} />
      <Wire pts={[[168, 200], [234, 200]]} on={s(1)} />
      <Node dk="t09b-scheduling1" x={276} y={200} size={78} icon="calendar" label="Scheduling" ts={17} w={150} on={s(1)} />
      <Wire pts={[[318, 200], [384, 200]]} on={s(3)} />
      <Panel x={386} y={0} w={174} h={358} on={s(3)}>
        {lim.map(([ic, n], i) => (
          <div key={n}>
            <Node dk={`t09b-limit${i + 1}`} x={87} y={50 + i * 112} size={60} icon={ic} label={n} ts={15.5} w={164} d={i * 0.3} />
            <div style={{ ...box(124, 36 + i * 112, 28, 28), zIndex: 5 }}><Ico3D name="check" size={28} loop="pulse" d={i * 0.4} /></div>
          </div>
        ))}
      </Panel>
      {live && R9B.map((r, i) => <Token key={r} cls={r} tone={i === 1 ? ORANGE : BLUE} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T10: the console */
const TREND = [0.78, 0.84, 0.74, 0.8, 0.66, 0.6, 0.63, 0.5, 0.44, 0.46, 0.36, 0.3]
const T10: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 830)
  const pts = TREND.map((v, i) => [34 + i * 26, 124 - v * 78] as Pt)
  return (
    <Frame w={560} h={358}>
      <Win dk="t10-console1" x={0} y={0} w={560} h={358} mark={sus} name="AWS Sustainability" on={s(1)}>
        <Widget x={14} y={58} w={344} h={138} dk="t10-trend1">
          <Tag x={14} y={12} w={200} size={15} align="left">Emissions Trend</Tag>
          <Axes x={24} y={38} w={304} h={88} />
          <Curve pts={pts} color={BLUE} width={3.5} fillTo={125} on={s(1)} delay={120} />
          <span className={live ? PULSE : undefined} style={{ ...box(pts[11][0] - 8, pts[11][1] - 8, 16, 16), zIndex: 7 }}><Dot x={8} y={8} r={6} color={ORANGE} /></span>
        </Widget>
        <Widget x={370} y={58} w={176} h={138} dk="t10-region1">
          <Tag x={14} y={12} w={150} size={15} align="left">By Region</Tag>
          <Bars x={22} y={40} h={84} vs={[0.94, 0.62, 0.42, 0.24]} w={24} gap={12} />
        </Widget>
        <Widget x={14} y={208} w={206} h={136} dk="t10-service1">
          <Tag x={14} y={12} w={150} size={15} align="left">By Service</Tag>
          {([[fn, 0.86], [s3, 0.56], [kin, 0.34]] as const).map(([m, v], i) => <div key={i}><img src={m} alt="" style={{ ...box(14, 38 + i * 31, 24, 24), borderRadius: 5, zIndex: 4 }} /><span style={{ ...box(48, 44 + i * 31, 142, 12), borderRadius: 9, background: '#E3EBFB' }} /><span style={{ ...box(48, 44 + i * 31, 142 * v, 12), borderRadius: 9, background: `linear-gradient(180deg,#7CA4FF,${BLUE})` }} /></div>)}
        </Widget>
        <Widget x={232} y={208} w={148} h={136} dk="t10-scope1">
          <Tag x={14} y={12} w={120} size={15} align="left">Scope</Tag>
          <Bars x={20} y={36} h={72} vs={[0.28, 0.6, 0.95]} w={26} gap={14} color={TEAL} />
          {[1, 2, 3].map((n, i) => <Tag key={n} x={20 + i * 40 - 7} y={114} w={40} size={14} color={GREY}>{n}</Tag>)}
        </Widget>
        {([['API', 'api', null], ['CSV', 'report', null], ['S3', 'bucket', s3]] as [string, Ico3DName, string | null][]).map(([n, ic, m], i) => (
          <div key={n} data-k={`t10-export${i + 1}`} style={{ ...box(392, 208 + i * 47, 154, 42), borderRadius: 12, background: c === i ? '#FFF1E6' : '#EDF3FF', boxShadow: 'inset 0 0 0 1.5px #D3DEF6', display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px', zIndex: 4, transition: `background 320ms ${EASE}` }}>{m ? <img src={m} alt="" style={{ width: 28, height: 28, borderRadius: 6 }} /> : <Ico3D name={ic} size={30} loop="none" />}<span style={tag(16)}>{n}</span></div>
        ))}
      </Win>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T10-B: down to net zero; one report, three parts */
const R10 = [70, 280, 490].map((x, i) => K.ride(`t10b${i}`, [[280, 30], [280, 40], [x, 40], [x, 50]], i * 0.4, i * 0.4 + 0.6, 2))
const T10B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const v = [0.98, 0.9, 0.79, 0.66, 0.52, 0.38, 0.24, 0.12]
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={190} on={s(1)}>
        <Curve straight pts={[[24, 150], [536, 150]]} color="#9DB0D6" width={2} />
        {v.map((k, i) => <span key={i} data-k={`t10b-year${i + 1}`} style={{ ...box(32 + i * 50, 150 - 118 * k, 34, 118 * k), borderRadius: '8px 8px 0 0', background: `linear-gradient(180deg,#8FA3CC,#5D7BC4)`, zIndex: 3 }} />)}
        <Curve pts={v.map((_, i) => [49 + i * 50, 138 - i * 14.5] as Pt)} color={GREEN} width={4} on={s(1)} delay={160} z={5} />
        <div data-k="t10b-target1" style={{ ...box(448, 74, 72, 72), zIndex: 4 }}><Ico3D name="leaf" size={72} loop="bob" /></div>
        <Tag x={434} y={18} w={100} size={26} color={BLUE} on={s(2)}>2040</Tag><Tag x={434} y={50} w={100} size={16} on={s(2)}>Net Zero</Tag>
        <Tag x={32} y={162} w={190} size={15} color={GREY} align="left">Emissions</Tag>
        <i style={{ ...box(236, 163, 15, 13), borderRadius: 4, background: GREEN }} /><Tag x={258} y={162} w={160} size={15} color={GREY} align="left">Renewable Energy</Tag>
      </Panel>
      <Panel x={0} y={206} w={560} h={152} on={s(3)}>
        <Node dk="t10b-report1" x={68} y={62} size={72} icon="report" label="Report" ts={16} />
        <Wire pts={[[106, 62], [150, 62]]} on={s(3)} />
        {([['leaf', 'Environmental'], ['users', 'Social'], ['gavel', 'Governance']] as [Ico3DName, string][]).map(([ic, n], i) => (
          <div key={n} data-k={`t10b-esg${i + 1}`} style={{ ...box(154 + i * 133, 14, 124, 124), borderRadius: 16, background: '#EDF3FF', zIndex: 3 }}><div style={box(33, 16, 58, 58)}><Ico3D name={ic} size={58} d={i * 0.4} /></div><Tag x={0} y={90} w={124} size={15.5}>{n}</Tag></div>
        ))}
        {live && <Token cls={R10[0]} on={false} />}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T10-C: five levers, each lowering both */
const T10C: Fig = (p) => {
  const { s, live } = useBuild(p)
  const ic: Ico3DName[] = ['scale', 'trash', 'chip', 'bolt', 'pin']
  return (
    <div style={{ position: 'relative', width: 1110, height: 322 }}>
      {((p.names as string[]) ?? []).map((n, i) => (
        <Panel key={n} x={i * 226} y={0} w={206} h={322} on={s(Math.min(3, i + 1))} delay={i > 2 ? (i - 2) * 90 : 0} radius={20}>
          <div data-k={`t10c-lever${i + 1}`} style={{ ...box(14, 14, 178, 128), borderRadius: 14, background: 'linear-gradient(180deg,#F1F6FF,#DFE9FF)', display: 'grid', placeItems: 'center' }}><Ico3D name={ic[i]} size={88} loop={(['swing', 'bob', 'pulse', 'glint', 'bob'] as const)[i]} d={i * 0.3} /></div>
          <div style={{ ...tag(18), ...box(12, 154, 182, 60), whiteSpace: 'normal', display: 'grid', placeItems: 'center' }}>{tc(n)}</div>
          <span style={{ ...box(20, 226, 166, 1.5), background: '#D3DEF6' }} />
          {([['coin', 'Cost'], ['leaf', 'Carbon']] as [Ico3DName, string][]).map(([k, l], j) => (
            <div key={l}><div style={box(24 + j * 84, 238, 40, 40)}><Ico3D name={k} size={40} loop="none" /></div><Trend x={67 + j * 84} y={245} color={GREEN} live={live} /><Tag x={14 + j * 84} y={288} w={90} size={15} color={GREY}>{l}</Tag></div>
          ))}
        </Panel>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- T11: a switch / a sphere */
const SWAY = loop('sway', 4.2, '0%,100% { transform: rotate(28deg) } 50% { transform: rotate(146deg) }')
/** a Bloch sphere: `r` its radius, the state arrow a separate element that sways */
const Sphere = ({ x, y, r, live, still = 52, dk, id }: { x: number; y: number; r: number; live: boolean; still?: number; dk: string; id: string }) => (
  <div data-k={dk} style={{ ...box(x - r, y - r, 2 * r, 2 * r), zIndex: 4 }}>
    <svg width={2 * r} height={2 * r} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs><radialGradient id={id} cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.5" stopColor="#CFE0FF" /><stop offset="1" stopColor="#7FA4F8" /></radialGradient></defs>
      <circle cx={r} cy={r} r={r - 1} fill={`url(#${id})`} stroke={BLUE} strokeWidth={2} />
      <ellipse cx={r} cy={r} rx={r - 1} ry={r * 0.3} fill="none" stroke={BLUE} strokeOpacity={0.55} strokeWidth={1.8} />
      <path d={`M ${r} 0 V ${2 * r}`} stroke={BLUE} strokeOpacity={0.35} strokeWidth={1.8} />
      <circle cx={r} cy={1} r={r * 0.075} fill={BLUE} /><circle cx={r} cy={2 * r - 1} r={r * 0.075} fill={BLUE} />
    </svg>
    <span className={live ? SWAY : undefined} style={{ position: 'absolute', inset: 0, transform: `rotate(${still}deg)` }}>
      <i style={{ ...box(r - r * 0.035, r * 0.2, r * 0.07, r * 0.8), borderRadius: 9, background: ORANGE }} />
      <svg width={r * 0.3} height={r * 0.26} style={box(r - r * 0.15, 2, r * 0.3, r * 0.26)}><path d={`M ${r * 0.15} 0 L ${r * 0.3} ${r * 0.26} L 0 ${r * 0.26} Z`} fill={ORANGE} /></svg>
    </span>
    <i style={{ ...box(r - r * 0.07, r - r * 0.07, r * 0.14, r * 0.14), borderRadius: 99, background: NAVY }} />
  </div>
)
const T11: Fig = (p) => {
  const { s, held } = useBuild(p)
  const c = useCycle(2, s(2), 1300)
  const one = c === 1
  return (
    <div style={{ position: 'relative', width: 1110, height: 338 }}>
      <Panel x={0} y={0} w={540} h={338} on={s(1)} radius={20}>
        <Head w={540} icon="toggle" name="Classical Bit" h={54} ts={21} />
        <Tag x={96} y={152} w={60} size={44} color={one ? '#A9B9DC' : BLUE}>0</Tag><Tag x={384} y={152} w={60} size={44} color={one ? BLUE : '#A9B9DC'}>1</Tag>
        <div data-k="t11-switch1" style={{ ...box(180, 134, 180, 84), borderRadius: 99, background: `linear-gradient(180deg,${BLUE},#6E9BFF)`, boxShadow: 'inset 0 4px 10px rgba(10,30,100,0.35)', zIndex: 3 }}>
          <span style={{ ...box(8, 8, 68, 68), borderRadius: 99, background: 'linear-gradient(180deg,#FFFFFF,#DCE6FB)', boxShadow: '0 6px 12px -4px rgba(10,30,100,0.6)', transform: `translateX(${one ? 96 : 0}px)`, transition: held ? 'none' : `transform 260ms ${EASE}` }} />
        </div>
        <Tag x={0} y={282} w={540} size={20}>Either 0 Or 1</Tag>
      </Panel>
      <Panel x={570} y={0} w={540} h={338} on={s(2)} radius={20}>
        <Head w={540} icon="qubit" name="Qubit" h={54} ts={21} />
        <Sphere dk="t11-sphere1" id="t11sph" x={270} y={174} r={86} live={!held && s(2)} />
        <Tag x={376} y={78} w={60} size={36} color={BLUE} align="left">0</Tag><Tag x={376} y={230} w={60} size={36} color={BLUE} align="left">1</Tag>
        <Curve straight pts={[[368, 97], [288, 90]]} color="#A9C2F7" width={2} on={s(2)} /><Curve straight pts={[[368, 249], [288, 258]]} color="#A9C2F7" width={2} on={s(2)} />
        <Tag x={0} y={288} w={540} size={20}>Superposition Of Both</Tag>
      </Panel>
    </div>
  )
}

/* ---------------------------------------------------------------- T11-B: two amplitudes; waves that cancel and add */
const wave = (x: number, y: number, w: number, a: number, ph = 0) => plot(37, x, y - a, w, 2 * a, (t) => 0.5 + 0.5 * Math.sin(t * Math.PI * 4 + ph))
const T11B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={168} on={s(1)}>
        <Sphere dk="t11b-qubit1" id="t11bsph" x={92} y={70} r={48} live={live} />
        <Tag x={22} y={134} w={140} size={17}>Qubit</Tag>
        <Wire pts={[[152, 70], [212, 70]]} on={s(1)} />
        {([['0', 0.86], ['1', 0.46]] as const).map(([n, v], i) => (
          <div key={n}>
            <Tag x={226} y={32 + i * 50} w={30} size={26} color={BLUE}>{n}</Tag>
            <span style={{ ...box(266, 30 + i * 50, 268, 32), borderRadius: 10, background: '#EDF3FF' }} />
            <span data-k={`t11b-amplitude${i + 1}`} style={{ ...box(266, 30 + i * 50, 268 * v, 32), borderRadius: 10, background: i ? `linear-gradient(180deg,#FFB27D,${ORANGE})` : `linear-gradient(180deg,#7CA4FF,${BLUE})`, zIndex: 3 }} />
          </div>
        ))}
        <Tag x={266} y={134} w={268} size={17}>Probability Amplitudes</Tag>
      </Panel>
      {([['Wrong Answers', 'cross', Math.PI], ['Correct Answers', 'check', 0]] as const).map(([n, ic, ph], i) => (
        <Panel key={n} x={i * 290} y={186} w={270} h={172} on={s(2)} delay={i * 100}>
          <Curve pts={wave(18, 34, 104, 15)} color={BLUE} width={3.2} on={s(2)} /><Curve pts={wave(18, 88, 104, 15, ph)} color={TEAL} width={3.2} on={s(2)} delay={80} />
          <Tag x={58} y={51} w={24} size={20} color={GREY}>+</Tag><Tag x={126} y={51} w={24} size={22} color={GREY}>=</Tag>
          <div style={{ ...box(150, 14, 106, 94), borderRadius: 12, background: '#F1F5FD', zIndex: 2 }} />
          {i === 0 ? <Curve straight pts={[[160, 61], [246, 61]]} color={GREY} width={4} on={s(2)} delay={200} /> : <Curve pts={wave(160, 61, 86, 33)} color={ORANGE} width={4.5} on={s(2)} delay={200} />}
          <div data-k={`t11b-answer${i + 1}`} style={box(36, 124, 32, 32)}><Ico3D name={ic} size={32} loop="pulse" /></div><Tag x={78} y={131} w={180} size={17} align="left">{n}</Tag>
        </Panel>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T11-C: the same outcome far apart; a definite result */
const RM = [K.ride('t11m', [[152, 70], [232, 70]], 0, 0.8, 2.6), K.ride('t11n', [[330, 70], [410, 70]], 1.1, 1.9, 2.6)]
const Bit = ({ x, y, v, size = 62, dk }: { x: number; y: number; v: string; size?: number; dk: string }) => <div data-k={dk} style={{ ...box(x - size / 2, y - size / 2, size, size), borderRadius: 16, background: `linear-gradient(180deg,#5B8CFF,${BLUE})`, display: 'grid', placeItems: 'center', zIndex: 4 }}><span style={tag(size * 0.52, '#FFFFFF')}>{v}</span></div>
const T11C: Fig = (p) => {
  const { s, live } = useBuild(p)
  const v = useCycle(2, live, 1300) === 1 ? '1' : '0'
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={170} on={s(1)}>
        <Sphere dk="t11c-qubit1" id="t11csph1" x={62} y={70} r={44} live={live} /><Bit dk="t11c-outcome1" x={154} y={70} v={v} />
        <Bit dk="t11c-outcome2" x={406} y={70} v={v} /><Sphere dk="t11c-qubit2" id="t11csph2" x={498} y={70} r={44} live={live} />
        <Curve straight dash="2 9" pts={[[198, 70], [362, 70]]} color={ORANGE} width={4} on={s(1)} />
        <div style={{ ...box(256, 46, 48, 48), zIndex: 5 }}><Plinth size={48}><Ico3D name="link" size={36} loop="pulse" /></Plinth></div>
        <Tag x={0} y={136} w={560} size={17}>Correlated Outcomes</Tag>
      </Panel>
      <Panel x={0} y={188} w={560} h={170} on={s(2)}>
        <Sphere dk="t11c-qubit3" id="t11csph3" x={92} y={70} r={48} live={live} /><Tag x={22} y={136} w={140} size={17}>Qubit</Tag>
        <Wire pts={[[150, 70], [236, 70]]} on={s(2)} />
        <Node dk="t11c-meter1" x={280} y={70} size={82} icon="gauge" label="" lp="pulse" /><Tag x={200} y={136} w={160} size={17}>Measurement</Tag>
        <Wire pts={[[326, 70], [412, 70]]} on={s(2)} />
        <Bit dk="t11c-result1" x={456} y={70} v={v} size={82} /><Tag x={376} y={136} w={160} size={17}>Definite 0 Or 1</Tag>
        {live && RM.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T11-D: a circuit on a QPU */
const Q = [104, 186, 268]
const RQ = Q.map((y, i) => K.ride(`t11q${i}`, [[176, y], [952, y]], 0, 3.2, 3.6))
const T11D: Fig = (p) => {
  const { s, live } = useBuild(p)
  const gate = (x: number, y: number, n: string, col: string, k: number) => <Show key={k} on={s(2)} delay={k * 60} style={{ ...box(x - 29, y - 29, 58, 58), zIndex: 5 }}><div data-k={`t11d-gate${k + 1}`} style={{ height: 58, borderRadius: 14, background: col, boxShadow: '0 8px 14px -8px rgba(20,40,110,0.8)', display: 'grid', placeItems: 'center' }}><span style={tag(26, '#FFFFFF')}>{n}</span></div></Show>
  const link = (x: number, a: number, b: number, k: number) => (
    <Show key={k} on={s(2)} delay={k * 60} style={{ position: 'absolute', inset: 0, zIndex: 5 }}>
      <i style={{ ...box(x - 2, a, 4, b - a), background: NAVY }} /><i data-k={`t11d-control${k}`} style={{ ...box(x - 9, a - 9, 18, 18), borderRadius: 99, background: NAVY }} />
      <svg data-k={`t11d-target${k}`} width={48} height={48} style={box(x - 24, b - 24, 48, 48)}><circle cx={24} cy={24} r={21} fill="#FFFFFF" stroke={NAVY} strokeWidth={4} /><path d="M 24 4 V 44 M 4 24 H 44" stroke={NAVY} strokeWidth={4} /></svg>
    </Show>
  )
  const blue = `linear-gradient(180deg,#5B8CFF,${BLUE})`, teal = `linear-gradient(180deg,#3CC4B2,${TEAL})`
  return (
    <div style={{ position: 'relative', width: 1110, height: 344 }}>
      <Panel x={150} y={0} w={800} h={344} on={s(1)} radius={20}>
        <Head w={800} mark={qpu} name="QPU" h={54} ts={21} />
        <div style={{ ...box(56, 66, 430, 240), borderRadius: 16, background: '#EDF3FF' }} /><div style={{ ...box(590, 66, 150, 240), borderRadius: 16, background: '#FFF1E6' }} />
      </Panel>
      {Q.map((y, i) => (
        <div key={y}>
          <Node dk={`t11d-qubit${i + 1}`} x={62} y={y} size={62} icon="qubit" on={s(1)} d={i * 0.3} />
          <Curve straight pts={[[96, y], [980, y]]} color="#6E86BE" width={3.4} on={s(1)} delay={i * 60} z={4} />
          <Show on={s(3)} delay={i * 60} style={{ ...box(781, y - 32, 64, 64), zIndex: 6 }}><Plinth size={64} warm><Ico3D name="gauge" size={48} loop="pulse" d={i * 0.3} /></Plinth></Show>
          <Show on={s(3)} delay={i * 60 + 80} style={{ position: 'absolute', inset: 0, zIndex: 5 }}><Bit dk={`t11d-result${i + 1}`} x={1022} y={y} v={['0', '1', '1'][i]} size={58} /></Show>
        </div>
      ))}
      {gate(260, Q[0], 'H', blue, 0)}{gate(260, Q[2], 'X', teal, 1)}{link(370, Q[0], Q[1], 2)}{gate(476, Q[0], 'Z', teal, 3)}{link(476, Q[1], Q[2], 4)}{gate(576, Q[1], 'H', blue, 5)}
      <Tag x={0} y={314} w={124} size={18}>Qubits</Tag><Tag x={206} y={316} w={430} size={18} z={5}>Gates</Tag><Tag x={740} y={316} w={150} size={18} z={5}>Measured</Tag><Tag x={972} y={314} w={100} size={18} on={s(3)}>0 Or 1</Tag>
      {live && RQ.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
    </div>
  )
}

/* ---------------------------------------------------------------- T12: a circuit through Braket to a simulator or a QPU */
const R12 = [K.ride('t12a', [[84, 172], [116, 172]], 0, 0.4, 3), K.ride('t12b', [[206, 172], [244, 172]], 0.5, 0.9, 3), K.ride('t12c', [[316, 172], [352, 172], [352, 58], [398, 58]], 1, 2, 3), K.ride('t12d', [[316, 172], [352, 172], [352, 246], [398, 246]], 1, 2, 3)]
const T12: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Node dk="t12-developer1" x={46} y={172} size={74} icon="laptop" label="Developer" ts={16} w={100} on={s(1)} />
      <Wire pts={[[85, 172], [116, 172]]} on={s(2)} />
      <Panel x={118} y={122} w={88} h={100} on={s(2)} radius={14}>
        {[26, 50, 74].map((y, i) => <div key={y}><i style={{ ...box(10, y - 1, 68, 2.4), background: '#8FA3CC' }} /><i style={{ ...box([18, 42, 24][i], y - 8, 16, 16), borderRadius: 5, background: [BLUE, TEAL, BLUE][i] }} /><i style={{ ...box(62, y - 7, 14, 14), borderRadius: 99, background: ORANGE }} /></div>)}
      </Panel>
      <Tag x={112} y={232} w={100} size={16} on={s(2)}>Circuit</Tag>
      <Wire pts={[[206, 172], [242, 172]]} on={s(2)} />
      <Node dk="t12-braket1" x={280} y={172} size={74} mark={braket} label="Amazon Braket" ts={16} w={130} on={s(1)} />
      <Wire pts={[[318, 172], [352, 172], [352, 58], [398, 58]]} on={s(1)} /><Wire pts={[[318, 172], [352, 172], [352, 246], [398, 246]]} on={s(1)} delay={90} />
      <Panel x={400} y={0} w={160} h={118} on={s(1)}><Node dk="t12-simulator1" x={80} y={48} size={64} mark={sim} label="Simulator" ts={16} /></Panel>
      <Panel x={400} y={134} w={160} h={224} on={s(1)} delay={90}>
        {([[45, 48], [115, 48], [80, 118]] as Pt[]).map(([x, y], i) => <Node key={i} dk={`t12-qpu${i + 1}`} x={x} y={y} size={58} mark={qpu} />)}
        <Tag x={0} y={160} w={160} size={16}>QPU</Tag><Tag x={0} y={188} w={160} size={15} color={GREY}>Multiple Providers</Tag>
      </Panel>
      {live && R12.map((r) => <Token key={r} cls={r} tone={ORANGE} square />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T12-B: memory doubles; pay per task and shot; booked time */
const DROP12 = loop('drop12', 1.8, '0% { transform: translateY(-14px); opacity: 0 } 25%,65% { transform: translateY(0); opacity: 1 } 90%,100% { transform: translateY(10px); opacity: 0 }')
const T12B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(6, live, 420)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={196} on={s(1)}>
        <Node dk="t12b-simulator1" x={72} y={74} size={72} mark={sim} label="Simulator" ts={17} />
        <Curve straight pts={[[170, 150], [536, 150]]} color="#9DB0D6" width={2} />
        {[1, 2, 3, 4, 5, 6].map((n, i) => (
          <Show key={n} on={s(2)} delay={i * 50} style={{ position: 'absolute', inset: 0, zIndex: 3 }}>
            <span data-k={`t12b-memory${n}`} style={{ ...box(186 + i * 58, 150 - (124 * 2 ** n) / 64, 38, (124 * 2 ** n) / 64), borderRadius: '7px 7px 0 0', background: c === i ? `linear-gradient(180deg,#FFB27D,${ORANGE})` : `linear-gradient(180deg,#7CA4FF,${BLUE})`, transition: `background 200ms ${EASE}` }} />
            <Tag x={185 + i * 58} y={156} w={40} size={15} color={GREY}>{n}</Tag>
          </Show>
        ))}
        <Tag x={186} y={24} w={190} size={17} align="left">Memory Doubles</Tag><Tag x={186} y={175} w={328} size={14.5} color={GREY}>Qubits</Tag>
      </Panel>
      <Panel x={0} y={212} w={270} h={146} on={s(3)}>
        <div data-k="t12b-task1" style={box(20, 18, 56, 56)}><Plinth size={56}><Ico3D name="flask" size={42} loop="tilt" /></Plinth></div>
        {[0, 1, 2, 3, 4].map((i) => <Coin key={i} x={104 + i * 34} y={46} r={14} cls={live ? DROP12 : undefined} />)}
        <Tag x={20} y={88} w={230} size={17} align="left">On-Demand Access</Tag><Tag x={20} y={114} w={230} size={15.5} color={GREY} align="left">Per Task And Shot</Tag>
      </Panel>
      <Panel x={290} y={212} w={270} h={146} on={s(4)}>
        <div data-k="t12b-calendar1" style={box(20, 18, 56, 56)}><Plinth size={56}><Ico3D name="calendar" size={42} /></Plinth></div>
        {Array.from({ length: 10 }, (_, i) => <i key={i} className={live && i > 2 && i < 8 ? BLINK : undefined} style={{ ...box(94 + (i % 5) * 32, 20 + Math.floor(i / 5) * 28, 26, 22), borderRadius: 6, background: i > 2 && i < 8 ? ORANGE : '#DCE6FB', zIndex: 3, animationDuration: '2.4s' }} />)}
        <Tag x={20} y={88} w={230} size={17} align="left">Reserved Access</Tag><Tag x={20} y={114} w={230} size={15.5} color={GREY} align="left">Braket Direct</Tag>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T12-C: out to the quantum task and back */
const R12C = [K.ride('t12e', [[312, 106], [464, 106]], 0, 0.8, 4), K.ride('t12f', [[646, 106], [798, 106]], 1, 1.8, 4), K.ride('t12g', [[798, 256], [312, 256]], 2.2, 3.8, 4)]
const T12C: Fig = (p) => {
  const { s, live } = useBuild(p)
  const row = (y: number, ic: Ico3DName | null, m: string | null, n: string, dk: string) => <div data-k={dk} style={{ ...box(20, y, 270, 92), borderRadius: 16, background: '#EDF3FF', display: 'flex', alignItems: 'center', gap: 16, padding: '0 18px', zIndex: 3 }}>{m ? <MarkTile src={m} size={60} /> : <Plinth size={60}><Ico3D name={ic!} size={45} /></Plinth>}<span style={tag(19)}>{n}</span></div>
  return (
    <div style={{ position: 'relative', width: 1110, height: 344 }}>
      <Panel x={0} y={0} w={310} h={344} on={s(1)} radius={20}>
        <Head w={310} icon="code" name="Classical Code" h={50} ts={20} />
        {row(68, 'form', null, 'Prepares Inputs', 't12c-prepare1')}{row(210, 'chart', null, 'Processes Results', 't12c-process1')}
      </Panel>
      <Wire pts={[[310, 114], [466, 114]]} width={3.2} head={12} on={s(2)} />
      <Panel x={468} y={28} w={176} h={172} on={s(2)} radius={20}><Node dk="t12c-braket1" x={88} y={68} size={84} mark={braket} label="Braket API" ts={19} w={160} /></Panel>
      <Wire pts={[[644, 114], [798, 114]]} width={3.2} head={12} on={s(3)} />
      <Panel x={800} y={0} w={310} h={344} on={s(3)} radius={20}>
        <Head w={310} icon="qubit" name="Quantum Task" h={50} ts={20} />
        {row(68, null, sim, 'Simulator', 't12c-simulator1')}{row(210, null, qpu, 'QPU', 't12c-qpu1')}
      </Panel>
      <Wire pts={[[800, 264], [312, 264]]} width={3.2} head={12} color={ORANGE} on={s(3)} />
      <Show on={s(3)} style={{ ...box(488, 236, 136, 56), zIndex: 6 }}><div data-k="t12c-result1" style={{ height: 56, borderRadius: 16, background: '#FFFFFF', boxShadow: `inset 0 0 0 2px ${ORANGE}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><Ico3D name="report" size={36} loop="none" /><span style={tag(19)}>Result</span></div></Show>
      {live && <div style={{ position: 'absolute', left: 0, top: 8 }}>{R12C.map((r, i) => <Token key={r} cls={r} tone={i === 2 ? BLUE : ORANGE} size={12} />)}</div>}
    </div>
  )
}

/* ---------------------------------------------------------------- T15: where capex goes; the providers' own chips */
const T15: Fig = (p) => {
  const { s } = useBuild(p)
  const ai = [0.06, 0.12, 0.2, 0.34, 0.52, 0.76], old = [0.3, 0.3, 0.3, 0.3, 0.3, 0.3]
  return (
    <Frame w={560} h={326}>
      <Panel x={0} y={0} w={560} h={206} on={s(2)}>
        <Curve straight pts={[[28, 170], [330, 170]]} color="#9DB0D6" width={2} />
        {ai.map((v, i) => { const h = 130; return <div key={i}><span data-k={`t15-ai${i + 1}`} style={{ ...box(42 + i * 47, 170 - h * (v + old[i]) - 2, 32, h * v), borderRadius: '7px 7px 0 0', background: `linear-gradient(180deg,#FFB27D,${ORANGE})`, zIndex: 3 }} /><span data-k={`t15-servers${i + 1}`} style={{ ...box(42 + i * 47, 170 - h * old[i], 32, h * old[i]), background: `linear-gradient(180deg,#7CA4FF,${BLUE})`, zIndex: 3 }} /></div> })}
        <Tag x={28} y={180} w={302} size={14.5} color={GREY}>Recent Years</Tag>
        <Tag x={28} y={14} w={150} size={17} align="left">Cloud Capex</Tag>
        <Pill dk="t15-note1" x={424} y={12} w={118} h={30} label="Illustrative" ts={14} />
        {([[ORANGE, 'model', 'AI-Specific', 'Infrastructure'], [BLUE, 'server', 'Traditional', 'Servers']] as [string, Ico3DName, string, string][]).map(([col, ic, a, b], i) => (
          <div key={a}><span style={{ ...box(352, 58 + i * 68, 6, 52), borderRadius: 9, background: col }} /><div data-k={`t15-kind${i + 1}`} style={box(370, 60 + i * 68, 48, 48)}><Ico3D name={ic} size={48} loop={i ? 'bob' : 'pulse'} /></div><Tag x={428} y={64 + i * 68} w={124} size={16} align="left">{a}</Tag><Tag x={428} y={86 + i * 68} w={124} size={16} align="left">{b}</Tag></div>
        ))}
      </Panel>
      <Panel x={0} y={222} w={360} h={104} on={s(1)}>
        {['AWS Trainium', 'AWS Inferentia'].map((n, i) => <div key={n}><div data-k={`t15-chip${i + 1}`} style={box(62 + i * 172, 12, 56, 56)}><Plinth size={56}><Ico3D name="chip" size={43} loop="pulse" d={i * 0.4} /></Plinth></div><Tag x={8 + i * 172} y={77} w={164} size={15.5}>{n}</Tag></div>)}
      </Panel>
      <Panel x={376} y={222} w={184} h={104} on={s(1)} delay={90} tint="#F3F4F8">
        <div data-k="t15-gpu1" style={{ ...box(64, 12, 56, 56), opacity: 0.6 }}><Plinth size={56}><Ico3D name="cpu" size={43} loop="none" /></Plinth></div><Tag x={0} y={77} w={184} size={15.5} color={GREY}>Third-Party GPUs</Tag>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T15-B: two racks; the demand AI drives */
const T15B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const rack = (x: number, n: string, hot: boolean, k: number) => (
    <Panel key={n} x={x} y={0} w={270} h={200} on={s(1)} delay={k * 100}>
      <div data-k={`t15b-rack${k + 1}`} style={{ ...box(20, 18, 86, 140), borderRadius: 12, background: 'linear-gradient(180deg,#33427A,#1F2E63)', zIndex: 3 }}>
        {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ ...box(8, 9 + i * 25.4, 70, 20), borderRadius: 5, background: hot ? `linear-gradient(180deg,#FFB27D,${ORANGE})` : 'linear-gradient(180deg,#7CA4FF,#4A6FE0)' }}><i className={live ? BLINK : undefined} style={{ ...box(56, 7, 6, 6), borderRadius: 9, background: '#FFFFFF', animationDelay: `${-i * 0.3}s` }} />{hot ? <i style={{ ...box(7, 4, 12, 12), borderRadius: 3, background: 'rgba(255,255,255,0.85)' }} /> : <i style={{ ...box(7, 8, 26, 4), borderRadius: 3, background: 'rgba(255,255,255,0.7)' }} />}</div>)}
      </div>
      <Tag x={122} y={22} w={130} size={15} color={GREY} align="left">Power</Tag>
      {[0, 1, 2, 3].map((i) => <span key={i} data-k={`t15b-power${k + 1}${i + 1}`} style={{ ...box(122 + i * 33, 42, 28, 28), opacity: hot || i < 1 ? 1 : 0.16, zIndex: 3 }}><Ico3D name="bolt" size={28} loop={hot ? 'pulse' : 'none'} d={i * 0.25} /></span>)}
      <Tag x={122} y={92} w={130} size={15} color={GREY} align="left">Cost</Tag>
      {[0, 1, 2, 3].map((i) => <span key={i} style={{ opacity: hot || i < 1 ? 1 : 0.2 }}><Coin x={136 + i * 33} y={126} r={13} /></span>)}
      <Tag x={0} y={169} w={270} size={17}>{n}</Tag>
    </Panel>
  )
  const X = 30, W0 = 330, B = 108
  const low = plot(20, X, 16, W0, B - 16, (t) => 0.3 + 0.1 * t), top = plot(20, X, 16, W0, B - 16, (t) => 0.34 + 0.1 * t + 0.54 * t ** 2.2)
  return (
    <Frame w={560} h={358}>
      {rack(0, 'General-Purpose Rack', false, 0)}{rack(290, 'GPU Rack', true, 1)}
      <Panel x={0} y={216} w={560} h={142} on={s(2)}>
        <Axes x={X} y={12} w={W0} h={B - 12} />
        <Area top={low} low={[[X, B], [X + W0, B]]} color={BLUE} o={0.5} on={s(2)} /><Area top={top} low={low} color={ORANGE} o={0.6} on={s(2)} delay={160} />
        <Tag x={X} y={117} w={W0} size={14.5} color={GREY}>Data-Centre Energy Demand</Tag>
        <i style={{ ...box(384, 34, 15, 13), borderRadius: 4, background: ORANGE }} /><Tag x={406} y={32} w={134} size={15.5} align="left">AI</Tag>
        <i style={{ ...box(384, 66, 15, 13), borderRadius: 4, background: '#8FB2FF' }} /><Tag x={406} y={64} w={134} size={15.5} align="left">Other Workloads</Tag>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T16: where it sits, what law requires, who controls */
const LAND = 'M 52 40 L 126 33 L 150 45 L 234 29 L 262 52 L 285 58 L 276 98 L 290 122 L 260 147 L 198 150 L 170 168 L 132 160 L 118 146 L 60 149 L 42 112 L 55 84 Z'
const T16: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const land = (rim: string, w: number) => <svg width={322} height={190} style={{ position: 'absolute', inset: 0 }}><path d={LAND} fill="#FFFFFF" stroke={rim} strokeWidth={w} strokeLinejoin="round" /></svg>
  const pics = [
    <>{land('#A9C2F7', 2.5)}<div style={box(98, 64, 68, 68)}><Ico3D name="database" size={68} loop="none" /></div><div style={box(170, 46, 72, 72)}><Ico3D name="pin" size={72} loop="bob" /></div></>,
    <>{land(ORANGE, 5)}<div style={box(74, 58, 72, 72)}><Ico3D name="database" size={72} loop="none" /></div><div style={box(164, 58, 74, 74)}><Ico3D name="gavel" size={74} loop="tilt" /></div></>,
    <>{land(BLUE, 5)}<div style={box(62, 62, 62, 62)}><Ico3D name="building" size={62} loop="none" /></div><div style={box(130, 62, 62, 62)}><Ico3D name="users" size={62} loop="bob" /></div><div style={box(200, 60, 64, 64)}><Ico3D name="key" size={64} loop="tilt" /></div></>,
  ]
  const ic: Ico3DName[] = ['pin', 'gavel', 'shield'], sub = ['Where Data Sits', 'What Law Requires', 'Who Has Control']
  void live
  return (
    <div style={{ position: 'relative', width: 1110, height: 322 }}>
      {((p.points as string[]) ?? []).map((n, i) => (
        <Card key={n} dk={`t16-term${i + 1}`} x={i * 380} w={350} h={322} on={s(i + 1)} lit={lit === i + 1}>
          <Pic w={322} h={190}>{pics[i]}</Pic>
          <div style={box(24, 230, 64, 64)}><Plinth size={64}><Ico3D name={ic[i]} size={47} d={i * 0.3} /></Plinth></div>
          <Tag x={106} y={236} w={230} size={21} align="left">{tc(n)}</Tag><Tag x={106} y={269} w={230} size={17} color={BLUE} align="left">{sub[i]}</Tag>
        </Card>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- T16-C: access stopped at the border */
const R16 = [K.ride('t16c0', [[90, 96], [196, 96]], 0, 1, 2), K.ride('t16c1', [[90, 250], [196, 250]], 0.7, 1.7, 2)]
const T16C: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      {([['globe', 'Outside Access', 96], ['gavel', 'Foreign Legal Reach', 250]] as [Ico3DName, string, number][]).map(([ic, n, y], i) => (
        <div key={n}>
          <div data-k={`t16c-outside${i + 1}`}><Node x={54} y={y} size={70} icon={ic} on={s(i ? 3 : 1)} d={i * 0.4} lp="bob" /></div>
          <Show on={s(i ? 3 : 1)} style={{ ...box(2, y + 44, 104, 40), zIndex: 4 }}><div style={{ ...tag(15), whiteSpace: 'normal' }}>{n}</div></Show>
          <Wire pts={[[92, y], [192, y]]} color={RED} on={s(i ? 3 : 1)} />
          <Show on={s(i ? 3 : 1)} delay={200} style={{ ...box(194, y - 19, 38, 38), zIndex: 6 }}><Ico3D name="ban" size={38} loop="pulse" d={i * 0.4} /></Show>
        </div>
      ))}
      <Panel x={236} y={0} w={324} h={358} on={s(1)} radius={24} edge={BLUE}>
        <div data-k="t16c-border1" style={{ ...box(8, 8, 308, 342), borderRadius: 18, boxShadow: `inset 0 0 0 2px #C6D6F9` }} />
        <div style={box(24, 24, 34, 34)}><Ico3D name="flag" size={34} loop="none" /></div><Tag x={66} y={32} w={200} size={18} align="left">Country Border</Tag>
        <Node dk="t16c-centre1" x={92} y={130} size={88} icon="building" label="Data Centre" ts={16} />
        <Node dk="t16c-staff1" x={232} y={130} size={88} icon="users" label="Staff" ts={16} d={0.3} />
        <Node dk="t16c-control1" x={162} y={262} size={88} icon="key" label="Local Control" ts={16} lp="tilt" on={s(4)} w={150} />
      </Panel>
      {live && R16.map((r) => <Token key={r} cls={r} tone={RED} />)}
    </Frame>
  )
}

export const figures: Record<string, Fig> = { T08, T08B, T08C, T08D, T09, T09B, T10, T10B, T10C, T11, T11B, T11C, T11D, T12, T12B, T12C, T15, T15B, T16, T16C }
