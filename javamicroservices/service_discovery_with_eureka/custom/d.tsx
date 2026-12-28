import { Fragment, type ReactNode } from 'react'
import { colors } from '@/design/tokens'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { ORANGE, Show, Plinth, Wire, Token, tag, type Pt } from '@/engine/figkit'
import { K, Area, loop, useBuild, box, Node, Tag, Card, PULSE, BLINK, BLUE, GREEN, RED, MONO, Box, Code, Tree, Lines, Num, hl, rowOf, type Pane, type TreeRow, type Fig } from './kit'

/* SERVICE DISCOVERY WITH EUREKA, every 2D figure (T01-T24). Each is whole inside 2.5 s and lights nothing in step with the
   points (course skill J1). Every word is the TR's (deck.json carries them, gen.py checks them). Svc, TreeFig, CodeFig, the
   Add Starters dialog and the Postman window come from Service Communication with Feign. */
const P = (p: Record<string, unknown>, k = 'pane') => p[k] as Pane
const col = { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } as const
const mono = (size: number, color: string = colors.brandDark, weight = 600) => ({ fontFamily: MONO, fontWeight: weight, fontSize: size, color, whiteSpace: 'nowrap', fontVariantLigatures: 'none' }) as const
const wrap = (size: number, weight = 500, color: string = colors.ink) => ({ ...tag(size, color), fontWeight: weight, whiteSpace: 'normal', textAlign: 'left', lineHeight: 1.35, textWrap: 'balance' }) as const
const port = (t: string, dk?: string) => <span data-k={dk} style={{ ...mono(15), padding: '6px 13px', borderRadius: 9, background: '#E9F0FF', boxShadow: 'inset 0 0 0 1.5px #C9D9FB', lineHeight: 1 }}>{t}</span>

/** a service: its icon, its name as the TR writes it, its port, anything under it */
function Svc({ x, y, w, h, name, icon, p, dk, on = true, size = 76, children }: { x: number; y: number; w: number; h: number; name: string; icon: Ico3DName; p?: string; dk: string; on?: boolean; size?: number; children?: ReactNode }) {
  return (
    <Card x={x} y={y} w={w} h={h} on={on} dk={dk}>
      <div style={{ ...col, padding: 14, boxSizing: 'border-box', gap: 10 }}>
        <Plinth size={size}><Ico3D name={icon} size={Math.round(size * 0.76)} loop="bob" /></Plinth>
        <span style={tag(17)}>{name}</span>
        {p && port(p)}
        {children}
      </div>
    </Card>
  )
}

/* ---------------------------------------------------------------- package trees, code windows side by side */
const TreeFig: Fig = (p) => {
  const { s } = useBuild(p)
  const rows = p.rows as TreeRow[], rh = Number(p.rh ?? 32), w = Number(p.w)
  return <Area w={w} h={48 + rh * rows.length}><Tree dk={`${p.id}-tree1`} x={0} y={0} w={w} rows={rows} rh={rh} size={Number(p.size ?? 15)} on={s(1)} /></Area>
}
const CodeFig: Fig = (p) => {
  const { s } = useBuild(p)
  const panes = p.panes as Pane[], gap = Number(p.gap ?? 18), W = Number(p.w)
  const H = Math.max(...panes.map((q) => 48 + q.lines.length * (q.rh ?? rowOf(q.size ?? 14))))
  let x = 0
  return <Area w={W} h={H}>{panes.map((q, i) => { const w = q.w ?? (W - gap * (panes.length - 1)) / panes.length, left = x; x += w + gap; return <Code key={i} dk={`${p.id}-code${i + 1}`} x={left} y={0} w={w} pane={q} on={s(i + 1)} /> })}</Area>
}

