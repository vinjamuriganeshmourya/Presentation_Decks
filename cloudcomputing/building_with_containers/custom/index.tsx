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
import * as g from './g'
import * as h from './h'
import * as i from './i'

/** Deck-level overrides for single slides (review 2026-11-30, user): slide 8's `scratch` chip in bold so it reads
 *  next to the point text. Scoped to that slide's spec id, so no other chip changes. */
const overridesCss = `[data-spec="T02-B"] .leading-snug > code { font-weight: 700; }`
const parts: { figures: Record<string, unknown>; css?: string }[] = [a, b, c, d, e, f, g, h, i]
export const figures = Object.assign({}, stubs.figures, ...parts.map((p) => p.figures))
export const css = [icons3dCss, figkitCss, ...parts.map((p) => p.css ?? ''), overridesCss].join('\n')
/** No whole-slide components in this deck. */
export const slides = {}

