/** Session 29's one-off figures: a (sections 1-2), b (sections 3-5), h (the four 3D analogies). */
import { icons3dCss } from '@/engine/icons3d'
import { figkitCss } from '@/engine/figkit'
import { kitCss } from './kit'
import * as a from './a'
import * as b from './b'
import * as h from './h'
import { FeedbackCard } from '@/decks/figures/variants'

export const figures = { ...a.figures, ...b.figures, ...h.figures }
export const css = [icons3dCss, figkitCss, kitCss()].join('\n')
/** The standard feedback frame (content rule 41), after the takeaways. */
export const slides = { FeedbackCard }