/* ---------------------------------------------------------------- T03: 6 PM to 11 PM, copies start at 8 PM and are gone at 11 PM */
const X03 = (h: number) => 60 + (h - 6) * 88 // the hour's place on the axis
const D03 = 6, at03 = (h: number) => (((h - 6) / 5) * 88).toFixed(1) // the evening takes 88 % of the loop
const HAND03 = loop('t03hand', D03, `0% { transform: translateX(0); opacity: 0 } 3% { opacity: 1 } 88% { transform: translateX(440px); opacity: 1 } 95%, 100% { transform: translateX(440px); opacity: 0 }`, 'linear')
const ONE03 = loop('t03one', D03, `0% { transform: scaleX(0); opacity: 1 } 88% { transform: scaleX(1); opacity: 1 } 95%, 100% { transform: scaleX(1); opacity: 0 }`, 'linear')
const MORE03 = loop('t03more', D03, `0%, ${at03(8)}% { transform: scaleX(0); opacity: 1 } 88% { transform: scaleX(1); opacity: 1 } 95%, 100% { transform: scaleX(1); opacity: 0 }`, 'linear')
const T03: Fig = (p) => {
  const { s, live } = useBuild(p)
  const bar = (i: number, from: number, name: string) => {
    const x = X03(from), w = X03(11) - x, y = 6 + i * 64
    return (
      <Show key={i} on={s(i ? 2 : 1)} delay={i * 70} style={{ ...box(x, y, w, 50), zIndex: 3 }}>
        <div data-k={`t03-copy${i + 1}`} style={{ position: 'absolute', inset: 0, borderRadius: 13, background: i ? '#E6F6EC' : '#E4EDFF', boxShadow: `inset 0 0 0 1.5px ${i ? '#A9DDBD' : '#B9CEF9'}`, overflow: 'hidden' }}>
          {live && <span aria-hidden className={i ? MORE03 : ONE03} style={{ position: 'absolute', inset: 0, transformOrigin: '0 50%', background: i ? '#BDE9CD' : '#C4D7FF' }} />}
        </div>
        <span style={{ position: 'absolute', left: 6, top: 6 }}><Plinth size={38}><Ico3D name="server" size={29} loop="bob" d={i * 0.3} /></Plinth></span>
        <span style={{ ...tag(16), position: 'absolute', left: 56, top: 16 }}>{name}</span>
      </Show>
    )
  }
  return (
    <Area w={556} h={330}>
      {bar(0, 6, 'Service')}{[1, 2, 3].map((i) => bar(i, 8, 'Extra Copies'))}
      <div style={{ ...box(X03(6) - 20, 284, 480, 4), borderRadius: 9, background: '#9DB0D6' }} />
      {[[6, '6 PM'], [8, '8 PM'], [11, '11 PM']].map(([h, t]) => <Fragment key={t}>
        <div style={{ ...box(X03(+h) - 1, 0, 2, 284), background: '#C7D5F2', zIndex: 1 }} /><span style={{ ...box(X03(+h) - 7, 279, 14, 14), borderRadius: 99, background: BLUE, boxShadow: '0 0 0 3px #FFFFFF', zIndex: 4 }} />
        <Tag x={X03(+h) - 50} y={306} w={100} size={18} on={s(3)}>{t}</Tag></Fragment>)}
      {live && <div aria-hidden className={HAND03} style={{ ...box(X03(6) - 1.5, 0, 3, 284), background: ORANGE, borderRadius: 3, zIndex: 5 }}><span style={{ ...box(-6.5, 278, 16, 16), borderRadius: 99, background: ORANGE, boxShadow: '0 0 0 3px #FFFFFF' }} /></div>}
    </Area>
  )
}

/* ---------------------------------------------------------------- T04: a contacts app; one contact, whose number changes by itself */
const OLD04 = loop('t04old', 5, '0%, 42% { opacity: 1 } 48%, 92% { opacity: 0 } 98%, 100% { opacity: 1 }')
const NEW04 = loop('t04new', 5, '0%, 42% { opacity: 0 } 48%, 92% { opacity: 1 } 98%, 100% { opacity: 0 }')
const TURN04 = loop('t04turn', 5, '0%, 36% { transform: rotate(0) } 50%, 86% { transform: rotate(360deg) } 100% { transform: rotate(720deg) }')
const NUM04 = [['#2D63FB', '#22A95B', '#FF8A3D', '#2D63FB', '#8A3FD1', '#22A95B', '#FF8A3D', '#8A3FD1'], ['#FF8A3D', '#8A3FD1', '#2D63FB', '#22A95B', '#2D63FB', '#8A3FD1', '#22A95B', '#FF8A3D']]
const digits = (k: number, d: number, gap: number) => <span style={{ display: 'flex', gap }}>{NUM04[k].map((c, i) => <i key={i} style={{ width: d, height: d, borderRadius: 99, background: c }} />)}</span>
/** the number: two sets of digits, one fading into the other */
const Number04 = ({ live, d = 13, gap = 8 }: { live: boolean; d?: number; gap?: number }) => (
  <span style={{ position: 'relative', display: 'block', height: d, width: 8 * d + 7 * gap }}><span className={live ? OLD04 : undefined} style={{ position: 'absolute', inset: 0 }}>{digits(0, d, gap)}</span>{live && <span className={NEW04} style={{ position: 'absolute', inset: 0, opacity: 0 }}>{digits(1, d, gap)}</span>}</span>
)
const T04: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={500} h={346}>
      <Show on={s(1)} style={{ ...box(0, 0, 168, 346), zIndex: 3 }}>
        <div data-k="t04-phone1" style={{ position: 'absolute', inset: 0, borderRadius: 26, background: '#16244D', boxShadow: '0 18px 28px -16px rgba(16,32,58,0.7)' }}>
          <div style={{ ...box(7, 7, 154, 332), borderRadius: 20, background: '#FFFFFF', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 26, ...tag(15) }}>Contacts App</div>
            <div data-k="t04-search1" style={{ ...box(8, 52, 138, 34), borderRadius: 10, background: '#EEF3FF', boxShadow: `inset 0 0 0 1.5px ${BLUE}`, display: 'flex', alignItems: 'center', gap: 8, padding: '0 9px', boxSizing: 'border-box' }}><Ico3D name="search" size={20} loop="none" /><span style={tag(14)}>Name</span><i className={live ? BLINK : undefined} style={{ width: 2, height: 17, marginLeft: -4, background: BLUE }} /></div>
            {[0, 1, 2, 3].map((k) => <div key={k} data-k={`t04-contact${k + 1}`} style={{ ...box(8, 96 + k * 58, 138, 50), borderRadius: 12, background: k === 1 ? '#E3ECFD' : '#F5F8FF', boxShadow: k === 1 ? `inset 0 0 0 2px ${BLUE}` : undefined }}><span style={{ position: 'absolute', left: 8, top: 10 }}><Ico3D name="user" size={30} loop="none" /></span><Lines x={48} y={k === 1 ? 14 : 16} ws={k === 1 ? [64] : [58, 40]} gap={12} h={6} color={k === 1 ? '#8FB0F8' : undefined} />{k === 1 && <span style={{ position: 'absolute', left: 48, top: 28 }}><Number04 live={live} d={7} gap={3.5} /></span>}</div>)}
          </div>
          <div style={{ ...box(62, 13, 44, 8), borderRadius: 9, background: '#16244D' }} />
        </div>
      </Show>
      <Wire pts={[[172, 186], [224, 186]]} on={s(2)} />
      <Card dk="t04-card1" x={230} y={36} w={270} h={274} on={s(2)}>
        <div style={{ position: 'absolute', left: 24, right: 24, top: 22, display: 'flex', alignItems: 'center', gap: 14 }}><Plinth size={56}><Ico3D name="user" size={42} loop="bob" /></Plinth><span style={tag(20)}>Contact</span></div>
        <div data-k="t04-name1" style={{ ...box(24, 96, 222, 62), borderRadius: 13, background: '#F1F5FF' }}><span style={{ ...tag(15), position: 'absolute', left: 14, top: 10 }}>Name</span><Lines x={14} y={38} ws={[150]} h={9} color="#8FB0F8" /></div>
        <div data-k="t04-number1" style={{ ...box(24, 172, 222, 78), borderRadius: 13, background: '#F1F5FF' }}><span style={{ ...tag(15), position: 'absolute', left: 14, top: 12 }}>Number</span><span style={{ position: 'absolute', left: 14, top: 46 }}><Number04 live={live} d={13} gap={7} /></span>
          <Show on={s(3)} style={{ position: 'absolute', right: 12, top: 9 }}><span data-k="t04-updated1" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className={live ? TURN04 : undefined} style={{ display: 'grid' }}><Ico3D name="refresh" size={22} loop="none" /></span><span style={tag(14, '#15803D')}>Updated</span></span></Show></div>
      </Card>
    </Area>
  )
}

