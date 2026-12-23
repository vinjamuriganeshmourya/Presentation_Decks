import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { EASE, ORANGE, Frame as Full, Show, Panel, Plinth, Wire, Junction, Token, tag, type Pt } from '@/engine/figkit'
import { useInstant } from '@/motion/instant'
import { K, Frame, Tray, loop, useBuild, box, Over, Node, Tag, Curve, Axes, Dot, Lines, Win, Widget, Scroll, PULSE, BLINK, RING, BLUE, RED, SOFT, MONO, type Fig } from './kit'
import cw from '../images/aws-cloudwatch.svg'
import cwLogs from '../images/cloudwatch-logs.svg'
import ec2 from '../images/aws-ec2.svg'
import lambda from '../images/aws-lambda.svg'
import s3 from '../images/aws-s3.svg'
import aws from '../images/aws.png'
import az from '../images/az.svg'
import azMon from '../images/az-monitor.svg'
import azLog from '../images/az-loganalytics.svg'
import azApp from '../images/az-appinsights.svg'
import gc from '../images/gc.svg'
import gcMon from '../images/gc-monitoring.svg'
import gcLog from '../images/gc-logging.svg'
import gcTrace from '../images/gc-trace.svg'

/* SESSION 28, sections 1-3 (slides T01-T11). Each point lights its own part; held frames show everything, nothing lit. */

/* ---------------------------------------------------------------- a dial with a needle */
const NEEDLE = loop('needle', 3.2, '0%,100% { transform: rotate(-58deg) } 30% { transform: rotate(18deg) } 55% { transform: rotate(-8deg) } 75% { transform: rotate(52deg) }')
function Dial({ x, y, r, live, danger = false, dark = false, dk }: { x: number; y: number; r: number; live: boolean; danger?: boolean; dark?: boolean; dk?: string }) {
  const arc = (a: number, b: number, q: number) => {
    const p = (t: number) => [r + Math.sin(t) * q, r - Math.cos(t) * q]
    const [ax, ay] = p(a), [bx, by] = p(b)
    return `M ${ax} ${ay} A ${q} ${q} 0 ${b - a > Math.PI ? 1 : 0} 1 ${bx} ${by}`
  }
  return (
    <div data-k={dk} style={{ ...box(x - r, y - r, 2 * r, 2 * r), zIndex: 4 }}>
      <svg width={2 * r} height={2 * r} style={{ position: 'absolute', inset: 0 }}>
        <circle cx={r} cy={r} r={r - 1} fill={dark ? '#22325F' : '#FFFFFF'} stroke={dark ? '#5C74B8' : '#C9D7F5'} strokeWidth={2} />
        <path d={arc(-2.2, 2.2, r * 0.78)} fill="none" stroke={dark ? '#7FA0F5' : BLUE} strokeWidth={r * 0.1} strokeLinecap="round" />
        <path d={arc(1.3, 2.2, r * 0.78)} fill="none" stroke={ORANGE} strokeWidth={r * 0.1} strokeLinecap="round" style={{ opacity: danger ? 1 : 0, transition: `opacity 420ms ${EASE}` }} />
        {[-2.2, -1.32, -0.44, 0.44, 1.32, 2.2].map((a) => <line key={a} x1={r + Math.sin(a) * r * 0.55} y1={r - Math.cos(a) * r * 0.55} x2={r + Math.sin(a) * r * 0.65} y2={r - Math.cos(a) * r * 0.65} stroke={dark ? '#C9D7F5' : '#7389BD'} strokeWidth={2} />)}
      </svg>
      <span className={live ? NEEDLE : undefined} style={{ ...box(r - 2.5, r * 0.4, 5, r * 0.6), transformOrigin: '50% 100%', transform: 'rotate(18deg)', borderRadius: 9, background: ORANGE }} />
      <span style={{ ...box(r - r * 0.12, r - r * 0.12, r * 0.24, r * 0.24), borderRadius: 99, background: dark ? '#FFFFFF' : '#22325F' }} />
    </div>
  )
}

