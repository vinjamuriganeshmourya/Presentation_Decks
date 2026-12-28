import { Fragment, type ReactNode } from 'react'
import { colors } from '@/design/tokens'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { ORANGE, Show, Plinth, Wire, Token, tag, type Pt } from '@/engine/figkit'
import { K, Area, loop, useBuild, box, Node, Tag, Card, PULSE, BLINK, BLUE, GREEN, RED, MONO, MK, Chip, Box, Code, Tree, Lines, Num, hl, rowOf, TONE, type Pane, type TreeRow, type Fig } from './kit'

/* SERVICE COMMUNICATION WITH FEIGN, every 2D figure (T01-T28). Each is whole inside 2.5 s and lights nothing in step with
   the points (course skill J1). Code, XML and JSON are the TR's (deck.json carries them, gen.py checks them). Svc,
   TreeFig, CodeFig, the Postman window and the step flow come from Service Communication with RestTemplate. */
const P = (p: Record<string, unknown>, k = 'pane') => p[k] as Pane
const col = { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } as const
const mono = (size: number, color: string = colors.brandDark, weight = 600) => ({ fontFamily: MONO, fontWeight: weight, fontSize: size, color, whiteSpace: 'nowrap', fontVariantLigatures: 'none' }) as const

/** a service: its icon, its name as the TR writes it, its port, anything under it */
function Svc({ x, y, w, h, name, icon, port, dk, on = true, size = 76, children }: { x: number; y: number; w: number; h: number; name: string; icon: Ico3DName; port?: string; dk: string; on?: boolean; size?: number; children?: ReactNode }) {
  return (
    <Card x={x} y={y} w={w} h={h} on={on} dk={dk}>
      <div style={{ ...col, padding: 14, boxSizing: 'border-box', gap: 10 }}>
        <Plinth size={size}><Ico3D name={icon} size={Math.round(size * 0.76)} loop="bob" /></Plinth>
        <span style={tag(17)}>{name}</span>
        {port && <span style={{ ...mono(15), padding: '6px 14px', borderRadius: 9, background: '#E9F0FF', boxShadow: 'inset 0 0 0 1.5px #C9D9FB', lineHeight: 1 }}>{port}</span>}
        {children}
      </div>
    </Card>
  )
}
/** what nobody writes by hand: a dotted box */
const Dotted = ({ x, y, w, h, on, dk, children }: { x: number; y: number; w: number; h: number; on: boolean; dk: string; children: ReactNode }) => (
  <Show on={on} style={{ ...box(x, y, w, h), zIndex: 3 }}><div data-k={dk} style={{ position: 'absolute', inset: 0, borderRadius: 16, background: '#F4F8FF', border: `2.5px dashed ${BLUE}`, boxSizing: 'border-box' }} />{children}</Show>
)

/* ---------------------------------------------------------------- T01-B: the two services, the two lines beneath order-service */
const R01 = [K.ride('t01a', [[306, 78], [758, 78]], 0, 1.1, 3), K.ride('t01b', [[764, 112], [312, 112]], 1.4, 2.5, 3)]
const T01B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={1070} h={330}>
      <Svc dk="t01-order1" x={0} y={0} w={300} h={190} name="order-service" icon="cart" port="8082" size={80} />
      <Svc dk="t01-product1" x={770} y={0} w={300} h={190} name="product-service" icon="package" port="8081" size={80} />
      <Wire pts={[[306, 78], [764, 78]]} on={s(1)} /><Wire pts={[[764, 112], [306, 112]]} color={GREEN} on={s(1)} />
      <Wire pts={[[150, 194], [150, 228]]} on={s(2)} />
      <Code dk="t01-code1" x={0} y={234} w={840} pane={P(p)} on={s(2)} />
      {live && <><Token cls={R01[0]} /><Token cls={R01[1]} tone={GREEN} /></>}
    </Area>
  )
}

/* ---------------------------------------------------------------- T03: the interface, the hidden class, the service */
const R03 = [K.ride('t03a', [[160, 0], [190, 0]], 0, 0.7, 2.4), K.ride('t03b', [[355, 0], [385, 0]], 0.9, 1.6, 2.4)]
const T03: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={546} h={330}>
      <Code dk="t03-code1" x={0} y={0} w={546} pane={P(p)} on={s(1)} />
      <Wire pts={[[78, 76], [78, 108]]} on={s(1)} />
      <Card dk="t03-interface1" x={0} y={114} w={156} h={216} on={s(1)}>
        <div style={{ ...col, gap: 11 }}><Plinth size={72}><Ico3D name="code" size={54} loop="bob" /></Plinth><span style={tag(17)}>Interface</span><span style={mono(14, '#0F766E')}>@FeignClient</span><span style={mono(14, '#0F766E')}>@GetMapping</span></div>
      </Card>
      <Dotted dk="t03-generated1" x={195} y={114} w={156} h={216} on={s(2)}><div style={{ ...col, gap: 13 }}><Plinth size={72}><Ico3D name="gear" size={54} loop="spin" /></Plinth><span style={tag(17)}>Generated Class</span></div></Dotted>
      <Svc dk="t03-product1" x={390} y={114} w={156} h={216} name="product-service" icon="package" size={72} on={s(3)} />
      <Wire pts={[[160, 222], [191, 222]]} on={s(2)} /><Wire pts={[[355, 222], [386, 222]]} on={s(3)} />
      {live && <div style={{ position: 'absolute', left: 0, top: 222 }}>{R03.map((c) => <Token key={c} cls={c} />)}</div>}
    </Area>
  )
}

