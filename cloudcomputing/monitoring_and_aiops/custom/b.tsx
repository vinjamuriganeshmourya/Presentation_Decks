import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { EASE, ORANGE, Frame as Full, Show, Panel, Plinth, MarkTile, Wire, Junction, Token, tag, useCycle, type Pt } from '@/engine/figkit'
import { K, Frame, loop, useBuild, box, Over, Node, Tag, Curve, Axes, Dot, Lines, Win, Widget, Scroll, Pill, Area, LogRoll, ROWS, LOGC, plot, noise, BLINK, PULSE, RING, BLUE, RED, GREEN, SOFT, MONO, TEAL, NAVY, type Fig } from './kit'
import cw from '../images/aws-cloudwatch.svg'
import logs from '../images/cloudwatch-logs.svg'
import alarm from '../images/cloudwatch-alarm.svg'
import sns from '../images/aws-sns.svg'
import s3 from '../images/aws-s3.svg'
import glacier from '../images/aws-s3-glacier.svg'

/* SESSION 29, sections 3-5 (slides T10-T20). Same contract as a.tsx. */

const code = { fontFamily: MONO, fontVariantLigatures: 'none', fontSize: 14.5, lineHeight: '24px', color: '#DCE7FF', whiteSpace: 'pre' } as const

