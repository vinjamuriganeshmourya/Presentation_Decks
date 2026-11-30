import { type CSSProperties, type ReactNode } from 'react'
import { colors, fonts } from '@/design/tokens'
import { useInstant } from '@/motion/instant'
import { TILE_SKIN } from '@/decks/figures/card'
import { Ico3D, type Ico3DName, type Badge, type Loop } from '@/engine/icons3d'
import { EASE, ORANGE, Frame, Show, Plinth, MarkTile, Wire, Token, keyframes, tag, heading, useHeld, useHot, type Pt } from '@/engine/figkit'
import awsMark from '../images/tech-aws.png'
import azureMark from '../images/azure.svg'
import gcpMark from '../images/gcp.svg'
import iamMark from '../images/aws-iam.svg'
import ec2Mark from '../images/aws-ec2.svg'
import eipMark from '../images/aws-elastic-ip.svg'
import subnetMark from '../images/aws-private-subnet.svg'

/*
 * SESSION 24 · Infrastructure as Code · builder D: the HCL code cards wired to the real things they name.
 * Generate-slides standing corrections 13-18 and cloud course R7-R15: 3D icons on plinth tiles, official marks on white
 * tiles (never moving), >= 20 px equal padding, orthogonal wires computed from the same constants as the boxes, a flow
 * dot on every live wire, the lit item walking first -> last -> first after the build (starting on the LAST item). Code
 * is DOM text in the mono face, ligatures off, one block per line, a lit line on a soft blue band. Loops animate
 * transform / opacity on HTML elements only. Held (?still): the full final picture, nothing lit, nothing moving.
 * Class prefix `s24d-`.
 *
 *   slide 24 D_T09   566 x 380  the provider file: provider "aws" -> AWS (Azure, GCP faint) (1); region -> Mumbai (2);
 *                               credentials ride in from Environment and IAM Role, a crossed key inside the file (3)
 *   slide 25 D_T09B  566 x 460  the same stage, the file with azurerm in required_providers: required_providers lit, a
 *                               padlock on each version, the aws version line wired to two runs that end the same (1);
 *                               a provider "azurerm" block, wired to Azure (2)
 *   slide 27 D_T10  1100 x 364  (lead) the annotated resource blocks: Type (1), Name (2), Attribute (3), Reference (4),
 *                               each pill wired to its token; the EC2 instance and the Elastic IP to the right
 *   slide 29 D_T11   566 x 380  subnet and instance blocks stacked: subnet_id arrow to the subnet block (1);
 *                               depends_on line appears, wired to the IAM policy tile with a flag (2)
 *   slide 30 D_T11B  566 x 380  the same blocks: build order strip Subnet -> Instance (1); the cidr value flips and a
 *                               refresh ripples back down the arrow to the instance (2)
 */

type Fig = (p: Record<string, unknown>) => ReactNode
const K = keyframes('s24d')
const BLUE = colors.brand
const MONO = fonts.mono
const NOLIG: CSSProperties = { fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0' }
const CW = 0.6 // Fira Code's advance, in em
const LIT_BG = '#E3ECFF'
const MARK_BG = '#CADBFF'
const RIM = 'inset 0 0 0 1.5px #D3DEF6, 0 12px 24px -16px rgba(31,64,140,0.34)'
const LIT = `inset 0 0 0 2.5px ${ORANGE}, 0 10px 22px -12px rgba(255,138,61,0.7)`

const stepOf = (p: Record<string, unknown>) => Number(p.step ?? 0)
const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h, ...extra })

/** the build: the step, the lit item, held. The walk after the build starts on the LAST item (S18 fix). */
function useBuild(p: Record<string, unknown>, period: number) {
  const cnt = Number(p.steps ?? 1)
  const held = useHeld()
  const step = held ? cnt : stepOf(p)
  const raw = useHot(cnt, stepOf(p), period)
  const hot = raw >= 0 && stepOf(p) >= cnt ? (raw + cnt - 1) % cnt : raw
  return { step, hot, held, s: (n: number) => step >= n, done: !held && stepOf(p) >= cnt }
}

/* ------------------------------------------------------------------ pieces */