/* ---------------------------------------------------------------- T04: digits typed every time, a contact tapped */
const DIAL = [1, 4, 8, 5, 10, 7, 3, 6]
const D04 = 4.4
const at = (i: number) => ((0.3 + i * 0.36) / D04) * 100
const DOT04 = DIAL.map((_, i) => loop(`t04dot${i}`, D04, `0%, ${at(i).toFixed(1)}% { opacity: 0 } ${(at(i) + 1.5).toFixed(1)}%, 92% { opacity: 1 } 97%, 100% { opacity: 0 }`, 'linear'))
const KEY04 = DIAL.map((_, i) => loop(`t04key${i}`, D04, `0%, ${(at(i) - 2).toFixed(1)}% { opacity: 0 } ${at(i).toFixed(1)}%, ${(at(i) + 4).toFixed(1)}% { opacity: 1 } ${(at(i) + 7).toFixed(1)}%, 100% { opacity: 0 }`, 'linear'))
const TAP04 = loop('t04tap', 2.2, '0%, 20% { transform: scale(0.3); opacity: 0 } 34% { transform: scale(0.6); opacity: 0.75 } 70%, 100% { transform: scale(1.5); opacity: 0 }', 'ease-out')
const Phone = ({ x, y, dk, children }: { x: number; y: number; dk: string; children: ReactNode }) => (
  <div data-k={dk} style={{ ...box(x, y, 148, 306), borderRadius: 24, background: '#16244D', boxShadow: '0 18px 28px -16px rgba(16,32,58,0.7)' }}>
    <div style={{ ...box(7, 7, 134, 292), borderRadius: 18, background: '#FFFFFF', overflow: 'hidden' }}>{children}</div>
    <div style={{ ...box(54, 13, 40, 8), borderRadius: 9, background: '#16244D' }} />
  </div>
)
const T04: Fig = (p) => {
  const { lit, held, live } = useBuild(p)
  const list = p.items as { name: string; says: string[] }[]
  return (
    <Area w={1070} h={346}>
      {list.map((it, i) => (
        <Card key={it.name} dk={`t04-tool${i + 1}`} x={i * 580} y={0} w={i ? 490 : 560} h={346}>
          <Phone dk={`t04-phone${i + 1}`} x={18} y={20}>
            {i === 0 ? (
              <>
                <div style={{ ...box(8, 32, 118, 40), borderRadius: 10, background: '#EEF3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>{DIAL.map((_, k) => <i key={k} className={live ? DOT04[k] : undefined} style={{ width: 8, height: 8, borderRadius: 9, background: BLUE }} />)}</div>
                {'123456789*0#'.split('').map((d, k) => { const q = DIAL.indexOf(k); return <div key={d} style={{ ...box(8 + (k % 3) * 41, 84 + Math.floor(k / 3) * 41, 36, 36), borderRadius: 99, background: '#E7EEFD', display: 'grid', placeItems: 'center' }}>{q >= 0 && live && <span className={KEY04[q]} style={{ position: 'absolute', inset: 0, borderRadius: 99, background: ORANGE, opacity: 0 }} />}<span style={{ ...tag(16), position: 'relative' }}>{d}</span></div> })}
                <div style={{ ...box(46, 249, 42, 34), borderRadius: 99, background: GREEN, display: 'grid', placeItems: 'center' }}><Ico3D name="phone" size={24} loop="none" /></div>
              </>
            ) : (
              <>
                {[0, 2, 3].map((k) => <div key={k} style={{ ...box(8, 38 + k * 60, 118, 50), borderRadius: 12, background: '#F5F8FF' }}><div style={{ ...box(8, 11, 28, 28), borderRadius: 99, background: '#CBD9F8' }} /><Lines x={46} y={16} ws={[58, 40]} gap={12} h={6} /></div>)}
                <div data-k="t04-contact1" style={{ ...box(5, 95, 124, 56), borderRadius: 13, background: '#E3ECFD', boxShadow: `inset 0 0 0 2px ${BLUE}` }}><div style={{ ...box(8, 13, 30, 30) }}><Ico3D name="package" size={30} loop="bob" /></div><span style={{ ...tag(14), position: 'absolute', left: 46, top: 11, whiteSpace: 'normal', textAlign: 'left', width: 70, lineHeight: 1.2 }}>Product Service</span>{live && <span aria-hidden className={TAP04} style={{ ...box(80, 8, 40, 40), borderRadius: 99, background: ORANGE, opacity: 0 }} />}</div>
              </>
            )}
          </Phone>
          <div style={{ ...box(182, 20, i ? 290 : 360, 306), display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ height: 48, display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}><Plinth size={48}><Ico3D name={i ? 'plugin' : 'phone'} size={36} loop="bob" /></Plinth><span style={tag(21)}>{it.name}</span></div>
            {it.says.map((t, j) => { const hot = !held && lit === j * 2 + i + 1; return <div key={j} data-k={`t04-line${j * 2 + i + 1}`} style={{ flex: 1, borderRadius: 14, display: 'flex', alignItems: 'center', padding: '0 14px', background: hot ? 'linear-gradient(180deg,#F4F8FF,#E3ECFD)' : '#FFFFFF', boxShadow: hot ? `inset 0 0 0 2px ${BLUE}` : 'inset 0 0 0 1.5px #DCE5F5', transition: 'background 420ms, box-shadow 420ms' }}><span style={{ ...tag(16, colors.ink), fontWeight: 500, whiteSpace: 'normal', textAlign: 'left', lineHeight: 1.4, textWrap: 'balance' }}>{t}</span></div> })}
          </div>
        </Card>
      ))}
    </Area>
  )
}

/* ---------------------------------------------------------------- T05: what you write, what Spring makes */
const Y05 = (i: number) => 62 + i * 96
const R05 = [K.ride('t05a', [[190, 176], [228, 176]], 0, 0.7, 3), K.ride('t05b', [[411, Y05(0) + 78], [411, Y05(1) - 6]], 0.9, 1.4, 3), K.ride('t05c', [[411, Y05(1) + 78], [411, Y05(2) - 6]], 1.7, 2.2, 3)]
const T05: Fig = (p) => {
  const { s, live } = useBuild(p)
  const steps: [string, Ico3DName][] = [['Send GET', 'upload'], ['Convert JSON', 'api'], ['Return', 'object']]
  return (
    <Area w={586} h={352}>
      <Card dk="t05-interface1" x={0} y={76} w={186} h={200} on={s(1)}><div style={{ ...col, gap: 13 }}><Plinth size={80}><Ico3D name="code" size={60} loop="bob" /></Plinth><span style={tag(19)}>Interface</span><span style={mono(15, '#0F766E')}>@FeignClient</span></div></Card>
      <Wire pts={[[190, 176], [230, 176]]} on={s(2)} />
      <Dotted dk="t05-generated1" x={236} y={0} w={350} h={352} on={s(2)}><Tag x={0} y={22} w={350} size={18}>Spring Creates This At Runtime</Tag></Dotted>
      {steps.map(([t, ic], i) => <Fragment key={t}><Card dk={`t05-step${i + 1}`} x={260} y={Y05(i)} w={302} h={74} on={s(3)} delay={i * 90}><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 18, padding: '0 18px' }}><Plinth size={50}><Ico3D name={ic} size={38} loop="bob" d={i * 0.3} /></Plinth><span style={tag(19)}>{t}</span></div></Card>{i < 2 && <Wire pts={[[411, Y05(i) + 77], [411, Y05(i + 1) - 3]]} head={8} on={s(3)} />}</Fragment>)}
      {live && R05.map((c) => <Token key={c} cls={c} />)}
    </Area>
  )
}

/* ---------------------------------------------------------------- T06: one service, many arrows. Only the TR's own words: it names product-service and one call, the rest are its "other services" */
const Y06 = (i: number) => (i ? 56 + i * 68 : 37) // each arrow's line, on the centre of what it points at
const PATH06 = (i: number): Pt[] => (i === 2 ? [[130, 192], [396, 192]] : [[130, 192], [150, 192], [150, Y06(i)], [396, Y06(i)]])
const R06 = [0, 1, 2, 3, 4].map((i) => K.ride(`t06${i}`, PATH06(i).map(([a, b]) => [Math.min(a, 388), b] as Pt), i * 0.35, i * 0.35 + 1.4, 3.4))
const T06: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={626} h={366}>
      <Svc dk="t06-order1" x={0} y={102} w={126} h={180} name="order-service" icon="cart" size={76} />
      <Card dk="t06-product1" x={402} y={0} w={224} h={74} on={s(1)}><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 11, padding: '0 14px' }}><Plinth size={40}><Ico3D name="package" size={30} loop="bob" /></Plinth><span style={tag(15)}>product-service</span></div></Card>
      <Card dk="t06-others1" x={402} y={86} w={224} h={280} on={s(2)}><div style={{ position: 'absolute', left: 82, right: 10, top: 0, bottom: 0, display: 'grid', placeItems: 'center' }}><span style={tag(15)}>Other Services</span></div></Card>
      {[0, 1, 2, 3, 4].map((i) => (
        <Fragment key={i}>
          <Wire pts={PATH06(i)} on={s(i + 1)} />
          {i === 0
            ? <Chip dk="t06-call1" x={162} y={Y06(i) - 36} w={226} h={28} size={12.5} on={s(1)}>productClient.getProduct(1L)</Chip>
            : <Chip dk={`t06-call${i + 1}`} x={236} y={Y06(i) - 36} w={78} h={28} size={13.5} on={s(i + 1)}>Feign</Chip>}
          {i > 0 && <Show on={s(i + 1)} style={{ ...box(418, Y06(i) - 22, 44, 44), zIndex: 5 }}><div data-k={`t06-other${i}`}><Plinth size={44}><Ico3D name="server" size={33} loop="bob" d={i * 0.3} /></Plinth></div></Show>}
        </Fragment>
      ))}
      {live && R06.map((c) => <Token key={c} cls={c} size={9} />)}
    </Area>
  )
}