/* ---------------------------------------------------------------- T10: three sources, one stream each, one log group */
const Y10 = [86, 172, 258]
const R10 = Y10.map((y, i) => K.ride(`t10${i}`, [[76, y], [204, y]], i * 0.3, i * 0.3 + 1.3, 2.2))
const T10: Fig = (p) => {
  const { s, live } = useBuild(p)
  const src: [Ico3DName, string][] = [['server', 'Servers'], ['container', 'Containers'], ['gear', 'Services']]
  return (
    <Frame w={560} h={326}>
      {src.map(([ic, n], i) => <Node key={n} dk={`t10-source${i + 1}`} x={42} y={Y10[i]} size={56} icon={ic} label={n} w={100} ts={15} on={s(1)} d={i * 0.3} />)}
      <Panel x={190} y={0} w={370} h={326} on={s(1)}>
        <div style={box(18, 10, 36, 36)}><MarkTile src={logs} size={36} scale={0.8} /></div>
        <Tag x={66} y={18} w={200} size={18} align="left">Log Group</Tag>
      </Panel>
      {src.map(([, n], i) => (
        <Show key={n} on={s(2)} delay={i * 90} style={{ ...box(206, Y10[i] - 33, 338, 74), zIndex: 3 }}>
          <div data-k={`t10-stream${i + 1}`} style={{ position: 'absolute', inset: 0, borderRadius: 13, background: '#EDF3FF', boxShadow: 'inset 0 0 0 1.5px #D3DEF6' }} />
          <Tag x={14} y={28} w={94} size={15} align="left">Log Stream</Tag>
          <LogRoll x={112} y={9} w={214} h={56} rows={ROWS.map(([k], j) => [k, j % 4 === 2 ? '#8FB2FF' : LOGC])} live={live} gap={15} />
        </Show>
      ))}
      <Over>{Y10.map((y, i) => <Wire key={y} pts={[[74, y], [204, y]]} on={s(1)} delay={i * 80} />)}{live && R10.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</Over>
      <div style={{ ...box(110, 60, 34, 34), zIndex: 6 }}><Show on={s(1)}><Plinth size={34}><Ico3D name="bot" size={25} loop="none" /></Plinth></Show></div>
      <div style={{ ...box(110, 146, 34, 34), zIndex: 6 }}><Show on={s(1)}><Plinth size={34}><Ico3D name="bot" size={25} loop="none" /></Plinth></Show></div>
      <Tag x={92} y={104} w={70} size={14} on={s(1)}>Agent</Tag>
      <Tag x={92} y={190} w={70} size={14} on={s(1)}>Agent</Tag>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T10-B: one query over many groups, then three fields */
const SCAN = loop('scan', 2.4, '0%,100% { transform: translateX(0) } 50% { transform: translateX(376px) }')
const T10B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const f: [Ico3DName, string][] = [['gear', 'Service'], ['warn', 'Error Code'], ['tag', 'Request ID']]
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={166} on={s(1)}>
        {[0, 1, 2].map((i) => (
          <div key={i} data-k={`t10b-group${i + 1}`} style={{ ...box(18 + i * 178, 18, 168, 130), borderRadius: 13, background: '#EDF3FF', boxShadow: 'inset 0 0 0 1.5px #D3DEF6' }}>
            <div style={box(12, 11, 28, 28)}><img src={logs} alt="" style={{ width: 28, height: 28 }} /></div>
            <Tag x={48} y={16} w={110} size={15} align="left">Log Group</Tag>
            <Lines x={14} y={56} gap={17} h={8} ws={[[138, 96, 120, 70], [104, 140, 84, 126], [128, 76, 136, 98]][i]} color="#A9C2F7" />
          </div>
        ))}
        <div className={live ? SCAN : undefined} style={{ ...box(56, 62, 76, 76), zIndex: 6 }}><Ico3D name="search" size={74} loop="none" /></div>
      </Panel>
      <Panel x={0} y={184} w={560} h={174} on={s(2)}>
        {f.map(([ic, n], i) => <Pill key={n} dk={`t10b-field${i + 1}`} x={18} y={18 + i * 50} w={144} h={38} icon={ic} label={n} ts={15} />)}
        {[37, 87, 137].map((y, i) => <Wire key={y} pts={y === 87 ? [[162, 87], [240, 87]] : [[162, y], [196, y], [196, 87]]} head={y === 87 ? 10 : 0} on={s(2)} delay={i * 60} />)}
        <Junction x={196} y={87} on={s(2)} />
        <div data-k="t10b-filter1" style={box(242, 57, 60, 60)}><Plinth size={60}><Ico3D name="filter" size={45} loop="pulse" /></Plinth></div>
        <Wire pts={[[304, 87], [354, 87]]} on={s(2)} />
        <div data-k="t10b-matches1" style={{ ...box(356, 18, 186, 138), borderRadius: 13, background: '#17254D' }}>
          {[0.8, 0.55, 0.9, 0.62, 0.74, 0.48].map((k, i) => { const hot = i === 1 || i === 4; return <span key={i} className={hot && live ? BLINK : undefined} style={{ ...box(16, 17 + i * 19, 154 * k, 9), borderRadius: 9, background: hot ? ORANGE : '#46609F', opacity: hot ? 1 : 0.6 }} /> })}
        </div>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T11: a Logs Insights screen */
const R11 = K.ride('t11', [[404, 262], [440, 262]], 0.4, 1.2, 1.9)
const T11: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 830)
  const row: [string, string, number][] = [['10:15', '500', 12], ['10:20', '503', 7], ['10:25', '500', 4]]
  const cols: [number, string][] = [[16, 'timestamp'], [140, 'errorCode'], [262, 'count']]
  return (
    <Full w={568} h={346}>
      <Win dk="t11-insights1" x={0} y={0} w={568} h={346} mark={logs} name="Logs Insights">
        <Show on={s(4)} style={{ ...box(20, 56, 528, 36), zIndex: 4 }}>
          {[0, 1, 2].map((i) => <div key={i} data-k={`t11-group${i + 1}`} style={{ ...box(i * 180, 0, 168, 36), borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, background: i < 2 ? '#E4EDFF' : '#F6F8FD', boxShadow: `inset 0 0 0 ${i < 2 ? `2px ${BLUE}` : '1.5px #DCE6FA'}`, opacity: i < 2 ? 1 : 0.6 }}><span style={{ width: 17, height: 17, borderRadius: 5, display: 'grid', placeItems: 'center', background: i < 2 ? BLUE : '#FFFFFF', boxShadow: i < 2 ? 'none' : 'inset 0 0 0 1.5px #A9BBE0' }}>{i < 2 && <svg width={11} height={9}><path d="M1.5 4.5 L4.5 7.5 L9.5 1.5" fill="none" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" /></svg>}</span><span style={tag(15)}>Log Group</span></div>)}
        </Show>
        <Show on={s(2)} style={{ ...box(20, 104, 528, 72), zIndex: 4 }}>
          <div data-k="t11-query1" style={{ height: 72, borderRadius: 12, background: '#17254D', padding: '12px 18px' }}><span style={code}>{'filter @message like /ERROR/\n| '}<b style={{ color: '#FFFFFF', background: BLUE, borderRadius: 6, padding: '2px 6px', fontWeight: 500 }}>stats count() by bin(5m)</b>, errorCode</span></div>
        </Show>
        <Show on={s(1)} style={{ ...box(20, 190, 382, 138), zIndex: 4 }}>
          <div data-k="t11-results1" style={{ position: 'absolute', inset: 0, borderRadius: 12, background: '#F7FAFF', boxShadow: 'inset 0 0 0 1.5px #DCE6FA', overflow: 'hidden' }}><div style={{ height: 36, background: '#E4EDFF' }} /></div>
          {cols.map(([x, n]) => <div key={n} style={{ ...tag(15, BLUE), ...box(x, 9, 110, 20), textAlign: 'left' }}>{n}</div>)}
          {row.map(([t, e, k], i) => (
            <div key={t} data-k={`t11-row${i + 1}`} style={{ ...box(6, 38 + i * 32, 370, 30), borderRadius: 8, background: c === i ? '#E4EDFF' : 'transparent', transition: `background 300ms ${EASE}` }}>
              <span style={{ ...code, position: 'absolute', left: 10, top: 3, color: NAVY }}>{t}</span><span style={{ ...code, position: 'absolute', left: 134, top: 3, color: NAVY }}>{e}</span>
              <span style={{ ...code, position: 'absolute', left: 256, top: 3, color: NAVY }}>{k}</span><span style={{ ...box(286, 11, k * 6, 9), borderRadius: 9, background: BLUE }} />
            </div>
          ))}
        </Show>
        <Over><Wire pts={[[404, 262], [440, 262]]} on={s(3)} />{live && <Token cls={R11} tone={ORANGE} />}</Over>
        <Node dk="t11-dashboard1" x={496} y={250} size={84} icon="dashboard" label="Dashboard" ts={15} w={104} on={s(3)} />
      </Win>
    </Full>
  )
}

/* ---------------------------------------------------------------- T12: how long, and where the logs go next */
const THUMB = loop('thumb', 2.4, '0%,100% { transform: translateX(0) } 50% { transform: translateX(300px) }')
const X12 = [176, 330, 484]
const R12 = K.ride('t12', [[210, 212], [296, 212], [364, 212], [450, 212]], 0, 2, 2.4)
const T12: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={138} on={s(1)}>
        <Node dk="t12-policy1" x={76} y={52} size={62} mark={logs} label="Retention Policy" w={140} ts={14} />
        <span style={{ ...box(186, 48, 340, 10), borderRadius: 9, background: `linear-gradient(90deg,#BCD1FF,${BLUE})` }} />
        <span data-k="t12-setting1" className={live ? THUMB : undefined} style={{ ...box(190, 38, 30, 30), borderRadius: 99, background: '#FFFFFF', boxShadow: `0 0 0 4px ${BLUE}, 0 8px 14px -6px rgba(20,54,160,0.8)`, zIndex: 5 }} />
        <Tag x={186} y={84} w={100} size={16} align="left">One Day</Tag>
        <Tag x={426} y={84} w={100} size={16} align="right">Indefinite</Tag>
      </Panel>
      <Panel x={0} y={156} w={560} h={202} on={s(2)}>
        {([[logs, 'CloudWatch Logs'], [s3, 'S3'], [glacier, 'Glacier']] as const).map(([m, n], i) => <Node key={n} dk={`t12-store${i + 1}`} x={X12[i]} y={50} size={62} mark={m} label={n} w={140} ts={15} />)}
        {[0, 1].map((i) => <Wire key={i} pts={[[X12[i] + 35, 50], [X12[i + 1] - 34, 50]]} on={s(2)} />)}
        <Node dk="t12-cost1" x={52} y={144} size={50} icon="coin" label="Cost" w={80} ts={15} lp="spin" />
        {[70, 40, 16].map((h, i) => <span key={i} data-k={`t12-spend${i + 1}`} style={{ ...box(X12[i] - 50, 184 - h, 100, h), borderRadius: '9px 9px 3px 3px', background: ['linear-gradient(180deg,#FFB27D,#FF8A3D)', 'linear-gradient(180deg,#7CA4FF,#2D63FB)', 'linear-gradient(180deg,#BCD1FF,#8FB2FF)'][i] }} />)}
      </Panel>
      {live && <Over z={3}><Token cls={R12} tone={ORANGE} /></Over>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T12-B: volume makes the cost; an audit trail stays longer */
const R12B = [K.ride('t12b0', [[210, 74], [250, 74]], 0, 0.8, 2.2), ...[0, 1, 2, 3].map((i) => K.ride(`t12b${i + 1}`, [[210, 160], [250, 160]], i * 0.5, i * 0.5 + 0.6, 2.2))]
const KEEP = loop('keep', 2.4, '0%,100% { transform: scaleX(0.96) } 50% { transform: scaleX(1) }')
const T12B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const lane = (y: number, n: number, coins: number, i: number) => (
    <div key={i}>
      <div data-k={`t12b-volume${i}`} style={{ ...box(22, y - 36, 182, 72), borderRadius: 12, background: '#17254D' }}>{Array.from({ length: n }, (_, j) => <span key={j} style={{ ...box(14 + (j % 2) * 80, 14 + Math.floor(j / 2) * 12.5 + (n === 2 ? 18 : 0), [68, 52, 60, 70, 48, 64, 58, 66][j], 7), borderRadius: 9, background: n > 4 && j % 3 === 1 ? '#8FB2FF' : LOGC }} />)}</div>
      <Wire pts={[[206, y], [252, y]]} on={s(1)} width={n > 4 ? 5 : 2.6} head={n > 4 ? 15 : 10} />
      <div style={box(256, y - 30, 60, 60)}><MarkTile src={logs} size={60} scale={0.78} /></div>
      <Wire pts={[[320, y], [364, y]]} on={s(1)} width={n > 4 ? 5 : 2.6} head={n > 4 ? 15 : 10} />
      <div data-k={`t12b-cost${i}`} style={{ ...box(372, y - 26, 176, 52), display: 'flex', alignItems: 'center' }}>{Array.from({ length: coins }, (_, j) => <span key={j} style={{ marginLeft: j ? -14 : 0 }}><Ico3D name="coin" size={52} loop={live ? 'bob' : 'none'} d={j * 0.2} /></span>)}</div>
    </div>
  )
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={216} on={s(1)}>
        <Tag x={22} y={14} w={182} size={16}>Log Volume</Tag><Tag x={236} y={14} w={100} size={16}>Ingestion</Tag><Tag x={372} y={14} w={150} size={16} align="left">Cost</Tag>
        {lane(74, 2, 1, 1)}
        {lane(160, 8, 4, 2)}
      </Panel>
      <Panel x={0} y={234} w={560} h={124} on={s(2)}>
        <Node dk="t12b-compliance1" x={70} y={48} size={60} icon="certificate" label="Compliance" w={120} ts={15} />
        <Tag x={150} y={14} w={160} size={15} align="left">Retention</Tag>
        <span style={{ ...box(150, 36, 130, 16), borderRadius: 9, background: '#A9C2F7' }} />
        <Tag x={150} y={64} w={160} size={15} align="left">Audit Trail</Tag>
        <span data-k="t12b-audit1" className={live ? KEEP : undefined} style={{ ...box(150, 86, 330, 16), borderRadius: 9, transformOrigin: '0 50%', background: `linear-gradient(90deg,#6E9BFF,${BLUE})` }} />
        <div style={box(494, 68, 46, 46)}><Ico3D name="lock" size={44} loop="none" /></div>
      </Panel>
      {live && <Over z={3}><Token cls={R12B[0]} tone={ORANGE} />{R12B.slice(1).map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</Over>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T13: the line crosses, the periods decide */
const D13: Pt[] = [[62, 196], [135, 168], [208, 178], [281, 104], [354, 74], [427, 88]]
const T13: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={256} on>
        {D13.map(([x], i) => <Show key={x} on={s(2)} delay={i * 60} style={{ ...box(x - 33, 20, 66, 212), zIndex: 1 }}><div data-k={`t13-period${i + 1}`} style={{ height: 212, borderRadius: 11, background: i > 2 ? '#FFF1E6' : '#EDF3FF' }} /></Show>)}
      </Panel>
      <Over>
        <Axes x={22} y={18} w={446} h={216} />
        <Curve straight dash="9 8" pts={[[24, 134], [466, 134]]} color={RED} width={3} on={s(1)} />
        <Tag x={34} y={110} w={170} size={16} align="left" on={s(1)}>Five Percent Errors</Tag>
        <Curve pts={D13} width={4.5} on={s(1)} />
        {D13.map(([x, y], i) => <Dot key={x} dk={`t13-datapoint${i + 1}`} x={x} y={y} r={8} color={i > 2 ? ORANGE : BLUE} on={s(1)} delay={300 + i * 70} />)}
        <Wire pts={[[438, 88], [482, 88]]} color={ORANGE} on={s(2)} />
        <Show on={s(2)} style={{ ...box(484, 60, 56, 56), zIndex: 7 }}><div data-k="t13-alarm1" className={live ? RING : undefined}><Plinth size={56}><Ico3D name="bell" size={42} loop="none" /></Plinth></div></Show>
      </Over>
      {([['Evaluation Periods', 6, BLUE], ['Datapoints To Alarm', 3, ORANGE]] as const).map(([n, k, c], i) => (
        <Panel key={n} x={i * 289} y={274} w={271} h={84} on={s(2)}>
          <Tag x={10} y={14} w={251} size={16}>{n}</Tag>
          <div style={{ ...box(20, 44, 231, 26), display: 'flex', justifyContent: 'center', gap: 9 }}>{Array.from({ length: k }, (_, j) => <span key={j} className={live && i === 1 ? BLINK : undefined} style={{ width: 27, height: 22, borderRadius: 7, background: i === 0 && j > 2 ? ORANGE : c }} />)}</div>
        </Panel>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T13-B: the state change tells someone; log lines become a number */
const R13 = [K.ride('t13b0', [[124, 72], [244, 72]], 0, 0.8, 2), K.ride('t13b1', [[316, 72], [436, 72]], 0.9, 1.7, 2)]
const TICK = loop('tick', 2.4, '0%,45% { opacity: 1 } 52%,96% { opacity: 0 } 100% { opacity: 1 }', 'linear')
const RISE = loop('rise', 2.4, '0%,100% { transform: scaleY(0.72) } 55%,75% { transform: scaleY(1) }')
const T13B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={156} on={s(1)}>
        <Node dk="t13b-alarm1" x={86} y={72} size={72} mark={alarm} label="Alarm State" ts={15} />
        <span style={{ ...box(108, 28, 22, 22), borderRadius: 99, background: RED, boxShadow: '0 0 0 3px #FFFFFF', zIndex: 6 }}><i className={live ? TICK : undefined} style={{ ...box(0, 0, 22, 22), borderRadius: 99, background: GREEN, opacity: 0 }} /></span>
        <Wire pts={[[124, 72], [242, 72]]} on={s(1)} />
        <Node dk="t13b-sns1" x={280} y={72} size={72} mark={sns} label="SNS Topic" ts={15} />
        <Wire pts={[[318, 72], [436, 72]]} on={s(1)} />
        <Node dk="t13b-oncall1" x={474} y={72} size={72} icon="mobile" label="On-Call Alert" ts={15} lp="swing" />
      </Panel>
      <Panel x={0} y={174} w={560} h={184} on={s(2)}>
        <LogRoll dk="t13b-lines1" x={20} y={20} w={170} h={114} rows={ROWS} live={live} />
        <Tag x={20} y={146} w={170} size={15}>Log Patterns</Tag>
        <Wire pts={[[192, 77], [242, 77]]} on={s(2)} />
        <div data-k="t13b-filter1" style={box(244, 41, 72, 72)}><Plinth size={72}><Ico3D name="filter" size={54} loop="pulse" /></Plinth></div>
        <Tag x={210} y={146} w={140} size={15}>Metric Filter</Tag>
        <Wire pts={[[318, 77], [368, 77]]} on={s(2)} />
        <div data-k="t13b-metric1" style={{ ...box(370, 20, 170, 114), borderRadius: 12, background: '#EDF3FF' }}>
          {[34, 52, 44, 70, 90].map((h, j) => <span key={j} className={live && j === 4 ? RISE : undefined} style={{ ...box(17 + j * 28, 102 - h, 22, h), transformOrigin: '50% 100%', borderRadius: '6px 6px 2px 2px', background: j === 4 ? ORANGE : '#6E9BFF' }} />)}
        </div>
        <Tag x={370} y={146} w={170} size={15}>Countable Metric</Tag>
      </Panel>
      {live && <Over z={3}>{R13.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</Over>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T15: a daily wave, one flat line */
const day = (t: number) => 0.48 - 0.4 * Math.cos(t * Math.PI * 6)
const D15 = plot(73, 34, 44, 500, 216, day)
const T15: Fig = (p) => {
  const { s, live } = useBuild(p)
  const TY = 104 // the fixed line
  const cx = [0, 1, 2].map((i) => 34 + (500 * (i + 0.5)) / 3)
  return (
    <Full w={564} h={328}>
      <Panel x={0} y={0} w={564} h={328} on>
        <Axes x={32} y={30} w={504} h={234} />
        <Curve pts={D15} width={4.5} fillTo={264} on />
        {/* the part above the line, drawn again in orange inside a window that ends at the line */}
        <Show on={s(2)} style={{ ...box(0, 0, 564, TY), overflow: 'hidden', zIndex: 5 }} lift={0}><Curve pts={D15} width={5} color={ORANGE} on={s(2)} fillTo={TY} /></Show>
        <Curve straight dash="10 8" pts={[[34, TY], [534, TY]]} color={NAVY} width={3} on={s(1)} z={6} />
        <Tag x={196} y={TY + 8} w={54} size={16} on={s(1)} z={7}>80%</Tag>
        {cx.map((x, i) => <Show key={x} on={s(2)} delay={i * 110} style={{ ...box(x - 18, 20, 36, 36), zIndex: 8 }}><div data-k={`t15-flag${i + 1}`} className={live ? RING : undefined}><Plinth size={36}><Ico3D name="warn" size={27} loop="none" /></Plinth></div></Show>)}
        {cx.map((x, i) => <Tag key={i} x={x - 60} y={274} w={120} size={16}>Daily Peak</Tag>)}
        <Tag x={34} y={298} w={500} size={15} color="#5B6C9E">Time Of Day</Tag>
      </Panel>
    </Full>
  )
}

/* ---------------------------------------------------------------- T15-B: the failure under the line, and the pattern itself */
const DAYW = loop('dayw', 7, Array.from({ length: 7 }, (_, i) => `${((i / 7) * 100).toFixed(1)}%,${(((i + 0.72) / 7) * 100).toFixed(1)}% { transform: translateX(${i * 73.4}px) }`).join(' ') + ' 100% { transform: translateX(0) }')
const LOW: Pt[] = [...plot(16, 24, 40, 180, 130, (t) => 0.42 - 0.34 * Math.cos(t * Math.PI * 2)), [222, 163], [236, 166], [290, 166], [306, 162], ...plot(16, 320, 40, 212, 130, (t) => 0.42 - 0.34 * Math.cos(t * Math.PI * 2))]
const T15B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const real: Pt[] = LOW.map(([x, y]) => [x, x > 206 && x < 318 ? 176 : y])
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={204} on={s(1)}>
        <Axes x={22} y={18} w={514} h={166} />
        <Curve straight dash="10 8" pts={[[24, 42], [534, 42]]} color={NAVY} width={3} on={s(1)} />
        <Tag x={210} y={16} w={104} size={15}>Threshold</Tag>
        <Curve pts={real} width={4.5} on={s(1)} />
        <span className={live ? PULSE : undefined} style={{ ...box(236, 132, 54, 54), zIndex: 6 }}><Plinth size={54}><Ico3D name="cross" size={38} loop="none" /></Plinth></span>
        <Tag x={206} y={106} w={114} size={16}>Real Failure</Tag>
      </Panel>
      <Panel x={0} y={222} w={560} h={136} on={s(2)}>
        <div data-k="t15b-day1" className={live ? DAYW : undefined} style={{ ...box(23, 16, 73.4, 78), borderRadius: 12, background: '#E4EDFF', boxShadow: `inset 0 0 0 2px ${BLUE}` }} />
        <Curve pts={plot(85, 23, 24, 514, 62, (t) => 0.5 - 0.46 * Math.cos(t * Math.PI * 14))} width={4} on={s(2)} />
        <Curve straight pts={[[24, 106], [24, 114], [246, 114]]} color="#9DB0D6" width={2.5} on={s(2)} /><Curve straight pts={[[314, 114], [536, 114], [536, 106]]} color="#9DB0D6" width={2.5} on={s(2)} />
        <Tag x={230} y={105} w={100} size={16} z={6}>Week</Tag>
        <Tag x={24} y={118} w={74} size={14}>Day</Tag>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T16: baseline, moving average, band */
const b16 = (t: number) => 0.46 - 0.24 * Math.cos(t * Math.PI * 4)
const w16 = (t: number) => 0.13 + 0.05 * Math.sin(t * Math.PI * 4 - 1)
const at16 = (f: (t: number) => number, n = 41) => plot(n, 34, 40, 500, 214, f)
const RAW16 = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return [34 + t * 500, 254 - 214 * (i === 29 ? 0.96 : b16(t) + 0.085 * noise(i))] as Pt })
const T16: Fig = (p) => {
  const { s, live } = useBuild(p)
  const L = (x: number, n: string, sw: React.ReactNode, on: boolean) => <Show on={on} style={{ ...box(x, 286, 240, 24), display: 'flex', alignItems: 'center', gap: 9, zIndex: 5 }}>{sw}<span style={tag(15)}>{n}</span></Show>
  return (
    <Full w={564} h={336}>
      <Panel x={0} y={0} w={564} h={336} on>
        <Axes x={32} y={26} w={504} h={230} />
        <Area top={at16((t) => b16(t) + w16(t))} low={at16((t) => b16(t) - w16(t))} color="#6E9BFF" o={0.24} on={s(3)} />
        <Curve straight pts={RAW16} width={2.4} color="#8A9BC6" on />
        <Curve pts={at16((t) => b16(t) + 0.012 * Math.sin(t * 21), 21)} width={5} on={s(2)} z={5} />
        <Curve dash="3 9" pts={at16(b16)} width={3.5} color={NAVY} on={s(1)} z={6} />
        <Show on={s(3)} delay={200} style={{ ...box(RAW16[29][0] - 15, RAW16[29][1] - 15, 30, 30), zIndex: 8 }}><span data-k="t16-anomaly1" className={live ? PULSE : undefined} style={{ display: 'block', width: 30, height: 30, borderRadius: 99, border: `4px solid ${ORANGE}` }} /></Show>
        {L(28, 'Baseline', <svg width={30} height={6}><path d="M2 3 H28" stroke={NAVY} strokeWidth={4} strokeDasharray="2 8" strokeLinecap="round" /></svg>, s(1))}
        {L(150, 'Moving Average', <span style={{ width: 28, height: 5, borderRadius: 9, background: BLUE }} />, s(2))}
        {L(322, 'Standard Deviation Band', <span style={{ width: 26, height: 18, borderRadius: 5, background: '#C6D8FF', boxShadow: 'inset 0 0 0 1.5px #6E9BFF' }} />, s(3))}
      </Panel>
    </Full>
  )
}

/* ---------------------------------------------------------------- T16-B: one line split in three */
const tr = (t: number) => 0.2 + 0.34 * t
const se = (t: number) => 0.16 * Math.sin(t * Math.PI * 8)
const rs = (i: number) => (i === 41 ? 0.34 : 0.035 * noise(i + 9))
const T16B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const N = 61
  const g = (h: number, f: (i: number, t: number) => number): Pt[] => Array.from({ length: N }, (_, i) => [166 + (i / (N - 1)) * 370, 10 + (h - 20) * (1 - f(i, i / (N - 1)))])
  const rows: [string, Ico3DName, Pt[], string][] = [
    ['Trend', 'chart', g(76, (_, t) => 0.12 + 0.76 * t), BLUE],
    ['Seasonal', 'wave', g(76, (_, t) => 0.5 + 0.42 * Math.sin(t * Math.PI * 8)), TEAL],
    ['Residual', 'search', g(76, (i) => (i === 41 ? 0.8 : 0.16 + 0.12 * noise(i + 9))), '#7389BD'],
  ]
  const spike = rows[2][2][41]
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={94} on>
        <Tag x={22} y={37} w={110} size={17} align="left">Metric</Tag>
        <Curve straight pts={g(94, (i, t) => tr(t) + se(t) + rs(i) + 0.04)} width={3.4} color={NAVY} on />
      </Panel>
      <Wire pts={[[60, 94], [60, 111]]} on={s(1)} head={9} />
      {rows.map(([n, ic, pts, c], i) => (
        <Panel key={n} x={0} y={113 + i * 84} w={560} h={76} on={s(1)} delay={i * 110}>
          <Node dk={`t16b-part${i + 1}`} x={42} y={38} size={42} icon={ic} side label={n} ts={16} d={i * 0.3} />
          <Curve straight={i === 2} pts={pts} color={c} width={3.4} on={s(1)} delay={i * 110} />
          {i === 2 && <Show on={s(2)} style={{ ...box(spike[0] - 16, spike[1] - 13, 32, 32), zIndex: 8 }}><span data-k="t16b-spike1" className={live ? PULSE : undefined} style={{ display: 'block', width: 32, height: 32, borderRadius: 99, border: `4px solid ${ORANGE}` }} /></Show>}
        </Panel>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T17: two weeks of training, then the band */
const m17 = (t: number) => 0.5 - 0.26 * Math.cos(t * Math.PI * 8)
const v17 = (t: number) => 0.09 + 0.085 * (1 - Math.cos(t * Math.PI * 8)) / 2
const pl17 = (a: number, b: number, n: number, f: (t: number) => number): Pt[] => Array.from({ length: n }, (_, i) => { const t = a + ((b - a) * i) / (n - 1); return [30 + t * 510, 288 - f(t) * 208] })
const LEARN = loop('learn', 2.4, '0% { transform: translateX(0); opacity: 0 } 12%,88% { opacity: 1 } 100% { transform: translateX(168px); opacity: 0 }')
const T17: Fig = (p) => {
  const { s, live } = useBuild(p)
  const line = pl17(0, 1, 61, (t) => (t > 0.86 && t < 0.89 ? 0.97 : m17(t) + 0.03 * Math.sin(t * 90)))
  const hit = line.reduce((a, b) => (b[1] < a[1] ? b : a))
  return (
    <Full w={568} h={346}>
      <Win dk="t17-cloudwatch1" x={0} y={0} w={568} h={346} mark={cw} name="CloudWatch Anomaly Detection">
        <Show on={s(1)} style={{ ...box(32, 62, 176, 226), zIndex: 1 }}><div data-k="t17-training1" style={{ height: 226, borderRadius: '12px 12px 0 0', background: '#E4EDFF' }} /></Show>
        {live && <span className={LEARN} style={{ ...box(34, 98, 4, 190), borderRadius: 9, background: '#8FB2FF', zIndex: 3 }} />}
        <Node dk="t17-weeks1" x={62} y={82} size={34} icon="calendar" side label="Two Weeks" ts={15} on={s(1)} />
        <Axes x={30} y={60} w={512} h={228} />
        <Area top={pl17(0.345, 1, 33, (t) => m17(t) + v17(t))} low={pl17(0.345, 1, 33, (t) => m17(t) - v17(t))} color="#7F8CA8" o={0.32} on={s(2)} />
        <Curve pts={line} width={3.4} on />
        <span className={live ? PULSE : undefined} style={{ ...box(hit[0] - 10, hit[1] - 10, 20, 20), zIndex: 7 }}><Dot dk="t17-breach1" x={10} y={10} r={9} color={RED} on={s(2)} delay={300} /></span>
        <Show on={s(2)} style={{ ...box(236, 306, 240, 24), display: 'flex', alignItems: 'center', gap: 9, zIndex: 5 }}><span style={{ width: 28, height: 18, borderRadius: 5, background: '#D3D8E4', boxShadow: 'inset 0 0 0 1.5px #8C98B2' }} /><span style={tag(16)}>Expected Band</span></Show>
        <Show on={s(1)} style={{ ...box(62, 306, 160, 24), display: 'flex', alignItems: 'center', gap: 9, zIndex: 5 }}><span style={{ width: 26, height: 5, borderRadius: 9, background: BLUE }} /><span style={tag(16)}>Metric</span></Show>
      </Win>
    </Full>
  )
}

/* ---------------------------------------------------------------- T17-B: enough datapoints, and a disk with a plain line */
const DISK = loop('disk', 2.4, '0% { transform: scaleY(0.3) } 70%,90% { transform: scaleY(1) } 100% { transform: scaleY(0.3) }')
const T17B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const X = (i: number) => 30 + i * 33
  const mid = (i: number) => 150 - 34 * Math.sin(i * 0.72)
  const out = [2, 6, 7, 8]
  const pts: Pt[] = Array.from({ length: 10 }, (_, i) => [X(i), out.includes(i) ? mid(i) - 62 : mid(i) + 8 * noise(i)])
  return (
    <Frame w={560} h={306}>
      <Panel x={0} y={0} w={358} h={306} on={s(1)}>
        <Area top={Array.from({ length: 10 }, (_, i) => [X(i), mid(i) - 28] as Pt)} low={Array.from({ length: 10 }, (_, i) => [X(i), mid(i) + 28] as Pt)} color="#7F8CA8" o={0.3} />
        <Curve straight pts={pts} width={3} on={s(1)} />
        {pts.map(([x, y], i) => <Dot key={i} dk={`t17b-datapoint${i + 1}`} x={x} y={y} r={7} color={out.includes(i) ? ORANGE : BLUE} on={s(1)} delay={i * 50} />)}
        <Tag x={46} y={24} w={100} size={15}>Quiet</Tag>
        <Show on={s(1)} delay={300} style={{ ...box(236, 12, 50, 50), zIndex: 7 }}><div data-k="t17b-alarm1" className={live ? RING : undefined}><MarkTile src={alarm} size={50} /></div></Show>
        <Tag x={20} y={236} w={318} size={16}>Enough Datapoints</Tag>
        <div style={{ ...box(20, 264, 318, 24), display: 'flex', justifyContent: 'center', gap: 9 }}>{[0, 1, 2].map((i) => <span key={i} className={live ? BLINK : undefined} style={{ width: 30, height: 20, borderRadius: 7, background: ORANGE }} />)}</div>
      </Panel>
      <Panel x={376} y={0} w={184} h={306} on={s(2)}>
        <div data-k="t17b-disk1" style={{ ...box(42, 26, 100, 184), borderRadius: 20, background: '#EDF3FF', boxShadow: 'inset 0 0 0 3px #A9C2F7', overflow: 'hidden' }}><span className={live ? DISK : undefined} style={{ ...box(8, 38, 84, 138), borderRadius: 12, transformOrigin: '50% 100%', background: `linear-gradient(180deg,#7CA4FF,${BLUE})` }} /></div>
        <Curve straight dash="8 7" pts={[[22, 64], [162, 64]]} color={RED} width={3} on={s(2)} z={6} />
        <Node dk="t17b-static1" x={92} y={236} size={36} icon="disk" label="Disk Full" ts={16} w={150} lp="none" />
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T18: raw logs in, plain words out */
const R18 = [K.ride('t18a', [[196, 100], [234, 100]], 0, 0.7, 1.8), K.ride('t18b', [[326, 100], [364, 100]], 0.8, 1.5, 1.8)]
const T18: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={336}>
      <Tag x={0} y={0} w={194} size={16} on={s(1)}>Raw Logs</Tag>
      <Show on={s(1)}><LogRoll dk="t18-logs1" x={0} y={26} w={194} h={186} rows={ROWS} live={live} r={16} /></Show>
      <Node dk="t18-llm1" x={280} y={100} size={88} icon="model" label="LLM" ts={19} on={s(1)} lp="pulse" />
      <Wire pts={[[196, 100], [234, 100]]} on={s(1)} /><Wire pts={[[326, 100], [364, 100]]} on={s(1)} />
      <Tag x={366} y={0} w={194} size={16} on={s(1)}>Summary</Tag>
      <Panel x={366} y={26} w={194} h={88} on={s(1)}>
        <Tag x={16} y={14} w={160} size={15} align="left">Key Events</Tag>
        {[0, 1].map((i) => <span key={i}><i style={{ ...box(16, 42 + i * 19, 8, 8), borderRadius: 9, background: BLUE }} /><i style={{ ...box(32, 42 + i * 19, [140, 108][i], 8), borderRadius: 9, background: '#A9C2F7' }} /></span>)}
      </Panel>
      <Panel x={366} y={126} w={194} h={86} on={s(2)}>
        <Tag x={16} y={14} w={160} size={15} align="left">Likely Causes</Tag>
        {[0, 1].map((i) => <span key={i}><i style={{ ...box(16, 42 + i * 19, 8, 8), borderRadius: 9, background: ORANGE }} /><i style={{ ...box(32, 42 + i * 19, [118, 142][i], 8), borderRadius: 9, background: '#FFC9A3' }} /></span>)}
      </Panel>
      <Panel x={0} y={234} w={560} h={102} on={s(3)}>
        <Node dk="t18-incident1" x={62} y={42} size={52} icon="warn" label="Incident" ts={15} lp="pulse" />
        <Wire pts={[[92, 42], [142, 42]]} on={s(3)} />
        <div data-k="t18-investigations1" style={{ ...box(146, 16, 392, 70), borderRadius: 14, background: '#EDF3FF', display: 'flex', alignItems: 'center', gap: 15, padding: '0 18px' }}><MarkTile src={cw} size={50} /><span style={tag(19)}>CloudWatch Investigations</span><span style={{ marginLeft: 'auto' }}><Ico3D name="search" size={42} loop="float" /></span></div>
      </Panel>
      {live && R18.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T19: pick the window, write the prompt */
const PICK = loop('pick', 2.4, '0%,100% { transform: translateY(0) } 50% { transform: translateY(18px) }')
const R19 = [K.ride('t19a', [[242, 210], [276, 210], [276, 72], [306, 72]], 0, 1.1, 2.4), K.ride('t19b', [[434, 144], [434, 212]], 1.2, 1.9, 2.4)]
const T19: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={240} h={358} on={s(1)}>
        <Pill dk="t19-range1" x={14} y={16} w={212} h={38} icon="clock" label="Time Range" ts={16} />
        <Pill dk="t19-tag1" x={14} y={62} w={212} h={38} icon="tag" label="Service Tag" ts={16} />
        <div data-k="t19-log1" style={{ ...box(14, 114, 212, 192), borderRadius: 13, background: '#17254D' }}>
          {Array.from({ length: 10 }, (_, i) => { const inn = i >= 3 && i <= 6; return <span key={i} style={{ ...box(18, 15 + i * 17.5, 174 * ROWS[i][0], 8), borderRadius: 9, background: inn ? (i % 2 ? ORANGE : '#8FB2FF') : '#46609F', opacity: inn ? 1 : 0.6 }} /> })}
          <span className={live ? PICK : undefined} style={{ ...box(8, 56, 196, 76), borderRadius: 11, boxShadow: `inset 0 0 0 3px ${ORANGE}` }} />
        </div>
        <Tag x={14} y={320} w={212} size={16}>Log Window</Tag>
      </Panel>
      <Over><Wire pts={[[240, 210], [276, 210], [276, 72], [308, 72]]} on={s(2)} /></Over>
      <Panel x={310} y={0} w={250} h={144} on={s(2)}>
        <div style={{ ...box(18, 18, 214, 40), display: 'flex', alignItems: 'center', gap: 11 }}><Plinth size={40}><Ico3D name="chat" size={30} loop="bob" /></Plinth><span style={tag(19)}>Prompt</span></div>
        <div data-k="t19-prompt1" style={{ ...box(18, 70, 214, 56), borderRadius: 12, background: '#E4EDFF', display: 'grid', placeItems: 'center' }}><span style={{ ...tag(16), whiteSpace: 'pre', lineHeight: 1.3 }}>{'Extract Errors\nAnd Anomalies'}</span></div>
      </Panel>
      <Wire pts={[[434, 144], [434, 212]]} on={s(2)} />
      <Panel x={310} y={214} w={250} h={144} on={s(2)}><Node dk="t19-llm1" x={125} y={56} size={82} icon="model" label="LLM" ts={19} lp="pulse" /></Panel>
      {live && <Over z={3}>{R19.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</Over>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T19-B: many lines into one each, and the way back */
const G19: [string, number, number][] = [[ORANGE, 4, 0], ['#6E9BFF', 3, 4], ['#3CC4AE', 2, 7]]
const y19 = (n: number, a: number) => 37 + (a + (n - 1) / 2) * 32
const R19B = G19.map(([, n, a], i) => K.ride(`t19c${i}`, [[332, y19(n, a)], [232, y19(n, a)]], i * 0.4, i * 0.4 + 0.9, 2.4))
const T19B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={226} h={358} on={s(1)}>
        <div style={{ ...box(14, 14, 198, 302), borderRadius: 13, background: '#17254D' }} />
        {G19.flatMap(([c, n, a]) => Array.from({ length: n }, (_, j) => <span key={`${a}${j}`}><i style={{ ...box(30, 32 + (a + j) * 32, 10, 10), borderRadius: 3, background: c, zIndex: 3 }} /><i style={{ ...box(50, 32.5 + (a + j) * 32, [142, 120, 134, 110][j], 9), borderRadius: 9, background: c, opacity: 0.75, zIndex: 3 }} /></span>))}
        <Tag x={14} y={328} w={198} size={16}>Log Entries</Tag>
      </Panel>
      <Panel x={334} y={0} w={226} h={358} on={s(1)}>
        {G19.map(([c, n, a], i) => (
          <div key={c} data-k={`t19b-summary${i + 1}`} style={{ ...box(14, y19(n, a) - 30, 198, 60), borderRadius: 13, background: '#F4F7FE', boxShadow: 'inset 0 0 0 1.5px #D3DEF6' }}>
            <i style={{ ...box(14, 15, 12, 12), borderRadius: 4, background: c }} /><i style={{ ...box(36, 17, [146, 128, 138][i], 8), borderRadius: 9, background: '#8FA6D8' }} />
            <div style={{ ...box(36, 36, 120, 12), display: 'flex', gap: 5 }}>{Array.from({ length: n }, (_, j) => <i key={j} className={live ? BLINK : undefined} style={{ width: 20, height: 11, borderRadius: 4, background: c }} />)}</div>
          </div>
        ))}
        <Tag x={14} y={328} w={198} size={16}>Summary</Tag>
      </Panel>
      {G19.map(([, n, a], i) => <Wire key={i} pts={[[348, y19(n, a)], [230, y19(n, a)]]} on={s(2)} delay={i * 100} />)}
      <Tag x={230} y={y19(4, 0) - 30} w={100} size={15} on={s(2)}>Links</Tag>
      {live && <Over z={3}>{R19B.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}</Over>}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T20: three signals on one axis, a ranked list */
const LX = 300
const T20: Fig = (p) => {
  const { s, live } = useBuild(p)
  const lane: [Ico3DName, string][] = [['rocket', 'Deployment'], ['chart', 'Metric Spike'], ['log', 'Log Errors']]
  const rank: [Ico3DName, string, number][] = [['rocket', 'Deployment', 250], ['gear', 'Config Change', 130]]
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={206} on={s(1)}>
        {lane.map(([ic, n], i) => (
          <div key={n}>
            <Node dk={`t20-signal${i + 1}`} x={38} y={38 + i * 56} size={40} icon={ic} side label={n} ts={14} d={i * 0.3} />
            <div style={{ ...box(170, 16 + i * 56, 372, 46), borderRadius: 11, background: '#EDF3FF' }} />
          </div>
        ))}
        <Curve straight pts={[[182, 40], [530, 40]]} color="#A9C2F7" width={3} />
        <span className={live ? PULSE : undefined} style={{ ...box(LX - 13, 27, 26, 26), zIndex: 6 }}><i data-k="t20-marker1" style={{ display: 'block', width: 26, height: 26, borderRadius: 8, background: ORANGE, transform: 'rotate(45deg) scale(0.8)', boxShadow: '0 0 0 4px #FFFFFF' }} /></span>
        <Curve pts={[[182, 110], [230, 106], [276, 110], [LX, 106], [322, 82], [346, 80], [380, 100], [430, 106], [480, 104], [530, 108]]} width={3.6} on={s(1)} />
        {[186, 214, 246, 280, ...Array.from({ length: 9 }, (_, i) => 306 + i * 14), 452, 496].map((x, i) => { const hot = x > 300 && x < 430; return <span key={i} style={{ ...box(x, hot ? 134 : 146, 8, hot ? 32 : 20), borderRadius: 4, background: hot ? ORANGE : '#A9C2F7', zIndex: 4 }} /> })}
        <Curve straight dash="6 6" pts={[[LX, 12], [LX, 186]]} color={NAVY} width={2.4} on={s(1)} z={5} />
        <Tag x={170} y={182} w={372} size={14} color="#5B6C9E">Time</Tag>
      </Panel>
      <Wire pts={[[LX, 206], [LX, 226]]} on={s(2)} head={9} />
      <Panel x={0} y={228} w={560} h={130} on={s(2)}>
        <Tag x={20} y={56} w={130} size={17} align="left">Candidate</Tag><Tag x={20} y={78} w={130} size={17} align="left">Causes</Tag>
        {rank.map(([ic, n, w], i) => (
          <div key={n} data-k={`t20-cause${i + 1}`}>
            <div style={{ ...box(130, 18 + i * 50, 412, 44), borderRadius: 12, background: i ? '#F4F7FE' : '#E4EDFF', boxShadow: i ? 'inset 0 0 0 1.5px #DCE6FA' : `inset 0 0 0 2px ${BLUE}` }} />
            <Node x={158} y={40 + i * 50} size={34} icon={ic} side label={n} ts={15} lp="none" />
            <span style={{ ...box(312, 34 + i * 50, 214, 12), borderRadius: 9, background: SOFT, zIndex: 4 }} /><span style={{ ...box(312, 34 + i * 50, (w * 214) / 270, 12), borderRadius: 9, background: i ? '#6E9BFF' : BLUE, zIndex: 5 }} />
          </div>
        ))}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T20-B: hours of logs to a shortlist, each with its proof */
const Y20 = [66, 162, 258]
const R20 = K.ride('t20b', [[172, 162], [236, 162]], 0, 1, 1.6)
const T20B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Show on={s(2)}><LogRoll dk="t20b-hours1" x={0} y={0} w={170} h={322} rows={ROWS} live={live} r={16} gap={15} /></Show>
      <Tag x={0} y={334} w={170} size={17} on={s(2)}>Hours Of Logs</Tag>
      <Wire pts={[[172, 162], [236, 162]]} on={s(2)} width={4} head={14} />
      <Panel x={240} y={0} w={320} h={322} on={s(1)}>
        {Y20.map((y, i) => (
          <div key={y} data-k={`t20b-suggestion${i + 1}`} style={{ ...box(14, y - 50, 292, 88), borderRadius: 14, background: i ? '#F4F7FE' : '#E4EDFF', boxShadow: i ? 'inset 0 0 0 1.5px #DCE6FA' : `inset 0 0 0 2px ${BLUE}` }}>
            <Lines x={18} y={26} gap={16} h={9} ws={[[84, 62], [70, 82], [78, 54]][i]} color="#8FA6D8" />
            <Node x={156} y={32} size={44} icon="log" label="Log Lines" ts={14} w={90} d={i * 0.3} />
            <Node x={242} y={32} size={44} icon="chart" label="Metrics" ts={14} w={80} d={i * 0.3 + 0.2} />
          </div>
        ))}
      </Panel>
      <Tag x={240} y={334} w={320} size={17} on={s(1)}>Shortlist</Tag>
      {live && <Token cls={R20} tone={ORANGE} />}
    </Frame>
  )
}
void Widget; void Scroll
export const figures: Record<string, Fig> = { T10, T10B, T11, T12, T12B, T13, T13B, T15, T15B, T16, T16B, T17, T17B, T18, T19, T19B, T20, T20B }
