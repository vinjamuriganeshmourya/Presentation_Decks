import type { CSSProperties, ReactNode } from 'react'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { EASE, ORANGE, Frame as Full, Show, Panel, Plinth, MarkTile, Wire, Token, tag, useCycle, type Pt } from '@/engine/figkit'
import { useInstant } from '@/motion/instant'
import { K, Frame, Tray, loop, useBuild, box, Over, Node, Tag, Curve, Axes, Dot, Lines, Win, Widget, Scroll, Field, Pill, plot, noise, BLINK, PULSE, BLUE, RED, SOFT, MONO, TEAL, NAVY, type Fig } from './kit'
import cw from '../images/aws-cloudwatch.svg'
import alarm from '../images/cloudwatch-alarm.svg'
import ec2 from '../images/aws-ec2.svg'
import alb from '../images/aws-alb.svg'
import sns from '../images/aws-sns.svg'
import region from '../images/aws-region.svg'
import azMon from '../images/az-monitor.svg'
import gc from '../images/gc.svg'

/* SESSION 29, sections 1-2 (slides T01-T09). Everything is in by 2.5 s; no figure follows the lit point (correction 20). */

const WAVE: Pt[] = [[0, 34], [22, 20], [44, 36], [70, 10], [96, 30], [122, 18], [146, 26], [170, 34]]
const wave = (w: number, h: number, flip = false): Pt[] => WAVE.map(([a, b]) => [(a * w) / 170, ((flip ? 46 - b : b) * h) / 46])

