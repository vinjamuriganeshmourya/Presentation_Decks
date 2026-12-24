import { Fragment } from 'react'
import { colors } from '@/design/tokens'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { ORANGE, Show, Panel, Plinth, MarkTile, Wire, Token, tag, type Pt } from '@/engine/figkit'
import { K, Area, useBuild, box, Over, Node, Tag, Txt, Card, PULSE, BLUE, GREEN, RED, MONO, MK, Chip, Mark, Code, Grid, Tree, hl, type Pane, type TreeRow, type Fig } from './kit'

/* SERVICE COMMUNICATION WITH RESTTEMPLATE, sections 1-3 (T01-T18) and the data-driven code figures every section uses.
   Every figure is whole inside 2.5 s and lights nothing in step with the points (standing correction 20). Wires are
   computed from the boxes' own numbers; code, SQL and JSON are the TR's (deck.json carries them, gen.py checks them). */

/** a service: its icon, its name as the TR writes it, its port, one line of text */
export function Svc({ x, y, w, h, name, icon, port, text, dk, on = true, size = 76, dim = false }: { x: number; y: number; w: number; h: number; name: string; icon: Ico3DName; port?: string; text?: string; dk: string; on?: boolean; size?: number; dim?: boolean }) {
  return (
    <Card x={x} y={y} w={w} h={h} on={on} dk={dk} tone={dim ? 'grey' : 'white'}>
      <div style={{ position: 'absolute', inset: 0, padding: 14, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, filter: dim ? 'grayscale(1)' : undefined, opacity: dim ? 0.6 : 1 }}>
        <Plinth size={size}><Ico3D name={icon} size={Math.round(size * 0.76)} loop={dim ? 'none' : 'bob'} /></Plinth>
        <span style={tag(17)}>{name}</span>
        {port && <span style={{ padding: '6px 14px', borderRadius: 9, background: '#E9F0FF', boxShadow: 'inset 0 0 0 1.5px #C9D9FB', fontFamily: MONO, fontWeight: 600, fontSize: 15, lineHeight: 1, color: colors.brandDark }}>{port}</span>}
        {text && <span style={{ ...tag(15, colors.body), fontWeight: 500, whiteSpace: 'normal', lineHeight: 1.35 }}>{text}</span>}
      </div>
    </Card>
  )
}

/* ---------------------------------------------------------------- T01: the question between the two services */
const T01: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={586} h={320}>
      <Svc dk="t01-order1" x={0} y={0} w={220} h={320} name="order-service" icon="cart" port="8082" text="Places an order" size={92} />
      <Svc dk="t01-product1" x={366} y={0} w={220} h={320} name="product-service" icon="package" port="8081" text="Gives product details (name, price)" size={92} on={s(2)} />
      <Wire pts={[[226, 160], [258, 160]]} head={0} dash="2 9" width={3.6} on={s(3)} /><Wire pts={[[328, 160], [361, 160]]} dash="2 9" width={3.6} on={s(3)} />
      <div className={live ? PULSE : undefined} style={{ ...box(260, 127, 66, 66), zIndex: 5 }}><Show on={s(3)}><div data-k="t01-question1" style={{ width: 66, height: 66, borderRadius: 99, background: BLUE, display: 'grid', placeItems: 'center', boxShadow: '0 12px 20px -10px rgba(45,99,251,0.8)' }}><span style={tag(40, '#FFFFFF')}>?</span></div></Show></div>
    </Area>
  )
}

