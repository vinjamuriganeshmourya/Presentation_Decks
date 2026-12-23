import { Fragment } from 'react'
import { colors } from '@/design/tokens'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { Show, Panel, Plinth, Wire, Token, tag, type Pt } from '@/engine/figkit'
import { K, Frame, loop, useBuild, box, Over, Node, Tag, PULSE, BLINK, BLUE, GREEN, RED, MONO, Chip, Cell, App, Service, Mark, type Fig } from './kit'
import javaMark from '../images/java.png'
import pyMark from '../images/python.svg'

/* CONCEPTS OF MICROSERVICES, sections 4-5 (T18-T32). Same contract as a.tsx. */

/* ---------------------------------------------------------------- T18: which third service? */
const Q18 = loop('ask', 2, '0%,100% { transform: scale(1) } 50% { transform: scale(1.1) }')
const T18: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Service dk="t18-service1" x={20} y={0} w={220} h={150} name="Product Service" icon="package" size={76} ts={18} />
      <Service dk="t18-service2" x={320} y={0} w={220} h={150} name="Order Service" icon="cart" size={76} ts={18} />
      <Wire pts={[[210, 212], [130, 212], [130, 158]]} on={s(3)} dash="2 9" width={3.4} />
      <Wire pts={[[350, 212], [430, 212], [430, 158]]} on={s(3)} dash="2 9" width={3.4} />
      <Show on={s(1)} style={{ ...box(190, 200, 180, 160), zIndex: 4 }}>
        <svg aria-hidden width={180} height={160} style={{ position: 'absolute', inset: 0 }}><rect data-k="t18-new1" x={2} y={2} width={176} height={156} rx={20} fill="#FFFFFF" stroke={BLUE} strokeWidth={3} strokeDasharray="9 9" /></svg>
        <div className={live ? Q18 : undefined} style={{ ...box(0, 0, 180, 160), display: 'grid', placeItems: 'center' }}><span data-k="t18-question1" style={tag(92, BLUE)}>?</span></div>
      </Show>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T19-B: Order Service in the middle */
const L19: [string, string, Ico3DName, number, number][] = [
  ['Payment Service', 'Takes payment for an order', 'coin', 0, 0], ['User Service', 'Sign-up, login, profile', 'user', 0, 236],
  ['Notification Service', 'Sends email or SMS', 'bell', 732, 0], ['Inventory Service', 'Tracks items in stock', 'cubes', 732, 236]]