/* ---------------------------------------------------------------- T01 */
const RAW: [number, number][] = [[0, 30], [18, 12], [36, 44], [56, 20], [74, 50], [96, 8], [116, 36], [138, 22], [156, 46], [178, 30]]
const ROWS1 = [[52, 30, 60], [34, 66, 38], [70, 26, 44]]
const T01: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const lights: Ico3DName[] = ['warn', 'gauge', 'power', 'heartbeat']
  return (
    <Frame w={560} h={360} k={0.87}>
      <Panel x={0} y={0} w={270} h={360} on={s(1)} lit={lit === 1 || lit === 3}>
        <div data-k="t01-dashboard1" style={{ ...box(20, 62, 230, 186), borderRadius: '90px 90px 26px 26px', background: 'linear-gradient(180deg,#33457C,#1D2A52)', boxShadow: '0 16px 26px -16px rgba(20,34,80,0.8)' }} />
        <Dial dk="t01-dial1" x={80} y={138} r={45} live={live} dark danger={s(3)} />
        <Dial dk="t01-dial2" x={190} y={138} r={45} live={live} dark danger={s(3)} />
        {lights.map((n, i) => (
          <span key={n} data-k={`t01-warning${i + 1}`} style={{ ...box(38 + i * 52, 200, 38, 34), zIndex: 5, borderRadius: 10, display: 'grid', placeItems: 'center', background: '#14204A', boxShadow: i === 0 && lit === 1 ? `inset 0 0 0 2px ${ORANGE}` : 'inset 0 0 0 1px #4A60A0' }}>
            <span className={i === 0 && live ? BLINK : undefined} style={{ opacity: i === 0 ? 1 : 0.55 }}><Ico3D name={n} size={24} loop="none" /></span>
          </span>
        ))}
        <Tag x={20} y={20} w={230} size={18}>Monitoring</Tag>
        <Node dk="t01-threshold1" x={98} y={300} icon="bell" size={46} label="Threshold" side ts={15} on={s(3)} lit={lit === 3} lp="swing" />
      </Panel>
      <Panel x={290} y={0} w={270} h={360} on={s(2)} lit={lit === 2 || lit === 4}>
        <Tag x={20} y={20} w={230} size={18}>Observability</Tag>
        <div data-k="t01-scanner1" style={{ ...box(30, 62, 210, 208), borderRadius: 26, background: 'linear-gradient(180deg,#4C82FF,#1D49C8)', boxShadow: '0 16px 26px -16px rgba(20,54,160,0.9)' }} />
        <div style={{ ...box(46, 78, 178, 148), borderRadius: 14, background: '#10204F' }} />
        <Scroll x={46} y={86} w={178} h={58} pts={RAW} color="#6FE0C0" live={live} width={2.5} />
        {ROWS1.map((r, i) => (
          <Show key={i} on={s(4)} delay={i * 140} style={{ ...box(58, 160 + i * 20, 160, 8), zIndex: 5, display: 'flex', gap: 6 }}>
            {r.map((w, j) => <i key={j} className={live && j === i ? BLINK : undefined} style={{ width: w * 0.92, height: 8, borderRadius: 9, background: lit === 4 && j === i ? ORANGE : j === i ? '#8FB2FF' : '#3B5290' }} />)}
          </Show>
        ))}
        {[0, 1, 2].map((i) => <span key={i} style={{ ...box(96 + i * 30, 238, 18, 18), borderRadius: 99, background: i === 1 ? ORANGE : '#DDE8FF', zIndex: 4 }} />)}
        <Wire pts={[[135, 270], [135, 312], [98, 312]]} on={s(2)} head={0} width={5} color="#33457C" />
        <Node dk="t01-engine1" x={72} y={312} icon="gear" size={46} on={s(2)} lp="spin" lit={lit === 2} />
        <Tag x={150} y={303} w={90} size={15} align="left" on={s(4)}>Telemetry</Tag>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T02-B: the 2x2 grid */
const T02B: Fig = (p) => {
  const { s, lit } = useBuild(p)
  const X = [104, 332], Y = [44, 204], CW = 212, CH = 144
  const cell = (c: number, r: number, l: boolean, on = true) => <Panel x={X[c]} y={Y[r]} w={CW} h={CH} on={on} lit={l} />
  return (
    <Frame w={548} h={352}>
      <Tag x={X[0]} y={8} w={CW} size={16}>Anticipated</Tag>
      <Tag x={X[1]} y={8} w={CW} size={16}>Investigated</Tag>
      <Tag x={0} y={Y[0] + CH / 2 - 10} w={90} size={16} align="right">Known</Tag>
      <Tag x={0} y={Y[1] + CH / 2 - 10} w={90} size={16} align="right">Unknown</Tag>
      {([[1, 0], [0, 1]] as const).map(([c, r]) => <div key={c} style={{ ...box(X[c], Y[r], CW, CH), borderRadius: 18, background: '#F1F5FD', boxShadow: 'inset 0 0 0 1.5px #DCE6FA' }} />)}
      {cell(0, 0, lit >= 2, s(2))}
      {cell(1, 1, lit === 1 || lit === 3, s(1))}
      <Node dk="t02b-monitoring1" x={X[0] + CW / 2} y={Y[0] + 58} size={66} icon="gauge" label="Monitoring" ts={16} on={s(2)} lit={lit >= 2} lp="tilt" />
      <Node dk="t02b-observability1" x={X[1] + CW / 2} y={Y[1] + 58} size={66} icon="search" label="Observability" ts={16} on={s(1)} lit={lit === 1 || lit === 3} lp="float" />
      <Over>
        <Wire pts={[[X[0] + CW / 2, Y[0] + CH + 2], [X[0] + CW / 2, Y[1] + 72], [X[1] - 2, Y[1] + 72]]} on={s(3)} lit={lit === 3} />
        {lit === 3 && <Token cls={R02} tone={ORANGE} />}
      </Over>
    </Frame>
  )
}
const R02 = K.ride('t02b', [[210, 190], [210, 276], [330, 276]], 0.1, 1.5, 2)

/* ---------------------------------------------------------------- T04: speedometer beside a line graph */
const G4: Pt[] = [[256, 226], [288, 208], [320, 218], [352, 186], [384, 196], [416, 150], [448, 118], [480, 84], [512, 100]]
const T04: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Panel x={0} y={20} w={190} h={250} on={s(1)} >
        <Dial dk="t04-speedometer1" x={95} y={108} r={75} live={live} danger={s(3)} />
        <Tag x={10} y={208} w={170} size={16}>Speedometer</Tag>
      </Panel>
      <Panel x={210} y={20} w={350} h={250} on={s(1)} lit={lit === 4} />
      <Over>
        <Axes x={236} y={48} w={300} h={196} on={s(1)} />
        {G4.map((q, i) => <Dot key={i} x={q[0]} y={q[1]} r={5} on={s(1)} delay={i * 90} color={lit === 1 ? ORANGE : BLUE} />)}
        <Curve pts={G4} on={s(4)} fillTo={244} color={lit === 4 ? ORANGE : BLUE} />
        <Curve straight pts={[[238, 168], [534, 168]]} on={s(2)} width={3} color={lit === 2 ? ORANGE : '#14A08F'} />
        <Curve straight dash="7 7" pts={[[238, 108], [534, 108]]} on={s(3)} width={2.5} color={lit === 3 ? ORANGE : RED} />
        <Tag x={246} y={146} w={80} size={14} align="left" on={s(2)}>Average</Tag>
        <Tag x={246} y={86} w={90} size={14} align="left" on={s(3)}>Threshold</Tag>
        <Show on={s(3)} style={{ ...box(494, 40, 42, 42), zIndex: 7 }}><div data-k="t04-alarm1" className={live ? RING : undefined}><Plinth size={42} lit={lit === 3}><Ico3D name="bell" size={31} loop="none" /></Plinth></div></Show>
      </Over>
      <Wire pts={[[20, 312], [540, 312]]} color="#7389BD" on={s(1)} />
      <Tag x={220} y={326} w={120} size={15} on={s(1)}>Time</Tag>
      {live && <Token cls={R4} />}
    </Frame>
  )
}
const R4 = K.ride('t04', [[20, 312], [530, 312]], 0, 3, 3.1)