/* ---------------------------------------------------------------- T04-B: the contacts app mapped row by row to the registry */
const Y04 = (i: number) => 52 + i * 72
const R04 = [0, 1, 2, 3].map((i) => K.ride(`t04b${i}`, [[478, Y04(i) + 32], [582, Y04(i) + 32]], i * 0.4, i * 0.4 + 1.1, 3.2))
const T04B: Fig = (p) => {
  const { s, lit, held, live } = useBuild(p)
  const rows = p.rows as { a: string; b: string; ia: Ico3DName; ib: Ico3DName }[]
  const side = (x: number, t: string, ic: Ico3DName, i: number, k: string) => {
    const hot = !held && lit === i + 1
    return <Card dk={`t04-${k}${i + 1}`} x={x} y={Y04(i)} w={470} h={62} on={s(i + 1)} lit={hot} tone="white"><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 16, padding: '0 16px' }}><Plinth size={44}><Ico3D name={ic} size={33} loop="bob" d={i * 0.3} /></Plinth><span style={{ ...tag(18), fontWeight: 500 }}>{t}</span></div></Card>
  }
  return (
    <Area w={1070} h={336}>
      {['Phone Contacts', 'Service Discovery'].map((t, i) => <Card key={t} dk={`t04-head${i + 1}`} x={i * 600} y={0} w={470} h={40} tone="blue"><Tag x={0} y={11} w={470} size={17} color="#FFFFFF">{t}</Tag></Card>)}
      {rows.map((r, i) => <Fragment key={i}>{side(0, r.a, r.ia, i, 'contacts')}{side(600, r.b, r.ib, i, 'registry')}<Wire pts={[[476, Y04(i) + 31], [594, Y04(i) + 31]]} on={s(i + 1)} />{live && <Token cls={R04[i]} />}</Fragment>)}
    </Area>
  )
}

/* ---------------------------------------------------------------- T05: pen, magnifier, heart */
const WRITE05 = loop('t05write', 1.8, '0%, 100% { transform: translate(-3px, 2px) rotate(-3deg) } 25% { transform: translate(2px, -2px) rotate(3deg) } 50% { transform: translate(5px, 2px) rotate(-3deg) } 75% { transform: translate(-1px, -2px) rotate(2deg) }')
const LOOK05 = loop('t05look', 2.6, '0%, 100% { transform: translate(-5px, 2px) } 35% { transform: translate(5px, -3px) } 65% { transform: translate(3px, 4px) }')
const BEAT05 = loop('t05beat', 1.2, '0%, 60%, 100% { transform: scale(1) } 15% { transform: scale(1.16) } 30% { transform: scale(1.02) } 42% { transform: scale(1.12) }')
const T05: Fig = (p) => {
  const { s, lit, held, live } = useBuild(p)
  const it = p.items as { name: string; what: string; eg: string; ico: Ico3DName }[], mv = [WRITE05, LOOK05, BEAT05]
  return (
    <Area w={1070} h={312}>
      {it.map((q, i) => (
        <Card key={q.name} dk={`t05-step${i + 1}`} x={i * 365} y={0} w={340} h={312} on={s(i + 1)} lit={!held && lit === i + 1}>
          <div style={{ position: 'absolute', left: 22, top: 20, display: 'flex', alignItems: 'center', gap: 18 }}><Plinth size={82}><span className={live ? mv[i] : undefined} style={{ display: 'grid' }}><Ico3D name={q.ico} size={60} loop="none" /></span></Plinth><span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Num n={i + 1} dk={`t05-number${i + 1}`} style={{ width: 28, height: 28, fontSize: 16 }} /><span style={tag(23)}>{q.name}</span></span></div>
          <div data-k={`t05-what${i + 1}`} style={{ ...box(22, 118, 296, 84) }}><div style={{ ...tag(14, colors.brand), textAlign: 'left', marginBottom: 7 }}>What Happens</div><div style={wrap(17)}>{q.what}</div></div>
          <div data-k={`t05-example${i + 1}`} style={{ ...box(22, 210, 296, 82), borderRadius: 12, background: i === 2 ? '#FFF3EA' : '#EAF1FF', boxShadow: `inset 0 0 0 1.5px ${i === 2 ? '#FFD2B0' : '#C9D9FB'}`, padding: '10px 14px', boxSizing: 'border-box' }}><div style={{ ...tag(14, i === 2 ? '#B4461A' : colors.brand), textAlign: 'left', marginBottom: 5 }}>Example</div><div style={{ ...wrap(16, 600), lineHeight: 1.25 }}>{q.eg}</div></div>
        </Card>
      ))}
    </Area>
  )
}

