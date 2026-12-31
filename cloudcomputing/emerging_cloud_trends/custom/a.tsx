import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { EASE, ORANGE, Show, Panel, MarkTile, Wire, Token, tag, useCycle, type Pt } from '@/engine/figkit'
import { K, Frame, loop, useBuild, box, Node, Tag, Win, Pill, Coin, Curve, Head, BLUE, TEAL, GREY, BLINK, type Fig } from './kit'
import eb from '../images/aws-eventbridge.svg'
import sns from '../images/aws-sns.svg'
import sqs from '../images/aws-sqs.svg'
import fn from '../images/aws-lambda.svg'
import s3 from '../images/aws-s3.svg'
import sf from '../images/aws-step-functions.svg'
import kin from '../images/aws-kinesis.svg'
import glue from '../images/aws-glue.svg'

/* SESSION 32, sections 1-2 (slides T01-T06B). Everything is in by 2.5 s; no figure follows the lit point (correction 20). */

/** records running along a lane for ever: `n` dots a period, the strip is two periods long */
const FLOW = loop('flow', 2.4, '0% { transform: translateX(-50%) } 100% { transform: translateX(0) }', 'linear')
const Flow = ({ x, y, w, h, live, n = 8, color = '#FFFFFF', bg = `linear-gradient(180deg,#7CA4FF,${BLUE})`, dk }: { x: number; y: number; w: number; h: number; live: boolean; n?: number; color?: string; bg?: string; dk?: string }) => (
  <div data-k={dk} style={{ ...box(x, y, w, h), borderRadius: 99, background: bg, overflow: 'hidden', zIndex: 3 }}>
    <div className={live ? FLOW : undefined} style={{ position: 'absolute', left: 0, top: 0, width: w * 2, height: h }}>
      {Array.from({ length: n * 2 }, (_, i) => <i key={i} style={{ ...box((i + 0.5) * (w / n) - h * 0.24, h * 0.26, h * 0.48, h * 0.48), borderRadius: h * 0.14, background: color }} />)}
    </div>
  </div>
)