/* ---------------------------------------------------------------- T05: free text and JSON */
const SWEEP = loop('sweep', 2.4, '0% { transform: translateX(0); opacity: 0 } 12%,85% { opacity: 1 } 100% { transform: translateX(440px); opacity: 0 }')
const code = { fontFamily: MONO, fontVariantLigatures: 'none', fontSize: 15, lineHeight: '24px', color: '#DCE7FF', whiteSpace: 'pre' } as const
const T05: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const F: [string, string][] = [['timestamp', '"2026-01-15T10:15:42Z"'], ['level', '"ERROR"'], ['user_id', '1042']]
  return (
    <Frame w={560} h={326}>
      <Panel x={0} y={0} w={560} h={118} on={s(1)} lit={lit === 1}>
        <Node dk="t05-unstructured1" x={46} y={30} size={38} icon="doc" label="Unstructured" side ts={17} />
        <div data-k="t05-text1" style={{ ...box(20, 58, 520, 42), borderRadius: 10, background: '#17254D', overflow: 'hidden', padding: '9px 16px' }}>
          <span style={code}>2026-01-15 10:15:42 ERROR user 1042 payment failed</span>
          {live && <span className={SWEEP} style={{ ...box(14, 5, 34, 34), borderRadius: 99, border: `3px solid ${ORANGE}` }} />}
        </div>
      </Panel>
      <Panel x={0} y={134} w={560} h={192} on={s(2)} lit={lit === 2}>
        <Node dk="t05-structured1" x={46} y={30} size={38} icon="form" label="Structured" side ts={17} />
        <div data-k="t05-json1" style={{ ...box(20, 56, 520, 120), borderRadius: 10, background: '#17254D' }}>
          <span style={{ ...code, position: 'absolute', left: 16, top: 4 }}>{'{'}</span>
          {F.map(([k, v], i) => (
            <div key={k} data-k={`t05-field${i + 1}`} style={{ ...box(36, 24 + i * 25, 460, 24), display: 'flex', gap: 10 }}>
              <span style={{ ...code, color: '#FFFFFF', background: lit === 2 ? '#C9611C' : '#2D63FB', borderRadius: 6, padding: '0 7px', transition: `background 420ms ${EASE}` }}>{`"${k}"`}</span>
              <span style={code}>{`: ${v}${i < 2 ? ',' : ''}`}</span>
            </div>
          ))}
          <span style={{ ...code, position: 'absolute', left: 16, top: 97 }}>{'}'}</span>
        </div>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T05-B: many hosts, one store, several services */
const HY = [40, 130, 220, 310]
const W5: Pt[][] = HY.map((y) => [[64, y], [120, y], [120, 175], [172, 175]] as Pt[])
const R5 = W5.map((w, i) => K.ride(`t05b${i}`, w, 0.1 + i * 0.35, 1.3 + i * 0.35, 2.8))
const T05B: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const sv: [Ico3DName, number[]][] = [['cart', [112, 84, 98]], ['coin', [90, 118, 76]], ['mail', [104, 80, 114]]]
  return (
    <Frame w={560} h={360}>
      {HY.map((y, i) => <Node key={y} dk={`t05b-host${i + 1}`} x={34} y={y} size={52} icon="server" on={s(1)} lit={lit === 1} d={i * 0.3} />)}
      <Tag x={-6} y={342} w={80} on={s(1)}>Hosts</Tag>
      {W5.map((w, i) => <Wire key={i} pts={i === 0 ? w : w.slice(0, 3)} head={i === 0 ? 10 : 0} on={s(1)} lit={lit === 1} />)}
      <Junction x={120} y={175} on={s(1)} lit={lit === 1} />
      <Node dk="t05b-store1" x={222} y={175} size={96} icon="database" label="One Store" ts={16} on={s(1)} lit={lit === 1} lp="pulse" />
      {live && R5.map((r, i) => <Token key={i} cls={r} size={9} />)}
      {sv.map(([ic, ws], i) => (
        <Panel key={ic} x={350} y={i * 122} w={210} h={106} on={s(2)} lit={false}>
          <div data-k={`t05b-service${i + 1}`} style={box(16, 27, 52, 52)}><Plinth size={52}><Ico3D name={ic} size={38} loop="bob" d={i * 0.4} /></Plinth></div>
          <Lines x={82} y={32} gap={18} h={10} ws={ws.map((w) => w * 0.94)} color="#C3D4F8" hot={1} />
        </Panel>
      ))}
      <Wire pts={[[272, 175], [348, 175]]} on={s(2)} lit={lit === 2} />
      <Wire pts={[[310, 175], [310, 53], [348, 53]]} on={s(2)} lit={lit === 2} />
      <Wire pts={[[310, 175], [310, 297], [348, 297]]} on={s(2)} lit={lit === 2} />
      <Junction x={310} y={175} on={s(2)} lit={lit === 2} />
    </Frame>
  )
}