/* ---------------------------------------------------------------- T06: the registry on top, both services under it */
const L06 = { reg1: [[34, 240], [34, 158]] as Pt[], reg2: [[552, 240], [552, 158]] as Pt[], ask: [[168, 240], [168, 158]] as Pt[], call: [[216, 303], [370, 303]] as Pt[] }
const R06 = [K.ride('t06a', L06.reg1, 0, 0.8, 5), K.ride('t06b', L06.reg2, 0, 0.8, 5), K.ride('t06c', L06.ask, 1.4, 2.2, 5), K.ride('t06d', L06.call, 2.9, 4, 5)]
const T06: Fig = (p) => {
  const { s, live } = useBuild(p)
  const way = (x: number, y: number, n: number, t: string, on: boolean, dk: string) => <Show on={on} style={{ position: 'absolute', left: x, top: y, zIndex: 5 }}><span data-k={dk} style={{ display: 'flex', alignItems: 'center', gap: 7 }}><Num n={n} /><span style={tag(16)}>{t}</span></span></Show>
  return (
    <Area w={586} h={366}>
      <Card dk="t06-eureka1" x={0} y={0} w={586} h={152} on={s(1)}>
        <div style={{ position: 'absolute', left: 20, top: 26, width: 150, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}><Plinth size={64}><Ico3D name="book" size={48} loop="bob" /></Plinth><span style={{ display: 'flex', alignItems: 'center', gap: 0, flexDirection: 'column' }}><span style={tag(17)}>Eureka Server</span></span></div>
        <div style={{ position: 'absolute', left: 190, top: 20, right: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ alignSelf: 'flex-start' }}>{port('8761', 't06-port1')}</span>
          {['PRODUCT-SERVICE :8081', 'ORDER-SERVICE :8082'].map((t, i) => <Show key={t} on={s(2)} delay={i * 120}><div data-k={`t06-entry${i + 1}`} style={{ height: 34, borderRadius: 9, background: '#EAF7EF', boxShadow: 'inset 0 0 0 1.5px #B8E2C8', display: 'flex', alignItems: 'center', gap: 11, padding: '0 12px' }}><span className={live ? BLINK : undefined} style={{ width: 10, height: 10, borderRadius: 9, background: GREEN }} /><span style={mono(15.5, colors.ink)}>{t}</span></div></Show>)}
        </div>
      </Card>
      <Svc dk="t06-order1" x={0} y={246} w={210} h={120} name="order-service" icon="cart" size={58} />
      <Svc dk="t06-product1" x={376} y={246} w={210} h={120} name="product-service" icon="package" size={58} />
      <Wire pts={L06.reg1} on={s(2)} color={GREEN} /><Wire pts={L06.reg2} on={s(2)} color={GREEN} /><Wire pts={L06.ask} on={s(3)} /><Wire pts={L06.call} on={s(4)} />
      {way(46, 188, 1, 'Register', s(2), 't06-way1')}{way(434, 188, 1, 'Register', s(2), 't06-way2')}{way(180, 188, 2, 'Discover', s(3), 't06-way3')}{way(231, 268, 3, 'Direct Call', s(4), 't06-way4')}
      {live && <><Token cls={R06[0]} tone={GREEN} /><Token cls={R06[1]} tone={GREEN} /><Token cls={R06[2]} /><Token cls={R06[3]} /></>}
    </Area>
  )
}

/* ---------------------------------------------------------------- T09: the checklist, ticked step by step */
const T09: Fig = (p) => {
  const { s, lit, held } = useBuild(p)
  const it = p.items as { name: string; change: string; ico: Ico3DName }[]
  return (
    <Area w={1070} h={330}>
      <Card dk="t09-head1" x={0} y={0} w={1070} h={40} tone="blue"><Tag x={20} y={11} w={60} size={17} color="#FFFFFF">Step</Tag><Tag x={104} y={11} w={200} size={17} color="#FFFFFF" align="left">Project</Tag><Tag x={420} y={11} w={200} size={17} color="#FFFFFF" align="left">Change</Tag></Card>
      {it.map((q, i) => {
        const done = held || lit > i, hot = !held && lit === i + 1
        return (
          <Card key={q.name} dk={`t09-step${i + 1}`} x={0} y={52 + i * 71} w={1070} h={62} on={s(i + 1)} lit={hot}>
            <Num n={i + 1} style={{ position: 'absolute', left: 36, top: 17, width: 28, height: 28, fontSize: 16 }} />
            <div style={{ ...box(104, 0, 300, 62), display: 'flex', alignItems: 'center', gap: 14 }}><Plinth size={42}><Ico3D name={q.ico} size={32} loop="bob" d={i * 0.3} /></Plinth><span style={tag(18)}>{q.name}</span></div>
            <div style={{ ...box(420, 0, 560, 62), display: 'flex', alignItems: 'center' }}><span style={{ ...tag(18, colors.ink), fontWeight: 500 }}>{q.change}</span></div>
            <span data-k={`t09-tick${i + 1}`} style={{ ...box(1006, 13, 36, 36), borderRadius: 10, background: '#FFFFFF', boxShadow: 'inset 0 0 0 2px #A9C2F7', display: 'grid', placeItems: 'center' }}><span style={{ display: 'grid', opacity: done ? 1 : 0, transform: done ? 'none' : 'scale(0.6)', transition: held ? 'none' : 'opacity 320ms ease, transform 320ms cubic-bezier(0.22,1,0.36,1)' }}><Ico3D name="check" size={32} loop="none" /></span></span>
          </Card>
        )
      })}
    </Area>
  )
}

/* ---------------------------------------------------------------- T10: the wizard, and its one tick */
const Tick = ({ on, live }: { on: boolean; live: boolean }) => <span className={on && live ? PULSE : undefined} style={{ width: 22, height: 22, borderRadius: 6, display: 'grid', placeItems: 'center', background: on ? BLUE : '#FFFFFF', boxShadow: on ? 'none' : 'inset 0 0 0 1.5px #A9B8D6', flexShrink: 0 }}>{on && <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}</span>
const T10: Fig = (p) => {
  const { s, live } = useBuild(p)
  const f = p.fields as [string, string][], t = p.ticks as string[]
  return (
    <Area w={612} h={350}>
      <Box dk="t10-wizard1" x={0} y={0} w={390} h={350} title="Spring Starter Project" mark="spring" on={s(1)}>
        <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 9 }}>{f.map(([a, b], i) => <div key={a} data-k={`t10-field${i + 1}`} style={{ display: 'flex', alignItems: 'center', height: 32 }}><span style={{ ...tag(15, '#40536E'), width: 104, textAlign: 'left' }}>{a}</span><span style={{ flex: 1, height: 32, boxSizing: 'border-box', display: 'flex', alignItems: 'center', padding: '0 12px', borderRadius: 8, boxShadow: 'inset 0 0 0 1.5px #C9D6EC', ...mono(14, colors.ink, 500) }}>{b}</span></div>)}</div>
      </Box>
      <Box dk="t10-dependencies1" x={406} y={51} w={206} h={248} title="Spring Starter Project" mark="spring" on={s(2)}>
        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>{t.map((q, i) => <div key={q} data-k={`t10-tick${i + 1}`} style={{ height: 38, display: 'flex', alignItems: 'center', gap: 11, padding: '0 10px', borderRadius: 9, background: i ? '#F6F8FC' : '#E3ECFD', boxShadow: i ? undefined : `inset 0 0 0 2px ${BLUE}` }}><Tick on={!i} live={live} /><span style={tag(15, i ? '#5A6B88' : undefined)}>{q}</span></div>)}</div>
      </Box>
    </Area>
  )
}

