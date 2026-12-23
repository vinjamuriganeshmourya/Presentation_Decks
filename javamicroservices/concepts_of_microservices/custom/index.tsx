/** Concepts of Microservices' figures: a (sections 1-3), b (sections 4-5), h (the three 3D analogies). */
import { icons3dCss } from '@/engine/icons3d'
import { figkitCss } from '@/engine/figkit'
import { kitCss } from './kit'
import * as a from './a'
import * as b from './b'
import * as h from './h'

export const figures = { ...a.figures, ...b.figures, ...h.figures }
export const css = [icons3dCss, figkitCss, kitCss()].join('\n')
export const slides = {}