/* ---------------------------------------------------------------- T06: the span timeline */
const SP: [string, Ico3DName, number, number][] = [['API Gateway', 'api', 0, 330], ['Auth', 'key', 14, 48], ['Order Service', 'cart', 70, 250], ['Payment', 'coin', 92, 196], ['Database', 'database', 294, 22]]
const HEAD = loop('head', 3.6, '0% { transform: translateX(0); opacity: 0 } 6%,92% { opacity: 1 } 100% { transform: translateX(330px); opacity: 0 }', 'linear')
const Spans = ({ p, from }: { p: Record<string, unknown>; from: number }) => {
  const b = useBuild(p)
  const lit = b.lit ? b.lit + from : 0, live = b.live, s = (n: number) => b.s(n - from)
  const instant = useInstant()
  return (
    <Full w={560} h={326}>
      <Panel x={0} y={0} w={560} h={326} on>
        <Show on={s(2)} style={box(190, 16, 350, 32)}>
          <div data-k="t06-traceid1" style={{ position: 'absolute', inset: 0, borderRadius: 10, display: 'grid', placeItems: 'center', background: lit === 2 ? '#FFF1E6' : '#E9F0FF', boxShadow: `inset 0 0 0 2px ${lit === 2 ? ORANGE : '#AFC6FB'}`, transition: `all 420ms ${EASE}` }}><span style={tag(16)}>Trace ID</span></div>
        </Show>
        {SP.map(([n, ic, l, w], i) => {
          const y = 62 + i * 50
          const hot = lit === 1 || (lit === 3 && i === 3)
          return (
            <div key={n}>
              <Node dk={`t06-service${i + 1}`} x={40} y={y + 20} size={40} icon={ic} label={n} side ts={15} on lit={lit === 4} d={i * 0.3} />
              <div style={{ ...box(190, y + 6, 350, 28), borderRadius: 8, background: '#F3F6FD' }} />
              <div data-k={`t06-span${i + 1}`} style={{ ...box(200 + l, y + 6, w, 28), borderRadius: 8, zIndex: 3, transformOrigin: '0 50%', transform: s(1) ? 'none' : 'scaleX(0)', background: hot ? ORANGE : `linear-gradient(180deg,#6E9BFF,${BLUE})`, transition: instant ? 'none' : `transform 760ms ${EASE} ${i * 130}ms, background 420ms ${EASE}` }} />
              {i === 3 && <Show on={s(3)} style={{ ...box(200 + l + w / 2 - 14, y + 6, 28, 28), zIndex: 5 }}><span data-k="t06-slowest1"><Ico3D name="hourglass" size={27} loop="tilt" /></span></Show>}
            </div>
          )
        })}
        {live && <span className={HEAD} style={{ ...box(199, 56, 3, 252), borderRadius: 9, background: '#22325F', zIndex: 6 }} />}
      </Panel>
    </Full>
  )
}
const T06: Fig = (p) => <Spans p={p} from={0} />
const T06B: Fig = (p) => <Spans p={p} from={2} />

