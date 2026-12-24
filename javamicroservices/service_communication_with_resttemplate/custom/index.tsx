/** Service Communication with RestTemplate's figures: a (sections 1-3, code windows), b (sections 4-6), h (the three 3D analogies). */
import { icons3dCss } from '@/engine/icons3d'
import { figkitCss } from '@/engine/figkit'
import { kitCss } from './kit'
import * as a from './a'
import * as b from './b'
import * as h from './h'
import { FeedbackCard } from '@/decks/figures/variants'

export const figures = { ...a.figures, ...b.figures, ...h.figures }
export const css = [icons3dCss, figkitCss, kitCss()].join('\n')
/** the feedback slide (content rule 41): after Key Takeaways, before Next Session */
export const slides = { FeedbackCard }