/* ---------------------------------------------------------------- T01: one producer, the bus and its rules, three functions */
const Y1 = [48, 164, 280]
const R1 = [K.ride('t01a', [[92, 164], [212, 164], [212, 48], [484, 48]], 0, 1.7, 2.4), K.ride('t01b', [[92, 164], [484, 164]], 0, 1.7, 2.4), K.ride('t01c', [[92, 164], [212, 164], [212, 280], [396, 280]], 0, 1.5, 2.4), K.ride('t01d', [[454, 280], [484, 280]], 1.8, 2.2, 2.4)]
const T01: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Node dk="t01-producer1" x={54} y={164} size={72} icon="server" label="Producer" ts={16} on={s(1)} />
      <Wire pts={[[92, 164], [150, 164]]} on={s(1)} />
      <Panel x={152} y={0} w={120} h={358} on={s(1)} delay={80}>
        <Node dk="t01-bus1" x={60} y={48} size={60} mark={eb} label="Event Bus" ts={16} />
        <div data-k="t01-pipe1" style={{ ...box(42, 122, 36, 214), borderRadius: 18, background: `linear-gradient(90deg,#7CA4FF,${BLUE})`, boxShadow: 'inset 0 0 0 1.5px #1F55E6', zIndex: 3 }}>
          {[0, 1, 2].map((i) => <i key={i} className={live ? BLINK : undefined} style={{ ...box(11, 26 + i * 68, 14, 14), borderRadius: 4, background: '#FFFFFF', animationDelay: `${-i * 0.4}s` }} />)}
        </div>
      </Panel>
      {Y1.map((y, i) => (
        <div key={y}>
          <Wire pts={[[272, y], [300, y]]} on={s(2)} delay={i * 60} />
          <Pill dk={`t01-rule${i + 1}`} x={302} y={y - 18} w={66} h={36} label="Rule" ts={15} on={s(2)} />
          {i < 2 ? <Wire pts={[[368, y], [484, y]]} on={s(3)} delay={i * 60} /> : (
            <><Wire pts={[[368, y], [396, y]]} on={s(3)} /><Node dk="t01-queue1" x={426} y={y} size={56} icon="queue" label="Queue" w={70} on={s(3)} lp="float" /><Wire pts={[[456, y], [484, y]]} on={s(3)} /></>
          )}
          <Node dk={`t01-function${i + 1}`} x={516} y={y} size={60} mark={fn} label="Function" ts={15} w={90} on={s(3)} delay={i * 60} />
        </div>
      ))}
      {live && R1.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T01-B: one to many; a queue before a slow consumer; three states */
const RB = [36, 88, 140].map((x, i) => K.ride(`t01b${i}`, [[88, 166], [88, 196], [x, 196], [x, 224]], 0.3, 1.3, 2))
const RIN = K.ride('t01bi', [[88, 48], [88, 76]], 0, 0.3, 2)
const DRIP = loop('drip', 2.2, '0%,20% { transform: translateY(0) } 45%,100% { transform: translateY(24px) }')
const T01B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 900)
  const st: [Ico3DName, Ico3DName, string][] = [['server', 'plus', 'Scale'], ['server', 'cross', 'Fail'], ['server', 'rocket', 'Deploy']]
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={176} h={358} on={s(1)}>
        <Show on={s(1)} style={{ ...box(66, 8, 44, 40), zIndex: 4 }}><Ico3D name="mail" size={40} loop="none" /></Show>
        <Wire pts={[[88, 50], [88, 76]]} on={s(1)} />
        <Node dk="t01b-sns1" x={88} y={108} size={60} mark={sns} label="Amazon SNS" ts={16} />
        {[36, 88, 140].map((x, i) => <Wire key={x} pts={[[88, 168], [88, 196], [x, 196], [x, 224]]} on={s(1)} delay={i * 60} />)}
        {[36, 88, 140].map((x, i) => <Node key={x} dk={`t01b-subscriber${i + 1}`} x={x} y={248} size={44} icon={(['cart', 'package', 'chart'] as Ico3DName[])[i]} d={i * 0.3} />)}
        <Tag x={0} y={292} w={176} size={16}>Subscribers</Tag>
        {live && <>{RB.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}<Token cls={RIN} tone={ORANGE} /></>}
      </Panel>
      <Panel x={192} y={0} w={176} h={358} on={s(2)}>
        <Node dk="t01b-sqs1" x={88} y={52} size={60} mark={sqs} label="Amazon SQS" ts={16} />
        <div data-k="t01b-queue1" style={{ ...box(56, 116, 64, 132), borderRadius: 14, background: '#EDF3FF', boxShadow: 'inset 0 0 0 2px #A9C2F7', overflow: 'hidden', zIndex: 3 }}>
          <div className={live ? DRIP : undefined} style={{ position: 'absolute', left: 9, top: -16 }}>{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ ...box(0, i * 24, 46, 18), borderRadius: 6, background: i === 5 ? `linear-gradient(180deg,#FFB27D,${ORANGE})` : `linear-gradient(180deg,#7CA4FF,${BLUE})` }} />)}</div>
        </div>
        <Wire pts={[[88, 250], [88, 268]]} on={s(2)} head={9} />
        <Node dk="t01b-consumer1" x={88} y={296} size={48} icon="hourglass" label="Slow Consumer" ts={16} w={160} lp="tilt" />
      </Panel>
      <Panel x={384} y={0} w={176} h={358} on={s(3)}>
        {st.map(([a, b, n], i) => (
          <div key={n} data-k={`t01b-state${i + 1}`} style={{ ...box(14, 16 + i * 111, 148, 104), borderRadius: 16, background: c === i ? '#FFF1E6' : '#EDF3FF', transition: `background 320ms ${EASE}`, zIndex: 3 }}>
            <div style={box(24, 14, 52, 52)}><Ico3D name={a} size={52} loop="none" /></div>
            <div style={box(84, 22, 38, 38)}><Ico3D name={b} size={38} loop={i === 2 ? 'float' : 'pulse'} /></div>
            <Tag x={0} y={76} w={148} size={16}>{n}</Tag>
          </div>
        ))}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T02: a hub that directs / a chain that reacts */