/* ---------------------------------------------------------------- T09: the dashboard, its sources and the query */
const Y9 = [150, 226, 302]
const W9: Pt[][] = Y9.map((y) => [[60, y], [92, y], [92, 262], [140, 262]] as Pt[])
const R9 = W9.map((w, i) => K.ride(`t09${i}`, w, 0.1 + i * 0.5, 1.1 + i * 0.5, 2.6))
const G9: Pt[] = [[0, 34], [22, 20], [44, 36], [70, 10], [96, 30], [122, 18], [146, 26], [170, 34]]
const T09: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Win dk="t09-dashboard1" x={122} y={0} w={438} h={360} mark={cw} name="CloudWatch" on={s(1)}>
        <Widget x={228} y={62} w={192} h={108} dk="t09-cpu1"><Tag x={12} y={10} w={168} align="left">CPU</Tag><Scroll x={11} y={42} w={170} h={50} pts={G9} live={live} width={3} color="#6E9BFF" /></Widget>
        <Widget x={18} y={62} w={192} h={108} dk="t09-custom1" lit={lit === 1}><Tag x={12} y={10} w={168} align="left">Custom Metric</Tag><Scroll x={11} y={42} w={170} h={50} pts={G9.map(([a, b]) => [a, 46 - b])} live={live} width={3} color={lit === 1 ? ORANGE : BLUE} /></Widget>
        <Widget x={18} y={188} w={192} h={152} on={s(2)} lit={lit === 2} dk="t09-logs1">
          <div style={box(12, 12, 32, 32)}><img src={cwLogs} alt="" style={{ width: 32, height: 32 }} /></div>
          <Tag x={52} y={20} w={130} align="left">Log Streams</Tag>
          <Lines x={14} y={60} gap={20} h={9} ws={[156, 118, 164, 96]} color="#BCD0F8" />
        </Widget>
        <Widget x={228} y={188} w={192} h={152} on={s(3)} lit={lit === 3} dk="t09-query1" tint="#17254D">
          <div style={box(12, 10, 32, 32)}><Ico3D name="search" size={30} loop="float" /></div>
          <Tag x={52} y={18} w={130} align="left" color="#FFFFFF">Logs Insights</Tag>
          <div style={{ ...box(14, 50, 170, 40), fontFamily: MONO, fontVariantLigatures: 'none', fontSize: 13, lineHeight: '19px', color: '#9FC0FF', whiteSpace: 'pre' }}>{'fields @message\n| limit 20'}</div>
          <Lines x={14} y={104} gap={17} h={8} ws={[150, 120]} color="#46609F" hot={1} />
        </Widget>
      </Win>
      {[[ec2, 'EC2'], [lambda, 'Lambda'], ['', 'Containers']].map(([m, n], i) => <Node key={n} dk={`t09-source${i + 1}`} x={34} y={Y9[i]} size={46} mark={m || undefined} icon="container" label={n} ts={14} w={84} on={s(2)} lit={lit === 2} />)}
      <Over>{W9.map((w, i) => <Wire key={i} pts={i === 1 ? w : w.slice(0, 3)} head={i === 1 ? 10 : 0} on={s(2)} lit={lit === 2} />)}{live && R9.map((r, i) => <Token key={i} cls={r} size={8} />)}</Over>
      <Node dk="t09-app1" x={34} y={62} size={46} icon="webpage" label="Application" ts={14} w={90} on={s(1)} lit={lit === 1} />
      <Over><Wire pts={[[60, 62], [106, 62], [106, 116], [140, 116]]} on={s(1)} lit={lit === 1} /></Over>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T09-B: widgets, then the agent */