/* ---------------------------------------------------------------- T02: one request, one reply */
const R02 = [K.ride('t02a', [[156, 88], [350, 88]], 0, 1.2, 3.2), K.ride('t02b', [[364, 138], [170, 138]], 1.5, 2.7, 3.2)]
const T02: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={520} h={300}>
      <Svc dk="t02-order1" x={0} y={0} w={150} h={300} name="order-service" icon="cart" size={88} />
      <Svc dk="t02-product1" x={370} y={0} w={150} h={300} name="product-service" icon="package" size={88} />
      <Card dk="t02-request1" x={164} y={24} w={192} h={44} tone="blue" on={s(2)}><Tag x={0} y={13} w={192} size={16} color="#FFFFFF">Give Me Product 1</Tag></Card>
      <Wire pts={[[156, 88], [364, 88]]} on={s(2)} /><Wire pts={[[364, 138], [156, 138]]} color={GREEN} on={s(3)} />
      <Card dk="t02-reply1" x={168} y={160} w={184} h={112} on={s(3)}><div style={{ position: 'absolute', inset: '14px 0 0 16px', fontFamily: MONO, fontSize: 15, lineHeight: '21px', whiteSpace: 'pre' }}>{['{', '  name: "Laptop",', '  price: 55000', '}'].map((t) => <div key={t}>{hl(t)}</div>)}</div></Card>
      {live && <><Token cls={R02[0]} /><Token cls={R02[1]} tone={GREEN} /></>}
    </Area>
  )
}

/* ---------------------------------------------------------------- T03: the restaurant row over the microservices row */
const X03 = [250, 590, 960]
const R03 = [0, 1].flatMap((r) => { const y = r ? 228 : 58; return [K.ride(`t03a${r}`, [[X03[0] + 48, y - 8], [X03[1] - 52, y - 8]], 0, 0.9, 4), K.ride(`t03b${r}`, [[X03[1] + 48, y - 8], [X03[2] - 52, y - 8]], 1, 1.9, 4), K.ride(`t03c${r}`, [[X03[2] - 48, y + 12], [X03[1] + 52, y + 12]], 2, 2.9, 4), K.ride(`t03d${r}`, [[X03[1] - 48, y + 12], [X03[0] + 52, y + 12]], 3, 3.8, 4)] })
const T03: Fig = (p) => {
  const { s, live } = useBuild(p)
  const rows: { name: string; ask: string; n: [Ico3DName, string, string?][] }[] = [
    { name: 'Restaurant', ask: 'Waiter Asking The Kitchen', n: [['user', 'Customer'], ['cloche', 'Waiter'], ['pan', 'Kitchen']] },
    { name: 'Microservices', ask: 'Service-To-Service Communication', n: [['laptop', 'Client', '(Browser, Postman, mobile app)'], ['cart', 'order-service'], ['package', 'product-service']] },
  ]
  return (
    <Area w={1070} h={316}>
      {rows.map((r, i) => {
        const y0 = i * 170, cy = y0 + 58, on = s(i ? 2 : 1)
        return (
          <Fragment key={r.name}>
            <Card dk={`t03-row${i + 1}`} x={0} y={y0} w={1070} h={146} on={on} z={1} />
            <Card dk={`t03-name${i + 1}`} x={20} y={y0 + 50} w={134} h={46} tone="blue" on={on}><Tag x={0} y={14} w={134} size={16} color="#FFFFFF">{r.name}</Tag></Card>
            {r.n.map(([ic, l, sub], j) => <Fragment key={l}><Node dk={`t03-node${i * 3 + j + 1}`} x={X03[j]} y={cy} size={80} w={180} icon={ic} label={l} ts={17} on={on} d={j * 0.3} />{sub && <Txt x={X03[j] - 120} y={y0 + 122} w={240} size={14} on={on}>{sub}</Txt>}</Fragment>)}
            {[0, 1].map((j) => <Fragment key={j}><Wire pts={[[X03[j] + 46, cy - 8], [X03[j + 1] - 46, cy - 8]]} on={on} /><Wire pts={[[X03[j + 1] - 46, cy + 12], [X03[j] + 46, cy + 12]]} color={GREEN} on={on} /></Fragment>)}
            <Tag x={X03[1] + 46} y={cy - 36} w={278} size={15.5} on={on}>{r.ask}</Tag>
          </Fragment>
        )
      })}
      {live && R03.map((c, i) => <Token key={c} cls={c} tone={i % 4 > 1 ? GREEN : BLUE} />)}
    </Area>
  )
}