const HUB: Pt[][] = [[[227, 184], [166, 184], [166, 116], [124, 116]], [[313, 184], [374, 184], [374, 116], [416, 116]], [[227, 204], [166, 204], [166, 262], [124, 262]], [[313, 204], [374, 204], [374, 262], [416, 262]]]
const RH = HUB.map((w, i) => K.ride(`t02h${i}`, w, i * 0.8, i * 0.8 + 0.7, 3.4))
const CX = [74, 205, 336, 467]
const RC = [0, 1, 2].map((i) => K.ride(`t02c${i}`, [[CX[i] + 36, 190], [CX[i + 1] - 36, 190]], i * 1.05, i * 1.05 + 0.8, 3.4))
const T02: Fig = (p) => {
  const { s, live } = useBuild(p)
  const at: Pt[] = [[92, 116], [448, 116], [92, 262], [448, 262]]
  return (
    <div style={{ position: 'relative', width: 1110, height: 338 }}>
      <Panel x={0} y={0} w={540} h={338} on={s(1)} radius={20}>
        <Head w={540} mark={sf} name="Orchestration" h={54} ts={21} />
        <Node dk="t02-engine1" x={270} y={190} size={86} icon="gear" label="Workflow Engine" ts={17} w={190} lp="spin" />
        {HUB.map((w, i) => <Wire key={i} pts={w} on={s(1)} delay={i * 70} />)}
        {at.map(([x, y], i) => <Node key={i} dk={`t02-step${i + 1}`} x={x} y={y} size={62} mark={fn} label={`Step ${i + 1}`} ts={17} />)}
        {live && RH.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
      </Panel>
      <Panel x={570} y={0} w={540} h={338} on={s(2)} radius={20}>
        <Head w={540} mark={eb} name="Choreography" h={54} ts={21} />
        {CX.map((x, i) => <Node key={x} dk={`t02-service${i + 1}`} x={x} y={190} size={70} mark={fn} label="Service" ts={17} />)}
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <Wire pts={[[CX[i] + 36, 190], [CX[i + 1] - 36, 190]]} on={s(2)} delay={i * 90} />
            <div data-k={`t02-event${i + 1}`} style={{ ...box((CX[i] + CX[i + 1]) / 2 - 19, 136, 38, 38), zIndex: 4 }}><Ico3D name="mail" size={38} loop="float" d={i * 0.4} /></div>
            <Tag x={(CX[i] + CX[i + 1]) / 2 - 35} y={114} w={70} size={15}>Event</Tag>
          </div>
        ))}
        {live && RC.map((r) => <Token key={r} cls={r} tone={ORANGE} />)}
      </Panel>
    </div>
  )
}

/* ---------------------------------------------------------------- T03: the console graph */
const Ring = ({ x, y, label, lit, dk, fill = '#FFFFFF' }: { x: number; y: number; label: string; lit: boolean; dk: string; fill?: string }) => (
  <div data-k={dk} style={{ ...box(x - 27, y - 27, 54, 54), borderRadius: 99, background: fill, boxShadow: `inset 0 0 0 3px ${lit ? ORANGE : BLUE}`, display: 'grid', placeItems: 'center', zIndex: 4, transition: `box-shadow 320ms ${EASE}` }}><span style={tag(15)}>{label}</span></div>
)
const R3 = K.ride('t03', [[68, 146], [286, 146], [332, 146], [332, 72], [450, 72], [505, 72], [505, 118]], 0, 4.6, 5)
const T03: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(5, live, 1000)
  return (
    <Frame w={560} h={358}>
      <Win dk="t03-console1" x={0} y={0} w={560} h={358} mark={sf} name="Step Functions" on={s(1)}>
        <div style={{ position: 'absolute', left: 0, top: 46, width: 560, height: 312, zIndex: 3 }}>
          <Ring dk="t03-start1" x={42} y={146} label="Start" lit={c === 0} />
          <Wire pts={[[70, 146], [118, 146]]} on={s(1)} />
          <Pill dk="t03-retry1" x={104} y={34} w={96} h={36} icon="refresh" label="Retry" ts={15} on={s(3)} />
          <Wire pts={[[142, 114], [142, 72]]} color={ORANGE} on={s(3)} head={8} /><Wire pts={[[162, 72], [162, 114]]} color={ORANGE} on={s(3)} head={8} />
          <Node dk="t03-task1" x={152} y={146} size={62} mark={fn} label="Task" ts={16} w={80} lit={c === 1} />
          <Wire pts={[[152, 206], [152, 238]]} color={ORANGE} on={s(3)} />
          <Pill dk="t03-catch1" x={104} y={240} w={96} h={36} icon="shield" label="Catch" ts={15} on={s(3)} />
          <Wire pts={[[184, 146], [230, 146]]} on={s(2)} />
          <Show on={s(2)} style={{ ...box(232, 107, 78, 78), zIndex: 4 }}><div data-k="t03-choice1" style={{ position: 'absolute', inset: 11, borderRadius: 10, transform: 'rotate(45deg)', background: 'linear-gradient(180deg,#FFFFFF,#E6EEFF)', boxShadow: `inset 0 0 0 3px ${c === 2 ? ORANGE : BLUE}` }} /><div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}><Ico3D name="branch" size={34} loop="none" /></div></Show>
          <Tag x={231} y={190} w={80} size={16} on={s(2)}>Choice</Tag>
          <Wire pts={[[310, 146], [336, 146], [336, 72], [376, 72]]} on={s(2)} /><Wire pts={[[310, 146], [336, 146], [336, 222], [376, 222]]} on={s(2)} />
          <Node dk="t03-task2" x={408} y={72} size={60} mark={fn} label="Task" ts={16} w={80} on={s(2)} lit={c === 3} />
          <Node dk="t03-task3" x={408} y={222} size={60} mark={fn} label="Task" ts={16} w={80} on={s(2)} />
          <Wire pts={[[440, 72], [508, 72], [508, 117]]} on={s(4)} /><Wire pts={[[440, 222], [508, 222], [508, 175]]} on={s(4)} />
          <Ring dk="t03-end1" x={508} y={146} label="End" lit={c === 4} />
          {live && <Token cls={R3} tone={ORANGE} on={false} />}
        </div>
      </Win>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T03-B: one long run / many short ones */
