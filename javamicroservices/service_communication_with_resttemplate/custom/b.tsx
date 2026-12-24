import { Fragment } from 'react'
import { colors } from '@/design/tokens'
import { Ico3D, type Ico3DName } from '@/engine/icons3d'
import { ORANGE, Show, Panel, Plinth, MarkTile, Wire, Token, tag } from '@/engine/figkit'
import { K, Area, useBuild, box, Node, Tag, Card, PULSE, BLINK, BLUE, GREEN, RED, MONO, MK, Chip, Mark, Box, Code, Grid, Tree, hl, codeH, rowOf, TONE, type Pane, type TreeRow, type Fig } from './kit'
import { Svc } from './a'

/* SERVICE COMMUNICATION WITH RESTTEMPLATE, sections 4-6 (T19-T51). Code, SQL and JSON come from deck.json (gen.py checks
   them against the TR); a window shows only what the TR gives, never an invented log line. */
const P = (p: Record<string, unknown>, k = 'pane') => p[k] as Pane

/* ---------------------------------------------------------------- T24, T36: an interface with no body, its free methods */
const RepoFig: Fig = (p) => {
  const { s } = useBuild(p)
  const pane = P(p), id = String(p.id), w = Number(p.w), h = codeH(pane.lines.length, pane.size), m = p.methods as string[], hot = p.hot === true
  return (
    <Area w={w} h={h + 166}>
      <Code dk={`${id}-code1`} x={0} y={0} w={w} pane={pane} on={s(1)} />
      <Wire pts={[[w / 2, h + 4], [w / 2, h + 38]]} on={s(2)} />
      <Card dk={`${id}-repository1`} x={0} y={h + 44} w={w} h={122} on={s(2)}>
        <div style={{ position: 'absolute', left: 20, right: 20, top: 16, display: 'flex', alignItems: 'center', gap: 12 }}><Plinth size={40}><Ico3D name="layers" size={30} loop="bob" /></Plinth><span style={tag(18)}>{String(p.name)}</span></div>
        <div style={{ position: 'absolute', left: 20, right: 20, top: 68, display: 'flex', gap: 14 }}>
          {m.map((t, i) => <span key={t} data-k={`${id}-method${i + 1}`} style={{ flex: 1, height: 38, borderRadius: 10, display: 'grid', placeItems: 'center', background: hot ? BLUE : '#E9F0FF', boxShadow: hot ? 'none' : 'inset 0 0 0 1.5px #C9D9FB', fontFamily: MONO, fontWeight: 600, fontSize: 16, color: hot ? '#FFFFFF' : colors.brandDark }}>{t}</span>)}
        </div>
      </Card>
    </Area>
  )
}

/* ---------------------------------------------------------------- T22, T34, T39: each field level with what it becomes */
const MAP_R = [0, 1, 2, 3, 4, 5].map((_, i) => K.ride(`map${i}`, [[0, 0], [100, 0]], 0.25 * i, 0.25 * i + 1, 2.8))
const MapFig: Fig = (p) => {
  const { s, live } = useBuild(p)
  const L = P(p), size = L.size ?? 14, rh = rowOf(size), id = String(p.id), W = Number(p.w), lw = Number(p.lw), rw = Number(p.rw)
  const links = p.links as [number, number][], R = p.right as Pane | undefined, g = p.grid as { title: string; cols: string[]; rows: string[][]; keyCol?: number } | undefined
  /* the right window starts so that its first linked row is level with the first linked line */
  const row0 = links[0][1] + (g ? 1 : 0), dy = (links[0][0] - row0) * rh
  const rH = 48 + (g ? g.rows.length + 1 : R!.lines.length) * rh, lH = codeH(L.lines.length, size), H = Math.max(lH, dy + rH)
  const x0 = lw + 6, x1 = W - rw - 6, k = (x1 - x0 - 14) / 100
  return (
    <Area w={W} h={H}>
      <Code dk={`${id}-code1`} x={0} y={0} w={lw} pane={L} on={s(1)} />
      {g ? <Grid dk={`${id}-table1`} x={W - rw} y={dy} w={rw} title={g.title} cols={g.cols} rows={g.rows} size={size} rh={rh} on={s(1)} /> : <Code dk={`${id}-code2`} x={W - rw} y={dy} w={rw} pane={R!} on={s(1)} />}
      {links.map(([a], i) => {
        const y = 40 + a * rh + rh / 2
        return <Fragment key={i}><Wire pts={[[x0, y], [x1, y]]} on={s(2)} head={9} />{live && <div style={{ position: 'absolute', left: x0, top: y, transform: `scaleX(${k})`, transformOrigin: '0 0' }}><div style={{ position: 'absolute' }}><Token cls={MAP_R[i % 6]} size={9} /></div></div>}</Fragment>
      })}
    </Area>
  )
}