const W19: Pt[][] = [[[338, 56], [446, 56]], [[338, 284], [392, 284], [392, 100], [446, 100]], [[728, 56], [620, 56]], [[728, 268], [674, 268], [674, 100], [620, 100]], [[728, 304], [620, 304]]]
const R19 = W19.map((w, i) => K.ride(`t19${i}`, w, 0.1 * i, 0.1 * i + 1.3, 2.2))
const T19B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const at = [1, 2, 3, 4, 4]
  return (
    <Frame w={1066} h={340}>
      <Service dk="t19b-order1" x={450} y={0} w={166} h={156} name="Order Service" icon="cart" size={84} ts={19} />
      <Service dk="t19b-product1" x={450} y={206} w={166} h={134} name="Product Service" icon="package" size={68} ts={18} />
      {W19.map((w, i) => <Wire key={i} pts={w} on={s(at[i])} />)}
      {L19.map(([n, job, ic, x, y], i) => (
        <Panel key={n} x={x} y={y} w={334} h={104} on={s(i + 1)}>
          <div data-k={`t19b-service${i + 1}`} style={{ ...box(20, 0, 296, 104), display: 'flex', alignItems: 'center', gap: 16 }}>
            <Plinth size={66}><Ico3D name={ic} size={50} loop="bob" d={i * 0.3} /></Plinth>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><span style={{ ...tag(18), textAlign: 'left' }}>{n}</span><span style={{ ...tag(16, colors.body), textAlign: 'left', fontWeight: 500 }}>{job}</span></span>
          </div>
        </Panel>
      ))}
      {live && R19.map((c) => <Token key={c} cls={c} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T20: Order Service redeployed, Product Service running */
const T20: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={310}>
      <Panel x={0} y={0} w={264} h={310} on edge="#8FDDB2">
        <Node dk="t20-product1" x={132} y={78} size={104} w={200} icon="package" label="Product Service" ts={19} />
        <div style={{ ...box(40, 206, 184, 60), borderRadius: 14, background: '#E3F7EC', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <span className={live ? BLINK : undefined} style={{ width: 14, height: 14, borderRadius: 99, background: GREEN, boxShadow: '0 0 0 5px rgba(34,169,91,0.2)' }} /><span data-k="t20-running1" style={tag(18, '#12703F')}>Running</span>
        </div>
      </Panel>
      <Panel x={296} y={0} w={264} h={310} on={s(1)} edge="#A9C2F7">
        <Node dk="t20-order1" x={132} y={78} size={104} w={200} icon="cart" label="Order Service" ts={19} />
        <Show on={s(4)} style={{ ...box(208, 14, 42, 42), zIndex: 6 }}><span data-k="t20-redeploy1"><Ico3D name="refresh" size={42} loop="spin" /></span></Show>
        {(['gear', 'play', 'stop', 'upload'] as Ico3DName[]).map((ic, i) => (
          <Show key={ic} on={s(3)} delay={i * 60} style={{ ...box(18 + (i % 2) * 118, 184 + Math.floor(i / 2) * 56, 110, 48), zIndex: 4 }}>
            <div data-k={`t20-action${i + 1}`} style={{ height: 48, borderRadius: 12, background: '#EDF3FF', display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px' }}><Ico3D name={ic} size={30} loop="none" /><span style={tag(16)}>{['Build', 'Start', 'Stop', 'Update'][i]}</span></div>
          </Show>
        ))}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T21: a database each */
const ASK21: Pt[] = [[210, 44], [350, 44]], BACK21: Pt[] = [[350, 84], [210, 84]]
const R21 = [K.ride('t21a', ASK21, 0, 0.7, 2.4), K.ride('t21b', [[458, 128], [458, 196]], 0.75, 1.1, 2.4), K.ride('t21c', BACK21, 1.5, 2.2, 2.4)]
const T21: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={310}>
      <Service dk="t21-order1" x={0} y={0} w={204} h={126} name="Order Service" icon="cart" size={66} ts={18} />
      <Service dk="t21-product1" x={356} y={0} w={204} h={126} name="Product Service" icon="package" size={66} ts={18} />
      <Node dk="t21-orderdb1" x={102} y={240} size={74} icon="database" label="Order DB" ts={18} on={s(2)} />
      <Node dk="t21-productdb1" x={458} y={240} size={74} icon="database" label="Product DB" ts={18} on={s(1)} />
      <Wire pts={[[102, 130], [102, 199]]} on={s(2)} /><Wire pts={[[458, 130], [458, 199]]} on={s(1)} />
      <Wire pts={[[176, 130], [176, 240], [417, 240]]} on={s(3)} color={RED} dash="7 8" width={3} />
      <Mark dk="t21-blocked1" x={280} y={240} size={50} on={s(3)} pulse={live} />
      <Tag x={210} y={12} w={140} size={18} on={s(4)}>API</Tag>
      <Wire pts={ASK21} on={s(4)} /><Wire pts={BACK21} on={s(4)} color={GREEN} />
      {live && R21.map((c, i) => <Token key={c} cls={c} tone={i === 2 ? GREEN : BLUE} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T22: request and JSON reply; the team; the languages */
const GO22: Pt[] = [[154, 48], [402, 48]], BK22: Pt[] = [[402, 78], [154, 78]]
const R22 = [K.ride('t22a', GO22, 0, 1, 2.3), K.ride('t22b', BK22, 1.1, 2.1, 2.3)]
const T22: Fig = (p) => {
  const { s, live } = useBuild(p)
  const k = '#9CC2FF', v = '#8CE0B4'
  return (
    <Frame w={560} h={364}>
      <Service dk="t22-order1" x={0} y={0} w={150} h={172} name="Order Service" icon="cart" size={76} ts={17} />
      <Service dk="t22-product1" x={406} y={0} w={154} h={172} name="Product Service" icon="package" size={76} ts={17} />
      <Chip dk="t22-request1" x={208} y={6} w={142} on={s(1)} size={14}>GET /products/1</Chip>
      <Wire pts={GO22} on={s(1)} /><Wire pts={BK22} on={s(1)} color={GREEN} />
      <Show on={s(1)} style={{ ...box(170, 92, 216, 80), zIndex: 4 }}>
        <div data-k="t22-json1" style={{ height: 80, borderRadius: 12, background: '#14224A', padding: '10px 16px', boxSizing: 'border-box', fontFamily: MONO, fontSize: 14, lineHeight: '20px', color: '#E8EEF8', whiteSpace: 'pre', fontVariantLigatures: 'none' }}>
          <div>{'{ '}<span style={{ color: k }}>"id"</span>: <span style={{ color: v }}>1</span>,</div>
          <div>{'  '}<span style={{ color: k }}>"name"</span>: <span style={{ color: v }}>"Laptop"</span>,</div>
          <div style={{ display: 'flex', alignItems: 'center' }}>{'\u00a0\u00a0'}<span style={{ color: k }}>"price"</span>{': '}<i style={{ width: 46, height: 9, borderRadius: 9, background: '#4F6CB5' }} />{' }'}</div>
        </div>
        <span style={{ ...tag(13, '#FFFFFF'), position: 'absolute', right: 12, top: 9 }}>JSON</span>
      </Show>
      <Panel x={0} y={194} w={222} h={170} on={s(2)}>
        {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} data-k={`t22-member${i + 1}`} style={box(23 + (i % 3) * 62, 16 + Math.floor(i / 3) * 56, 52, 52)}><Ico3D name="user" size={52} loop="bob" d={i * 0.2} /></span>)}
        <Tag x={0} y={136} w={222} size={17}>Small Team</Tag>
      </Panel>
      <Panel x={242} y={194} w={318} h={170} on={s(3)}>
        <Node dk="t22-java1" x={84} y={70} size={80} mark={javaMark} label="Products" ts={17} on={s(3)} />
        <Node dk="t22-python1" x={222} y={70} size={80} mark={pyMark} label="Recommendations" ts={17} w={150} on={s(4)} />
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T24: one Order Service, three Product Services */
const Y24 = [0, 126, 252]
const W24: Pt[][] = Y24.map((y) => (y === 126 ? [[192, 180], [312, 180]] : [[192, 180], [252, 180], [252, y + 54], [312, y + 54]]))
const R24 = W24.map((w, i) => K.ride(`t24${i}`, w, i * 0.35, i * 0.35 + 1, 2.2))
const T24: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Service dk="t24-order1" x={0} y={84} w={188} h={192} name="Order Service" icon="cart" size={92} ts={19} />
      {W24.map((w, i) => <Wire key={i} pts={w} on={s(i + 1)} />)}
      {Y24.map((y, i) => (
        <Panel key={y} x={316} y={y} w={244} h={108} on={s(i + 1)}>
          <Node dk={`t24-product${i + 1}`} x={52} y={54} size={62} icon="package" side label="Product Service" ts={17} d={i * 0.3} />
        </Panel>
      ))}
      {live && R24.map((c) => <Token key={c} cls={c} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T25: two teams, two services, in parallel */
const W25: Pt[] = [[132, 128], [132, 166]]
const R25 = [K.ride('t25a', W25, 0, 0.8, 1.6)]
const TYPE = loop('type', 2, '0% { transform: scaleX(0.2) } 60%,100% { transform: scaleX(1) }')
const T25: Fig = (p) => {
  const { s, live } = useBuild(p)
  const side: [string, string, Ico3DName][] = [['Product Team', 'Product Service', 'package'], ['Order Team', 'Order Service', 'cart']]
  return (
    <Frame w={560} h={360}>
      {side.map(([team, name, ic], c) => (
        <div key={team} style={{ ...box(c * 296, 0, 264, 360) }}>
          {[0, 1, 2].map((i) => <Show key={i} on={s(1)} delay={i * 60} style={box(30 + i * 72, 0, 60, 60)}><span data-k={`t25-team${c + 1}-person${i + 1}`}><Plinth size={60}><Ico3D name="user" size={46} loop="bob" d={i * 0.3 + c * 0.2} /></Plinth></span></Show>)}
          <Tag x={0} y={80} w={264} size={19} on={s(1)}>{team}</Tag>
          <Wire pts={[[132, 112], [132, 166]]} on={s(2)} />
          <Panel x={0} y={170} w={264} h={190} on={s(2)}>
            <Node dk={`t25-service${c + 1}`} x={56} y={52} size={64} icon={ic} side label={name} ts={18} />
            <Show on={s(3)} style={{ ...box(20, 98, 224, 72), borderRadius: 12, background: '#14224A' }}>
              {[128, 168, 96].map((w, i) => <span key={i} className={live && i === 2 ? TYPE : undefined} style={{ ...box(18, 16 + i * 16, w, 8), borderRadius: 9, transformOrigin: '0 50%', background: ['#9CC2FF', '#FFC78A', '#8CE0B4'][i] }} />)}
            </Show>
          </Panel>
          {live && <Token cls={R25[0]} />}
        </div>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T27: a method call beside a network call */
const R27 = [K.ride('t27a', [[139, 178], [139, 214]], 0, 0.35, 0.9), K.ride('t27b', [[139, 126], [139, 176]], 0, 1, 2.4)]
const T27: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={364}>
      <Panel x={0} y={0} w={270} h={364} on={s(2)}>
        <App dk="t27-app1" x={20} y={20} w={230} h={324} name="Monolith" />
        <Over>
          <Cell dk="t27-order1" x={79} y={80} w={120} h={96} name="Order" size={48} ts={17} />
          <Wire pts={[[139, 180], [139, 226]]} on={s(2)} /><Tag x={148} y={194} w={92} size={15} on={s(2)}>Method Call</Tag>
          <Cell dk="t27-product1" x={79} y={230} w={120} h={96} name="Product" size={48} ts={17} />
          {live && <Token cls={R27[0]} />}
        </Over>
      </Panel>
      <Panel x={290} y={0} w={270} h={364} on={s(1)}>
        <Tag x={0} y={18} w={270} size={17}>Microservices</Tag>
        <Service dk="t27-orderservice1" x={49} y={48} w={180} h={76} name="Order Service" icon="cart" size={38} ts={16} />
        <Wire pts={[[139, 128], [139, 150]]} on={s(3)} head={0} /><Wire pts={[[139, 214], [139, 262]]} on={s(3)} color={RED} />
        <Show on={s(3)} style={{ ...box(108, 150, 62, 62), zIndex: 6 }}><span data-k="t27-network1"><Plinth size={62}><Ico3D name="globe" size={48} loop="spin" /></Plinth></span></Show>
        <Tag x={176} y={172} w={76} size={16} on={s(3)}>Network</Tag>
        <Mark dk="t27-failed1" x={139} y={234} size={34} on={s(4)} pulse={live} />
        <Service dk="t27-productservice1" x={49} y={266} w={180} h={78} name="Product Service" icon="package" size={38} ts={16} bad={s(4)} />
        {live && <Over z={5}><Token cls={R27[1]} /></Over>}
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T28: the two questions */
const T28_C: Pt[][] = [[[92, 268], [152, 268], [152, 230], [318, 230]], [[92, 292], [152, 292], [152, 324], [318, 324]]]
const R28 = T28_C.map((w, i) => K.ride(`t28${i}`, w, i * 0.3, i * 0.3 + 1.2, 2.2))
const T28: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={364}>
      <Panel x={0} y={0} w={560} h={172} on>
        <Service dk="t28-order1" x={20} y={20} w={150} h={132} name="Order Service" icon="cart" size={66} ts={16} />
        <Wire pts={[[176, 86], [212, 86]]} on={s(1)} head={0} dash="2 9" width={3.4} /><Wire pts={[[286, 86], [336, 86]]} on={s(1)} dash="2 9" width={3.4} />
        <div className={live ? PULSE : undefined} style={{ ...box(214, 50, 70, 70), zIndex: 5 }}><Show on={s(1)}><div data-k="t28-question1" style={{ width: 70, height: 70, borderRadius: 99, background: BLUE, display: 'grid', placeItems: 'center', boxShadow: '0 12px 20px -10px rgba(45,99,251,0.8)' }}><span style={tag(44, '#FFFFFF')}>?</span></div></Show></div>
        {[2, 1, 0].map((i) => (
          <Show key={i} on={s(i ? 2 : 1)} style={{ ...box(342 + i * 16, 36 - i * 13, 164, 118), zIndex: 4 - i }}>
            <div data-k={`t28-copy${i + 1}`} style={{ height: 118, borderRadius: 16, background: i ? '#E4EDFF' : 'linear-gradient(180deg,#FFFFFF,#EEF3FF)', boxShadow: '0 0 0 2px #A9C2F7', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>{!i && <><Ico3D name="package" size={56} loop="bob" /><span style={tag(16)}>Product Service</span></>}</div>
          </Show>
        ))}
      </Panel>
      <Panel x={0} y={192} w={560} h={172} on={s(3)} />
      <Over z={3}>
        <Node dk="t28-client1" x={52} y={270} size={72} w={90} icon="laptop" label="Client" ts={17} on={s(3)} />
        {T28_C.map((w, i) => <Wire key={i} pts={w} on={s(3)} />)}
        <Chip dk="t28-port1" x={200} y={216} w={76} on={s(3)}>8081</Chip><Chip dk="t28-port2" x={200} y={310} w={76} on={s(3)}>8082</Chip>
        <Node dk="t28-product1" x={352} y={230} size={58} icon="package" side label="Product Service" ts={17} on={s(3)} />
        <Node dk="t28-order2" x={352} y={324} size={58} icon="cart" side label="Order Service" ts={17} on={s(3)} />
        {live && R28.map((c) => <Token key={c} cls={c} />)}
      </Over>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T29: one request through three services */
const X29 = [84, 250, 416]
const W29: Pt[][] = [[[58, 78], [81, 78]], [[230, 78], [247, 78]], [[396, 78], [413, 78]]]
const R29 = K.ride('t29', [[58, 78], [414, 78]], 0, 1.7, 2.2)
const T29: Fig = (p) => {
  const { s, live } = useBuild(p)
  const sv: [string, Ico3DName][] = [['Order Service', 'cart'], ['Payment Service', 'coin'], ['Product Service', 'package']]
  return (
    <Frame w={560} h={350}>
      <Node dk="t29-request1" x={28} y={78} size={56} w={70} icon="user" label="Request" ts={16} />
      {sv.map(([n, ic], i) => (
        <Fragment key={n}>
          <Wire pts={W29[i]} on={s(1)} head={9} />
          <Service dk={`t29-service${i + 1}`} x={X29[i]} y={0} w={144} h={160} name={n} icon={ic} size={74} ts={15.5} on={s(1)} bad={i === 1 && s(2)} delay={i * 90} />
          <Wire pts={[[X29[i] + 72, 164], [X29[i] + 72, 246]]} on={s(3)} />
          <Show on={s(3)} style={{ ...box(X29[i] + 32, 250, 80, 80), zIndex: 3 }}><span data-k={`t29-database${i + 1}`}><Plinth size={80}><Ico3D name="database" size={60} loop="bob" d={i * 0.3} /></Plinth></span></Show>
          {i < 2 && <Show on={s(4)} style={{ ...box(X29[i] + 133, 268, 44, 44), zIndex: 4 }}><span data-k={`t29-sync${i + 1}`}><Ico3D name="refresh" size={44} loop="spin" /></span></Show>}
        </Fragment>
      ))}
      <Mark dk="t29-error1" x={X29[1] + 126} y={18} size={40} on={s(2)} pulse={live} />
      {live && <Token cls={R29} size={12} />}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T32: the decision flowchart */
const Diamond = ({ x, y, w, h, text, dk, on }: { x: number; y: number; w: number; h: number; text: string; dk: string; on: boolean }) => (
  <Show on={on} style={{ ...box(x - w / 2, y - h / 2, w, h), zIndex: 3 }}>
    <svg data-k={dk} aria-hidden width={w} height={h} style={{ position: 'absolute', inset: 0, overflow: 'visible', filter: 'drop-shadow(0 12px 12px rgba(31,64,140,0.2))' }}><path d={`M ${w / 2} 3 L ${w - 3} ${h / 2} L ${w / 2} ${h - 3} L 3 ${h / 2} Z`} fill="#FFFFFF" stroke={BLUE} strokeWidth={3} strokeLinejoin="round" /></svg>
    <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}><span style={{ ...tag(18), whiteSpace: 'pre-line', lineHeight: 1.3 }}>{text}</span></div>
  </Show>
)
const Out = ({ x, y, w, h, text, icon, dk, on, solid }: { x: number; y: number; w: number; h: number; text: string; icon: Ico3DName; dk: string; on: boolean; solid?: boolean }) => (
  <Show on={on} style={{ ...box(x - w / 2, y - h / 2, w, h), zIndex: 3 }}>
    <div data-k={dk} style={{ height: h, boxSizing: 'border-box', borderRadius: 18, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 16, justifyContent: 'center', background: solid ? BLUE : 'linear-gradient(180deg,#FFFFFF,#E6EEFF)', boxShadow: `0 0 0 2px ${solid ? BLUE : '#A9C2F7'}, 0 16px 26px -18px rgba(31,64,140,0.7)` }}>
      <Plinth size={56}><Ico3D name={icon} size={42} loop="bob" /></Plinth><span style={{ ...tag(18, solid ? '#FFFFFF' : undefined), whiteSpace: 'pre-line', textAlign: 'left', lineHeight: 1.3 }}>{text}</span>
    </div>
  </Show>
)
const P32: Pt[][] = [[[180, 202], [180, 262]], [[344, 104], [444, 104]], [[612, 202], [612, 262]], [[776, 104], [820, 104]]]
const T32: Fig = (p) => {
  const { s } = useBuild(p)
  return (
    <Frame w={1070} h={350}>
      <Diamond dk="t32-question1" x={180} y={104} w={328} h={196} text={'Is the app small,\nor the team small?'} on={s(1)} />
      <Wire pts={P32[0]} on={s(1)} /><Tag x={192} y={218} w={50} size={18} color={BLUE} align="left" on={s(1)}>Yes</Tag>
      <Out dk="t32-answer1" x={180} y={306} w={290} h={80} icon="cube" text="Choose a monolith" on={s(1)} />
      <Wire pts={P32[1]} on={s(2)} /><Tag x={364} y={72} w={50} size={18} color={BLUE} on={s(2)}>No</Tag>
      <Diamond dk="t32-question2" x={612} y={104} w={328} h={196} text={'Do parts need\nseparate scaling or\nseparate releases?'} on={s(2)} />
      <Wire pts={P32[3]} on={s(3)} /><Tag x={772} y={72} w={50} size={18} color={BLUE} on={s(3)}>Yes</Tag>
      <Out dk="t32-answer2" x={946} y={104} w={244} h={96} icon="cubes" text={'Choose\nmicroservices'} on={s(3)} solid />
      <Wire pts={P32[2]} on={s(4)} /><Tag x={624} y={218} w={50} size={18} color={BLUE} align="left" on={s(4)}>No</Tag>
      <Out dk="t32-answer3" x={612} y={306} w={400} h={80} icon="cube" text={'Stay with a monolith and\nsplit later if needed'} on={s(4)} />
    </Frame>
  )
}

export const figures: Record<string, Fig> = { T18, T19B, T20, T21, T22, T24, T25, T27, T28, T29, T32 }
