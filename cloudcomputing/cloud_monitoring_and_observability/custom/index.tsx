/** Session 28's one-off figures: a (sections 1-3), b (sections 4-5), c (the slides whose points are the visual), h (the four 3D analogies). */
import { icons3dCss } from '@/engine/icons3d'
import { figkitCss } from '@/engine/figkit'
import { kitCss } from './kit'
import * as a from './a'
import * as b from './b'
import * as c from './c'
import * as h from './h'

export const figures = { ...a.figures, ...b.figures, ...c.figures, ...h.figures }
export const css = [icons3dCss, figkitCss, kitCss()].join('\n')
export const slides = {}