/* ---------------------------------------------------------------- T07: long above short */
const T07: Fig = (p) => {
  const { s } = useBuild(p)
  const a = P(p, 'a'), b = P(p, 'b')
  return (
    <Area w={1070} h={236}>
      <Node dk="t07-resttemplate1" x={75} y={44} size={66} w={150} icon="phone" label="RestTemplate" ts={17} on={s(1)} /><Code dk="t07-code1" x={170} y={0} w={900} pane={a} on={s(1)} />
      <Node dk="t07-feign1" x={75} y={176} size={66} w={150} icon="plugin" label="Feign Client" ts={17} on={s(2)} /><Code dk="t07-code2" x={170} y={142} w={900} pane={b} on={s(2)} />
    </Area>
  )
}

/* ---------------------------------------------------------------- T09: the badge sits on the service that calls */
const R09 = [K.ride('t09a', [[226, 142], [354, 142]], 0, 1, 2.8), K.ride('t09b', [[360, 178], [232, 178]], 1.3, 2.3, 2.8)]
const T09: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={586} h={320}>
      <Svc dk="t09-order1" x={0} y={0} w={220} h={320} name="order-service" icon="cart" size={92}>
        <Show on={s(2)}><div data-k="t09-openfeign1" style={{ marginTop: 14, width: 176, height: 58, borderRadius: 14, background: BLUE, boxShadow: '0 14px 22px -12px rgba(45,99,251,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}><span className={live ? PULSE : undefined} style={{ width: 38, height: 38, borderRadius: 11, background: '#FFFFFF', display: 'grid', placeItems: 'center' }}><Ico3D name="plugin" size={30} loop="none" /></span><span style={tag(18, '#FFFFFF')}>OpenFeign</span></div></Show>
      </Svc>
      <Svc dk="t09-product1" x={366} y={0} w={220} h={320} name="product-service" icon="package" size={92} />
      <Wire pts={[[226, 142], [360, 142]]} on={s(1)} /><Wire pts={[[360, 178], [226, 178]]} color={GREEN} on={s(1)} />
      {live && <><Token cls={R09[0]} /><Token cls={R09[1]} tone={GREEN} /></>}
    </Area>
  )
}

