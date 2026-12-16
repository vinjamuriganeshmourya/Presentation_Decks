/** The session's one-off figures, merged from each builder's file (stubs first, so a missing figure shows a placeholder). */
import { icons3dCss } from '@/engine/icons3d'
import { figkitCss } from '@/engine/figkit'
import * as stubs from './stubs'
import * as a from './a'
import * as b from './b'
import * as c from './c'
import * as d from './d'
import * as e from './e'
import * as f from './f'
import * as h from './h'
import * as i from './i'

const parts: { figures: Record<string, unknown>; css?: string }[] = [a, b, c, d, e, f, h, i]
export const figures = Object.assign({}, stubs.figures, ...parts.map((p) => p.figures))
/** user 2026-12-16: no loop cycle over 2.5 s on this deck. The engine's icon and figkit loop times (default or set inline, e.g. the Plinth halo's 3.6 s) are capped here, for this deck only. */
const capCss = (css: string) => {
  const out: string[] = []
  for (const m of css.matchAll(/\.([\w-]+) \{ animation: [\w-]+ var\((--(?:i3d|fk)-t), (\d+(?:\.\d+)?)s\)/g)) out.push(`:root .${m[1]} { animation-duration: min(var(${m[2]}, ${m[3]}s), 2.4s); }`)
  return out.join('\n')
}
export const css = [icons3dCss, figkitCss, capCss(icons3dCss + figkitCss), ...parts.map((p) => p.css ?? '')].join('\n')
/** No whole-slide components in this deck. */
export const slides = {}