const SHOTS = loop('shots', 1.6, '0%,100% { opacity: 1 } 50% { opacity: 0.45 }')
const T03B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(5, live, 700)
  const TX = [0, 1, 2, 3, 4].map((i) => 178 + i * 82)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={170} on={s(1)}>
        <Node dk="t03b-standard1" x={78} y={66} size={72} icon="calendar" label="Standard" ts={18} />
        <Tag x={160} y={20} w={370} size={17} align="left">Up To One Year</Tag>
        <div data-k="t03b-run1" style={{ ...box(160, 78, 366, 14), borderRadius: 99, background: `linear-gradient(180deg,#7CA4FF,${BLUE})`, zIndex: 3 }} />
        {TX.map((x, i) => (
          <div key={x}>
            <i data-k={`t03b-transition${i + 1}`} style={{ ...box(x - 13, 72, 26, 26), borderRadius: 99, background: c === i ? ORANGE : '#FFFFFF', boxShadow: `inset 0 0 0 4px ${c === i ? ORANGE : BLUE}`, zIndex: 4, transition: `background 260ms ${EASE}` }} />
            <Coin x={x} y={118} r={11} />
          </div>
        ))}
        <Tag x={160} y={140} w={370} size={15} color={GREY} align="left">Per State Transition</Tag>
      </Panel>
      <Panel x={0} y={188} w={560} h={170} on={s(2)}>
        <Node dk="t03b-express1" x={78} y={66} size={72} icon="bolt" label="Express" ts={18} lp="pulse" />
        <Tag x={160} y={20} w={370} size={17} align="left">Up To Five Minutes</Tag>
        {[0, 1, 2].map((r) => Array.from({ length: 11 }, (_, i) => <i key={`${r}${i}`} className={live ? SHOTS : undefined} style={{ ...box(160 + i * 33.4 + (r % 2) * 8, 50 + r * 19, 22, 12), borderRadius: 6, background: (i * 3 + r) % 5 === 0 ? ORANGE : '#6E9BFF', animationDelay: `${-((i * 7 + r * 5) % 16) / 10}s`, zIndex: 3 }} />))}
        {[0, 1, 2, 3, 4].map((i) => <Coin key={i} x={171 + i * 26} y={122} r={9} />)}
        <Tag x={160} y={140} w={370} size={15} color={GREY} align="left">Per Request And Duration</Tag>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T04: a file through the pipeline; a stream into functions */
