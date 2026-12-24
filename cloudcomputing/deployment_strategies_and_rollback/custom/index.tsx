/** The session's one-off figures (the 3D analogy scenes), merged from each builder's file (stubs first). */
import { icons3dCss } from '@/engine/icons3d'
import { figkitCss } from '@/engine/figkit'
import * as stubs from './stubs'
import * as h from './h'
import * as i from './i'
import * as j from './j'

const parts: { figures: Record<string, unknown>; css?: string }[] = [h, i, j]
export const figures = Object.assign({}, stubs.figures, ...parts.map((p) => p.figures))
export const css = [icons3dCss, figkitCss, ...parts.map((p) => p.css ?? '')].join('\n')
/** No whole-slide components in this deck. */
export const slides = {}