const W9B: Pt[] = [[252, 290], [372, 290]]
const R9B = K.ride('t09b', W9B, 0.1, 1.4, 1.9)
const T09B: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const wd: [string, number][] = [[ec2, 0], [lambda, 1], [s3, 2]]
  return (
    <Frame w={560} h={360}>
      <Win dk="t09b-dashboard1" x={0} y={0} w={560} h={196} mark={cw} name="Dashboard" on={s(1)} lit={lit === 1}>
        {wd.map(([m, i]) => (
          <Widget key={i} x={20 + i * 178} y={64} w={164} h={114} dk={`t09b-widget${i + 1}`}>
            <img src={m} alt="" style={{ ...box(12, 12, 30, 30), borderRadius: 6 }} />
            <Lines x={52} y={23} ws={[90]} />
            {i === 1
              ? [30, 46, 24, 40, 52].map((h, j) => <span key={j} style={{ ...box(18 + j * 27, 104 - h, 18, h), borderRadius: 5, background: j === 4 ? ORANGE : '#6E9BFF' }} />)
              : <Scroll x={4} y={52} w={156} h={50} pts={(i ? G9.map(([a, b]) => [a, 46 - b] as Pt) : G9).map(([a, b]) => [a * 156 / 170, b])} live={live} width={3} />}
          </Widget>
        ))}
      </Win>
      <Panel x={0} y={220} w={250} h={140} on={s(2)} lit={lit === 2}>
        <Node dk="t09b-instance1" x={66} y={58} size={62} mark={ec2} label="Instance" w={110} ts={15} />
        <Node dk="t09b-agent1" x={180} y={58} size={62} icon="bot" label="Agent" w={110} ts={15} lit={lit === 2} />
      </Panel>
      <Wire pts={W9B} on={s(2)} lit={lit === 2} />
      <Tag x={262} y={262} w={100} on={s(2)}>OS Metrics</Tag>
      <Node dk="t09b-cloudwatch1" x={412} y={290} size={76} mark={cw} on={s(2)} lit={lit === 2} />
      <Tag x={458} y={281} w={102} on={s(2)} size={15} align="left">CloudWatch</Tag>
      {live && <Token cls={R9B} tone={ORANGE} />}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T10: three retention tiers */
const T10: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const T: [string, string, Ico3DName, number, number][] = [['1 Minute', '15 Days', 'clock', 7, 8], ['5 Minutes', '63 Days', 'calendar', 4, 13], ['1 Hour', '15 Months', 'vault', 2, 22]]
  return (
    <Frame w={560} h={360}>
      {T.map(([g, d, ic, n, sz], i) => {
        const x = i * 190, on = s(i + 1), l = lit === i + 1
        return (
          <div key={g}>
            <Panel x={x} y={0} w={180} h={250} on={on} lit={l}>
              <Node dk={`t10-tier${i + 1}`} x={90} y={52} size={60} icon={ic} label={g} ts={17} w={160} lp={i === 0 ? 'spin' : 'bob'} />
              <div data-k={`t10-points${i + 1}`} style={{ ...box(20, 124, 140, 106), borderRadius: 12, background: '#F1F5FD', display: 'grid', gridTemplateColumns: `repeat(${n}, 1fr)`, placeItems: 'center', padding: 10 }}>
                {Array.from({ length: n * (n === 7 ? 5 : n === 4 ? 3 : 2) }, (_, j) => <i key={j} className={live && j % 5 === i ? BLINK : undefined} style={{ width: sz, height: sz, borderRadius: 99, background: l ? ORANGE : BLUE }} />)}
              </div>
            </Panel>
            <Show on={on} style={box(x, 278, 180, 34)}>
              <div data-k={`t10-bar${i + 1}`} style={{ height: 34, borderRadius: i === 0 ? '17px 4px 4px 17px' : i === 2 ? '4px 17px 17px 4px' : 4, background: l ? ORANGE : ['#2D63FB', '#6E9BFF', '#A9C2F7'][i] }} />
            </Show>
            <Tag x={x} y={324} w={180} size={17} on={on}>{d}</Tag>
          </div>
        )
      })}
      {live && <Over><Token cls={R10} tone="#FFFFFF" size={12} /></Over>}
    </Frame>
  )
}
const R10 = K.ride('t10', [[16, 295], [544, 295]], 0, 3, 3.1)