/* ---------------------------------------------------------------- T19: the starter wizard, its fields and its three ticks */
const T19: Fig = (p) => {
  const { s, live } = useBuild(p)
  const f = p.fields as [string, string][], t = p.ticks as string[]
  return (
    <Area w={612} h={350}>
      <Box dk="t19-wizard1" x={0} y={0} w={390} h={350} title="Spring Starter Project" mark="spring" on={s(1)}>
        <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 9 }}>{f.map(([a, b], i) => <div key={a} data-k={`t19-field${i + 1}`} style={{ display: 'flex', alignItems: 'center', height: 32 }}><span style={{ ...tag(15, '#40536E'), width: 104, textAlign: 'left' }}>{a}</span><span style={{ flex: 1, height: 32, boxSizing: 'border-box', display: 'flex', alignItems: 'center', padding: '0 12px', borderRadius: 8, boxShadow: 'inset 0 0 0 1.5px #C9D6EC', fontFamily: MONO, fontSize: 14, color: colors.ink }}>{b}</span></div>)}</div>
      </Box>
      <Box dk="t19-dependencies1" x={406} y={75} w={206} h={200} title="Spring Starter Project" mark="spring" on={s(1)}>
        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>{t.map((q, i) => <div key={q} data-k={`t19-tick${i + 1}`} style={{ height: 38, display: 'flex', alignItems: 'center', gap: 12, padding: '0 10px', borderRadius: 9, background: '#EEF3FF' }}><span className={live ? PULSE : undefined} style={{ width: 20, height: 20, borderRadius: 5, display: 'grid', placeItems: 'center', background: BLUE, flexShrink: 0 }}><svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span><span style={tag(15)}>{q}</span></div>)}</div>
      </Box>
    </Area>
  )
}

/* ---------------------------------------------------------------- T28: the class, and what each part means beside it */
const T28: Fig = (p) => {
  const { s } = useBuild(p)
  const pane = P(p), rows = p.rows as [string, string][], h = codeH(pane.lines.length, pane.size), rh = (h - 36) / rows.length
  const cell = (t: string, w: number, mono: boolean) => <span style={{ width: w, padding: '0 12px', boxSizing: 'border-box', flexShrink: 0, fontFamily: mono ? MONO : tag(14).fontFamily, fontSize: mono ? 13 : 15, fontWeight: mono ? 600 : 500, lineHeight: 1.35, color: mono ? undefined : colors.ink }}>{mono ? hl(t) : t}</span>
  return (
    <Area w={1070} h={h}>
      <Code dk="t28-code1" x={0} y={0} w={552} pane={pane} on={s(1)} />
      <Show on={s(2)} style={{ ...box(572, 0, 498, h), zIndex: 3 }}>
        <div data-k="t28-table1" style={{ height: h, borderRadius: 13, overflow: 'hidden', background: '#FFF', boxShadow: '0 0 0 1.5px #D3DEF6, 0 16px 28px -20px rgba(16,32,58,0.55)' }}>
          <div style={{ height: 36, display: 'flex', alignItems: 'center', background: BLUE }}>{['Code', 'Meaning'].map((t, i) => <span key={t} style={{ ...tag(15, '#FFFFFF'), width: i ? 268 : 230, padding: '0 12px', boxSizing: 'border-box', textAlign: 'left' }}>{t}</span>)}</div>
          {rows.map(([a, b], i) => <div key={a} data-k={`t28-row${i + 1}`} style={{ height: rh, display: 'flex', alignItems: 'center', boxSizing: 'border-box', borderTop: i ? '1px solid #E4EAF5' : undefined }}>{cell(a, 230, true)}{cell(b, 268, false)}</div>)}
        </div>
      </Show>
    </Area>
  )
}

