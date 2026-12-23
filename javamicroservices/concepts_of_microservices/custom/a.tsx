import { Fragment } from 'react'
import { colors } from '@/design/tokens'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { ORANGE, Show, Panel, Plinth, Wire, Token, tag, type Pt } from '@/engine/figkit'
import { K, Frame, loop, useBuild, box, Over, Node, Tag, Lines, Win, PULSE, BLUE, GREEN, MONO, MOD, MODS, Chip, Cell, App, Service, Mark, type Fig } from './kit'
import javaMark from '../images/java.png'
import springMark from '../images/springboot.svg'

/* CONCEPTS OF MICROSERVICES, sections 1-3 (T01-T17). Every figure is whole inside 2.5 s and lights nothing in step with
   the points (standing correction 20). Coordinates are the Frame's; wires are computed from the boxes' own numbers. */

/* ---------------------------------------------------------------- T01: the shop front, Products and Orders */
const R01 = K.ride('t01', [[334, 241], [368, 241]], 0, 1.2, 1.9)
const T01: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={350}>
      <svg data-k="t01-awning1" aria-hidden width={560} height={96} style={{ position: 'absolute', left: 0, top: 0, zIndex: 4, filter: 'drop-shadow(0 8px 8px rgba(20,54,160,0.22))' }}>
        <path d="M 34 0 H 526 L 556 58 H 4 Z" fill="#2D63FB" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = 34 + i * 41, b = 4 + i * 46, w = i % 2 ? '#2D63FB' : '#FFFFFF'
          return <path key={i} d={`M ${a} 0 H ${a + 41} L ${b + 46} 58 V 70 A 23 20 0 0 1 ${b} 70 V 58 Z`} fill={w} stroke="#D3DEF6" strokeWidth={1} />
        })}
      </svg>
      <Panel x={26} y={46} w={508} h={304} on radius={16} tint="linear-gradient(180deg,#E3ECFF,#CFDDFF)" />
      <Show on style={{ ...box(180, 102, 200, 34), zIndex: 5 }}><div data-k="t01-sign1" style={{ height: 34, borderRadius: 10, background: BLUE, display: 'grid', placeItems: 'center' }}><span style={tag(18, '#FFFFFF')}>Online Store</span></div></Show>
      <Panel x={46} y={152} w={284} h={178} on={s(1)}>
        <Tag x={0} y={16} w={284} size={18}>Products</Tag>
        {(['laptop', 'mobile', 'headphones'] as Ico3DName[]).map((ic, i) => <Node key={ic} dk={`t01-product${i + 1}`} x={50 + i * 86} y={90} size={64} w={86} icon={ic} label={['Laptop', 'Phone', 'Headphones'][i]} ts={14.5} d={i * 0.3} />)}
      </Panel>
      <Over><Wire pts={[[334, 241], [372, 241]]} on={s(2)} /></Over>
      <Panel x={376} y={152} w={138} h={178} on={s(2)}>
        <Tag x={0} y={16} w={138} size={18}>Orders</Tag>
        <div data-k="t01-order1" style={box(27, 58, 84, 84)}><Plinth size={84}><Ico3D name="cart" size={64} loop="bob" /></Plinth></div>
      </Panel>
      {live && <Token cls={R01} />}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T02: the roadmap; the TR's words come in as points */