/** a 3D icon (or a mark) on its plinth with its tag under (or beside) it; the TILE is centred on (x, y) */
function Node({ x, y, label, icon, mark, size = 44, k = 0.74, on = true, lit = false, loop = 'bob', d = 0, t, badge, w = 110, tagSize = 13, side, delay = 0, z = 3, dim = false, children }: { x: number; y: number; label?: string; icon?: Ico3DName; mark?: string; size?: number; k?: number; on?: boolean; lit?: boolean; loop?: Loop; d?: number; t?: number; badge?: Badge; w?: number; tagSize?: number; side?: 'right' | 'left'; delay?: number; z?: number; dim?: boolean; children?: ReactNode }) {
  const instant = useInstant()
  const tile = mark ? <MarkTile src={mark} size={size} lit={lit} /> : (
    <Plinth size={size} lit={lit}><Ico3D name={icon ?? 'doc'} size={Math.round(size * k)} loop={loop} d={d} t={t} badge={badge} /></Plinth>
  )
  const inner = (
    <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
      <div style={{ display: 'grid', placeItems: 'center', opacity: dim ? 0.4 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>{tile}</div>
      {children}
    </div>
  )
  if (side) {
    return (
      <Show on={on} delay={delay} style={{ position: 'absolute', top: y - size / 2, height: size, zIndex: z, display: 'flex', flexDirection: side === 'right' ? 'row' : 'row-reverse', alignItems: 'center', gap: 10, ...(side === 'right' ? { left: x - size / 2 } : { right: `calc(100% - ${x + size / 2}px)` }) }}>
        {inner}
        {label && <span style={{ ...tag(tagSize), opacity: dim ? 0.55 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>{label}</span>}
      </Show>
    )
  }
  return (
    <Show on={on} delay={delay} style={{ position: 'absolute', left: x - w / 2, width: w, top: y - size / 2, zIndex: z, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {inner}
      {label && <span style={{ ...tag(tagSize), marginTop: 5, opacity: dim ? 0.55 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>{label}</span>}
    </Show>
  )
}

/** a white disc carrying a mini 3D icon along a `ride` class (placed from the frame's 0,0); nothing on held frames */
function Rider({ cls, icon, size = 22, on = true }: { cls: string; icon: Ico3DName; size?: number; on?: boolean }) {
  const held = useHeld()
  if (held || !on) return null
  return (
    <span aria-hidden style={{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, zIndex: 7, pointerEvents: 'none' }}>
      <span className={cls} style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -4px rgba(31,64,140,0.55)', opacity: 0 }}>
        <Ico3D name={icon} size={size - 6} loop="none" />
      </span>
    </span>
  )
}

/** a small white disc holding a 3D icon (or an orange cross), centred on (x, y) */
function Disc({ x, y, on = true, size = 26, icon = 'check', loop = 'pulse', d = 0, t = 2.4, cross = false, z = 8, lit = false }: { x: number; y: number; on?: boolean; size?: number; icon?: Ico3DName; loop?: Loop; d?: number; t?: number; cross?: boolean; z?: number; lit?: boolean }) {
  const instant = useInstant()
  return (
    <span style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, zIndex: z, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.6)', transition: instant ? 'none' : `opacity 420ms ${EASE}, transform 520ms ${EASE}` }}>
      <span style={{ display: 'grid', placeItems: 'center', width: size, height: size, borderRadius: 99, background: '#FFFFFF', boxShadow: cross ? `inset 0 0 0 2px ${ORANGE}, 0 4px 10px -4px rgba(255,138,61,0.8)` : lit ? `inset 0 0 0 2px ${ORANGE}, 0 4px 10px -5px rgba(255,138,61,0.7)` : '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6' }}>
        {cross ? (
          <svg viewBox="0 0 20 20" width={size * 0.5} height={size * 0.5} aria-hidden><path d="M5 5 L15 15 M15 5 L5 15" stroke={ORANGE} strokeWidth={3} strokeLinecap="round" /></svg>
        ) : <Ico3D name={icon} size={size - 6} loop={loop} d={d} t={t} />}
      </span>
    </span>
  )
}

/** a wire on its own layer (z 2), under the tiles (z 3) */
const W = (props: Parameters<typeof Wire>[0]) => (
  <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}><Wire {...props} /></div>
)

/** a label pill (white, rim, orange ring while lit), centred on (x, y) */
function Pill({ x, y, text, on = true, lit = false, w = 104, h = 30 }: { x: number; y: number; text: string; on?: boolean; lit?: boolean; w?: number; h?: number }) {
  const instant = useInstant()
  return (
    <Show on={on} style={{ ...box(x - w / 2, y - h / 2, w, h), zIndex: 4 }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: 99, background: '#FFFFFF', boxShadow: lit ? LIT : RIM, display: 'grid', placeItems: 'center', transition: instant ? 'none' : `box-shadow 420ms ${EASE}` }}>
        <span style={heading(15, colors.brandDeep)}>{text}</span>
      </span>
    </Show>
  )
}

/* ------------------------------------------------------------------ the code card */

/** a line is a run of segments; a marked segment ({ t, id }) can light on its own band, and `alt` is a value it flips to */
type Seg = string | { t: string; id: string; alt?: string }
type Row = { s: Seg[]; half?: boolean }
type CodeSpec = { x: number; y: number; w: number; pad: number; lh: number; fs: number; rows: Row[] }
const segText = (s: Seg) => (typeof s === 'string' ? s : s.t)

/** where each row sits: hidden rows take no height (the rows below slide up), so a block can be inserted on a press */
function codeLayout(c: CodeSpec, shown: (i: number) => boolean) {
  const tops: number[] = []
  let y = c.y + c.pad
  c.rows.forEach((r, i) => {
    tops.push(y)
    if (shown(i)) y += r.half ? c.lh / 2 : c.lh
  })
  return { tops, mid: (i: number) => tops[i] + (c.rows[i].half ? c.lh / 4 : c.lh / 2), h: y + c.pad - c.y }
}
/** the x extent of a marked segment, from the mono advance */
function segX(c: CodeSpec, row: number, id: string) {
  let off = 0
  for (const s of c.rows[row].s) {
    const t = segText(s)
    if (typeof s !== 'string' && s.id === id) return { x0: c.x + c.pad + off * c.fs * CW, x1: c.x + c.pad + (off + t.length) * c.fs * CW }
    off += t.length
  }
  return { x0: c.x + c.pad, x1: c.x + c.pad }
}
const cardW = (rows: Row[], fs: number, pad: number) => Math.ceil(Math.max(...rows.map((r) => r.s.map(segText).join('').length)) * fs * CW) + pad * 2 + 2

/* HCL colouring: block keywords bold dark blue, strings teal, punctuation muted, the rest ink */
const KWS = new Set(['resource', 'provider', 'terraform', 'required_providers', 'features'])
function hcl(text: string, key: string) {
  const out: ReactNode[] = []
  const re = /("[^"]*")|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|([^\sA-Za-z_"])/g
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text))) {
    const t = m[0]
    const st: CSSProperties = m[1] ? { color: '#0E7A6E' } : m[2] && KWS.has(t) ? { color: colors.brandDark, fontWeight: 600 } : m[4] ? { color: colors.muted } : { color: colors.ink }
    out.push(<span key={`${key}-${i++}`} style={st}>{t}</span>)
  }
  return out
}