/* ---------------------------------------------------------------- T30-B: the URL, cut into the parts the annotations read */
const R30 = [K.ride('t30a', [[428, 92], [428, 146], [175, 146], [175, 190]], 0, 1.4, 4), K.ride('t30b', [[697, 92], [697, 146], [524, 146], [524, 190]], 1.2, 2.4, 4), K.ride('t30c', [[678, 250], [726, 250]], 2.6, 3.4, 4)]
const T30B: Fig = (p) => {
  const { s, live } = useBuild(p)
  const card = (x: number, w: number, code: string, ic: Ico3DName, dk: string, on: boolean) => <Card dk={dk} x={x} y={188} w={w} h={124} on={on}><div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}><Plinth size={52}><Ico3D name={ic} size={40} loop="bob" /></Plinth><span style={{ fontFamily: MONO, fontWeight: 600, fontSize: 16.5, whiteSpace: 'nowrap' }}>{hl(code)}</span></div></Card>
  const part = (x: number, w: number, t: string, dk: string) => <div data-k={dk} style={{ ...box(x, 0, w, 84), borderRadius: 16, background: '#E9F0FF', boxShadow: 'inset 0 0 0 2px #A9C2F7', display: 'grid', placeItems: 'center', zIndex: 3 }}><span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 48, color: colors.brandDark, lineHeight: 1 }}>{t}</span></div>
  return (
    <Area w={1070} h={312}>
      {part(273, 310, '/products', 't30-part1')}{part(597, 200, '/1', 't30-part2')}
      <Wire pts={[[428, 90], [428, 138], [175, 138], [175, 182]]} on={s(1)} />{card(0, 350, '@RequestMapping("/products")', 'folder', 't30-class1', s(1))}
      <Wire pts={[[697, 90], [697, 138], [524, 138], [524, 182]]} on={s(2)} />{card(374, 300, '@GetMapping("/{id}")', 'link', 't30-method1', s(2))}
      <Wire pts={[[680, 250], [728, 250]]} on={s(3)} />{card(734, 336, '@PathVariable("id") Long id', 'key', 't30-id1', s(3))}
      {live && R30.map((c) => <Token key={c} cls={c} />)}
    </Area>
  )
}

/* ---------------------------------------------------------------- T31: the browser and the Console */
const T31: Fig = (p) => {
  const { s, live } = useBuild(p)
  const json = p.json as string[]
  return (
    <Area w={606} h={336}>
      <Box dk="t31-browser1" x={0} y={0} w={606} h={236} title="Browser" icon="globe" on={s(1)}>
        <div style={{ height: 50, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px', borderBottom: '1px solid #E4EAF5' }}><Ico3D name="refresh" size={22} loop="none" /><span data-k="t31-url1" style={{ flex: 1, height: 32, display: 'flex', alignItems: 'center', padding: '0 14px', borderRadius: 99, background: '#EEF3FF', fontFamily: MONO, fontSize: 15, fontWeight: 600, color: colors.brandDark }}>http://localhost:8081/products/1</span></div>
        <div data-k="t31-json1" style={{ padding: '12px 24px', fontFamily: MONO, fontSize: 15.5, lineHeight: '21px', whiteSpace: 'pre', opacity: s(2) ? 1 : 0, transition: 'opacity 420ms ease' }}>{json.map((t, i) => <div key={i}>{hl(t)}</div>)}</div>
      </Box>
      <Box dk="t31-console1" x={0} y={254} w={606} h={82} title="Console" on={s(1)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 50, padding: '0 18px', fontFamily: MONO, fontSize: 15.5, fontWeight: 600, color: colors.ink }}><span className={live ? BLINK : undefined} style={{ width: 11, height: 11, borderRadius: 9, background: GREEN }} />Tomcat started on port 8081</div>
      </Box>
    </Area>
  )
}

/* ---------------------------------------------------------------- T32: the same wizard, and both projects in the explorer */
const T32: Fig = (p) => {
  const { s } = useBuild(p)
  const f = p.fields as [string, string][]
  return (
    <Area w={588} h={350}>
      <Box dk="t32-wizard1" x={0} y={0} w={376} h={350} title="Spring Starter Project" mark="spring" on={s(1)}>
        <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 9 }}>{f.map(([a, b], i) => <div key={a} data-k={`t32-field${i + 1}`} style={{ display: 'flex', alignItems: 'center', height: 32 }}><span style={{ ...tag(15, '#40536E'), width: 104, textAlign: 'left' }}>{a}</span><span style={{ flex: 1, height: 32, boxSizing: 'border-box', display: 'flex', alignItems: 'center', padding: '0 12px', borderRadius: 8, boxShadow: 'inset 0 0 0 1.5px #C9D6EC', fontFamily: MONO, fontSize: 14, color: colors.ink }}>{b}</span></div>)}</div>
      </Box>
      <Tree dk="t32-explorer1" x={390} y={107} w={198} rh={44} size={14} rows={[{ name: 'product-service', kind: 'project' }, { name: 'order-service', kind: 'project' }]} on={s(2)} />
    </Area>
  )
}