/* ---------------------------------------------------------------- a two-column table inside a figure: a property and its meaning */
const Rows = ({ x, y, w, head, rows, rh, split, on, dk, size = 15 }: { x: number; y: number; w: number; head: string[]; rows: [string, string][]; rh: number; split: number; on: (i: number) => boolean; dk: string; size?: number }) => (
  <div data-k={dk} style={{ ...box(x, y, w, 38 + rh * rows.length), zIndex: 3, borderRadius: 13, overflow: 'hidden', background: '#FFF', boxShadow: '0 0 0 1.5px #D3DEF6, 0 16px 28px -20px rgba(16,32,58,0.55)' }}>
    <div style={{ height: 38, display: 'flex', alignItems: 'center', background: BLUE }}>{head.map((t, i) => <span key={t} style={{ ...tag(16, '#FFFFFF'), width: i ? undefined : split, paddingLeft: 18, boxSizing: 'border-box', textAlign: 'left' }}>{t}</span>)}</div>
    {rows.map(([a, b], i) => <Show key={a} on={on(i)}><div data-k={`${dk}-row${i + 1}`} style={{ height: rh, display: 'flex', alignItems: 'center', boxSizing: 'border-box', borderTop: i ? '1px solid #E4EAF5' : undefined }}><span style={{ width: split, flexShrink: 0, paddingLeft: 18, boxSizing: 'border-box', ...mono(size) }}>{a}</span><span style={{ ...wrap(17), flex: 1, padding: '0 16px 0 18px', lineHeight: 1.3 }}>{b}</span></div></Show>)}
  </div>
)

/* ---------------------------------------------------------------- T13: the two false properties, and what each one means */
const T13: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={1070} h={246}>
      <Code dk="t13-code1" x={0} y={0} w={500} pane={P(p)} on={s(1)} />
      <Wire pts={[[250, 188], [250, 200]]} color="#C2560C" head={8} on={s(2)} />
      <Card dk="t13-note1" x={120} y={204} w={260} h={42} tone="warm" on={s(2)}><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 11 }}><span className={live ? PULSE : undefined} style={{ display: 'grid' }}><Ico3D name="server" size={27} loop="none" /></span><span style={tag(17, '#B4461A')}>Server, Not Client</span></div></Card>
      <Show on={s(2)}><Rows dk="t13-table1" x={520} y={0} w={550} head={['Property', 'Meaning']} rows={p.rows as [string, string][]} rh={69} split={258} on={() => true} /></Show>
    </Area>
  )
}