const X4 = [66, 208, 350, 492]
const R4 = [K.ride('t04a', [[98, 48], [176, 48]], 0, 0.6, 4.2), K.ride('t04b', [[240, 48], [318, 48]], 0.7, 1.2, 4.2), K.ride('t04c', [[382, 48], [460, 48]], 1.3, 1.8, 4.2), K.ride('t04d', [[492, 104], [492, 134]], 1.9, 2.2, 4.2), K.ride('t04e', [[460, 166], [382, 166]], 2.4, 2.8, 4.2), K.ride('t04f', [[318, 166], [240, 166]], 2.9, 3.3, 4.2), K.ride('t04g', [[176, 166], [98, 166]], 3.4, 3.9, 4.2)]
const T04: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={228} on={s(1)}>
        <Node dk="t04-file1" x={X4[0]} y={48} size={60} icon="doc" label="File" ts={16} />
        <Node dk="t04-bucket1" x={X4[1]} y={48} size={60} mark={s3} label="S3 Bucket" ts={16} />
        <Node dk="t04-function1" x={X4[2]} y={48} size={60} mark={fn} label="Function" ts={16} />
        <Node dk="t04-steps1" x={X4[3]} y={48} size={60} mark={sf} label="Step Functions" ts={16} on={s(1)} />
        {[0, 1, 2].map((i) => <Wire key={i} pts={[[X4[i] + 32, 48], [X4[i + 1] - 32, 48]]} on={s(1)} delay={i * 80} />)}
        <Wire pts={[[492, 106], [492, 134]]} on={s(3)} />
        {([['download', 'Extract'], ['gear', 'Transform'], ['upload', 'Load']] as [Ico3DName, string][]).map(([ic, n], i) => <Node key={n} dk={`t04-stage${i + 1}`} x={X4[3 - i]} y={166} size={60} icon={ic} label={n} ts={16} on={s(3)} delay={i * 70} lp={i === 1 ? 'spin' : 'bob'} />)}
        <Node dk="t04-store1" x={X4[0]} y={166} size={60} icon="database" label="Store" ts={16} on={s(3)} delay={210} />
        {[0, 1, 2].map((i) => <Wire key={i} pts={[[X4[3 - i] - 32, 166], [X4[2 - i] + 32, 166]]} on={s(3)} delay={i * 80} />)}
        {live && R4.map((r) => <Token key={r} cls={r} tone={ORANGE} square />)}
      </Panel>
      <Panel x={0} y={246} w={560} h={112} on={s(2)}>
        <Node dk="t04-kinesis1" x={X4[0]} y={46} size={60} mark={kin} label="Amazon Kinesis" ts={15} />
        <Flow dk="t04-stream1" x={108} y={34} w={310} h={24} live={live} n={9} />
        <Wire pts={[[420, 46], [458, 46]]} on={s(2)} />
        <Node dk="t04-function2" x={X4[3]} y={46} size={60} mark={fn} label="Function" ts={15} />
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T04-B: a Glue job; who charges when nothing happens */
const RG = [K.ride('t04h', [[112, 46], [152, 46]], 0, 0.6, 2.2), K.ride('t04i', [[410, 46], [460, 46]], 1.3, 1.8, 2.2)]
const T04B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = useCycle(3, live, 730)
  const lam = [0, 24, 41, 70, 98, 120, 150, 171]
  return (
    <Frame w={560} h={316}>
      <Panel x={0} y={0} w={560} h={112} on={s(1)}>
        <Node dk="t04b-batch1" x={76} y={46} size={62} icon="cubes" label="Large Batch Data" ts={14.5} w={140} />
        <Wire pts={[[110, 46], [154, 46]]} on={s(1)} />
        <Node dk="t04b-glue1" x={190} y={46} size={62} mark={glue} label="AWS Glue" ts={15} />
        {['Extract', 'Transform', 'Load'].map((n, i) => <Pill key={n} dk={`t04b-etl${i + 1}`} x={246} y={16 + i * 28} w={160} h={24} label={n} ts={13.5} lit={c === i} />)}
        <Wire pts={[[408, 46], [460, 46]]} on={s(1)} />
        <Node dk="t04b-store1" x={496} y={46} size={62} icon="database" label="Store" ts={15} />
        {live && RG.map((r) => <Token key={r} cls={r} tone={ORANGE} square />)}
      </Panel>
      <Panel x={0} y={128} w={560} h={188} on={s(2)}>
        <div style={{ ...box(136, 12, 210, 164), borderRadius: 12, background: '#EDF3FF' }} /><div style={{ ...box(350, 12, 194, 164), borderRadius: 12, background: '#F3F4F8' }} />
        <Tag x={136} y={18} w={210} size={14} color={GREY}>Busy</Tag><Tag x={350} y={18} w={194} size={14} color={GREY}>Quiet</Tag>
        {([[fn, 'Lambda'], [glue, 'Glue'], [kin, 'Kinesis']] as const).map(([m, n], i) => (
          <div key={n}>
            <div data-k={`t04b-service${i + 1}`} style={box(16, 40 + i * 47, 36, 36)}><MarkTile src={m} size={36} /></div>
            <Tag x={62} y={50 + i * 47} w={72} size={15} align="left">{n}</Tag>
          </div>
        ))}
        {lam.map((x, i) => <i key={x} style={{ ...box(150 + x, 47, i % 3 ? 10 : 16, 22), borderRadius: 5, background: `linear-gradient(180deg,#7CA4FF,${BLUE})`, zIndex: 3 }} />)}
        <i data-k="t04b-glue-charge1" style={{ ...box(166, 94, 112, 22), borderRadius: 7, background: `linear-gradient(180deg,#7CA4FF,${BLUE})`, zIndex: 3 }} />
        <Show on={s(3)} style={{ ...box(150, 141, 380, 22), zIndex: 3 }}><div data-k="t04b-kinesis-charge1" style={{ height: 22, borderRadius: 7, background: `linear-gradient(180deg,#FFB27D,${ORANGE})` }} /></Show>
        {[0, 1, 2].map((i) => <Coin key={i} x={400 + i * 46} y={152} r={12} on={s(3)} delay={i * 70} />)}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T05: the four stops, the delay growing */
const X5 = [0, 290, 580, 870]
const R5 = [0, 1, 2].map((i) => K.ride(`t05${i}`, [[X5[i] + 240, 104], [X5[i + 1], 104]], [0, 0.6, 1.5][i], [0.4, 1.2, 2.7][i], 3.2))
const T05: Fig = (p) => {
  const { s, live } = useBuild(p)
  const st: [Ico3DName, string, number][] = [['camera', 'Device', 0.05], ['chip', 'Edge Node', 0.16], ['router', 'Fog Node', 0.4], ['cloud', 'Cloud Region', 1]]
  return (
    <div style={{ position: 'relative', width: 1110, height: 338 }}>
      {st.map(([ic, n, v], i) => (
        <div key={n}>
          <Panel x={X5[i]} y={0} w={240} h={208} on={s(i + 1)} radius={20}>
            <div data-k={`t05-stop${i + 1}`} style={{ ...box(20, 20, 200, 124), borderRadius: 16, background: 'linear-gradient(180deg,#F1F6FF,#DFE9FF)', display: 'grid', placeItems: 'center' }}><Ico3D name={ic} size={96} loop={i === 3 ? 'float' : 'bob'} d={i * 0.4} /></div>
            <Tag x={10} y={162} w={220} size={20}>{n}</Tag>
          </Panel>
          {i < 3 && <Wire pts={[[X5[i] + 240, 104], [X5[i + 1], 104]]} width={3.2} head={12} on={s(i + 2)} />}
          <Show on={s(i + 1)} delay={120} style={{ ...box(X5[i], 264, 240, 74), zIndex: 3 }}>
            <span style={{ ...box(0, 0, 240, 22), borderRadius: 11, background: '#DCE6FB' }} />
            <span data-k={`t05-latency${i + 1}`} style={{ ...box(0, 0, Math.max(22, 240 * v), 22), borderRadius: 11, background: `linear-gradient(90deg,#7CA4FF,${v > 0.9 ? ORANGE : BLUE})` }} />
            <div style={box(0, 34, 32, 32)}><Ico3D name="stopwatch" size={32} loop="tilt" d={i * 0.3} /></div><Tag x={40} y={42} w={120} size={17} align="left">Latency</Tag>
          </Show>
        </div>
      ))}
      {live && R5.map((r) => <Token key={r} cls={r} tone={ORANGE} size={12} />)}
    </div>
  )
}

/* ---------------------------------------------------------------- T05-B: a node in the device / a hub for many devices */
const RE = K.ride('t05be', [[135, 142], [135, 174]], 0, 0.7, 1.4)
const DX = [46, 135, 224]
const RF = [...DX.map((x, i) => K.ride(`t05bt${i}`, [[x, 78], [x, 104], [135, 104], [135, 128]], i * 0.35, i * 0.35 + 0.9, 2.2)), ...DX.map((x, i) => K.ride(`t05bu${i}`, [[x, 252], [x, 226], [135, 226], [135, 202]], 1 + i * 0.35, 1.9 + i * 0.35, 2.2))]
const T05B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const top: Ico3DName[] = ['camera', 'mobile', 'meter'], low: Ico3DName[] = ['laptop', 'gauge', 'bot']
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={270} h={358} on={s(1)}>
        <div data-k="t05b-device1" style={{ ...box(30, 26, 210, 262), borderRadius: 26, background: 'linear-gradient(180deg,#F1F6FF,#DFE9FF)', boxShadow: `inset 0 0 0 3px ${BLUE}`, zIndex: 2 }} />
        <div style={{ ...box(82, 34, 106, 106), zIndex: 3 }}><Ico3D name="camera" size={110} loop="bob" /></div>
        <Wire pts={[[135, 142], [135, 174]]} on={s(1)} />
        <Node dk="t05b-edge1" x={135} y={208} size={62} icon="chip" label="" lp="pulse" />
        <Tag x={36} y={250} w={198} size={16}>Edge Node</Tag>
        <Tag x={0} y={310} w={270} size={18}>Device</Tag>
        {live && <Token cls={RE} tone={ORANGE} />}
      </Panel>
      <Panel x={290} y={0} w={270} h={358} on={s(2)}>
        {DX.map((x, i) => <Node key={x} dk={`t05b-near${i + 1}`} x={x} y={50} size={54} icon={top[i]} d={i * 0.3} />)}
        {DX.map((x, i) => <Node key={x} dk={`t05b-near${i + 4}`} x={x} y={280} size={54} icon={low[i]} d={i * 0.3 + 0.2} />)}
        {DX.map((x, i) => <Wire key={x} pts={x === 135 ? [[135, 78], [135, 128]] : [[x, 78], [x, 104], [135, 104], [135, 128]]} on={s(2)} delay={i * 60} head={i === 1 ? 10 : 0} />)}
        {DX.map((x, i) => <Wire key={x} pts={x === 135 ? [[135, 252], [135, 202]] : [[x, 252], [x, 226], [135, 226], [135, 202]]} on={s(2)} delay={i * 60} head={i === 1 ? 10 : 0} />)}
        <Node dk="t05b-fog1" x={135} y={165} size={72} icon="router" lp="pulse" />
        <Tag x={178} y={156} w={86} size={16} align="left">Fog Node</Tag>
        <Tag x={0} y={322} w={270} size={18}>Nearby Devices</Tag>
        {live && RF.map((r) => <Token key={r} cls={r} tone={ORANGE} size={8} />)}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T05-C: parts of a workload placed; readings into one summary */
const XC = [240, 366, 492]
const PART = [TEAL, BLUE, ORANGE]
const RP = XC.map((x, i) => K.ride(`t05c${i}`, [[92, 72], [150, 72], [150, 24], [x, 24], [x, 42]], i * 0.7, i * 0.7 + 1.1, 2.8))
const RS = [K.ride('t05cs', [[256, 74], [320, 74]], 0.8, 1.4, 2.4), K.ride('t05ct', [[386, 74], [460, 74]], 1.5, 2.1, 2.4)]
const T05C: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={170} on={s(1)}>
        <Node dk="t05c-workload1" x={58} y={78} size={68} icon="cubes" label="Workload" ts={16} />
        {XC.map((x, i) => <Wire key={x} pts={[[94, 78], [150, 78], [150, 24], [x, 24], [x, 46]]} on={s(1)} delay={i * 80} />)}
        {([['chip', 'Edge'], ['router', 'Fog'], ['cloud', 'Cloud']] as [Ico3DName, string][]).map(([ic, n], i) => <Node key={n} dk={`t05c-place${i + 1}`} x={XC[i]} y={78} size={60} icon={ic} label={n} ts={16} d={i * 0.3} />)}
        {PART.map((col, i) => <i key={col} data-k={`t05c-part${i + 1}`} style={{ ...box(XC[i] - 32, 142, 64, 10), borderRadius: 9, background: col, zIndex: 4 }} />)}
        {live && <div style={{ position: 'absolute', left: 0, top: 6 }}>{RP.map((r, i) => <Token key={r} cls={r} tone={PART[i]} square size={12} />)}</div>}
      </Panel>
      <Panel x={0} y={188} w={560} h={170} on={s(2)}>
        <div data-k="t05c-data1" style={{ ...box(22, 26, 116, 96), borderRadius: 14, background: '#EDF3FF', zIndex: 3 }}>{Array.from({ length: 24 }, (_, i) => <i key={i} className={live ? BLINK : undefined} style={{ ...box(12 + (i % 6) * 16.4, 12 + Math.floor(i / 6) * 20, 11, 11), borderRadius: 4, background: '#6E9BFF', animationDelay: `${-((i * 5) % 14) / 10}s` }} />)}</div>
        <Tag x={22} y={134} w={116} size={16}>Local Data</Tag>
        {[42, 74, 106].map((y, i) => <Wire key={y} pts={y === 74 ? [[140, 74], [190, 74]] : [[140, y], [166, y], [166, 74], [190, 74]]} on={s(2)} head={y === 74 ? 10 : 0} delay={i * 50} />)}
        <Node dk="t05c-filter1" x={224} y={74} size={66} icon="filter" label="" /><Tag x={164} y={134} w={120} size={16}>Local Filtering</Tag>
        <Wire pts={[[258, 74], [318, 74]]} on={s(2)} />
        <Node dk="t05c-summary1" x={352} y={74} size={62} icon="report" label="" lp="pulse" /><Tag x={292} y={134} w={120} size={16}>Summary</Tag>
        <Wire pts={[[384, 74], [456, 74]]} on={s(2)} />
        <Node dk="t05c-cloud1" x={492} y={74} size={68} icon="cloud" label="" lp="float" /><Tag x={432} y={134} w={120} size={16}>Cloud</Tag>
        {live && RS.map((r) => <Token key={r} cls={r} tone={ORANGE} square />)}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T06: a thousand kilometres there and back; a wider link, the same delay */
const TRIP = [K.ride('t06a', [[104, 62], [456, 62]], 0, 1.1, 2.4), K.ride('t06b', [[456, 88], [104, 88]], 1.2, 2.3, 2.4)]
const LANE = loop('lane', 1.8, '0% { transform: translateX(0); opacity: 0 } 6%,94% { opacity: 1 } 100% { transform: translateX(268px); opacity: 0 }', 'linear')
const T06: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={326}>
      <Panel x={0} y={0} w={560} h={166} on={s(1)}>
        <Node dk="t06-device1" x={64} y={75} size={72} icon="laptop" label="Device" ts={16} />
        <Node dk="t06-region1" x={496} y={75} size={72} icon="cloud" label="Cloud Region" ts={16} w={120} lp="float" />
        <Wire pts={[[104, 62], [456, 62]]} on={s(1)} /><Wire pts={[[456, 88], [104, 88]]} on={s(1)} delay={140} color={ORANGE} />
        <Tag x={180} y={26} w={200} size={19}>1,000 km</Tag>
        <div data-k="t06-trip1" style={{ ...box(150, 108, 260, 40), borderRadius: 12, background: '#FFF1E6', boxShadow: 'inset 0 0 0 1.5px #FFD2B0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, zIndex: 3 }}><Ico3D name="stopwatch" size={28} loop="tilt" /><span style={tag(17)}>About 10 ms Round Trip</span></div>
        {live && <><Token cls={TRIP[0]} tone={BLUE} size={12} /><Token cls={TRIP[1]} tone={ORANGE} size={12} /></>}
      </Panel>
      <Panel x={0} y={182} w={560} h={144} on={s(2)}>
        {([['Bandwidth', 40, 12, 1], ['Extra Bandwidth', 100, 40, 3]] as const).map(([n, y, h, k], i) => (
          <div key={n}>
            <Tag x={18} y={y - 9} w={126} size={16} align="left">{n}</Tag>
            <div data-k={`t06-link${i + 1}`} style={{ ...box(152, y - h / 2, 282, h), borderRadius: 99, background: '#DCE6FB', boxShadow: 'inset 0 0 0 1.5px #A9C2F7', zIndex: 3 }}>
              {Array.from({ length: k }, (_, j) => <i key={j} className={live ? LANE : undefined} style={{ ...box(live ? 2 : 128, h / 2 + (j - (k - 1) / 2) * 12 - 4, 10, 8), borderRadius: 4, background: ORANGE }} />)}
            </div>
          </div>
        ))}
        <Curve straight pts={[[440, 40], [450, 40], [450, 100], [440, 100]]} color="#A9C2F7" width={2.5} on={s(2)} />
        <div style={{ ...box(482, 38, 36, 36), zIndex: 3 }}><Ico3D name="clock" size={36} loop="none" /></div>
        <Tag x={456} y={82} w={90} size={14.5}>Same Delay</Tag>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T06-B: the latency scale */
const T06B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const rows: [Ico3DName, string, number][] = [['mobile', 'On Device', 0], ['chip', 'Edge Node', 26], ['cloud', 'Cloud Region', 270]]
  const PROC = 96
  return (
    <Frame w={560} h={358}>
      <Panel x={0} y={0} w={560} h={358} on={s(1)}>
        {rows.map(([ic, n, v], i) => {
          const y = 20 + i * 96
          return (
            <div key={n}>
              <Node dk={`t06b-place${i + 1}`} x={66} y={y + 30} size={60} icon={ic} label={n} ts={15} w={120} on={s(i + 1)} d={i * 0.3} />
              <Show on={s(i + 1)} style={{ ...box(140, y + 6, 400, 46), zIndex: 3 }}>
                <span style={{ ...box(0, 0, 400, 46), borderRadius: 12, background: '#EDF3FF' }} />
                {v > 0 && <span data-k={`t06b-trip${i + 1}`} style={{ ...box(0, 0, v + 12, 46), borderRadius: '12px 0 0 12px', background: `linear-gradient(180deg,#FFB27D,${ORANGE})`, display: 'grid', placeItems: 'center' }}>{i === 2 && <span style={tag(18, '#FFFFFF')}>At Least About 20 ms</span>}</span>}
                <span data-k={`t06b-processor${i + 1}`} style={{ ...box(v, 0, PROC, 46), borderRadius: 12, background: `linear-gradient(180deg,#5B8CFF,${BLUE})`, display: 'grid', placeItems: 'center' }}><Ico3D name="cpu" size={34} loop={live ? 'pulse' : 'none'} d={i * 0.2} /></span>
              </Show>
              {i === 2 && <Tag x={140} y={y + 62} w={282} size={16} on={s(3)}>2,000 km</Tag>}
            </div>
          )
        })}
        <span style={{ ...box(20, 306, 520, 1.5), background: '#D3DEF6' }} />
        <i style={{ ...box(152, 326, 18, 14), borderRadius: 4, background: ORANGE }} /><Tag x={178} y={324} w={110} size={16} align="left">Round Trip</Tag>
        <i style={{ ...box(316, 326, 18, 14), borderRadius: 4, background: BLUE }} /><Tag x={342} y={324} w={110} size={16} align="left">Processing</Tag>
      </Panel>
    </Frame>
  )
}

export const figures: Record<string, Fig> = { T01, T01B, T02, T03, T03B, T04, T04B, T05, T05B, T05C, T06, T06B }