/* ---------------------------------------------------------------- T01: namespace, name, dimension, graph */
const R01 = K.ride('t01', [[160, 68], [198, 68]], 0, 0.5, 2.4)
const R01b = K.ride('t01b', [[360, 68], [398, 68]], 0.6, 1.1, 2.4)
const R01c = K.ride('t01c', [[480, 136], [480, 166]], 1.2, 1.7, 2.4)
const T01: Fig = (p) => {
  const { s, live } = useBuild(p)
  const part: [Ico3DName, string, string][] = [['folder', 'Namespace', 'AWS/EC2'], ['gauge', 'Metric Name', 'CPUUtilization'], ['tag', 'Dimension', 'InstanceId']]
  return (
    <Frame w={560} h={316}>
      {part.map(([ic, n, v], i) => (
        <Panel key={n} x={i * 200} y={0} w={160} h={136} on={s(i + 1)}>
          <Node dk={`t01-part${i + 1}`} x={80} y={42} size={52} icon={ic} label={n} ts={15} d={i * 0.3} />
          <div data-k={`t01-value${i + 1}`} style={{ ...box(14, 98, 132, 26), borderRadius: 8, background: '#17254D', display: 'grid', placeItems: 'center', fontFamily: MONO, fontVariantLigatures: 'none', fontSize: 13.5, color: '#DCE7FF' }}>{v}</div>
        </Panel>
      ))}
      {[0, 1].map((i) => <Wire key={i} pts={[[160 + i * 200, 68], [198 + i * 200, 68]]} on={s(i + 2)} />)}
      <Wire pts={[[480, 136], [480, 166]]} on={s(3)} />
      <Panel x={0} y={168} w={560} h={148} on={s(3)}>
        <Tag x={36} y={14} w={200} align="left">Values Over Time</Tag>
        <Axes x={24} y={20} w={512} h={108} />
        <Scroll x={27} y={38} w={506} h={84} pts={wave(506, 80)} live={live} width={4} />
      </Panel>
      {live && [R01, R01b, R01c].map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T01-B: 5 minutes, 1 minute, and what needs the agent */
const S5 = K.ride('t01b5', [[158, 55], [396, 55]], 0, 1.8, 2.4)
const S1 = [0, 1, 2, 3, 4].map((i) => K.ride(`t01b1${i}`, [[158, 121], [396, 121]], i * 0.46, i * 0.46 + 0.5, 2.4))
const SA = [K.ride('t01ba', [[206, 261], [256, 261]], 0, 0.7, 2.2), K.ride('t01bc', [[332, 261], [460, 261]], 0.8, 1.9, 2.2)]
const T01B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={174} on={s(1)}>
        <Node dk="t01b-ec21" x={58} y={76} size={72} mark={ec2} label="EC2" />
        <Node dk="t01b-cloudwatch1" x={502} y={76} size={72} mark={cw} label="CloudWatch" ts={14} />
        {[['5 Minutes', 5, 10], ['1 Minute', 22, 6]].map(([n, k, r], i) => (
          <div key={i}>
            <Tag x={150} y={18 + i * 66} w={252} align="left">{n}</Tag>
            <div data-k={`t01b-samples${i + 1}`} style={{ ...box(146, 40 + i * 66, 260, 30), borderRadius: 15, background: '#EDF3FF', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 14px' }}>
              {Array.from({ length: k as number }, (_, j) => <i key={j} style={{ width: r as number, height: r as number, borderRadius: 9, background: BLUE }} />)}
            </div>
          </div>
        ))}
        <Wire pts={[[94, 55], [144, 55]]} head={0} /><Wire pts={[[94, 98], [120, 98], [120, 121], [144, 121]]} head={0} />
        <Wire pts={[[408, 55], [464, 55]]} /><Wire pts={[[408, 121], [434, 121], [434, 98], [464, 98]]} />
      </Panel>
      <Panel x={0} y={192} w={560} h={166} on={s(2)}>
        <Tray x={16} y={16} w={190} h={134} />
        <Node dk="t01b-memory1" x={62} y={69} size={58} icon="chip" label="Memory" w={90} />
        <Node dk="t01b-disk1" x={158} y={69} size={58} icon="disk" label="Disk Space" w={96} d={0.4} />
        <Wire pts={[[206, 69], [258, 69]]} on={s(2)} />
        <Node dk="t01b-agent1" x={296} y={69} size={68} icon="bot" label="CloudWatch Agent" w={150} />
        <Wire pts={[[334, 69], [462, 69]]} on={s(2)} />
        <Node dk="t01b-cloudwatch2" x={502} y={69} size={72} mark={cw} label="CloudWatch" ts={14} />
      </Panel>
      {live && <Over z={3}><Token cls={S5} tone={ORANGE} />{S1.map((c) => <Token key={c} cls={c} tone={ORANGE} size={7} />)}{SA.map((c) => <Token key={c} cls={c} tone={ORANGE} />)}</Over>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- a dial with a needle (Session 28) */
const NEEDLE = loop('needle', 2.4, '0%,100% { transform: rotate(-52deg) } 35% { transform: rotate(6deg) } 60% { transform: rotate(-18deg) } 80% { transform: rotate(28deg) }')
function Dial({ x, y, r, live, dk }: { x: number; y: number; r: number; live: boolean; dk?: string }) {
  const arc = (a: number, b: number, q: number) => {
    const P = (t: number) => [r + Math.sin(t) * q, r - Math.cos(t) * q]
    const [ax, ay] = P(a), [bx, by] = P(b)
    return `M ${ax} ${ay} A ${q} ${q} 0 ${b - a > Math.PI ? 1 : 0} 1 ${bx} ${by}`
  }
  return (
    <div data-k={dk} style={{ ...box(x - r, y - r, 2 * r, 2 * r), zIndex: 4 }}>
      <svg width={2 * r} height={2 * r} style={{ position: 'absolute', inset: 0 }}>
        <circle cx={r} cy={r} r={r - 1} fill="#FFFFFF" stroke="#C9D7F5" strokeWidth={2} />
        <path d={arc(-2.2, 1.2, r * 0.74)} fill="none" stroke={BLUE} strokeWidth={r * 0.14} strokeLinecap="round" />
        <path d={arc(1.35, 2.2, r * 0.74)} fill="none" stroke={ORANGE} strokeWidth={r * 0.14} strokeLinecap="round" />
      </svg>
      <span className={live ? NEEDLE : undefined} style={{ ...box(r - 2, r * 0.4, 4, r * 0.6), transformOrigin: '50% 100%', transform: 'rotate(-18deg)', borderRadius: 9, background: NAVY }} />
      <span style={{ ...box(r - r * 0.14, r - r * 0.14, r * 0.28, r * 0.28), borderRadius: 99, background: NAVY }} />
    </div>
  )
}

/* ---------------------------------------------------------------- T02: a dashboard and its three widgets */
const T02: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Full w={572} h={370}>
      <Win dk="t02-dashboard1" x={0} y={0} w={572} h={370} mark={cw} name="CloudWatch Dashboard" on={s(1)}>
        <Widget x={20} y={64} w={312} h={184} on={s(2)} dk="t02-cpu1">
          <Tag x={16} y={14} w={200} size={16} align="left">CPU</Tag>
          <Axes x={18} y={44} w={276} h={122} />
          <Scroll x={21} y={58} w={270} h={100} pts={wave(270, 98)} live={live} width={4} />
        </Widget>
        <Widget x={348} y={64} w={204} h={84} on={s(2)} dk="t02-requests1">
          <Tag x={16} y={12} w={172} size={16} align="left">Request Count</Tag>
          <div data-k="t02-number1" style={{ ...tag(30, BLUE), ...box(16, 38, 172, 36), textAlign: 'left' }}>1,204</div>
        </Widget>
        <Widget x={348} y={164} w={204} h={84} on={s(2)} dk="t02-errors1">
          <Tag x={16} y={32} w={110} size={16} align="left">Error Count</Tag>
          <Dial dk="t02-gauge1" x={158} y={42} r={32} live={live} />
        </Widget>
        <Widget x={20} y={264} w={532} h={86} on={s(3)} dk="t02-picker1" tint="#EDF3FF">
          <Field x={14} y={18} w={150} name="Namespace" value="AWS/EC2" mono dk="t02-namespace1" />
          <Field x={191} y={18} w={150} name="Dimension" value="InstanceId" mono dk="t02-dimension1" />
          <Field x={368} y={18} w={150} name="Name" value="CPUUtilization" mono dk="t02-name1" />
          {[166, 343].map((x) => <Wire key={x} pts={[[x, 43], [x + 23, 43]]} head={8} on={s(3)} />)}
        </Widget>
      </Win>
    </Full>
  )
}

/* ---------------------------------------------------------------- T02-B: the control bar, and two Regions on one dashboard */
const R02 = [K.ride('t02a', [[140, 290], [140, 236]], 0, 1, 1.6), K.ride('t02b', [[420, 290], [420, 236]], 0.5, 1.5, 1.6)]
const SAVE = loop('save', 2.4, '0%,60%,100% { transform: scale(1) } 72% { transform: scale(0.93) } 84% { transform: scale(1.04) }')
const T02B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Win dk="t02b-dashboard1" x={0} y={0} w={560} h={234} mark={cw} name="CloudWatch Dashboard" on={s(1)}>
        <Field x={18} y={60} w={122} name="Statistic" value="Average" dk="t02b-statistic1" />
        <Field x={152} y={60} w={122} name="Period" value="5 Minutes" dk="t02b-period1" />
        <Field x={286} y={60} w={142} name="Time Range" dk="t02b-range1">
          <span style={{ ...box(12, 32, 118, 6), borderRadius: 9, background: SOFT }} /><span style={{ ...box(52, 32, 66, 6), borderRadius: 9, background: BLUE }} />
          {[52, 118].map((x) => <i key={x} style={{ ...box(x - 6, 29, 12, 12), borderRadius: 9, background: '#FFFFFF', boxShadow: `0 0 0 2.5px ${BLUE}` }} />)}
        </Field>
        <div className={live ? SAVE : undefined} style={{ ...box(440, 60, 102, 50), zIndex: 4 }}><div data-k="t02b-save1" style={{ height: 50, borderRadius: 11, background: `linear-gradient(180deg,#5B8CFF,${BLUE})`, display: 'grid', placeItems: 'center', boxShadow: '0 10px 18px -12px rgba(20,54,160,0.9)' }}><span style={tag(17, '#FFFFFF')}>Save</span></div></div>
        <Widget x={18} y={124} w={524} h={94} dk="t02b-graph1">
          <Scroll x={8} y={12} w={508} h={68} pts={wave(508, 66)} live={live} width={4} />
          <Show on={s(2)}><Scroll x={8} y={14} w={508} h={68} pts={wave(508, 66, true)} live={live} width={4} color={TEAL} /></Show>
        </Widget>
      </Win>
      {[[140, BLUE], [420, TEAL]].map(([x, c], i) => (
        <div key={i}>
          <Wire pts={[[x as number, 290], [x as number, 236]]} color={c as string} on={s(2)} />
          <Node dk={`t02b-region${i + 1}`} x={(x as number) - 0} y={322} size={58} mark={region} side label="Region" ts={17} on={s(2)} />
        </div>
      ))}
      {live && <><Token cls={R02[0]} /><Token cls={R02[1]} tone={TEAL} /></>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T03: the alarm form */
const G3: Pt[] = [[20, 118], [56, 96], [92, 108], [128, 82], [160, 88], [196, 46], [236, 34], [276, 40], [300, 30]]
const T03: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 800)
  return (
    <Full w={560} h={350}>
      <Win dk="t03-alarm1" x={0} y={0} w={560} h={350} mark={alarm} name="CloudWatch Alarm">
        <Field x={20} y={62} w={184} h={52} name="Metric" value="CPUUtilization" mono on={s(1)} dk="t03-metric1" />
        <Field x={218} y={62} w={154} h={52} name="Statistic" value="Average" on={s(1)} dk="t03-statistic1" />
        <Field x={386} y={62} w={154} h={52} name="Period" value="5 Minutes" on={s(1)} dk="t03-period1" />
        <Widget x={20} y={128} w={352} h={202} on={s(2)} dk="t03-condition1">
          <Tag x={16} y={14} w={240} size={16} align="left">CPU Greater Than 80%</Tag>
          <div style={{ position: 'absolute', left: 16, top: 48 }}>
            <Axes x={0} y={0} w={320} h={136} />
            <Curve straight dash="8 7" pts={[[2, 62], [318, 62]]} color={RED} width={2.5} on={s(2)} />
            <Curve pts={G3} on={s(2)} fillTo={136} />
            {[[236, 34], [276, 40], [300, 30]].map(([x, y], i) => <Dot key={i} x={x} y={y} r={6} color={ORANGE} on={s(2)} delay={400 + i * 120} />)}
            <Tag x={6} y={40} w={50} size={14} align="left">80%</Tag>
          </div>
        </Widget>
        <Widget x={386} y={128} w={154} h={202} on={s(3)} dk="t03-evaluation1">
          <Tag x={8} y={14} w={138} size={15}>Evaluation Periods</Tag>
          {[0, 1, 2].map((i) => (
            <div key={i} data-k={`t03-breach${i + 1}`} style={{ ...box(22, 46 + i * 49, 110, 40), borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: c < 0 || c >= i ? '#FFF1E6' : '#EDF3FF', boxShadow: `inset 0 0 0 2px ${c < 0 || c >= i ? ORANGE : '#C9D7F5'}`, transition: `all 320ms ${EASE}` }}>
              <Ico3D name="clock" size={22} loop="none" /><span style={tag(14)}>Breach</span>
            </div>
          ))}
        </Widget>
      </Win>
    </Full>
  )
}

/* ---------------------------------------------------------------- T03-B: the action, and the three states */
const X3 = [54, 167, 280, 393, 506]
const R3 = X3.slice(0, 4).map((x, i) => K.ride(`t03${i}`, [[x + 32, 74], [X3[i + 1] - 32, 74]], i * 0.55, i * 0.55 + 0.5, 2.4))
const T03B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 830)
  const n: [string, Ico3DName, string][] = [[ec2, 'cpu', 'EC2 CPU'], [alarm, 'bell', 'Alarm'], [sns, 'bell', 'SNS Topic'], ['', 'mail', 'Email'], ['', 'user', 'Engineer']]
  const st: [Ico3DName, string, string][] = [['check', 'OK', '#22A95B'], ['alert', 'ALARM', RED], ['hourglass', 'INSUFFICIENT_DATA', '#7389BD']]
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={160} on={s(1)}>
        {n.map(([m, ic, l], i) => <Node key={l} dk={`t03b-step${i + 1}`} x={X3[i]} y={74} size={60} mark={m || undefined} icon={ic} label={l} w={104} ts={15} d={i * 0.25} lp={ic === 'mail' ? 'float' : 'bob'} />)}
        {X3.slice(0, 4).map((x, i) => <Wire key={x} pts={[[x + 33, 74], [X3[i + 1] - 32, 74]]} on={s(1)} delay={i * 120} />)}
      </Panel>
      {st.map(([ic, l, col], i) => (
        <Panel key={l} x={i * 191} y={180} w={178} h={178} on={s(2)} delay={i * 90}>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 18, boxShadow: `inset 0 0 0 3px ${col}`, opacity: c === i ? 1 : 0, transition: `opacity 320ms ${EASE}` }} />
          <Node dk={`t03b-state${i + 1}`} x={89} y={72} size={84} icon={ic} label={l} w={170} ts={15} lp={i === 1 ? 'swing' : 'bob'} />
          <span style={{ ...box(59, 150, 60, 7), borderRadius: 9, background: col }} />
        </Panel>
      ))}
      {live && <Over z={3}>{R3.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</Over>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- the lit card of a slide whose points are the visual */
function Card({ x, w, h, on, lit, children, dk }: { x: number; w: number; h: number; on: boolean; lit: boolean; children?: ReactNode; dk: string }) {
  const instant = useInstant()
  const skin: CSSProperties = { position: 'absolute', inset: 0, borderRadius: 20, background: 'linear-gradient(180deg,#FFFFFF,#F6F9FF)', transition: instant ? 'none' : `box-shadow 420ms ${EASE}`, boxShadow: lit ? `0 0 0 3px ${BLUE}, 0 18px 32px -18px rgba(45,99,251,0.75)` : '0 0 0 1.5px #D3DEF6, 0 16px 30px -20px rgba(31,64,140,0.5)' }
  return <Show on={on} style={{ ...box(x, 0, w, h), zIndex: 2 }}><div data-k={dk} style={skin} />{children}</Show>
}

/* ---------------------------------------------------------------- T04: one flow on three clouds */
const Y4 = [90, 158, 226, 294]
const R4 = [0, 1, 2].map((i) => K.ride(`t04${i}`, [[i * 378 + 50, 90], [i * 378 + 50, 294]], 0, 2.1, 2.4))
const T04: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const step: [Ico3DName, string][] = [['chart', 'Metric'], ['dashboard', 'Dashboard'], ['alert', 'Alert'], ['bell', 'Notification']]
  return (
    <div style={{ position: 'relative', width: 1110, height: 336 }}>
      {((p.points as string[]) ?? []).map((n, i) => (
        <Card key={n} dk={`t04-cloud${i + 1}`} x={i * 378} w={354} h={336} on={s(i + 1)} lit={lit === i + 1}>
          <div style={{ ...box(0, 0, 354, 56), borderRadius: '20px 20px 0 0', background: 'linear-gradient(180deg,#F4F8FF,#E3ECFF)', display: 'flex', alignItems: 'center', gap: 11, padding: '0 20px' }}>
            <MarkTile src={[cw, azMon, gc][i]} size={38} /><span style={tag(18)}>{n}</span>
          </div>
          {step.map(([ic, l], k) => (
            <div key={l} data-k={`t04-step${i + 1}${k + 1}`} style={{ ...box(20, Y4[k] - 24, 314, 48), borderRadius: 13, background: '#EDF3FF' }}>
              <div style={box(9, 3, 42, 42)}><Plinth size={42}><Ico3D name={ic} size={31} loop={k === 3 ? 'swing' : 'bob'} d={k * 0.3} /></Plinth></div>
              <div style={{ ...tag(17), ...box(66, 14, 120, 22), textAlign: 'left' }}>{l}</div>
              {k === 0 && <Scroll x={206} y={6} w={94} h={36} pts={wave(94, 32, i === 1)} live={live} width={3} />}
              {k === 1 && [14, 26, 19, 32, 24].map((h, j) => <span key={j} style={{ ...box(210 + j * 18, 40 - h, 12, h), borderRadius: 4, background: j === 3 ? BLUE : '#8FB2FF' }} />)}
              {k === 2 && <div style={{ position: 'absolute', left: 206, top: 6 }}><Curve straight dash="5 5" pts={[[0, 14], [94, 14]]} color={RED} width={2} /><Curve pts={[[0, 32], [28, 24], [52, 28], [74, 8], [94, 4]]} width={3} /></div>}
              {k === 3 && <Lines x={210} y={13} gap={13} h={7} ws={[86, 58]} color="#A9C2F7" />}
            </div>
          ))}
          {[0, 1, 2].map((k) => <Wire key={k} pts={[[50, Y4[k] + 25], [50, Y4[k + 1] - 24]]} head={9} on={s(i + 1)} />)}
        </Card>
      ))}
      {live && <Over z={1}>{R4.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</Over>}
    </div>
  )
}

/* ---------------------------------------------------------------- T06: dots, windows, one value a window */
const V6 = [[0.2, 0.34, 0.28, 0.46, 0.38], [0.5, 0.9, 0.42, 0.56, 0.48], [0.62, 0.7, 0.58, 0.78, 0.72]]
/** the bar of each window: its average, its sum (five values stacked, so the tallest), its maximum */
const STAT = [0.33, 1, 0.78]
const T06: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 830)
  const X = (i: number) => 24 + i * 174
  return (
    <Frame w={560} h={336}>
      <Panel x={0} y={0} w={560} h={166} on={s(1)}>
        {V6.map((v, i) => (
          <div key={i}>
            <Show on={s(2)} delay={i * 80} style={{ ...box(X(i), 16, 164, 108), zIndex: 2 }}><div data-k={`t06-period${i + 1}`} style={{ height: 108, borderRadius: 12, background: '#E4EDFF' }} /></Show>
            {v.map((q, j) => <Dot key={j} dk={i === 1 && j === 1 ? 't06-point1' : undefined} x={X(i) + 18 + j * 32} y={116 - q * 92} r={i === 1 && j === 1 ? 8 : 6} color={i === 1 && j === 1 ? ORANGE : BLUE} on={s(1)} delay={(i * 5 + j) * 30} />)}
            <Tag x={X(i)} y={134} w={164} size={15} on={s(2)}>5 Minutes</Tag>
          </div>
        ))}
        <Tag x={X(1) + 66} y={24} w={90} size={14} align="left">Data Point</Tag>
      </Panel>
      {[0, 1, 2].map((i) => <Wire key={i} pts={[[X(i) + 82, 166], [X(i) + 82, 196]]} on={s(3)} />)}
      <Panel x={0} y={198} w={560} h={138} on={s(3)}>
        {STAT.map((q, i) => (
          <div key={i} data-k={`t06-value${i + 1}`} style={{ ...box(X(i) + 52, 16 + 74 * (1 - q), 60, 74 * q), borderRadius: '9px 9px 3px 3px', overflow: 'hidden', background: i === 1 ? 'transparent' : `linear-gradient(180deg,#7CA4FF,${BLUE})` }}>
            {i === 1 && [0, 1, 2, 3, 4].map((j) => <span key={j} style={{ ...box(0, j * 15, 60, 13), borderRadius: 3, background: ['#8FB2FF', '#7CA4FF', '#6594FF', '#4B7EFD', BLUE][j] }} />)}
          </div>
        ))}
        {['Average', 'Sum', 'Maximum'].map((n, i) => <Pill key={n} dk={`t06-statistic${i + 1}`} x={X(i) + 24} y={98} w={116} h={30} label={n} lit={c === i} ts={15} />)}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T06-B: p99, and what an average hides */
const M6 = [0.22, 0.26, 0.24, 0.84, 0.28, 0.25, 0.3, 0.27, 0.92, 0.29, 0.26, 0.24, 0.28]
const T06B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const pts: Pt[] = M6.map((v, i) => [24 + i * 18.5, 184 - v * 130])
  const avg = plot(8, 24, 54, 222, 130, (t) => 0.32 + 0.03 * Math.sin(t * 6))
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={132} on={s(1)}>
        {Array.from({ length: 50 }, (_, i) => { const h = 12 + 34 * Math.pow(i / 49, 1.1) + (i === 49 ? 44 : 0); return <span key={i} style={{ ...box(24 + i * 10.3, 104 - h, 7.5, h), borderRadius: 3, background: i === 49 ? ORANGE : '#6E9BFF' }} /> })}
        <Curve straight dash="6 6" pts={[[525, 14], [525, 106]]} color={NAVY} width={2.5} on={s(1)} />
        <Tag x={462} y={12} w={54} size={16} align="right">p99</Tag>
        <Curve straight pts={[[24, 112], [538, 112]]} color="#9DB0D6" width={2.5} on={s(1)} />
        <Tag x={24} y={24} w={260} size={15} align="left">99% Of Data Points</Tag>
      </Panel>
      {['Average', 'Maximum'].map((n, i) => (
        <Panel key={n} x={i * 290} y={150} w={270} h={208} on={s(2)}>
          <Tag x={24} y={14} w={200} size={16} align="left">{n}</Tag>
          <Axes x={20} y={42} w={230} h={146} />
          {i === 0 ? <Curve pts={avg} on={s(2)} width={4.5} /> : <Curve straight pts={pts} on={s(2)} width={4} />}
          {i === 1 && [3, 8].map((j) => <span key={j} className={live ? PULSE : undefined} style={{ ...box(pts[j][0] - 8, pts[j][1] - 8, 16, 16), zIndex: 6 }}><Dot dk={`t06b-spike${j}`} x={8} y={8} r={7} color={ORANGE} on={s(2)} delay={500} /></span>)}
          {i === 1 && <Tag x={150} y={14} w={100} size={14} align="right" color="#5B6C9E">Short Spikes</Tag>}
        </Panel>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T07: the four golden signals */
const TAKE = loop('take', 2.4, '0% { transform: scaleX(0.05) } 70%,88% { transform: scaleX(1) } 100% { transform: scaleX(0.05) }')
const FILL = loop('fill', 2.4, '0%,100% { transform: scaleY(0.45) } 60%,75% { transform: scaleY(0.94) }')
const R7 = [0, 1, 2, 3, 4, 5].map((i) => K.ride(`t07${i}`, [[16, 28 + (i % 3) * 35], [146, 28 + (i % 3) * 35]], i * 0.36, i * 0.36 + 0.8, 2.4))
const T07: Fig = (p) => {
  const { s, lit, live } = useBuild(p)
  const list = (k: string) => (p[k] as string[]) ?? []
  const ic: Ico3DName[] = ['stopwatch', 'users', 'warn', 'cpu']
  const pic = [
    <>
      <span style={{ ...box(20, 74, 186, 22), borderRadius: 11, background: '#D6E2FC' }} />
      <span data-k="t07-latency1" className={live ? TAKE : undefined} style={{ ...box(20, 74, 186, 22), borderRadius: 11, transformOrigin: '0 50%', background: `linear-gradient(180deg,#6E9BFF,${BLUE})` }} />
      <div style={box(20, 20, 42, 42)}><Ico3D name="webpage" size={42} loop="none" /></div><div style={box(164, 20, 42, 42)}><Ico3D name="check" size={40} loop="none" /></div>
      <Lines x={74} y={38} ws={[78]} h={6} color="#A9C2F7" />
    </>,
    <>
      {[0, 1, 2].map((r) => <span key={r} style={{ ...box(16, 26 + r * 35, 140, 4), borderRadius: 9, background: '#C9D9FB' }} />)}
      {!live && [0, 1, 2].flatMap((r) => [30, 74, 118].map((x) => <i key={`${r}${x}`} style={{ ...box(x + r * 8, 23 + r * 35, 10, 10), borderRadius: 9, background: BLUE }} />))}
      {live && R7.map((c, i) => <Token key={c} cls={c} tone={i % 4 === 3 ? ORANGE : BLUE} />)}
      <div style={box(162, 34, 54, 54)}><Ico3D name="server" size={54} loop="none" /></div>
    </>,
    <>{Array.from({ length: 15 }, (_, i) => { const b = [3, 8, 11].includes(i); return <span key={i} className={b && live ? BLINK : undefined} style={{ ...box(24 + (i % 5) * 37, 14 + Math.floor(i / 5) * 35, 30, 28), borderRadius: 8, display: 'grid', placeItems: 'center', background: b ? '#FFE1E2' : '#C9DAFF', boxShadow: b ? `inset 0 0 0 2px ${RED}` : 'none' }}>{b && <svg width={12} height={12}><path d="M2 2 L10 10 M10 2 L2 10" stroke={RED} strokeWidth={2.6} strokeLinecap="round" /></svg>}</span> })}</>,
    <>
      <div style={{ ...box(74, 12, 78, 98), borderRadius: 16, background: '#FFFFFF', boxShadow: 'inset 0 0 0 3px #A9C2F7', overflow: 'hidden' }}>
        <span data-k="t07-level1" className={live ? FILL : undefined} style={{ ...box(6, 6, 66, 86), borderRadius: 11, transformOrigin: '50% 100%', transform: 'scaleY(0.82)', background: `linear-gradient(180deg,${ORANGE},#6E9BFF 45%,${BLUE})` }} />
      </div>
      {[0, 1, 2, 3].map((i) => <span key={i} style={{ ...box(158, 24 + i * 24, i % 2 ? 10 : 18, 4), borderRadius: 9, background: '#A9C2F7' }} />)}
    </>,
  ]
  return (
    <div style={{ position: 'relative', width: 1110, height: 324 }}>
      {list('points').map((n, i) => (
        <Card key={n} dk={`t07-signal${i + 1}`} x={i * 284} w={258} h={324} on={s(i + 1)} lit={lit === i + 1}>
          <div data-k={`t07-picture${i + 1}`} style={{ ...box(16, 16, 226, 122), borderRadius: 14, background: '#EDF3FF', overflow: 'hidden' }}>{pic[i]}</div>
          <div style={{ ...box(16, 150, 226, 44), display: 'flex', alignItems: 'center', gap: 11 }}><Plinth size={42}><Ico3D name={ic[i]} size={31} loop="bob" d={i * 0.3} /></Plinth><span style={tag(21)}>{n}</span></div>
          <div style={{ ...tag(16), fontWeight: 500, ...box(16, 204, 230, 22), textAlign: 'left' }}>{list('what')[i]}</div>
          <span style={{ ...box(16, 236, 226, 1.5), background: '#D3DEF6' }} />
          <div style={{ ...tag(14, BLUE), ...box(16, 246, 230, 18), textAlign: 'left' }}>{list('aws')[i]}</div>
          <div style={{ ...box(16, 271, 36, 36) }}><MarkTile src={i === 3 ? ec2 : alb} size={36} /></div>
          <div style={{ ...tag(15, '#5B6C9E'), ...box(62, 280, 180, 18), textAlign: 'left' }}>{list('of')[i].replace(/^l/, 'L').replace(' b', ' B')}</div>
        </Card>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- T09: twenty small widgets beside a few grouped rows */
const MESS = ['#6E9BFF', '#FFB27D', '#7FD1C4', '#B9A7F5', '#FF9DA0']
const T09: Fig = (p) => {
  const { s, live } = useBuild(p)
  const mini = (i: number) => {
    const c = MESS[(i * 3) % 5]
    if (i % 4 === 0) return [16, 26, 12, 22].map((h, j) => <span key={j} style={{ ...box(8 + j * 11, 38 - h, 8, h), borderRadius: 2, background: c }} />)
    if (i % 4 === 1) return <Curve pts={plot(6, 6, 8, 42, 28, (t) => 0.5 + 0.5 * noise(i * 7 + Math.round(t * 5)))} color={c} width={2.2} />
    if (i % 4 === 2) return <span style={{ ...box(14, 8, 28, 28), borderRadius: 99, background: `conic-gradient(${c} 0 62%, #E3EBFB 62% 100%)` }} />
    return <Lines x={8} y={10} gap={9} h={5} ws={[38, 26, 34]} color={c} />
  }
  return (
    <Frame w={560} h={358}>
      <Win dk="t09-cluttered1" x={0} y={0} w={270} h={312} on={s(1)} bar={36}>
        {Array.from({ length: 20 }, (_, i) => (
          <div key={i} className={live && i % 6 === 1 ? BLINK : undefined} style={{ ...box(12 + (i % 4) * 62, 46 + Math.floor(i / 4) * 52, 58, 47), borderRadius: 7, background: '#F7FAFF', boxShadow: 'inset 0 0 0 1px #DCE6FA', zIndex: 3 }}>{mini(i)}</div>
        ))}
      </Win>
      <Win dk="t09-clean1" x={290} y={0} w={270} h={312} on={s(1)} bar={36}>
        <Show on={s(3)} style={{ ...box(14, 4, 130, 28), zIndex: 5 }}><div data-k="t09-range1" style={{ height: 28, borderRadius: 9, background: '#FFFFFF', boxShadow: `inset 0 0 0 1.5px ${BLUE}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}><Ico3D name="clock" size={18} loop="spin" t={2.4} /><span style={tag(14)}>Time Range</span></div></Show>
        {[0, 1].map((i) => (
          <Widget key={i} x={14 + i * 125} y={48} w={117} h={96} dk={`t09-key${i + 1}`} tint="#E9F0FF">
            <div style={box(10, 9, 26, 26)}><Ico3D name={i ? 'gauge' : 'heartbeat'} size={26} loop="beat" /></div>
            <Lines x={44} y={18} ws={[54]} />
            <Scroll x={6} y={42} w={105} h={46} pts={wave(105, 42, !!i)} live={live} width={3.2} />
          </Widget>
        ))}
        {(['Service', 'Layer'] as const).map((g, r) => (
          <Show key={g} on={s(2)} style={{ ...box(14, 154 + r * 74, 242, 68), zIndex: 3 }}>
            <div data-k={`t09-group${r + 1}`} style={{ position: 'absolute', inset: 0, borderRadius: 12, background: '#F1F5FD', boxShadow: 'inset 0 0 0 1.5px #D3DEF6' }} />
            <Tag x={10} y={24} w={62} size={14} align="left">{g}</Tag>
            {[0, 1].map((i) => <div key={i} style={{ ...box(76 + i * 82, 9, 74, 50), borderRadius: 9, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1px #DCE6FA' }}>{i === r ? <Curve pts={plot(7, 8, 10, 58, 28, (t) => 0.5 + 0.4 * Math.sin(t * 8 + r))} width={2.6} /> : [14, 24, 18, 30].map((h, j) => <span key={j} style={{ ...box(12 + j * 13, 42 - h, 9, h), borderRadius: 3, background: '#6E9BFF' }} />)}</div>)}
          </Show>
        ))}
      </Win>
      {(['Cluttered', 'Clean'] as const).map((n, i) => (
        <div key={n} style={{ ...box(i * 290, 324, 270, 34), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}><Ico3D name={i ? 'check' : 'cross'} size={28} loop="none" /><span style={tag(18)}>{n}</span></div>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T09-B: title, unit, threshold line, and a variable */
const C9 = [0, 1, 2].map((k) => plot(10, 62, 108, 266, 146, (t) => 0.42 + 0.2 * Math.sin(t * (6 + k * 2) + k * 2) + 0.12 * Math.sin(t * 13 + k)))
const T09B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = Math.max(0, useCycle(3, live, 830))
  return (
    <Frame w={560} h={306}>
      <Win dk="t09b-widget1" x={0} y={0} w={352} h={306} on={s(1)} bar={48}>
        <div style={{ ...tag(18), ...box(18, 14, 220, 24), textAlign: 'left', zIndex: 4 }}>CPUUtilization</div>
        <Tag x={18} y={62} w={90} align="left">Percent</Tag>
        <Axes x={56} y={88} w={278} h={176} />
        {[0, 1, 2, 3].map((i) => <span key={i} style={{ ...box(34, 110 + i * 40, 16, 6), borderRadius: 9, background: '#C3D4F8' }} />)}
        <Curve straight dash="8 7" pts={[[58, 118], [332, 118]]} color={RED} width={2.6} on={s(1)} />
        <Tag x={220} y={96} w={110} size={15} align="right">Threshold</Tag>
        {C9.map((q, i) => <div key={i} style={{ position: 'absolute', left: 0, top: 0, opacity: i === c ? 1 : 0, transition: `opacity 380ms ${EASE}`, zIndex: 4 }}><Curve pts={q} on={s(1)} width={4} /></div>)}
        <Tag x={56} y={276} w={278} size={15}>Time</Tag>
      </Win>
      <Panel x={400} y={0} w={160} h={306} on={s(2)}>
        <div style={{ ...box(14, 14, 132, 40), borderRadius: 11, background: `linear-gradient(180deg,#5B8CFF,${BLUE})`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}><span style={tag(16, '#FFFFFF')}>Variable</span><svg width={14} height={9}><path d="M2 2 L7 7 L12 2" fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></svg></div>
        {[0, 1, 2].map((i) => (
          <div key={i} data-k={`t09b-resource${i + 1}`} style={{ ...box(14, 66 + i * 76, 132, 66), borderRadius: 12, background: c === i ? '#E4EDFF' : '#F4F7FE', boxShadow: c === i ? `inset 0 0 0 2.5px ${BLUE}` : 'inset 0 0 0 1.5px #DCE6FA', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: `all 320ms ${EASE}` }}><MarkTile src={ec2} size={42} /><span style={tag(16)}>EC2</span></div>
        ))}
      </Panel>
      <Wire pts={[[400, 153], [354, 153]]} on={s(2)} />
    </Frame>
  )
}
export const figures: Record<string, Fig> = { T01, T01B, T02, T02B, T03, T03B, T04, T06, T06B, T07, T09, T09B }