/* ---------------------------------------------------------------- T10: the dialog, and what it compares */
const Tick = ({ live }: { live: boolean }) => <span className={live ? PULSE : undefined} style={{ width: 22, height: 22, borderRadius: 6, display: 'grid', placeItems: 'center', background: BLUE, flexShrink: 0 }}><svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
const T10: Fig = (p) => {
  const { s, live } = useBuild(p)
  const btn = (t: string, solid: boolean, dk: string) => <span data-k={dk} style={{ ...tag(15, solid ? '#FFFFFF' : colors.brandDark), padding: '9px 22px', borderRadius: 9, background: solid ? BLUE : '#FFFFFF', boxShadow: solid ? 'none' : 'inset 0 0 0 1.5px #A9C2F7' }}>{t}</span>
  return (
    <Area w={606} h={364}>
      <Box dk="t10-dialog1" x={0} y={0} w={606} h={218} title="Add Starters" mark="spring" on={s(1)}>
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div data-k="t10-search1" style={{ height: 40, borderRadius: 10, boxShadow: 'inset 0 0 0 1.5px #C9D6EC', display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px', ...mono(16, colors.ink) }}><Ico3D name="search" size={24} loop="none" />OpenFeign<i className={live ? BLINK : undefined} style={{ width: 2, height: 20, marginLeft: -8, background: BLUE }} /></div>
          <div data-k="t10-tick1" style={{ height: 44, borderRadius: 10, background: '#E3ECFD', boxShadow: `inset 0 0 0 2px ${BLUE}`, display: 'flex', alignItems: 'center', gap: 14, padding: '0 14px' }}><Tick live={live} /><Ico3D name="plugin" size={28} loop="none" /><span style={tag(17)}>OpenFeign</span></div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>{btn('Next', false, 't10-next1')}{btn('Finish', true, 't10-finish1')}</div>
        </div>
      </Box>
      <Box dk="t10-old1" x={0} y={240} w={100} h={124} title="Old" on={s(2)}><div style={{ position: 'relative' }}><Lines x={14} y={16} ws={[62, 46, 70, 54]} gap={18} /></div></Box>
      <Code dk="t10-new1" x={114} y={240} w={492} h={124} pane={{ ...P(p, 'new'), marks: { 0: 'green', 1: 'green', 2: 'green', 3: 'green' } }} on={s(2)} />
    </Area>
  )
}

/* ---------------------------------------------------------------- T12: the version is written once, in Part A, and read in Part C */
const L12: Pt[] = [[556, 50], [586, 50], [586, 252], [560, 252]]
const R12 = K.ride('t12', L12, 0, 1.6, 2.4)
const T12: Fig = (p) => {
  const { s, live } = useBuild(p)
  const pill = (y: number, t: string, on: boolean, dk: string) => <Show on={on} style={{ ...box(410, y, 70, 24), zIndex: 6 }}><div data-k={dk} style={{ ...tag(14, '#1F4FD8'), height: 24, lineHeight: '24px', borderRadius: 99, background: '#FFFFFF', boxShadow: 'inset 0 0 0 1.5px #1F4FD866' }}>{t}</div></Show>
  return (
    <Area w={606} h={370}>
      <Code dk="t12-parta1" x={0} y={0} w={550} pane={P(p, 'a')} on={s(1)} />{pill(4, 'Part A', s(1), 't12-label1')}
      <Code dk="t12-partc1" x={0} y={102} w={550} pane={P(p, 'c')} on={s(2)} />{pill(106, 'Part C', s(2), 't12-label2')}
      <Wire pts={L12} on={s(2)} width={3} />{live && <Token cls={R12} />}
    </Area>
  )
}

/* ---------------------------------------------------------------- package trees, code windows side by side */
const TreeFig: Fig = (p) => {
  const { s } = useBuild(p)
  const rows = p.rows as TreeRow[], rh = Number(p.rh ?? 32), w = Number(p.w)
  return <Area w={w} h={48 + rh * rows.length}><Tree dk={`${p.id}-tree1`} x={0} y={0} w={w} rows={rows} rh={rh} on={s(1)} /></Area>
}
const CodeFig: Fig = (p) => {
  const { s } = useBuild(p)
  const panes = p.panes as Pane[], gap = Number(p.gap ?? 18), W = Number(p.w)
  const H = Number(p.paneH ?? Math.max(...panes.map((q) => 48 + q.lines.length * (q.rh ?? rowOf(q.size ?? 14)))))
  let x = 0
  return <Area w={W} h={H}>{panes.map((q, i) => { const w = q.w ?? (W - gap * (panes.length - 1)) / panes.length, left = x; x += w + gap; return <Code key={i} dk={`${p.id}-code${i + 1}`} x={left} y={0} w={w} h={p.even || p.paneH ? H : undefined} pane={q} on={s(i + 1)} /> })}</Area>
}

/* ---------------------------------------------------------------- T16: numbered callouts on the code, the same numbers in the table */
const T16: Fig = (p) => {
  const { s } = useBuild(p)
  const rows = p.rows as [string, string][], isCode = (t: string) => !/^(Return type|No method)/.test(t)
  return (
    <Area w={1070} h={376}>
      <Code dk="t16-code1" x={0} y={0} w={470} pane={P(p)} on={s(1)} />
      <Show on={s(2)} style={{ ...box(490, 0, 580, 376), zIndex: 3 }}>
        <div data-k="t16-table1" style={{ height: 376, borderRadius: 13, overflow: 'hidden', background: '#FFF', boxShadow: '0 0 0 1.5px #D3DEF6, 0 16px 28px -20px rgba(16,32,58,0.55)' }}>
          <div style={{ height: 36, display: 'flex', alignItems: 'center', background: BLUE }}>{['Code', 'Meaning'].map((t, i) => <span key={t} style={{ ...tag(15, '#FFFFFF'), width: i ? 270 : 302, paddingLeft: i ? 0 : 46, boxSizing: 'border-box', flexShrink: 0, textAlign: 'left' }}>{t}</span>)}</div>
          {rows.map(([a, b], i) => (
            <div key={a} data-k={`t16-row${i + 1}`} style={{ height: i === 1 ? 64 : 46, display: 'flex', alignItems: 'center', boxSizing: 'border-box', borderTop: i ? '1px solid #E4EAF5' : undefined }}>
              <Num n={i + 1} style={{ margin: '0 12px' }} />
              <span style={{ width: 256, flexShrink: 0, ...(isCode(a) ? mono(13.5) : { ...tag(15), textAlign: 'left' }) }}>{isCode(a) ? hl(a) : a}</span>
              <span style={{ ...tag(14.5, colors.ink), flex: 1, paddingRight: 12, fontWeight: 500, whiteSpace: 'normal', textAlign: 'left', lineHeight: 1.3 }}>{b}</span>
            </div>
          ))}
        </div>
      </Show>
    </Area>
  )
}

/* ---------------------------------------------------------------- T17: each controller line level with its client line */
const Y17 = [16, 98, 162], H17 = [68, 50, 50], T17C = ['blue', 'green', 'purple']
const R17 = [0, 1, 2].map((i) => K.ride(`t17${i}`, [[486, 32 + Y17[i] + H17[i] / 2], [578, 32 + Y17[i] + H17[i] / 2]], i * 0.4, i * 0.4 + 1, 2.4))
const T17: Fig = (p) => {
  const { s, live } = useBuild(p)
  const it = p.items as { a: string[]; b: string[] }[]
  const side = (k: 'a' | 'b') => it.map((q, i) => <div key={i} data-k={`t17-${k === 'a' ? 'controller' : 'client'}${i + 1}`} style={{ ...box(16, 32 + Y17[i], 442, H17[i]), borderRadius: 11, background: TONE[T17C[i]][0], boxShadow: `inset 3px 0 0 ${TONE[T17C[i]][1]}`, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 5, paddingLeft: 16, boxSizing: 'border-box' }}>{q[k].map((t) => <span key={t} style={mono(14.5, colors.ink, 500)}>{hl(t)}</span>)}</div>)
  return (
    <Area w={1070} h={262}>
      <Box dk="t17-controller0" x={0} y={0} w={474} h={262} title="product-service: ProductController" on={s(1)}>{side('a')}</Box>
      <Box dk="t17-client0" x={596} y={0} w={474} h={262} title="order-service: ProductClient" on={s(2)}>{side('b')}</Box>
      {it.map((_, i) => <Wire key={i} pts={[[480, 32 + Y17[i] + H17[i] / 2], [590, 32 + Y17[i] + H17[i] / 2]]} color={TONE[T17C[i]][1]} width={3} on={s(3)} />)}
      {live && R17.map((c, i) => <Token key={c} cls={c} tone={TONE[T17C[i]][1]} />)}
    </Area>
  )
}

/* ---------------------------------------------------------------- T20: removed lines red, added lines green */
const Y20 = [46, 110, 174], H20 = [54, 54, 88]
const T20: Fig = (p) => {
  const { s } = useBuild(p)
  const it = p.items as { a: string[]; b: string[] }[]
  const cell = (x: number, i: number, lines: string[], tone: 'red' | 'green', sign: string) => {
    const none = !lines[0], c = TONE[tone]
    return (
      <Show key={x} on={s(i + 1)} style={{ ...box(x, Y20[i], 529, H20[i]), zIndex: 3 }}>
        <div data-k={`t20-${tone === 'red' ? 'before' : 'after'}${i + 1}`} style={{ position: 'absolute', inset: 0, borderRadius: 12, background: none ? '#F1F4F9' : c[0], boxShadow: none ? 'inset 0 0 0 1.5px #D9E0EC' : `inset 4px 0 0 ${c[1]}, inset 0 0 0 1.5px ${c[1]}33`, display: 'flex', alignItems: 'center', gap: 14, padding: '0 16px' }}>
          {none ? <span style={tag(16, '#5A6B88')}>(not needed)</span> : <><span style={{ ...mono(20, c[1], 700), width: 12 }}>{sign}</span><span style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>{lines.map((t, j) => <span key={j} style={{ ...mono(13.3, colors.ink, 500), whiteSpace: 'pre' }}>{hl(t)}</span>)}</span></>}
        </div>
      </Show>
    )
  }
  return (
    <Area w={1070} h={262}>
      {['Before (RestTemplate)', 'After (Feign)'].map((t, i) => <Card key={t} dk={`t20-head${i + 1}`} x={i * 541} y={0} w={529} h={36} tone="blue"><Tag x={0} y={10} w={529} size={16} color="#FFFFFF">{t}</Tag></Card>)}
      {it.map((q, i) => <Fragment key={i}>{cell(0, i, q.a, 'red', '-')}{cell(541, i, q.b, 'green', '+')}</Fragment>)}
    </Area>
  )
}

/* ---------------------------------------------------------------- T22-B: two consoles, the Run button to press */
const T22B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const w: [string, string, string, Ico3DName][] = [['product-service', '8081', 'Start It (no changes)', 'package'], ['order-service', '8082', 'Restart It (code changed)', 'cart']]
  return (
    <Area w={1070} h={250}>
      {w.map(([n, port, t, ic], i) => (
        <Box key={n} dk={`t22-console${i + 1}`} x={i * 545} y={0} w={525} h={250} title={n} on={s(i + 1)}>
          <div style={{ height: 62, display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px', borderBottom: '1px solid #E4EAF5', background: '#FAFBFE' }}>
            <span data-k={`t22-run${i + 1}`} style={{ position: 'relative', width: 42, height: 42, borderRadius: 11, background: '#FFFFFF', boxShadow: i ? 'none' : 'inset 0 0 0 1.5px #D3DEF6', display: 'grid', placeItems: 'center' }}>{i === 1 && <span aria-hidden className={live ? BLINK : undefined} style={{ position: 'absolute', inset: 0, borderRadius: 11, boxShadow: `0 0 0 3px ${ORANGE}` }} />}<Ico3D name="play" size={30} loop={i ? 'pulse' : 'none'} /></span>
            <span style={tag(17)}>Run</span>
          </div>
          <div style={{ height: 156, display: 'flex', alignItems: 'center', gap: 24, padding: '0 24px' }}><Plinth size={88}><Ico3D name={ic} size={66} loop="bob" /></Plinth><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 14 }}><span style={tag(20)}>{t}</span><span style={{ ...mono(16), padding: '8px 16px', borderRadius: 9, background: '#E9F0FF', boxShadow: 'inset 0 0 0 1.5px #C9D9FB', lineHeight: 1 }}>{port}</span></span></div>
        </Box>
      ))}
    </Area>
  )
}

/* ---------------------------------------------------------------- T23: Postman, the request and the marked response */
const T23: Fig = (p) => {
  const { s } = useBuild(p)
  const body = (lines: string[]) => <div style={{ fontFamily: MONO, fontSize: 15, lineHeight: '20px', whiteSpace: 'pre' }}>{lines.map((t, i) => <div key={i}>{hl(t)}</div>)}</div>
  return (
    <Area w={1070} h={284}>
      <Box dk="t23-postman1" x={0} y={0} w={1070} h={284} title="Postman" mark="postman" on={s(1)}>
        <div style={{ height: 52, display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px', borderBottom: '1px solid #E4EAF5' }}>
          <span data-k="t23-method1" style={{ ...tag(16, '#FFFFFF'), background: BLUE, borderRadius: 9, padding: '9px 20px' }}>POST</span><span data-k="t23-url1" style={{ flex: 1, height: 36, display: 'flex', alignItems: 'center', padding: '0 14px', borderRadius: 9, boxShadow: 'inset 0 0 0 1.5px #C9D6EC', ...mono(15.5, colors.ink) }}>http://localhost:8082/orders</span>
        </div>
        <div style={{ ...box(20, 106, 440, 160) }} data-k="t23-body1"><div style={{ ...tag(16), textAlign: 'left', marginBottom: 12 }}>Body → raw → JSON</div>{body(p.req as string[])}</div>
        <div style={{ ...box(486, 94, 564, 180), borderRadius: 13, background: '#F1F5FF', boxShadow: `inset 0 0 0 2px ${BLUE}`, opacity: s(2) ? 1 : 0, transition: 'opacity 420ms ease' }} data-k="t23-response1"><div style={{ padding: '9px 18px' }}><div style={{ ...tag(16), textAlign: 'left', marginBottom: 3 }}>Expected Response</div>{body(p.res as string[])}</div></div>
      </Box>
    </Area>
  )
}

/* ---------------------------------------------------------------- T24: eight steps, each level with its arrow; Feign's lane at 4 to 6 */
const X24 = [642, 766, 890, 1010], Y24 = (i: number) => 88 + i * 39
const HOPS: [number, number][] = [[0, 1], [1, 1], [1, 2], [2, 3], [3, 2], [2, 1], [1, 1], [1, 0]]
const T24: Fig = (p) => {
  const { s, lit, held } = useBuild(p)
  const list = p.items as string[]
  const lane: [string, Ico3DName | ''][] = [['Postman', ''], ['order-service', 'cart'], ['Feign', 'plugin'], ['product-service', 'package']]
  return (
    <Area w={1070} h={376}>
      <div data-k="t24-feignlane1" style={{ ...box(X24[2] - 24, Y24(3) - 19, 48, 78 + 38), borderRadius: 16, background: '#DCE8FF', boxShadow: `inset 0 0 0 2px ${BLUE}` }} />
      {lane.map(([n, ic], i) => <Fragment key={n}><div style={{ ...box(X24[i] - 1.5, 68, 3, 308), background: i === 2 ? '#8FB0F8' : '#C9D9FB', borderRadius: 3 }} /><Node dk={`t24-lane${i + 1}`} x={X24[i]} y={21} size={42} w={120} icon={ic || undefined} mark={ic ? undefined : MK.postman} label={n} ts={15} /></Fragment>)}
      {list.map((t, i) => {
        const [a, b] = HOPS[i], y = Y24(i), on = s(i + 1), hot = !held && lit === i + 1, back = b < a, c = hot ? ORANGE : back ? GREEN : BLUE, d = b > a ? 1 : -1
        return (
          <Fragment key={t}>
            <Show on={on} style={{ ...box(0, y - 16, 606, 32), zIndex: 4 }}><div data-k={`t24-step${i + 1}`} style={{ height: 32, borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px', background: hot ? '#E3ECFD' : '#FFFFFF', boxShadow: hot ? `inset 0 0 0 2px ${BLUE}` : 'inset 0 0 0 1.5px #DCE5F5', transition: 'background 420ms, box-shadow 420ms' }}><Num n={i + 1} /><span style={{ ...tag(15.5), fontWeight: 500 }}>{t}</span></div></Show>
            {a === b ? <Show on={on} style={{ ...box(X24[a] - 14, y - 14, 28, 28), zIndex: 5 }}><div data-k={`t24-work${i + 1}`} style={{ width: 28, height: 28, borderRadius: 99, background: '#FFFFFF', boxShadow: `0 0 0 2.5px ${c}`, display: 'grid', placeItems: 'center' }}><Ico3D name="gear" size={21} loop="spin" /></div></Show>
              : <Wire pts={[[X24[a] + d * 5, y], [X24[b] - d * 5, y]]} color={c} width={hot ? 4 : 2.8} on={on} />}
          </Fragment>
        )
      })}
    </Area>
  )
}

/* ---------------------------------------------------------------- T25: the url attribute, and what is wrong with it */
const T25: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={1070} h={232}>
      <Code dk="t25-code1" x={65} y={0} w={940} pane={P(p)} on={s(1)} />
      <Wire pts={[[743, 104], [743, 134]]} color={RED} on={s(2)} />
      <Card dk="t25-fixed1" x={573} y={140} w={340} h={92} tone="bad" on={s(2)}><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 }}><span className={live ? PULSE : undefined} style={{ display: 'grid' }}><Ico3D name="lock-red" size={52} loop="none" /></span><span style={{ display: 'flex', flexDirection: 'column', gap: 9 }}><span style={{ ...mono(20, '#B4232A', 700), lineHeight: 1 }}>localhost:8081</span><span style={{ ...tag(17), textAlign: 'left' }}>Fixed In The Code</span></span></div></Card>
    </Area>
  )
}

/* ---------------------------------------------------------------- T26: one caller, three copies, three questions */
const Y26 = [0, 128, 256].map((y) => y + 54)
const PATH26 = (i: number): Pt[] => (i === 1 ? [[176, 182], [380, 182]] : [[176, 182], [214, 182], [214, Y26[i]], [380, Y26[i]]])
const T26: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={556} h={364}>
      <Svc dk="t26-order1" x={0} y={82} w={170} h={200} name="order-service" icon="cart" size={84} />
      {['8081', '8083', '8084'].map((port, i) => (
        <Fragment key={port}>
          <Wire pts={PATH26(i)} on={s(i + 1)} dash="2 9" width={3.4} />
          <div className={live ? PULSE : undefined} style={{ ...box(272, Y26[i] - 23, 46, 46), zIndex: 5 }}><Show on={s(i + 1)}><div data-k={`t26-question${i + 1}`} style={{ width: 46, height: 46, borderRadius: 99, background: BLUE, display: 'grid', placeItems: 'center', boxShadow: '0 0 0 5px #F7FAFF, 0 12px 18px -10px rgba(45,99,251,0.8)' }}><span style={tag(27, '#FFFFFF')}>?</span></div></Show></div>
          <Card dk={`t26-copy${i + 1}`} x={386} y={i * 128} w={170} h={108} on={s(i + 1)}><div style={{ ...col, gap: 9 }}><span style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Plinth size={46}><Ico3D name="package" size={35} loop="bob" d={i * 0.3} /></Plinth><span style={{ ...mono(16), padding: '7px 10px', borderRadius: 9, background: '#E9F0FF', boxShadow: 'inset 0 0 0 1.5px #C9D9FB', lineHeight: 1 }}>{port}</span></span><span style={tag(16)}>product-service</span></div></Card>
        </Fragment>
      ))}
    </Area>
  )
}

