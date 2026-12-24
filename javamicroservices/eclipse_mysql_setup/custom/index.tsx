/** The session's one-off figures: stubs first, then each builder's file (h: the three 3D analogies, a: the rest). */
import { icons3dCss } from '@/engine/icons3d'
import { figkitCss } from '@/engine/figkit'
import * as stubs from './stubs'
import * as a from './a'
import * as h from './h'
import { FeedbackCard } from '@/decks/figures/variants'

const parts: { figures: Record<string, unknown>; css?: string }[] = [a, h]
export const figures = Object.assign({}, stubs.figures, ...parts.map((p) => p.figures))
export const css = [icons3dCss, figkitCss, ...parts.map((p) => p.css ?? '')].join('\n')
/** the feedback slide (content rule 41): after Key Takeaways, before Next Session */
export const slides = { FeedbackCard }