/* ---------------------------------------------------------------- the Eureka dashboard, with the TR's own heading and two columns */
function Dash({ x, y, w, h, rows, on, dk, url = true, struck = -1, hot = false, live, title, message, rh = 44, empty }: { x: number; y: number; w: number; h: number; rows: string[][]; on: boolean; dk: string; url?: boolean; struck?: number; hot?: boolean; live: boolean; title?: string; message?: string; rh?: number; empty?: string }) {
  const c1 = Math.round(w * (url ? 0.36 : 0.33))
  return (
    <Box dk={dk} x={x} y={y} w={w} h={h} title="Eureka Dashboard" mark="spring" on={on}>
      {title && <span data-k={`${dk}-when1`} style={{ ...tag(14, '#FFFFFF'), position: 'absolute', left: 170, top: 5, height: 22, lineHeight: '22px', padding: '0 12px', borderRadius: 99, background: struck < 0 ? BLUE : '#B4232A' }}>{title}</span>}
      {url && <div style={{ height: 44, display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', borderBottom: '1px solid #E4EAF5' }}><Ico3D name="globe" size={22} loop="none" /><span data-k={`${dk}-url1`} style={{ flex: 1, height: 30, display: 'flex', alignItems: 'center', padding: '0 14px', borderRadius: 99, background: '#EEF3FF', ...mono(15) }}>http://localhost:8761</span></div>}
      {message && <div data-k={`${dk}-message1`} className={live ? BLINK : undefined} style={{ margin: '10px 16px 0', color: '#D1242F', fontFamily: MONO, fontWeight: 700, fontSize: 13.5, lineHeight: '18px', textWrap: 'balance' }}>{message}</div>}
      <div style={{ padding: `${url ? 14 : 10}px 16px 0` }}>
        <div data-k={`${dk}-heading1`} style={{ ...tag(url ? 17 : 15), textAlign: 'left', marginBottom: url ? 12 : 8 }}>Instances currently registered with Eureka</div>
        <div style={{ height: url ? 32 : 26, display: 'flex', alignItems: 'center', background: '#EDF2FB', borderRadius: '8px 8px 0 0' }}>{['Application', 'Status'].map((t, i) => <span key={t} style={{ ...tag(15), width: i ? undefined : c1, paddingLeft: 14, boxSizing: 'border-box', textAlign: 'left' }}>{t}</span>)}</div>
        {empty && <div style={{ height: rh + 6, display: 'flex', alignItems: 'center', paddingLeft: 14, borderBottom: '1px solid #E4EAF5' }}><span style={{ position: 'relative', padding: '6px 12px' }}><span aria-hidden data-k={`${dk}-ring1`} className={live ? BLINK : undefined} style={{ position: 'absolute', inset: 0, borderRadius: 10, boxShadow: `0 0 0 2.5px ${ORANGE}` }} /><span style={tag(17)}>{empty}</span></span></div>}
        {rows.map(([a, b], i) => {
          const gone = i === struck
          return <div key={a} data-k={`${dk}-row${i + 1}`} style={{ position: 'relative', height: rh, display: 'flex', alignItems: 'center', background: gone ? '#FDECEC' : hot ? '#E4EDFF' : '#FFFFFF', boxShadow: hot && !gone ? `inset 3px 0 0 ${BLUE}` : undefined, borderBottom: '1px solid #E4EAF5' }}>
            <span style={{ ...mono(15, gone ? '#B4232A' : colors.ink, 700), width: c1, flexShrink: 0, paddingLeft: 14, boxSizing: 'border-box' }}>{a}</span><span style={{ paddingLeft: 14, display: 'flex', alignItems: 'center', gap: 10 }}><span className={live && !gone ? BLINK : undefined} style={{ width: 10, height: 10, borderRadius: 9, background: gone ? RED : GREEN }} /><span style={mono(url ? 14.5 : 14, gone ? '#B4232A' : colors.ink, 500)}>{b}</span></span>
            {gone && <><span aria-hidden style={{ position: 'absolute', left: 10, right: 52, top: rh / 2 - 1, height: 2.5, borderRadius: 3, background: RED }} /><span className={live ? PULSE : undefined} style={{ position: 'absolute', right: 12, top: rh / 2 - 14, display: 'grid' }}><Ico3D name="cross" size={28} loop="none" /></span></>}
          </div>
        })}
      </div>
    </Box>
  )
}
const ConsoleBox = ({ x, y, w, line, on, dk, live, size = 15 }: { x: number; y: number; w: number; line: string; on: boolean; dk: string; live: boolean; size?: number }) => (
  <Box dk={dk} x={x} y={y} w={w} h={82} title="Console" on={on}><div data-k={`${dk}-line1`} style={{ margin: '9px 10px', height: 32, borderRadius: 8, background: '#E4EDFF', boxShadow: `inset 3px 0 0 ${BLUE}`, display: 'flex', alignItems: 'center', gap: 11, padding: '0 12px', ...mono(size, colors.ink) }}><span className={live ? BLINK : undefined} style={{ width: 10, height: 10, borderRadius: 9, background: GREEN, flexShrink: 0 }} />{line}</div></Box>
)
const T14: Fig = (p) => {
  const { s, live } = useBuild(p)
  return <Area w={576} h={340}><ConsoleBox dk="t14-console1" x={0} y={0} w={576} line="Tomcat started on port 8761" on={s(1)} live={live} /><Dash dk="t14-dashboard1" x={0} y={100} w={576} h={240} rows={[]} empty="No instances available" on={s(2)} live={live} /></Area>
}
const T18: Fig = (p) => {
  const { s, live } = useBuild(p)
  return <Area w={606} h={320}><ConsoleBox dk="t18-console1" x={0} y={0} w={606} size={13.6} line={String(p.line)} on={s(1)} live={live} /><Wire pts={[[303, 86], [303, 106]]} head={8} on={s(2)} /><Dash dk="t18-dashboard1" x={0} y={112} w={606} h={208} rows={p.rows as string[][]} hot on={s(2)} live={live} /></Area>
}
const T21: Fig = (p) => {
  const { s, live } = useBuild(p)
  return <Area w={586} h={292}><Dash dk="t21-dashboard1" x={0} y={0} w={586} h={292} rows={p.rows as string[][]} rh={56} hot on={s(1)} live={live} /></Area>
}
const T23: Fig = (p) => {
  const { s, live } = useBuild(p), rows = p.rows as string[][]
  return <Area w={540} h={392}><Dash dk="t23-before1" x={0} y={0} w={540} h={164} rows={rows} rh={34} url={false} title="Before" on={s(1)} live={live} /><Dash dk="t23-after1" x={0} y={178} w={540} h={214} rows={rows} rh={34} url={false} title="After" struck={1} message={String(p.message)} on={s(2)} live={live} /></Area>
}

/* ---------------------------------------------------------------- T15, T19: Add Starters, its ticks, and what it adds to pom.xml */
const Starters: Fig = (p) => {
  const { s, live } = useBuild(p)
  const id = String(p.id), ticks = p.ticks as string[], two = ticks.length > 1, H = two ? 222 : 218
  const btn = (t: string, solid: boolean) => <span data-k={`${id}-${t.toLowerCase()}1`} style={{ ...tag(15, solid ? '#FFFFFF' : colors.brandDark), padding: '9px 22px', borderRadius: 9, background: solid ? BLUE : '#FFFFFF', boxShadow: solid ? 'none' : 'inset 0 0 0 1.5px #A9C2F7' }}>{t}</span>
  return (
    <Area w={572} h={H + 134}>
      <Box dk={`${id}-dialog1`} x={0} y={0} w={572} h={H} title="Add Starters" mark="spring" on={s(1)}>
        <div style={{ padding: two ? 16 : 18, display: 'flex', flexDirection: 'column', gap: two ? 9 : 12 }}>
          {!two && <div data-k={`${id}-search1`} style={{ height: 40, borderRadius: 10, boxShadow: 'inset 0 0 0 1.5px #C9D6EC', display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px', ...mono(16, colors.ink) }}><Ico3D name="search" size={24} loop="none" />Eureka<i className={live ? BLINK : undefined} style={{ width: 2, height: 20, marginLeft: -8, background: BLUE }} /></div>}
          {ticks.map((t, i) => <div key={t} data-k={`${id}-tick${i + 1}`} style={{ height: 46, borderRadius: 10, background: '#E3ECFD', boxShadow: `inset 0 0 0 2px ${BLUE}`, display: 'flex', alignItems: 'center', gap: 14, padding: '0 14px' }}><Tick on live={live} /><Ico3D name={t === 'OpenFeign' ? 'plugin' : 'book'} size={28} loop="none" /><span style={tag(17)}>{t}</span></div>)}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: two ? 9 : 0 }}>{btn('Next', false)}{btn('Finish', true)}</div>
        </div>
      </Box>
      <Code dk={`${id}-code1`} x={0} y={H + 14} w={572} h={120} pane={P(p)} on={s(2)} />
    </Area>
  )
}

/* ---------------------------------------------------------------- T17: the last line points at the server */
const R17 = K.ride('t17', [[786, 137], [858, 137]], 0, 1.1, 2)
const T17: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={1070} h={336}>
      <Code dk="t17-code1" x={0} y={0} w={780} pane={P(p)} on={s(1)} />
      <Wire pts={[[786, 137], [866, 137]]} on={s(2)} />
      <Svc dk="t17-eureka1" x={872} y={0} w={198} h={168} name="Eureka Server" icon="book" p="8761" size={66} on={s(2)} />
      <Show on={s(3)}><Rows dk="t17-table1" x={0} y={190} w={1070} head={['Property', 'Meaning']} rows={p.rows as [string, string][]} rh={54} split={450} on={() => true} size={16} /></Show>
      {live && <Token cls={R17} />}
    </Area>
  )
}

/* ---------------------------------------------------------------- T17-B: the service starts, its name and address go into the directory */
const R17B = K.ride('t17b', [[204, 150], [288, 150]], 0, 1.2, 2.4)
const T17B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={556} h={300}>
      <Svc dk="t17-product1" x={0} y={40} w={198} h={220} name="product-service" icon="package" p="8081" size={92} on={s(1)} />
      <Wire pts={[[204, 150], [298, 150]]} color={GREEN} on={s(2)} /><Tag x={200} y={120} w={96} size={16} on={s(2)}>Registers</Tag>
      <Card dk="t17-directory1" x={304} y={0} w={252} h={300} on={s(2)}>
        <div style={{ position: 'absolute', left: 20, right: 20, top: 20, display: 'flex', alignItems: 'center', gap: 13 }}><Plinth size={54}><Ico3D name="book" size={41} loop="bob" /></Plinth><span style={tag(19)}>Eureka Server</span></div>
        {[['Name', 'product-service', 'tag'], ['Address', 'localhost:8081', 'pin']].map(([a, b, ic], i) => <Show key={a} on={s(3)} delay={i * 120} style={{ ...box(20, 94 + i * 97, 212, 87) }}><div data-k={`t17-entry${i + 1}`} style={{ height: 87, borderRadius: 13, background: '#EAF7EF', boxShadow: 'inset 0 0 0 1.5px #B8E2C8', padding: '13px 14px', boxSizing: 'border-box' }}><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Ico3D name={ic as Ico3DName} size={24} loop="none" /><span style={tag(15)}>{a}</span></span><span style={{ ...mono(17, colors.ink), display: 'block', marginTop: 13, lineHeight: 1 }}>{b}</span></div></Show>)}
      </Card>
      {live && <Token cls={R17B} tone={GREEN} />}
    </Area>
  )
}
const T20: Fig = (p) => {
  const { s, live } = useBuild(p)
  return <Area w={1070} h={272}><Code dk="t20-code1" x={115} y={0} w={840} pane={P(p)} on={s(1)} /><ConsoleBox dk="t20-console1" x={115} y={190} w={840} size={16} line={String(p.line)} on={s(2)} live={live} /></Area>
}

