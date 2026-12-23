import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { EASE, ORANGE, Frame as Full, Show, Panel, Plinth, Wire, Junction, Token, tag, type Pt } from '@/engine/figkit'
import { useInstant } from '@/motion/instant'
import { K, Frame, Tray, loop, useBuild, box, Over, Node, Tag, Curve, Axes, Dot, Lines, Win, Scroll, BLINK, RING, PULSE, BLUE, GREEN, RED, type Fig } from './kit'
import cw from '../images/aws-cloudwatch.svg'
import ec2 from '../images/aws-ec2.svg'
import lambda from '../images/aws-lambda.svg'
import s3 from '../images/aws-s3.svg'
import prom from '../images/prometheus.svg'

/* SESSION 28, sections 4-5 (slides T14-T23). Same contract as a.tsx. */

/* ---------------------------------------------------------------- T15: the counter graph */
const A15: Pt[] = [[36, 210], [90, 184], [150, 150], [210, 108], [262, 70], [300, 44]]
const B15: Pt[] = [[300, 226], [360, 200], [420, 164], [480, 120], [530, 84]]
const R15 = K.ride('t15', [...A15, ...B15], 0, 3.4, 3.6)
const T15: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Panel x={0} y={0} w={560} h={252} on />
      <Over>
        <Axes x={30} y={24} w={506} h={204} />
        <Curve pts={A15} color={BLUE} fillTo={228} />
        <Curve straight dash="6 6" pts={[[300, 44], [300, 226]]} on={s(1)} color={lit === 1 ? ORANGE : '#7389BD'} width={2.5} />
        <Curve pts={B15} on={s(1)} color={BLUE} fillTo={228} />
        <Show on={s(1)} style={{ ...box(312, 24, 200, 46), display: 'flex', alignItems: 'center', gap: 10 }}>
          <span data-k="t15-restart1"><Plinth size={44} lit={lit === 1}><Ico3D name="refresh" size={32} loop="spin" /></Plinth></span><span style={tag(15)}>Process Restart</span>
        </Show>
        <Dot dk="t15-sample1" x={90} y={184} on={s(2)} color={lit === 2 ? ORANGE : BLUE} r={7} />
        <Dot dk="t15-sample2" x={210} y={108} on={s(2)} color={lit === 2 ? ORANGE : BLUE} r={7} />
        <Curve straight pts={[[100, 184], [210, 184], [210, 118]]} on={s(2)} color={lit === 2 ? ORANGE : '#14A08F'} width={2.5} />
        <Tag x={96} y={194} w={120} on={s(2)}>Difference</Tag>
        {live && <Token cls={R15} size={12} />}
      </Over>
      {(['webpage', 'warn', 'upload'] as Ico3DName[]).map((ic, i) => (
        <Panel key={ic} x={i * 192} y={270} w={176} h={90} on={s(3)} lit={lit === 3}>
          <Node dk={`t15-use${i + 1}`} x={46} y={45} size={50} icon={ic} side ts={16} label={['Requests', 'Errors', 'Bytes'][i]} d={i * 0.3} />
        </Panel>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T16: gauge beside counter */
const G16: Pt[] = [[34, 150], [66, 92], [100, 168], [136, 70], [172, 140], [206, 58], [242, 124], [278, 84], [322, 142]]
const R16 = K.ride('t16', G16, 0, 3, 3.2)
const T16: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Panel x={0} y={0} w={348} h={236} on lit={lit === 2} />
      <Over>
        <Tag x={210} y={14} w={122} size={16} align="right">Gauge</Tag>
        <Axes x={24} y={40} w={306} h={176} />
        <Curve straight pts={G16} color={lit === 2 ? ORANGE : BLUE} />
        <Curve straight dash="6 6" pts={[[26, 76], [328, 76]]} on={s(4)} color={lit === 4 ? ORANGE : RED} width={2.5} />
        <Curve straight pts={[[172, 148], [172, 214]]} on={s(1)} color={lit === 1 ? ORANGE : '#7389BD'} width={2.5} />
        <Dot dk="t16-snapshot1" x={172} y={140} r={9} on={s(1)} color={ORANGE} />
        <Tag x={180} y={190} w={90} align="left" on={s(1)}>Snapshot</Tag>
        {live && <Token cls={R16} size={11} />}
      </Over>
      <Panel x={366} y={0} w={194} h={236} on>
        <Tag x={16} y={14} w={162} size={16} align="right" color="#7389BD">Counter</Tag>
        <Axes x={22} y={40} w={152} h={176} />
        <Curve pts={[[26, 204], [60, 180], [96, 142], [130, 98], [168, 58]]} color="#9DB0D6" />
      </Panel>
      {(['cpu', 'chip', 'queue'] as Ico3DName[]).map((ic, i) => (
        <Panel key={ic} x={i * 142} y={254} w={130} h={106} on={s(3)} lit={lit === 3}>
          <Node dk={`t16-example${i + 1}`} x={65} y={42} size={50} icon={ic} label={['CPU', 'Memory', 'Queue'][i]} ts={15} d={i * 0.3} />
        </Panel>
      ))}
      <Panel x={426} y={254} w={134} h={106} on={s(4)} lit={lit === 4}>
        <Node dk="t16-alert1" x={67} y={42} size={50} icon="bell" label="Alerting" ts={15} lp="swing" />
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T17: the histogram */
const H17 = [70, 156, 112, 58, 26, 0, 22]
const T17: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const instant = useInstant()
  const X = (i: number) => 32 + i * 72
  const L = (x: number, on: boolean, n: string, hot: boolean, dk: string) => (
    <>
      <Curve straight dash="6 6" pts={[[x, 74], [x, 282]]} on={on} color={hot ? ORANGE : '#22325F'} width={2.5} z={6} />
      <Show on={on} style={{ ...box(x - 38, 46, 76, 26), zIndex: 6 }}><div data-k={dk} style={{ height: 26, borderRadius: 8, display: 'grid', placeItems: 'center', background: hot ? '#FFF1E6' : '#E9F0FF' }}><span style={tag(14)}>{n}</span></div></Show>
    </>
  )
  return (
    <Full w={560} h={360}>
      <Over>
        <Axes x={24} y={84} w={512} h={200} />
        {H17.map((h, i) => {
          const out = i === 6
          return <span key={i} data-k={`t17-bucket${i + 1}`} style={{ ...box(X(i), 282 - h * 1.12, 66, h * 1.12), zIndex: 4, borderRadius: '8px 8px 0 0', transformOrigin: '50% 100%', transform: s(out ? 4 : 1) ? 'none' : 'scaleY(0)', background: (lit === 1 && i < 2) || (out && s(4)) ? `linear-gradient(180deg,#FFB27D,${ORANGE})` : `linear-gradient(180deg,#7CA4FF,${BLUE})`, transition: instant ? 'none' : `transform 700ms ${EASE} ${out ? 0 : i * 80}ms` }} />
        })}
        <Tag x={X(0) - 3} y={292} w={72} size={14} on={s(1)}>0-50 ms</Tag>
        <Tag x={X(1) - 5} y={292} w={78} size={14} on={s(1)}>50-100 ms</Tag>
        {L(X(1) + 48, s(2), 'Median', lit === 2, 't17-median1')}
        {L(X(4) + 36, s(2), 'p95', lit === 2, 't17-p951')}
        <Show on={s(4)} style={{ ...box(X(6) + 12, 206, 42, 42), zIndex: 7 }}><div data-k="t17-outlier1" className={live ? PULSE : undefined}><Plinth size={42} lit={lit === 4}><Ico3D name="search" size={31} loop="none" /></Plinth></div></Show>
        <Tag x={X(6) - 22} y={292} w={110} size={14} on={s(4)}>Slow Outliers</Tag>
        <Node dk="t17-latency1" x={150} y={334} size={34} icon="hourglass" side label="Request Latency" on={s(3)} lit={lit === 3} lp="tilt" />
        <Node dk="t17-size1" x={334} y={334} size={34} icon="package" side label="Response Size" on={s(3)} lit={lit === 3} />
      </Over>
    </Full>
  )
}

/* ---------------------------------------------------------------- T18-B: push, pull, native */
const R18 = [K.ride('t18p', [[96, 46], [464, 46]], 0, 1.7, 2), K.ride('t18l', [[464, 150], [272, 150]], 0, 1.1, 2), K.ride('t18n', [[336, 318], [454, 318]], 0, 1.2, 1.8)]
const T18B: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Panel x={0} y={0} w={560} h={108} on={s(1)} lit={lit === 1}>
        <Node dk="t18b-source1" x={66} y={42} size={54} icon="server" label="Source" />
        <Wire pts={[[98, 42], [462, 42]]} on={s(1)} lit={lit === 1} />
        <Node dk="t18b-nat1" x={280} y={42} size={54} icon="router" label="NAT" lp="none" />
        <Node dk="t18b-backend1" x={494} y={42} size={54} icon="database" label="Backend" />
        <Tag x={130} y={16} w={90} size={15}>Push</Tag>
      </Panel>
      <Panel x={0} y={126} w={560} h={108} on={s(2)} lit={lit === 2}>
        <Node dk="t18b-prometheus1" x={494} y={42} size={54} mark={prom} label="Backend" />
        <Node dk="t18b-target1" x={236} y={42} size={54} icon="server" label="Target" />
        <Node dk="t18b-dead1" x={66} y={42} size={54} icon="server" label="Dead Target" dim lp="none" />
        <Wire pts={[[462, 28], [268, 28]]} on={s(2)} lit={lit === 2} />
        <Wire pts={[[494, 14], [494, 8], [66, 8], [66, 14]]} on={s(2)} head={6} dash="5 5" width={2} color={RED} />
        <span data-k="t18b-failed1" className={live ? PULSE : undefined} style={{ ...box(76, 46, 28, 28), zIndex: 6 }}><Ico3D name="cross" size={28} loop="none" /></span>
        <Tag x={320} y={42} w={90} size={15}>Pull</Tag>
      </Panel>
      <Panel x={0} y={252} w={560} h={108} on={s(3)} lit={lit === 3}>
        {[[ec2, 'EC2'], [lambda, 'Lambda'], [s3, 'S3']].map(([m, n], i) => <Node key={n} dk={`t18b-service${i + 1}`} x={66 + i * 106} y={42} size={54} mark={m} label={n} w={100} />)}
        <Tray x={14} y={8} w={318} h={92} />
        <Wire pts={[[332, 54], [462, 54]]} on={s(3)} lit={lit === 3} />
        <Node dk="t18b-cloudwatch1" x={494} y={42} size={54} mark={cw} label="CloudWatch" />
      </Panel>
      {live && <Over z={3}><div style={{ position: 'absolute', left: 0, top: -4 }}><Token cls={R18[0]} /></div><div style={{ position: 'absolute', left: 0, top: 4 }}><Token cls={R18[1]} /></div><div style={{ position: 'absolute', left: 0, top: -12 }}><Token cls={R18[2]} /></div></Over>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T21, T21-B: the SLI line and the SLO target */
const LAT: Pt[] = [[0, 96], [40, 70], [82, 104], [126, 62], [170, 92], [214, 48], [258, 86], [302, 110], [346, 74], [390, 58], [434, 100], [500, 96]]
const T21: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Win dk="t21-dashboard1" x={0} y={0} w={560} h={360} name="Latency">
        <Axes x={28} y={74} w={504} h={192} />
        <div style={{ opacity: s(1) ? 1 : 0, transition: `opacity 520ms ${EASE}` }}><Scroll x={31} y={118} w={500} h={140} pts={LAT} live={live} width={4.5} color={lit === 1 ? ORANGE : BLUE} /></div>
        <Curve straight dash="10 8" pts={[[32, 130], [530, 130]]} on={s(2)} width={3.5} color={lit === 2 ? ORANGE : '#22325F'} z={5} />
        <Node dk="t21-sli1" x={64} y={312} size={48} icon="gauge" side label="SLI" ts={20} on={s(1)} lit={lit === 1} />
        <Node dk="t21-slo1" x={306} y={312} size={48} icon="target" side label="SLO" ts={20} on={s(2)} lit={lit === 2} />
        <Show on={s(1)} style={box(170, 309, 80, 6)}><span style={{ display: 'block', height: 5, borderRadius: 9, background: BLUE }} /></Show>
        <Show on={s(2)} style={box(414, 309, 80, 6)}><span style={{ display: 'block', borderTop: '4px dashed #22325F' }} /></Show>
      </Win>
    </Frame>
  )
}
const T21B: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Panel x={0} y={0} w={270} h={156} on={s(1)} lit={lit === 1}>
        <Node dk="t21b-user1" x={76} y={62} size={72} icon="user" label="User" ts={16} />
        <Node dk="t21b-page1" x={194} y={62} size={72} icon="webpage" label="Experience" ts={16} lit={lit === 1} />
        <Wire pts={[[116, 62], [155, 62]]} on={s(1)} lit={lit === 1} />
      </Panel>
      <Panel x={290} y={0} w={270} h={156} on={s(1)}>
        <Node dk="t21b-server1" x={76} y={62} size={72} icon="server" label="Server" ts={16} dim={lit === 1} />
        <Node dk="t21b-cpu1" x={194} y={62} size={72} icon="cpu" label="Metric" ts={16} dim={lit === 1} />
      </Panel>
      <Win dk="t21b-dashboard1" x={0} y={176} w={560} h={184} name="Dashboard" on={s(2)} lit={lit === 2} bar={42}>
        <Scroll x={20} y={52} w={420} h={122} live={live} pts={LAT.map(([a, b]) => [a * 0.84, b])} width={4} />
        <Curve straight dash="9 7" pts={[[20, 74], [440, 74]]} width={3} color="#22325F" z={5} />
        <Show on={s(2)} style={{ ...box(470, 66, 64, 64), zIndex: 6 }}><div data-k="t21b-alert1" className={live ? RING : undefined}><Plinth size={64} lit={lit === 2}><Ico3D name="bell" size={48} loop="none" /></Plinth></div></Show>
        <Tag x={456} y={140} w={92} size={15}>Alerts</Tag>
      </Win>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T22, T22-B: the budget bar */
const DRAIN = loop('drain', 3.6, '0%,8% { transform: scaleX(1) } 28%,36% { transform: scaleX(0.72) } 56%,64% { transform: scaleX(0.44) } 84%,94% { transform: scaleX(0.2) } 100% { transform: scaleX(1) }')
const T22: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const X = [110, 280, 450]
  return (
    <Frame w={560} h={360}>
      <Tag x={0} y={6} w={330} size={18} align="left">99.9%</Tag>
      <Tag x={380} y={6} w={180} size={18} align="right" on={s(1)}>Error Budget</Tag>
      <div data-k="t22-bar1" style={{ ...box(0, 38, 560, 64), borderRadius: 18, background: '#EEF2FB', overflow: 'hidden', boxShadow: '0 0 0 1.5px #D3DEF6, 0 12px 22px -16px rgba(31,64,140,0.6)' }}>
        <span style={{ ...box(0, 0, 372, 64), background: `linear-gradient(180deg,#4FCB83,${GREEN})` }} />
        <span data-k="t22-budget1" className={live ? DRAIN : undefined} style={{ ...box(376, 0, 184, 64), transformOrigin: '0 50%', background: `linear-gradient(180deg,#FF8286,${RED})` }} />
      </div>
      <Panel x={0} y={124} w={270} h={92} on={s(1)} lit={lit === 1}><Node dk="t22-period1" x={56} y={46} size={56} icon="calendar" side label="30 Days" ts={19} /></Panel>
      <Panel x={290} y={124} w={270} h={92} on={s(1)} lit={lit === 1}><Node dk="t22-downtime1" x={56} y={46} size={56} icon="clock" side label="43 Minutes" ts={19} lp="spin" /></Panel>
      <Panel x={0} y={238} w={560} h={122} on={s(2)} lit={lit === 2}>
        {(['warn', 'rocket', 'cloud'] as Ico3DName[]).map((ic, i) => <Node key={ic} dk={`t22-cause${i + 1}`} x={X[i] - 10 + (i === 0 ? -10 : i === 2 ? 20 : 0)} y={48} size={58} icon={ic} label={['Incidents', 'Failed Deployments', 'Outages'][i]} w={170} ts={15} d={i * 0.4} lp={i === 0 ? 'pulse' : 'float'} />)}
      </Panel>
    </Frame>
  )
}
const R22 = K.ride('t22b', [[120, 292], [470, 292]], 0, 1.7, 2)
const T22B: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const lane = (y: number, i: number, left: number, gate: Ico3DName, name: string) => (
    <Panel x={0} y={y} w={560} h={170} on={s(i)} lit={lit === i}>
      <Tag x={20} y={16} w={240} align="left" size={16}>{name}</Tag>
      <div data-k={`t22b-budget${i}`} style={{ ...box(290, 14, 250, 24), borderRadius: 12, background: '#EEF2FB', boxShadow: 'inset 0 0 0 1.5px #D3DEF6', overflow: 'hidden' }}><span style={{ ...box(0, 0, 250 * left, 24), background: `linear-gradient(180deg,#FF8286,${RED})` }} /></div>
      <Wire pts={[[122, 100], [i === 1 ? 244 : 464, 100]]} on={s(i)} lit={lit === i && i === 2} dash={i === 1 ? '6 6' : undefined} color={i === 1 ? '#7389BD' : BLUE} />
      <Node dk={`t22b-release${i}`} x={84} y={94} size={64} icon="rocket" label="Releases" ts={15} dim={i === 1} lp={i === 1 ? 'none' : 'float'} />
      <Node dk={`t22b-gate${i}`} x={280} y={94} size={64} icon={gate} label={i === 1 ? 'Pause' : 'Faster'} ts={15} lp={i === 1 ? 'pulse' : 'tilt'} />
      <Node dk={`t22b-users${i}`} x={500} y={94} size={64} icon="users" label="Users" ts={15} w={100} dim={i === 1} lp={i === 1 ? 'none' : 'bob'} />
    </Panel>
  )
  return (
    <Frame w={560} h={360}>
      {lane(0, 1, 0, 'stop', 'Exhausted')}
      {lane(190, 2, 0.6, 'bolt', 'Remaining')}
      {live && <Over z={3}><Token cls={R22} tone={ORANGE} /></Over>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T23, T23-B: the contract */
const R23 = K.ride('t23', [[440, 126], [440, 226]], 0, 1.1, 1.6)
function Paper({ x, w, h, on = true, lit = false, children, dk }: { x: number; w: number; h: number; on?: boolean; lit?: boolean; children?: React.ReactNode; dk: string }) {
  return (
    <Show on={on} style={{ ...box(x, 0, w, h), zIndex: 2 }}>
      <div data-k={dk} style={{ position: 'absolute', inset: 0, borderRadius: 14, background: 'linear-gradient(180deg,#FFFFFF,#F5F8FF)', boxShadow: `0 0 0 ${lit ? `2.5px ${ORANGE}` : '1.5px #D3DEF6'}, 0 18px 30px -20px rgba(31,64,140,0.7)`, transition: `box-shadow 420ms ${EASE}` }} />
      <div style={{ ...box(0, 0, w, 52), borderRadius: '14px 14px 0 0', background: `linear-gradient(180deg,#5B8CFF,${BLUE})`, display: 'grid', placeItems: 'center' }}><span style={tag(18, '#FFFFFF')}>SLA Scope</span></div>
      {children}
    </Show>
  )
}
const T23: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Paper dk="t23-contract1" x={0} w={310} h={360} on={s(1)} lit={lit === 1}>
        {(['server', 'gauge', 'check'] as Ico3DName[]).map((ic, i) => (
          <div key={ic}>
            <Node dk={`t23-term${i + 1}`} x={52} y={102 + i * 78} size={56} icon={ic} side label={['Service', 'Metric', 'Percentage'][i]} ts={18} d={i * 0.3} />
            <Lines x={208} y={98 + i * 78} ws={[76]} h={8} />
          </div>
        ))}
        <span style={{ ...box(210, 306, 76, 34), zIndex: 4 }}><svg width={76} height={34}><path d="M4 24 C 14 2, 22 2, 20 20 S 34 30, 38 14 S 52 6, 54 20 S 66 24, 72 12" fill="none" stroke="#22325F" strokeWidth={3} strokeLinecap="round" /></svg></span>
        <Lines x={24} y={322} ws={[150]} h={8} />
      </Paper>
      <Panel x={330} y={0} w={230} h={360} on={s(2)} lit={lit === 2}>
        <Node dk="t23-breach1" x={115} y={62} size={74} icon="warn" label="Breach" ts={18} warm lp="pulse" />
        <Wire pts={[[115, 134], [115, 222]]} on={s(2)} lit={lit === 2} />
        <Node dk="t23-credits1" x={115} y={264} size={74} icon="coin" label="Service Credits" ts={18} w={200} lp="spin" />
      </Panel>
      {live && <Over z={3}><Token cls={R23} tone={ORANGE} /></Over>}
    </Frame>
  )
}
const T23B: Fig = (p) => {
  const { s, lit } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Paper dk="t23b-contract1" x={0} w={390} h={360}>
        <Tag x={10} y={68} w={180} size={17}>Covered</Tag>
        <Tag x={200} y={68} w={180} size={17}>Excluded</Tag>
        <span style={{ ...box(194, 68, 2, 272), background: '#D3DEF6' }} />
        {(['server', 'gauge'] as Ico3DName[]).map((ic, i) => <Node key={ic} dk={`t23b-covered${i + 1}`} x={100} y={138 + i * 118} size={62} icon={ic} label={['Service', 'Metric'][i]} ts={15} />)}
        <Node dk="t23b-excluded1" x={290} y={138} size={62} icon="wrench" label="Maintenance" ts={15} w={170} on={s(1)} lit={lit === 1} lp="tilt" />
        <Node dk="t23b-excluded2" x={290} y={256} size={62} icon="user-x" label="Customer-Caused" ts={15} w={180} on={s(2)} lit={lit === 2} />
      </Paper>
      {[[ec2, 'EC2'], [s3, 'S3']].map(([m, n], i) => (
        <Panel key={n} x={410} y={i * 190} w={150} h={170} on={s(3)} lit={lit === 3}>
          <Node dk={`t23b-document${i + 1}`} x={75} y={56} size={64} mark={m} label={n} ts={16} />
          <Lines x={25} y={132} ws={[100, 70]} color="#C3D4F8" />
        </Panel>
      ))}
    </Frame>
  )
}
void Junction; void BLINK
export const figures: Record<string, Fig> = { T15, T16, T17, T18B, T21, T21B, T22, T22B, T23, T23B }