/* ---------------------------------------------------------------- T05: one order, three lanes */
const L05 = [64, 293, 522]
const R05 = [K.ride('t05a', [[70, 134], [281, 134]], 0, 0.8, 5), K.ride('t05b', [[299, 184], [510, 184]], 1, 1.8, 5), K.ride('t05c', [[516, 262], [305, 262]], 2.3, 3.1, 5), K.ride('t05d', [[287, 350], [76, 350]], 3.8, 4.6, 5)]
const T05: Fig = (p) => {
  const { s, live } = useBuild(p)
  const lane: [string, string?, Ico3DName?][] = [['Postman'], ['order-service', '8082', 'cart'], ['product-service', '8081', 'package']]
  return (
    <Area w={586} h={366}>
      {lane.map(([n, port, ic], i) => (
        <Fragment key={n}>
          <div style={{ ...box(L05[i] - 1.5, 100, 3, 266), background: '#C9D9FB', borderRadius: 3 }} />
          <Node dk={`t05-lane${i + 1}`} x={L05[i]} y={27} size={54} icon={ic} mark={ic ? undefined : MK.postman} label={n} ts={16} />
          {port && <Tag x={L05[i] - 40} y={83} w={80} size={14} color={colors.brandDark}>{port}</Tag>}
        </Fragment>
      ))}
      <Wire pts={[[70, 134], [287, 134]]} on={s(1)} /><Tag x={64} y={110} w={229} size={15} on={s(1)}>Product 1, Quantity 2</Tag>
      <Wire pts={[[299, 184], [516, 184]]} on={s(2)} width={4} head={13} color={ORANGE} /><Chip dk="t05-get1" x={331} y={146} w={152} on={s(2)}>GET /products/1</Chip>
      <Chip dk="t05-productdb1" x={468} y={204} w={108} on={s(3)} size={14}>product_db</Chip>
      <Wire pts={[[516, 262], [299, 262]]} color={GREEN} on={s(3)} /><Tag x={299} y={238} w={169} size={15} on={s(3)}>Laptop, 55000</Tag>
      <Chip dk="t05-total1" x={235} y={282} w={116} on={s(4)} solid>55000 × 2</Chip><Chip dk="t05-orderdb1" x={363} y={282} w={96} on={s(4)} size={14}>order_db</Chip><Wire pts={[[351, 296], [362, 296]]} head={0} on={s(4)} />
      <Wire pts={[[287, 350], [70, 350]]} color={GREEN} on={s(5)} /><Tag x={64} y={326} w={229} size={15} on={s(5)}>Order Placed</Tag>
      {live && R05.map((c, i) => <Token key={c} cls={c} tone={i === 1 ? ORANGE : i > 1 ? GREEN : BLUE} />)}
    </Area>
  )
}

/* ---------------------------------------------------------------- T06-B: a waiting gap against parallel work */
const R06 = [K.ride('t06a', [[130, 86], [550, 86]], 0.2, 3.2, 3.6), K.ride('t06b', [[130, 246], [550, 246]], 0.2, 3.2, 3.6)]
const T06B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const seg = (x: number, y: number, w: number, bg: string, t: string, c: string, dk: string, border = 'none') => <div data-k={dk} style={{ ...box(x, y, w, 46), borderRadius: 12, background: bg, boxShadow: border, display: 'grid', placeItems: 'center' }}><span style={tag(15, c)}>{t}</span></div>
  return (
    <Area w={596} h={320}>
      <Panel x={0} y={0} w={596} h={150} on><Node dk="t06-sync1" x={62} y={64} size={66} w={120} icon="phone" label="Synchronous" ts={15.5} /></Panel>
      <Panel x={0} y={170} w={596} h={150} on><Node dk="t06-async1" x={62} y={64} size={66} w={120} icon="chat" label="Asynchronous" ts={15.5} /></Panel>
      <Show on={s(1)} style={{ position: 'absolute', inset: 0, zIndex: 4 }}>
        {seg(130, 40, 150, BLUE, 'Send A Request', '#FFFFFF', 't06-send1')}
        {seg(284, 40, 180, 'repeating-linear-gradient(135deg,#F3F5FA 0 9px,#E4E9F4 9px 18px)', 'Wait For The Reply', '#5A6B88', 't06-wait1', 'inset 0 0 0 1.5px #C6D1E6')}
        {seg(468, 40, 108, GREEN, 'Reply', '#FFFFFF', 't06-reply1')}
      </Show>
      <Show on={s(2)} style={{ position: 'absolute', inset: 0, zIndex: 4 }}>
        {seg(130, 210, 150, BLUE, 'Send A Message', '#FFFFFF', 't06-send2')}
        {seg(284, 210, 292, '#D6E3FF', 'Continue', colors.brandDark, 't06-continue1')}
        <Tag x={390} y={186} w={186} size={15} color="#15803D">Reply Comes Later</Tag>
      </Show>
      <div style={{ ...box(130, 98, 446, 4), borderRadius: 9, background: '#CBD9F8', zIndex: 4 }} /><div style={{ ...box(130, 268, 446, 4), borderRadius: 9, background: '#CBD9F8', zIndex: 4 }} />
      {live && <div style={{ position: 'absolute', left: 0, top: 14 }}><Token cls={R06[0]} /></div>}
      {live && <div style={{ position: 'absolute', left: 0, top: 24 }}><Token cls={R06[1]} /></div>}
    </Area>
  )
}