/* ---------------------------------------------------------------- T22: the request works, on the old address */
const T22: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={566} h={336}>
      <Box dk="t22-postman1" x={0} y={0} w={566} h={226} title="Postman" mark="postman" on={s(1)}>
        <div style={{ height: 52, display: 'flex', alignItems: 'center', gap: 12, padding: '0 18px', borderBottom: '1px solid #E4EAF5' }}><span data-k="t22-method1" style={{ ...tag(15, '#FFFFFF'), background: BLUE, borderRadius: 9, padding: '9px 16px' }}>POST</span><span data-k="t22-url1" style={{ flex: 1, height: 34, display: 'flex', alignItems: 'center', padding: '0 14px', borderRadius: 9, boxShadow: 'inset 0 0 0 1.5px #C9D6EC', ...mono(15, colors.ink) }}>http://localhost:8082/orders</span></div>
        <div data-k="t22-body1" style={{ ...box(18, 96, 530, 28), display: 'flex', alignItems: 'center', gap: 16 }}><span style={tag(16)}>Body</span><span style={mono(15, colors.ink, 500)}>{hl((p.req as string[])[0])}</span></div>
        <Show on={s(1)} style={{ ...box(18, 136, 530, 72) }}><div data-k="t22-response1" style={{ height: 72, borderRadius: 13, background: '#EAF7EF', boxShadow: 'inset 0 0 0 1.5px #A9DDBD', display: 'flex', alignItems: 'center', gap: 16, padding: '0 18px' }}><span className={live ? PULSE : undefined} style={{ display: 'grid' }}><Ico3D name="check" size={42} loop="none" /></span><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}><span style={tag(17, '#15803D')}>Success Response</span><span style={{ ...tag(16, colors.ink), fontWeight: 500 }}>It works exactly as before</span></span></div></Show>
      </Box>
      <Wire pts={[[283, 230], [283, 246]]} color="#C2560C" head={8} on={s(2)} />
      <Card dk="t22-note1" x={0} y={252} w={566} h={84} tone="warm" on={s(2)}><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 18, padding: '0 20px' }}><Plinth size={50} warm><Ico3D name="lock-red" size={37} loop="bob" /></Plinth><span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}><span style={tag(18, '#B4461A')}>Still Using Hardcoded URL</span><span style={{ ...mono(16, colors.ink), lineHeight: 1 }}>{hl('url = "http://localhost:8081"')}</span></span></div></Card>
    </Area>
  )
}