const CW2 = 204, GAP2 = 22.5
const T02: Fig = (p) => {
  const { s, held } = useBuild(p)
  const now = Number(p.now), list = p.points as string[]
  const X = (i: number) => i * (CW2 + GAP2)
  const C = (i: number) => X(i) + CW2 / 2
  const ic: Ico3DName[] = ['database', 'cubes', 'chat', 'scale', 'gate']
  return (
    <div style={{ position: 'relative', width: 1110, height: 346, transform: 'translateY(16px)' }}>
      <div style={{ ...box(C(0), 71, C(4) - C(0), 6), borderRadius: 9, background: '#CBD9F8' }} />
      <div style={{ ...box(C(0), 71, C(now) - C(0), 6), borderRadius: 9, background: BLUE }} />
      {list.map((t, i) => {
        const on = i === now
        return (
          <Fragment key={t}>
            <Show on={s(i + 1)} style={{ ...box(C(i) - 38, 36, 76, 76), zIndex: 3 }}>
              {on && !held && <span aria-hidden className={PULSE} style={{ position: 'absolute', inset: -9, borderRadius: 30, background: 'rgba(45,99,251,0.18)' }} />}
              <span data-k={`t02-stop${i + 1}`} style={{ position: 'relative', display: 'grid' }}><Plinth size={76}><Ico3D name={ic[i]} size={56} loop="bob" d={i * 0.3} /></Plinth></span>
            </Show>
            <Show on={s(i + 1)} delay={90} style={{ ...box(X(i), 146, CW2, 178), zIndex: 2 }}>
              <svg aria-hidden width={28} height={14} style={{ position: 'absolute', left: CW2 / 2 - 14, top: -13 }}><path d="M 14 0 L 28 14 H 0 Z" fill={on ? BLUE : '#FFFFFF'} /></svg>
              <div data-k={`t02-card${i + 1}`} style={{ height: 178, boxSizing: 'border-box', padding: 20, borderRadius: 18, display: 'grid', placeItems: 'center', background: on ? BLUE : '#FFFFFF', boxShadow: on ? '0 20px 34px -18px rgba(45,99,251,0.85)' : '0 0 0 1.5px #D3DEF6, 0 16px 28px -22px rgba(31,64,140,0.55)' }}>
                <span style={{ ...tag(18, on ? '#FFFFFF' : colors.ink), whiteSpace: 'normal', lineHeight: 1.36, fontWeight: on ? 700 : 500 }}>{t}</span>
              </div>
            </Show>
            {on && <Show on={s(i + 1)} style={{ ...box(C(i) - 40, -8, 80, 30), zIndex: 4 }}><div data-k="t02-today1" style={{ height: 30, borderRadius: 99, background: BLUE, display: 'grid', placeItems: 'center' }}><span style={tag(16, '#FFFFFF')}>{String(p.tag)}</span></div></Show>}
          </Fragment>
        )
      })}
    </div>
  )
}