/* ---------------------------------------------------------------- T07: four tools under one banner; the cards are the points */
const X07 = (i: number) => i * 272.5
const T07: Fig = (p) => {
  const { s, lit, held } = useBuild(p)
  const list = p.items as { name: string; text: string; ico: Ico3DName }[]
  return (
    <Area w={1070} h={308}>
      <Card dk="t07-banner1" x={0} y={0} w={1070} h={54} tone="blue"><Tag x={0} y={16} w={1070} size={19} color="#FFFFFF">Call Another Service Over HTTP</Tag></Card>
      {list.map((it, i) => (
        <Fragment key={it.name}>
          <Wire pts={[[X07(i) + 126, 58], [X07(i) + 126, 84]]} on={s(i + 1)} />
          <Card dk={`t07-tool${i + 1}`} x={X07(i)} y={90} w={252.5} h={218} on={s(i + 1)} lit={!held && lit === i + 1}>
            <div style={{ position: 'absolute', inset: 0, padding: '20px 20px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <Plinth size={72}><Ico3D name={it.ico} size={54} loop="bob" d={i * 0.3} /></Plinth><span style={tag(19)}>{it.name}</span>
              <span style={{ ...tag(16, colors.body), fontWeight: 500, whiteSpace: 'normal', lineHeight: 1.35 }}>{it.text}</span>
            </div>
          </Card>
        </Fragment>
      ))}
    </Area>
  )
}

/* ---------------------------------------------------------------- T08: the same call, four lengths */
const T08: Fig = (p) => {
  const { s } = useBuild(p)
  const list = p.items as { name: string; code: string }[]
  return (
    <Area w={1070} h={300}>
      {list.map((it, i) => (
        <Fragment key={it.name}>
          <Card dk={`t08-tool${i + 1}`} x={0} y={i * 78} w={126} h={62} on={s(i + 1)} tone="blue"><Tag x={0} y={22} w={126} size={16} color="#FFFFFF">{it.name}</Tag></Card>
          <Show on={s(i + 1)} delay={80} style={{ ...box(138, i * 78, it.code.length * 8.1 + 32, 62), zIndex: 3 }}><div data-k={`t08-code${i + 1}`} style={{ height: 62, borderRadius: 14, background: '#FFFFFF', boxShadow: '0 0 0 1.5px #C4D5FA, 0 14px 24px -18px rgba(31,64,140,0.6)', display: 'flex', alignItems: 'center', padding: '0 15px', boxSizing: 'border-box', fontFamily: MONO, fontSize: 13.5, whiteSpace: 'pre', fontVariantLigatures: 'none' }}>{hl(it.code)}</div></Show>
        </Fragment>
      ))}
    </Area>
  )
}

/* ---------------------------------------------------------------- T10: two steps to learn, two tools to recognise */
const R10 = K.ride('t10', [[368, 120], [424, 120]], 0, 1.2, 1.8)
const T10: Fig = (p) => {
  const { s, live } = useBuild(p)
  const step = (x: number, part: string, name: string, text: string, ic: Ico3DName, on: boolean, dk: string) => (
    <Card dk={dk} x={x} y={0} w={360} h={250} on={on} lit>
      <div style={{ position: 'absolute', inset: 0, padding: 20, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 13 }}>
        <span style={{ ...tag(16, '#FFFFFF'), background: BLUE, borderRadius: 99, padding: '8px 18px' }}>{part}</span><Plinth size={76}><Ico3D name={ic} size={58} loop="bob" /></Plinth><span style={tag(21)}>{name}</span>
        <span style={{ ...tag(16, colors.body), fontWeight: 500, whiteSpace: 'normal', lineHeight: 1.35 }}>{text}</span>
      </div>
    </Card>
  )
  return (
    <Area w={1070} h={250}>
      {step(0, 'Part 1 (Today)', 'RestTemplate', 'Easiest way to understand a service call', 'phone', s(1), 't10-part1')}
      <Wire pts={[[368, 120], [426, 120]]} width={3.4} head={12} on={s(2)} />
      {step(434, 'Part 2', 'Feign Client', 'Cleaner, used in most microservice projects', 'plugin', s(2), 't10-part2')}
      <Card dk="t10-later1" x={830} y={0} w={240} h={250} tone="grey" on={s(3)}>
        <div style={{ position: 'absolute', inset: 0, padding: 20, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 13 }}>
          <span style={{ display: 'flex', gap: 14, filter: 'grayscale(1)', opacity: 0.55 }}><Plinth size={62}><Ico3D name="wave" size={46} loop="none" /></Plinth><Plinth size={62}><Ico3D name="link" size={46} loop="none" /></Plinth></span>
          <span style={tag(17, '#66758F')}>WebClient / RestClient</span><span style={{ ...tag(15, '#66758F'), fontWeight: 500, whiteSpace: 'normal', lineHeight: 1.35 }}>Names only; easy to pick up later</span>
        </div>
      </Card>
      {live && <Token cls={R10} />}
    </Area>
  )
}

/* ---------------------------------------------------------------- T11: send the request, turn the JSON into an object */
const J11: Pt[] = [[572, 176], [572, 262], [452, 262]], O11: Pt[] = [[174, 262], [54, 262], [54, 176]]
const R11 = [K.ride('t11a', [[100, 90], [218, 90]], 0, 0.6, 5), K.ride('t11b', [[322, 90], [518, 90]], 0.8, 1.6, 5), K.ride('t11c', J11, 1.9, 2.8, 5), K.ride('t11d', [[362, 262], [270, 262]], 3, 3.5, 5), K.ride('t11e', O11, 3.7, 4.6, 5)]
const T11: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={626} h={330}>
      <Node dk="t11-java1" x={54} y={90} size={84} w={108} icon="code" label="Java Code" ts={16.5} />
      <Node dk="t11-resttemplate1" x={270} y={90} size={92} w={140} icon="phone" label="RestTemplate" ts={16.5} on={s(1)} />
      <Node dk="t11-product1" x={566} y={90} size={84} w={130} icon="package" label="product-service" ts={16.5} on={s(1)} />
      <Wire pts={[[100, 90], [220, 90]]} on={s(1)} /><Wire pts={[[322, 90], [520, 90]]} on={s(1)} />
      <Chip dk="t11-url1" x={314} y={0} w={312} h={32} size={13} on={s(1)}>GET http://localhost:8081/products/1</Chip>
      <Wire pts={J11} color={GREEN} on={s(2)} />
      <Node dk="t11-json1" x={408} y={262} size={78} icon="api" label="JSON" ts={16.5} on={s(2)} />
      <Wire pts={[[364, 262], [268, 262]]} color={GREEN} on={s(2)} />
      <Node dk="t11-object1" x={222} y={262} size={78} icon="object" label="Java Object" ts={16.5} on={s(2)} />
      <Wire pts={O11} color={GREEN} on={s(2)} />
      {live && R11.map((c, i) => <Token key={c} cls={c} tone={i > 1 ? GREEN : BLUE} />)}
    </Area>
  )
}