/* ---------------------------------------------------------------- T24: three boxes in order */
const R24 = [0, 1].map((i) => K.ride(`t24${i}`, [[i * 370 + 336, 131], [i * 370 + 362, 131]], i * 0.9, i * 0.9 + 0.7, 2.4))
const T24: Fig = (p) => {
  const { s, live } = useBuild(p)
  const it = p.items as { name: string; port: string; why: string; ico: Ico3DName }[]
  return (
    <Area w={1070} h={262}>
      {it.map((q, i) => (
        <Fragment key={q.name}>
          <Card dk={`t24-box${i + 1}`} x={i * 370} y={0} w={330} h={262} on={s(i + 1)}>
            <Num n={i + 1} dk={`t24-number${i + 1}`} style={{ position: 'absolute', left: 20, top: 20, width: 36, height: 36, fontSize: 20 }} />
            <div style={{ ...box(20, 24, 290, 150), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 11 }}><Plinth size={78}><Ico3D name={q.ico} size={59} loop="bob" d={i * 0.3} /></Plinth><span style={tag(20)}>{q.name}</span><span style={{ display: 'flex', alignItems: 'center', gap: 9 }}><span style={tag(15)}>Port</span>{port(q.port)}</span></div>
            <div data-k={`t24-why${i + 1}`} style={{ ...box(20, 186, 290, 56), display: 'grid', placeItems: 'center' }}><span style={{ ...wrap(17), textAlign: 'center' }}>{q.why}</span></div>
          </Card>
          {i < 2 && <Wire pts={[[i * 370 + 334, 131], [i * 370 + 366, 131]]} on={s(i + 2)} />}
        </Fragment>
      ))}
      {live && R24.map((c) => <Token key={c} cls={c} />)}
    </Area>
  )
}
export const figures: Record<string, Fig> = { TreeFig, CodeFig, T03, T04, T04B, T05, T06, T09, T10, T13, T14, T18, T21, T23, Starters, T17, T17B, T20, T22, T24 }