/* ---------------------------------------------------------------- T28: a directory in the middle, a balancer in front of three copies */
const R28 = [K.ride('t28a', [[114, 112], [206, 112]], 0, 0.9, 2.6), K.ride('t28b', [[411, 112], [319, 112]], 1.1, 2, 2.6), K.ride('t28c', [[114, 128], [150, 128]], 0, 0.6, 2.6), ...[48, 128, 208].map((y, i) => K.ride(`t28d${i}`, i === 1 ? [[246, y], [306, y]] : [[246, 128], [272, 128], [272, y], [306, y]], 0.7 + i * 0.35, 1.5 + i * 0.35, 2.6))]
const T28: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={1070} h={256}>
      <Card dk="t28-discovery1" x={0} y={0} w={525} h={256} on={s(1)} z={1} /><Card dk="t28-balancing1" x={545} y={0} w={525} h={256} on={s(2)} z={1} />
      <Node dk="t28-order1" x={72} y={112} size={74} w={130} icon="cart" label="order-service" ts={15.5} on={s(1)} /><Node dk="t28-product1" x={453} y={112} size={74} w={130} icon="package" label="product-service" ts={15.5} on={s(1)} />
      <Node dk="t28-directory1" x={262} y={112} size={104} w={240} icon="book" label="Service Discovery (Eureka)" ts={17} on={s(1)} />
      <Wire pts={[[114, 112], [206, 112]]} on={s(1)} /><Wire pts={[[411, 112], [319, 112]]} on={s(1)} />
      {live && <><Token cls={R28[0]} /><Token cls={R28[1]} /></>}
      <div style={{ position: 'absolute', left: 545, top: 0 }}>
        <Node dk="t28-order2" x={74} y={128} size={70} w={126} icon="cart" label="order-service" ts={15.5} on={s(2)} />
        <Node dk="t28-balancer1" x={200} y={128} size={88} w={150} icon="branch" label="Load Balancing" ts={17} on={s(2)} />
        <Wire pts={[[114, 128], [152, 128]]} on={s(2)} />
        {[48, 128, 208].map((y, i) => <Fragment key={y}><Wire pts={i === 1 ? [[248, y], [308, y]] : [[248, 128], [274, 128], [274, y], [308, y]]} on={s(2)} /><Node dk={`t28-copy${i + 1}`} x={338} y={y} size={52} side icon="package" label="product-service" ts={15} on={s(2)} d={i * 0.3} /></Fragment>)}
        {live && R28.slice(2).map((c) => <Token key={c} cls={c} />)}
      </div>
    </Area>
  )
}
export const figures: Record<string, Fig> = { T01B, T03, T04, T05, T06, T07, T09, T10, T12, TreeFig, CodeFig, T16, T17, T20, T22B, T23, T24, T25, T26, T28 }