/* ---------------------------------------------------------------- T13-B: each its own database; the direct read is stopped */
const R13 = [K.ride('t13a', [[202, 70], [398, 70]], 0, 1, 3), K.ride('t13b', [[404, 104], [208, 104]], 1.4, 2.4, 3)]
const T13B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={606} h={330}>
      <Svc dk="t13-order1" x={0} y={0} w={196} h={170} name="order-service" icon="cart" port="8082" size={66} />
      <Svc dk="t13-product1" x={410} y={0} w={196} h={170} name="product-service" icon="package" port="8081" size={66} />
      <Chip dk="t13-api1" x={214} y={26} w={178} size={14} on={s(2)}>GET /products/{'{id}'}</Chip>
      <Wire pts={[[202, 70], [404, 70]]} on={s(2)} /><Wire pts={[[404, 104], [202, 104]]} color={GREEN} on={s(2)} />
      <Wire pts={[[60, 176], [60, 228]]} on={s(1)} /><Wire pts={[[508, 176], [508, 228]]} on={s(1)} />
      <Node dk="t13-orderdb1" x={60} y={268} size={74} icon="database" label="order_db" ts={16} on={s(1)} /><Node dk="t13-productdb1" x={508} y={268} size={74} icon="database" label="product_db" ts={16} on={s(1)} />
      <Wire pts={[[150, 176], [150, 268], [462, 268]]} color={RED} dash="7 7" on={s(1)} /><Mark dk="t13-stop1" x={304} y={268} size={46} on={s(1)} pulse={live} />
      {live && <><Token cls={R13[0]} /><Token cls={R13[1]} tone={GREEN} /></>}
    </Area>
  )
}