/* ---------------------------------------------------------------- T10-B: three limits */
const R10B = [K.ride('t10b0', [[324, 180], [446, 180]], 0, 1.3, 1.6), K.ride('t10b1', [[110, 294], [446, 294]], 0, 1.7, 2.4)]
const T10B: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Panel x={0} y={0} w={560} h={108} on={s(1)} lit={lit === 1}>
        <Node dk="t10b-second1" x={70} y={42} size={54} icon="stopwatch" label="1 Second" />
        <div data-k="t10b-points1" style={{ ...box(142, 28, 280, 44), borderRadius: 12, background: '#F1F5FD', display: 'flex', alignItems: 'center', justifyContent: 'space-evenly' }}>
          {Array.from({ length: 24 }, (_, i) => <i key={i} className={live && i % 6 === 0 ? BLINK : undefined} style={{ width: 6, height: 6, borderRadius: 9, background: lit === 1 ? ORANGE : BLUE }} />)}
        </div>
        <Node dk="t10b-hours1" x={490} y={42} size={54} icon="hourglass" label="3 Hours" lp="tilt" />
      </Panel>
      <Panel x={0} y={126} w={560} h={108} on={s(2)} lit={lit === 2}>
        <Tray x={14} y={8} w={308} h={92} />
        <Node dk="t10b-aws1" x={52} y={42} size={54} mark={aws} label="AWS" w={90} />
        <Node dk="t10b-onprem1" x={150} y={42} size={54} icon="server" label="On-Premises" w={110} />
        <Node dk="t10b-other1" x={266} y={42} size={54} icon="cloud" label="Other-Cloud" w={110} lp="float" />
        <Node dk="t10b-cloudwatch1" x={490} y={42} size={54} mark={cw} label="CloudWatch" />
        <Wire pts={[[322, 54], [456, 54]]} on={s(2)} lit={lit === 2} />
      </Panel>
      <Panel x={0} y={252} w={560} h={108} on={s(3)} lit={lit === 3}>
        <Node dk="t10b-issue1" x={70} y={42} size={54} icon="gauge" label="Metrics" />
        <Wire pts={[[102, 42], [456, 42]]} on={s(3)} lit={lit === 3} />
        <Node dk="t10b-clock1" x={282} y={42} size={54} icon="clock" w={160} label="Near-Real-Time" lp="spin" />
        <Node dk="t10b-alert1" x={490} y={42} size={54} icon="bell" label="Alerting" lp="swing" />
      </Panel>
      {live && <Over z={3}><Token cls={R10B[0]} /><Token cls={R10B[1]} tone={ORANGE} /></Over>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T11: Azure and Google Cloud side by side */
const T11: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const spans = (x: number, y: number, c: string) => [[0, 96], [14, 40], [40, 50]].map(([l, w], i) => <span key={i} style={{ ...box(x + l, y + i * 13, w, 9), borderRadius: 5, background: c, opacity: 1 - i * 0.22 }} />)
  return (
    <Frame w={560} h={360}>
      <Win dk="t11-azure1" x={0} y={0} w={270} h={360} mark={azMon} name="Azure Monitor" on={s(1)}>
        <Widget x={16} y={60} w={238} h={78} lit={lit === 1} dk="t11-metrics1"><Tag x={12} y={8} w={100} align="left">Metrics</Tag><Scroll x={10} y={26} w={218} h={48} pts={G9.map(([a, b]) => [a * 218 / 170, b])} live={live} width={3} /></Widget>
        <Widget x={16} y={150} w={238} h={96} lit={lit === 1 || lit === 2} dk="t11-loganalytics1">
          <img src={azLog} alt="" style={box(12, 10, 28, 28)} /><Tag x={48} y={16} w={180} align="left">Log Analytics</Tag>
          <Show on={s(2)} style={box(12, 46, 214, 38)}><div data-k="t11-kql1" style={{ height: 38, borderRadius: 8, background: '#17254D', color: '#9FC0FF', fontFamily: MONO, fontVariantLigatures: 'none', fontSize: 13, lineHeight: '38px', paddingLeft: 12, whiteSpace: 'pre' }}>AppTraces | take 20</div></Show>
        </Widget>
        <Widget x={16} y={258} w={238} h={86} on={s(3)} lit={lit === 3} dk="t11-appinsights1">
          <img src={azApp} alt="" style={box(12, 8, 28, 28)} /><Tag x={48} y={14} w={184} align="left">Application Insights</Tag>
          {spans(50, 42, BLUE)}
        </Widget>
      </Win>
      <Win dk="t11-gcp1" x={290} y={0} w={270} h={360} mark={gcMon} name="Cloud Monitoring" on={s(4)}>
        <Widget x={16} y={60} w={238} h={78} dk="t11-gcpmetrics1"><Tag x={12} y={8} w={100} align="left">Metrics</Tag><Scroll x={10} y={26} w={218} h={48} pts={G9.map(([a, b]) => [a * 218 / 170, 46 - b])} live={live} width={3} /></Widget>
        <Widget x={16} y={150} w={238} h={96} lit={lit === 4} dk="t11-logging1">
          <img src={gcLog} alt="" style={box(12, 10, 28, 28)} /><Tag x={48} y={16} w={180} align="left">Cloud Logging</Tag>
          <Lines x={14} y={50} gap={15} h={8} ws={[190, 140, 204]} color="#BCD0F8" />
        </Widget>
        <Widget x={16} y={258} w={238} h={86} lit={lit === 4} dk="t11-trace1">
          <img src={gcTrace} alt="" style={box(12, 8, 28, 28)} /><Tag x={48} y={14} w={180} align="left">Cloud Trace</Tag>
          {spans(50, 42, BLUE)}
        </Widget>
      </Win>
    </Frame>
  )
}
void SOFT; void PULSE
export const figures: Record<string, Fig> = { T01, T02B, T04, T05, T05B, T06, T06B, T09, T09B, T10, T10B, T11 }