/** consecutive lit rows grouped into [first, last] runs */
function bandRuns(rows: number[]) {
  const s = [...new Set(rows)].sort((a, b) => a - b)
  const out: [number, number][] = []
  s.forEach((r) => {
    const last = out[out.length - 1]
    if (last && r === last[1] + 1) last[1] = r
    else out.push([r, r])
  })
  return out
}

function CodeCard({ c, shown, litRows = [], litMarks = [], alt = [], lit = false }: { c: CodeSpec; shown: (i: number) => boolean; litRows?: number[]; litMarks?: string[]; alt?: string[]; lit?: boolean }) {
  const instant = useInstant()
  const L = codeLayout(c, shown)
  const tr = (ms = 520) => (instant ? 'none' : `transform ${ms}ms ${EASE}, opacity ${ms}ms ${EASE}, background 420ms ${EASE}, box-shadow 420ms ${EASE}`)
  return (
    <>
      <div data-fk="card" style={{ ...box(c.x, c.y, c.w, L.h), zIndex: 2, borderRadius: 14, ...TILE_SKIN, boxShadow: lit ? LIT : (TILE_SKIN.boxShadow as string), transition: instant ? 'none' : `height 520ms ${EASE}, box-shadow 420ms ${EASE}` }} />
      {/* one soft blue band per run of lit lines (a block lights as one band) */}
      {bandRuns(litRows.filter(shown)).map(([a, b]) => (
        <span key={`${a}-${b}`} aria-hidden className={instant ? undefined : 's24d-band'} style={{ ...box(c.x + c.pad - 8, L.tops[a] - 1, c.w - c.pad * 2 + 16, L.tops[b] + (c.rows[b].half ? c.lh / 2 : c.lh) - L.tops[a] + 2), zIndex: 2, borderRadius: 7, background: LIT_BG, boxShadow: `inset 0 0 0 1.5px ${BLUE}40` }} />
      ))}
      {c.rows.map((r, i) => {
        const on = shown(i)
        return (
          <div key={i}>
            {!r.half && (
              <div style={{ ...box(c.x + c.pad, 0, c.w - c.pad * 2, c.lh), zIndex: 3, display: 'flex', alignItems: 'center', fontFamily: MONO, ...NOLIG, fontSize: c.fs, fontWeight: 500, whiteSpace: 'pre', transform: `translateY(${L.tops[i]}px)`, opacity: on ? 1 : 0, transition: tr() }}>
                {r.s.map((s, j) => {
                  if (typeof s === 'string') return <span key={j}>{hcl(s, `${i}-${j}`)}</span>
                  const ml = litMarks.includes(s.id)
                  const flip = !!s.alt && alt.includes(s.id)
                  return (
                    <span key={j} style={{ position: 'relative', borderRadius: 4, background: ml ? MARK_BG : 'rgba(202,219,255,0)', boxShadow: ml ? `0 0 0 3px ${MARK_BG}, 0 0 0 4.5px ${BLUE}55` : '0 0 0 3px rgba(202,219,255,0)', transition: instant ? 'none' : `background 420ms ${EASE}, box-shadow 420ms ${EASE}` }}>
                      <span style={{ opacity: flip ? 0 : 1, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>{hcl(s.t, `${i}-${j}`)}</span>
                      {s.alt && <span style={{ position: 'absolute', left: 0, top: 0, opacity: flip ? 1 : 0, transition: instant ? 'none' : `opacity 520ms ${EASE}` }}>{hcl(s.alt, `${i}-${j}a`)}</span>}
                    </span>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}

/* ================================================================== slides 24-25 · the provider block */

/*
 * 566 x 380. The file on a code card in the middle (x 132, y 20; mono 14 px, 20 px lines, half-height blank lines, the
 * required_providers entry in its multi-line form): the terraform block (rows 0-7) and the provider "aws" block (rows
 * 9-11); slide 25 inserts the provider "azurerm" block (rows 13-15) and the card grows down to y 360.
 * RIGHT column (x 500), the marks, in the order of the rows that wire to them so no wire crosses another: GCP (faint),
 * AWS (row 9, lane x 448), Mumbai (row 10, lane x 462), Azure (faint until row 13 wires straight across to it).
 * LEFT column (x 60): slide 25's two runs at the top, fed from the version line (it leaves the card's left edge across
 * the indentation, trunk x 110); slide 24's Environment -> Credentials <- IAM Role below, both arrows into the key's
 * right edge (lane x 110, the same x as the run trunk but a separate y range). The crossed key sits inside the file
 * beside the provider block; the padlock at the end of the version line.
 */
const P = { W: 566, H: 380, RX: 500, LX: 60, TS: 38, GCPY: 52, AWSY: 132, MUMY: 212, AZY: 290, RUN1: 48, RUN2: 114, ENVY: 180, KEYY: 246, IAMY: 312, LANE: 110, PER: 2.8 }
const C9_ROWS: Row[] = [
  { s: ['terraform {'] },
  { s: ['  required_providers {'] },
  { s: ['    aws = {'] },
  { s: ['      source  = "hashicorp/aws"'] },
  { s: ['      version = ', { t: '"~> 5.0"', id: 'ver' }] },
  { s: ['    }'] },
  { s: ['  }'] },
  { s: ['}'] },
  { s: [], half: true },
  { s: ['provider "aws" {'] },
  { s: ['  region = "ap-south-1"'] },
  { s: ['}'] },
  { s: [], half: true },
  { s: ['provider "azurerm" {'] },
  { s: ['  features {}'] },
  { s: ['}'] },
]
/*
 * Slide 25 (review 2026-11-30): required_providers also pins azurerm (rows 6-9), so the file is 20 rows. The stage grows
 * to 566 x 460 (figH 460 on T09-B), the card moves left (x 122) for the wider source line, the right column moves out
 * (x 522) so both lanes (x 472, 486) fit between the card and the marks, and the columns spread down the taller stage.
 */
const P25 = { ...P, H: 460, RX: 522, LX: 56, LANE: 104, GCPY: 70, AWSY: 160, MUMY: 250, AZY: 370, ENVY: 216, KEYY: 296, IAMY: 376, AWSL: 472, MUML: 486 }
const C9B_ROWS: Row[] = [
  ...C9_ROWS.slice(0, 6),
  { s: ['    azurerm = {'] },
  { s: ['      source  = "hashicorp/azurerm"'] },
  { s: ['      version = ', { t: '"~> 4.0"', id: 'ver2' }] },
  { s: ['    }'] },
  ...C9_ROWS.slice(6),
]
const C9: CodeSpec = { x: 132, y: 20, pad: 20, lh: 20, fs: 14, rows: C9_ROWS, w: cardW(C9_ROWS, 14, 20) }
const C9B: CodeSpec = { x: 122, y: 20, pad: 20, lh: 20, fs: 14, rows: C9B_ROWS, w: cardW(C9B_ROWS, 14, 20) }

/** every position on the provider stage, from its code card and its column constants (rows: the version line, the
 *  provider "aws" line, its region line, the provider "azurerm" line) */
function providerGeo(c: CodeSpec, q: typeof P & { AWSL?: number; MUML?: number }, r: { ver: number; aws: number; reg: number; az: number }) {
  const cr = c.x + c.w // the card's right edge
  const L = codeLayout(c, () => true)
  const RL = q.RX - q.TS / 2 // the right column's tiles' left edge
  const LR = q.LX + q.TS / 2 // the left column's tiles' right edge
  const awsL = q.AWSL ?? 448
  const mumL = q.MUML ?? 462
  const aws: Pt[] = [[cr, L.mid(r.aws)], [awsL, L.mid(r.aws)], [awsL, q.AWSY], [RL, q.AWSY]]
  const mum: Pt[] = [[cr, L.mid(r.reg)], [mumL, L.mid(r.reg)], [mumL, q.MUMY], [RL, q.MUMY]]
  const az: Pt[] = [[cr, L.mid(r.az)], [RL, q.AZY]]
  const run1: Pt[] = [[c.x, L.mid(r.ver)], [q.LANE, L.mid(r.ver)], [q.LANE, q.RUN1], [LR, q.RUN1]]
  const run2: Pt[] = [[c.x, L.mid(r.ver)], [q.LANE, L.mid(r.ver)], [q.LANE, q.RUN2], [LR, q.RUN2]]
  const env: Pt[] = [[LR, q.ENVY], [q.LANE, q.ENVY], [q.LANE, q.KEYY - 8], [LR, q.KEYY - 8]]
  const iam: Pt[] = [[LR, q.IAMY], [q.LANE, q.IAMY], [q.LANE, q.KEYY + 8], [LR, q.KEYY + 8]]
  return { c, q, r, L, aws, mum, az, run1, run2, env, iam, keyX: cr - 40, ver: segX(c, r.ver, 'ver') }
}
type ProvGeo = ReturnType<typeof providerGeo> & { R: Record<'aws' | 'mum' | 'az' | 'env' | 'iam' | 'v1' | 'v2', string> }
const provRides = (g: ReturnType<typeof providerGeo>, k: string): ProvGeo => ({
  ...g,
  R: {
    aws: K.ride(`p${k}-aws`, g.aws, 0.1, 1.4, P.PER),
    mum: K.ride(`p${k}-mum`, g.mum, 0.6, 1.8, P.PER),
    az: K.ride(`p${k}-az`, g.az, 0.2, 1.2, P.PER),
    env: K.ride(`p${k}-env`, g.env, 0.1, 1.3, 3.2, 0.9),
    iam: K.ride(`p${k}-iam`, g.iam, 1.7, 3.0, 3.2, 0.9),
    v1: K.ride(`p${k}-v1`, g.run1, 0.2, 1.6, 2.8, 0.9),
    v2: K.ride(`p${k}-v2`, g.run2, 0.2, 1.2, 2.8, 0.9),
  },
})
const G24 = provRides(providerGeo(C9, P, { ver: 4, aws: 9, reg: 10, az: 13 }), '')
const G25 = provRides(providerGeo(C9B, P25, { ver: 4, aws: 13, reg: 14, az: 17 }), '25')
const VER2 = segX(C9B, 8, 'ver2')

function ProviderStage({ p, second }: { p: Record<string, unknown>; second: boolean }) {
  const { hot, s } = useBuild(p, 2200)
  const g = second ? G25 : G24
  const { q, L, R: RD } = g
  const A = (n: number) => second || s(n) // slide 24's parts (all there on slide 25)
  const B = (n: number) => second && s(n) // slide 25's parts
  const ha = (n: number) => !second && hot === n - 1
  const hb = (n: number) => second && hot === n - 1
  /* slide 24: rows 0-11, the azurerm block inserted on slide 25's press 2; slide 25: the provider "azurerm" block (rows 16-19) inserted on press 2 */
  const shown = second ? (i: number) => i <= 15 || B(2) : (i: number) => i <= 11 || B(2)
  const litRows = ha(1) ? [9] : ha(2) ? [10] : ha(3) ? [9, 10, 11] : hb(1) ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : hb(2) ? [6, 7, 8, 9, 13, 17, 18, 19] : []
  const awsLit = ha(1) || hb(2)
  return (
    <Frame w={q.W} h={q.H}>
      <CodeCard c={g.c} shown={shown} litRows={litRows} litMarks={hb(1) ? ['ver', 'ver2'] : []} />
      {/* point 1: the provider names the cloud: AWS, the other targets faint above and below it */}
      <W pts={g.aws} head={9} on={A(1)} lit={awsLit} />
      <Token cls={RD.aws} size={8} on={A(1)} />
      <Node x={q.RX} y={q.GCPY} mark={gcpMark} size={q.TS} label="GCP" on={A(1)} dim delay={160} w={80} />
      <Node x={q.RX} y={q.AWSY} mark={awsMark} size={q.TS} label="AWS" on={A(1)} lit={awsLit} w={80} />
      <Node x={q.RX} y={q.AZY} mark={azureMark} size={q.TS} label="Azure" on={A(1)} dim={!B(2)} lit={hb(2)} delay={240} w={80} />
      {/* point 2: the region, Mumbai */}
      <W pts={g.mum} head={9} on={A(2)} lit={ha(2)} />
      <Token cls={RD.mum} size={8} on={A(2)} />
      <Node x={q.RX} y={q.MUMY} icon="pin" size={q.TS} label="Mumbai" on={A(2)} lit={ha(2)} loop="bob" t={2.4} w={80} />
      {/* point 3: credentials come from outside the file; a key written into the file is crossed out */}
      <Show on={A(3)} style={{ ...box(g.keyX - 17, L.mid(g.r.reg) - 17, 34, 34), zIndex: 4 }}>
        <div style={{ position: 'relative', width: 34, height: 34, opacity: 0.6 }}>
          <Plinth size={34}><Ico3D name="key" size={24} loop="none" /></Plinth>
        </div>
      </Show>
      <Disc x={g.keyX + 15} y={L.mid(g.r.reg) + 13} size={20} cross on={A(3)} z={5} />
      <W pts={g.env} head={8} on={A(3)} lit={ha(3)} />
      <W pts={g.iam} head={8} on={A(3)} lit={ha(3)} delay={140} />
      <Rider cls={RD.env} icon="key" size={20} on={A(3)} />
      <Rider cls={RD.iam} icon="key" size={20} on={A(3)} />
      <Node x={q.LX} y={q.ENVY} icon="terminal" size={q.TS} label="Environment" on={A(3)} lit={ha(3)} loop="pulse" t={2.6} w={84} />
      <Node x={q.LX} y={q.KEYY} icon="key" size={q.TS} label="Credentials" on={A(3)} lit={ha(3)} loop="glint" w={84} delay={120} />
      <Node x={q.LX} y={q.IAMY} mark={iamMark} size={q.TS} label="IAM Role" on={A(3)} lit={ha(3)} w={84} delay={240} />
      {/* slide 25 point 1: required_providers pins the versions: a padlock on each, the same version reaching two runs */}
      <Disc x={g.ver.x1 + 20} y={L.mid(g.r.ver)} size={26} icon="lock" loop="pulse" on={B(1)} lit={hb(1)} />
      {second && <Disc x={VER2.x1 + 20} y={L.mid(8)} size={26} icon="lock" loop="pulse" d={0.6} on={B(1)} lit={hb(1)} />}
      <W pts={g.run1} head={8} on={B(1)} lit={hb(1)} />
      <W pts={g.run2} head={8} on={B(1)} lit={hb(1)} />
      <Rider cls={RD.v1} icon="plugin" size={18} on={B(1)} />
      <Rider cls={RD.v2} icon="plugin" size={18} on={B(1)} />
      <Node x={q.LX} y={q.RUN1} icon="terminal" badge="check" size={q.TS} label="Run" on={B(1)} lit={hb(1)} loop="pulse" t={2.6} w={60} />
      <Node x={q.LX} y={q.RUN2} icon="terminal" badge="check" size={q.TS} label="Run" on={B(1)} lit={hb(1)} loop="pulse" t={2.6} d={0.6} w={60} delay={160} />
      {/* slide 25 point 2: a second provider block, wired to Azure */}
      <W pts={g.az} head={9} on={B(2)} lit={hb(2)} delay={300} />
      <Token cls={RD.az} size={8} on={B(2)} />
    </Frame>
  )
}

const D_T09: Fig = (p) => <ProviderStage p={{ ...p, steps: p.steps ?? 3 }} second={false} />
const D_T09B: Fig = (p) => <ProviderStage p={{ ...p, steps: p.steps ?? 2 }} second />

/* ================================================================== slide 27 · D_T10 · the annotated resource blocks */

/*
 * 1100 x 364. The two resource blocks on one code card (x 210, y 66; mono 16 px, 26 px lines; the ami line added in the
 * 2026-11-30 review). The four parts are labelled by pills wired to their tokens: Type and Name above line 1, Attribute
 * at the left of line 3 (its arrow crosses only the indentation), Reference under line 7 (its arrow passes the lone `}`
 * of line 8). To the right, the
 * real things: the EC2 instance level with block 1, the Elastic IP level with block 2, and (press 4) a wire from the
 * reference back to the instance, under the Elastic IP and up into the instance's bottom edge.
 */
const R = { W: 1100, H: 364, PILLY: 34, EC2X: 900, EIPX: 760, EC2S: 64, EIPS: 56, REFY: 330, PER: 3.2 }
const C10_ROWS: Row[] = [
  { s: ['resource ', { t: '"aws_instance"', id: 'type' }, ' ', { t: '"web_server"', id: 'name' }, ' {'] },
  { s: ['  ami           = "ami-0abcdef1234567890"'] },
  { s: ['  ', { t: 'instance_type = "t3.micro"', id: 'attr' }] },
  { s: ['}'] },
  { s: [], half: true },
  { s: ['resource "aws_eip" "web_ip" {'] },
  { s: ['  instance = ', { t: 'aws_instance.web_server.id', id: 'ref' }] },
  { s: ['}'] },
]
const C10: CodeSpec = { x: 210, y: 66, pad: 20, lh: 26, fs: 16, rows: C10_ROWS, w: cardW(C10_ROWS, 16, 20) }
const C10R = C10.x + C10.w
const L10 = codeLayout(C10, () => true)
const XT = segX(C10, 0, 'type')
const XN = segX(C10, 0, 'name')
const XA = segX(C10, 2, 'attr')
const XR = segX(C10, 6, 'ref')
const TOK = 13 // half a token's lit band height, the arrows stop on it
const cx = (s: { x0: number; x1: number }) => Math.round((s.x0 + s.x1) / 2)
const ATTR_PX = 98 // the Attribute pill's centre
const R_ARROWS: Pt[][] = [
  [[cx(XT), R.PILLY + 15], [cx(XT), L10.mid(0) - TOK]],
  [[cx(XN), R.PILLY + 15], [cx(XN), L10.mid(0) - TOK]],
  [[ATTR_PX + 52, L10.mid(2)], [XA.x0 - 5, L10.mid(2)]],
  [[cx(XR), R.REFY - 15], [cx(XR), L10.mid(6) + TOK]],
]
const R_B1: Pt[] = [[C10R, L10.mid(0)], [R.EC2X - R.EC2S / 2, L10.mid(0)]]
const R_B2: Pt[] = [[C10R, L10.mid(5)], [R.EIPX - R.EIPS / 2, L10.mid(5)]]
const REF_LOW = L10.mid(5) + R.EIPS / 2 + 26 // under the Elastic IP
const R_REF: Pt[] = [[C10R, L10.mid(6)], [C10R + 24, L10.mid(6)], [C10R + 24, REF_LOW], [R.EC2X, REF_LOW], [R.EC2X, L10.mid(0) + R.EC2S / 2]]
const RR_B1 = K.ride('r-b1', R_B1, 0.1, 1.3, R.PER)
const RR_B2 = K.ride('r-b2', R_B2, 0.5, 1.3, R.PER)
const RR_REF = K.ride('r-ref', R_REF, 0.3, 2.6, R.PER, 0.8)

const D_T10: Fig = (p) => {
  const { hot, s } = useBuild({ ...p, steps: p.steps ?? 4 }, 2200)
  const ids = ['type', 'name', 'attr', 'ref']
  const litMarks = hot >= 0 ? [ids[hot]] : []
  const pills: { x: number; y: number; text: string; w: number }[] = [
    { x: cx(XT), y: R.PILLY, text: 'Type', w: 76 },
    { x: cx(XN), y: R.PILLY, text: 'Name', w: 80 },
    { x: ATTR_PX, y: L10.mid(2), text: 'Attribute', w: 104 },
    { x: cx(XR), y: R.REFY, text: 'Reference', w: 112 },
  ]
  return (
    <Frame w={R.W} h={R.H}>
      <CodeCard c={C10} shown={() => true} litMarks={litMarks} />
      {pills.map((pl, i) => <Pill key={pl.text} x={pl.x} y={pl.y} text={pl.text} w={pl.w} on={s(i + 1)} lit={hot === i} />)}
      {R_ARROWS.map((pts, i) => <div key={i} style={{ position: 'absolute', inset: 0, zIndex: 4, pointerEvents: 'none' }}><Wire pts={pts} head={8} width={2.2} on={s(i + 1)} lit={hot === i} /></div>)}
      {/* the real things each block manages */}
      <W pts={R_B1} head={9} />
      <W pts={R_B2} head={9} />
      <Token cls={RR_B1} size={9} />
      <Token cls={RR_B2} size={9} />
      <Node x={R.EC2X} y={L10.mid(0)} mark={ec2Mark} size={R.EC2S} label="EC2 Instance" side="right" tagSize={15} lit={hot === 3} />
      <Node x={R.EIPX} y={L10.mid(5)} mark={eipMark} size={R.EIPS} label="Elastic IP" side="right" tagSize={15} />
      {/* press 4: the reference reads the instance, so a wire runs from it back to the instance */}
      <W pts={R_REF} head={10} on={s(4)} lit={hot === 3} />
      <Rider cls={RR_REF} icon="idcard" size={24} on={s(4)} />
    </Frame>
  )
}

/* ================================================================== slides 29-30 · resource dependencies */

/*
 * 566 x 380. The two blocks stacked at full card width, mono 14 px, 19 px lines: the subnet block on top (x 20, y 20),
 * the instance block under it (x 20, y 150; the ami line added in the 2026-11-30 review). The subnet_id line's arrow
 * leaves the instance block's right edge, climbs lane x 450 and enters the subnet block's right edge at its first line. The depends_on line (slide 29, press 2) is
 * inserted and the closing brace slides down; its wire runs straight from the right edge to the IAM policy tile (x 500),
 * flagged; it sits below the arrow's start, so the two never cross. Slide 30 adds the build-order strip under both
 * (Subnet -> Instance, y 338, tags beside), then flips the subnet's cidr and rides a refresh mark back down the arrow to
 * the instance block and along the strip.
 */
const D = { W: 566, H: 380, LANE: 450, IAMX: 500, IAMS: 40, SY: 338, SS: 38, SUBX: 150, INSX: 300, PER: 3.0 }
const CA_ROWS: Row[] = [
  { s: ['resource "aws_subnet" "app" {'] },
  { s: ['  vpc_id = aws_vpc.main.id'] },
  { s: ['  cidr_block = ', { t: '"10.0.1.0/24"', id: 'cidr', alt: '"10.0.2.0/24"' }] },
  { s: ['}'] },
]
const CB_ROWS: Row[] = [
  { s: ['resource "aws_instance" "web" {'] },
  { s: ['  ami           = "ami-0abcdef1234567890"'] },
  { s: ['  instance_type = "t3.micro"'] },
  { s: ['  subnet_id     = ', { t: 'aws_subnet.app.id', id: 'sid' }] },
  { s: ['  depends_on    = [aws_iam_role_policy.app]'] },
  { s: ['}'] },
]
const CA: CodeSpec = { x: 20, y: 20, pad: 20, lh: 19, fs: 14, rows: CA_ROWS, w: cardW(CA_ROWS, 14, 20) }
const CB: CodeSpec = { x: 20, y: 150, pad: 20, lh: 19, fs: 14, rows: CB_ROWS, w: cardW(CB_ROWS, 14, 20) }
const LA = codeLayout(CA, () => true)
const LB = codeLayout(CB, () => true)
const CA_R = CA.x + CA.w
const CB_R = CB.x + CB.w
const D_SID: Pt[] = [[CB_R, LB.mid(3)], [D.LANE, LB.mid(3)], [D.LANE, LA.mid(0)], [CA_R, LA.mid(0)]]
const D_DEP: Pt[] = [[CB_R, LB.mid(4)], [D.IAMX - D.IAMS / 2, LB.mid(4)]]
const D_ORD: Pt[] = [[D.SUBX + D.SS / 2, D.SY], [D.INSX - D.SS / 2, D.SY]]
const D_RIP: Pt[] = [...D_SID].reverse() as Pt[]
const RD_SID = K.ride('d-sid', D_SID, 0.1, 1.6, D.PER, 0.8)
const RD_DEP = K.ride('d-dep', D_DEP, 0.4, 1.4, D.PER, 0.8)
const RD_ORD = K.ride('d-ord', D_ORD, 0.3, 1.3, D.PER, 0.9)
const RD_RIP = K.ride('d-rip', D_RIP, 0.2, 1.6, D.PER, 0.9)
const RD_RIP2 = K.ride('d-rip2', D_ORD, 1.8, 2.7, D.PER, 0.9)

function DependStage({ p, second }: { p: Record<string, unknown>; second: boolean }) {
  const { hot, s } = useBuild(p, 2200)
  const A = (n: number) => second || s(n)
  const B = (n: number) => second && s(n)
  const ha = (n: number) => !second && hot === n - 1
  const hb = (n: number) => second && hot === n - 1
  const showB = (i: number) => i !== 4 || A(2)
  return (
    <Frame w={D.W} h={D.H}>
      <CodeCard c={CA} shown={() => true} litRows={hb(2) ? [2] : []} alt={B(2) ? ['cidr'] : []} />
      <CodeCard c={CB} shown={showB} litRows={ha(1) ? [3] : ha(2) ? [4] : []} litMarks={ha(1) ? ['sid'] : []} />
      {/* point 1: the implicit link: subnet_id reads the subnet block */}
      <W pts={D_SID} head={10} on={A(1)} lit={ha(1)} />
      <Token cls={RD_SID} size={9} on={A(1) && !B(2)} />
      {/* point 2: depends_on, an explicit order with no attribute link, to the IAM policy (a flag) */}
      <W pts={D_DEP} head={9} on={A(2)} lit={ha(2)} delay={260} />
      <Token cls={RD_DEP} size={9} on={A(2)} />
      <Node x={D.IAMX} y={LB.mid(4)} mark={iamMark} size={D.IAMS} label="IAM Policy" on={A(2)} lit={ha(2)} w={90}>
        <span style={{ position: 'absolute', right: -13, top: -11, width: 26, height: 26, borderRadius: 99, background: '#FFFFFF', boxShadow: '0 4px 10px -5px rgba(31,64,140,0.6), inset 0 0 0 1px #D3DEF6', display: 'grid', placeItems: 'center', zIndex: 4 }}>
          <Ico3D name="flag" size={20} loop="swing" t={2.6} />
        </span>
      </Node>
      {/* slide 30 point 1: the build order, read from the reference */}
      <W pts={D_ORD} head={9} on={B(1)} lit={hb(1)} delay={200} />
      <Token cls={RD_ORD} size={9} on={B(1) && !B(2)} />
      <Node x={D.SUBX} y={D.SY} mark={subnetMark} size={D.SS} label="Subnet" side="left" on={B(1)} lit={hb(1)} />
      <Node x={D.INSX} y={D.SY} mark={ec2Mark} size={D.SS} label="Instance" side="right" on={B(1)} lit={hb(1)} delay={200} />
      {/* slide 30 point 2: the subnet changes; the refresh ripples down to the instance */}
      <Disc x={CA_R} y={LA.mid(2)} size={26} icon="refresh" loop="spin" t={4} on={B(2)} lit={hb(2)} />
      <Disc x={CB_R - 30} y={CB.y} size={26} icon="refresh" loop="spin" t={4} d={1} on={B(2)} lit={hb(2)} />
      <Rider cls={RD_RIP} icon="refresh" size={22} on={B(2)} />
      <Rider cls={RD_RIP2} icon="refresh" size={22} on={B(2)} />
    </Frame>
  )
}

const D_T11: Fig = (p) => <DependStage p={{ ...p, steps: p.steps ?? 2 }} second={false} />
const D_T11B: Fig = (p) => <DependStage p={{ ...p, steps: p.steps ?? 2 }} second />

export const figures: Record<string, Fig> = { D_T09, D_T09B, D_T10, D_T11, D_T11B }
const LOCAL_CSS = `
@keyframes s24d-band { 0% { opacity: 0 } 100% { opacity: 1 } }
.s24d-band { animation: s24d-band 420ms cubic-bezier(0.22,1,0.36,1) both; }
`
export const css = K.css() + LOCAL_CSS