/* ---------------------------------------------------------------- T15: down the layers and back up */
const Y15 = (i: number) => i * 78
const R15 = [K.ride('t15a', [0, 1, 2, 3, 4].map((i) => [130, Y15(i) + 28] as Pt), 0, 2, 4.4), K.ride('t15b', [4, 3, 2, 1, 0].map((i) => [170, Y15(i) + 28] as Pt), 2.2, 4.2, 4.4)]
const T15: Fig = (p) => {
  const { s, live } = useBuild(p)
  const n: [string, Ico3DName | '', string][] = [['HTTP Request', 'globe', 'request'], ['Controller', 'api', 'controller'], ['Service', 'gear', 'service'], ['Repository', 'layers', 'repository'], ['MySQL', '', 'mysql']]
  return (
    <Area w={666} h={368}>
      {n.map(([l, ic, dk], i) => (
        <Fragment key={l}>
          <Card dk={`t15-${dk}1`} x={0} y={Y15(i)} w={300} h={56} on={s(Math.min(3, i + 1))} z={3}>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 14, padding: '0 8px' }}>{ic ? <Plinth size={42}><Ico3D name={ic} size={32} loop="bob" d={i * 0.2} /></Plinth> : <MarkTile src={MK.mysql} size={42} />}<span style={tag(18)}>{l}</span></div>
          </Card>
          {i > 0 && <><Wire pts={[[210, Y15(i) - 21], [210, Y15(i) - 2]]} head={8} on={s(Math.min(3, i + 1))} /><Wire pts={[[250, Y15(i) - 1], [250, Y15(i) - 20]]} head={8} color={GREEN} on={s(Math.min(3, i + 1))} /></>}
        </Fragment>
      ))}
      <Wire pts={[[306, Y15(2) + 18], [380, Y15(2) + 18], [380, 106], [426, 106]]} on={s(3)} dash="2 8" /><Wire pts={[[306, Y15(2) + 38], [380, Y15(2) + 38], [380, 262], [426, 262]]} on={s(3)} dash="2 8" />
      <Node dk="t15-dto1" x={476} y={106} size={88} side icon="api" label="DTO" ts={19} on={s(3)} /><Node dk="t15-entity1" x={476} y={262} size={88} side icon="object" label="Entity" ts={19} on={s(3)} />
      {live && <Over><div style={{ position: 'absolute', left: 80, top: 0 }}><Token cls={R15[0]} /><Token cls={R15[1]} tone={GREEN} /></div></Over>}
    </Area>
  )
}