/* ---------------------------------------------------------------- T03: one big stone with the features set in it */
const T03: Fig = (p) => {
  const { s } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <svg data-k="t03-stone1" aria-hidden width={560} height={260} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', filter: 'drop-shadow(0 16px 14px rgba(20,54,160,0.28))' }}>
        <defs>
          <linearGradient id="j2-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5B8BFF" /><stop offset="1" stopColor="#2450D8" /></linearGradient>
          <linearGradient id="j2-stoneR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1F47C4" /><stop offset="1" stopColor="#12308F" /></linearGradient>
        </defs>
        <path d="M 78 32 L 114 4 H 500 L 466 32 Z" fill="#9DBBFF" stroke="#9DBBFF" strokeWidth={4} strokeLinejoin="round" />
        <path d="M 466 32 L 500 4 V 222 L 466 252 Z" fill="url(#j2-stoneR)" stroke="url(#j2-stoneR)" strokeWidth={4} strokeLinejoin="round" />
        <rect x={76} y={30} width={392} height={224} rx={5} fill="url(#j2-stone)" />
      </svg>
      <Tag x={76} y={46} w={392} size={21} color="#FFFFFF">Store Application</Tag>
      <Show on={s(2)} style={{ ...box(96, 84, 352, 152), zIndex: 3 }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 14, background: 'linear-gradient(180deg,#FFFFFF,#E9F0FF)', boxShadow: 'inset 0 3px 8px rgba(18,48,143,0.35)' }} />
        <div style={{ ...box(175, 10, 2, 132), background: '#C6D6F8' }} /><div style={{ ...box(10, 75, 332, 2), background: '#C6D6F8' }} />
        {MODS.map((m, i) => (
          <div key={m} data-k={`t03-feature${i + 1}`} style={{ ...box((i % 2) * 176, Math.floor(i / 2) * 76, 176, 76), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <Ico3D name={MOD[m]} size={46} loop="bob" d={i * 0.3} /><span style={{ ...tag(17), width: 70, textAlign: 'left' }}>{m}</span>
          </div>
        ))}
      </Show>
      {(['code', 'package', 'server'] as Ico3DName[]).map((ic, i) => <Node key={ic} dk={`t03-one${i + 1}`} x={[80, 262, 458][i]} y={305} size={56} w={210} icon={ic} on={s(3)} label={['One Codebase', 'One Package', 'One Running Application'][i]} delay={i * 80} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T04: one app, one JAR, one port, one database */
const X4 = (i: number) => 24 + i * 131
const W4: Pt[][] = MODS.map((_, i) => [[X4(i) + 59, 194], [X4(i) + 59, 238], [280, 238], [280, 262]])
const R4 = W4.map((w, i) => K.ride(`t04${i}`, w, i * 0.45, i * 0.45 + 0.9, 2.4))
const T04: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <App dk="t04-app1" x={0} y={0} w={560} h={210} />
      <Chip dk="t04-jar1" x={364} y={8} w={72} on={s(2)}>JAR</Chip>
      <Chip dk="t04-port1" x={446} y={8} w={94} on={s(3)}>8080</Chip>
      {MODS.map((m, i) => <Cell key={m} dk={`t04-module${i + 1}`} x={X4(i)} y={66} w={118} h={122} name={m} size={56} ts={17} on={s(1)} delay={i * 60} />)}
      {W4.map((w, i) => <Wire key={i} pts={w} on={s(4)} head={i === 0 ? 10 : 0} />)}
      <Node dk="t04-database1" x={280} y={300} size={70} icon="database" label="One Database" ts={17} w={200} on={s(4)} />
      {live && R4.map((c) => <Token key={c} cls={c} size={9} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T05: one person, four jobs, one after another */
const J5: [string, Ico3DName, number, number][] = [['Order', 'policy', 84, 70], ['Cook', 'pan', 476, 70], ['Serve', 'cloche', 476, 262], ['Bill', 'receipt', 84, 262]]
const W5: Pt[][] = J5.map(([, , x, y]) => { const l = x < 280, a = l ? 222 : 338, m = l ? 172 : 388, e = l ? x + 45 : x - 45, sy = y < 180 ? 158 : 190; return [[a, sy], [m, sy], [m, y], [e, y]] })
const R5 = W5.map((w, i) => K.ride(`t05${i}`, w, i * 0.6, i * 0.6 + 0.55, 2.4))
const T05: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={350}>
      <Node dk="t05-person1" x={280} y={174} size={112} icon="user" label="One Person" ts={18} />
      {J5.map(([n, ic, x, y], i) => (
        <Fragment key={n}>
          <Wire pts={W5[i]} on={s(i + 1)} />
          <Node dk={`t05-job${i + 1}`} x={x} y={y} size={84} icon={ic} label={n} ts={18} on={s(i + 1)} d={i * 0.3} />
          {live && <Token cls={R5[i]} size={12} />}
        </Fragment>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T06: Build, Test, Deploy, each ticked */
const R6 = K.ride('t06', [[286, 312], [366, 312]], 0, 1.3, 2)
const T06: Fig = (p) => {
  const { s, live } = useBuild(p)
  const rows: [string, Ico3DName][] = [['Build', 'gear'], ['Test', 'flask'], ['Deploy', 'upload']]
  return (
    <Frame w={560} h={364}>
      {rows.map(([n, ic], i) => (
        <Panel key={n} x={0} y={i * 126} w={560} h={112} on={s(i + 1)}>
          <Node dk={`t06-step${i + 1}`} x={56} y={56} size={68} icon={ic} side label={n} ts={22} lp={i === 0 ? 'spin' : 'bob'} />
          {i === 0 && <span data-k="t06-project1" style={box(292, 21, 70, 70)}><Ico3D name="folder" size={70} loop="bob" /></span>}
          {i === 1 && MODS.map((m, j) => <span key={m} data-k={`t06-tested${j + 1}`} style={box(216 + j * 58, 33, 46, 46)}><Ico3D name={MOD[m]} size={46} loop="bob" d={j * 0.25} /></span>)}
          <span data-k={`t06-tick${i + 1}`} style={box(478, 28, 56, 56)}><Ico3D name="check" size={56} loop="pulse" d={i * 0.3} /></span>
        </Panel>
      ))}
      <Over>
        <Chip dk="t06-jar1" x={216} y={298} w={64} on={s(3)}>JAR</Chip>
        <Wire pts={[[286, 312], [368, 312]]} on={s(3)} />
        <Show on={s(3)} style={box(378, 282, 60, 60)}><span data-k="t06-server1"><Ico3D name="server" size={60} loop="bob" /></span></Show>
        {live && <Token cls={R6} />}
      </Over>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T07: change one line, rebuild all, redeploy all */
const T07: Fig = (p) => {
  const { s } = useBuild(p)
  const rows: [string, Ico3DName][] = [['Change In\nOrder Module', 'code'], ['Rebuild\nEntire App', 'gear'], ['Redeploy\nEntire App', 'upload']]
  return (
    <Frame w={560} h={360}>
      {rows.map(([n, ic], r) => (
        <Fragment key={n}>
          <Panel x={0} y={r * 126} w={556} h={100} on={s(r + 1)}>
            <div data-k={`t07-step${r + 1}`} style={{ ...box(16, 0, 194, 100), display: 'flex', alignItems: 'center', gap: 12 }}>
              <Plinth size={58}><Ico3D name={ic} size={44} loop={r === 1 ? 'spin' : 'bob'} /></Plinth>
              <span style={{ ...tag(16), whiteSpace: 'pre-line', textAlign: 'left', lineHeight: 1.3 }}>{n}</span>
            </div>
            {MODS.map((m, i) => <Cell key={m} dk={`t07-row${r + 1}-module${i + 1}`} x={218 + i * 82} y={10} w={76} h={80} name={m} size={36} ts={14} state={r === 0 ? (m === 'Order' ? 'hot' : 'plain') : 'hot'} />)}
          </Panel>
          {r < 2 && <Wire pts={[[45, r * 126 + 101], [45, r * 126 + 125]]} on={s(r + 2)} />}
        </Fragment>
      ))}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T08: Payment crashes, everything stops */
const SHAKE = loop('shake', 1.8, '0%,70%,100% { transform: translateX(0) } 76%,88% { transform: translateX(-3px) } 82%,94% { transform: translateX(3px) }')
const T08: Fig = (p) => {
  const { s, live } = useBuild(p)
  const order = ['Payment', 'Product', 'Order', 'User']
  return (
    <Frame w={560} h={360}>
      <App dk="t08-app1" x={0} y={0} w={560} h={360} bad={s(1)} head={50} />
      {order.map((m, i) => {
        const x = 24 + (i % 2) * 262, y = 72 + Math.floor(i / 2) * 136, bad = i === 0
        return (
          <div key={m} className={live && bad ? SHAKE : undefined} style={{ position: 'absolute', inset: 0, zIndex: bad ? 4 : 3 }}>
            <Cell dk={`t08-module${i + 1}`} x={x} y={y} w={250} h={124} name={m} size={64} ts={18} state={s(i + 1) ? (bad ? 'bad' : 'dim') : 'plain'} />
            <Mark dk={`t08-down${i + 1}`} x={x + 220} y={y + 30} size={bad ? 40 : 30} on={s(i + 1)} pulse={live && bad} />
          </div>
        )
      })}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T09: three whole copies for one busy module */
const X9 = (c: number) => c * 194
const W9: Pt[][] = [0, 1, 2].map((c) => c === 1 ? [[280, 74], [280, 108]] : [[c ? 318 : 242, 40], [X9(c) + 86, 40], [X9(c) + 86, 108]])
const R9 = W9.map((w, i) => K.ride(`t09${i}`, w, 0.2 * i, 0.9 + 0.2 * i, 1.6))
const T09: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={362}>
      <div data-k="t09-traffic1" style={box(246, 4, 68, 68)}><Plinth size={68}><Ico3D name="users" size={54} loop="bob" /></Plinth></div>
      <Tag x={330} y={12} w={110} size={16}>Heavy Traffic</Tag>
      {[0, 1, 2].map((c) => (
        <Fragment key={c}>
          <Wire pts={W9[c]} on={s(1)} />
          {live && <Token cls={R9[c]} />}
          <Show on={s(1)} delay={c * 90} style={{ ...box(X9(c), 112, 172, 190), zIndex: 2 }}>
            <div data-k={`t09-copy${c + 1}`} style={{ position: 'absolute', inset: 0, borderRadius: 16, background: '#F4F8FF', boxShadow: `0 0 0 2.5px ${BLUE}, 0 16px 26px -18px rgba(31,64,140,0.6)` }} />
            {MODS.map((m, i) => {
              const busy = i === 0
              return (
                <div key={m} data-k={`t09-copy${c + 1}-module${i + 1}`} style={{ ...box(10, i ? 67 + (i - 1) * 38 : 10, 152, i ? 33 : 50), borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px', boxSizing: 'border-box', background: busy ? BLUE : '#E9EDF5' }}>
                  <span style={{ display: 'grid', opacity: busy ? 1 : 0.5 }}><Ico3D name={MOD[m]} size={busy ? 36 : 24} loop={busy ? 'beat' : 'none'} /></span><span style={tag(busy ? 17 : 15, busy ? '#FFFFFF' : '#7382A0')}>{m}</span>
                </div>
              )
            })}
          </Show>
        </Fragment>
      ))}
      <Node dk="t09-memory1" x={150} y={336} size={46} icon="chip" side label="Memory" ts={17} on={s(3)} />
      <Node dk="t09-money1" x={340} y={336} size={46} icon="coin" side label="Money" ts={17} on={s(3)} lp="spin" />
    </Frame>
  )
}

/* ---------------------------------------------------------------- T10: slow teams | lock-in */
const W10: Pt[][] = [[[54, 262], [54, 186]], [[134, 262], [134, 186]], [[214, 262], [214, 186]]]
const R10 = W10.map((w, i) => K.ride(`t10${i}`, w, 0.15 * i, 0.9 + 0.15 * i, 1.9))
const T10: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={560} h={360}>
      <Panel x={0} y={0} w={268} h={360} on>
        <Tag x={0} y={18} w={268} size={18}>Slow Teams</Tag>
        <Win dk="t10-codebase1" x={26} y={54} w={216} h={128} bar={24} on={s(1)}><Lines x={18} y={38} gap={13} h={7} ws={[130, 176, 96, 160, 118, 172, 84]} color="#A9C2F7" /></Win>
        {W10.map((w, i) => <Wire key={i} pts={w} on={s(2)} />)}
        {live && R10.map((c) => <Token key={c} cls={c} tone={ORANGE} size={9} />)}
        <Mark dk="t10-clash1" x={134} y={120} size={50} on={s(2)} pulse={live} />
        {[54, 134, 214].map((x, i) => <Node key={x} dk={`t10-developer${i + 1}`} x={x} y={300} size={66} icon="user" on={s(2)} d={i * 0.3} />)}
      </Panel>
      <Panel x={292} y={0} w={268} h={360} on>
        <Tag x={0} y={18} w={268} size={18}>Lock-In</Tag>
        <Node dk="t10-language1" x={70} y={92} size={70} mark={javaMark} label="One Language" on={s(3)} />
        <Node dk="t10-framework1" x={198} y={92} size={70} mark={springMark} label="One Framework" on={s(3)} />
        <Wire pts={[[70, 156], [70, 184], [134, 184], [134, 206]]} on={s(3)} />
        <Wire pts={[[198, 156], [198, 184], [134, 184]]} on={s(3)} head={0} />
        <Show on={s(3)} style={box(74, 212, 120, 120)}><span data-k="t10-lock1"><Plinth size={120}><Ico3D name="lock" size={92} loop="tilt" /></Plinth></span></Show>
      </Panel>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T12: three services, own port, HTTP between them */
const X12 = (i: number) => i * 204
const H12 = [0, 1].map((i) => ({ go: [[X12(i) + 154, 136], [X12(i + 1) - 4, 136]] as Pt[], back: [[X12(i + 1) - 4, 166], [X12(i) + 156, 166]] as Pt[] }))
const R12 = H12.flatMap((w, i) => [K.ride(`t12g${i}`, w.go, 0, 0.8, 2), K.ride(`t12b${i}`, w.back, 0.95, 1.75, 2)])
const T12: Fig = (p) => {
  const { s, live } = useBuild(p)
  const sv: [string, Ico3DName][] = [['Product Service', 'package'], ['Order Service', 'cart'], ['Payment Service', 'coin']]
  return (
    <Frame w={560} h={346}>
      {sv.map(([n, ic], i) => (
        <Fragment key={n}>
          <Service dk={`t12-service${i + 1}`} x={X12(i)} y={0} w={152} h={346} name={n} icon={ic} size={96} ts={16} on={s(1)} delay={i * 80} foot={84} />
          <Node dk={`t12-port${i + 1}`} x={X12(i) + 34} y={296} size={40} icon="plugin" side label="Own Port" ts={16} on={s(2)} lp="none" />
        </Fragment>
      ))}
      {H12.map((w, i) => (
        <Fragment key={i}>
          <Tag x={X12(i) + 152} y={104} w={52} size={15} on={s(3)}>HTTP</Tag>
          <Wire pts={w.go} on={s(3)} head={9} /><Wire pts={w.back} on={s(3)} head={9} color={GREEN} />
        </Fragment>
      ))}
      {live && R12.map((c, i) => <Token key={c} cls={c} size={8} tone={i % 2 ? GREEN : BLUE} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T13: the team */
const W13: Pt[][] = [[[136, 76], [224, 76]], [[336, 76], [424, 76]]]
const R13 = W13.map((w, i) => K.ride(`t13${i}`, w, i * 1, i * 1 + 0.9, 2.2))
const T13: Fig = (p) => {
  const { s, live } = useBuild(p)
  const who: [string, Ico3DName, number][] = [['Waiter', 'policy', 80], ['Chef', 'pan', 280], ['Cashier', 'receipt', 480]]
  const Person = ({ x, y, tool, size, dk, on, d = 0 }: { x: number; y: number; tool: Ico3DName; size: number; dk: string; on: boolean; d?: number }) => (
    <Show on={on} style={{ ...box(x - size / 2, y, size, size), zIndex: 3 }}>
      <span data-k={dk}><Plinth size={size}><Ico3D name="user" size={Math.round(size * 0.74)} loop="bob" d={d} /></Plinth></span>
      <span style={box(size * 0.62, size * 0.58, size * 0.5, size * 0.5)}><Ico3D name={tool} size={Math.round(size * 0.5)} loop="none" /></span>
    </Show>
  )
  return (
    <Frame w={560} h={350}>
      {who.map(([n, tool, x], i) => (
        <Fragment key={n}>
          <Person dk={`t13-person${i + 1}`} x={x} y={24} tool={tool} size={104} on={s(i + 1)} d={i * 0.3} />
          <Tag x={x - 70} y={146} w={140} size={19} on={s(i + 1)}>{n}</Tag>
        </Fragment>
      ))}
      {W13.map((w, i) => <Wire key={i} pts={w} on={s(i + 2)} />)}
      <Show on={s(4)} style={{ ...box(512, 2, 46, 46), zIndex: 5 }}><span data-k="t13-break1"><Ico3D name="clock" size={46} loop="tilt" /></span></Show>
      <Panel x={140} y={190} w={280} h={160} on={s(5)}>
        <Over>
          <Person dk="t13-chef2" x={84} y={20} tool="pan" size={84} on={s(5)} d={0.2} />
          <Person dk="t13-chef3" x={194} y={20} tool="pan" size={84} on={s(5)} d={0.5} />
          <Tag x={0} y={122} w={280} size={18} on={s(5)}>Two More Chefs</Tag>
        </Over>
      </Panel>
      {live && R13.map((c) => <Token key={c} cls={c} size={11} />)}
    </Frame>
  )
}

/* ---------------------------------------------------------------- T15: one app, a direct method call */
const R15 = [K.ride('t15a', [[100, 124], [186, 124]], 0, 0.8, 2.2), K.ride('t15b', [[330, 124], [408, 124]], 0.9, 1.7, 2.2)]
const T15: Fig = (p) => {
  const { s, live } = useBuild(p)
  const c = { ty: '#9CC2FF', fn: '#FFC78A', num: '#8CE0B4', id: '#E8EEF8' }
  return (
    <Frame w={560} h={360}>
      <Node dk="t15-client1" x={52} y={112} size={84} icon="laptop" label="Client" ts={18} />
      <App dk="t15-app1" x={164} y={0} w={396} h={222} />
      <Chip dk="t15-port1" x={450} y={8} w={92}>8080</Chip>
      <Over>
        <Wire pts={[[100, 124], [188, 124]]} on={s(1)} />
        <Cell dk="t15-order1" x={194} y={64} w={134} h={138} name="Order" size={66} ts={18} />
        <Cell dk="t15-product1" x={410} y={64} w={128} h={138} name="Product" size={66} ts={18} />
        <Wire pts={[[332, 124], [406, 124]]} on={s(2)} />
        {live && R15.map((k) => <Token key={k} cls={k} />)}
      </Over>
      <Show on={s(3)} style={{ ...box(0, 246, 560, 114), zIndex: 3 }}>
        <div data-k="t15-code1" style={{ height: 114, borderRadius: 16, background: '#14224A', boxShadow: '0 16px 26px -18px rgba(16,32,58,0.8)', overflow: 'hidden' }}>
          <div style={{ height: 40, background: '#1D3063', display: 'flex', alignItems: 'center', gap: 10, padding: '0 18px' }}><span style={{ width: 28, height: 28, borderRadius: 8, background: '#FFFFFF', display: 'grid', placeItems: 'center' }}><img src={javaMark} alt="" style={{ width: 22, height: 22, objectFit: 'contain' }} /></span><span style={tag(16, '#FFFFFF')}>Java</span></div>
          <div style={{ height: 74, display: 'grid', placeItems: 'center', fontFamily: MONO, fontSize: 17.5, fontWeight: 500, color: c.id, whiteSpace: 'pre', fontVariantLigatures: 'none' }}><span><span style={{ color: c.ty }}>Product</span> p = productService.<span style={{ color: c.fn }}>getProduct</span>(<span style={{ color: c.num }}>1L</span>);</span></div>
        </div>
      </Show>
    </Frame>
  )
}

/* ---------------------------------------------------------------- T16-B: two applications and an HTTP call */
const A16: Pt[] = [[80, 142], [126, 142]], G16: Pt[] = [[284, 142], [440, 142]]
const R16 = [K.ride('t16a', A16, 0, 0.6, 2.2), K.ride('t16b', G16, 0.7, 1.7, 2.2)]
const T16B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Frame w={600} h={290}>
      <Node dk="t16b-client1" x={42} y={132} size={76} w={84} icon="laptop" label="Client" ts={18} />
      <Wire pts={A16} on={s(1)} />
      <Service dk="t16b-order1" x={132} y={30} w={150} h={230} name="Order Service" icon="cart" size={86} ts={18} chip="8082" chipW={84} on={s(1)} />
      <Chip dk="t16b-call1" x={291} y={98} w={142} on={s(2)} size={14}>GET /products/1</Chip>
      <Wire pts={G16} on={s(2)} />
      <Service dk="t16b-product1" x={446} y={30} w={154} h={230} name="Product Service" icon="package" size={86} ts={18} chip="8081" chipW={84} on={s(2)} />
      {live && R16.map((k) => <Token key={k} cls={k} />)}
    </Frame>
  )
}

export const figures: Record<string, Fig> = { T01, T02, T03, T04, T05, T06, T07, T08, T09, T10, T12, T13, T15, T16B }