/* ---------------------------------------------------------------- T33: six packages beside the settings */
const T33: Fig = (p) => {
  const { s } = useBuild(p)
  return (
    <Area w={1070} h={244}>
      <Tree dk="t33-tree1" x={0} y={0} w={390} rh={28} rows={p.rows as TreeRow[]} on={s(1)} />
      <Code dk="t33-properties1" x={412} y={0} w={658} h={244} pane={P(p)} on={s(2)} />
    </Area>
  )
}

/* ---------------------------------------------------------------- T35: the constructor dialog leaves id out */
const T35: Fig = (p) => {
  const { s, live } = useBuild(p)
  const f = p.fields as string[], pane = P(p), h = codeH(pane.lines.length, pane.size)
  return (
    <Area w={599} h={h}>
      <Code dk="t35-code1" x={0} y={0} w={415} pane={pane} on={s(1)} />
      <Box dk="t35-dialog1" x={427} y={(h - 248) / 2} w={172} h={248} title="Using Fields" on={s(2)}>
        <div style={{ padding: '12px 12px', display: 'flex', flexDirection: 'column', gap: 5 }}>{f.map((t, i) => <div key={t} data-k={`t35-field${i + 1}`} className={!i && live ? PULSE : undefined} style={{ height: 34, display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px', borderRadius: 9, background: i ? undefined : TONE.warm[0], boxShadow: i ? undefined : `inset 0 0 0 2px ${ORANGE}` }}><span style={{ width: 19, height: 19, borderRadius: 5, display: 'grid', placeItems: 'center', background: i ? BLUE : '#FFF', boxShadow: i ? 'none' : 'inset 0 0 0 2px #A9B9D3' }}>{i > 0 && <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}</span><span style={{ fontFamily: MONO, fontSize: 13.5, fontWeight: 600, color: colors.ink }}>{t}</span></div>)}</div>
      </Box>
    </Area>
  )
}

/* ---------------------------------------------------------------- T37: which class each arrow carries */
const X37 = [70, 535, 1000]
const R37 = [K.ride('t37a', [[X37[0] + 56, 66], [X37[1] - 62, 66]], 0, 1, 5), K.ride('t37b', [[X37[1] + 56, 66], [X37[2] - 62, 66]], 1.2, 2.2, 5), K.ride('t37c', [[X37[2] - 56, 104], [X37[1] + 62, 104]], 2.5, 3.5, 5), K.ride('t37d', [[X37[1] - 56, 104], [X37[0] + 62, 104]], 3.7, 4.7, 5)]
const T37: Fig = (p) => {
  const { s, live } = useBuild(p)
  const chip = (i: number, y: number, t: string, on: boolean, w = 170) => { const c = (X37[i] + X37[i + 1]) / 2; return <Chip dk={`t37-${t.toLowerCase()}1`} x={c - w / 2} y={y} w={w} h={34} size={16} on={on}>{t}</Chip> }
  return (
    <Area w={1070} h={172}>
      <Node dk="t37-postman1" x={X37[0]} y={85} size={100} w={140} mark={MK.postman} label="Postman" ts={17} /><Node dk="t37-order1" x={X37[1]} y={85} size={100} w={150} icon="cart" label="order-service" ts={17} /><Node dk="t37-product1" x={X37[2]} y={85} size={100} w={150} icon="package" label="product-service" ts={17} />
      {[0, 1].map((i) => <Fragment key={i}><Wire pts={[[X37[i] + 56, 66], [X37[i + 1] - 56, 66]]} on={s(i + 1)} /><Wire pts={[[X37[i + 1] - 56, 104], [X37[i] + 56, 104]]} color={GREEN} on={s(3 - i)} /></Fragment>)}
      {chip(0, 20, 'OrderRequest', s(1))}{chip(1, 20, 'GET', s(2), 80)}{chip(1, 118, 'ProductResponse', s(2))}{chip(0, 118, 'OrderResponse', s(3))}
      {live && R37.map((c, i) => <Token key={c} cls={c} tone={i > 1 ? GREEN : BLUE} />)}
    </Area>
  )
}

/* ---------------------------------------------------------------- T40: one bean in Spring's container, handed to OrderService */
const T40: Fig = (p) => {
  const { s, live } = useBuild(p)
  const pane = P(p), h = codeH(pane.lines.length), y = h + 18
  return (
    <Area w={586} h={y + 138}>
      <Code dk="t40-code1" x={0} y={0} w={586} pane={pane} on={s(1)} />
      <Panel x={0} y={y} w={340} h={138} on={s(2)}>
        <div style={{ ...box(14, 18, 126, 102), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}><MarkTile src={MK.spring} size={54} /><span style={tag(15)}>Spring Container</span></div>
        <Card dk="t40-bean1" x={150} y={18} w={170} h={102} lit><div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Ico3D name="phone" size={46} loop="bob" /><span style={tag(17)}>RestTemplate</span></div></Card>
      </Panel>
      <Wire pts={[[346, y + 69], [410, y + 69]]} width={3.2} head={12} on={s(3)} />
      <Card dk="t40-orderservice1" x={416} y={y} w={170} h={138} on={s(3)}><div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}><Plinth size={60}><Ico3D name="gear" size={46} loop="spin" /></Plinth><span style={tag(17)}>OrderService</span></div></Card>
      {live && <div style={{ position: 'absolute', left: 0, top: y + 69 }}><Token cls={R40} /></div>}
    </Area>
  )
}
const R40 = K.ride('t40', [[346, 0], [404, 0]], 0, 1.1, 1.8)

/* ---------------------------------------------------------------- T41-B: placeOrder(), one card per numbered comment */
const T41B: Fig = (p) => {
  const { s } = useBuild(p)
  const list = p.items as { title: string; lines: string[]; ico: Ico3DName }[], CW = 526, CH = 166
  return (
    <Area w={1070} h={392}>
      <div data-k="t41-method1" style={{ ...box(0, 0, 1070, 34), borderRadius: 10, background: '#FFFFFF', boxShadow: '0 0 0 1.5px #C4D5FA', display: 'flex', alignItems: 'center', padding: '0 16px', fontFamily: MONO, fontSize: 15.5, fontWeight: 600, whiteSpace: 'pre' }}>{hl(String(p.head))}</div>
      {list.map((it, i) => (
        <Card key={it.title} dk={`t41-step${i + 1}`} x={(i % 2) * 544} y={46 + Math.floor(i / 2) * (CH + 14)} w={CW} h={CH} on={s(i + 1)}>
          <div style={{ position: 'absolute', left: 16, right: 16, top: 12, display: 'flex', alignItems: 'center', gap: 12 }}><Plinth size={36}><Ico3D name={it.ico} size={27} loop="bob" d={i * 0.3} /></Plinth><span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 15.5, color: colors.brandDark }}>{it.title}</span></div>
          <div style={{ position: 'absolute', left: 16, top: 58, fontFamily: MONO, fontSize: 14, lineHeight: '21px', whiteSpace: 'pre', fontVariantLigatures: 'none' }}>{it.lines.map((t, j) => <div key={j}>{hl(t)}</div>)}</div>
        </Card>
      ))}
    </Area>
  )
}

/* ---------------------------------------------------------------- T42: the two lines, and what they set off */
const R42 = [0, 1, 2].map((i) => K.ride(`t42${i}`, [[i * 280 + 234, 0], [i * 280 + 270, 0]], i * 0.9, i * 0.9 + 0.7, 3))
const T42: Fig = (p) => {
  const { s, live } = useBuild(p)
  const pane = P(p), h = codeH(pane.lines.length, pane.size), it = p.items as { text: string; ico: Ico3DName }[], y = h + 22
  return (
    <Area w={1070} h={y + 146}>
      <Code dk="t42-code1" x={150} y={0} w={770} pane={pane} on={s(1)} />
      {it.map((q, i) => <Fragment key={q.text}><Card dk={`t42-step${i + 1}`} x={i * 280} y={y} w={230} h={146} on={s(i + 1)}><div style={{ position: 'absolute', inset: 0, padding: '0 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}><Plinth size={62}><Ico3D name={q.ico} size={47} loop="bob" d={i * 0.3} /></Plinth><span style={{ ...tag(16), whiteSpace: 'normal', lineHeight: 1.25 }}>{q.text}</span></div></Card>{i < 3 && <Wire pts={[[i * 280 + 234, y + 73], [i * 280 + 276, y + 73]]} on={s(i + 2)} />}</Fragment>)}
      {live && <div style={{ position: 'absolute', left: 0, top: y + 73 }}>{R42.map((c) => <Token key={c} cls={c} />)}</div>}
    </Area>
  )
}

/* ---------------------------------------------------------------- T43: the JSON body goes in, an OrderRequest comes out */
const T43: Fig = (p) => {
  const { s, live } = useBuild(p)
  const pane = P(p), h = codeH(pane.lines.length, pane.size), y = h + 16
  return (
    <Area w={606} h={y + 80}>
      <Code dk="t43-code1" x={0} y={0} w={606} pane={pane} on={s(1)} />
      <Card dk="t43-json1" x={0} y={y} w={222} h={80} on={s(2)}><div style={{ position: 'absolute', inset: 0, padding: '0 16px', display: 'flex', alignItems: 'center', gap: 12 }}><MarkTile src={MK.postman} size={42} /><div style={{ fontFamily: MONO, fontSize: 14.5, lineHeight: '22px', whiteSpace: 'pre' }}>{(p.json as string[]).map((t) => <div key={t}>{hl(t)}</div>)}</div></div></Card>
      <Wire pts={[[226, y + 40], [248, y + 40]]} on={s(2)} /><Card dk="t43-requestbody1" x={253} y={y + 18} w={136} h={44} tone="blue" on={s(2)}><Tag x={0} y={14} w={136} size={15} color="#FFFFFF">@RequestBody</Tag></Card><Wire pts={[[393, y + 40], [415, y + 40]]} on={s(3)} />
      <Card dk="t43-object1" x={420} y={y} w={186} h={80} on={s(3)}><div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><Plinth size={42}><Ico3D name="object" size={32} loop="bob" /></Plinth><span style={tag(16)}>OrderRequest</span></div></Card>
      {live && <div style={{ position: 'absolute', left: 0, top: y + 40 }}><Token cls={R43[0]} /><Token cls={R43[1]} /></div>}
    </Area>
  )
}
const R43 = [K.ride('t43a', [[226, 0], [244, 0]], 0, 0.7, 2.4), K.ride('t43b', [[393, 0], [411, 0]], 1, 1.7, 2.4)]

/* ---------------------------------------------------------------- T44-B: the Console dropdown; everything starts on one left edge, x 24 */
const T44B: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={646} h={300}>
      <Box dk="t44-console1" x={0} y={0} w={646} h={300} title="Console" on={s(1)}>
        <div style={{ height: 54, display: 'flex', alignItems: 'center', gap: 10, padding: '0 24px', borderBottom: '1px solid #E4EAF5', background: '#FAFBFE' }}>
          <span data-k="t44-dropdown1" style={{ display: 'flex', alignItems: 'center', gap: 8, height: 38, padding: '0 12px', borderRadius: 9, background: '#FFFFFF', boxShadow: `0 0 0 3px ${ORANGE}` }}><Ico3D name="laptop" size={26} loop="none" /><span className={live ? PULSE : undefined} style={{ display: 'grid' }}><svg width={14} height={10} viewBox="0 0 14 10"><path d="M1 1.5h12L7 9z" fill="#40536E" /></svg></span></span>
        </div>
      </Box>
      <Card dk="t44-list1" x={24} y={96} w={598} h={128} on={s(1)} z={6}>
        {[['ProductServiceApplication', '8081', 'package'], ['OrderServiceApplication', '8082', 'cart']].map(([n, port, ic], i) => <div key={n} data-k={`t44-item${i + 1}`} style={{ ...box(10, 10 + i * 54, 578, 54), borderRadius: 11, background: i ? 'transparent' : '#E4EDFF', display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px', boxSizing: 'border-box' }}><Ico3D name={ic as Ico3DName} size={32} loop="bob" d={i * 0.3} /><span style={{ fontFamily: MONO, fontSize: 15.5, fontWeight: 600, color: colors.ink, width: 290 }}>{n}</span><span style={{ fontFamily: MONO, fontSize: 15, fontWeight: 600, color: colors.brandDark }}>{port}</span></div>)}
      </Card>
      <div style={{ ...box(24, 246, 500, 30), zIndex: 5, display: 'flex', alignItems: 'center', gap: 12, fontFamily: MONO, fontSize: 15.5, fontWeight: 600, color: colors.ink }}><span className={live ? BLINK : undefined} style={{ width: 11, height: 11, borderRadius: 9, background: GREEN }} />Tomcat started on port 8081</div>
    </Area>
  )
}

/* ---------------------------------------------------------------- T45: Postman, the request and the reply */
const T45: Fig = (p) => {
  const { s } = useBuild(p)
  const body = (lines: string[], hot = -1) => <div style={{ fontFamily: MONO, fontSize: 15, lineHeight: '20px', whiteSpace: 'pre' }}>{lines.map((t, i) => <div key={i} style={{ margin: '0 -10px', padding: '0 10px', borderRadius: 6, background: i === hot ? TONE.blue[0] : undefined }}>{hl(t)}</div>)}</div>
  return (
    <Area w={1070} h={284}>
      <Box dk="t45-postman1" x={0} y={0} w={1070} h={284} title="Postman" mark="postman" on={s(1)}>
        <div style={{ height: 56, display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px', borderBottom: '1px solid #E4EAF5' }}>
          <span data-k="t45-method1" style={{ ...tag(16, '#FFFFFF'), background: BLUE, borderRadius: 9, padding: '10px 20px' }}>POST</span><span data-k="t45-url1" style={{ flex: 1, height: 36, display: 'flex', alignItems: 'center', padding: '0 14px', borderRadius: 9, boxShadow: 'inset 0 0 0 1.5px #C9D6EC', fontFamily: MONO, fontSize: 15.5, fontWeight: 600, color: colors.ink }}>http://localhost:8082/orders</span>
        </div>
        <div style={{ ...box(20, 98, 440, 172) }} data-k="t45-body1"><div style={{ ...tag(16), textAlign: 'left', marginBottom: 12 }}>Body → raw → JSON</div>{body(p.req as string[])}</div>
        <div style={{ ...box(478, 104, 2, 162), background: '#E4EAF5' }} />
        <div style={{ ...box(504, 98, 546, 172), opacity: s(2) ? 1 : 0, transition: 'opacity 420ms ease' }} data-k="t45-response1"><div style={{ ...tag(16), textAlign: 'left', marginBottom: 8 }}>Expected Response</div>{body(p.res as string[], 5)}</div>
      </Box>
    </Area>
  )
}

/* ---------------------------------------------------------------- T46: the saved row, and a console for each database */
const T46: Fig = (p) => {
  const { s, live } = useBuild(p)
  const g = p.grid as { cols: string[]; rows: (string | number)[][] }
  const con = (x: number, svc: string, a: string, b: string, db: string, dk: string) => (
    <Box dk={`t46-${dk}1`} x={x} y={190} w={294} h={176} title={`${svc} Console`} on={s(3)}>
      <div style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 10, fontFamily: MONO, fontSize: 16, fontWeight: 600 }}><span className={live ? BLINK : undefined} style={{ width: 10, height: 10, borderRadius: 9, background: GREEN }} /><span style={{ color: '#1F5FD6' }}>{a}</span><span style={{ color: colors.ink }}>{b}</span></div>
      <div style={{ ...box(18, 88, 258, 72), borderRadius: 12, background: '#F1F5FF', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}><Ico3D name="database" size={46} loop="bob" /><span style={{ fontFamily: MONO, fontWeight: 600, fontSize: 16.5, color: colors.brandDark }}>{db}</span></div>
    </Box>
  )
  return (
    <Area w={606} h={366}>
      <Code dk="t46-sql1" x={0} y={0} w={606} pane={P(p)} on={s(1)} />
      <Grid dk="t46-grid1" x={0} y={90} w={606} cols={g.cols} rows={g.rows} keyCol={0} size={13.5} rh={38} weights={[0.62, 1, 1.18, 0.84, 1.08]} on={s(2)} />
      {con(0, 'product-service', 'select', 'product', 'product_db', 'productconsole')}{con(312, 'order-service', 'insert into', 'orders', 'order_db', 'orderconsole')}
    </Area>
  )
}

/* ---------------------------------------------------------------- T47: nine steps, each level with its arrow */
const X47 = [566, 682, 798, 914, 1022], Y47 = (i: number) => 84 + i * 35
const HOPS: [number, number][] = [[0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [2, 1], [1, 1], [1, 4], [1, 0]]
const T47: Fig = (p) => {
  const { s, lit, held } = useBuild(p)
  const list = p.items as string[]
  const lane: [string, Ico3DName | ''][] = [['Postman', ''], ['order-service', 'cart'], ['product-service', 'package'], ['product_db', 'database'], ['order_db', 'database']]
  return (
    <Area w={1070} h={382}>
      {lane.map(([n, ic], i) => <Fragment key={n}><div style={{ ...box(X47[i] - 1.5, 66, 3, 316), background: '#C9D9FB', borderRadius: 3 }} /><Node dk={`t47-lane${i + 1}`} x={X47[i]} y={20} size={40} w={118} icon={ic || undefined} mark={ic ? undefined : MK.postman} label={n} ts={14} /></Fragment>)}
      {list.map((t, i) => {
        const [a, b] = HOPS[i], y = Y47(i), on = s(i + 1), hot = !held && lit === i + 1, back = b < a, c = hot ? ORANGE : back ? GREEN : BLUE, d = b > a ? 1 : -1
        return (
          <Fragment key={t}>
            <Show on={on} style={{ ...box(0, y - 15, 482, 30), zIndex: 4 }}><div data-k={`t47-step${i + 1}`} style={{ height: 30, borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px', background: hot ? '#E3ECFD' : '#FFFFFF', boxShadow: hot ? `inset 0 0 0 2px ${BLUE}` : 'inset 0 0 0 1.5px #DCE5F5', transition: 'background 420ms, box-shadow 420ms' }}><span style={{ ...tag(13, '#FFFFFF'), width: 20, height: 20, borderRadius: 99, background: BLUE, display: 'grid', placeItems: 'center', flexShrink: 0 }}>{i + 1}</span><span style={{ ...tag(15), fontWeight: 500 }}>{t}</span></div></Show>
            {a === b ? <Show on={on} style={{ ...box(X47[a] - 13, y - 13, 26, 26), zIndex: 5 }}><div data-k={`t47-work${i + 1}`} style={{ width: 26, height: 26, borderRadius: 99, background: '#FFFFFF', boxShadow: `0 0 0 2.5px ${c}`, display: 'grid', placeItems: 'center' }}><Ico3D name="gear" size={20} loop="spin" /></div></Show>
              : <Wire pts={[[X47[a] + d * 5, y], [X47[b] - d * 5, y]]} color={c} width={hot ? 4 : 2.8} on={on} />}
          </Fragment>
        )
      })}
    </Area>
  )
}

/* ---------------------------------------------------------------- T48: the other service is down */
const R48 = K.ride('t48', [[96, 100], [178, 100]], 0, 0.9, 2.6)
const T48: Fig = (p) => {
  const { s, live } = useBuild(p)
  return (
    <Area w={500} h={330}>
      <Node dk="t48-postman1" x={46} y={100} size={84} w={92} mark={MK.postman} label="Postman" ts={16.5} />
      <Card dk="t48-status1" x={0} y={0} w={244} h={38} tone="bad" on={s(2)}><Tag x={0} y={11} w={244} size={15.5} color="#B4232A">500 Internal Server Error</Tag></Card>
      <Node dk="t48-order1" x={232} y={100} size={84} w={130} icon="cart" label="order-service" ts={16.5} />
      <Svc dk="t48-product1" x={352} y={10} w={148} h={180} name="product-service" icon="package" size={80} dim={s(1)} />
      <Wire pts={[[92, 100], [186, 100]]} on /><Wire pts={[[278, 100], [346, 100]]} color={RED} dash="7 7" on={s(1)} /><Mark dk="t48-stop1" x={309} y={100} size={38} on={s(1)} pulse={live} />
      <Wire pts={[[232, 174], [232, 214]]} on={s(3)} color={RED} />
      <Box dk="t48-console1" x={0} y={220} w={500} h={110} title="order-service Console" on={s(3)}>
        <div style={{ padding: '14px 18px', fontFamily: MONO, fontSize: 15.5, lineHeight: '25px', fontWeight: 600 }}><div style={{ color: '#B4232A' }}>I/O error: Connection refused</div><div style={{ color: colors.ink }}>GET http://localhost:8081/products/1</div></div>
      </Box>
      {live && <Token cls={R48} />}
    </Area>
  )
}

/* ---------------------------------------------------------------- T51: what is written by hand */
const T51: Fig = (p) => {
  const { s } = useBuild(p)
  const pane = P(p), h = codeH(pane.lines.length, pane.size), it = p.items as { text: string; ico: Ico3DName }[], cw = 190
  return (
    <Area w={606} h={h + 168}>
      <Code dk="t51-code1" x={0} y={0} w={606} pane={pane} on={s(1)} />
      {it.map((q, i) => <Card key={q.text} dk={`t51-pain${i + 1}`} x={i * 208} y={h + 20} w={cw} h={148} tone="warm" on={s(i + 1)}><div style={{ position: 'absolute', inset: 0, padding: '0 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}><Plinth size={62} warm><Ico3D name={q.ico} size={47} loop="bob" d={i * 0.3} /></Plinth><span style={{ ...tag(16.5), whiteSpace: 'normal', lineHeight: 1.25 }}>{q.text}</span></div></Card>)}
    </Area>
  )
}
export const figures: Record<string, Fig> = { RepoFig, MapFig, T19, T28, T30B, T31, T32, T33, T35, T37, T40, T41B, T42, T43, T44B, T45, T46, T47, T48, T51 }