/* ---------------------------------------------------------------- package trees */
const TreeFig: Fig = (p) => {
  const { s } = useBuild(p)
  const rows = p.rows as TreeRow[], rh = Number(p.rh ?? 32), w = Number(p.w)
  return <Area w={w} h={48 + rh * rows.length}><Tree dk={`${p.id}-tree1`} x={0} y={0} w={w} rows={rows} rh={rh} on={s(1)} /></Area>
}

/* ---------------------------------------------------------------- code windows, side by side */
const CodeFig: Fig = (p) => {
  const { s } = useBuild(p)
  const panes = p.panes as Pane[], gap = Number(p.gap ?? 18), W = Number(p.w)
  /* `paneH`: the windows made this tall, to end level with the points beside them */
  const H = Number(p.paneH ?? Math.max(...panes.map((q) => 48 + q.lines.length * Math.round((q.size ?? 14) * 1.47))))
  let x = 0
  return <Area w={W} h={H}>{panes.map((q, i) => { const w = q.w ?? (W - gap * (panes.length - 1)) / panes.length, at = x; x += w + gap; return <Code key={i} dk={`${p.id}-code${i + 1}`} x={at} y={0} w={w} h={p.even || p.paneH ? H : undefined} pane={q} on={s(i + 1)} /> })}</Area>
}

/* ---------------------------------------------------------------- T17: the SQL and its three rows */
const T17: Fig = (p) => {
  const { s } = useBuild(p)
  const pane = p.pane as Pane, g = p.grid as { cols: string[]; rows: (string | number)[][] }, h = 48 + pane.lines.length * 21
  return (
    <Area w={1070} h={h}>
      <Code dk="t17-sql1" x={0} y={0} w={618} pane={pane} on={s(1)} />
      <Wire pts={[[624, h / 2], [676, h / 2]]} on={s(2)} width={3.2} head={12} />
      <Grid dk="t17-grid1" x={684} y={h / 2 - 98} w={386} title="product" cols={g.cols} rows={g.rows} keyCol={0} size={15} rh={37} weights={[0.7, 1.4, 1]} on={s(2)} />
    </Area>
  )
}

/* ---------------------------------------------------------------- T18: an empty table, and the word that cannot name it */
const T18: Fig = (p) => {
  const { s, live } = useBuild(p)
  const pane = p.pane as Pane, h = 48 + pane.lines.length * 21
  return (
    <Area w={1070} h={h}>
      <Code dk="t18-sql1" x={0} y={0} w={486} pane={pane} on={s(1)} />
      <Grid dk="t18-table1" x={506} y={0} w={564} title="orders" cols={p.cols as string[]} rows={[]} empty={2} keyCol={0} size={13} rh={30} weights={[0.62, 1, 1.18, 0.9, 1.1]} on={s(1)} />
      <Card dk="t18-order1" x={506} y={h - 78} w={272} h={78} tone="bad" on={s(2)}><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}><span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 25, color: RED, textDecoration: 'line-through', textDecorationThickness: 3 }}>ORDER</span><span className={live ? PULSE : undefined} style={{ display: 'grid' }}><Ico3D name="cross" size={38} loop="none" /></span></div></Card>
      <Card dk="t18-orders1" x={798} y={h - 78} w={272} h={78} on={s(2)}><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}><span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 25, color: colors.brandDark }}>orders</span><span className={live ? PULSE : undefined} style={{ display: 'grid' }}><Ico3D name="check" size={38} loop="none" /></span></div></Card>
    </Area>
  )
}
export const figures: Record<string, Fig> = { T01, T02, T03, T05, T06B, T07, T08, T10, T11, T13B, T15, TreeFig, CodeFig, T17, T18 }
